# TECHNICAL DESIGN EXECUTION EVIDENCE — GRAPHMIND (C1SE18)

**Execution Date:** 28/11/2026  
**Workspace:** `d:\CAPSTONE1\graph-mind`  
**Security & Safety Compliance:** 100% read-only database introspection; zero `ALTER`/`DROP`/`TRUNCATE` commands executed; zero passwords, API keys, or `.env` secrets logged.

---

## 1. Environment & Infrastructure Verified

- **Host OS:** Windows 11 (PowerShell 5.1), Python `3.14.6` (local dev) / `python:3.11-slim` (Docker), Node/Vite `5.4.21`.
- **Docker Containers (UP):** `neo4j_db` (`neo4j:5.18.0`, healthy), `qdrant_db` (`qdrant/qdrant:v1.8.2`), `aegis_file_watcher`.
- **Host Native Services (UP):**
  - **PostgreSQL `18.4`** on `x86_64-windows`, database name: **`graph-mind`**
  - **Ollama** (`http://localhost:11434`), active model: **`qwen2.5-7b-graphmind`** (GGUF Q4_K_M)

---

## 2. Live Database Introspection Evidence (Read-Only)

### 2.1. PostgreSQL (`graph-mind`)
- **Total Tables:** **29 tables** (`14` active MVP including `departments`, `1` `alembic_version`, `1` legacy `rbac_permissions` with 10 rows, `13` empty legacy Alembic tables).
- **Alembic Version:** `a93ce8369026`.
- **Foreign Keys:** **20 physical FKs** (confirmed `users.department_id → departments.department_id ON DELETE SET NULL`, `pb56_* → pb56_workstations ON DELETE CASCADE`, `shift_reports.author_id → users ON DELETE SET NULL`, `sop_documents.author_id → users ON DELETE SET NULL`, `audit_logs.user_id → users ON DELETE SET NULL`).
- **Indexes:** **79 indexes** (confirmed 3 redundant PK indexes: `ix_users_id`, `ix_sop_documents_id`, `ix_shift_reports_id`).
- **Live `EXPLAIN` Query Plans Verified:**
  - `EXPLAIN SELECT * FROM knowledge_access_policies WHERE role_code = 'ADMIN'` → **`Index Scan using ix_kap_role_dept`** (`cost=0.14..8.16`)
  - `EXPLAIN SELECT * FROM shift_reports WHERE department = 'SALES' AND status = 'SUBMITTED'` → **`Index Scan using ix_shift_reports_department`** (`cost=0.14..8.16`)
  - `EXPLAIN SELECT * FROM users WHERE email = 'admin@graphmind.ai'` → `Seq Scan on users` (4 rows — expected small-table plan)
  - `EXPLAIN SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 20` → `Limit -> Sort -> Seq Scan on audit_logs` (82 rows)

### 2.2. Neo4j (`bolt://localhost:7687`)
- **Populated Labels (9 labels, 56,139 total nodes):** `SalesOrder: 31,465`, `Customer: 19,820`, `Company: 1,885`, `Clause: 1,813`, `Document: 603`, `Product: 504`, `SubCategory: 37`, `Department: 8`, `Category: 4` (`:Employee: 0`).
- **Relationships (8 types, 164,141 total edges):** `CONTAINS_PRODUCT: 121,317`, `PLACED_ORDER: 31,465`, `PURCHASED: 4,354`, `BELONGS_TO_DEPT: 2,946`, `PARTY_TO: 2,020`, `CONTAINS_CLAUSE: 1,707`, `BELONGS_TO: 295`, `PART_OF: 37`.
- **Constraints & Indexes (`SHOW CONSTRAINTS` / `SHOW INDEXES`):** **14 uniqueness constraints** (including 4 duplicate camelCase/lowercase pairs) and **16 indexes** (14 RANGE + 2 LOOKUP, **0 FULLTEXT indexes**).

### 2.3. Qdrant (`http://localhost:6333/collections`)
- **`cuad_contracts`:** `58,630` points, `status: green`, `vectors: {size: 384, distance: Cosine}`, `hnsw_config: {m: 16, ef_construct: 100, on_disk: false}`, `quantization_config: null`, **6 payload indexes** (`entity_type, department, document_id, contract_name, doc_id, is_active`).
- **`adventureworks_entities`:** `26,129` points, `status: green`, `vectors: {size: 384, distance: Cosine}`, `hnsw_config: {m: 16, ef_construct: 100, on_disk: false}`, `quantization_config: null`, **0 payload indexes (`{}`)**.

---

## 3. Backend, Frontend & Integration Verification Evidence

- **Backend FastAPI (`127.0.0.1:5000`):** Startup clean (`Application startup complete`), **164 OpenAPI routes**, PR1 Crash Recovery `{'reconciled': 0, 'audit_pending': 0}`.
- **Key Verified End-to-End API & Security Flows:**
  - Unauthenticated calls to `/api/graph/entities`, `/api/signals`, `/api/v1/sync/file-watcher/events`, `/stream` → **`401 Unauthorized`** (verified).
  - Login anti-enumeration (`POST /api/v1/auth/login`) → identical neutral `401` (`IDENTICAL=True`).
  - Single Active Session (`FR59`) → **`401 CONCURRENT_LOGIN_KICKED`** (`36.5 ms`).
  - Read-Only Cypher Guard (`FR61`) → `DETACH DELETE` blocked with **`400`** (`25.3 ms`), read `MATCH` returns **`200`** (`69.4 ms`).
  - Executive KPIs (`GET /api/v1/dashboard/kpis`) → **`200 OK`** (`362.2 ms`, `$123,216,786.12`, `31,465` orders, `603` documents).
  - PB56 Workstations (`GET /api/v1/workstations`) → **`200 OK`** (`38.0 ms`).
  - LLMOps Telemetry (`GET /api/llmops`) → **`200 OK`** (`40.7 ms`, `qwen2.5-7b-graphmind`).
- **Automated Pytest Suite (10 core suites):** **`125 passed, 7 skipped, 0 failed, 0 errors in 2.09s`** (26 `test_*.py` files total in `backend/app/tests/`).
- **Frontend Vite SPA (`http://localhost:5173/` via Chrome DevTools MCP):**
  - Production build (`npm run build`) succeeded in **`3.23 s`** (`46` `.jsx` files).
  - Pre-auth `#login`: **0 unauthenticated data calls**, **0 form a11y errors**.
  - Post-auth across `#home`, `#executive`, `#copilot`, `#knowledge`, `#documents`, `#reports`, `#sop`, `#risk`, `#admin` (including 6th tab `LLMOps & Hiệu năng AI`): **0 console errors**, **0 failed network requests (4xx/5xx)** across 133 requests.

---

## 4. Visual Diagram Inspection Evidence

All embedded diagram images were extracted and inspected visually:
- **Database Design (`db_imgs/`):** `image4.png` (Figure 6.1 ERD), `image3.png` (Figure 6.2 Ontology), `image2.png` (Figure 6.3 Lineage) — high resolution, but confirmed visual defects (`5 codes`, `no FK`, `NEEDS CONFIRMATION`, label overlap).
- **SAD (`sad_imgs/`):** `image2.png`–`image7.png` (Figures 1–6: Context, C&C, Module, Deployment, Data Flow, Security) — high resolution and legible; confirmed minor version/config mismatches (`Ver 1.1` labels, `${DATA_DIR}`, `16–24 GB VRAM`, `graph_mind`).
