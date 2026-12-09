# RBAC Integration Test Cases — GraphMind

| Test Case ID | Category | Test Scenario | Preconditions | Test Data | Steps | Expected Result | Actual Result | Status | Severity | Related Module | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| RBAC-INT-001 | Integration | Partial-sensitive Qdrant filter on live `cuad_contracts` | Qdrant running on `:6333` | `SALES` non-sensitive + `LEGAL` sensitive | `POST /collections/cuad_contracts/points/scroll` with nested `must/should` filter | Returns `ZtoExpress...pdf` (`CONFIDENTIAL`) | Matched 2 points (`CONFIDENTIAL`) | PASS | High | Qdrant + RBAC | Live Qdrant probe |
| RBAC-INT-002 | Integration | Qdrant allowlist & shadow mode integration | Pytest suite | `test_qdrant_acl_allowlist.py`, `test_step2b5_shadow_mode.py` | Run pytest | All tests pass | PASS (part of 94 passed) | PASS | High | Copilot / Qdrant | Pytest output |
| RBAC-INT-003 | Integration | Context gate secondary defense & matrix suite | Pytest suite | `test_step2b6_context_gate_secondary.py`, `test_step2b8_matrix_suite.py` | Run pytest | All tests pass | PASS (part of 94 passed) | PASS | High | Copilot / GraphRAG | Pytest output |
| RBAC-INT-004 | Integration | Client role spoofing & policy normalization | Pytest suite | `test_step0b_security.py`, `test_step2b2_policy_normalization.py` | Run pytest | All tests pass | PASS (part of 94 passed) | PASS | Critical | Auth / RBAC | Pytest output |
