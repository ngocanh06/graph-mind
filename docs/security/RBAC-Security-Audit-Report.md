# RBAC Security Audit Report — GraphMind

**Date:** 2026-12-05  
**Environment:** Local Dev/Test (`Backend :5000`, `Frontend :5173`, `PostgreSQL :5432`, `Qdrant :6333`, `Neo4j :7687`). No production databases touched; no user data deleted.

## 1. Executive Summary
A full-stack RBAC security audit was conducted across Backend (168 live FastAPI routes), Database (PostgreSQL, Neo4j, Qdrant), and Frontend (`GranularRbacMatrix.jsx`, `App.jsx`).  
- **Findings:** **11 issues** identified (**3 Critical, 4 High, 2 Medium, 2 Low**).
- **Remediated:** **9 issues fixed** (**100% of Critical, High, and Medium issues resolved**), backed by **94 passing unit/security tests** and live API/Qdrant/Browser verification.
- **Remaining:** **2 Low issues** documented with low security impact (`RBAC-ISS-010`, `RBAC-ISS-011`).

## 2. System Architecture & RBAC Implementation Overview
- See [RBAC-Code-Discovery.md](RBAC-Code-Discovery.md) and [RBAC-Architecture-Analysis.md](RBAC-Architecture-Analysis.md).

## 3. Permission Resolution, Department Scope, Global Scope & Sensitive Data
- **Permission Resolution:** Live PostgreSQL lookup per request (`get_request_user` → `get_user_scope` → `build_acl_filter`).
- **Department Scope:** Enforced across 5 departments (`SALES`, `LEGAL`, `ACCOUNTING_PROCUREMENT`, `IT`, `RND`) in Copilot, Vector Search, Qdrant Points, Documents Raw/Detail, Document Write/Delete, and Graph Editor.
- **Global Scope:** `it_admin` (BR-03) and `executive` (BR-05) have cross-department read scope, while Admin management APIs and Graph Editor mutations are strictly denied to `executive` (verified 403 live).
- **Sensitive Data Protection:** Per-department `can_view_sensitive` (`CONFIDENTIAL`/`RESTRICTED`) is now consistently enforced in Qdrant pre-filters, Neo4j Cypher, in-memory `ACLFilter`, Graph entity filtering, and `/api/documents/raw`.

## 4. Key Security Findings & Risk Assessment
- **Privilege Escalation (Closed):** `RBAC-ISS-001` (unprotected doc upload/rename/replace/delete), `RBAC-ISS-009` (`executive` with `is_superuser=True` accessing Admin APIs), `RBAC-ISS-006` (Executive & cross-dept Manager mutating Neo4j).
- **Department & Sensitive Data Leakage (Closed):** `RBAC-ISS-002` (`/api/documents/raw` cross-dept fallback & missing classification check), `RBAC-ISS-003` (`/api/qdrant/points` unfiltered vector leak), `RBAC-ISS-004` (broken per-dept `can_view_sensitive` enforcement).
- **Frontend Hardening (Closed):** `RBAC-ISS-007` (stale child flags on toggle off), `RBAC-ISS-008` (fail-open `"executive"` default role).

## 5. Recommended Next Improvements
1. Call `clear_active_jti()` on `ROLE_CHANGE` / `DEPARTMENT_CHANGE` in `user_admin_api.py` if immediate frontend session logout is desired (`RBAC-ISS-010`).
2. Confirm with product owners whether `GranularRbacMatrix.jsx` should store separate rows per `department_code` instead of updating `department_code="ALL"` (`RBAC-ISS-011`).
3. Add CI execution of `pytest backend/app/tests/unit/test_rbac_security_audit.py` on every pull request.

## 6. Final Conclusion
**Status: PASS WITH LIMITATIONS** — All Critical, High, and Medium RBAC vulnerabilities discovered in scope have been fixed and verified via automated unit tests (94 passed) and live API/Qdrant testing; 2 Low UX/session items remain documented.
