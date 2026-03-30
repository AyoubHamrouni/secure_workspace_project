import json
from pathlib import Path
from typing import Annotated, List, Dict, Any
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import User
from app.core.dependencies import get_current_user

router = APIRouter()

AUDIT_LOG_PATH = Path("logs/audit.log")

@router.get("/logs", response_model=List[Dict[str, Any]])
def get_audit_logs(
    current_user: Annotated[User, Depends(get_current_user)],
    limit: int = Query(50, ge=1, le=100)
):
    """
    Retrieve the most recent audit logs.
    
    SECURITY:
    - Currently restricted to authenticated users.
    - In a real system, this would be highly restricted to Super Admins.
    - Returns only the last N logs for performance and visual feed.
    """
    if not AUDIT_LOG_PATH.exists():
        return []
    
    logs = []
    try:
        # Read the file and reverse to get latest first
        with AUDIT_LOG_PATH.open("r") as f:
            lines = f.readlines()
            # Process trailing lines
            recent_lines = lines[-limit:]
            for line in reversed(recent_lines):
                if line.strip():
                    try:
                        logs.append(json.loads(line))
                    except json.JSONDecodeError:
                        continue
    except Exception as e:
        # Fail gracefully
        return [{"timestamp": "ERROR", "msg": f"Log retrieval failed: {str(e)}", "type": "error"}]

    return logs

@router.delete("/logs", status_code=204)
def purge_audit_logs(
    current_user: Annotated[User, Depends(get_current_user)]
):
    """
    Purge the audit log file.
    """
    try:
        if AUDIT_LOG_PATH.exists():
            with AUDIT_LOG_PATH.open("w") as f:
                f.write("")
    except Exception as e:
        from fastapi import HTTPException
        raise HTTPException(status_code=500, detail=f"Purge failed: {str(e)}")
    return None
