# 🔑 Authorization & RBAC Model

### _Fine-Grained Permission Governance & Tactical Policy Enforcement_

---

## 1. Governance Principles

- **Least Privilege**: Users start with zero permissions and are granted access only where required.
- **Fail-Secure Defaults**: Any unidentified role or missing relationship results in a `403 Forbidden`.
- **Relationship-Based Access**: Authorization is tied to the user's membership within a specific workspace.
- **Defense in Depth**: Authentication proves identity; Authorization proves permission; MFA proves high-assurance identity for sensitive actions.

## 2. Identity Roles (Global & Contextual)

### 2.1 System Administrator (Global)

- **Role Identifier**: `admin`
- **Scope**: Platform-wide (Nexus Core).
- **Access**: Full visibility into all workspaces, users, and global audit streams. Protected by `AdminOnly` guards.

### 2.2 Workspace Owner (Contextual)

- **Scope**: Specific Workspace.
- **Access**: Highest privilege within a workspace boundary. Can manage members, delete the workspace, and override all resource permissions.

### 2.3 Workspace Admin (Contextual)

- **Scope**: Specific Workspace.
- **Access**: Can manage users and documents. Cannot remove the Workspace Owner.

### 2.4 Workspace Member (Contextual)

- **Scope**: Specific Workspace.
- **Access**: Tactical participant. Can upload and manage their own document blobs.

## 3. Advanced Guard Patterns

We utilize specialized **Security Guards** to enforce policies declaratively:

- **`AdminOnly`**: Restricts access to global System Administrators. Used for Nexus Core stats and master audit logs.
- **`MfaProtected`**: Requires the user to have an active MFA uplink. Used for high-sensitivity operations like secret rotation or workspace deletion.

---

## 4. Permission Matrix (Tactical Actions)

| Action                    | SysAdmin | Owner | Admin | Member | Guard          |
| :------------------------ | :------: | :---: | :---: | :----: | :------------- |
| **Nexus Core Access**     |    ✅    |  ❌   |  ❌   |   ❌   | `AdminOnly`    |
| **Global Audit View**     |    ✅    |  ❌   |  ❌   |   ❌   | `AdminOnly`    |
| **Workspace Delete**      |    ✅    |  ✅   |  ❌   |   ❌   | `MfaProtected` |
| **Document Upload**       |    ✅    |  ✅   |  ✅   |   ✅   | -              |
| **Document Delete (Any)** |    ✅    |  ✅   |  ✅   |   ❌   | -              |
| **User Role Change**      |    ✅    |  ✅   |  ❌   |   ❌   | -              |

---

## 5. Decision Flow Logic

1. **Authentication**: Is the bearer token valid and unexpired?
2. **Context Identification**: Is the request targeting a workspace or the Nexus Core?
3. **Guard Evaluation**: Does the endpoint require a specific high-assurance state (Admin/MFA)?
4. **Role/Relationship**: Does the user have the required role within the identified context?
5. **Ownership Check**: Does the user own the target resource (if role-based access is insufficient)?

---

_This model is the authoritative trust-specification for the Secure Workspace Platform._
