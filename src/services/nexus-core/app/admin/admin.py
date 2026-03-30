from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import User, Workspace, Document
from app.auth.schemas import UserOut
from app.core.dependencies import get_current_user
from app.core.audit import AuditLogger, AuditEventType
import json
from pathlib import Path

from app.core.guards import AdminOnly

router = APIRouter(dependencies=[Depends(AdminOnly)])

LOGS_PATH = Path("logs/audit.log")

@router.get("/stats")
def get_system_stats(
    db: Annotated[Session, Depends(get_db)]
):
    """Get global system statistics."""
    return {
        "total_users": db.query(User).count(),
        "total_workspaces": db.query(Workspace).count(),
        "total_documents": db.query(Document).count(),
        "system_status": "OPTIMAL",
    }

@router.get("/users", response_model=List[UserOut])
def list_all_users(
    db: Annotated[Session, Depends(get_db)]
):
    """List all users in the system."""
    return db.query(User).all()

@router.get("/audit-logs")
def get_global_audit_logs(
    limit: int = 50
):
    """Retrieve the latest global audit logs."""
    logs = []
    if LOGS_PATH.exists():
        with LOGS_PATH.open("r") as f:
            lines = f.readlines()
            for line in reversed(lines):
                if len(logs) >= limit:
                    break
                try:
                    logs.append(json.loads(line))
                except json.JSONDecodeError:
                    continue
    return logs
