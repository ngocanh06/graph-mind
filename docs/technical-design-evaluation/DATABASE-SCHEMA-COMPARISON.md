# DATABASE SCHEMA COMPARISON — GRAPHMIND (C1SE18)

**Comparison Axes:** `Database Design Document (Ver1.2)` vs `ERD (Figure 6.1–6.3)` vs `Live PostgreSQL 18.4 (graph-mind)` vs `Live Neo4j 5.18.0` vs `Live Qdrant v1.8.2` vs `Backend ORM Models & Migrations`  
**Inspection Date:** 28/11/2026 (100% Read-Only Live Introspection)

---

## 1. PostgreSQL Schema Comparison (29 Live Tables vs 13 Documented MVP Tables)

- **Server & Database Name Mismatch:**
  - **Documented:** `PostgreSQL 15+`, database `graph_mind`, `13 implemented tables` + `21 [PLANNED] tables`.
  - **Actual Live:** **`PostgreSQL 18.4`**, database **`graph-mind`** (hyphen!), **`29` physical tables** (`alembic_version = a93ce8369026`), **`20` Foreign Keys**, **`79` Indexes**.

### 1.1. Active MVP Tables (14 Live Tables)

| Table Name | DBD Ver1.2 Status | ERD Fig 6.1 | Live PG Cols / Rows | Backend ORM Model | Exact Schema Differences Found |
|---|---|---|---|---|---|
| `users` | Implemented (17 cols incl. 2 `[P]`) | `role (5 codes)`, `department_id (no FK)` | 15 cols / 4 rows | `models/user.py` | **MISMATCH:** Live has physical FK `users.department_id → departments.department_id (SET NULL)` (ERD says `no FK`!); `email` is `VARCHAR(150)` (DBD says `255`); 0 CHECK constraints; redundant index `ix_users_id` duplicates `users_pkey`. |
| `departments` | **`[PLANNED]`** (Table 22) | **OMITTED** | **4 cols / 8 rows** | None (raw SQL queried in auth/rbac) | **CRITICAL MISMATCH:** Active in live PG with 8 rows and referenced by `users.department_id` FK! |
| `password_reset_otps` | Implemented (7 cols) | Logical link `email` | 7 cols / 0 rows | `models/otp.py` | **MATCH** (coexists with legacy empty `otp_codes` table). |
| `user_active_sessions` | Implemented (6 cols, FK`[P]`) | Draws `PK,FK` (inconsistent!) | 6 cols / 4 rows | `models/user_active_session.py` | **PARTIAL:** Missing physical FK to `users.user_id`; coexists with legacy empty `auth_sessions`. |
| `knowledge_access_policies` | Implemented (12 cols, FK`[P]`) | `FK[P] updated_by` | 12 cols / 20 rows | `m6/rbac_matrix_model.py` | **PARTIAL:** Missing physical FK `updated_by` & CHECK on `data_scope`; `UNIQUE(role_code, department_code, resource_type)` verified live. |
| `knowledge_permissions` | Implemented (legacy) | Dashed legacy box | 5 cols / 0 rows | `models/knowledge_permission.py` | **MATCH** (unused 0-row legacy table; plus live DB also has `rbac_permissions` with 10 rows!). |
| `audit_logs` | Implemented (8 cols, FK`[P]`) | `FK[P] actor_id` | **14 cols / 82 rows** | `models/audit_log.py` | **MISMATCH:** Live table mixes 6 legacy columns (`user_id`, `module_name`, `target_type`, `target_id`, `details jsonb`, `ip_address inet`) with 8 new columns; physical FK is on `user_id` (not `actor_id`); no DB immutability trigger. |
| `knowledge_upload_approvals` | Implemented (17 cols, `sha256_hash [P]`) | `sha256_hash [P]`, `FK[P] uploaded_by_id` | 17 cols / 2 rows | `m6/document_approval_model.py` | **PARTIAL:** `sha256_hash VARCHAR(64)` already exists live (not `[P]`); missing physical FK `uploaded_by_id`; 0 CHECK constraints. |
| `pb56_workstations` | Implemented (23 cols) | PK `id (VARCHAR 64)` | 23 cols / 0 rows | `m1/pb56_workstation_model.py` | **MATCH** (0 CHECK constraints; coexists with legacy `aegis_agents`). |
| `pb56_workstation_sync_logs` | Implemented (11 cols) | FK `workstation_id CASCADE`, UQ `report_id` | 11 cols / 0 rows | `m1/pb56_workstation_model.py` | **MATCH** — `UNIQUE(workstation_id, report_id)` and `ON DELETE CASCADE` verified live. |
| `pb56_sync_mode_audit_logs` | Implemented (12 cols) | FK `workstation_id CASCADE` | 12 cols / 0 rows | `m1/pb56_workstation_model.py` | **MATCH** — `ON DELETE CASCADE` verified live; 0 CHECK constraints. |
| `sop_documents` | Implemented (15 cols) | FK `author_id SET NULL` | 15 cols / 4 rows | `models/sop_document.py` | **PARTIAL:** FK `SET NULL` verified; uses `json` instead of `jsonb`; redundant `ix_sop_documents_id` duplicates PK. |
| `copilot_sessions` | Implemented (12 cols) | FK `user_id CASCADE` | 12 cols / 33 rows | `models/copilot_session.py` | **PARTIAL:** Uses `json` instead of `jsonb`; coexists with legacy empty `chat_sessions` + `chat_messages`. |
| `shift_reports` | Implemented (16 cols) | FK `author_id SET NULL` | 16 cols / 0 rows | `models/shift_report.py` | **PARTIAL:** FK `SET NULL` verified; uses `json` instead of `jsonb`; redundant `ix_shift_reports_id` duplicates PK. |

