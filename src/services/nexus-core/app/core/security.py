# app/core/security.py
"""
Cryptographic utilities for password hashing and JWT token management.

SECURITY ARCHITECTURE:
- Password hashing with bcrypt (adaptive, salted, slow)
- JWT tokens for stateless authentication
- Secure defaults and best practices

WHY THESE CHOICES:
- bcrypt: Industry standard, adaptive cost, built-in salting
- JWT: Stateless, scalable, self-contained authentication
- HS256: Symmetric signing (simpler for single-server setup)

SECURITY PRINCIPLES:
- Never store plaintext passwords
- Use slow hashing to prevent brute force
- Short token expiration (limit damage if stolen)
- Cryptographic signing prevents token tampering
"""

from datetime import datetime, timedelta
from typing import Any
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings


# ============= Password Hashing Configuration =============

# SECURITY: bcrypt configuration
# - schemes=["bcrypt"]: Use bcrypt algorithm (adaptive, salted, slow)
# - deprecated="auto": Automatically rehash passwords with old cost factors
# - bcrypt__truncate_error=False: Compatibility with newer bcrypt versions
#
# WHY BCRYPT:
# 1. Adaptive: Cost factor can be increased as computers get faster
# 2. Salted: Each password gets unique random salt (prevents rainbow tables)
# 3. Slow: Intentionally slow to prevent brute force attacks
# 4. Industry Standard: Well-tested, widely trusted, OWASP recommended
#
# RAINBOW TABLE ATTACK PREVENTION:
# - Salt is random data added to password before hashing
# - Same password produces different hash each time
# - Attackers can't use precomputed hash tables
#
# BRUTE FORCE PREVENTION:
# - bcrypt is intentionally slow (~100ms per hash)
# - Makes trying millions of passwords impractical
# - Cost factor can be increased over time
pwd_context = CryptContext(
    schemes=["bcrypt"], 
    deprecated="auto", 
    bcrypt__truncate_error=False
)


# ============= Password Hashing Functions =============

def hash_password(password: str) -> str:
    """
    Hash a password using bcrypt.
    
    SECURITY PROCESS:
    1. Generate random salt
    2. Combine password + salt
    3. Apply bcrypt hashing algorithm
    4. Return hash (includes salt)
    
    WHY ONE-WAY HASHING:
    - Cannot reverse hash to get original password
    - Even if database is compromised, passwords are safe
    - Must verify by hashing input and comparing
    
    EXAMPLE:
        password = "MyPassword123!"
        hash = hash_password(password)
        # hash = "$2b$12$randomsalt...hashedpassword"
        # Different each time due to random salt
    
    Args:
        password: Plaintext password to hash
        
    Returns:
        str: Bcrypt hash (includes salt and hash)
    """
    return pwd_context.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    """
    Verify a password against its hash.
    
    SECURITY PROCESS:
    1. Extract salt from stored hash
    2. Hash provided password with same salt
    3. Compare hashes in constant time
    
    WHY CONSTANT-TIME COMPARISON:
    - Prevents timing attacks
    - Attacker can't determine correctness by measuring response time
    - bcrypt.verify() uses constant-time comparison internally
    
    TIMING ATTACK PREVENTION:
    - Normal comparison stops at first different character
    - Attacker can measure time to determine how many characters are correct
    - Constant-time comparison always takes same time regardless
    
    Args:
        password: Plaintext password to verify
        hashed_password: Stored bcrypt hash
        
    Returns:
        bool: True if password matches, False otherwise
    """
    return pwd_context.verify(password, hashed_password)


# ============= JWT Token Functions =============
#
# We deliberately use **different secrets** for access and refresh tokens:
# - ACCESS_TOKEN_SECRET: used for short-lived access tokens (sent on every request)
# - REFRESH_TOKEN_SECRET: used for long-lived refresh tokens (stored more carefully)
# This follows the recommendation in docs/02_threat_model.md to minimize the impact
# if one type of token or storage location is compromised.

