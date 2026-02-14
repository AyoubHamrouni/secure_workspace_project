# app/auth/auth.py
"""
Authentication endpoints for user registration, login, token refresh, and logout.

SECURITY ARCHITECTURE:
- Password-based authentication with bcrypt hashing
- JWT tokens for stateless authentication (Access Token)
- Stateful Refresh Tokens for secure session management and revocation
- Input validation to prevent injection attacks
- Audit logging for security monitoring

AUTHENTICATION FLOW:
1. User registers with username/password
2. User logs in -> Receives Access Token (short-lived) + Refresh Token (long-lived)
3. Access Token used for API requests
4. When Access Token expires -> User calls /refresh with Refresh Token
5. System verifies Refresh Token (DB check) -> Issues new Access + Refresh Token
6. User logs out -> Refresh Token is revoked in DB

WHY REFRESH TOKENS:
- Allows short-lived Access Tokens (security best practice)
- Enables immediate revocation (Logout) via DB check
- Better UX (stays logged in) without compromising security
"""

from datetime import datetime, timedelta
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import User, RefreshToken
from app.auth.schemas import UserCreate, LoginSchema, UserOut, Token, TokenRefresh
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_access_token,
    decode_refresh_token,
)
from app.core.validation import validate_password_strength, validate_username
from app.core.audit import AuditLogger, AuditEventType
from app.core.config import settings
from app.core.rate_limit import limiter


