# RBAC Regression Test Cases — GraphMind

| Test Case ID | Category | Test Scenario | Preconditions | Test Data | Steps | Expected Result | Actual Result | Status | Severity | Related Module | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| RBAC-REG-001 | Regression | Existing ACL filter unit suite | Post-fix codebase | `test_step2b3_acl_filter.py` | `python -m pytest` | 0 regressions | All passed | PASS | High | Core RBAC | Pytest (94 passed) |
| RBAC-REG-002 | Regression | Existing Qdrant ACL allowlist suite | Post-fix codebase | `test_qdrant_acl_allowlist.py` | `python -m pytest` | 0 regressions | All passed | PASS | High | Qdrant ACL | Pytest (94 passed) |
| RBAC-REG-003 | Regression | Existing Shadow Mode & Secondary Gate suites | Post-fix codebase | `test_step2b5_shadow_mode.py`, `test_step2b6_context_gate_secondary.py` | `python -m pytest` | 0 regressions | All passed | PASS | High | Copilot | Pytest (94 passed) |
| RBAC-REG-004 | Regression | Existing Step 0B & Matrix suites | Post-fix codebase | `test_step0b_security.py`, `test_step2b8_matrix_suite.py`, `test_step2b2_policy_normalization.py` | `python -m pytest` | 0 regressions | All passed | PASS | Critical | RBAC / M6 | Pytest (94 passed) |
| RBAC-REG-005 | Regression | New Security Audit Regression Suite | Post-fix codebase | `test_rbac_security_audit.py` | `python -m pytest` | All 4 new test groups pass | 4 passed | PASS | Critical | All Fixed Modules | Pytest (94 passed) |
