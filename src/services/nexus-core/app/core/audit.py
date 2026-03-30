# app/core/audit.py
"""
Audit logging system for security-relevant events.

SECURITY PURPOSE:
- Track all authentication attempts (successful and failed)
- Track all authorization decisions
- Track all resource modifications
- Enable security incident investigation
- Detect suspicious patterns (brute force, privilege escalation attempts)

WHY AUDIT LOGGING MATTERS:
- Compliance requirements (SOC 2, ISO 27001, GDPR)
- Forensic analysis after security incidents
- Detection of ongoing attacks
- Accountability and non-repudiation

WHAT TO LOG:
- WHO: User identity (or IP if unauthenticated)
- WHAT: Action attempted
- WHEN: Timestamp
- WHERE: Resource/endpoint
- RESULT: Success or failure
- CONTEXT: Additional relevant details
"""

import logging
import json
from datetime import datetime
from typing import Optional, Dict, Any
from enum import Enum
from pathlib import Path


# Configure structured logging
# SECURITY: Separate audit logs from application logs for security analysis
audit_logger = logging.getLogger("security.audit")
audit_logger.setLevel(logging.INFO)

# Create logs directory if it doesn't exist
logs_dir = Path("logs")
logs_dir.mkdir(exist_ok=True)

# Create handler for audit logs (in production, send to SIEM or log aggregation service)
handler = logging.FileHandler(logs_dir / "audit.log")
handler.setLevel(logging.INFO)

# Use JSON format for easy parsing and analysis
# SECURITY: Structured logs are easier to analyze programmatically
formatter = logging.Formatter('%(message)s')
handler.setFormatter(formatter)
audit_logger.addHandler(handler)


class AuditEventType(str, Enum):
    """
    Types of security-relevant events to audit.
    
    CATEGORIZATION RATIONALE:
    - Authentication events: Track who is accessing the system
    - Authorization events: Track what users are trying to do
    - Resource events: Track data modifications
    - Security events: Track potential attacks or violations
    """
    # Authentication events
    AUTH_LOGIN_SUCCESS = "auth.login.success"
    AUTH_LOGIN_FAILURE = "auth.login.failure"
    AUTH_REGISTER = "auth.register"
    AUTH_LOGOUT = "auth.logout"
    AUTH_TOKEN_REFRESH = "auth.token.refresh"
    
    # Authorization events
    AUTHZ_PERMISSION_DENIED = "authz.permission.denied"
    AUTHZ_PERMISSION_GRANTED = "authz.permission.granted"
    
    # Resource events
    WORKSPACE_CREATED = "workspace.created"
    WORKSPACE_UPDATED = "workspace.updated"
    WORKSPACE_DELETED = "workspace.deleted"
    WORKSPACE_USER_ADDED = "workspace.user.added"
    WORKSPACE_USER_REMOVED = "workspace.user.removed"
    WORKSPACE_ROLE_CHANGED = "workspace.role.changed"
    
    DOCUMENT_UPLOADED = "document.uploaded"
    DOCUMENT_DOWNLOADED = "document.downloaded"
    DOCUMENT_UPDATED = "document.updated"
    DOCUMENT_DELETED = "document.deleted"
    
    # Security events
    SECURITY_RATE_LIMIT_EXCEEDED = "security.rate_limit.exceeded"
    SECURITY_INVALID_INPUT = "security.invalid_input"
    SECURITY_SUSPICIOUS_ACTIVITY = "security.suspicious_activity"


