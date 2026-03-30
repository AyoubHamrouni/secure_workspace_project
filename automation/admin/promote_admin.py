import sys
import os
from sqlalchemy.orm import Session
from app.db.database import SessionLocal
from app.db.models import User

def promote_user(username):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.username == username).first()
        if not user:
            print(f"❌ User '{username}' not found.")
            return
        
        user.role = "admin"
        db.commit()
        print(f"✅ User '{username}' has been promoted to System Administrator (Nexus Core access granted).")
    except Exception as e:
        print(f"❌ Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python promote_admin.py <username>")
    else:
        promote_user(sys.argv[1])
