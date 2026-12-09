# RBAC Database Audit — GraphMind

## 1. Audited Tables & Constraints (PostgreSQL)
- `users`: `user_id` (PK), `email`, `username`, `role`, `department_id` (FK → `departments`), `is_active`, `status`, `is_superuser`, `deleted_at`.
- `departments`: `department_id` (PK), `name`.
- `knowledge_access_policies`:
  - `id` (UUID PK), `role_code`, `department_code`, `resource_type`.
  - Unique constraint: `uq_role_dept_resource_policy (role_code, department_code, resource_type)` — prevents duplicate policy cells.
  - Indexes: `ix_kap_role_dept`, `ix_kap_resource`.
  - Flags: `can_query`, `can_view_citation`, `can_edit`, `can_upload`, `can_view_sensitive` (`NOT NULL DEFAULT FALSE`), `data_scope` (`NOT NULL DEFAULT 'NONE'`).
- `knowledge_permissions`: legacy domain/role boolean table (`permissions_api.py`).
- `knowledge_upload_approvals`: staging queue for document upload approval workflow.
- `audit_logs`: immutable audit trail (`RBAC_MATRIX_UPDATE`, `RBAC_MATRIX_RESET`, `ROLE_CHANGE`, `DEPARTMENT_CHANGE`, `USER_LOCK`, `ACL_SHADOW_BLOCKED`).

## 2. Database & Seed Findings
1. **Seed Privilege Escalation (`RBAC-ISS-009` — FIXED):** `backend/app/db/postgres/seeds/seed_users.py` seeded `exec` (`executive@graphmind.ai`) with `is_superuser=True`. Combined with `is_system_admin()` trusting `is_superuser`, this granted full Admin privileges to Executive in live DB. Fixed in both `rbac.py` (`is_system_admin` checks `canonical_role(user) == "it_admin"`) and `seed_users.py` (`is_superuser=False`).
2. **Transaction Atomicity:** `bulk_update_policies()` updates all policy cells inside a single SQLAlchemy transaction (`await db.commit()`), then writes the `AuditLog` entry.
3. **Cache Consistency:** No Redis/in-memory RBAC policy cache exists; `get_user_scope()` reads PostgreSQL live per request, eliminating cache-staleness leaks across users or after policy revocation.
4. **Remaining Limitation (Low):** `user_admin_api.py` (`change_role`, `change_department`) does not revoke `active_jti`, though `get_request_user()` re-reads `User` from PostgreSQL on every request so backend permissions update immediately; only frontend `localStorage` (`aegis_user`) remains stale until refresh/re-login.
