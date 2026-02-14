# 02_threat_model.md
## High-Level Threat Modeling

---

## 1. Purpose of This Document

This document identifies and analyzes **potential security threats** against the system **before implementation**.

The goal of threat modeling is to:
- Think like an attacker early
- Identify what can go wrong
- Understand how assets can be abused
- Inform secure design and implementation decisions later

This document focuses on **what can be attacked and how**, not on specific mitigations or technologies.

---

## 2. Threat Modeling Scope

The scope of this threat model includes:
- Authenticated and unauthenticated users
- Workspace boundaries
- Document access and management
- Authorization logic
- User-controlled input

Infrastructure-level threats (cloud provider, OS-level attacks) are **out of scope** at this phase.

---

## 3. System Assets (Attack Targets)

The following assets are considered **high-value targets** from an attacker’s perspective:

- User accounts
- Authentication tokens / sessions
- Documents and their contents
- Document metadata (ownership, permissions)
- Workspace membership and roles
- Authorization logic itself

Attackers may attempt to:
- Access assets without permission
- Modify or delete assets
- Escalate privileges
- Access data across workspace boundaries

---

## 4. Threat Actors

### 4.1 Unauthenticated External Attacker
- Has no legitimate account
- Attempts to bypass authentication
- Targets exposed endpoints or logic flaws

### 4.2 Authenticated Malicious User
- Has a valid account
- Attempts to exceed assigned permissions
- Tries to access other users’ or other workspaces’ data

### 4.3 Compromised Account
- Legitimate account taken over by an attacker
- Performs actions that appear valid but are malicious

---

## 5. Entry Points (Attack Surfaces)

The following entry points are considered potential attack surfaces:

- Authentication endpoints (login, registration)
- File upload endpoints
- File download endpoints
- Workspace membership management
- Role assignment operations
- Any endpoint accepting user-controlled input

Each entry point must be assumed vulnerable until proven otherwise.

---

## 6. Key Threat Categories

This project primarily focuses on the following threat categories:

### 6.1 Broken Access Control
- Accessing files without permission
- Accessing resources from another workspace
- Performing admin-only actions as a regular user

### 6.2 Insecure Direct Object References (IDOR)
- Guessing or manipulating file IDs
- Accessing documents by modifying request parameters

### 6.3 Privilege Escalation
- Gaining higher permissions than assigned
- Exploiting role misconfiguration

### 6.4 Authentication Weaknesses
- Bypassing authentication checks
- Session fixation or reuse
- Improper session invalidation

### 6.5 Input Manipulation
- Injecting malicious input into requests
- Manipulating request payloads to bypass logic

---

## 7. Abuse Scenarios (Concrete Examples)

### Scenario 1: Cross-Workspace Data Access
An authenticated user attempts to access documents belonging to a workspace they are not a member of by modifying request parameters.

**Impact:** Confidential data exposure

---

### Scenario 2: Unauthorized File Deletion
A regular member attempts to delete files that should only be manageable by admins or owners.

**Impact:** Data integrity loss

---

### Scenario 3: ID Enumeration
An attacker iterates over document IDs to discover and access files they do not own.

**Impact:** Confidentiality breach

---

### Scenario 4: Role Escalation
A user attempts to assign themselves a higher role through a manipulated request.

**Impact:** Full workspace compromise

---

## 8. Security Assumptions to Challenge

The following assumptions must be continuously questioned during development:

- “This endpoint is only called by admins”
- “The frontend will prevent this action”
- “Users won’t guess IDs”
- “Authentication implies authorization”

Threat modeling assumes **all of the above can fail**.

---

## 9. Risk Perspective (High-Level)

At this stage, risks are not formally scored.

However:
- Broken access control is considered **high risk**
- Cross-workspace access is considered **critical**
- Authorization flaws are considered **systemic**

Formal risk assessment may be introduced in a later phase.

---

## 10. Relationship to Future Phases

This threat model will directly inform:
- Architecture design
- Authorization strategy
- API design
- Security testing scenarios
- Negative test cases

No implementation decisions should contradict the threats identified here.

---

## 11. Limitations

- This is a high-level threat model
- Some threats will only become visible during implementation
- The model will evolve as the system becomes more concrete

---

## 12. Document Status

**Phase 1 – Threat Modeling: Completed**

This document establishes an attacker-focused understanding of system risks prior to design and implementation.

