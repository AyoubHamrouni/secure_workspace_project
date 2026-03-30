# app/workspaces/workspaces.py
"""
Workspace management endpoints with comprehensive security controls.

SECURITY ARCHITECTURE:
- Role-Based Access Control (RBAC) for all operations
- Workspace ownership model (owner has full control)
- Hierarchical permissions (owner > admin > member > viewer)
- Audit logging for all workspace modifications
- Automatic owner membership on creation

WORKSPACE ROLES:
- Owner: Full control (created workspace, can delete, assign roles)
- Admin: Can manage users but not assign roles or delete workspace
- Member: Can upload/modify own documents, view all documents
- Viewer: Read-only access to documents

SECURITY PRINCIPLES:
- Deny-by-Default: Explicit permission required for all actions
- Least Privilege: Users get minimum permissions needed
- Workspace Isolation: Users can only access workspaces they're members of
- Owner Protection: Owner cannot be removed or have role changed
"""

from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import User, Workspace, WorkspaceMembership
from app.db.schemas import (
    WorkspaceCreate,
    WorkspaceUpdate,
    WorkspaceOut,
    WorkspaceMembershipCreate,
    WorkspaceMembershipUpdate,
    WorkspaceMembershipOut
)
from app.core.dependencies import get_current_user
from app.core.authorization import AuthorizationService
from app.core.audit import AuditLogger, AuditEventType


router = APIRouter()


@router.post("/", response_model=WorkspaceOut, status_code=status.HTTP_201_CREATED)
def create_workspace(
    workspace_data: WorkspaceCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Create a new workspace. The creator automatically becomes the owner.
    
    SECURITY FLOW:
    1. Create workspace with current user as owner
    2. Automatically create owner membership
    3. Audit log the creation
    
    SECURITY MEASURES:
    - Automatic owner assignment (creator owns workspace)
    - Automatic membership creation (owner is also a member)
    - Audit logging (track workspace creation)
    
    WHY AUTOMATIC OWNER MEMBERSHIP:
    - Ensures creator always has access
    - Simplifies permission checks (all permissions are membership-based)
    - Prevents orphaned workspaces
    
    Args:
        workspace_data: Workspace name and description
        current_user: Authenticated user (becomes owner)
        db: Database session
        
    Returns:
        WorkspaceOut: Created workspace
    """
    # STEP 1: Create workspace
    # SECURITY: Owner is set to current user (creator owns workspace)
    new_workspace = Workspace(
        name=workspace_data.name,
        description=workspace_data.description,
        owner_id=current_user.id
    )
    db.add(new_workspace)
    db.flush()  # Get the workspace ID before creating membership
    
    # STEP 2: Automatically add creator as owner in memberships
    # SECURITY: This is CRITICAL for authorization to work
    # - All permissions are checked via WorkspaceMembership
    # - Without this, owner wouldn't be able to access their own workspace
    # - Owner role gives full control over workspace
    membership = WorkspaceMembership(
        user_id=current_user.id,
        workspace_id=new_workspace.id,
        role="owner"
    )
    db.add(membership)
    db.commit()
    db.refresh(new_workspace)
    
    # STEP 3: Audit log the creation
    # SECURITY: Track workspace creation for compliance and monitoring
    AuditLogger.log_resource_modification(
        event_type=AuditEventType.WORKSPACE_CREATED,
        user_id=current_user.id,
        username=current_user.username,
        resource_type="workspace",
        resource_id=new_workspace.id,
        details={"name": workspace_data.name}
    )
    
    return new_workspace


@router.get("/{workspace_id}", response_model=WorkspaceOut)
def get_workspace(
    workspace_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Get workspace details. Requires workspace:view permission.
    
    SECURITY FLOW:
    1. Verify workspace exists
    2. Check view permission (owner/admin/member can view)
    3. Return workspace details
    
    SECURITY MEASURES:
    - Authorization check (must be workspace member)
    - Workspace existence check (prevent IDOR)
    
    WHO CAN VIEW:
    - Owner: Yes
    - Admin: Yes
    - Member: Yes
    - Viewer: No (viewers can only see documents, not workspace details)
    """
    # STEP 1: Verify workspace exists
    # SECURITY: Prevents IDOR - can't access non-existent workspaces
    workspace = AuthorizationService.verify_workspace_exists(db, workspace_id)
    
    # STEP 2: Check permission
    # SECURITY: Must be owner/admin/member to view workspace details
    # Viewers cannot view workspace details (only documents)
    AuthorizationService.require_permission(
        db, 
        current_user.id,
        current_user.username,
        workspace_id, 
        "workspace:view"
    )
    
    return workspace


from fastapi import Query
from app.core.config import settings

@router.get("/", response_model=List[WorkspaceOut])
def list_workspaces(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    skip: int = Query(0, ge=0, description="Number of workspaces to skip"),
    limit: int = Query(settings.DEFAULT_PAGE_SIZE, ge=1, le=settings.MAX_PAGE_SIZE, description="Max number of workspaces to return")
):
    """
    List all workspaces the current user is a member of.
    Supports pagination.
    """
    memberships = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.user_id == current_user.id
    ).all()
    
    workspace_ids = [m.workspace_id for m in memberships]
    
    # Apply pagination
    workspaces = db.query(Workspace).filter(
        Workspace.id.in_(workspace_ids)
    ).offset(skip).limit(limit).all()
    
    return workspaces


