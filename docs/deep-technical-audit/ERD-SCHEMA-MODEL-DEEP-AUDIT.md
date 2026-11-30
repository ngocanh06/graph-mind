# DEEP AUDIT 1: ERD ↔ DATABASE SCHEMA ↔ BACKEND ORM MODELS

**Audit Date:** 28/11/2026  
**Scope:** Automated column-by-column, constraint-by-constraint, and FK-by-FK comparison across `Figure 6.1–6.3` (Database Design Ver1.2), **SQLAlchemy 2.x `Base.metadata`** (`13` ORM models), **Alembic Migrations**, and **Live PostgreSQL 18.4 (`graph-mind`, 29 tables) / Neo4j 5.18.0 / Qdrant v1.8.2**.

---

## 1. Executive Findings (New Defects Discovered Beyond Prompt 1)

| Finding ID | Classification | Severity | Hard Evidence |
|---|---|---|---|
| `DA-001` | **IMPLEMENTATION DEFECT** | **CRITICAL** | **Broken Alembic Migration Chain:** `backend/alembic/versions/a93ce8369026_migrate_to_ekai_postgres_schema.py` sets `down_revision = '0186c646946f'`, which **does not exist anywhere in `alembic/versions/`**, AND both `upgrade()` and `downgrade()` are empty `pass` stubs! Running `alembic upgrade head` on a fresh database will crash immediately. |
| `DA-002` | **BOTH** | **CRITICAL** | **ORM-Declared Foreign Keys MISSING in Live PostgreSQL:** `Base.metadata` declares physical FKs on `knowledge_upload_approvals.uploaded_by_id -> users.user_id` (`document_approval_model.py`) and `user_active_sessions.user_id -> users.user_id` (`user_active_session.py`), **yet NEITHER FK exists in live PostgreSQL** because both tables were created at runtime via raw `CREATE TABLE IF NOT EXISTS` DDL without FK clauses! |
| `DA-003` | **IMPLEMENTATION DEFECT** | **HIGH** | **ORM vs Live Nullability Drift (Runtime `IntegrityError` Risk):** `users.username` is declared `nullable=True` in `backend/app/db/postgres/models/user.py` (and DBD Table 8), **but is `NOT NULL` in live PostgreSQL**! Any user creation path omitting `username` will fail at runtime with PostgreSQL `NotNullViolationError`. Conversely, `audit_logs.status` is `nullable=False` in ORM (`models/audit_log.py`) but `nullable=True` in live PostgreSQL. |
| `DA-004` | **BOTH** | **HIGH** | **Live Physical FKs Undocumented in ORM & ERD:** Live PostgreSQL enforces `users.department_id -> departments.department_id (ON DELETE SET NULL)` and `audit_logs.user_id -> users.user_id (ON DELETE SET NULL)`, **neither of which is declared in the SQLAlchemy ORM models (`user.py`, `audit_log.py`) nor drawn in ERD Figure 6.1** (which explicitly labels `department_id (no FK)`). |
| `DA-005` | **IMPLEMENTATION DEFECT** | **HIGH** | **5 Files Execute Runtime DDL (`CREATE TABLE / ALTER TABLE`) in Application Code:** `app/db/postgres/database.py`, `app/modules/m1_data_sync/pb56_workstation_service.py`, `app/modules/m6_admin_security/document_approval_router.py`, `app/modules/m6_admin_security/rbac_matrix_service.py`, `app/modules/m6_admin_security/session_service.py`. This bypasses schema versioning and caused the live `audit_logs` 14-column hybrid schema. |

---

## 2. Complete Column-Level Diff: ORM (`Base.metadata`) vs Live PostgreSQL (`graph-mind`)

