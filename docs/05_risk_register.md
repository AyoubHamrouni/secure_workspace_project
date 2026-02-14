# 05_risk_register.md
## Security Risk Register

---

## 1. Purpose of This Document

This document identifies, assesses, and tracks **security risks** associated with the system.

A risk represents the possibility that a **threat exploits a vulnerability**, resulting in negative impact to system assets.

The purpose of this register is to:
- Make risks explicit and visible
- Prioritize security concerns
- Support informed design and implementation decisions
- Track how risks are handled over time

This document is expected to evolve throughout the project lifecycle.

---

## 2. Risk Assessment Methodology

Risks are assessed using two qualitative factors:

- **Likelihood**  
  The probability that the risk could be exploited

- **Impact**  
  The potential damage if the risk is realized

Risk levels are categorized as:
- Low
- Medium
- High
- Critical

Risk treatment options include:
- Mitigate
- Accept
- Transfer
- Defer

---

## 3. Risk Register

### RISK-01: Broken Access Control

- **Description:**  
  Authorization checks are missing, inconsistent, or bypassable, allowing users to perform unauthorized actions.

- **Affected Assets:**  
  Documents, workspace data, user roles

- **Threat Sources:**  
  Authenticated malicious users

- **Likelihood:** High  
- **Impact:** Critical  
- **Overall Risk:** Critical  

- **Risk Treatment:** Mitigate  
- **Notes:**  
  Centralized authorization logic and deny-by-default enforcement are required.

---

### RISK-02: Cross-Workspace Data Exposure

- **Description:**  
  Users access data belonging to workspaces they are not members of.

- **Affected Assets:**  
  Documents, workspace metadata

- **Threat Sources:**  
  Authenticated users, compromised accounts

- **Likelihood:** Medium  
- **Impact:** Critical  
- **Overall Risk:** High  

- **Risk Treatment:** Mitigate  
- **Notes:**  
  All data access must be scoped by workspace context.

---

### RISK-03: Insecure Direct Object Reference (IDOR)

- **Description:**  
  Attackers access or manipulate resources by guessing or modifying object identifiers.

- **Affected Assets:**  
  Documents, metadata

- **Threat Sources:**  
  Authenticated users

- **Likelihood:** High  
- **Impact:** High  
- **Overall Risk:** High  

- **Risk Treatment:** Mitigate  
- **Notes:**  
  Object access must always be authorized independently of identifiers.

---

### RISK-04: Privilege Escalation

- **Description:**  
  Users gain permissions beyond their assigned role.

- **Affected Assets:**  
  Workspace control, documents, users

- **Threat Sources:**  
  Authenticated malicious users

- **Likelihood:** Medium  
- **Impact:** High  
- **Overall Risk:** High  

- **Risk Treatment:** Mitigate  
- **Notes:**  
  Role changes and privileged actions must be strictly controlled.

---

### RISK-05: Authentication Bypass

- **Description:**  
  Attackers bypass authentication mechanisms and access protected resources.

- **Affected Assets:**  
  All protected system assets

- **Threat Sources:**  
  Unauthenticated attackers

- **Likelihood:** Low  
- **Impact:** Critical  
- **Overall Risk:** High  

- **Risk Treatment:** Mitigate  
- **Notes:**  
  Authentication must be enforced consistently at entry points.

---

### RISK-06: Account Compromise

- **Description:**  
  A legitimate user account is taken over and misused.

- **Affected Assets:**  
  Documents, workspace integrity

- **Threat Sources:**  
  External attackers

- **Likelihood:** Medium  
- **Impact:** High  
- **Overall Risk:** High  

- **Risk Treatment:** Mitigate / Accept (Partial)  
- **Notes:**  
  Some risk remains even with strong controls; monitoring and detection may be added later.

---

### RISK-07: Insufficient Input Validation

- **Description:**  
  Malicious or malformed input causes unintended behavior.

- **Affected Assets:**  
  System stability, data integrity

- **Threat Sources:**  
  All users

- **Likelihood:** Medium  
- **Impact:** Medium  
- **Overall Risk:** Medium  

- **Risk Treatment:** Mitigate  
- **Notes:**  
  Server-side input validation is mandatory.

---

### RISK-08: Information Disclosure via Errors

- **Description:**  
  Error messages leak sensitive information.

- **Affected Assets:**  
  Internal system details, identifiers

- **Threat Sources:**  
  All users

- **Likelihood:** Medium  
- **Impact:** Medium  
- **Overall Risk:** Medium  

- **Risk Treatment:** Mitigate  
- **Notes:**  
  Errors must be generic and non-revealing.

---

## 4. Risk Ownership

Each identified risk must have an owner responsible for:
- Understanding the risk
- Ensuring appropriate treatment
- Reviewing changes as the system evolves

For this project, the **project author** is the default risk owner.

---

## 5. Risk Review & Evolution

The risk register must be reviewed:
- Before major architectural changes
- After significant feature additions
- After security testing activities

New risks should be added as they are discovered.

---

## 6. Risk Acceptance Statement

Not all risks can be fully eliminated.

Some risks may be:
- Temporarily accepted
- Deferred to later phases
- Mitigated partially due to project constraints

All accepted risks must be **explicitly documented**.

---

## 7. Document Status

**Phase 2 – Risk Register: Established**

This document provides a structured view of known security risks and their treatment.