router = APIRouter()


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register(
    user: UserCreate,
    request: Request,
    db: Annotated[Session, Depends(get_db)]
):
    """
    Register a new user account.
    
    SECURITY MEASURES:
    1. Username validation (prevent injection, ensure uniqueness)
    2. Password strength validation (prevent weak passwords)
    3. Password hashing with bcrypt (one-way, salted, slow)
    4. Audit logging (track account creation)
    
    Args:
        user: User registration data
        request: FastAPI request object
        db: Database session
        
    Returns:
        UserOut: Created user object
    """
    # SECURITY: Validate username format and restrictions
    validate_username(user.username)
    
    # SECURITY: Validate password strength
    validate_password_strength(user.password)
    
    # SECURITY: Check if username already exists
    # Prevent duplicate accounts
    db_user = db.query(User).filter(User.username == user.username).first()
    if db_user:
        # AUDIT: Log failed registration attempt
        AuditLogger.log_event(
            event_type=AuditEventType.AUTH_REGISTER,
            username=user.username,
            ip_address=request.client.host if request.client else None,
            result="failure",
            error_message="Username already exists"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
    
    # SECURITY: Hash password with bcrypt
    hashed_password = hash_password(user.password)
    
    # Create new user in database
    new_user = User(
        username=user.username,
        hashed_password=hashed_password,
        role=user.role
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # AUDIT: Log successful registration
    AuditLogger.log_event(
        event_type=AuditEventType.AUTH_REGISTER,
        user_id=new_user.id,
        username=new_user.username,
        ip_address=request.client.host if request.client else None,
        result="success"
    )
    
    return new_user


@router.post("/login", response_model=Token)
@limiter.limit("5/minute")
def login(
    form_data: LoginSchema,
    request: Request,
    db: Annotated[Session, Depends(get_db)]
):
    """
    Authenticate user and issue JWT tokens (Access + Refresh).
    
    SECURITY MEASURES:
    1. Constant-time password comparison
    2. Generic error messages
    3. Audit logging
    4. Token Pair issuance (Access + Refresh)
    
    REFRESH TOKEN LOGIC:
    - Generates long-lived refresh token
    - Stores hash/token in DB for revocation capability
    """
    # Look up user by username
    user = db.query(User).filter(User.username == form_data.username).first()
    
    # SECURITY: Account Lockout Check
    # Prior to password verification to prevent resource exhaustion
    if user and user.locked_until and user.locked_until > datetime.utcnow():
        AuditLogger.log_auth_attempt(
            username=form_data.username,
            success=False,
            ip_address=request.client.host if request.client else None,
            error_message="Account locked"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is temporarily locked. Please try again later.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # SECURITY: Verify password (constant-time, generic error)
    if not user or not verify_password(form_data.password, user.hashed_password):
        # Handle failed attempt for existing user
        if user:
            user.failed_login_attempts += 1
            
            # Check if lockout threshold reached
            if user.failed_login_attempts >= settings.MAX_LOGIN_ATTEMPTS:
                user.locked_until = datetime.utcnow() + timedelta(minutes=settings.ACCOUNT_LOCKOUT_MINUTES)
                # Log the lockout event
                AuditLogger.log_event(
                    event_type=AuditEventType.SECURITY_SUSPICIOUS_ACTIVITY,
                    username=user.username,
                    ip_address=request.client.host if request.client else None,
                    result="failure",
                    error_message=f"Account locked after {user.failed_login_attempts} failed attempts"
                )
            
            db.commit()
            db.refresh(user)
            
        # AUDIT: Log failed login attempt
        AuditLogger.log_auth_attempt(
            username=form_data.username,
            success=False,
            ip_address=request.client.host if request.client else None,
            error_message="Invalid credentials"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # SECURITY: Reset lockout counters on success
    if user.failed_login_attempts > 0 or user.locked_until:
        user.failed_login_attempts = 0
        user.locked_until = None
        db.commit()
    
    # SECURITY: Generate Tokens
    access_token = create_access_token({"sub": user.username})
    refresh_token_str = create_refresh_token({"sub": user.username})
    
    # Store refresh token in DB
    # Uses configurable expiration
    expires_at = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    
    db_refresh_token = RefreshToken(
        token=refresh_token_str,
        user_id=user.id,
        expires_at=expires_at,
        revoked=False
    )
    db.add(db_refresh_token)
    db.commit()
    
    # AUDIT: Log successful login
    AuditLogger.log_auth_attempt(
        username=user.username,
        success=True,
        ip_address=request.client.host if request.client else None
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "refresh_token": refresh_token_str
    }


@router.post("/refresh", response_model=Token)
def refresh_token(
    token_data: TokenRefresh,
    request: Request,
    db: Annotated[Session, Depends(get_db)]
):
    """
    Get a new access token using a refresh token.
    
    SECURITY FLOW:
    1. Verify signature/expiry
    2. Check DB revocation status
    3. Issue new Access + Refresh tokens
    4. Rotate Refresh Token (revoke old, issue new)
    
    WHY ROTATION:
    - Detects token theft (if reused, we know it's compromised)
    - Limits lifetime of any single token string
    """
    # 1. Verify signature and structure
    # NOTE FOR BEGINNERS:
    # - Here we are dealing with a **refresh token**, not an access token.
    # - That is why we call decode_refresh_token(), which uses REFRESH_TOKEN_SECRET
    #   under the hood (see app/core/security.py for details).
    payload = decode_refresh_token(token_data.refresh_token)
    username = payload.get("sub")
    token_type = payload.get("type")
    
    if not username or token_type != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    # 2. Check DB state
    stored_token = db.query(RefreshToken).filter(
        RefreshToken.token == token_data.refresh_token
    ).first()
    
    if not stored_token:
        # Potential theft or manufactured token
        AuditLogger.log_event(
            event_type=AuditEventType.SECURITY_SUSPICIOUS_ACTIVITY,
            username=username,
            ip_address=request.client.host if request.client else None,
            result="failure",
            error_message="Unknown refresh token used"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    if stored_token.revoked:
        # Token reused after revocation - suspicious
        AuditLogger.log_event(
            event_type=AuditEventType.SECURITY_SUSPICIOUS_ACTIVITY,
            username=username,
            ip_address=request.client.host if request.client else None,
            result="failure",
            error_message="Revoked refresh token used"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    if stored_token.expires_at < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    # 3. Rotate Token
    # Revoke old one
    stored_token.revoked = True
    
    # Issue new pair
    new_access_token = create_access_token({"sub": username})
    new_refresh_token = create_refresh_token({"sub": username})
    
    # Store new
    new_expires_at = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    new_db_token = RefreshToken(
        token=new_refresh_token,
        user_id=stored_token.user_id,
        expires_at=new_expires_at,
        revoked=False
    )
    db.add(new_db_token)
    db.commit()
    
    # AUDIT: Log refresh
    AuditLogger.log_event(
        event_type=AuditEventType.AUTH_LOGIN_SUCCESS,
        user_id=stored_token.user_id,
        username=username,
        ip_address=request.client.host if request.client else None,
        result="success",
        details={"action": "token_refresh"}
    )
    
    return {
        "access_token": new_access_token,
        "token_type": "bearer",
        "refresh_token": new_refresh_token
    }


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    token_data: TokenRefresh,
    request: Request,
    db: Annotated[Session, Depends(get_db)]
):
    """
    Logout by revoking the refresh token.
    
    SECURITY ACTION:
    - Marks token as revoked in DB
    - Prevents future refreshes
    """
    # Attempt to decode to get username for logs (optional)
    username = "unknown"
    try:
        # We again use the refresh-token decoder because the client is sending
        # the refresh token to be revoked.
        payload = decode_refresh_token(token_data.refresh_token)
        username = payload.get("sub", "unknown")
    except Exception:
        # If decoding fails we still proceed to mark any matching DB token as revoked.
        # The username will simply remain "unknown" in the audit log entry.
        pass

    # Find and revoke
    stored_token = db.query(RefreshToken).filter(
        RefreshToken.token == token_data.refresh_token
    ).first()
    
    if stored_token:
        stored_token.revoked = True
        db.commit()
        
        # AUDIT: Log logout
        AuditLogger.log_event(
            event_type=AuditEventType.AUTH_LOGIN_SUCCESS, # using generic success event
            user_id=stored_token.user_id,
            username=username,
            ip_address=request.client.host if request.client else None,
            result="success",
            details={"action": "logout"}
        )