@router.put("/{workspace_id}", response_model=WorkspaceOut)
def update_workspace(
    workspace_id: int,
    workspace_data: WorkspaceUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Update workspace. Requires workspace:update permission (owner only).
    """
    # Verify workspace exists
    workspace = AuthorizationService.verify_workspace_exists(db, workspace_id)
    
    # Check permission
    # NOTE FOR BEGINNERS:
    # require_permission() takes:
    #   (db_session, user_id, username, workspace_id, action, resource_owner_id?)
    # Here we pass the current user's id + username and ask:
    #   \"Is this user allowed to perform 'workspace:update' on this workspace?\"
    AuthorizationService.require_permission(
        db,
        current_user.id,
        current_user.username,
        workspace_id,
        "workspace:update",
    )
    
    # Update fields
    if workspace_data.name is not None:
        workspace.name = workspace_data.name
    if workspace_data.description is not None:
        workspace.description = workspace_data.description
    
    db.commit()
    db.refresh(workspace)
    
    return workspace


@router.delete("/{workspace_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_workspace(
    workspace_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Delete workspace. Requires workspace:delete permission (owner only).
    
    SECURITY FLOW:
    1. Verify workspace exists
    2. Check delete permission (owner only)
    3. Delete workspace (cascade deletes memberships and documents)
    4. Audit log the deletion
    
    SECURITY MEASURES:
    - Owner-only operation (most destructive action)
    - Cascade deletion (removes all related data)
    - Audit logging (track workspace deletions)
    
    CASCADE DELETION:
    - WorkspaceMemberships: Automatically deleted
    - Documents: Automatically deleted (database records)
    - Files: Should be deleted separately (TODO: add cleanup)
    
    WHY OWNER-ONLY:
    - Prevents accidental or malicious deletion by admins
    - Ensures only creator can destroy workspace
    - Protects against data loss
    """
    # STEP 1: Verify workspace exists
    workspace = AuthorizationService.verify_workspace_exists(db, workspace_id)
    
    # STEP 2: Check permission
    # SECURITY: Only owner can delete workspace
    # This is the most destructive action, so it's restricted to owner only
    AuthorizationService.require_permission(
        db, 
        current_user.id,
        current_user.username,
        workspace_id, 
        "workspace:delete"
    )
    
    # STEP 3: Audit log the deletion BEFORE deleting
    # SECURITY: Log before deletion so we have workspace details
    AuditLogger.log_resource_modification(
        event_type=AuditEventType.WORKSPACE_DELETED,
        user_id=current_user.id,
        username=current_user.username,
        resource_type="workspace",
        resource_id=workspace.id,
        details={"name": workspace.name}
    )
    
    # STEP 4: Delete workspace
    # SECURITY: Cascade deletion removes all memberships and documents
    # PHYSICAL CLEANUP: Remove workspace listing from disk
    
    # Define upload directory (should match documents.py)
    # in a real app, this should be in config
    from pathlib import Path
    import shutil
    import logging
    
    UPLOAD_DIR = Path("./uploads")
    workspace_dir = UPLOAD_DIR / f"workspace_{workspace_id}"
    
    if workspace_dir.exists():
        try:
            shutil.rmtree(workspace_dir)
        except Exception as e:
            # Log error but continue (database cleanup is more important)
            logging.error(f"Failed to delete workspace directory {workspace_dir}: {e}")

    db.delete(workspace)
    db.commit()


# ============= Workspace Membership Management =============

@router.post("/{workspace_id}/users", response_model=WorkspaceMembershipOut, status_code=status.HTTP_201_CREATED)
def add_user_to_workspace(
    workspace_id: int,
    membership_data: WorkspaceMembershipCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Add a user to workspace. Requires user:add permission (owner/admin).
    """
    # Verify workspace exists
    AuthorizationService.verify_workspace_exists(db, workspace_id)
    
    # Check permission
    AuthorizationService.require_permission(
        db,
        current_user.id,
        current_user.username,
        workspace_id,
        "user:add",
    )
    
    # STEP 2: Find target user by username
    target_user = db.query(User).filter(User.username == membership_data.username).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target identity not found in node network"
        )

    # STEP 3: Check if user already a member
    existing = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.user_id == target_user.id,
        WorkspaceMembership.workspace_id == workspace_id
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Identity already linked to this workspace"
        )
    
    # STEP 4: Create membership
    membership = WorkspaceMembership(
        user_id=target_user.id,
        workspace_id=workspace_id,
        role=membership_data.role
    )
    db.add(membership)
    db.commit()
    db.refresh(membership)

    # STEP 5: Audit log
    AuditLogger.log_resource_modification(
        event_type=AuditEventType.WORKSPACE_ROLE_CHANGED, # generic role/membership event
        user_id=current_user.id,
        username=current_user.username,
        resource_type="workspace_membership",
        resource_id=membership.id,
        details={"target_username": target_user.username, "role": membership.role}
    )
    
    return membership


@router.delete("/{workspace_id}/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_user_from_workspace(
    workspace_id: int,
    user_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Remove a user from workspace. Requires user:remove permission (owner/admin).
    Cannot remove the workspace owner.
    """
    # Verify workspace exists
    workspace = AuthorizationService.verify_workspace_exists(db, workspace_id)
    
    # Check permission
    AuthorizationService.require_permission(
        db,
        current_user.id,
        current_user.username,
        workspace_id,
        "user:remove",
    )
    
    # Prevent removing the owner
    if user_id == workspace.owner_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot remove workspace owner"
        )
    
    # Find and delete membership
    membership = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.user_id == user_id,
        WorkspaceMembership.workspace_id == workspace_id
    ).first()
    
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User is not a member of this workspace"
        )
    
    db.delete(membership)
    db.commit()


