import sys
import os
from sqlalchemy.orm import Session
from datetime import datetime

# Add project root to sys.path for imports
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../backend"))
sys.path.insert(0, project_root)

from app.db.database import SessionLocal, engine
from app.db import models
from app.core.security import get_password_hash

def seed_data():
    db = SessionLocal()
    try:
        print("--- SECURE WORKSPACE PLATFORM : DEMO SEEDER ---")
        
        # 1. Create Default Admin
        admin_user = db.query(models.User).filter(models.User.username == "admin_operator").first()
        if not admin_user:
            print("Creating Admin Operator [Credentials: admin_operator / AdminPassword123!]...")
            admin_user = models.User(
                username="admin_operator",
                email="admin@nexus-core.com",
                hashed_password=get_password_hash("AdminPassword123!"),
                role="admin",
                is_active=True
            )
            db.add(admin_user)
            db.flush()

        # 2. Create Default Analyst
        analyst_user = db.query(models.User).filter(models.User.username == "analyst_01").first()
        if not analyst_user:
            print("Creating Security Analyst [Credentials: analyst_01 / AnalystPassword123!]...")
            analyst_user = models.User(
                username="analyst_01",
                email="analyst@sec-ops.com",
                hashed_password=get_password_hash("AnalystPassword123!"),
                role="member",
                is_active=True
            )
            db.add(analyst_user)
            db.flush()

        # 3. Create Tactical Workspace
        workspace = db.query(models.Workspace).filter(models.Workspace.name == "Global Intelligence Vault").first()
        if not workspace:
            print("Deploying Global Intelligence Vault...")
            workspace = models.Workspace(
                name="Global Intelligence Vault",
                description="Primary repository for cross-sector intelligence analysis.",
                owner_id=admin_user.id
            )
            db.add(workspace)
            db.flush()
            
            # Add analyst as member
            membership = models.WorkspaceMembership(
                workspace_id=workspace.id,
                user_id=analyst_user.id,
                role="member"
            )
            db.add(membership)

        db.commit()
        print("\nSUCCESS: Demo infrastructure deployed. You can now login via the Tactical HUD.")
        
    except Exception as e:
        print(f"\n[ ERROR ]: Seeding failed: {str(e)}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_data()
