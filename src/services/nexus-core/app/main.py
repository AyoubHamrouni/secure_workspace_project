# app/main.py
"""
Main application entry point.

BEGINNER OVERVIEW:
- This file creates the single FastAPI `app` object.
- It wires in global middleware (CORS, TrustedHost, rate limiting).
- It attaches feature routers from `auth`, `workspaces`, and `documents`.
- It also creates database tables in development.

SECURITY ARCHITECTURE:
- FastAPI framework (modern, fast, secure defaults)
- CORS middleware (controls cross-origin access)
- TrustedHost middleware (prevents Host header attacks)
- Structured router inclusion (modular design)
- Automatic API documentation (Swagger UI with JWT support)

For a deeper discussion of threats and roles see:
- `docs/02_threat_model.md`
- `docs/07_authorization_model.md`
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.core.rate_limit import limiter

from app.db.database import Base, engine
from app.db import models  # IMPORTANT: registers models

from app.auth.auth import router as auth_router
from app.workspaces.workspaces import router as workspace_router
from app.documents.documents import router as document_router
from app.auth.preferences import router as preference_router
from app.monitoring.monitoring import router as monitoring_router
from app.admin.admin import router as admin_router
from app.core.config import settings

# Initialize application
app = FastAPI(
    title="Secure Workspace Platform", 
    description="Secure Team Workspace API with Role-Based Access Control, JWT Authentication, and Audit Logging.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# SECURITY: Configure Swagger UI with Bearer Auth
# - Enables "Authorize" button in docs
# - Allows easy testing of secured endpoints
from fastapi.openapi.utils import get_openapi

def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    openapi_schema = get_openapi(
        title="Secure Workspace Platform",
        version="1.0.0",
        description="Secure Team Workspace API with Role-Based Access Control, JWT Authentication, and Audit Logging.",
        routes=app.routes,
    )
    # Define Bearer Auth scheme
    openapi_schema["components"]["securitySchemes"] = {
        "BearerAuth": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
        }
    }
    # Apply global security (optional, as endpoints use dependencies)
    # openapi_schema["security"] = [{"BearerAuth": []}]
    app.openapi_schema = openapi_schema
    return app.openapi_schema

app.openapi = custom_openapi

# SECURITY: Rate Limiting
# - Initialize limiter state
# - Register exception handler for 429 Too Many Requests
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# SECURITY: CORS (Cross-Origin Resource Sharing)
# - Controls which frontend domains can access the API
# - Values come from settings.ALLOWED_ORIGINS so you can override them
#   per-environment via environment variables.
# - Prevents malicious websites from making requests on user's behalf
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# SECURITY: Trusted Host Middleware
# - Prevents Host Header attacks
# - Ensures app only responds to valid hostnames
app.add_middleware(
    TrustedHostMiddleware, 
    allowed_hosts=settings.ALLOWED_HOSTS,
)

# SECURITY: Production Enhancements
if settings.ENVIRONMENT == "production":
    # Force HTTPS in production
    from fastapi.middleware.httpsredirect import HTTPSRedirectMiddleware
    app.add_middleware(HTTPSRedirectMiddleware)
    
    # HSTS and security headers
    @app.middleware("http")
    async def add_security_headers(request, call_next):
        response = await call_next(request)
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none'; object-src 'none';"
        return response

# Create database tables
# In production, use Alembic migrations instead of create_all
Base.metadata.create_all(bind=engine)

# Include routers
# Organize endpoints by functionality
app.include_router(auth_router, prefix="/auth", tags=["Authentication"])
app.include_router(workspace_router, prefix="/workspaces", tags=["Workspaces"])
app.include_router(preference_router, prefix="/preferences", tags=["Preferences"])
app.include_router(monitoring_router, prefix="/monitoring", tags=["Monitoring"])
app.include_router(admin_router, prefix="/admin", tags=["Nexus Core"])
# Documents router is mounted at root to allow /workspaces/.../documents paths
app.include_router(document_router, prefix="", tags=["Documents"])


@app.get("/", tags=["Health"])
def root():
    """
    Health check endpoint.
    Retrieves API status and validation.
    """
    return {
        "message": "Secure Workspace Platform API", 
        "version": "1.0.0",
        "status": "online",
        "docs": "/docs"
    }


