# TECHNICAL REQUIREMENTS EXECUTION EVIDENCE — GRAPHMIND (C1SE18)

**Execution Date:** 28/11/2026  
**Workspace:** `d:\CAPSTONE1\graph-mind`  
**Security Note:** Không có mật khẩu, API key hay biến `.env` nhạy cảm nào được ghi trong báo cáo này.

---

## 1. Test Environment & Infrastructure Startup

- **OS:** Windows (PowerShell 5.1)
- **Docker Containers (UP & Healthy):**
  - `neo4j_db` (Neo4j Community, Bolt `localhost:7687`) — **56,139 nodes, 164,141 relationships**
  - `qdrant_db` (Qdrant Vector DB, `localhost:6333`) — **2 collections (`adventureworks_entities`, `cuad_contracts`), 58,630 active points**
  - `aegis_file_watcher` (Local File Watcher agent)
- **Relational DB:** PostgreSQL (`graph_mind`) — **13 MVP tables verified** + `departments` table active (`SELECT name FROM departments` confirmed in SQLAlchemy logs).
- **Local LLM Engine:** Ollama (`http://localhost:11434`) — connected to model **`qwen2.5-7b-graphmind`**.
- **PR1 Crash Recovery:** `{'reconciled': 0, 'audit_pending': 0}` (0 duplicate Document IDs).

### Commands Executed to Start Services
```powershell
# Backend FastAPI (Port 5000)
cd d:\CAPSTONE1\graph-mind\backend; python -m uvicorn app.main:app --host 127.0.0.1 --port 5000
# Result: Application startup complete. Uvicorn running on http://127.0.0.1:5000

# Frontend Vite SPA (Port 5173)
cd d:\CAPSTONE1\graph-mind\frontend; npm run dev
# Result: VITE v5.4.21 ready in 437 ms (http://localhost:5173/)
```
*(Cả hai daemon test đã được dừng sạch sau khi kết thúc kiểm chứng.)*

---

## 2. OpenAPI Route Audit (`GET /openapi.json`)

- **Total Live FastAPI Routes:** **164 routes** (`HTTP 200 OK`).
- **SRS Claimed URIs Missing from OpenAPI (`404 Not Found`):**
  - SRS §3.2 (`FR54, FR55, FR56, FR58`): `/api/v1/documents/pending-approvals`, `/api/v1/documents/{id}/approve`, `/api/v1/shifts/reports`, `/api/v1/shifts/pending-reviews`, `/api/v1/rbac/matrix`
  - SRS §4.5 (Table 164): `/api/v1/dashboard/shift-reports/consolidate`, `/api/v1/linking/customer-contract`, `/api/v1/knowledge/graph/build`, `/api/v1/copilot/chat`, `/api/v1/copilot/query`, `/api/v1/auth/register`, `/api/v1/auth/forgot-password/request-otp`, `/api/v1/sync/webhook`, `/api/v1/sync/events`, `/api/v1/knowledge/entities`, `/api/v1/dashboard/executive`, `/api/v1/dashboard/risks`, `/api/v1/alerts/risk`
- **Request Schema Mismatch:** `POST /api/v1/auth/login` uses `LoginRequest { identifier, password }`, whereas SRS §4.5 R13 states `email/password`.

---

## 3. Live API Functional & Security Verification Results

