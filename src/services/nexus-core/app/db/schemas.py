from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional


# ============= Workspace Schemas =============
#
# NOTE FOR BEGINNERS:
# - These classes define what the API **accepts** and **returns**.
# - They are Pydantic models (not database tables) and are used to:
#   - validate incoming JSON from the client
#   - serialize ORM models (from SQLAlchemy) back to JSON responses

class WorkspaceBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None


class WorkspaceCreate(WorkspaceBase):
    pass


class WorkspaceUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None


class WorkspaceOut(WorkspaceBase):
    id: int
    owner_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ============= Workspace Membership Schemas =============

class WorkspaceMembershipBase(BaseModel):
    user_id: int
    workspace_id: int
    role: str = Field(..., pattern="^(owner|admin|member|viewer)$")


class WorkspaceMembershipCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50) # Invite by username
    role: str = Field(..., pattern="^(owner|admin|member|viewer)$")


class WorkspaceMembershipUpdate(BaseModel):
    role: str = Field(..., pattern="^(owner|admin|member|viewer)$")


class WorkspaceMembershipOut(BaseModel):
    id: int
    user_id: int
    username: Optional[str] = None
    workspace_id: int
    role: str
    added_at: datetime

    class Config:
        from_attributes = True


# ============= Document Schemas =============

class DocumentBase(BaseModel):
    filename: str


class DocumentCreate(DocumentBase):
    pass


class DocumentUpdate(BaseModel):
    filename: Optional[str] = None


class DocumentOut(DocumentBase):
    id: int
    workspace_id: int
    uploader_id: int
    size_bytes: Optional[int]
    mime_type: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ============= User Preference Schemas =============

class UserPreferenceBase(BaseModel):
    scanlines: bool = True
    animations: bool = True
    encryption_level: str = "ULTRA"
    refresh_rate: str = "500ms"
    stealth_mode: bool = False


class UserPreferenceUpdate(BaseModel):
    scanlines: Optional[bool] = None
    animations: Optional[bool] = None
    encryption_level: Optional[str] = None
    refresh_rate: Optional[str] = None
    stealth_mode: Optional[bool] = None


class UserPreferenceOut(UserPreferenceBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True
