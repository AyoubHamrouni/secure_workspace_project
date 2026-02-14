import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import shutil
from pathlib import Path

from app.main import app
from app.db.database import Base, get_db
from app.core.config import settings

# Use in-memory DB for logic, but we need real file operations for this test
# So we'll use a temporary upload directory
SQLALCHEMY_DATABASE_URL = "sqlite://"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, 
    connect_args={"check_same_thread": False}, 
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Mock UPLOAD_DIR in documents.py and workspaces.py
# We effectively patch the Path object or just use a testing directory
TEST_UPLOAD_DIR = Path("./test_uploads")

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(scope="module")
def client():
    # Setup
    Base.metadata.create_all(bind=engine)
    
    # Patch UPLOAD_DIR
    # Since we can't easily patch the global variable in the module once imported,
    # we'll rely on the fact that the code uses Path("./uploads") relative to CWD.
    # We will run tests and then clean up "./uploads" if it's created, 
    # OR we can assume the code uses "./uploads" and we just check that.
    # For safety in this test, let's just use the actual logic and clean up after.
    
    yield TestClient(app)
    
    # Teardown
    Base.metadata.drop_all(bind=engine)
    if Path("./uploads").exists():
        shutil.rmtree("./uploads")

def test_full_user_flow(client):
    """
    Test a complete user journey:
    1. Register
    2. Login
    3. Create Workspace
    4. Upload Document
    5. List Documents
    6. Download Document
    7. Delete Document
    8. Delete Workspace (verify file cleanup)
    """
    # 1. Register
    reg_res = client.post("/auth/register", json={
        "username": "flow_user", 
        "password": "StrongPassword1!", 
        "email": "flow@example.com"
    })
    assert reg_res.status_code == 201
    
    # 2. Login
    login_res = client.post("/auth/login", json={
        "username": "flow_user", 
        "password": "StrongPassword1!"
    })
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    
    # 3. Create Workspace
    ws_res = client.post("/workspaces/", json={
        "name": "Flow Workspace",
        "description": "Integration Test"
    }, headers=headers)
    assert ws_res.status_code == 201
    ws_id = ws_res.json()["id"]
    
    # 4. Upload Document
    # Create dummy file
    file_content = b"Integration test content"
    files = {"file": ("test_doc.txt", file_content, "text/plain")}
    
    upload_res = client.post(
        f"/workspaces/{ws_id}/documents", 
        files=files, 
        headers=headers
    )
    assert upload_res.status_code == 201
    doc_id = upload_res.json()["id"]
    filename = upload_res.json()["filename"]
    owner_id = ws_res.json()["owner_id"]
    
    # Verify file exists on disk
    # The app uses ./uploads/workspace_{id}/{user_id}_{filename}
    # In tests, we rely on the app's UPLOAD_DIR which is ./uploads relative to CWD
    expected_path = Path(f"./uploads/workspace_{ws_id}/{owner_id}_{filename}")
    assert expected_path.exists(), f"File should exist at {expected_path}"
    
    # 5. List Documents
    list_res = client.get(f"/workspaces/{ws_id}/documents", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1
    assert list_res.json()[0]["id"] == doc_id
    
    # 6. Download Document
    dl_res = client.get(f"/documents/{doc_id}/download", headers=headers)
    assert dl_res.status_code == 200
    assert dl_res.content == file_content
    
    # 7. Delete Document
    # We'll stick to the plan: upload a second one to delete explicitly
    files2 = {"file": ("to_delete.txt", b"trash", "text/plain")}
    up2_res = client.post(f"/workspaces/{ws_id}/documents", files=files2, headers=headers)
    doc2_id = up2_res.json()["id"]
    doc2_filename = up2_res.json()["filename"]
    path2 = Path(f"./uploads/workspace_{ws_id}/{owner_id}_{doc2_filename}")
    assert path2.exists()
    
    del_res = client.delete(f"/documents/{doc2_id}", headers=headers)
    assert del_res.status_code == 204
    assert not path2.exists(), f"File should be deleted at {path2}"
    
    # 8. Delete Workspace (Check cleanup)
    # This should remove the workspace directory and all remaining files (test_doc.txt)
    ws_del_res = client.delete(f"/workspaces/{ws_id}", headers=headers)
    assert ws_del_res.status_code == 204
    
    # Verify workspace directory is gone
    workspace_dir = Path(f"./uploads/workspace_{ws_id}")
    assert not workspace_dir.exists(), f"Workspace directory should be deleted at {workspace_dir}"
    
    # Verify DB cleanup
    get_ws = client.get(f"/workspaces/{ws_id}", headers=headers)
    assert get_ws.status_code == 404

    # Cleanup manually if test fails (handled by fixture teardown mostly, but good to check)
