# RBAC Test Strategy — GraphMind

## 1. Objectives & Scope
Verify end-to-end authorization enforcement across 4 roles (`ADMIN`, `EXECUTIVE`, `DEPARTMENT_MANAGER`, `STANDARD_USER`), 5 departments (`SALES`, `LEGAL`, `ACCOUNTING_PROCUREMENT`, `IT`, `RND`), and 5 permission flags (`can_query`, `can_view_citation`, `can_view_sensitive`, `can_edit`, `can_upload`).

## 2. Test Layers
1. **Unit & Policy Engine Tests (`pytest`):** `test_rbac_security_audit.py`, `test_step2b3_acl_filter.py`, `test_qdrant_acl_allowlist.py`, `test_step2b5_shadow_mode.py`, `test_step2b6_context_gate_secondary.py`, `test_step2b8_matrix_suite.py`, `test_step0b_security.py`, `test_step2b2_policy_normalization.py` (94 test cases).
2. **Live API Security & Cross-Department Tests:** Direct HTTP requests against `http://127.0.0.1:5000` with real JWTs for `admin@graphmind.ai`, `executive@graphmind.ai`, `manager@graphmind.ai`, `ops@graphmind.ai`, plus unauthenticated and malformed tokens.
3. **Live Qdrant Pre-Filter Verification:** Direct scroll query against `http://localhost:6333/collections/cuad_contracts/points/scroll` validating nested partial-sensitive ACL filter syntax.
4. **Live Browser UI Verification:** Chrome DevTools verification of `http://localhost:5173/#admin` (Granular RBAC Matrix rendering, filters, zero 500s).

## 3. Data Safety Rules
- Only local dev/test services (`127.0.0.1:5000`, `localhost:5173`, `localhost:6333`) were tested.
- Zero destructive DB resets or deletions of real documents/users were performed.
