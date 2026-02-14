# Contributing to Secure Workspace Platform

Thank you for your interest in contributing to the **Secure Workspace Platform**! We prioritize security above all else. This document outlines the guidelines for contributing code securely.

## 🔒 Security Guidelines

### 1. Identify Threats First
Before writing code, consider the threat model. Ask yourself:
- How could an attacker abuse this feature?
- What data is being exposed?
- Are permissions correctly enforced?
- Is input being validated?

### 2. Follow Established Patterns
- **Authorization**: ALWAYS use `AuthorizationService.require_permission()`. Never implement ad-hoc checks.
- **Validation**: Use `validation.py` utilities for inputs.
- **Logging**: Use `AuditLogger` for security-relevant events. API logs go to standard logging.
- **Configuration**: Use `settings` from `config.py`. Never hardcode secrets.

### 3. Fail Securely
- If an authorization check fails, raise 403 Forbidden immediately.
- If an input is invalid, raise 400 Bad Request immediately.
- Do not return partial data on error.
- Do not expose internal error details (stack traces) to the client.

### 4. Input Validation
- **All Inputs**: Must be validated (type, length, content).
- **Filenames**: Must be sanitized using `sanitize_filename()`.
- **Files**: Must be validated for type and size.
- **No Implicit Trust**: Treat all data from the client as potentially malicious.

### 5. Code Review Checklist
- [ ] Are permissions checked for every resource access?
- [ ] Is input validation strict and comprehensive?
- [ ] Are secrets managed via environment variables?
- [ ] Is audit logging included for sensitive actions?
- [ ] Are error messages generic to prevent info leakage?
- [ ] Are tests included for both success and failure cases?

## 🛠️ Development Workflow

1. **Fork & Branch**
   Create a feature branch: `feature/secure-upload`.

2. **Test Driven Development**
   Write a test case that fails (e.g., unauthorized access attempts).

3. **Implement Feature**
   Follow security patterns documented in the codebase.

4. **Verify**
   Run the full security test suite:
   ```bash
   pytest tests/test_security.py
   ```

5. **Submit PR**
   Explain the security implications of your change.

## 🐛 Reporting Vulnerabilities

If you find a security vulnerability, please DO NOT open a public issue.
Contact the maintainers directly or use the private vulnerability reporting mechanism.
