"""Simple in-memory rate limiter for login and registration endpoints.

Not suitable for multi-process deployments; replace with a Redis-backed
limiter when scaling beyond a single Uvicorn worker.
"""

import time
from collections import defaultdict

from fastapi import HTTPException


class InMemoryRateLimiter:
    """Sliding-window rate limiter keyed by an arbitrary string (IP, email, etc.)."""

    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, list[float]] = defaultdict(list)

    def check(self, key: str) -> None:
        """Record a hit and raise 429 if the key has exceeded the limit."""
        now = time.time()
        cutoff = now - self.window_seconds
        # Prune expired timestamps
        self._hits[key] = [t for t in self._hits[key] if t > cutoff]
        if len(self._hits[key]) >= self.max_requests:
            raise HTTPException(
                status_code=429,
                detail="Too many requests. Please try again later.",
            )
        self._hits[key].append(now)


# Shared instances — import and call .check(key) in route handlers.
login_limiter = InMemoryRateLimiter(max_requests=10, window_seconds=60)
register_limiter = InMemoryRateLimiter(max_requests=5, window_seconds=60)
