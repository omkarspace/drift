"""
Embedding drift detection and 2D/3D projection service.

Supports PCA (numpy-only) and optionally UMAP if umap-learn is installed.
Also computes embedding drift scores via MMD and cosine distance.
"""

import logging
import uuid
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

logger = logging.getLogger(__name__)


def _to_matrix(vectors: List[List[float]]) -> "np.ndarray":
    return np.array(vectors, dtype=np.float64)


def _center(X: "np.ndarray") -> "np.ndarray":
    return X - X.mean(axis=0)


def project_pca(
    vectors: List[List[float]],
    n_components: int = 2,
) -> Tuple[List[List[float]], Optional[List[float]]]:
    """Project embeddings to 2D/3D using PCA (SVD-based)."""
    if not vectors:
        return [], []
    X = _to_matrix(vectors)
    X = _center(X)

    U, S, _Vt = np.linalg.svd(X, full_matrices=False)
    projected = U[:, :n_components] * S[:n_components]

    # Pad with zeros if input rank/dimension is smaller than n_components
    if projected.shape[1] < n_components:
        pad = np.zeros((projected.shape[0], n_components - projected.shape[1]))
        projected = np.hstack([projected, pad])

    total_var = float(np.sum(S**2))
    if total_var == 0.0:
        explained = [0.0] * min(n_components, len(S))
    else:
        explained = [float(s**2 / total_var) for s in S[:n_components]]

    return projected.tolist(), explained


def project_umap(
    vectors: List[List[float]],
    n_components: int = 2,
) -> Tuple[List[List[float]], None]:
    """Project embeddings using UMAP (optional dependency)."""
    try:
        import umap
    except ImportError:
        logger.warning("umap-learn not installed, falling back to PCA")
        return project_pca(vectors, n_components)

    X = _to_matrix(vectors)
    reducer = umap.UMAP(n_components=n_components, random_state=42)
    projected = reducer.fit_transform(X)
    return projected.tolist(), None


def project_tsne(
    vectors: List[List[float]],
    n_components: int = 2,
) -> Tuple[List[List[float]], None]:
    """Project embeddings using t-SNE (via sklearn)."""
    try:
        from sklearn.manifold import TSNE
    except ImportError:
        logger.warning("scikit-learn not installed, falling back to PCA")
        return project_pca(vectors, n_components)

    X = _to_matrix(vectors)
    tsne = TSNE(
        n_components=n_components, random_state=42, perplexity=min(30, len(X) - 1)
    )
    projected = tsne.fit_transform(X)
    return projected.tolist(), None


async def project_embeddings(
    points: List[Dict[str, Any]],
    method: str = "pca",
    n_components: int = 2,
) -> Dict[str, Any]:
    vectors = [p["vector"] for p in points]

    if method == "umap":
        coords, explained = project_umap(vectors, n_components)
    elif method == "tsne":
        coords, explained = project_tsne(vectors, n_components)
    else:
        coords, explained = project_pca(vectors, n_components)

    result_points = []
    for i, p in enumerate(points):
        entry = {
            "id": p.get("id", str(uuid.uuid4())),
            "x": coords[i][0],
            "y": coords[i][1],
            "z": coords[i][2] if n_components > 2 else None,
            "label": p.get("label"),
            "timestamp": p.get("timestamp"),
            "metadata": p.get("metadata"),
        }
        result_points.append(entry)

    return {
        "method": method,
        "n_components": n_components,
        "points": result_points,
        "explained_variance": explained,
    }


async def compute_embedding_drift(
    reference: List[List[float]],
    production: List[List[float]],
    method: str = "mmd",
    threshold: float = 0.05,
) -> Dict[str, Any]:
    ref = _to_matrix(reference)
    prod = _to_matrix(production)

    if method == "mmd":
        from sklearn.metrics.pairwise import rbf_kernel

        K_xx = rbf_kernel(ref, ref)
        K_yy = rbf_kernel(prod, prod)
        K_xy = rbf_kernel(ref, prod)

        m = ref.shape[0]
        n = prod.shape[0]

        mmd = (
            np.sum(K_xx) / (m * m) + np.sum(K_yy) / (n * n) - 2 * np.sum(K_xy) / (m * n)
        )
        drift_score = float(np.sqrt(max(0, mmd)))
        p_value = None

    elif method == "cosine":
        from sklearn.metrics.pairwise import cosine_distances

        ref_mean = ref.mean(axis=0, keepdims=True)
        prod_mean = prod.mean(axis=0, keepdims=True)
        dist = cosine_distances(ref_mean, prod_mean)[0][0]
        drift_score = float(dist)
        p_value = None

    elif method == "energy":
        d_ref = np.linalg.norm(ref[:, None] - ref[None, :], axis=2)
        d_prod = np.linalg.norm(prod[:, None] - prod[None, :], axis=2)
        d_cross = np.linalg.norm(ref[:, None] - prod[None, :], axis=2)
        energy = 2 * d_cross.mean() - d_ref.mean() - d_prod.mean()
        drift_score = float(energy)
        p_value = None
    else:
        raise ValueError(f"Unknown drift method: {method}")

    return {
        "drift_score": drift_score,
        "p_value": p_value,
        "method": method,
        "threshold": threshold,
        "drifted": drift_score > threshold,
    }
