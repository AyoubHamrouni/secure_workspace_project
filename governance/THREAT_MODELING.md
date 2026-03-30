# Strategic Threat Model (STRIDE)

This document applies the STRIDE methodology to the Secure Workspace Platform to identify, categorize, and mitigate potential security threats across the application ecosystem.

## 1. STRIDE Analysis

| Category                   | Threat Description                                                    | Mitigation Strategy                                                              | Status        |
| :------------------------- | :-------------------------------------------------------------------- | :------------------------------------------------------------------------------- | :------------ |
| **S**poofing               | Attacker impersonating an operator to access a secure workspace.      | Multi-Factor Authentication (TOTP), RSA/HS256 signed JWTs with short expiry.     | **MITIGATED** |
| **T**ampering              | Unauthorized modification of document blobs or audit logs.            | SHA-256 integrity checksums, tamper-evident logging, magic-number validation.    | **MITIGATED** |
| **R**epudiation            | User denies performing a sensitive action (e.g., deleting a vault).   | Immutable audit logging capturing Actor ID, Timestamp, and IP Origin.            | **MITIGATED** |
| **I**nformation Disclosure | Sensitive data leakage via IDOR or insecure API error messages.       | Strict Workspace Isolation (RBAC/ABAC), generic error handling, nosniff headers. | **MITIGATED** |
| **D**enial of Service      | Resource exhaustion via large file uploads or brute force login.      | SlowAPI rate limiting (Buckets), account lockout policies, stream size limits.   | **MITIGATED** |
| **E**levation of Privilege | User accessing admin-level Nexus Core features without authorization. | Multi-layered Dependency Injection guards with strict role verification.         | **MITIGATED** |

## 2. Attack Surface Mapping

### Web Front-End (Client-Side)

- **Primary Risk**: XSS (Cross-Site Scripting).
- **Control**: React-based auto-escaping, strict Content-Security-Policy (CSP) headers.

### Application API (Logic Layer)

- **Primary Risk**: Broken Object-Level Authorization (BOLA).
- **Control**: Every database query is scoped to the `workspace_id` and verified against the actor's relationship to that workspace.

### Data Storage (Persistence Layer)

- **Primary Risk**: Unauthorized disk access.
- **Control**: Files stored outside the web root with UUID-based path obfuscation.

## 3. High-Priority Risk Vectors

### Broken Authentication (BA)

- **Vector**: Brute-forcing weak passwords or theft of session tokens.
- **Countermeasure**: Enforced password complexity, account lockout (5 failed attempts), and per-session refresh token rotation.

### Insecure Direct Object Reference (IDOR)

- **Vector**: Changing a document ID in a `GET` request to access unauthorized files.
- **Countermeasure**: The query joining `Document` with `WorkspaceMembership` ensures the user has specific permission for the target object's parent container.

---

_This threat model is a living document and is updated during each major version release as part of our SSDLC process._
