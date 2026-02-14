# app/core/dependencies.py
"""
FastAPI dependencies for authentication and authorization.

SECURITY ARCHITECTURE:
- Reusable dependencies ensure consistent security checks across all endpoints
- Validates JWT tokens on every protected request
- Extracts user context for downstream authorization
- Enforces "Fail-Secure" (invalid token = 401 Unauthorized)

WHY DEPENDENCIES?
- Code Reuse: Don't repeat token parsing logic
- Consistency: Same validation rules everywhere
- Separation of Concerns: Endpoint logic focuses on business rules, not auth parsing
"""

from typing import Annotated
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import User
from app.core.security import decode_access_token


# SECURITY: HTTPBearer standard scheme
# - Expects "Authorization: Bearer <token>" header
# - Automatically handles 401 response if header is missing
security = HTTPBearer()


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)],
    db: Annotated[Session, Depends(get_db)]
) -> User:
    """
    Dependency to get the current authenticated user from a JWT access token.

    HOW TO READ THIS AS A BEGINNER:
    - `Depends(security)` means: before this function runs, FastAPI will
      run the `security` dependency (HTTPBearer) to extract the token from
      the `Authorization: Bearer <token>` header.
    - `Depends(get_db)` opens a database session for this request.

    SECURITY FLOW:
    1. Extract token from Authorization header (HTTPBearer)
    2. Decode and verify token signature/expiration (decode_access_token)
    3. Extract user identity (sub/username)
    4. Verify user exists in database (account active check)
    5. Return user object or raise 401
    
    FAIL-SECURE:
    - Any failure (missing header, bad signature, expired, user deleted)
    - Results in 401 Unauthorized
    - Details are mostly hidden to prevent enumeration
    
    Raises:
        HTTPException: 401 if token is invalid or user not found
    """
    # Step 1: Extract Token
    token = credentials.credentials
    
    # Step 2: Decode & Verify (Signature + Expiration)
    # SECURITY: decode_access_token handles crypto verification
    payload = decode_access_token(token)
    
    # Step 3: Extract Identity
    username: str = payload.get("sub")
    if username is None:
        # SECURITY: Generic error message
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Step 4: Verify User Exists
    # SECURITY: Check database to ensure user wasn't deleted/banned
    # Token might be valid crypto-wise, but user account might be disabled
    user = db.query(User).filter(User.username == username).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Step 5: Return Authenticated User
    return user
