"""
Non-blocking bounded background batch queue for the Darpan Python SDK.

Guarantees that telemetry delivery NEVER slows down or crashes a user's
production ML/LLM service:
- Bounded ring buffer (drop-oldest backpressure when full)
- Background daemon thread flushes batches asynchronously
- Safe flush() and close() on process exit
"""

from __future__ import annotations

import atexit
import logging
import threading
import uuid
from collections import deque
from datetime import datetime, timezone
from typing import Any, Callable, Deque, Dict, List

logger = logging.getLogger(__name__)


class NonBlockingBatchQueue:
    """Thread-safe bounded ring buffer with asynchronous batch flushing."""

    def __init__(
        self,
        send_fn: Callable[[List[Dict[str, Any]]], None],
        *,
        max_queue_size: int = 1000,
        batch_size: int = 50,
        flush_interval: float = 5.0,
        auto_start: bool = True,
    ) -> None:
        if max_queue_size < 1:
            raise ValueError("max_queue_size must be >= 1")
        if batch_size < 1:
            raise ValueError("batch_size must be >= 1")

        self._send_fn = send_fn
        self._max_queue_size = max_queue_size
        self._batch_size = batch_size
        self._flush_interval = flush_interval

        self._buffer: Deque[Dict[str, Any]] = deque()
        self._lock = threading.Lock()
        self._wake_event = threading.Event()
        self._stop_event = threading.Event()

        self.enqueued_count = 0
        self.dropped_count = 0
        self.flushed_count = 0
        self.error_count = 0

        self._thread: threading.Thread | None = None
        if auto_start:
            self.start()
            atexit.register(self.close)

    def start(self) -> None:
        """Start the background flusher daemon thread."""
        if self._thread is not None and self._thread.is_alive():
            return
        self._stop_event.clear()
        self._thread = threading.Thread(
            target=self._run_loop, name="darpan-sdk-flusher", daemon=True
        )
        self._thread.start()

    def enqueue(self, event: Dict[str, Any]) -> bool:
        """
        Enqueue an event in O(1) without blocking the caller.

        Assigns an idempotency `event_id` and UTC `timestamp` if missing.
        If the buffer is full, drops the oldest item to bound memory usage.
        """
        item = dict(event)
        item.setdefault("event_id", f"evt_{uuid.uuid4().hex}")
        item.setdefault("timestamp", datetime.now(timezone.utc).isoformat())

        should_wake = False
        with self._lock:
            if len(self._buffer) >= self._max_queue_size:
                self._buffer.popleft()
                self.dropped_count += 1
            self._buffer.append(item)
            self.enqueued_count += 1
            if len(self._buffer) >= self._batch_size:
                should_wake = True

        if should_wake:
            self._wake_event.set()
        return True

    def pending(self) -> int:
        with self._lock:
            return len(self._buffer)

    def _pop_batch(self) -> List[Dict[str, Any]]:
        batch: List[Dict[str, Any]] = []
        with self._lock:
            while self._buffer and len(batch) < self._batch_size:
                batch.append(self._buffer.popleft())
        return batch

    def flush(self) -> int:
        """Synchronously drain and deliver all currently queued batches."""
        sent_total = 0
        while True:
            batch = self._pop_batch()
            if not batch:
                break
            try:
                self._send_fn(batch)
                self.flushed_count += len(batch)
                sent_total += len(batch)
            except Exception as exc:
                self.error_count += 1
                logger.warning("Darpan SDK batch delivery failed (%d events): %s", len(batch), exc)
                break
        return sent_total

    def _run_loop(self) -> None:
        while not self._stop_event.is_set():
            self._wake_event.wait(timeout=self._flush_interval)
            self._wake_event.clear()
            self.flush()

    def close(self, timeout: float = 2.0) -> None:
        """Stop the background worker and flush remaining events."""
        self._stop_event.set()
        self._wake_event.set()
        if self._thread is not None and self._thread.is_alive():
            self._thread.join(timeout=timeout)
        self.flush()
