# DATABASE–ARCHITECTURE TRACEABILITY MATRIX — GRAPHMIND (C1SE18)

**Audit Date:** 28/11/2026  
**Legend:** `MATCH` | `PARTIALLY MATCH` | `MISMATCH` | `MISSING` | `UNVERIFIED` | `NOT APPLICABLE`

---

## 1. Database Traceability Matrix (Requirements → Business Rules → Entity → Table → ORM Model → Evidence)

| Requirement ID | Business Rule | Entity (DBD) | Actual DB Table / Store | Source Code Model / Client | Live Test Evidence | Result |
|---|---|---|---|---|---|---|
| `FR1, FR2, FR5` | `BR-04` | `users`, `departments` | PG: `users` (4 rows), `departments` (8 rows) | `models/user.py` (no ORM model for `departments`!) | Live SQL `users.department_id → departments` FK verified | **PARTIALLY MATCH** (DBD marks `departments` `[PLANNED]`) |
| `FR59` | `BR-03, BR-04` | `user_active_sessions` | PG: `user_active_sessions` (4 rows) + legacy `auth_sessions` (0 rows) | `models/user_active_session.py`, `session_service.py` | Live `401 CONCURRENT_LOGIN_KICKED` (`36.5 ms`) | **PARTIALLY MATCH** (missing physical FK `user_id`) |
| `FR60` | `BR-04` | `password_reset_otps` | PG: `password_reset_otps` (0 rows) + legacy `otp_codes` (0 rows) | `models/otp.py`, `otp_service.py` | Live `200` anti-enum (`23.5 ms`) | **MATCH** (legacy `otp_codes` uncleaned) |
| `FR3, FR58` | `BR-02, BR-04, BR-05` | `knowledge_access_policies` | PG: `knowledge_access_policies` (20 rows) + legacy `knowledge_permissions` (0) & `rbac_permissions` (10) | `m6/rbac_matrix_model.py`, `models/knowledge_permission.py` | Live `EXPLAIN Index Scan ix_kap_role_dept`; API `200` | **PARTIALLY MATCH** (3 permission tables in PG; missing FK `updated_by`) |
| `FR6, FR7` | `BR-03` | `audit_logs` | PG: `audit_logs` (82 rows, **14 cols** vs 8 documented) | `models/audit_log.py`, `audit_service.py` | Live API `200`; no DB immutability trigger | **PARTIALLY MATCH** (6 legacy cols + FK on `user_id` not `actor_id`) |
| `FR53, FR54` | `BR-06` | `knowledge_upload_approvals` | PG: `knowledge_upload_approvals` (2 rows) | `m6/document_approval_model.py` | Live API `200`; `sha256_hash` exists live | **PARTIALLY MATCH** (ERD still marks `sha256_hash [P]`; missing FK `uploaded_by_id`) |
| `FR14, FR62` | `BR-04` | `pb56_workstations`, `*_sync_logs`, `*_audit_logs` | PG: 3 `pb56_*` tables (0 rows) + legacy `aegis_agents`, `sync_logs` | `m1/pb56_workstation_model.py` | Live `GET /api/v1/workstations` `200` (`38.0 ms`); FKs `CASCADE` verified | **MATCH** (legacy `aegis_agents` uncleaned) |
| `FR26` | `BR-04` | `sop_documents` | PG: `sop_documents` (4 rows) | `models/sop_document.py` | Live API `200`, UI `#sop`, FK `author_id SET NULL` | **MATCH** (JSON instead of JSONB; redundant `ix_sop_documents_id`) |
| `FR27, FR32, FR39` | `BR-02` | `copilot_sessions` | PG: `copilot_sessions` (33 rows) + legacy `chat_sessions`, `chat_messages` | `models/copilot_session.py` | Live API `200`, UI `#copilot` | **PARTIALLY MATCH** (JSON vs JSONB; legacy tables uncleaned) |
| `FR55, FR56, FR57` | `BR-02` | `shift_reports`, `shift_daily_summaries [PLANNED]` | PG: `shift_reports` (0 rows) | `models/shift_report.py` | Live `EXPLAIN Index Scan`; FK `author_id SET NULL` | **MATCH** (redundant `ix_shift_reports_id`) |
| `FR17–25, FR28–33, FR41–46` | `BR-01, BR-02, BR-05` | 10 Neo4j Labels & 8 Rels | Neo4j: 9 populated labels (`56,139` nodes, `164,141` rels; `:Employee` 0 nodes; `:Department` 8 nodes) | `db/neo4j/client.py`, `semantic_layer.py` | Live Cypher `200`; **0 full-text indexes** | **PARTIALLY MATCH** (missing full-text indexes & duplicate constraints) |
| `FR22, FR31, FR45` | `BR-02` | `cuad_contracts`, `adventureworks_entities` | Qdrant: `cuad_contracts` (`58,630` pts), `adventureworks_entities` (`26,129` pts) | `db/qdrant/client.py` | Live REST verified; `adventureworks_entities` **0 payload indexes** | **MISMATCH** (Table 64 `on_disk=true`/`int8` vs live `false`/`null`) |
| `FR12` | `BR-04` | `llm_cost_usage_logs [PLANNED]` | Runtime in-memory telemetry (no PG table) | `GET /api/llmops`, `AdminView.jsx` | Live API `200` + UI tab `#admin` verified | **MATCH** (properly marked `[PLANNED]` in DBD) |