| Test Case | Endpoint & Method | HTTP Status | Latency (ms) | Verdict & Observed Evidence |
|---|---|---|---|---|
| Auth Login (Session A) | `POST /api/v1/auth/login` | `200` | `294.6` | **PASS** — `role=it_admin`, JWT issued. |
| Auth Login (Session B) | `POST /api/v1/auth/login` | `200` | `259.9` | **PASS** — new `jti` issued. |
| **FR59 Single Active Session** | `GET /api/v1/auth/me` (with Session A token) | `401` | `36.5` | **PASS** — `error_code: "CONCURRENT_LOGIN_KICKED"` (`< 500 ms` NFR-02 target). |
| **FR60 Forgot Password Anti-Enum** | `POST /api/v1/auth/forgot-password` (non-existent email) | `200` | `23.5` | **PASS** — neutral response message returned. |
| Login Enumeration Probe | `POST /api/v1/auth/login` (unknown email vs wrong password) | `401` | `33.5` | **SECURITY FINDING** — distinguishes `"Tài khoản không tồn tại"` vs `"Mật khẩu không chính xác... khóa 5 phút"` (conflicts with SRS `UC.01` 15 min). |
| **Unauthenticated Data Leak** | `GET /api/graph/entities` (NO JWT) | `200` | `35.3` | **CRITICAL FAIL** — returns live Neo4j entity payload without authentication! (Also `/api/signals`, `/api/v1/sync/file-watcher/events`, `/stream` return `200` without JWT). |
| **FR61 Cypher Guard (Mutation)** | `POST /api/neo4j/cypher` (`MATCH (n) DETACH DELETE n`) | `400` | `26.5` | **PASS** — blocked with `"Chỉ cho phép các câu lệnh Cypher chỉ đọc (read-only)."` |
| **FR61 Cypher Guard (Read)** | `POST /api/neo4j/cypher` (`MATCH (n) RETURN labels(n)[0], count(n)...`) | `200` | `69.4` | **PASS** — returned live counts (`SalesOrder: 31,465`, `Customer: 19,820`, `Company: 1,885`, `Clause: 1,813`, `Document: 603`). |
| Neo4j / Qdrant / LLMOps Status | `GET /api/neo4j/status`, `/api/qdrant/status`, `/api/llmops` | `200` | `298.1 / 46.9 / 55.0` | **PASS** — all 3 return live operational telemetry. |
| Admin Users / Audit / RBAC / Approvals | `GET /api/v1/admin/{users,audit-logs,rbac-matrix,upload-approvals}` | `200` | `30.0–45.7` | **PASS** — 4 users, audit items, RBAC policies, approval queue live. |
| **FR55 Shift Reports (List)** | `GET /api/v1/dashboard/shift-reports` vs `/mine` | `405` / `200` | `2.5` / `65.4` | **DOC-API MISMATCH** — `GET /shift-reports` returns `405 Method Not Allowed`; listing requires `/mine` (`200`). |
| **FR41 Executive KPIs** | `GET /api/v1/dashboard/kpis` | `200` | **`1,023.8`** | **PASS (SLA OVERRUN)** — single-user latency exceeds NFR-01 `< 500 ms` read target. |
| **FR42 Risk Alerts** | `GET /api/v1/dashboard/risk-alerts` | `200` | **`1,361.5`** | **PASS (SLA OVERRUN)** — returns live risk alerts, exceeds `< 500 ms` target. |
| **FR45 Multi-facet Search** | `GET /api/search/multifacet?q=Bike` | `200` | **`974.7`** | **PASS (SLA OVERRUN)** — returns scoped results, exceeds `< 500 ms` target. |
| **FR26 SOP & FR39 Copilot Sessions** | `GET /api/v1/sop`, `GET /api/v1/copilot/sessions` | `200` | `80.8 / 41.2` | **PASS**. |
| **FR14 / FR62 Workstations** | `GET /api/v1/workstations/status` vs `GET /api/v1/workstations` | `200` / **`500`** | `27.8` / `40.6` | **CRITICAL FAIL** — `/status` returns `enabled: true`, but `GET /api/v1/workstations` throws **`500 Internal Server Error`** (`asyncpg` multi-command prepared statement error in `ensure_pb56_tables`). |
| **SRS Claimed URIs (6 probes)** | `/documents/pending-approvals`, `/shifts/reports`, `/rbac/matrix`, `/copilot/chat`, `/auth/register`, `/dashboard/risks` | **`404`** (all 6) | `4.4–26.7` | **DOC FAIL** — confirms SRS §3.2 & §4.5 URIs do not exist in Backend. |

---

## 4. Automated Test Execution (`pytest`)

