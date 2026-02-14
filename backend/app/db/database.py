# app/db/database.py
"""
Database connection and session management.

SECURITY ARCHITECTURE:
- Uses SQLAlchemy ORM for SQL injection prevention
- Connection pooling for performance and resource management
- Session lifecycle management (open/close) via dependency
- Configuration loaded from environment variables
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

# SECURITY: Load database URL from secure configuration
# Never hardcode credentials in source code
DATABASE_URL = settings.DATABASE_URL

# Create database engine
# - check_same_thread=False is needed ONLY for SQLite
# - pool_pre_ping=True: Checks connection liveness before using (prevents stale connection errors)
connect_args = {"check_same_thread": False} if "sqlite" in DATABASE_URL else {}

engine = create_engine(
    DATABASE_URL, 
    connect_args=connect_args,
    pool_pre_ping=True
)

# Session factory
# - autocommit=False: Explicit commits for transaction control (ACID)
# - autoflush=False: Control when changes are sent to DB
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for ORM models
Base = declarative_base()


def get_db():
    """
    Dependency to get a database session.
    
    LIFECYCLE MANAGEMENT:
    1. Create new session for each request
    2. Yield session to route handler
    3. Automatically close session after request (even on error)
    
    WHY:
    - Ensures connections are returned to pool
    - Prevents resource leaks
    - Isolates transactions per request
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