def create_access_token(data: dict[str, Any], expires_delta: timedelta | None = None) -> str:
    """
    Create a JWT access token.
    
    JWT STRUCTURE:
    - Header: Algorithm and token type
    - Payload: User data and claims (exp, sub, etc.)
    - Signature: Cryptographic signature to prevent tampering
    
    SECURITY FEATURES:
    1. Signed with SECRET_KEY (prevents tampering)
    2. Expiration time (limits damage if stolen)
    3. Stateless (no server-side session storage)
    
    TOKEN CLAIMS:
    - "sub" (subject): Username or user ID
    - "exp" (expiration): Unix timestamp when token expires
    - Custom claims: Any additional data
    
    WHY SHORT EXPIRATION:
    - Limits damage if token is stolen
    - Forces periodic re-authentication
    - Refresh tokens can be used for longer sessions
    
    EXAMPLE:
        token = create_access_token({"sub": "john_doe"})
        # Token valid for 15 minutes by default
        # Client includes in Authorization: Bearer <token>
    
    Args:
        data: Dictionary of claims to include in token
        expires_delta: Optional custom expiration time
        
    Returns:
        str: Encoded JWT token
    """
    # Copy data to avoid modifying original
    to_encode = data.copy()
    
    # SECURITY: Set expiration time
    # Default: 15 minutes (short to limit damage if stolen)
    # Can be customized for different use cases
    expire = datetime.utcnow() + (
        expires_delta if expires_delta else timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    
    # SECURITY: Sign token with ACCESS_TOKEN_SECRET
    # - HS256 algorithm (HMAC with SHA-256)
    # - Symmetric signing (same key for sign and verify)
    # - Prevents tampering (any change invalidates signature)
    return jwt.encode(
        to_encode,
        settings.ACCESS_TOKEN_SECRET,
        algorithm=settings.ALGORITHM,
    )


def create_refresh_token(data: dict[str, Any], expires_delta: timedelta | None = None) -> str:
    """
    Create a JWT refresh token.
    
    SECURITY DIFFERENCES FROM ACCESS TOKEN:
    - Longer expiration time (days/weeks vs minutes)
    - Used only to get new access tokens
    - Must be stored securely (DB backed for revocation)
    
    WHY SEPARATE SECRETS (Recommended):
    - In high-security setups, use different signing keys
    - Here we use the same key for simplicity but different expiry logic
    
    Args:
        data: User data (sub)
        expires_delta: Optional custom expiration
        
    Returns:
        str: Encoded JWT refresh token
    """
    to_encode = data.copy()
    
    # SECURITY: Longer expiration for refresh tokens
    # - Default: 7 days
    # - Allows user to stay logged in without re-entering password
    # - Revocation mechanism (DB check) mitigates risk of long life
    expire = datetime.utcnow() + (
        expires_delta if expires_delta else timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    )
    to_encode.update({"exp": expire})
    to_encode.update({"type": "refresh"})  # Explicit type claim
    
    # SECURITY: Add Unique ID (jti)
    # - Prevents token collisions if generated in same second
    # - Can be used for replay protection
    import uuid
    to_encode.update({"jti": str(uuid.uuid4())})
    
    # SECURITY: Sign refresh token with a DIFFERENT secret
    # - If refresh token storage is compromised, access-token secret is still safe
    # - See docs/02_threat_model.md for session / token theft scenarios
    return jwt.encode(
        to_encode,
        settings.REFRESH_TOKEN_SECRET,
        algorithm=settings.ALGORITHM,
    )


def _decode_token(token: str, *, secret: str) -> dict[str, Any]:
    """
    Internal helper to decode and verify a JWT using the given secret.
    
    This is used by:
    - decode_access_token()  -> ACCESS_TOKEN_SECRET
    - decode_refresh_token() -> REFRESH_TOKEN_SECRET
    """
    try:
        # SECURITY: Verify signature and expiration
        # - Raises JWTError if signature invalid
        # - Raises JWTError if token expired
        # - Raises JWTError if token malformed
        payload = jwt.decode(token, secret, algorithms=[settings.ALGORITHM])
        return payload
    except JWTError:
        # SECURITY: Fail-secure
        # Any error = treat as invalid token
        # Don't expose error details (prevents information disclosure)
        return {}


def decode_access_token(token: str) -> dict[str, Any]:
    """
    Decode and verify an **access token** (short-lived token sent on each request).
    
    This uses ACCESS_TOKEN_SECRET so that even if refresh-token storage is compromised,
    attackers still cannot forge access tokens.
    """
    return _decode_token(token, secret=settings.ACCESS_TOKEN_SECRET)


def decode_refresh_token(token: str) -> dict[str, Any]:
    """
    Decode and verify a **refresh token**.
    
    IMPORTANT:
    - Uses REFRESH_TOKEN_SECRET (different from ACCESS_TOKEN_SECRET)
    - Only the /auth/refresh and /auth/logout endpoints should ever accept refresh tokens
    - Regular API endpoints must **never** accept refresh tokens as access tokens
    """
    return _decode_token(token, secret=settings.REFRESH_TOKEN_SECRET)
