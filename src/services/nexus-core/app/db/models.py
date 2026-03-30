from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Text, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="user")  # Global role (for future use)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # SECURITY: Account Lockout
    failed_login_attempts = Column(Integer, default=0)
    locked_until = Column(DateTime, nullable=True)

    # SECURITY: MFA (Multi-Factor Authentication)
    mfa_enabled = Column(Boolean, default=False)
    mfa_secret = Column(String, nullable=True)
    mfa_recovery_codes = Column(Text, nullable=True) # JSON string of hashed recovery codes

    # Relationships: how this table connects to others
    # In SQLAlchemy, `relationship()` does NOT create extra columns in the DB.
    # It just adds convenient Python attributes for navigation, for example:
    #   user.owned_workspaces -> list of Workspace objects
    #   workspace.owner      -> single User object
    workspace_memberships = relationship("WorkspaceMembership", back_populates="user", cascade="all, delete-orphan")
    owned_workspaces = relationship("Workspace", back_populates="owner", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="uploader", cascade="all, delete-orphan")
    
    # SECURITY: Relationship to refresh tokens allows "Logout All" functionality
    refresh_tokens = relationship("RefreshToken", back_populates="user", cascade="all, delete-orphan")
    
    # UI/System Preferences
    preferences = relationship("UserPreference", back_populates="user", uselist=False, cascade="all, delete-orphan")


class Workspace(Base):
    __tablename__ = "workspaces"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    owner = relationship("User", back_populates="owned_workspaces")
    memberships = relationship("WorkspaceMembership", back_populates="workspace", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="workspace", cascade="all, delete-orphan")


class WorkspaceMembership(Base):
    """Maps users to workspaces with specific roles"""
    __tablename__ = "workspace_memberships"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=False)
    role = Column(String, nullable=False)  # "owner", "admin", "member", "viewer"
    added_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="workspace_memberships")
    workspace = relationship("Workspace", back_populates="memberships")

    @property
    def username(self):
        return self.user.username if self.user else None


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    file_path = Column(String, nullable=False)  # Path to stored file
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=False)
    uploader_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    size_bytes = Column(Integer, nullable=True)
    mime_type = Column(String, nullable=True)
    
    # SECURITY: File Integrity
    # - checksum: SHA-256 hash of file content
    # - Detects file corruption or tampering at rest
    checksum = Column(String, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    workspace = relationship("Workspace", back_populates="documents")
    uploader = relationship("User", back_populates="documents")


class RefreshToken(Base):
    """
    Stateful refresh tokens for secure session management.
    
    SECURITY RATIONALE:
    - Stored in DB to allow revocation (Logout)
    - Linked to user to allow "Logout All Sessions"
    - Expiration enforced by DB check
    
    WHY NOT STATELESS?
    - Stateless refresh tokens can't be revoked immediately
    - We need immediate revocation for security (e.g. compromised device)
    """
    __tablename__ = "refresh_tokens"
    
    id = Column(Integer, primary_key=True, index=True)
    token = Column(String, unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    revoked = Column(Boolean, default=False)
    
    # Relationships
    user = relationship("User", back_populates="refresh_tokens")


class UserPreference(Base):
    """
    User-specific tactical UI and system preferences.
    
    SECURITY RATIONALE:
    - Stores UI preferences like scanlines and animations
    - Stores tactical settings like encryption level and stealth mode
    - Linked to user for personalization across sessions
    """
    __tablename__ = "user_preferences"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    scanlines = Column(Boolean, default=True)
    animations = Column(Boolean, default=True)
    encryption_level = Column(String, default="ULTRA")
    refresh_rate = Column(String, default="500ms")
    stealth_mode = Column(Boolean, default=False)
    
    # Relationships
    user = relationship("User", back_populates="preferences")
