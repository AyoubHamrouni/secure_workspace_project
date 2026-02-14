# Secure Workspace Platform

A secure, production-ready backend for team collaboration and document management. Built with FastAPI, SQLAlchemy, and a "Security First" architecture.

## 🔒 Security Features

This project demonstrates comprehensive security engineering practices:

### 1. Authentication & Authorization

- **JWT Authentication**: Stateless, secure token-based auth with short expiration.
- **Role-Based Access Control (RBAC)**: Granular permissions (Owner, Admin, Member, Viewer).
- **Deny-by-Default**: All actions require explicit permission.
- **Privilege Escalation Prevention**: Strict checks on role changes and workspace ownership.
- **Fail-Secure**: Auth failures default to secure states.

### 2. Input Validation & Sanitization

- **Strict Validation**: All inputs validated against strict schemas (Pydantic).
- **File Upload Security**:
  - File type whitelist.
  - Size limits (DoS prevention).
  - Filename sanitization (Path traversal prevention).
- **Password Policy**: Enforced complexity requirements (Length, content).

### 3. Audit Logging

- **Comprehensive Audit Trail**: JSON-structured logs for all security-relevant events.
- **Event Tracking**: Authentication, authorization, resource modifications.
- **Compliance Ready**: Logs include user context, timestamps, and action details.

### 4. Infrastructure Security

- **Secure Configuration**: Secrets managed via environment variables (12-Factor).
- **Database Security**: SQLAlchemy ORM prevention of SQL injection.
- **CORS & Headers**: Middleware for cross-origin and host header protection.
- **Defense in Depth**: Multiple layers of security controls.

## 🚀 Getting Started

### Prerequisites

- Python 3.10+
- PostgreSQL (or SQLite for dev)

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd secure_workspace_project
   ```

2. **Set up virtual environment**

   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**

   ```bash
   pip install -r backend/requirements.txt
   ```

4. **Configuration**
   Create a `.env` file in `backend/` (see `.env.example`):

   ```ini
   DATABASE_URL=sqlite:///./secure_app.db
   SECRET_KEY=your-secure-secret-key-change-in-production
   ACCESS_TOKEN_SECRET=your-access-token-secret
   REFRESH_TOKEN_SECRET=your-refresh-token-secret
   ```

5. **Run the application**

   ```bash
   cd backend
   uvicorn app.main:app --reload
   ```

6. **Access Documentation**
   - Swagger UI: http://localhost:8000/docs
   - ReDoc: http://localhost:8000/redoc

## 📚 Documentation

Detailed documentation is available in the `docs/` directory:

- [01_security_scope.md](docs/01_security_scope.md): Security objectives and boundaries.
- [02_threat_model.md](docs/02_threat_model.md): Identified threats and mitigations.
- [03_architecture.md](docs/03_architecture.md): System design and components.
- [07_authorization_model.md](docs/07_authorization_model.md): Detailed permission matrix.

## 🧪 Testing

Run the comprehensive security test suite:

```bash
pytest tests/test_security.py -v
```

## 🛡️ License

Private / Proprietary
