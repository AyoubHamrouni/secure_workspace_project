# app/documents/documents.py
"""
Document management endpoints with comprehensive security controls.

SECURITY ARCHITECTURE:
- File upload validation (type, size, sanitization)
- Authorization checks before all operations
- Workspace-scoped file storage
- Audit logging for all document operations
- Secure file handling with error recovery

THREAT MODEL:
- Malicious file uploads (malware, scripts)
- Path traversal attacks via filenames
- Denial of service via large files
- Unauthorized access to documents
- IDOR (Insecure Direct Object Reference)

SECURITY CONTROLS:
1. Input Validation: File type, size, name sanitization
2. Authorization: Permission checks before all operations
3. Workspace Isolation: Files stored in workspace-specific directories
4. Audit Logging: Track all document operations
5. Error Handling: Secure cleanup on failures
"""

import os
import shutil
import hashlib
import uuid
import magic
from typing import Annotated, List
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import User, Document
from app.db.schemas import DocumentOut
from app.core.dependencies import get_current_user
from app.core.authorization import AuthorizationService
from app.core.validation import validate_file_upload, sanitize_filename
from app.core.audit import AuditLogger, AuditEventType
from app.core.config import settings


router = APIRouter()

# ============= File Storage Configuration =============

# SECURITY: Store files in a dedicated directory outside web root
# - Prevents direct web access to uploaded files
# - Requires authentication to download
# - Enables workspace-based isolation
UPLOAD_DIR = Path("./uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


@router.post("/workspaces/{workspace_id}/documents", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    workspace_id: int,
    file: UploadFile = File(...),
    current_user: Annotated[User, Depends(get_current_user)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """
    Upload a document to a workspace.
    
    SECURITY FLOW:
    1. Verify workspace exists (prevent IDOR)
    2. Check upload permission (authorization)
    3. Validate file (type, size, name)
    4. Sanitize filename (prevent path traversal)
    5. Store in workspace-specific directory (isolation)
    6. Create database record
    7. Audit log the upload
    
    SECURITY MEASURES:
    - File type whitelist (prevent malicious uploads)
    - File size limit (prevent DoS)
    - Filename sanitization (prevent path traversal)
    - Workspace isolation (prevent cross-workspace access)
    - Authorization check (prevent unauthorized uploads)
    
    ATTACK PREVENTION:
    - Malicious File Upload: File type validation
    - Path Traversal: Filename sanitization
    - DoS: File size limits
    - IDOR: Workspace existence check + authorization
    - Unauthorized Access: Permission check
    
    Args:
        workspace_id: ID of workspace to upload to
        file: File to upload (FastAPI UploadFile)
        current_user: Authenticated user (from JWT token)
        db: Database session
        
    Returns:
        DocumentOut: Created document metadata
        
    Raises:
        HTTPException 404: If workspace not found
        HTTPException 403: If user lacks upload permission
        HTTPException 400: If file validation fails
        HTTPException 413: If file too large
        HTTPException 500: If file save fails
    """
    # STEP 1: Verify workspace exists
    # SECURITY: Prevents IDOR - can't upload to non-existent workspace
    AuthorizationService.verify_workspace_exists(db, workspace_id)
    
    # STEP 2: Check permission
    # SECURITY: Only owner/admin/member can upload
    # Viewers are read-only
    AuthorizationService.require_permission(
        db, 
        current_user.id,
        current_user.username,
        workspace_id, 
        "document:upload"
    )
    
    # STEP 3: Validate file
    # SECURITY: Comprehensive validation
    # - File type whitelist (prevent malicious files)
    # - File size limit (prevent DoS)
    # - Filename validation (prevent path traversal)
    await validate_file_upload(file)
    
    # STEP 4: Sanitize filename
    # SECURITY: Remove path separators, null bytes, control characters
    # Prevents path traversal attacks like "../../../etc/passwd"
    sanitized_filename = sanitize_filename(file.filename)
    
    # STEP 5: Create workspace-specific directory
    # SECURITY: Workspace isolation
    # - Each workspace has its own directory
    # - Prevents cross-workspace file access
    # - Makes cleanup easier when workspace is deleted
    workspace_dir = UPLOAD_DIR / f"workspace_{workspace_id}"
    workspace_dir.mkdir(exist_ok=True)
    
    # STEP 6: Generate unique filename
    # SECURITY: Prevent filename collisions
    # - Prefix with user ID (track uploader)
    # - Add counter if file exists
    # - Keeps original filename for user convenience
    file_path = workspace_dir / f"{current_user.id}_{sanitized_filename}"
    counter = 1
    while file_path.exists():
        # Add counter to make filename unique
        name, ext = os.path.splitext(sanitized_filename)
        file_path = workspace_dir / f"{current_user.id}_{counter}_{name}{ext}"
        counter += 1
    
    # 1. Start checksum calculation and handle file stream
    sha256_hash = hashlib.sha256()
    file_content = await file.read()
    sha256_hash.update(file_content)
    checksum = sha256_hash.hexdigest()
    
    # SECURITY: Content-Aware File Type Validation (Magic Numbers)
    # - Prevents malicious files (e.g. .exe, .sh) from being uploaded as .png
    # - Detects true file type by examining the binary header
    import magic
    mime = magic.Magic(mime=True)
    detected_mime = mime.from_buffer(file_content[:2048])
    
    # Allowed Types (Tactical Subset)
    ALLOWED_MIMES = {
        "image/png", "image/jpeg", "image/gif", "image/webp",
        "application/pdf", "text/plain", "application/zip"
    }
    
    if detected_mime not in ALLOWED_MIMES:
        AuditLogger.log_event(
            event_type=AuditEventType.SECURITY_SUSPICIOUS_ACTIVITY,
            user_id=current_user.id,
            username=current_user.username,
            result="failure",
            error_message=f"Malicious file type blocked: {detected_mime}"
        )
        raise HTTPException(
            status_code=400, 
            detail=f"Security Violation: File type '{detected_mime}' is not permitted."
        )

    # 2. Secure Filename and Path
    # - Uses unique UUID to prevent file name collisions and path traversal
    # - Sanitizes original filename for metadata
    safe_filename = "".join([c for c in file.filename if c.isalnum() or c in "._- "]).strip()
    file_extension = os.path.splitext(safe_filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
    
    # 3. Save to disk
    try:
        with open(file_path, "wb") as buffer:
            buffer.write(file_content)
    except Exception as e:
        # SECURITY: Generic error message (don't expose internal paths)
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save file"
        )
    
    checksum = hash_sha256.hexdigest()
    
    # STEP 8: Get file metadata
    file_size = file_path.stat().st_size
    
    # STEP 9: Create document record in database
    document = Document(
        filename=sanitized_filename,  # Store sanitized name
        file_path=str(file_path),  # Full path for retrieval
        workspace_id=workspace_id,
        uploader_id=current_user.id,  # Track who uploaded
        size_bytes=file_size,
        mime_type=file.content_type,
        checksum=checksum  # Store integrity hash
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    
    # STEP 10: Audit log the upload
    # SECURITY: Track document uploads for:
    # - Compliance (who uploaded what and when)
    # - Security monitoring (detect unusual upload patterns)
    # - Incident investigation
    AuditLogger.log_resource_modification(
        event_type=AuditEventType.DOCUMENT_UPLOADED,
        user_id=current_user.id,
        username=current_user.username,
        resource_type="document",
        resource_id=document.id,
        details={
            "filename": sanitized_filename,
            "size_bytes": file_size,
            "workspace_id": workspace_id
        }
    )
    
    return document


@router.get("/documents/{document_id}", response_model=DocumentOut)
def get_document_metadata(
    document_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Get document metadata (not the file itself).
    
    SECURITY FLOW:
    1. Verify document exists
    2. Check view permission in document's workspace
    3. Return metadata only (not file content)
    
    SECURITY MEASURES:
    - Authorization check (prevent unauthorized access)
    - Workspace-scoped permission (can't view documents in other workspaces)
    - Metadata only (use /download for file content)
    
    Args:
        document_id: ID of document
        current_user: Authenticated user
        db: Database session
        
    Returns:
        DocumentOut: Document metadata
        
    Raises:
        HTTPException 404: If document not found
        HTTPException 403: If user lacks view permission
    """
    # STEP 1: Verify document exists
    # SECURITY: Prevents IDOR - can't access non-existent documents
    document = AuthorizationService.verify_document_exists(db, document_id)
    
    # STEP 2: Check permission
    # SECURITY: Must have view permission in document's workspace
    # This ensures workspace isolation - can't view documents from other workspaces
    AuthorizationService.require_permission(
        db, 
        current_user.id,
        current_user.username,
        document.workspace_id, 
        "document:view"
    )
    
    return document


from fastapi import Query
from app.db.models import WorkspaceMembership

@router.get("/documents", response_model=List[DocumentOut])
def list_all_documents(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    skip: int = Query(0, ge=0, description="Number of documents to skip"),
    limit: int = Query(settings.DEFAULT_PAGE_SIZE, ge=1, le=settings.MAX_PAGE_SIZE, description="Max number of documents to return")
):
    """
    List all documents across all workspaces the user is a member of.
    
    SECURITY FLOW:
    1. Get all workspace IDs the user is a member of
    2. Query documents matching those workspace IDs
    3. Apply pagination
    """
    # Get user's workspace memberships
    memberships = db.query(WorkspaceMembership).filter(
        WorkspaceMembership.user_id == current_user.id
    ).all()
    
    workspace_ids = [m.workspace_id for m in memberships]
    
    if not workspace_ids:
        return []
    
    # Query documents
    documents = db.query(Document).filter(
        Document.workspace_id.in_(workspace_ids)
    ).offset(skip).limit(limit).all()
    
    return documents


from fastapi import Query

@router.get("/workspaces/{workspace_id}/documents", response_model=List[DocumentOut])
def list_workspace_documents(
    workspace_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    skip: int = Query(0, ge=0, description="Number of documents to skip"),
    limit: int = Query(settings.DEFAULT_PAGE_SIZE, ge=1, le=settings.MAX_PAGE_SIZE, description="Max number of documents to return")
):
    """
    List all documents in a workspace.
    Supports pagination.
    
    SECURITY FLOW:
    1. Verify workspace exists
    2. Check view permission
    3. Return only documents in this workspace (paginated)
    
    SECURITY MEASURES:
    - Workspace isolation (only shows documents in specified workspace)
    - Authorization check (must be workspace member)
    - Pagination (prevention of DoS via large result sets)
    
    Args:
        workspace_id: ID of workspace
        current_user: Authenticated user
        db: Database session
        skip: Offset for pagination
        limit: Max records to return
        
    Returns:
        List[DocumentOut]: List of documents in workspace
        
    Raises:
        HTTPException 404: If workspace not found
        HTTPException 403: If user lacks view permission
    """
    # STEP 1: Verify workspace exists
    AuthorizationService.verify_workspace_exists(db, workspace_id)
    
    # STEP 2: Check permission
    # SECURITY: Must be workspace member to list documents
    AuthorizationService.require_permission(
        db, 
        current_user.id,
        current_user.username,
        workspace_id, 
        "document:view"
    )
    
    # STEP 3: Query documents
    # SECURITY: Filter by workspace_id ensures isolation
    # User can only see documents in workspaces they're members of
    # PAGINATION: Apply limit/offset
    documents = db.query(Document).filter(
        Document.workspace_id == workspace_id
    ).offset(skip).limit(limit).all()
    
    return documents


@router.get("/documents/{document_id}/download")
def download_document(
    document_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Download a document file.
    
    SECURITY FLOW:
    1. Verify document exists
    2. Check download permission
    3. Verify file exists on disk
    4. Return file with proper headers
    5. Audit log the download
    
    SECURITY MEASURES:
    - Authorization check (prevent unauthorized downloads)
    - File existence check (handle missing files gracefully)
    - Audit logging (track who downloads what)
    - Proper content-type headers (prevent MIME confusion)
    
    WHY SEPARATE DOWNLOAD ENDPOINT:
    - Allows different permissions for view vs download
    - Enables download tracking via audit logs
    - Can add rate limiting specifically for downloads
    
    Args:
        document_id: ID of document to download
        current_user: Authenticated user
        db: Database session
        
    Returns:
        FileResponse: File download
        
    Raises:
        HTTPException 404: If document or file not found
        HTTPException 403: If user lacks download permission
    """
    # STEP 1: Verify document exists
    document = AuthorizationService.verify_document_exists(db, document_id)
    
    # STEP 2: Check permission
    # SECURITY: Must have download permission in document's workspace
    AuthorizationService.require_permission(
        db, 
        current_user.id,
        current_user.username,
        document.workspace_id, 
        "document:download"
    )
    
    # STEP 3: Verify file exists on disk
    # SECURITY: Handle case where database record exists but file is missing
    # This can happen if file is manually deleted or storage fails
    file_path = Path(document.file_path)
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found on disk"
        )
    
    # STEP 4: Audit log the download
    # SECURITY: Track downloads for:
    # - Compliance (who accessed what data)
    # - Security monitoring (detect data exfiltration)
    # - Usage analytics
    AuditLogger.log_resource_modification(
        event_type=AuditEventType.DOCUMENT_DOWNLOADED,
        user_id=current_user.id,
        username=current_user.username,
        resource_type="document",
        resource_id=document.id,
        details={
            "filename": document.filename,
            "workspace_id": document.workspace_id
        }
    )
    
    # STEP 5: Return file
    # SECURITY: Proper content-type prevents MIME confusion attacks
    # - Use stored MIME type or fallback to generic binary
    # - Filename header allows browser to save with correct name
    return FileResponse(
        path=file_path,
        filename=document.filename,
        media_type=document.mime_type or "application/octet-stream"
    )


@router.delete("/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Delete a document.
    
    SECURITY FLOW:
    1. Verify document exists
    2. Check delete permission (includes ownership check for members)
    3. Delete file from disk
    4. Delete database record
    5. Audit log the deletion
    
    SECURITY MEASURES:
    - Ownership check (members can only delete their own documents)
    - Admins/owners can delete any document
    - Secure file deletion (handle errors gracefully)
    - Audit logging (track deletions for compliance)
    
    OWNERSHIP RULES:
    - Owner: Can delete any document in workspace
    - Admin: Can delete any document in workspace
    - Member: Can only delete documents they uploaded
    - Viewer: Cannot delete (no delete permission)
    
    Args:
        document_id: ID of document to delete
        current_user: Authenticated user
        db: Database session
        
    Raises:
        HTTPException 404: If document not found
        HTTPException 403: If user lacks delete permission or doesn't own document
    """
    # STEP 1: Verify document exists
    document = AuthorizationService.verify_document_exists(db, document_id)
    
    # STEP 2: Check permission
    # SECURITY: Includes ownership check for members
    # - Owners/admins: Can delete any document
    # - Members: Can only delete their own documents (resource_owner_id check)
    # - Viewers: Denied (no delete permission)
    AuthorizationService.require_permission(
        db, 
        current_user.id,
        current_user.username,
        document.workspace_id, 
        "document:delete",
        resource_owner_id=document.uploader_id  # Ownership check
    )
    
    # STEP 3: Delete file from disk
    # SECURITY: Error handling
    # - Continue with database deletion even if file delete fails
    # - Log warning for manual cleanup
    # - Don't expose internal errors to user
    file_path = Path(document.file_path)
    if file_path.exists():
        try:
            file_path.unlink()
        except Exception as e:
            # Log error but continue (database cleanup is more important)
            # In production, this should trigger an alert for manual cleanup
            import logging
            logging.warning(f"Failed to delete file {file_path}: {e}")
    
    # STEP 4: Audit log the deletion
    # SECURITY: Track deletions for:
    # - Compliance (audit trail of data deletion)
    # - Security monitoring (detect malicious deletions)
    # - Incident investigation
    AuditLogger.log_resource_modification(
        event_type=AuditEventType.DOCUMENT_DELETED,
        user_id=current_user.id,
        username=current_user.username,
        resource_type="document",
        resource_id=document.id,
        details={
            "filename": document.filename,
            "workspace_id": document.workspace_id,
            "original_uploader_id": document.uploader_id
        }
    )
    
    # STEP 5: Delete database record
    db.delete(document)
    db.commit()


@router.put("/documents/{document_id}", response_model=DocumentOut)
async def update_document(
    document_id: int,
    file: UploadFile = File(...),
    current_user: Annotated[User, Depends(get_current_user)] = None,
    db: Annotated[Session, Depends(get_db)] = None
):
    """
    Replace a document's file (update).
    
    SECURITY FLOW:
    1. Verify document exists
    2. Check update permission (includes ownership check for members)
    3. Validate new file
    4. Delete old file
    5. Save new file
    6. Update database record
    7. Audit log the update
    
    SECURITY MEASURES:
    - Ownership check (members can only update their own documents)
    - File validation (same as upload)
    - Secure file replacement (delete old, save new)
    - Audit logging (track modifications)
    
    OWNERSHIP RULES:
    - Owner: Can update any document
    - Admin: Can update any document
    - Member: Can only update documents they uploaded
    - Viewer: Cannot update (no update permission)
    
    Args:
        document_id: ID of document to update
        file: New file to upload
        current_user: Authenticated user
        db: Database session
        
    Returns:
        DocumentOut: Updated document metadata
        
    Raises:
        HTTPException 404: If document not found
        HTTPException 403: If user lacks update permission or doesn't own document
        HTTPException 400: If file validation fails
        HTTPException 500: If file save fails
    """
    # STEP 1: Verify document exists
    document = AuthorizationService.verify_document_exists(db, document_id)
    
    # STEP 2: Check permission
    # SECURITY: Includes ownership check for members
    AuthorizationService.require_permission(
        db,
        current_user.id,
        current_user.username,
        document.workspace_id,
        "document:update",
        resource_owner_id=document.uploader_id  # Ownership check
    )
    
    # STEP 3: Validate new file
    # SECURITY: Same validation as upload
    await validate_file_upload(file)
    sanitized_filename = sanitize_filename(file.filename)
    
    # STEP 4: Delete old file
    # SECURITY: Clean up old file to prevent storage bloat
    # Continue even if deletion fails (log warning)
    old_file_path = Path(document.file_path)
    if old_file_path.exists():
        try:
            old_file_path.unlink()
        except Exception as e:
            import logging
            logging.warning(f"Failed to delete old file {old_file_path}: {e}")
    
    # STEP 5: Save new file and calculate checksum
    # SECURITY: Same process as upload
    workspace_dir = UPLOAD_DIR / f"workspace_{document.workspace_id}"
    workspace_dir.mkdir(exist_ok=True)
    
    file_path = workspace_dir / f"{current_user.id}_{sanitized_filename}"
    counter = 1
    while file_path.exists():
        name, ext = os.path.splitext(sanitized_filename)
        file_path = workspace_dir / f"{current_user.id}_{counter}_{name}{ext}"
        counter += 1
    
    hash_sha256 = hashlib.sha256()
    try:
        with file_path.open("wb") as buffer:
            await file.seek(0)
            while chunk := await file.read(8192):
                hash_sha256.update(chunk)
                buffer.write(chunk)
    except Exception as e:
        if file_path.exists():
            file_path.unlink()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save file"
        )
    
    checksum = hash_sha256.hexdigest()
    
    # STEP 6: Update document record
    old_filename = document.filename
    document.filename = sanitized_filename
    document.file_path = str(file_path)
    document.size_bytes = file_path.stat().st_size
    document.mime_type = file.content_type
    document.checksum = checksum
    
    db.commit()
    db.refresh(document)
    
    # STEP 7: Audit log the update
    # SECURITY: Track updates for compliance and security monitoring
    AuditLogger.log_resource_modification(
        event_type=AuditEventType.DOCUMENT_UPDATED,
        user_id=current_user.id,
        username=current_user.username,
        resource_type="document",
        resource_id=document.id,
        details={
            "old_filename": old_filename,
            "new_filename": sanitized_filename,
            "workspace_id": document.workspace_id
        }
    )
    
    return document
