"""
System design & reliability unit tests for Darpan's P0-P2 architecture fixes.

Verifies:
- RLS transaction scoping (no premature COMMIT wiping SET LOCAL)
- Pooled connection proxy release & rollback behavior
- Shared Cache TTL & fallback behavior
- SDK NonBlockingBatchQueue drop-oldest backpressure & fault isolation
"""

from __future__ import annotations

import importlib.util
import sys
import time
import types
import unittest
from pathlib import Path
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[2]


def _ensure_settings_stub_if_no_pydantic() -> None:
    """Allow pure-stdlib execution of unit tests when pydantic is not installed locally."""
    if importlib.util.find_spec("pydantic") is not None:
        return
    if "app.core.config" in sys.modules:
        return

    fake_settings = SimpleNamespace(
        debug=False,
        is_testing=True,
        database=SimpleNamespace(url="postgresql://localhost:5432/test", pool_size=5),
        redis=SimpleNamespace(url="redis://localhost:6379/0"),
    )
    app_pkg = sys.modules.setdefault("app", types.ModuleType("app"))
    core_pkg = sys.modules.setdefault("app.core", types.ModuleType("app.core"))
    cfg_mod = types.ModuleType("app.core.config")
    cfg_mod.get_settings = lambda: fake_settings  # type: ignore[attr-defined]
    app_pkg.core = core_pkg  # type: ignore[attr-defined]
    core_pkg.config = cfg_mod  # type: ignore[attr-defined]
    sys.modules["app.core.config"] = cfg_mod


def _load_module(name: str, rel_path: str):
    _ensure_settings_stub_if_no_pydantic()
    spec = importlib.util.spec_from_file_location(name, ROOT / rel_path)
    assert spec and spec.loader
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod


class _FakeCursor:
    def __init__(self, log: list):
        self.log = log

    def execute(self, sql: str, params=None):
        self.log.append((sql.strip(), params))

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


class _FakeConn:
    def __init__(self):
        self.executed = []
        self.commit_count = 0
        self.rollback_count = 0
        self.closed = False

    def cursor(self):
        return _FakeCursor(self.executed)

    def commit(self):
        self.commit_count += 1

    def rollback(self):
        self.rollback_count += 1


class _FakePool:
    def __init__(self):
        self.returned = []

    def putconn(self, conn):
        self.returned.append(conn)


class TestSystemDesignInvariants(unittest.TestCase):
    def test_rls_never_commits_prematurely(self):
        """P0.1 regression test: SET LOCAL must stay inside the open transaction."""
        db_mod = _load_module("darpan_database_test", "backend/app/database.py")
        conn = _FakeConn()

        tok = db_mod.current_tenant_id.set("tenant_alpha")
        try:
            db_mod._apply_rls_in_transaction(conn)
        finally:
            db_mod.current_tenant_id.reset(tok)

        self.assertEqual(conn.commit_count, 0, "RLS helper must NEVER commit after SET LOCAL")
        self.assertTrue(
            any("SET LOCAL app.current_tenant" in sql and params == ("tenant_alpha",)
                for sql, params in conn.executed)
        )

    def test_pooled_connection_proxy_returns_once_and_rolls_back(self):
        db_mod = _load_module("darpan_database_test2", "backend/app/database.py")
        conn = _FakeConn()
        pool = _FakePool()
        proxy = db_mod._PooledConnectionProxy(conn, pool)

        proxy.close()
        proxy.close()  # Idempotent second close

        self.assertEqual(conn.rollback_count, 1)
        self.assertEqual(len(pool.returned), 1)
        self.assertIs(pool.returned[0], conn)

    def test_cache_ttl_expiration_and_fallback(self):
        cache_mod = _load_module("darpan_cache_test", "backend/app/cache.py")
        cache = cache_mod.Cache(default_ttl=1, namespace="test")

        cache.set("k1", {"psi": 0.12}, ttl=1)
        self.assertEqual(cache.get("k1"), {"psi": 0.12})

        # Force expiration
        cache._local["k1"].expires_at = time.time() - 1
        self.assertIsNone(cache.get("k1"))
        stats = cache.stats()
        self.assertEqual(stats["hits"], 1)
        self.assertEqual(stats["misses"], 1)

    def test_sdk_non_blocking_batch_queue_backpressure_and_fault_isolation(self):
        bq_mod = _load_module("darpan_bq_test", "sdk/darpan_sdk/batch_queue.py")
        delivered = []

        def send_ok(batch):
            delivered.extend(batch)

        q = bq_mod.NonBlockingBatchQueue(
            send_ok, max_queue_size=5, batch_size=3, flush_interval=60.0, auto_start=False
        )
        for i in range(8):
            q.enqueue({"model_id": "m1", "features": {"x": i}, "prediction": i})

        # Only last 5 kept (3 dropped via drop-oldest backpressure)
        self.assertEqual(q.dropped_count, 3)
        self.assertEqual(q.pending(), 5)

        flushed = q.flush()
        self.assertEqual(flushed, 5)
        self.assertEqual(len(delivered), 5)
        self.assertEqual([d["prediction"] for d in delivered], [3, 4, 5, 6, 7])
        self.assertTrue(all(d["event_id"].startswith("evt_") for d in delivered))

        # Fault isolation: failing server must never raise into caller
        def send_fail(_batch):
            raise ConnectionError("API unreachable")

        q_fail = bq_mod.NonBlockingBatchQueue(
            send_fail, max_queue_size=10, batch_size=2, auto_start=False
        )
        q_fail.enqueue({"model_id": "m1", "prediction": 1})
        sent = q_fail.flush()
        self.assertEqual(sent, 0)
        self.assertEqual(q_fail.error_count, 1)


if __name__ == "__main__":
    unittest.main()
