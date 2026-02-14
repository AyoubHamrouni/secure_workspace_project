import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.db.database import Base, get_db
from app.db.models import User, Workspace, Document, WorkspaceMembership
from app.core.config import settings

# Use in-memory DB for speed and isolation
SQLALCHEMY_DATABASE_URL = "sqlite://"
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
    Base.metadata.create_all(bind=engine)
    yield TestClient(app)
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

@pytest.fixture
def auth_header(client):
    # Register and login to get token
    client.post("/auth/register", json={"username": "pag_user", "password": "StrongPassword1!"})
    response = client.post("/auth/login", json={"username": "pag_user", "password": "StrongPassword1!"})
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_workspace_pagination(client, auth_header, db_session):
    # Create 25 workspaces
    user = db_session.query(User).filter(User.username == "pag_user").first()
    for i in range(25):
        ws = Workspace(name=f"WS_{i}", owner_id=user.id)
        db_session.add(ws)
        db_session.flush()
        mem = WorkspaceMembership(user_id=user.id, workspace_id=ws.id, role="owner")
        db_session.add(mem)
    db_session.commit()
    
    # Test default limit (should be 20)
    response = client.get("/workspaces/", headers=auth_header)
    assert response.status_code == 200
    assert len(response.json()) == 20
    
    # Test custom limit
    response = client.get("/workspaces/?limit=10", headers=auth_header)
    assert response.status_code == 200
    assert len(response.json()) == 10
    
    # Test strict limit enforcement (limit=1000 -> receive max 100)
    # Note: Our implementation caps limit using Query(le=MAX_PAGE_SIZE)
    # validation will fail with 422 if limit > 100
    response = client.get("/workspaces/?limit=1000", headers=auth_header)
    assert response.status_code == 422  # validation error
    
    # Test offsets
    response = client.get("/workspaces/?limit=10&skip=20", headers=auth_header)
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 5  # 25 total - 20 skipped = 5 remaining

def test_document_pagination(client, auth_header, db_session):
    # Setup workspace
    user = db_session.query(User).filter(User.username == "pag_user").first()
    ws = Workspace(name="Doc_WS", owner_id=user.id)
    db_session.add(ws)
    db_session.flush()
    mem = WorkspaceMembership(user_id=user.id, workspace_id=ws.id, role="owner")
    db_session.add(mem)
    
    # Create 25 documents
    for i in range(25):
        doc = Document(
            filename=f"doc_{i}.txt", 
            file_path=f"/tmp/doc_{i}.txt", 
            workspace_id=ws.id,
            uploader_id=user.id,
            size_bytes=100
        )
        db_session.add(doc)
    db_session.commit()
    
    # Test default pagination
    response = client.get(f"/workspaces/{ws.id}/documents", headers=auth_header)
    assert response.status_code == 200
    assert len(response.json()) == 20
    
    # Test offset
    response = client.get(f"/workspaces/{ws.id}/documents?limit=10&skip=20", headers=auth_header)
    assert response.status_code == 200
    assert len(response.json()) == 5
