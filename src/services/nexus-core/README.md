## Backend Overview

This backend is a **FastAPI** application that exposes a secure API for:
- user authentication (register, login, token refresh, logout)
- managing workspaces and membership
- uploading, listing, downloading, updating, and deleting documents

High‑level components:
- `app/main.py` – creates the FastAPI app, wires middleware, routers, and DB.
- `app/auth/` – authentication endpoints, password hashing, token issuance.
- `app/core/` – shared security utilities (config, JWT, rate limiting, authz, validation, audit).
- `app/db/` – SQLAlchemy models and Pydantic schemas for API I/O.
- `app/workspaces/` – workspace CRUD and user/role management.
- `app/documents/` – document CRUD and secure file storage.

For a deeper security design explanation, read:
- `docs/02_threat_model.md` – high‑level threats and abuse scenarios.
- `docs/07_authorization_model.md` – roles, actions, and permission matrix used by `app/core/authorization.py`.

### Typical Request Flow (Beginner Friendly)

1. **Client logs in**
   - `POST /auth/login` with `username` and `password`.
   - Backend verifies the password (bcrypt), checks lockout rules, and issues:
     - a short‑lived **access token** (JWT, signed with `ACCESS_TOKEN_SECRET`)
     - a longer‑lived **refresh token** (JWT, signed with `REFRESH_TOKEN_SECRET`, also stored in DB).

2. **Client calls a protected endpoint**
   - For example: `GET /workspaces/` or `GET /workspaces/{id}/documents`.
   - The HTTP request includes header: `Authorization: Bearer <access_token>`.
   - FastAPI dependency `get_current_user` (in `app/core/dependencies.py`) decodes the access token,
     finds the user in the database, and injects a `User` object into the route handler.

3. **Authorization check (who can do what)**
   - Routes that modify or read workspace/document data call
     `AuthorizationService.require_permission(...)` from `app/core/authorization.py`.
   - This service enforces the permission rules defined in `docs/07_authorization_model.md`
     (owner/admin/member/viewer, workspace‑scoped, ownership checks).

4. **Audit logging**
   - Security‑relevant actions (logins, failed logins, permission denials, document changes, etc.)
     are recorded by `AuditLogger` (`app/core/audit.py`) into `logs/audit.log` (ignored by git).

### Where to Start as a Beginner

- Read `app/main.py` to see how the app is assembled.
- Read `app/auth/auth.py` together with `app/core/security.py` to understand auth + tokens.
- Read `app/core/authorization.py` alongside `docs/07_authorization_model.md` to connect
  the permission matrix in the docs with the code implementation.
- Skim `tests/` to see **real request flows** that exercise the security features end‑to‑end.