@router.put("/{workspace_id}/users/{user_id}", response_model=WorkspaceMembershipOut)
def change_user_role(
    workspace_id: int,
    user_id: int,
    role_data: WorkspaceMembershipUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Change a user's role in workspace. Requires user:change_role permission (owner only).
    Cannot change the owner's role.
    
    SECURITY FLOW:
    1. Verify workspace exists
    2. Check change_role permission (owner only)
    3. Prevent changing owner's role
    4. Update role
    5. Audit log the change
    
    SECURITY MEASURES:
    - Owner-only operation (prevents privilege escalation)
    - Owner protection (can't change owner's role)
    - Audit logging (track role changes)
    
    WHY OWNER-ONLY:
    - Prevents privilege escalation (admin promoting themselves to owner)
    - Ensures only owner can manage permissions
    - Critical security control
    
    PRIVILEGE ESCALATION PREVENTION:
    - Only owner can change roles
    - Owner's role cannot be changed
    - Prevents admin from becoming owner
    - Prevents member from becoming admin
    """
    # STEP 1: Verify workspace exists
    workspace = AuthorizationService.verify_workspace_exists(db, workspace_id)
    
    # STEP 2: Check permission
    # SECURITY: Only owner can change roles
    # This prevents privilege escalation attacks
    AuthorizationService.require_permission(
        db, 
        current_user.id,
        current_user.username,
        workspace_id, 
        "user:change_role"
    )
    
    # STEP 3: Prevent changing owner's role
    # SECURITY: Owner protection
    # - Owner's role is permanent
    # - Prevents accidental demotion of owner
    # - Prevents malicious role changes
    if user_id == workspace.owner_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot change workspace owner's role"
        )
    
    # STEP 4: Find membership
    membership = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.user_id == user_id,
        WorkspaceMembership.workspace_id == workspace_id
    ).first()
    
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User is not a member of this workspace"
        )
    
    # STEP 5: Audit log the role change BEFORE updating
    # SECURITY: Track role changes for security monitoring
    old_role = membership.role
    AuditLogger.log_resource_modification(
        event_type=AuditEventType.WORKSPACE_ROLE_CHANGED,
        user_id=current_user.id,
        username=current_user.username,
        resource_type="workspace_membership",
        resource_id=membership.id,
        details={
            "workspace_id": workspace_id,
            "target_user_id": user_id,
            "old_role": old_role,
            "new_role": role_data.role
        }
    )
    
    # STEP 6: Update role
    membership.role = role_data.role
    db.commit()
    db.refresh(membership)
    
    return membership


@router.get("/{workspace_id}/users", response_model=List[WorkspaceMembershipOut])
def list_workspace_members(
    workspace_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    List all members of a workspace.
    """
    # Verify workspace exists
    AuthorizationService.verify_workspace_exists(db, workspace_id)
    
    # Check permission (must be a member to see other members)
    AuthorizationService.require_permission(
        db,
        current_user.id,
        current_user.username,
        workspace_id,
        "workspace:view"
    )
    
    members = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.workspace_id == workspace_id
    ).all()
    
    return members
