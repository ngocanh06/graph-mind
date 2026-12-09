# RBAC API Authorization Audit — GraphMind

Total live OpenAPI routes inspected on `http://127.0.0.1:5000`: **168**.

## Core Security-Sensitive Endpoints

| Endpoint | Method | Authentication | Required Permission / Guard | Dept / Sensitive Scope | Result |
|---|---|---|---|---|---|
| `/api/admin/rbac-matrix` | GET, PUT | JWT + DB + `jti` | `get_admin_user` (`it_admin` only) | Global Admin | PASS (fixed `EXEC` bypass) |
| `/api/admin/rbac-matrix/bulk-update` | POST | JWT + DB + `jti` | `get_admin_user` + `PolicyCellUpdate` | Global Admin | PASS (enum + parent-child added) |
| `/api/admin/rbac-matrix/reset-default` | POST | JWT + DB + `jti` | `get_admin_user` | Global Admin | PASS |
| `/api/admin/rbac-matrix/user-scope/me` | GET | `get_request_user` | Authenticated self | Real DB dept + matrix | PASS (fixed hardcoded `SALES`) |
| `/api/v1/admin/users` (+ `/role`, `/department`, `/lock`, `/unlock`, `/reset-password`, `DELETE`) | GET/POST/PATCH/DELETE | JWT + DB + `jti` | `get_admin_user` (`it_admin` only) | Global Admin | PASS (fixed `EXEC` bypass) |
| `/api/v1/admin/audit-logs` | GET | JWT + DB + `jti` | `get_admin_user` | Global Admin | PASS |
| `/api/admin/upload-approvals` (+ `/approve`, `/reject`, `/preview`) | GET/POST | JWT + DB + `jti` | `is_system_admin` | Global Admin | PASS |
| `/api/documents/upload` (`/api/v1/sync/upload`) | POST | `_verify_doc_action_auth` (DB + `jti`) | `_assert_doc_action_permission(..., "upload")` | Dept `can_query` + `can_upload` | PASS (critical bypass fixed) |
| `/api/documents/rename`, `/replace` | POST | `_verify_doc_action_auth` (DB + `jti`) | `_assert_doc_action_permission(..., "edit")` | Dept `can_query` + `can_edit` | PASS (critical bypass fixed) |
| `/api/documents/delete` | POST | `_verify_doc_action_auth` (DB + `jti`) | `_assert_doc_action_permission(..., "delete")` | Admin or Manager w/ `can_edit` | PASS (critical bypass fixed) |
| `/api/documents/raw` | GET | `get_user_scope` | `assert_document_access` + `ACLFilter` | Dept + `can_view_sensitive` | PASS (critical bypass fixed) |
| `/api/documents/download` | GET | `get_user_scope` | Admin/Unrestricted only (C4) | Global Admin | PASS |
| `/api/qdrant/points` | GET | `get_user_scope` | `build_acl_filter` + `include_inactive` Admin-only | Dept + `can_view_sensitive` | PASS (critical leak fixed) |
| `/api/vector-search`, `/api/qdrant/search` | POST | `get_user_scope` | `build_acl_filter` + `is_document_allowed` | Dept + `can_view_sensitive` | PASS |
| `/api/neo4j/cypher` | POST | `get_user_scope` | `admin`/`it_admin`/`executive` + read-only regex | Global read-only | PASS |
| `/api/graph/verify`, `/api/graph/entity/{id}/properties` | POST, PUT | `get_user_scope` | `it_admin`/`knowledge_manager` + `_assert_entity_in_scope` | Dept + `can_view_sensitive` | PASS (high bypass fixed) |
| `/api/copilot/ask` | POST | `get_user_scope` | `build_acl_filter` + `check_data_scope_permission` + Grounding Gate | Dept + per-dept `can_view_sensitive` | PASS |
| `/api/dashboard/kpis`, `/api/dashboard/briefing` | GET, POST | `get_user_scope` | `assert_executive_access` (BR-05) | Admin / Executive | PASS |
| `/api/v1/connectors/google/configure`, `/disconnect`, `/mock-connect` | POST | `get_user_scope` | Admin only (403 otherwise) | Global Admin | PASS |
