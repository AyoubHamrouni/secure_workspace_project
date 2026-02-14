# 07_authorization_model.md
## Authorization Model & Permission Design

---

## 1. Purpose of This Document

This document defines the **authorization model** of the system.

Its purpose is to:
- Clearly define user roles
- Explicitly list allowed actions
- Map roles to permissions
- Eliminate ambiguity in access control decisions
- Serve as a single source of truth for authorization logic

This document is written **before implementation** to prevent security flaws caused by unclear or implicit permissions.

---

## 2. Authorization Philosophy

The authorization model follows these principles:

- **Deny by default** — access is forbidden unless explicitly allowed
- **Least privilege** — roles have minimal permissions
- **Explicit checks** — every sensitive action requires authorization
- **Workspace-scoped access** — permissions are evaluated within a workspace
- **No trust in clients** — authorization is enforced server-side only

---

## 3. Authorization Dimensions

Authorization decisions are based on **four dimensions**:

1. **User Identity** – Who is making the request
2. **Role** – What role the user has in the workspace
3. **Action** – What the user wants to do
4. **Resource Context** – Which workspace and resource is targeted

All four must be evaluated.

---

## 4. Roles Definition

### 4.1 Workspace Owner
- Highest level of privilege within a workspace
- Has full control over workspace resources and users
- Cannot be overridden by other roles

### 4.2 Admin
- Manages users and documents
- Performs most administrative actions
- Cannot remove or downgrade the workspace owner

### 4.3 Member
- Regular workspace participant
- Can upload and manage own documents
- Has limited management capabilities

### 4.4 Viewer
- Read-only access
- Cannot modify system state
- Lowest privilege role

---

## 5. Action Definitions

Actions represent **explicit operations** that require authorization.

### 5.1 Workspace Actions
- `workspace:create`
- `workspace:view`
- `workspace:update`
- `workspace:delete`
- `workspace:manage_users`
- `workspace:assign_roles`

### 5.2 Document Actions
- `document:upload`
- `document:view`
- `document:download`
- `document:update`
- `document:delete`

### 5.3 User Management Actions
- `user:add`
- `user:remove`
- `user:change_role`

---

## 6. Permission Matrix

| Action | Owner | Admin | Member | Viewer |
|------|-------|-------|--------|--------|
| workspace:view | ✅ | ✅ | ✅ | ❌ |
| workspace:update | ✅ | ❌ | ❌ | ❌ |
| workspace:delete | ✅ | ❌ | ❌ | ❌ |
| workspace:manage_users | ✅ | ✅ | ❌ | ❌ |
| workspace:assign_roles | ✅ | ❌ | ❌ | ❌ |
| document:upload | ✅ | ✅ | ✅ | ❌ |
| document:view | ✅ | ✅ | ✅ | ✅ |
| document:download | ✅ | ✅ | ✅ | ✅ |
| document:update (own) | ✅ | ✅ | ✅ | ❌ |
| document:update (any) | ✅ | ✅ | ❌ | ❌ |
| document:delete (own) | ✅ | ✅ | ✅ | ❌ |
| document:delete (any) | ✅ | ✅ | ❌ | ❌ |
| user:add | ✅ | ✅ | ❌ | ❌ |
| user:remove | ✅ | ✅ | ❌ | ❌ |
| user:change_role | ✅ | ❌ | ❌ | ❌ |

---

## 7. Ownership Rules

The following ownership rules apply:

- Members may update or delete **only documents they own**
- Admins may manage **all documents** within the workspace
- Viewers never modify resources
- Owners override all ownership restrictions

Ownership must be checked **in addition to role permissions**.

---

## 8. Workspace Boundary Rules

- Permissions are evaluated **per workspace**
- A role in one workspace grants **no permissions** in another
- Cross-workspace authorization is forbidden by default
- Workspace context must always be explicit

---

## 9. Authorization Decision Flow

Every authorization decision must follow this order:

1. Is the user authenticated?
2. Is the workspace context valid?
3. Is the user a member of the workspace?
4. What role does the user have?
5. Is the requested action allowed for this role?
6. Does ownership apply (if required)?

If any step fails → **access is denied**.

---

## 10. What Is Explicitly Forbidden

The following patterns are prohibited:

- Inferring permissions from endpoints
- Trusting client-side role indicators
- Skipping authorization checks for “internal” actions
- Combining authentication and authorization logic
- Hardcoding role logic in multiple places

---

## 11. Testing Implications

This authorization model enables:

- Unit tests per action
- Negative tests for unauthorized access
- Privilege escalation tests
- Cross-workspace isolation tests

Every action listed here must have at least one **denial test case**.

---

## 12. Evolution & Change Control

Changes to this model must:
- Be explicitly documented
- Justify why new permissions are required
- Consider impact on existing roles
- Be reflected in tests

Security changes without documentation are prohibited.

---

## 13. Document Status

**Phase 3 – Authorization Model: Defined**

This document is the authoritative reference for all authorization decisions in the system.