---

## 2. Architecture Traceability Matrix (SRS → US → PBI → SAD Component → API → Service → Evidence)

| SRS ID | US ID | PBI ID | SAD Component / Module | API Route (Live Verified) | Service / Implementation | Evidence | Result |
|---|---|---|---|---|---|---|---|
| `FR1, FR59, FR60` | `US01, US66, US67` | `PB01, PB73, PB74` | `m6_admin_security` + `api/v1/auth.py` | `POST /api/v1/auth/login`, `/forgot-password`, `/verify-otp`, `/reset-password` | `session_service.py`, `otp_service.py`, `core/security.py` | Live `401 CONCURRENT_LOGIN_KICKED`, `200` anti-enum | **MATCH** |
| `FR3, FR5, FR6, FR58` | `US13, US17, US65` | `PB02, PB03, PB72` | `m6_admin_security` | `/api/v1/admin/users`, `/audit-logs`, `/rbac-matrix` | `user_admin_api.py`, `rbac_matrix_service.py`, `audit_service.py` | Live API `200`, `test_m6_auth_rbac.py` PASS | **MATCH** |
| `FR13–16, FR62` | `US08, US41, US48–49, US69` | `PB05, PB48–49, PB56, PB76` | `m1_data_sync` + `AEGIS File Watcher` | `/api/v1/sync/file-watcher*`, `/api/v1/workstations*` | `pipeline.py` (2,118L), `webhook.py` (846L), `pb56_workstation_service.py` | Live `200` (`/workstations`), JWT-locked `/events` & `/stream` | **MATCH** |
| `FR23–26, FR53–54` | `US29, US38, US40, US42, US60–61` | `PB41, PB50, PB53–54, PB67–68` | `m2_knowledge_editor` (**STUB**) → `main.py` & `api/v1/sop.py` & `m6` | `/api/graph/entities`, `/api/v1/sop`, `/api/v1/admin/upload-approvals` | `main.py` (3,332L), `sop.py` (733L), `document_approval_router.py` | Live UI `#documents`, `#knowledge`, `#sop`; `test_sop_api.py` PASS | **PARTIALLY MATCH** (m2 is empty stub — acknowledged in SAD) |
| `FR27–35, FR39, FR61` | `US02–07, US21–22, US28, US37, US50, US68` | `PB15, PB20–31, PB51, PB55, PB59, PB75` | `m3_hybrid_copilot` + `api/v1/copilot.py` | `POST /api/v1/copilot/ask`, `/sessions`, `POST /api/neo4j/cypher` | `nl2cypher_engine.py` (4,236L), `text_to_cypher.py`, `context_fusion.py`, `inference/client.py` | Live Cypher Guard `400`/`200`, Ollama `qwen2.5-7b-graphmind`, `test_safety_guard.py` PASS | **MATCH** (God-module debt in `nl2cypher_engine.py`) |
| `FR40–44, FR55–57` | `US23, US32–35, US39, US62–64` | `PB40, PB44, PB57–58, PB65, PB69–71` | `m4_decision_support` (**STUB**) → `api/v1/dashboard.py` & `shift_reports.py` | `/api/v1/dashboard/kpis`, `/risk-alerts`, `/briefing`, `/shift-reports/*`, `/department-report/synthesize` | `dashboard.py` (1,318L), `shift_reports.py` (152L) | Live `#home`, `#executive` (`$123.22M`, `521` contracts), `#risk`, `#reports`, `test_department_report.py` PASS | **PARTIALLY MATCH** (m4 is empty stub — acknowledged in SAD) |
| `FR45–46` | `US20, US36` | `PB52` | `m5_multifacet_search` (**STUB**) → `main.py` | `GET /api/search/multifacet` | Inline routes in `main.py` (3,332L) | Live API `200`, `test_department_scope.py` PASS | **PARTIALLY MATCH** (m5 is empty stub — acknowledged in SAD) |
| `FR12` | `US44` | `PB66` | `main.py` + `AdminView.jsx` | `GET /api/llmops` | Inline telemetry handler in `main.py` | Live API `200` + `#admin` LLMOps tab verified | **PARTIALLY MATCH** (not listed in SAD Table 6.4) |

