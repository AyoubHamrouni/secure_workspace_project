# app/auth/schemas.py

from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "user"  # Pydantic V2: use only default value, no '...' when you have default

class UserOut(BaseModel):
    id: int
    username: str
    role: str
    mfa_enabled: bool = False

    model_config = {"from_attributes": True}  # V2 replacement for orm_mode

class LoginSchema(BaseModel):
    username: str
    password: str
    mfa_code: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    refresh_token: str  # New field for stateful session management
    mfa_required: bool = False

class TokenRefresh(BaseModel):
    refresh_token: str

class MFASetup(BaseModel):
    secret: str
    qr_code_uri: str

class MFAVerify(BaseModel):
    code: str

class SessionOut(BaseModel):
    id: int
    token_prefix: str
    created_at: datetime
    expires_at: datetime
    revoked: bool
    is_current: bool = False

    model_config = {"from_attributes": True}

