# 📡 API Architecture & Security Contract

### _Secure Endpoint Governance & Auth Mapping_

---

## 1. Authentication & Identity Management

Managed under the `/auth` namespace. Focuses on identity proofing and session lifecycle.

| Method | Endpoint           | Description                                      | MFA Required |
| :----- | :----------------- | :----------------------------------------------- | :----------- |
| POST   | `/auth/register`   | Identity Node Initialization (Sign-up)           | ❌           |
| POST   | `/auth/login`      | Establish Secure Uplink (Supports TOTP/Recovery) | ✅           |
| POST   | `/auth/logout`     | Terminate Current Session                        | ❌           |
| GET    | `/auth/mfa/status` | Check Multi-Factor Enrollment Status             | ✅           |
| POST   | `/auth/mfa/setup`  | Initialize TOTP Secret & Recovery Codes          | ✅           |
| POST   | `/auth/mfa/verify` | Activate MFA via Secret Validation               | ✅           |

## 2. Workspace & Data Governance

Scaped by `workspace_id`. Implements strict logical boundaries.

| Method | Endpoint           | Action             | Required Permission  |
| :----- | :----------------- | :----------------- | :------------------- |
| POST   | `/workspaces`      | `workspace:create` | Authenticated        |
| GET    | `/workspaces/{id}` | `workspace:view`   | Owner, Admin, Member |
| PUT    | `/workspaces/{id}` | `workspace:update` | Owner                |
| DELETE | `/workspaces/{id}` | `workspace:delete` | Owner                |

## 3. Document Cluster Operations

Includes content-aware validation and integrity checks.

| Method | Endpoint                     | Action              | Required Permission          |
| :----- | :--------------------------- | :------------------ | :--------------------------- |
| POST   | `/workspaces/{id}/documents` | `document:upload`   | Owner, Admin, Member         |
| GET    | `/documents/{id}`            | `document:view`     | Owner, Admin, Member, Viewer |
| GET    | `/documents/{id}/download`   | `document:download` | Owner, Admin, Member, Viewer |
| DELETE | `/documents/{id}`            | `document:delete`   | Owner, Admin, Content-Owner  |

## 4. Nexus Core (Administrative Control)

Access-restricted via `AdminOnly` guards.

| Method | Endpoint            | Description                          | Security Guard |
| :----- | :------------------ | :----------------------------------- | :------------- |
| GET    | `/admin/stats`      | Global System Integrity & Statistics | `AdminOnly`    |
| GET    | `/admin/users`      | Master Identity Registry             | `AdminOnly`    |
| GET    | `/admin/audit-logs` | Master Security Audit Stream         | `AdminOnly`    |

---

## 5. Security Status & Error Mapping

| Status Code             | Security Interpretation                                    |
| :---------------------- | :--------------------------------------------------------- |
| `401 Unauthorized`      | Invalid or expired Uplink Token (JWT).                     |
| `403 Forbidden`         | Policy Violation: Insufficient Role or MFA Required.       |
| `404 Not Found`         | Object ID hidden or non-existent (Preventing Enumeration). |
| `429 Too Many Requests` | Rate-Limit Bucket Exceeded.                                |

---

_This contract is the authoritative reference for the Secure Workspace Platform API._