---

## 3. Database–Architecture Integration Matrix

| Architecture Component | Service / Router | Entity | Database Table / Store | Relationship / Key | Data Operation | Result |
|---|---|---|---|---|---|---|
| Auth & Session Gateway (`m6`) | `auth.py`, `session_service.py`, `otp_service.py` | User, Session, OTP | PG: `users`, `departments`, `user_active_sessions`, `password_reset_otps`, `audit_logs` | `users.department_id → departments`; `jti` on `user_id` | Read/Write/Upsert | **PARTIALLY MATCH** (DBD omits live `departments` FK) |
| Granular RBAC Engine (`m6`) | `rbac_matrix_service.py`, `core/rbac.py` | Policy Matrix | PG: `knowledge_access_policies` | `UNIQUE(role_code, dept, resource)` | Read/Bulk-Update/Cache | **MATCH** |
| Document Approval & Ingestion (`m6` + `m1`) | `document_approval_router.py`, `pipeline.py` | Approval, Document, Clause, Chunk | PG `knowledge_upload_approvals` → Neo4j `:Document/:Clause` → Qdrant `cuad_contracts` | `sha256_hash`, UUIDv5 `doc_id` / `logical_chunk_id` | Multi-store staged commit + PR1 recovery | **MATCH** |
| AEGIS Fleet Control (`m1`) | `pb56_workstations.py`, `pb56_workstation_service.py` | Workstation, SyncLog, AuditLog | PG: `pb56_workstations`, `pb56_workstation_sync_logs`, `pb56_sync_mode_audit_logs` | `workstation_id` (`CASCADE`), `UNIQUE(ws, report_id)` | Read/Write/Idempotent Upsert | **MATCH** |
| Hybrid GraphRAG Copilot (`m3`) | `copilot.py`, `nl2cypher_engine.py`, `context_fusion.py` | Graph Entities + Vector Chunks + Sessions | Neo4j (`56,139` nodes) + Qdrant (`84,759` pts) + PG `copilot_sessions` | `doc_id`, `department`, `is_active` | Parallel Read + RRF Fusion + JSON session append | **PARTIALLY MATCH** (Qdrant `adventureworks_entities` 0 payload indexes; Neo4j 0 full-text indexes) |
| Executive & Shift Analytics (`m4` stub → `api/v1`) | `dashboard.py`, `shift_reports.py` | SalesOrder, Document, Clause, ShiftReport | Neo4j aggregates + PG `shift_reports` | `author_id → users (SET NULL)` | Read Aggregation + CRUD + Ollama Synthesize | **MATCH** |
