# Security Architecture Reference

This document provides a technical deep-dive into the security architecture of the Secure Workspace Platform, showcasing the "Defense in Depth" philosophy applied throughout the stack.

## 1. Identity & Access Management (IAM)

### Authentication Flow

- **Password Strategy**: Argon2id or Bcrypt (cost 12) hashing is used to store credentials. Plaintext passwords never touch the persistent layer.
- **Two-Step Verification (MFA)**:
  - Standard: TOTP (Time-based One-Time Password) via RFC 6238.
  - Fail-safe: 10 high-entropy recovery codes (one-time use) for emergency bypass.
- **Session Lifecycle**:
  - **Access Tokens**: Short-lived (15 min) JWTs signed with `HS256`.
  - **Refresh Tokens**: Long-lived, stateful tokens stored in the database.
  - **Revocation**: Real-time "Uplink Termination" (Session Revocation) supported via database blacklisting.

### Authorization (RBAC/ABAC)

- **Granular Control**: Every endpoint is protected by a multi-layered dependency injection system.
- **Namespace Isolation**: Workspaces provide strict logical boundaries for data access. An operator in Workspace A cannot enumerate or access objects in Workspace B.

## 2. Infrastructure & Data Protection

### Transport Security

- **Encryption in Transit**: TLS 1.3 is enforced (via production middleware redirection).
- **HSTS Enforcement**: `Strict-Transport-Security` header with `includeSubDomains`.

### Data Integrity & Validation

- **Cryptographic Checksums**: Every document is hashed with SHA-256 upon entry. Verification occurs on every retrieval to detect tampering or corruption.
- **Content-Aware Filtering**: Magic-number validation (via `libmagic`) prevents malicious binary masquerading (e.g., shell scripts disguised as images).

## 3. Auditing & Observability

### Tactical Audit Logs

- Every security-critical event (Login, MFA Change, Document Access, Admin Actions) is captured in a tamper-evident audit log.
- Logs include: Timestamp, Actor ID, IP Address, Event Type, and Result.

### Observability

- Distributed monitoring via the `monitoring/` module provides real-time health and security status.

## 4. Operational Security (OpsSec)

### Secret Management

- **Environment Isolation**: No secrets are committed to the codebase. `.env` files are used and verified via Pydantic model validation.
- **Secure Initialization**: The `tools/security/secure_init.py` utility ensures first-time deployments use high-entropy random keys.

### SSDLC Integration

- **SAST**: CodeQL and Bandit integrations scan for common vulnerabilities (SQLi, XSS, SSRF).
- **Dependency Scanning**: Automatic scanning for vulnerable third-party libraries.
