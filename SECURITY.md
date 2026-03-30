# Security Policy

## Supported Versions

Only the latest version of Secure Workspace Platform receives security updates.

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |
| < 1.0   | :x:                |

## Reporting a Vulnerability

We take the security of this platform seriously. If you believe you have found a security vulnerability, please do NOT open a public issue. Instead, follow our coordinated disclosure process:

1. Send an email to **security@yourdomain.com** (replace with your actual security contact).
2. Include a detailed description of the vulnerability and steps to reproduce (PoC).
3. We will acknowledge your report within 48 hours.
4. We aim to provide a fix or mitigation within 30 days.

## Security Architecture

The Secure Workspace Platform is built with a "Defense in Depth" philosophy:

- **Identity Control**: Passwords hashed with Bcrypt (cost 12), JWT with short-lived access tokens, and stateful refresh tokens.
- **Multi-Factor Auth**: TOTP-based MFA with one-time recovery codes.
- **Session Management**: Full visibility and revocation of active uplinks.
- **Data Integrity**: SHA-256 checksum validation for all document blobs.
- **Input Validation**: Content-aware file type validation (magic numbers) and strict RBAC.

## Responsible Disclosure

We ask that you:

- Give us reasonable time to investigate and mitigate the issue before making any information public.
- Avoid privacy violations, destruction of data, and interruption or degradation of our service.
- Do not use automated scanners against the production environment.