- **Total test files discovered in `backend/app/tests/`:** **26** `test_*.py` files (SRS Appendix B states `"24"`).
- **Command executed (10 core requirement suites):**
```powershell
cd d:\CAPSTONE1\graph-mind\backend
python -m pytest app/tests/unit/test_safety_guard.py app/tests/unit/test_pb56_workstations.py app/tests/unit/test_document_duplicate.py app/tests/unit/test_pr1_doc_identity.py app/tests/test_concurrent_login.py app/tests/test_department_scope.py app/tests/test_sop_api.py app/tests/test_department_report.py app/tests/integration/test_app_factory_smoke.py app/tests/integration/test_m6_auth_rbac.py -q --tb=short
```
- **Observed Result:** **`123 passed, 3 failed, 6 errors, 22 warnings in 7.06s`**
  - **PASSING SUITES:** `test_safety_guard.py`, `test_pr1_doc_identity.py`, `test_department_scope.py`, `test_sop_api.py`, `test_department_report.py`, `test_app_factory_smoke.py`, `test_m6_auth_rbac.py`.
  - **FAILED (3):**
    1. `app/tests/unit/test_pb56_workstations.py::test_feature_flag_off_returns_404` (feature flag is now `True` by default)
    2. `app/tests/unit/test_document_duplicate.py::test_duplicate_check_existing_name`
    3. `app/tests/test_concurrent_login.py::test_single_active_session_kick` (`sqlalchemy.ext.asyncio.exc.AsyncMethodRequired` in test fixture)
  - **ERRORS (6):** 6 tests in `app/tests/unit/test_pb56_workstations.py` failed at fixture setup with `asyncpg.exceptions.InvalidPasswordError` (hardcoded test DB credentials mismatch).

---

## 5. Live Frontend UI Verification (Chrome DevTools MCP)

- **URL:** `http://localhost:5173/`
- **Pre-Auth (`#login`):** Clean login gate (no SOC2/SAML text), working 3-step Forgot Password wizard (`Quên mật khẩu?`); Chrome DevTools reported `cdn.tailwindcss.com` production warning, 2 accessibility issues (`No label associated with a form field`, missing `id`/`name`), and unauthenticated polling of `/api/v1/sync/file-watcher/events`, `/stream`, `/api/signals`, `/api/graph/entities` (all `200 OK`).
- **Post-Auth (Logged in as `it_admin`):**
  - **Console errors post-login:** **0**
  - **Failed network requests (4xx/5xx) post-login:** **0**
  - **`#home`:** PASS (`$123.22M USD`, `31,465` ERP tx, `519` contracts, `22` risk alerts, Executive Briefing button, inline Copilot).
  - **`#executive`:** **UI BUG** — top 2 KPI cards render `$0 (0 đơn hàng)` and `0 hợp đồng (0 điều khoản vector hóa)` despite `GET /api/dashboard/kpis` returning `200`, while charts below (`2011–2014` Revenue, Top 5 Customers, `603` docs) render normally.
  - **`#copilot`:** PASS (`Hybrid GraphRAG Verified`, `90%` confidence, `3 Trích dẫn nguồn`, session pinning, feedback, `0.05s` badge).
  - **`#knowledge`:** PASS (`55,342` nodes live, RBAC badge, Graph Editor controls, Cypher Console).
  - **`#documents`:** PASS (`604` docs, `9,322` chunks, `Tài liệu gửi duyệt của tôi`, Qdrant/Neo4j badges).
  - **`#reports`:** **SCOPE/CONTENT DEFECT** — contains `Xuất Word` & `Xuất PDF` buttons (declared Out of Scope in Proposal/SRS/US/PB) and static text `"2FA Active · Mã hóa SHA256"` / `"52.283 Nodes"`.
  - **`#sop`:** PASS (4 SOPs live, Draft/Published workflow).
  - **`#risk`:** PASS (`22` live risk alerts from `/api/dashboard/risk-alerts`).
  - **`#admin`:** **MISSING FEATURE CONFIRMED** — exactly 5 tabs exist (`Ma trận Phân quyền Tri thức`, `Phê duyệt Tài liệu`, `Quản lý Máy trạm & Agent`, `Người dùng & Vai trò`, `Nhật ký Kiểm toán`); **NO LLMOps & Cost Dashboard UI tab** exists anywhere in the app.