| Table (ORM vs Live) | Live Rows | Exact Column / Type / Nullable / FK Diffs | ERD Figure 6.1 Alignment |
|---|---:|---|---|
| `users` | 4 | (1) `username`: **ORM `nullable=True` vs LIVE `NOT NULL`**; (2) `email`: ORM & LIVE `VARCHAR(150)` vs DBD `VARCHAR(255)`; (3) **LIVE FK `department_id → departments.department_id` missing in ORM**; (4) Redundant index `ix_users_id` duplicates `users_pkey`. | **MISMATCH:** ERD draws `role (BR-04, 5 codes)` & `department_id (no FK)`. |
| `departments` | 8 | **LIVE ONLY — NO ORM MODEL** (`department_id`, `name UNIQUE`, `description`, `created_at`). Queried via raw SQL `SELECT name FROM departments WHERE department_id = $1`. | **MISSING:** Omitted from Figure 6.1 and marked `[PLANNED]` in DBD. |
| `audit_logs` | 82 | **6 LIVE-ONLY LEGACY COLUMNS** (`user_id`, `module_name`, `target_type`, `target_id`, `details jsonb`, `ip_address inet`); `status`: **ORM `NOT NULL` vs LIVE `NULL`**; **LIVE FK is on `user_id → users.user_id`**, NOT `actor_id`! | **MISMATCH:** ERD draws 8-col schema with `FK[P] actor_id`. |
| `user_active_sessions` | 4 | **ORM FK `user_id → users.user_id` MISSING in LIVE PG** (created by raw SQL in `session_service.py` without `REFERENCES users`). | **MISMATCH:** ERD draws `PK,FK` (implying physical FK exists). |
| `knowledge_upload_approvals` | 2 | **ORM FK `uploaded_by_id → users.user_id` MISSING in LIVE PG** (created by raw SQL in `document_approval_router.py`). `sha256_hash VARCHAR(64)` exists in both ORM and LIVE. | **MISMATCH:** ERD still marks `sha256_hash [P]`. |
| `knowledge_access_policies` | 20 | Columns match (`12` cols, `UNIQUE(role_code, department_code, resource_type)` verified); missing physical FK `updated_by` and `CHECK` on `data_scope`. | **MATCH** (correctly marked `FK[P]`). |
| `knowledge_permissions` | 0 | Columns match (`5` cols), 0 rows; legacy table coexisting with `knowledge_access_policies` AND live-only `rbac_permissions` (10 rows). | **MATCH** (dashed legacy box; omits `rbac_permissions`). |
| `password_reset_otps` | 0 | Columns match (`7` cols); coexists with live-only legacy `otp_codes` (0 rows). | **MATCH** (logical link `email`). |
| `pb56_workstations` | 0 | Columns match (`23` cols); 0 `CHECK` constraints; coexists with live-only `aegis_agents` (0 rows). | **MATCH**. |
| `pb56_workstation_sync_logs` | 0 | Columns, `JSONB`, `UNIQUE(workstation_id, report_id)`, and `FK ON DELETE CASCADE` all match 100%. | **MATCH**. |
| `pb56_sync_mode_audit_logs` | 0 | Columns and `FK ON DELETE CASCADE` match 100%; 0 `CHECK` constraints. | **MATCH**. |
| `sop_documents` | 4 | Columns & `FK author_id SET NULL` match; uses `json` instead of `jsonb`; redundant `ix_sop_documents_id` duplicates PK. | **MATCH**. |
| `copilot_sessions` | 33 | Columns & `FK user_id CASCADE` match; uses `json` instead of `jsonb`; coexists with live-only `chat_sessions` & `chat_messages` (0 rows). | **MATCH**. |
| `shift_reports` | 0 | Columns & `FK author_id SET NULL` match; uses `json` instead of `jsonb`; redundant `ix_shift_reports_id` duplicates PK. | **MATCH**. |
| **15 Legacy / Alembic Tables** | 10 (`rbac_permissions`), 1 (`alembic_version`), 0 (13 tables) | `LIVE_ONLY_NO_ORM`: `aegis_agents`, `alembic_version`, `alerts`, `auth_sessions`, `baseline_runs`, `benchmark_questions`, `chat_messages`, `chat_sessions`, `data_scopes`, `documents`, `fine_tuning_runs`, `oauth_connections`, `otp_codes`, `rbac_permissions`, `sync_logs`. | **UNACCOUNTED** in DBD Ver1.2 & Figure 6.1. |

---

## 3. Neo4j & Qdrant Deep Verification Summary

- **Neo4j 5.18.0:** 4 duplicate uniqueness constraint pairs (`CategoryID`/`id`, `CustomerID`/`id`, `ProductID`/`id`, `SubCategoryID`/`id`) confirm inconsistent ingestion property casing; **0 full-text indexes** exist despite Table 61 declaring `entity_fulltext_idx` and `clause_text_idx`; `:Employee` has **0 nodes**; `:Department` has **8 nodes** (ERD Figure 6.2 says 5).
- **Qdrant v1.8.2:** `adventureworks_entities` (`26,129` points) has **`payload_schema = {}` (0 payload indexes)**; `cuad_contracts` (`58,630` points) runs `on_disk=false`, `ef_construct=100`, `quantization=null` (contradicting DBD Table 64).