class AuditLogger:
    """
    Centralized audit logging service.
    
    DESIGN PRINCIPLES:
    - Fail-safe: Logging errors should not break application
    - Structured: Use JSON for easy parsing
    - Complete: Include all relevant context
    - Tamper-evident: Logs should be append-only
    """
    
    @staticmethod
    def log_event(
        event_type: AuditEventType,
        user_id: Optional[int] = None,
        username: Optional[str] = None,
        ip_address: Optional[str] = None,
        resource_type: Optional[str] = None,
        resource_id: Optional[int] = None,
        action: Optional[str] = None,
        result: str = "success",
        details: Optional[Dict[str, Any]] = None,
        error_message: Optional[str] = None
    ) -> None:
        """
        Log a security-relevant event.
        
        SECURITY CONSIDERATIONS:
        - Never log sensitive data (passwords, tokens, PII)
        - Include enough context for investigation
        - Use consistent format for automated analysis
        
        Args:
            event_type: Type of event (from AuditEventType enum)
            user_id: ID of user performing action (if authenticated)
            username: Username (for readability in logs)
            ip_address: Client IP address
            resource_type: Type of resource (workspace, document, etc.)
            resource_id: ID of resource being accessed
            action: Specific action being performed
            result: "success" or "failure"
            details: Additional context (dict)
            error_message: Error message if action failed
        """
        # Build audit log entry
        log_entry = {
            "timestamp": datetime.utcnow().isoformat(),
            "event_type": event_type.value,
            "result": result,
        }
        
        # Add user context (WHO)
        if user_id:
            log_entry["user_id"] = user_id
        if username:
            log_entry["username"] = username
        if ip_address:
            log_entry["ip_address"] = ip_address
        
        # Add resource context (WHAT)
        if resource_type:
            log_entry["resource_type"] = resource_type
        if resource_id:
            log_entry["resource_id"] = resource_id
        if action:
            log_entry["action"] = action
        
        # Add additional details
        if details:
            log_entry["details"] = details
        if error_message:
            log_entry["error"] = error_message
        
        # Log as JSON for structured analysis
        try:
            audit_logger.info(json.dumps(log_entry))
        except Exception as e:
            # FAIL-SAFE: If audit logging fails, log error but don't break application
            # In production, this should trigger an alert
            logging.error(f"Failed to write audit log: {e}")
    
    @staticmethod
    def log_auth_attempt(
        username: str,
        success: bool,
        ip_address: Optional[str] = None,
        error_message: Optional[str] = None
    ) -> None:
        """
        Log authentication attempt.
        
        SECURITY VALUE:
        - Detect brute force attacks (multiple failures from same IP)
        - Detect credential stuffing (failures across many accounts)
        - Track successful logins for anomaly detection
        
        Args:
            username: Username attempting to authenticate
            success: Whether authentication succeeded
            ip_address: Client IP address
            error_message: Error if authentication failed
        """
        event_type = AuditEventType.AUTH_LOGIN_SUCCESS if success else AuditEventType.AUTH_LOGIN_FAILURE
        
        AuditLogger.log_event(
            event_type=event_type,
            username=username,
            ip_address=ip_address,
            result="success" if success else "failure",
            error_message=error_message
        )
    
    @staticmethod
    def log_authorization_decision(
        user_id: int,
        username: str,
        workspace_id: int,
        action: str,
        granted: bool,
        reason: Optional[str] = None
    ) -> None:
        """
        Log authorization decision.
        
        SECURITY VALUE:
        - Detect privilege escalation attempts (denied actions)
        - Track who is accessing what resources
        - Investigate unauthorized access attempts
        
        Args:
            user_id: User attempting action
            username: Username for readability
            workspace_id: Workspace context
            action: Action being attempted
            granted: Whether permission was granted
            reason: Reason for denial (if applicable)
        """
        event_type = AuditEventType.AUTHZ_PERMISSION_GRANTED if granted else AuditEventType.AUTHZ_PERMISSION_DENIED
        
        AuditLogger.log_event(
            event_type=event_type,
            user_id=user_id,
            username=username,
            resource_type="workspace",
            resource_id=workspace_id,
            action=action,
            result="granted" if granted else "denied",
            details={"reason": reason} if reason else None
        )
    
    @staticmethod
    def log_resource_modification(
        event_type: AuditEventType,
        user_id: int,
        username: str,
        resource_type: str,
        resource_id: int,
        details: Optional[Dict[str, Any]] = None
    ) -> None:
        """
        Log resource creation, modification, or deletion.
        
        SECURITY VALUE:
        - Track data changes for compliance
        - Investigate data breaches or unauthorized modifications
        - Provide audit trail for sensitive operations
        
        Args:
            event_type: Type of modification event
            user_id: User performing modification
            username: Username for readability
            resource_type: Type of resource (workspace, document)
            resource_id: ID of resource
            details: Additional context (e.g., what changed)
        """
        AuditLogger.log_event(
            event_type=event_type,
            user_id=user_id,
            username=username,
            resource_type=resource_type,
            resource_id=resource_id,
            result="success",
            details=details
        )
