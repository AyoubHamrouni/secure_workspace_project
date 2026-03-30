# app/auth/preferences.py
"""
User preferences management endpoints.
Allows users to customize their tactical UI and system settings.
"""

from typing import Annotated
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import User, UserPreference
from app.db.schemas import UserPreferenceUpdate, UserPreferenceOut
from app.core.dependencies import get_current_user
from app.core.audit import AuditLogger, AuditEventType

router = APIRouter()


@router.get("/", response_model=UserPreferenceOut)
def get_preferences(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Get current user preferences.
    If preferences don't exist, they are created with default values.
    """
    prefs = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    
    if not prefs:
        # Create default preferences for new user
        prefs = UserPreference(user_id=current_user.id)
        db.add(prefs)
        db.commit()
        db.refresh(prefs)
        
    return prefs


@router.patch("/", response_model=UserPreferenceOut)
def update_preferences(
    prefs_data: UserPreferenceUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Update current user preferences.
    """
    prefs = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    
    if not prefs:
        prefs = UserPreference(user_id=current_user.id)
        db.add(prefs)
    
    # Update fields
    if prefs_data.scanlines is not None:
        prefs.scanlines = prefs_data.scanlines
    if prefs_data.animations is not None:
        prefs.animations = prefs_data.animations
    if prefs_data.encryption_level is not None:
        prefs.encryption_level = prefs_data.encryption_level
    if prefs_data.refresh_rate is not None:
        prefs.refresh_rate = prefs_data.refresh_rate
    if prefs_data.stealth_mode is not None:
        prefs.stealth_mode = prefs_data.stealth_mode
        
    db.commit()
    db.refresh(prefs)
    
    # Audit logging for settings change
    AuditLogger.log_event(
        event_type=AuditEventType.SECURITY_SUSPICIOUS_ACTIVITY, # or create a specific one
        user_id=current_user.id,
        username=current_user.username,
        action="update_preferences",
        result="success",
        details={
            "scanlines": prefs.scanlines,
            "encryption_level": prefs.encryption_level,
            "stealth_mode": prefs.stealth_mode
        }
    )
    
    return prefs
