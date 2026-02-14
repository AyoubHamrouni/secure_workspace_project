# app/auth/schemas.py

from pydantic import BaseModel, Field

class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "user"  # Pydantic V2: use only default value, no '...' when you have default

class UserOut(BaseModel):
    id: int
    username: str
    role: str

    model_config = {"from_attributes": True}  # V2 replacement for orm_mode

class LoginSchema(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    refresh_token: str  # New field for stateful session management

class TokenRefresh(BaseModel):
    refresh_token: str

