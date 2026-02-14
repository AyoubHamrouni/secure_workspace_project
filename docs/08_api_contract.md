# 08_api_contract.md
## API Contract & Authorization Mapping

---

## 1. Purpose of This Document

This document defines the **external API surface** of the system.

It maps:
- HTTP endpoints
- to system actions
- to required permissions (roles)

This contract ensures:
- consistent authorization enforcement
- predictable backend behavior
- secure-by-design endpoint implementation

This is the **final planning document before implementation**.

---

## 2. General API Principles

- REST-style endpoints
- JSON request/response bodies
- Stateless authentication (token-based)
- Authorization enforced server-side
- Workspace context required for all protected endpoints

---

## 3. Authentication Endpoints

| Method | Endpoint | Description | Auth Required |
|------|---------|------------|---------------|
| POST | `/auth/register` | Register new user | ❌ |
| POST | `/auth/login` | Authenticate user | ❌ |
| POST | `/auth/logout` | Invalidate session/token | ✅ |

---

## 4. Workspace Endpoints

| Method | Endpoint | Action | Required Permission |
|------|---------|--------|---------------------|
| POST | `/workspaces` | `workspace:create` | Authenticated |
| GET | `/workspaces/{id}` | `workspace:view` | Owner, Admin, Member |
| PUT | `/workspaces/{id}` | `workspace:update` | Owner |
| DELETE | `/workspaces/{id}` | `workspace:delete` | Owner |

---

## 5. Workspace User Management

| Method | Endpoint | Action | Required Permission |
|------|---------|--------|---------------------|
| POST | `/workspaces/{id}/users` | `user:add` | Owner, Admin |
| DELETE | `/workspaces/{id}/users/{userId}` | `user:remove` | Owner, Admin |
| PUT | `/workspaces/{id}/users/{userId}` | `user:change_role` | Owner |

---

## 6. Document Management Endpoints

| Method | Endpoint | Action | Required Permission |
|------|---------|--------|---------------------|
| POST | `/workspaces/{id}/documents` | `document:upload` | Owner, Admin, Member |
| GET | `/documents/{id}` | `document:view` | Owner, Admin, Member, Viewer |
| GET | `/documents/{id}/download` | `document:download` | Owner, Admin, Member, Viewer |
| PUT | `/documents/{id}` | `document:update` | Ownership-based |
| DELETE | `/documents/{id}` | `document:delete` | Ownership-based |

---

## 7. Ownership Enforcement Rules

For endpoints marked **Ownership-based**:
- Members may act only on their own documents
- Admins may act on any document
- Owners override all restrictions
- Viewers are always denied

Ownership checks are mandatory.

---

## 8. Authorization Enforcement Rules

- Every protected endpoint must call a centralized authorization check
- Endpoint existence does NOT imply permission
- Authorization logic must not be duplicated
- Failure results in HTTP 403

---

## 9. Error Handling (Security-Relevant)

| Condition | Response |
|---------|----------|
| Not authenticated | 401 Unauthorized |
| Not authorized | 403 Forbidden |
| Resource not found | 404 Not Found |
| Validation failure | 400 Bad Request |

Error messages must not leak sensitive information.

---

## 10. Contract Evolution

This contract:
- may evolve during development
- must remain consistent with authorization model
- must be updated alongside code changes

Breaking changes must be documented.

---

## 11. Document Status

**Phase 4 – API Contract: Defined**

Implementation may now begin.