### 1.2. Undocumented Legacy Alembic Tables in Live PostgreSQL (15 Tables)

| Table Name | Live Rows | Origin & Risk |
|---|---:|---|
| `alembic_version` | 1 (`a93ce8369026`) | Alembic metadata table (valid, but migration chain is diverged from runtime `CREATE TABLE IF NOT EXISTS`). |
| `rbac_permissions` | **10** | Legacy RBAC table still touched by `ALTER TABLE rbac_permissions` at startup — 3rd redundant RBAC table! |
| `aegis_agents`, `alerts`, `auth_sessions`, `baseline_runs`, `benchmark_questions`, `chat_messages`, `chat_sessions`, `data_scopes`, `documents`, `fine_tuning_runs`, `oauth_connections`, `otp_codes`, `sync_logs` | **0** (all 13) | Ghost tables from legacy Alembic migration `a93ce8369026`; create severe confusion when inspecting live DB against DBD Ver1.2. |

---

## 2. Neo4j Schema Comparison (DBD §3.2 vs Live Neo4j 5.18.0)

| Aspect | Database Design Ver1.2 | Live Neo4j 5.18.0 | Comparison Result |
|---|---|---|---|
| **Populated Node Labels** | 10 labels (`Document: 595`, `Clause: 1,798`, `Company: 1,891`, `Department: 5`, `Employee: not reported`) | 9 populated labels (`SalesOrder: 31,465`, `Customer: 19,820`, `Company: 1,885`, `Clause: 1,813`, `Document: 603`, `Product: 504`, `SubCategory: 37`, **`Department: 8`**, `Category: 4`; **`:Employee: 0`**) | **PARTIALLY MATCH** (counts stale; `:Department` 8 vs 5; `:Employee` empty) |
| **Relationships** | 8 implemented types | 8 types (`CONTAINS_PRODUCT 121,317`, `PLACED_ORDER 31,465`, `PURCHASED 4,354`, `BELONGS_TO_DEPT 2,946`, `PARTY_TO 2,020`, `CONTAINS_CLAUSE 1,707`, `BELONGS_TO 295`, `PART_OF 37`) — total `164,141` | **MATCH** |
| **Uniqueness Constraints** | 11 declared in Table 61 (`customerID`, `productID`, etc.) | **14 constraints** — includes **4 duplicate pairs** (`CategoryID`+`id`, `CustomerID`+`id`, `ProductID`+`id`, `SubCategoryID`+`id`) plus `Company.name`, `Department.name`, `Document.id`, `Clause.id`, `Employee.EmployeeID`, `SalesOrder.SalesOrderID` | **MISMATCH** (duplicate camelCase/lowercase key constraints) |
| **Full-Text & Range Indexes** | Table 61 lists 8 range/composite indexes + **2 full-text indexes** (`entity_fulltext_idx`, `clause_text_idx`) | **16 indexes** (14 constraint-backed RANGE + 2 LOOKUP); **0 full-text indexes**, **0 composite RBAC indexes** | **MISMATCH** (full-text & RBAC indexes not created in live Neo4j) |

---

## 3. Qdrant Schema Comparison (DBD §3.3 vs Live Qdrant v1.8.2)

| Collection | Metric / Dim | DBD Table 64 Config | Actual Live Qdrant Config | Payload Indexes (Live vs DBD) |
|---|---|---|---|---|
| `cuad_contracts` (`58,630` pts) | Cosine / 384 | `on_disk: true`, `ef_construct: 128`, `quantization: int8` | **`on_disk: false`, `ef_construct: 100`, `quantization: null`** | 6 live (`entity_type, department, document_id, contract_name, doc_id, is_active`) vs DBD 10 (`department_scope`, `sensitivity_level`, ...) — **MISMATCH** |
| `adventureworks_entities` (`26,129` pts) | Cosine / 384 | `on_disk: true`, shared payload schema | **`on_disk: false`, `ef_construct: 100`, `quantization: null`** | **`{}` (0 payload indexes live!)** — **CRITICAL PERFORMANCE GAP** |
| `sop_knowledge_base` | Cosine / 384 | `[PLANNED]` | Not created | **MATCH** |
