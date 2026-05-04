# Kubernetes Artifacts (Phase 2/3)

This directory contains minimal Kubernetes manifests to bootstrap deployment of the Drift/MLOps API in a cluster. The manifest set is designed for a progressive rollout and can be replaced with Helm or Kustomize in later phases.

- deployment-model-api.yaml: Deployment for the Drift Model API
- service-model-api.yaml: Service exposing the API within the cluster

Usage notes:
- Customize image: drift/model-api:latest to point to your built image
- For production, configure TLS ingress, certificate management, and RBAC policies on the cluster
- Integrate with your GitOps workflow (Flux/ArgoCD) for automated deploys
