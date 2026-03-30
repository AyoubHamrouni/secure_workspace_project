# app/core/validation.py
"""
Input validation and sanitization utilities.

SECURITY PURPOSE:
- Prevent malicious file uploads (malware, oversized files)
- Prevent path traversal attacks via filename manipulation
- Enforce business rules on input data
- Provide clear, safe error messages

This module implements defense-in-depth by validating inputs at multiple levels.
"""

import re
import os
from pathlib import Path
from typing import Optional
from fastapi import HTTPException, status, UploadFile


# ============= File Upload Security Configuration =============

# SECURITY: Whitelist approach - only allow known-safe file types
# This prevents upload of executable files, scripts, or other dangerous content
ALLOWED_FILE_EXTENSIONS = {
    # Documents
    '.pdf', '.doc', '.docx', '.txt', '.md', '.odt',
    # Spreadsheets
    '.xls', '.xlsx', '.csv', '.ods',
    # Presentations
    '.ppt', '.pptx', '.odp',
    # Images
    '.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp',
    # Archives (be cautious - could contain malicious files)
    '.zip', '.tar', '.gz',
}

# SECURITY: Prevent denial-of-service via large file uploads
# 50MB limit - adjust based on your requirements
MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024  # 50 MB

# SECURITY: Prevent excessively long filenames that could cause issues
MAX_FILENAME_LENGTH = 255


# ============= Filename Sanitization =============

def sanitize_filename(filename: str) -> str:
    """
    Sanitize a filename to prevent path traversal and other attacks.
    
    SECURITY RATIONALE:
    - Remove path separators (/, \\) to prevent directory traversal
    - Remove null bytes that could truncate filenames
    - Remove control characters that could cause issues
    - Limit length to prevent filesystem issues
    
    Path Traversal Attack Example:
        Malicious: "../../etc/passwd" -> Could overwrite system files
        Sanitized: "..etcpasswd" -> Safe filename
    
    Args:
        filename: Original filename from user upload
        
    Returns:
        Sanitized filename safe for filesystem storage
        
    Raises:
        HTTPException: If filename is invalid or becomes empty after sanitization
    """
    if not filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Filename cannot be empty"
        )
    
    # Remove path components (SECURITY: prevent directory traversal)
    # Example: "../../../etc/passwd" becomes "passwd"
    filename = os.path.basename(filename)
    
    # Remove null bytes (SECURITY: prevent filename truncation attacks)
    filename = filename.replace('\x00', '')
    
    # Remove or replace dangerous characters
    # Keep only alphanumeric, dots, dashes, underscores
    # SECURITY: Prevents command injection and filesystem issues
    filename = re.sub(r'[^\w\s\-\.]', '_', filename)
    
    # Remove leading/trailing whitespace and dots
    # SECURITY: Prevents hidden files and filesystem confusion
    filename = filename.strip('. ')
    
    # Ensure filename isn't empty after sanitization
    if not filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Filename contains only invalid characters"
        )
    
    # Limit filename length (SECURITY: prevent filesystem issues)
    if len(filename) > MAX_FILENAME_LENGTH:
        # Keep extension, truncate name
        name, ext = os.path.splitext(filename)
        max_name_length = MAX_FILENAME_LENGTH - len(ext)
        filename = name[:max_name_length] + ext
    
    return filename


def validate_file_extension(filename: str) -> None:
    """
    Validate that file extension is in the allowed list.
    
    SECURITY RATIONALE:
    - Whitelist approach: only allow known-safe file types
    - Prevents upload of executables (.exe, .sh, .bat)
    - Prevents upload of scripts (.js, .php, .py)
    - Prevents upload of potentially dangerous files
    
    WHY THIS MATTERS:
    - Uploaded files could be served to other users
    - Malicious files could exploit vulnerabilities
    - Scripts could be executed if misconfigured
    
    Args:
        filename: Filename to validate
        
    Raises:
        HTTPException: If file extension is not allowed
    """
    # Get file extension (lowercase for case-insensitive comparison)
    _, ext = os.path.splitext(filename.lower())
    
    if not ext:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must have an extension"
        )
    
    if ext not in ALLOWED_FILE_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type '{ext}' not allowed. Allowed types: {', '.join(sorted(ALLOWED_FILE_EXTENSIONS))}"
        )


