import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import time

from app.main import app
from app.main import app
from app.db.database import Base, get_db
from app.db.models import User  # Explicit import to register models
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

def test_login_rate_limit(client):
    # Register a user first (so login attempts act normally)
    client.post("/auth/register", json={"username": "limit_user", "password": "StrongPassword1!"})
    
    # 5 allowed attempts
    for i in range(5):
        response = client.post("/auth/login", json={"username": "limit_user", "password": "WrongPassword"})
        # Should be 401 (auth failure) or 200 (success), but NOT 429
        assert response.status_code in [200, 401]
        
    response = client.post("/auth/login", json={"username": "limit_user", "password": "WrongPassword"})
    assert response.status_code == 429
    # assert "Too Many Requests" in response.text
