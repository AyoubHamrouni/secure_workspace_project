import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from datetime import datetime, timedelta

from app.main import app
from app.db.database import Base, get_db
from app.db.models import User
from app.core.config import settings

from sqlalchemy.pool import StaticPool

# Test database setup
SQLALCHEMY_DATABASE_URL = "sqlite://"
# Use StaticPool to share in-memory DB across connections
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, 
    connect_args={"check_same_thread": False}, 
    poolclass=StaticPool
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

def test_account_lockout_flow(client, db_session):
    # 1. Register
    client.post("/auth/register", json={"username": "lockout_user", "password": "StrongPassword1!"})
    
    # 2. Fail 5 times (MAX_LOGIN_ATTEMPTS)
    for i in range(settings.MAX_LOGIN_ATTEMPTS):
        response = client.post("/auth/login", json={"username": "lockout_user", "password": "WrongPassword"})
        assert response.status_code == 401
        assert "Incorrect username or password" in response.json()["detail"]
        
    # Verify DB state: User should be locked
    user = db_session.query(User).filter(User.username == "lockout_user").first()
    assert user.failed_login_attempts >= settings.MAX_LOGIN_ATTEMPTS
    assert user.locked_until is not None
    assert user.locked_until > datetime.utcnow()
    
    # 3. 6th attempt should be blocked (either by Rate Limit or Lockout)
    response = client.post("/auth/login", json={"username": "lockout_user", "password": "WrongPassword"})
    assert response.status_code in [401, 429]
    # If 401, check message. If 429, it's fine too.
    if response.status_code == 401:
        assert "Account is temporarily locked" in response.json()["detail"]
    
    # 4. Correct password should also fail
    response = client.post("/auth/login", json={"username": "lockout_user", "password": "StrongPassword1!"})
    assert response.status_code in [401, 429]

def test_successful_login_resets_counter(client, db_session):
    # Register
    client.post("/auth/register", json={"username": "reset_user", "password": "StrongPassword1!"})
    
    # Fail once
    client.post("/auth/login", json={"username": "reset_user", "password": "WrongPassword"})
    
    db_session.expire_all() # Ensure we get fresh data
    user = db_session.query(User).filter(User.username == "reset_user").first()
    assert user.failed_login_attempts == 1
    
    # Succeed
    client.post("/auth/login", json={"username": "reset_user", "password": "StrongPassword1!"})
    
    # Verify reset
    db_session.refresh(user)
    assert user.failed_login_attempts == 0
    assert user.locked_until is None