async def validate_file_upload(file: UploadFile) -> None:
    """
    Comprehensive validation of uploaded file.
    
    SECURITY CHECKS:
    1. Filename sanitization (prevent path traversal)
    2. Extension validation (prevent malicious file types)
    3. Size validation (prevent DoS via large uploads)
    
    DEFENSE IN DEPTH:
    Multiple layers of validation ensure that even if one check fails,
    others will catch malicious uploads.
    
    Args:
        file: FastAPI UploadFile object
        
    Raises:
        HTTPException: If any validation check fails
    """
    # Check 1: Validate filename exists
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No filename provided"
        )
    
    # Check 2: Sanitize filename (SECURITY: prevent path traversal)
    sanitized_name = sanitize_filename(file.filename)
    
    # Check 3: Validate file extension (SECURITY: prevent malicious file types)
    validate_file_extension(sanitized_name)
    
    # Check 4: Validate file size (SECURITY: prevent DoS)
    # Read file in chunks to avoid loading entire file into memory
    file_size = 0
    chunk_size = 1024 * 1024  # 1MB chunks
    
    # Reset file pointer to beginning
    await file.seek(0)
    
    while True:
        chunk = await file.read(chunk_size)
        if not chunk:
            break
        file_size += len(chunk)
        
        # Check if we've exceeded the limit
        if file_size > MAX_FILE_SIZE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File size exceeds maximum allowed size of {MAX_FILE_SIZE_BYTES / (1024*1024):.1f} MB"
            )
    
    # Reset file pointer for actual upload
    await file.seek(0)


# ============= Password Validation =============

def validate_password_strength(password: str) -> None:
    """
    Validate password meets security requirements.
    
    SECURITY RATIONALE:
    - Prevent weak passwords that are easy to guess or brute-force
    - Enforce complexity to increase password entropy
    - Balance security with usability
    
    PASSWORD REQUIREMENTS:
    - Minimum 8 characters (industry standard)
    - At least one uppercase letter
    - At least one lowercase letter
    - At least one digit
    - At least one special character
    
    WHY THESE REQUIREMENTS:
    - Length: Increases brute-force difficulty exponentially
    - Complexity: Prevents dictionary attacks
    - Mixed character types: Increases possible combinations
    
    Args:
        password: Password to validate
        
    Raises:
        HTTPException: If password doesn't meet requirements
    """
    if len(password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 8 characters long"
        )
    
    if len(password) > 128:
        # SECURITY: Prevent extremely long passwords that could cause DoS
        # during hashing (bcrypt has 72 byte limit anyway)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must not exceed 128 characters"
        )
    
    # Check for uppercase letter
    if not re.search(r'[A-Z]', password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must contain at least one uppercase letter"
        )
    
    # Check for lowercase letter
    if not re.search(r'[a-z]', password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must contain at least one lowercase letter"
        )
    
    # Check for digit
    if not re.search(r'\d', password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must contain at least one digit"
        )
    
    # Check for special character
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must contain at least one special character (!@#$%^&*(),.?\":{}|<>)"
        )


# ============= Username Validation =============

def validate_username(username: str) -> None:
    """
    Validate username meets requirements.
    
    SECURITY RATIONALE:
    - Prevent usernames that could cause confusion or impersonation
    - Prevent special characters that could enable injection attacks
    - Ensure usernames are suitable for display and logging
    
    Args:
        username: Username to validate
        
    Raises:
        HTTPException: If username doesn't meet requirements
    """
    if len(username) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username must be at least 3 characters long"
        )
    
    if len(username) > 50:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username must not exceed 50 characters"
        )
    
    # Allow only alphanumeric and underscores
    # SECURITY: Prevents injection attacks and display issues
    if not re.match(r'^[a-zA-Z0-9_]+$', username):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username can only contain letters, numbers, and underscores"
        )
    
    # Prevent usernames that could be confused with system accounts
    reserved_usernames = {'admin', 'root', 'system', 'administrator', 'superuser'}
    if username.lower() in reserved_usernames:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This username is reserved"
        )
