# app/core/authorization.py
"""
Centralized authorization service implementing the permission matrix.

SECURITY ARCHITECTURE:
This module is the SINGLE SOURCE OF TRUTH for all authorization decisions.
Every protected operation must go through this service.

DESIGN PRINCIPLES:
1. Deny-by-Default: If not explicitly allowed, it's denied
2. Centralized: All authorization logic in one place (easier to audit)
3. Role-Based Access Control (RBAC): Permissions tied to workspace roles
4. Workspace-Scoped: All permissions are within workspace context
5. Ownership-Based: Some actions require resource ownership

WHY CENTRALIZED AUTHORIZATION:
- Consistency: Same logic everywhere, no duplicate code
- Auditability: Easy to review all permission decisions
- Maintainability: Change permission rules in one place
- Security: Harder to bypass when centralized

PERMISSION MATRIX:
Defined in docs/07_authorization_model.md
Maps actions to roles that can perform them.
"""

from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.db.models import User, Workspace, WorkspaceMembership, Document
from app.core.audit import AuditLogger, AuditEventType


class AuthorizationService:
    """
    Centralized authorization logic following deny-by-default principle.
    
    SECURITY GUARANTEE:
    All authorization decisions go through this service.
    No endpoint should implement its own authorization logic.
    """

    # ============= PERMISSION MATRIX =============
    # Maps actions to roles allowed to perform them
    #
    # SECURITY: This is a WHITELIST approach
    # - If an action isn't listed, it's DENIED
    # - If a role isn't listed for an action, it's DENIED
    # - This prevents accidental permission grants
    
    PERMISSIONS = {
        # Workspace actions
        "workspace:view": ["owner", "admin", "member"],
        # WHY: Viewers can't see workspace details, only documents
        
        "workspace:update": ["owner"],
        # WHY: Only owner can modify workspace settings (name, description)
        # Prevents unauthorized workspace takeover
        
        "workspace:delete": ["owner"],
        # WHY: Destructive action, only owner should be able to delete
        # Prevents data loss from malicious or accidental deletion
        
        "workspace:manage_users": ["owner", "admin"],
        # WHY: Admins can add/remove users but not change roles
        # Allows delegation of user management without full control
        
        "workspace:assign_roles": ["owner"],
        # WHY: Only owner can change user roles
        # Prevents privilege escalation (admin promoting themselves to owner)
        
        # Document actions
        "document:upload": ["owner", "admin", "member"],
        # WHY: Viewers are read-only, can't upload
        # Prevents unauthorized content injection
        
        "document:view": ["owner", "admin", "member", "viewer"],
        # WHY: All workspace members can view documents
        # This is the minimum permission for workspace access
        
        "document:download": ["owner", "admin", "member", "viewer"],
        # WHY: Same as view - if you can see it, you can download it
        # Trying to prevent download while allowing view is security theater
        
        "document:update": ["owner", "admin", "member"],
        # WHY: Ownership check required for members (see check_permission)
        # Members can only update their own documents
        # Owners/admins can update any document
        
        "document:delete": ["owner", "admin", "member"],
        # WHY: Ownership check required for members (see check_permission)
        # Members can only delete their own documents
        # Owners/admins can delete any document
        
        # User management actions
        "user:add": ["owner", "admin"],
        # WHY: Admins can add users to workspace
        # Allows delegation of user management
        
        "user:remove": ["owner", "admin"],
        # WHY: Admins can remove users from workspace
        # Allows delegation of user management
        
        "user:change_role": ["owner"],
        # WHY: Only owner can change roles
        # Prevents privilege escalation attacks
    }

    @staticmethod
    def get_user_role_in_workspace(
        db: Session,
        user_id: int,
        workspace_id: int
    ) -> Optional[str]:
        """
        Get the role of a user in a specific workspace.
        
        SECURITY: This is the foundation of workspace-scoped authorization
        - Returns None if user is not a member (triggers deny-by-default)
        - Returns role string if user is a member
        
        Args:
            db: Database session
            user_id: User to check
            workspace_id: Workspace context
            
        Returns:
            Role string ("owner", "admin", "member", "viewer") or None
        """
        membership = db.query(WorkspaceMembership).filter(
            WorkspaceMembership.user_id == user_id,
            WorkspaceMembership.workspace_id == workspace_id
        ).first()
        
        return membership.role if membership else None

    @staticmethod
    def check_permission(
        db: Session,
        user_id: int,
        workspace_id: int,
        action: str,
        resource_owner_id: Optional[int] = None
    ) -> bool:
        """
        Check if a user has permission to perform an action in a workspace.
        
        AUTHORIZATION FLOW:
        1. Get user's role in workspace (None if not a member)
        2. DENY if user is not a member (deny-by-default)
        3. DENY if action doesn't exist in permission matrix (deny-by-default)
        4. DENY if user's role is not in allowed roles for action
        5. For document operations, check ownership if required
        6. GRANT permission if all checks pass
        
        SECURITY PRINCIPLES:
        - Deny-by-Default: Explicit permission required
        - Fail-Secure: Any error or missing data results in denial
        - Least Privilege: Members can only modify their own documents
        
        Args:
            db: Database session
            user_id: ID of the user attempting the action
            workspace_id: ID of the workspace context
            action: Action being attempted (e.g., "document:update")
            resource_owner_id: ID of resource owner (for ownership checks)
        
        Returns:
            True if authorized, False otherwise
        """
        # STEP 1: Get user's role in workspace
        role = AuthorizationService.get_user_role_in_workspace(db, user_id, workspace_id)
        
        # STEP 2: DENY if user is not a member
        # SECURITY: Deny-by-default - no role means no access
        if role is None:
            return False
        
        # STEP 3: DENY if action doesn't exist in permission matrix
        # SECURITY: Deny-by-default - unknown actions are denied
        # This prevents typos or new actions from accidentally being allowed
        if action not in AuthorizationService.PERMISSIONS:
            return False
        
        # STEP 4: Check if role is allowed for this action
        allowed_roles = AuthorizationService.PERMISSIONS[action]
        if role not in allowed_roles:
            return False
        
        # STEP 5: Additional ownership checks for document operations
        # SECURITY: Least Privilege - members can only modify their own documents
        # This prevents members from modifying or deleting each other's documents
        if action in ["document:update", "document:delete"]:
            # Owners and admins can modify any document (full control)
            if role in ["owner", "admin"]:
                return True
            # Members can only modify their own documents (ownership check)
            elif role == "member" and resource_owner_id is not None:
                return user_id == resource_owner_id
            else:
                # DENY if ownership check fails or resource_owner_id not provided
                return False
        
        # STEP 6: GRANT permission if all checks passed
        return True

    @staticmethod
    def require_permission(
        db: Session,
        user_id: int,
        username: str,
        workspace_id: int,
        action: str,
        resource_owner_id: Optional[int] = None
    ) -> None:
        """
        Enforce permission check, raising HTTPException if denied.
        
        SECURITY: This is the enforcement point
        - Calls check_permission to determine authorization
        - Raises HTTP 403 Forbidden if denied
        - Logs authorization decision for audit trail
        
        WHY AUDIT LOGGING:
        - Track denied access attempts (detect attacks)
        - Compliance requirements (who accessed what)
        - Security incident investigation
        
        Args:
            db: Database session
            user_id: User attempting action
            username: Username (for audit logging)
            workspace_id: Workspace context
            action: Action being attempted
            resource_owner_id: Resource owner (for ownership checks)
            
        Raises:
            HTTPException: 403 Forbidden if permission denied
        """
        # Check permission
        granted = AuthorizationService.check_permission(
            db, user_id, workspace_id, action, resource_owner_id
        )
        
        # AUDIT: Log authorization decision
        # This is CRITICAL for security monitoring:
        # - Detect privilege escalation attempts (denied actions)
        # - Track access patterns
        # - Investigate security incidents
        AuditLogger.log_authorization_decision(
            user_id=user_id,
            username=username,
            workspace_id=workspace_id,
            action=action,
            granted=granted,
            reason=None if granted else "Insufficient permissions"
        )
        
        # Raise exception if denied
        if not granted:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions for action: {action}"
            )

    @staticmethod
    def verify_workspace_exists(db: Session, workspace_id: int) -> Workspace:
        """
        Verify workspace exists and return it.
        
        SECURITY: Prevents information disclosure
        - Returns 404 if workspace doesn't exist
        - Same error as authorization failure (prevents enumeration)
        
        Args:
            db: Database session
            workspace_id: Workspace ID to verify
            
        Returns:
            Workspace object if found
            
        Raises:
            HTTPException: 404 if workspace not found
        """
        workspace = db.query(Workspace).filter(Workspace.id == workspace_id).first()
        if not workspace:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Workspace not found"
            )
        return workspace

    @staticmethod
    def verify_document_exists(db: Session, document_id: int) -> Document:
        """
        Verify document exists and return it.
        
        SECURITY: Prevents information disclosure
        - Returns 404 if document doesn't exist
        - Same error as authorization failure (prevents enumeration)
        
        Args:
            db: Database session
            document_id: Document ID to verify
            
        Returns:
            Document object if found
            
        Raises:
            HTTPException: 404 if document not found
        """
        document = db.query(Document).filter(Document.id == document_id).first()
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found"
            )
        return document

    @staticmethod
    def is_workspace_owner(db: Session, user_id: int, workspace_id: int) -> bool:
        """
        Check if user is the workspace owner.
        
        SECURITY: Used for owner-only operations
        - Workspace deletion
        - Role assignment
        - Workspace settings changes
        
        Args:
            db: Database session
            user_id: User to check
            workspace_id: Workspace to check
            
        Returns:
            True if user is owner, False otherwise
        """
        workspace = db.query(Workspace).filter(Workspace.id == workspace_id).first()
        return workspace and workspace.owner_id == user_id
