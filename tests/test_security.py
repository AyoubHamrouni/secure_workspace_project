"""
Security tests for authorization and access control
Tests cover: authorization logic, privilege escalation, cross-workspace isolation, IDOR
"""

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.database import Base
from app.db.models import User, Workspace, WorkspaceMembership, Document
from app.core.authorization import AuthorizationService
from app.core.security import hash_password


# Test database setup
# For these **unit tests** we use an in-memory SQLite database instead of
# creating a real .db file on disk. This keeps tests:
# - fast (everything is in memory)
# - isolated (each test run starts from a clean database)
# - clean (no leftover test.db files in your project folder)
SQLALCHEMY_TEST_DATABASE_URL = "sqlite://"
engine = create_engine(
    SQLALCHEMY_TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function")
def db():
    """Create a fresh database for each test"""
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    yield db
    db.close()
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def setup_users(db):
    """Create test users"""
    users = {
        "owner": User(username="owner", hashed_password=hash_password("pass"), role="user"),
        "admin": User(username="admin", hashed_password=hash_password("pass"), role="user"),
        "member": User(username="member", hashed_password=hash_password("pass"), role="user"),
        "viewer": User(username="viewer", hashed_password=hash_password("pass"), role="user"),
        "outsider": User(username="outsider", hashed_password=hash_password("pass"), role="user"),
    }
    for user in users.values():
        db.add(user)
    db.commit()
    for user in users.values():
        db.refresh(user)
    return users


@pytest.fixture
def setup_workspace(db, setup_users):
    """Create a workspace with memberships"""
    users = setup_users
    
    workspace = Workspace(
        name="Test Workspace",
        description="Test workspace for security tests",
        owner_id=users["owner"].id
    )
    db.add(workspace)
    db.commit()
    db.refresh(workspace)
    
    # Add memberships
    memberships = [
        WorkspaceMembership(user_id=users["owner"].id, workspace_id=workspace.id, role="owner"),
        WorkspaceMembership(user_id=users["admin"].id, workspace_id=workspace.id, role="admin"),
        WorkspaceMembership(user_id=users["member"].id, workspace_id=workspace.id, role="member"),
        WorkspaceMembership(user_id=users["viewer"].id, workspace_id=workspace.id, role="viewer"),
    ]
    for membership in memberships:
        db.add(membership)
    db.commit()
    
    return workspace


@pytest.fixture
def setup_document(db, setup_users, setup_workspace):
    """Create a test document"""
    users = setup_users
    workspace = setup_workspace
    
    document = Document(
        filename="test.txt",
        file_path="/tmp/test.txt",
        workspace_id=workspace.id,
        uploader_id=users["member"].id,
        size_bytes=100,
        mime_type="text/plain"
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    
    return document


# ============= Authorization Service Tests =============

class TestAuthorizationService:
    """Test centralized authorization logic"""
    
    def test_get_user_role_in_workspace(self, db, setup_users, setup_workspace):
        """Test role retrieval"""
        users = setup_users
        workspace = setup_workspace
        
        assert AuthorizationService.get_user_role_in_workspace(db, users["owner"].id, workspace.id) == "owner"
        assert AuthorizationService.get_user_role_in_workspace(db, users["admin"].id, workspace.id) == "admin"
        assert AuthorizationService.get_user_role_in_workspace(db, users["member"].id, workspace.id) == "member"
        assert AuthorizationService.get_user_role_in_workspace(db, users["viewer"].id, workspace.id) == "viewer"
        assert AuthorizationService.get_user_role_in_workspace(db, users["outsider"].id, workspace.id) is None
    
    def test_workspace_view_permission(self, db, setup_users, setup_workspace):
        """Test workspace:view permission"""
        users = setup_users
        workspace = setup_workspace
        
        # Allowed: owner, admin, member
        assert AuthorizationService.check_permission(db, users["owner"].id, workspace.id, "workspace:view") is True
        assert AuthorizationService.check_permission(db, users["admin"].id, workspace.id, "workspace:view") is True
        assert AuthorizationService.check_permission(db, users["member"].id, workspace.id, "workspace:view") is True
        
        # Denied: viewer, outsider
        assert AuthorizationService.check_permission(db, users["viewer"].id, workspace.id, "workspace:view") is False
        assert AuthorizationService.check_permission(db, users["outsider"].id, workspace.id, "workspace:view") is False
    
    def test_workspace_update_permission(self, db, setup_users, setup_workspace):
        """Test workspace:update permission (owner only)"""
        users = setup_users
        workspace = setup_workspace
        
        # Only owner allowed
        assert AuthorizationService.check_permission(db, users["owner"].id, workspace.id, "workspace:update") is True
        
        # All others denied
        assert AuthorizationService.check_permission(db, users["admin"].id, workspace.id, "workspace:update") is False
        assert AuthorizationService.check_permission(db, users["member"].id, workspace.id, "workspace:update") is False
        assert AuthorizationService.check_permission(db, users["viewer"].id, workspace.id, "workspace:update") is False
        assert AuthorizationService.check_permission(db, users["outsider"].id, workspace.id, "workspace:update") is False
    
    def test_document_upload_permission(self, db, setup_users, setup_workspace):
        """Test document:upload permission"""
        users = setup_users
        workspace = setup_workspace
        
        # Allowed: owner, admin, member
        assert AuthorizationService.check_permission(db, users["owner"].id, workspace.id, "document:upload") is True
        assert AuthorizationService.check_permission(db, users["admin"].id, workspace.id, "document:upload") is True
        assert AuthorizationService.check_permission(db, users["member"].id, workspace.id, "document:upload") is True
        
        # Denied: viewer, outsider
        assert AuthorizationService.check_permission(db, users["viewer"].id, workspace.id, "document:upload") is False
        assert AuthorizationService.check_permission(db, users["outsider"].id, workspace.id, "document:upload") is False
    
    def test_document_view_permission(self, db, setup_users, setup_workspace):
        """Test document:view permission (all members)"""
        users = setup_users
        workspace = setup_workspace
        
        # All members allowed
        assert AuthorizationService.check_permission(db, users["owner"].id, workspace.id, "document:view") is True
        assert AuthorizationService.check_permission(db, users["admin"].id, workspace.id, "document:view") is True
        assert AuthorizationService.check_permission(db, users["member"].id, workspace.id, "document:view") is True
        assert AuthorizationService.check_permission(db, users["viewer"].id, workspace.id, "document:view") is True
        
        # Outsider denied
        assert AuthorizationService.check_permission(db, users["outsider"].id, workspace.id, "document:view") is False
    
    def test_user_management_permissions(self, db, setup_users, setup_workspace):
        """Test user:add and user:remove permissions"""
        users = setup_users
        workspace = setup_workspace
        
        # user:add - owner and admin
        assert AuthorizationService.check_permission(db, users["owner"].id, workspace.id, "user:add") is True
        assert AuthorizationService.check_permission(db, users["admin"].id, workspace.id, "user:add") is True
        assert AuthorizationService.check_permission(db, users["member"].id, workspace.id, "user:add") is False
        assert AuthorizationService.check_permission(db, users["viewer"].id, workspace.id, "user:add") is False
        
        # user:change_role - owner only
        assert AuthorizationService.check_permission(db, users["owner"].id, workspace.id, "user:change_role") is True
        assert AuthorizationService.check_permission(db, users["admin"].id, workspace.id, "user:change_role") is False


# ============= Ownership Tests =============

class TestOwnershipChecks:
    """Test ownership-based authorization for documents"""
    
    def test_member_can_delete_own_document(self, db, setup_users, setup_workspace, setup_document):
        """Members can delete their own documents"""
        users = setup_users
        workspace = setup_workspace
        document = setup_document
        
        # Member owns the document
        assert AuthorizationService.check_permission(
            db, users["member"].id, workspace.id, "document:delete", resource_owner_id=document.uploader_id
        ) is True
    
    def test_member_cannot_delete_others_document(self, db, setup_users, setup_workspace, setup_document):
        """Members cannot delete documents they don't own"""
        users = setup_users
        workspace = setup_workspace
        
        # Create another member
        other_member = User(username="other_member", hashed_password=hash_password("pass"), role="user")
        db.add(other_member)
        db.commit()
        db.refresh(other_member)
        
        # Add to workspace
        membership = WorkspaceMembership(user_id=other_member.id, workspace_id=workspace.id, role="member")
        db.add(membership)
        db.commit()
        
        # Try to delete document owned by original member
        document = setup_document
        assert AuthorizationService.check_permission(
            db, other_member.id, workspace.id, "document:delete", resource_owner_id=document.uploader_id
        ) is False
    
    def test_admin_can_delete_any_document(self, db, setup_users, setup_workspace, setup_document):
        """Admins can delete any document regardless of ownership"""
        users = setup_users
        workspace = setup_workspace
        document = setup_document
        
        # Admin doesn't own the document but can still delete
        assert AuthorizationService.check_permission(
            db, users["admin"].id, workspace.id, "document:delete", resource_owner_id=document.uploader_id
        ) is True
    
    def test_owner_can_delete_any_document(self, db, setup_users, setup_workspace, setup_document):
        """Owners can delete any document"""
        users = setup_users
        workspace = setup_workspace
        document = setup_document
        
        assert AuthorizationService.check_permission(
            db, users["owner"].id, workspace.id, "document:delete", resource_owner_id=document.uploader_id
        ) is True


# ============= Privilege Escalation Tests =============

class TestPrivilegeEscalation:
    """Test that users cannot escalate their privileges"""
    
    def test_member_cannot_assign_roles(self, db, setup_users, setup_workspace):
        """Members cannot assign roles"""
        users = setup_users
        workspace = setup_workspace
        
        assert AuthorizationService.check_permission(
            db, users["member"].id, workspace.id, "user:change_role"
        ) is False
    
    def test_admin_cannot_assign_roles(self, db, setup_users, setup_workspace):
        """Admins cannot assign roles (owner only)"""
        users = setup_users
        workspace = setup_workspace
        
        assert AuthorizationService.check_permission(
            db, users["admin"].id, workspace.id, "user:change_role"
        ) is False
    
    def test_viewer_cannot_upload(self, db, setup_users, setup_workspace):
        """Viewers cannot upload documents"""
        users = setup_users
        workspace = setup_workspace
        
        assert AuthorizationService.check_permission(
            db, users["viewer"].id, workspace.id, "document:upload"
        ) is False


# ============= Cross-Workspace Isolation Tests =============

class TestCrossWorkspaceIsolation:
    """Test that workspace boundaries are enforced"""
    
    def test_user_cannot_access_other_workspace(self, db, setup_users, setup_workspace):
        """Users cannot access workspaces they're not members of"""
        users = setup_users
        
        # Create second workspace
        workspace2 = Workspace(
            name="Other Workspace",
            description="Another workspace",
            owner_id=users["outsider"].id
        )
        db.add(workspace2)
        db.commit()
        db.refresh(workspace2)
        
        # Add outsider as owner of workspace2
        membership = WorkspaceMembership(
            user_id=users["outsider"].id,
            workspace_id=workspace2.id,
            role="owner"
        )
        db.add(membership)
        db.commit()
        
        # Member from workspace1 cannot access workspace2
        assert AuthorizationService.check_permission(
            db, users["member"].id, workspace2.id, "workspace:view"
        ) is False
    
    def test_document_isolation_across_workspaces(self, db, setup_users):
        """Documents are isolated per workspace"""
        users = setup_users
        
        # Create two workspaces
        ws1 = Workspace(name="WS1", owner_id=users["owner"].id)
        ws2 = Workspace(name="WS2", owner_id=users["outsider"].id)
        db.add(ws1)
        db.add(ws2)
        db.commit()
        db.refresh(ws1)
        db.refresh(ws2)
        
        # Add memberships
        db.add(WorkspaceMembership(user_id=users["owner"].id, workspace_id=ws1.id, role="owner"))
        db.add(WorkspaceMembership(user_id=users["outsider"].id, workspace_id=ws2.id, role="owner"))
        db.commit()
        
        # Create document in ws1
        doc = Document(
            filename="secret.txt",
            file_path="/tmp/secret.txt",
            workspace_id=ws1.id,
            uploader_id=users["owner"].id
        )
        db.add(doc)
        db.commit()
        
        # Outsider (owner of ws2) cannot access document from ws1
        assert AuthorizationService.check_permission(
            db, users["outsider"].id, ws1.id, "document:view"
        ) is False


# ============= IDOR Protection Tests =============

class TestIDORProtection:
    """Test Insecure Direct Object Reference protection"""
    
    def test_cannot_access_document_by_id_without_workspace_membership(self, db, setup_users, setup_workspace, setup_document):
        """Cannot access documents by ID without being workspace member"""
        users = setup_users
        workspace = setup_workspace
        document = setup_document
        
        # Outsider knows the document ID but cannot access it
        assert AuthorizationService.check_permission(
            db, users["outsider"].id, workspace.id, "document:view"
        ) is False
    
    def test_cannot_modify_workspace_without_ownership(self, db, setup_users, setup_workspace):
        """Cannot modify workspace by ID without being owner"""
        users = setup_users
        workspace = setup_workspace
        
        # Admin knows workspace ID but cannot update it
        assert AuthorizationService.check_permission(
            db, users["admin"].id, workspace.id, "workspace:update"
        ) is False


# ============= Deny-by-Default Tests =============

class TestDenyByDefault:
    """Test that access is denied by default"""
    
    def test_non_member_denied_all_actions(self, db, setup_users, setup_workspace):
        """Non-members are denied all actions"""
        users = setup_users
        workspace = setup_workspace
        
        actions = [
            "workspace:view", "workspace:update", "workspace:delete",
            "document:upload", "document:view", "document:download",
            "user:add", "user:remove", "user:change_role"
        ]
        
        for action in actions:
            assert AuthorizationService.check_permission(
                db, users["outsider"].id, workspace.id, action
            ) is False
    
    def test_invalid_action_denied(self, db, setup_users, setup_workspace):
        """Invalid actions are denied"""
        users = setup_users
        workspace = setup_workspace
        
        assert AuthorizationService.check_permission(
            db, users["owner"].id, workspace.id, "invalid:action"
        ) is False
