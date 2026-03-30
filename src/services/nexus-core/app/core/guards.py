# app/core/guards.py
"""
Centralized security guards for advanced authorization policies.

SECURITY ARCHITECTURE:
- Implements the "Guards" pattern for declarative security.
- Supports Role-Based Access Control (RBAC).
- Supports MFA-enforced actions (High-Security Mode).
"""

from fastapi import Depends, HTTPException, status
from typing import Annotated
from app.db.models import User
from app.core.dependencies import get_current_user

class SecurityGuard:
    @staticmethod
    def require_role(allowed_roles: list[str]):
        """
        Enforce target user role membership.
        """
        async def role_checker(current_user: Annotated[User, Depends(get_current_user)]):
            if current_user.role not in allowed_roles:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Insufficient authorization: Target role not identified."
                )
            return current_user
        return role_checker

    @staticmethod
    def require_mfa():
        """
        Enforce MFA activation for high-security endpoints.
        """
        async def mfa_checker(current_user: Annotated[User, Depends(get_current_user)]):
            if not current_user.mfa_enabled:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="MFA_REQUIRED: Elevated identity validation needed for this operation."
                )
            return current_user
        return mfa_checker

# Reusable Aliases for professional syntax
AdminOnly = SecurityGuard.require_role(["admin"])
MfaProtected = SecurityGuard.require_mfa()
