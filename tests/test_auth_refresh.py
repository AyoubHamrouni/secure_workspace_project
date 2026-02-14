import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from datetime import datetime, timedelta
import jwt

from app.main import app
from app.db.database import Base, get_db
from app.db.models import User, RefreshToken
from app.core.config import settings

# Test database setup
# For tests we use an **in-memory** SQLite database.
# - sqlite://            -> in-memory DB
# - StaticPool           -> reuse the same connection across the whole test run
# - check_same_thread    -> needed for SQLite with FastAPI's test client
SQLALCHEMY_DATABASE_URL = "sqlite://"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(scope="module")
def client():
    # Create tables
    Base.metadata.create_all(bind=engine)
    yield TestClient(app)
    # Drop tables
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

def test_login_returns_refresh_token(client, db_session):
    # Register user
    client.post("/auth/register", json={"username": "refresh_user", "password": "StrongPassword1!"})
    
    # Login
    response = client.post("/auth/login", json={"username": "refresh_user", "password": "StrongPassword1!"})
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"
    
    # Verify DB storage
    token = db_session.query(RefreshToken).filter(RefreshToken.token == data["refresh_token"]).first()
    assert token is not None
    assert token.user.username == "refresh_user"
    assert token.revoked is False

def test_refresh_token_flow(client, db_session):
    # Login to get tokens
    response = client.post("/auth/login", json={"username": "refresh_user", "password": "StrongPassword1!"})
    refresh_token = response.json()["refresh_token"]
    old_access_token = response.json()["access_token"]
    
    # Use refresh token
    response = client.post("/auth/refresh", json={"refresh_token": refresh_token})
    assert response.status_code == 200
    new_data = response.json()
    
    # Verify new tokens
    assert new_data["access_token"] != old_access_token
    
    # Check JTI to ensure randomness
    # NOTE:
    # - Refresh tokens are signed with REFRESH_TOKEN_SECRET (not SECRET_KEY)
    #   according to app/core/security.py.
    # - For learning: this separation means that even if the refresh-token
    #   storage/database is compromised, attackers still cannot create valid
    #   access tokens without ACCESS_TOKEN_SECRET.
    new_payload = jwt.decode(
        new_data["refresh_token"],
        settings.REFRESH_TOKEN_SECRET,
        algorithms=[settings.ALGORITHM],
    )
    old_payload = jwt.decode(
        refresh_token,
        settings.REFRESH_TOKEN_SECRET,
        algorithms=[settings.ALGORITHM],
    )
    assert "jti" in new_payload
    assert new_payload["jti"] != old_payload["jti"]
    
    assert new_data["refresh_token"] != refresh_token # Rotation checks
    
    # Verify old token is revoked (Rotation)
    old_db_token = db_session.query(RefreshToken).filter(RefreshToken.token == refresh_token).first()
    assert old_db_token.revoked is True
    
    # Verify new token is active
    new_db_token = db_session.query(RefreshToken).filter(RefreshToken.token == new_data["refresh_token"]).first()
    assert new_db_token.revoked is False

def test_logout_revokes_token(client, db_session):
    # Login
    response = client.post("/auth/login", json={"username": "refresh_user", "password": "StrongPassword1!"})
    refresh_token = response.json()["refresh_token"]
    
    # Logout
    response = client.post("/auth/logout", json={"refresh_token": refresh_token})
    assert response.status_code == 204
    
    # Verify revocation
    db_token = db_session.query(RefreshToken).filter(RefreshToken.token == refresh_token).first()
    assert db_token.revoked is True
    
    # Try to use it again -> Should fail
    response = client.post("/auth/refresh", json={"refresh_token": refresh_token})
    assert response.status_code == 401
    assert response.json()["detail"] == "Token has been revoked"

def test_cannot_use_revoked_token(client, db_session):
    # Login
    response = client.post("/auth/login", json={"username": "refresh_user", "password": "StrongPassword1!"})
    refresh_token = response.json()["refresh_token"]
    
    # Manually revoke
    db_token = db_session.query(RefreshToken).filter(RefreshToken.token == refresh_token).first()
    db_token.revoked = True
    db_session.commit()
    
    # Try refresh
    response = client.post("/auth/refresh", json={"refresh_token": refresh_token})
    assert response.status_code == 401

def test_invalid_refresh_token(client):
    response = client.post("/auth/refresh", json={"refresh_token": "invalid.token.here"})
    assert response.status_code == 401
