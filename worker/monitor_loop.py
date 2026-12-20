"""
Coordinated drift monitoring loop with Redis distributed lock and graceful shutdown.

Prevents duplicate job execution when running multiple worker replicas and
exits cleanly on SIGTERM / SIGINT without interrupting an in-progress run.
"""

from __future__ import annotations

import logging
import os
import signal
import socket
import threading
from typing import Optional

from evidently_job import run_once

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("darpan.monitor_loop")

LOCK_KEY = "darpan:monitor_loop:leader_lock"
_shutdown_event = threading.Event()


def _handle_signal(signum: int, _frame) -> None:
    logger.info("Received signal %s; shutting down cleanly after current cycle.", signum)
    _shutdown_event.set()


def _acquire_distributed_lock(redis_url: Optional[str], ttl_seconds: int) -> Optional[bool]:
    """
    Attempt to acquire a Redis distributed leader lock (`SET NX EX`).

    Returns:
      - True: lock acquired (this replica runs the cycle)
      - False: another replica holds the lock (skip cycle)
      - None: Redis unavailable (fall back to running locally)
    """
    if not redis_url:
        return None
    try:
        import redis

        client = redis.from_url(redis_url, socket_connect_timeout=2.0)
        owner = f"{socket.gethostname()}:{os.getpid()}"
        acquired = client.set(LOCK_KEY, owner, nx=True, ex=max(ttl_seconds, 30))
        return bool(acquired)
    except Exception as exc:
        logger.warning("Redis lock unavailable (%s); running cycle locally.", exc)
        return None


def main() -> None:
    signal.signal(signal.SIGTERM, _handle_signal)
    signal.signal(signal.SIGINT, _handle_signal)

    interval = int(os.getenv("MONITOR_LOOP_SECS", "300"))
    redis_url = os.getenv("REDIS_URL")
    lock_ttl = max(interval - 5, 30)

    logger.info("Starting Darpan monitor loop (interval=%ds)", interval)

    while not _shutdown_event.is_set():
        lock_state = _acquire_distributed_lock(redis_url, lock_ttl)
        if lock_state is False:
            logger.debug("Skipping cycle: another worker holds leader lock.")
        else:
            try:
                run_once()
            except Exception as exc:
                logger.exception("Monitor iteration failed: %s", exc)

        _shutdown_event.wait(timeout=interval)

    logger.info("Darpan monitor loop stopped cleanly.")


if __name__ == "__main__":
    main()
