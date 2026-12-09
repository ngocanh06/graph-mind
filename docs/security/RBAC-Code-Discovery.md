# RBAC Code Discovery — GraphMind

**Audit Date:** 2026-12-05  
**Scope:** Full-stack RBAC, Granular Knowledge Access Matrix, Department Scope, Sensitive Data Governance (BR-02..BR-05, US19, PB02).

## 1. Tech Stack & Runtime Environment
- **Frontend:** React + Vite (`frontend/`, dev server on `http://localhost:5173`, proxy `/api` → `http://127.0.0.1:5000`).
- **Backend:** FastAPI + Python 3.14 + SQLAlchemy Async (`backend/`, uvicorn on `http://127.0.0.1:5000`, 168 live OpenAPI routes).
- **Databases:**
  - PostgreSQL (`localhost:5432`) — Users, Departments, `knowledge_access_policies`, `knowledge_permissions`, `knowledge_upload_approvals`, `audit_logs`, active session `jti`.
  - Neo4j (`localhost:7474` / `7687`) — 56,145 nodes / 164,149 relationships (Knowledge Graph + Documents).
  - Qdrant (`localhost:6333`) — 58,728 vector points (`cuad_contracts`, `adventureworks_entities`).
- **Auth Mechanism:** JWT Bearer token (`decode_access_token`) with DB user lookup (`is_active`, `status != 'locked'`, `deleted_at IS NULL`) and active `jti` verification (`session_service.py`). No external Redis cache is used for RBAC policy lookup (policies are read live from PostgreSQL per request).

## 2. Authorization Component Map

| Thành phần | Vị trí source code | Chức năng | Tình trạng |
|---|---|---|---|
| Authentication | `backend/app/api/v1/auth.py`, `backend/app/core/security.py`, `backend/app/modules/m6_admin_security/session_service.py` | Login (`identifier`+`password`), JWT issue/decode, active `jti` check | Verified |
| Role Management | `backend/app/modules/m6_admin_security/rbac.py`, `user_admin_api.py` | Canonical role mapping (`it_admin`, `executive`, `knowledge_manager`, `standard`), CRUD users/roles | Fixed (`is_system_admin` hardened) |
| Permission Management | `backend/app/modules/m6_admin_security/rbac_matrix_router.py`, `rbac_matrix_service.py`, `rbac_matrix_schema.py`, `permissions_api.py` | Granular RBAC Matrix (4 roles × 5 depts × 5 flags) | Fixed (validation, parent-child, dept lookup) |
| Department Scope & ACL Engine | `backend/app/core/rbac.py` | `get_request_user`, `get_user_scope`, `ScopeContext`, `build_acl_filter`, `ACLFilter`, `filter_graph_entities_by_scope` | Fixed (per-dept `can_view_sensitive`) |
| Admin Guard Dependency | `backend/app/modules/m6_admin_security/deps.py` | `get_admin_user` enforcing `is_system_admin(actor)` | Verified |
| Document Write/Sync Auth | `backend/app/modules/m1_data_sync/webhook.py` | `_verify_doc_action_auth`, `_assert_doc_action_permission` for upload/rename/replace/delete | Fixed (critical bypass closed) |
| Document Read/Raw/Download | `backend/app/main.py` (`/api/documents`, `/detail`, `/raw`, `/download`) | Inventory, detail, raw preview, C4 admin-only download | Fixed (`/raw` cross-dept & sensitive bypass closed) |
| Graph Editor | `backend/app/api/v1/graph_editor.py` | `/api/graph/verify`, `/api/graph/entity/{id}/properties` | Fixed (Executive blocked, Manager dept-scoped) |
| AI Copilot & Search | `backend/app/api/v1/copilot.py`, `backend/app/main.py` (`/api/search`, `/api/qdrant/points`, `/api/vector-search`) | Pre-filtered Qdrant/Neo4j retrieval + citation redaction | Fixed (`/api/qdrant/points` ACL filter added) |
| Database Schema & Seeds | `backend/app/modules/m6_admin_security/rbac_matrix_model.py`, `backend/app/db/postgres/seeds/seed_users.py` | `knowledge_access_policies` table (`uq_role_dept_resource_policy`), user seeding | Fixed (`exec` seed `is_superuser=False`) |
| Frontend Matrix & Route Guard | `frontend/src/views/m6_admin_security/GranularRbacMatrix.jsx`, `frontend/src/App.jsx` | Admin RBAC UI, view-level route guards | Fixed (parent-child toggle, fail-closed default role) |
| Audit Log | `backend/app/modules/m6_admin_security/audit_service.py` | Records `RBAC_MATRIX_UPDATE`, `RBAC_MATRIX_RESET`, `ROLE_CHANGE`, `DEPARTMENT_CHANGE`, `USER_LOCK` | Verified |

## 3. Verified Execution Flows

### 3.1 User Login → Resource Access
```mermaid
flowchart LR
  U["User Login (/api/v1/auth/login)"] --> JWT["JWT (sub, role, jti)"]
  JWT --> ReqUser["get_request_user(): DB User + active + jti check"]
  ReqUser --> Scope["get_user_scope(): DB dept + knowledge_access_policies"]
  Scope --> ACL["build_acl_filter(scope): per-dept allowed + sensitive_depts"]
  ACL --> Engines["Qdrant pre-filter / Neo4j Cypher / In-memory matches_payload"]
```

### 3.2 Admin Update RBAC Matrix → Live Policy Effect
```mermaid
flowchart LR
  UI["GranularRbacMatrix.jsx"] --> PUT["PUT /api/admin/rbac-matrix"]
  PUT --> Guard["get_admin_user() -> is_system_admin() == it_admin"]
  Guard --> Schema["PolicyCellUpdate: enum + parent-child validation"]
  Schema --> DB["PostgreSQL knowledge_access_policies (1 tx) + AuditLog"]
  DB --> Live["Next user request reads fresh DB policy (no stale cache)"]
```
