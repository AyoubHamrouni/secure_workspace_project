# app/core/rate_limit.py
"""
Rate Limiting Configuration.

SECURITY PURPOSE:
- Prevent brute-force attacks on login endpoints
- mitigate DoS attacks
- Control API usage

IMPLEMENTATION:
- Uses `slowapi` (based on Flask-Limiter)
- Identifies clients by IP address
- Stores limits in memory (can use Redis in production)
"""

from slowapi import Limiter
from slowapi.util import get_remote_address

# Initialize Limiter
# key_func: get_remote_address (uses IP address from Request)
# default_limits: None (applied explicitly per endpoint)
limiter = Limiter(key_func=get_remote_address)
