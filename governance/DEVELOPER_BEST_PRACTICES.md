# 🛡️ Secure Workspace Platform: Developer Best Practices

### _Standards for Identity-Centric Security Engineering_

---

## 1. Architectural Guard Patterns

Every sensitive endpoint within the platform **must** be protected by a centralized security guard. Do not implement ad-hoc authorization logic within business handlers.

### 🛡️ Nexus Core Access (`AdminOnly`)

Reserve `AdminOnly` for global infrastructure monitoring and master audit streams.

```python
@router.get("/admin/stats", dependencies=[Depends(AdminOnly())])
def get_global_stats():
    ...
```

### 🔐 High-Assurance Identity (`MfaProtected`)

Use `MfaProtected` for irreversible or high-sensitivity actions like workspace deletion or secret rotation.

```python
@router.delete("/workspaces/{id}", dependencies=[Depends(MfaProtected())])
async def delete_vault(id: str):
    ...
```

---

## 2. Defensive Data Handling

### Binary-Level Validation

Never trust client-supplied MIME types. Utilize the `libmagic` primitives implemented in the document layer to verify the actual block-header of uploaded artifacts.

### Cryptographic Integrity

All data ingress must be anchored with a SHA-256 integrity hash. When retrieving data, verify the current hash against the stored anchor to detect out-of-band tampering.

### Path Isolation

Utilize UUID-based storage paths and generic filenames in the persistent layer. This prevents "Leaked Filename" metadata and eliminates the possibility of path traversal attacks.

---

## 3. Operational Integrity (OpsSec)

### Tamper-Evident Auditing

Every authentication event and sensitive data mutation **must** emit a tactical audit log. Logs should never be suppressed, even for failed operations (crucial for threat detection).

### Secret Sovereignty

Avoid "Secret Leakage" by utilizing environment-level isolation. Never commit high-entropy keys to the repository. Use `secure_init.py` for local development node initialization.

---

## 4. Coding Standards

- **Strict Typing**: Minimize `any` and `unknown` types in the frontend. Maintain the Neural Link between client-side interfaces and backend models.
- **Fail-Secure Defaults**: Security checks should default to `Deny`. Only explicitly authorized conditions should result in an `Allow` state.
- **Generic Errors**: To prevent enumeration, system errors should be generic. Leakage of stack traces or internal DB IDs is a security violation.

---

_Maintained by the Nexus Core Security Engineering Team._
