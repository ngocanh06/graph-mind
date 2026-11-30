# TECHNICAL REQUIREMENTS TRACEABILITY MATRIX (RTM) — GRAPHMIND (C1SE18)

**Traceability Chain:** `SRS (FR/UC/NFR) → User Stories (US) → Product Backlog (PB DOCX / XLSX) → Frontend (JSX) → Backend (FastAPI) → Database (PG/Neo4j/Qdrant) → Automated Tests & Live Verification`  
**Audit Date:** 28/11/2026  
**Note on Honest Evidence:** Cột **Doc Link** phản ánh liên kết trong tài liệu; cột **Live Status** phản ánh kết quả kiểm chứng thực tế trên hệ thống đang chạy (`127.0.0.1:5000`, `localhost:5173`, Docker Neo4j/Qdrant, PostgreSQL, Ollama, pytest).

---

## 1. End-to-End Traceability Matrix (Grouped by Module & Functional Capability)

| SRS FR / UC | User Story (US) | PB (DOCX / XLSX) | Frontend Component(s) | Backend Endpoint(s) (Actual vs SRS) | Database Store(s) | Test Suite & Live Verification Status |
|---|---|---|---|---|---|---|
| `FR1, FR3` / `UC.01, UC.03` | `US01, US19` | `PB01` (OK / OK) | `LoginPage.jsx`, `App.jsx` | `POST /api/v1/auth/login` (**SRS lệch field `email` vs `identifier`**), `/auth/me` | PG: `users`, `user_active_sessions` | `test_m6_auth_rbac.py` (**PASS**); Live Login `200` (**VERIFIED**, nhưng có lỗi account enumeration & a11y form). |
| `FR2` / `UC.01` | `US31` | `PB43` (OK / OK) | **MISSING** (không có trang public register) | **MISSING** (`POST /api/v1/auth/register` → **`404`**; chỉ Admin tạo qua `/api/v1/admin/users`) | PG: `users` | **NOT IMPLEMENTED** (Doc-Code Gap). |
| `FR5, FR8` / `UC.02` | `US13, US43` | `PB02, PB45` (OK / OK) | `AdminView.jsx` (tab `Người dùng & Vai trò`) | `GET/POST/PUT/DELETE /api/v1/admin/users` (`200 OK`, 4 users live) | PG: `users`, `departments` (**SRS ghi `[PLANNED]` sai**) | `test_user_admin_api.py`; Live UI & API **VERIFIED**. |
| `FR6, FR7` / `UC.04` | `US10, US17` | `PB03, PB04` (OK / OK) | `AdminView.jsx` (tab `Nhật ký Kiểm toán`) | `GET /api/v1/admin/audit-logs` (`200 OK`) | PG: `audit_logs` | Live API `200` (**VERIFIED**); tuy nhiên **4 endpoint khác rò rỉ dữ liệu không cần JWT** (vi phạm `FR7`/`NFR-02`). |
| `FR9` / `UC.05` | `US30` | `PB42` (OK / **US30 lỗi XLSX**) | `AdminView.jsx` | `GET /api/v1/admin/audit-logs`, `/users` | PG: `users`, `audit_logs` | Live API `200` (**PARTIAL** — thiếu bảng thống kê AI usage riêng trong `#admin`). |
| `FR10, FR11` / `UC.13` | `US14, US18` | `PB13, PB14` (OK / OK) | `KnowledgeView.jsx`, `DocumentsView.jsx` | `GET /api/neo4j/status` (`200`), `GET /api/qdrant/status` (`200`) | Neo4j (`56,139` nodes), Qdrant (`58,630` pts) | Live API `200` (**VERIFIED**). |
| `FR12` / `UC.05` | `US44` | `PB66` (OK / **US44 lỗi XLSX**) | **MISSING** (không có tab LLMOps trong `#admin`) | `GET /api/llmops` (`200 OK`), `/api/metrics` | Runtime telemetry | **PARTIAL (NO UI)** — API hoạt động, thiếu hoàn toàn UI theo `US44`/`PB66`. |
| `FR13, FR15, FR16` / `UC.08, UC.10` | `US08, US48, US49` | `PB05, PB48, PB49` (OK / OK) | `ConnectorsView.jsx`, `WatcherToast.jsx` | `POST /api/v1/sync/file-watcher`, `/stream`, `/upload` (**SRS §4.5 ghi sai `/webhook`, `/events`**) | Docker `aegis_file_watcher`, Neo4j, Qdrant | Docker container UP (**PARTIAL** — `/events` & `/stream` không khóa JWT!). |
| `FR14, FR62` / `UC.07, UC.27` | `US41, US69` | `PB56, PB76` (OK / **US41 lỗi XLSX**) | `WorkstationsPanel.jsx` (tab `Quản lý Máy trạm & Agent`) | `GET /api/v1/workstations/status` (`200`), `GET /api/v1/workstations` (**`500 Internal Server Error`**!), `/sync-mode`, `/heartbeat` | PG: `pb56_workstations`, `pb56_workstation_sync_logs`, `pb56_sync_mode_audit_logs` | `test_pb56_workstations.py` (**1 FAILED, 6 ERRORS**); Live `/workstations` **`500`** (**FAIL — RUNTIME BUG**). |
| `FR19, FR4` / `UC.06` | `US09` | `PB06` (Stretch) | `ConnectorsView.jsx` | `GET /api/v1/connectors/google/auth-url`, `/sync` | OAuth2 config | **UNVERIFIED** (Stretch Goal; route tồn tại nhưng không có Google OAuth credentials để chạy E2E). |
| `FR17, FR18, FR20–22` / `UC.10–11` | `US24–27, US45` | `PB07–12, PB19, PB46–47` | Offline ETL + `DocumentsView.jsx` | **SRS §4.5 ghi sai `/api/v1/linking/customer-contract` & `/knowledge/graph/build` (`404`)** — thực tế là offline scripts | Neo4j (`56,139` nodes, 10 labels), Qdrant (`58,630` pts) | `test_pr1_doc_identity.py` (**PASS**); DB data live **VERIFIED** (nhưng URI SRS sai). |
| `FR23` / `UC.12` | `US40` | `PB50` (OK / OK) | `DocumentsView.jsx` (`604` docs, preview) | `GET /api/documents`, `/api/admin/upload-approvals/{id}/preview` | Neo4j, Qdrant, Local `/data` | `test_document_visual_preview.py`; Live UI `#documents` **VERIFIED**. |
| `FR24, FR25` / `UC.13` | `US29, US42` | `PB41, PB54` (OK / **US42 lỗi XLSX**) | `KnowledgeView.jsx` (`Thực thể mới`, `Thêm quan hệ`, `Lưu thay đổi`) | `GET/POST /api/graph/entities` (**SRS ghi sai `/api/v1/knowledge/entities` `404`**; **không khóa JWT!**) | Neo4j, Qdrant | `test_m2_graph_editor.py`; Live UI **VERIFIED**, nhưng `/api/graph/entities` rò rỉ không cần JWT. |
| `FR26` / `UC.14` | `US38` | `PB53` (OK / OK) | `SopView.jsx` (4 SOPs live, Draft/Published) | `GET/POST/PUT/DELETE /api/v1/sop` (`200 OK`) | PG: `sop_documents` | `test_sop_api.py` (**PASS**); Live API & UI `#sop` **VERIFIED**. |
| `FR27–31, FR34–35` / `UC.15` | `US02–05, US11–12, US28, US50` | `PB20–28, PB30–31, PB37, PB51, PB55` | `CopilotView.jsx` (`Hybrid GraphRAG Verified`, `90%`) | `POST /api/v1/copilot/ask` (**SRS §4.5 ghi sai `/copilot/chat` & `/copilot/query` `404`**) | Neo4j, Qdrant, Ollama `qwen2.5-7b-graphmind` | `test_nl2cypher_golden_suite.py`; Live UI & Ollama connected (**VERIFIED**, nhưng latency local > SLA 3.5s). |
| `FR32, FR33, FR39` / `UC.16–18` | `US06–07, US21–22, US37` | `PB15, PB29, PB59` | `CopilotView.jsx`, `GraphPanel.jsx`, `KnowledgeView.jsx` | `GET /api/v1/copilot/sessions` (`200`), `/pin`, `/api/neo4j/graph` | PG: `copilot_sessions`, Neo4j | `test_copilot_pin_session.py`, `test_copilot_postgres.py`; Live UI & API **VERIFIED**. |
| `FR36–38, FR47–52` (Research Track) | `US15–16, US46–47, US51–55` | `PB16–18, PB32–36, PB60` | Research artifacts / Notebooks | Offline fine-tuning & benchmark scripts | Kaggle T4 / GGUF Q4_K_M / Ollama | Ollama serving model `qwen2.5-7b-graphmind` **VERIFIED**; 100-Q benchmark pilot có báo cáo nhưng chưa chạy lại full trong phiên này (**PARTIAL**). |
| `FR40, FR41` / `UC.19` | `US32, US33, US39` | `PB44, PB57` (OK / **US33 lỗi XLSX**) | `HomeView.jsx` (`$123.22M`), `ExecutiveView.jsx` (**lỗi `$0 / 0`**) | `GET /api/v1/dashboard/kpis` (`200`, `1,023.8 ms`), `/revenue-trend`, `/top-customers` (**SRS ghi sai `/dashboard/executive` `404`**) | Neo4j, PostgreSQL | Live `#home` **VERIFIED**; `#executive` **BUG (hiển thị `$0 / 0`)**; latency > 500ms. |
| `FR42, FR43` / `UC.20` | `US23, US34` | `PB40, PB58` (OK / **US34 lỗi XLSX**) | `RiskView.jsx` (22 cảnh báo live) | `GET /api/v1/dashboard/risk-alerts` (`200`, `1,361.5 ms`), `/api/risk/alerts` (**SRS ghi sai `/dashboard/risks` `404`**) | Neo4j, PostgreSQL | `test_department_scope.py` (**PASS**); Live `#risk` **VERIFIED**, latency > 500ms. |
| `FR44` / `UC.21` | `US35` | `PB65` (OK / **US35 lỗi XLSX**) | `HomeView.jsx`, `ReportsView.jsx` (**còn nút Xuất Word/PDF**) | `POST /api/v1/dashboard/briefing` (`200`, `23.025 s` live Ollama) | Neo4j, Ollama | Live API **VERIFIED** nhưng vi phạm SLA `≤ 5.0 s` (`23.025 s`) & UI còn nút Word/PDF trái scope. |
| `FR45, FR46` / `UC.22` | `US20, US36` | `PB52` (OK / OK) | `SearchView.jsx`, `KnowledgeExplorerView.jsx` | `GET /api/search/multifacet?q=Bike` (`200`, `974.7 ms`) | Neo4j, Qdrant | `test_department_scope.py` (**PASS**); Live API **VERIFIED**, latency > 500ms. |
| `FR53, FR54` / `UC.23` | `US60, US61` | `PB67, PB68` (OK / OK) | `DocumentsView.jsx`, `PendingApprovalsPanel.jsx` | `POST /api/v1/documents/submit-upload`, `GET /api/v1/admin/upload-approvals` (`200`) (**SRS §3.2 ghi sai `/documents/pending-approvals` `404`**) | PG: `knowledge_upload_approvals`, Neo4j, Qdrant | `test_document_duplicate.py` (**1 FAILED**); Live API & UI **VERIFIED**. |
| `FR55, FR56` / `UC.24` | `US62, US63` | `PB69, PB70` (OK / OK) | `ShiftReportEditor.jsx`, `DepartmentReportView.jsx` | `POST /api/v1/dashboard/shift-reports`, `GET .../mine` (`200`), `POST .../{id}/review` (**SRS §3.2 ghi sai `/shifts/reports` `404`; §4.5 `GET /shift-reports` trả `405`**) | PG: `shift_reports` | Live `/mine` `200` (**VERIFIED**, sai URI/method trong SRS). |
| `FR57` / `UC.25` | `US64` | `PB71` (OK / **US64 lỗi XLSX**) | `DepartmentReportView.jsx` | `POST /api/v1/dashboard/department-report/synthesize` (**SRS §4.5 ghi sai `/shift-reports/consolidate` `404`**) | PG: `shift_reports` (**`shift_daily_summaries` trong UC.25 KHÔNG TỒN TẠI**), Ollama | `test_department_report.py` (**PASS**); Doc-DB mismatch. |
| `FR58` / `UC.26` | `US65` | `PB72` (OK / OK) | `GranularRbacMatrix.jsx` | `GET/PUT /api/v1/admin/rbac-matrix` (`200`) (**SRS §3.2 & §4.5 ghi sai `/api/v1/rbac/matrix` `404`**) | PG: `knowledge_access_policies` | `test_department_scope.py` (**PASS**); Live API `200` (**VERIFIED**, sai URI trong SRS). |
| `FR59` / `UC.26` | `US66` | `PB73` (OK / **US66 lỗi XLSX**) | `LoginPage.jsx` (`kickedNotice`), `App.jsx` | `POST /api/v1/auth/login` + `GET /api/v1/auth/me` → `401 CONCURRENT_LOGIN_KICKED` (`36.5 ms`) | PG: `user_active_sessions` | `test_concurrent_login.py` (**1 FAILED** do fixture SQLAlchemy); **Live API VERIFIED PASS** (`36.5 ms`). |
| `FR60` / `UC.26` | `US67` | `PB74` (OK / OK) | `ForgotPasswordPage.jsx` (3-step wizard) | `POST /api/v1/auth/forgot-password` (`200`, `23.5 ms`), `/verify-otp`, `/reset-password` (**SRS §4.5 ghi sai đường dẫn lồng `{request-otp,...}`**) | PG: `password_reset_otps` | Live API anti-enum `200` & UI 3-step **VERIFIED**. |
| `FR61` / `UC.27` | `US68` | `PB75` (**Hỏng 3 cột**) | `KnowledgeView.jsx` (Cypher Console), `CopilotView.jsx` | `POST /api/neo4j/cypher` (`400` trên `DETACH DELETE` `26.5 ms`; `200` trên `MATCH` `69.4 ms`) | Neo4j | `test_safety_guard.py` (**PASS**); Live API **VERIFIED**. |
| Governance / QA (`NFR-01..08`) | `US56–59` | `PB38–39, PB61–64, PB77–79` | N/A | `perf-tests/locustfile.py` (**PB §2.1 ghi sai path**) | All stores | 26 pytest files (10 core suites run: **123 passed, 3 failed, 6 errors**). |

---

## 2. Orphan & Broken-Link Summary

1. **Backward Traceability Gaps (Doc-to-Doc):**
   - **62 / 62 FRs (`FR1–FR62`)** không được tham chiếu ngược trong `C1SE18_UserStory_GraphMind_Ver1.2.docx`.
   - **62 / 62 FRs (`FR1–FR62`)** không được tham chiếu ngược trong `C1SE18_ProductBacklog_GraphMind_Ver1.2.docx` và `.xlsx`.
2. **DOCX-to-XLSX Desync (9 Missing/Corrupted US IDs in XLSX):**
   - `US30`, `US33`, `US34`, `US35`, `US41`, `US42`, `US44`, `US64`, `US66`.
3. **SRS-to-Backend Broken API Links (20+ `404` / `405`):**
   - 15+ URIs trong SRS §4.5 Table 164 + 5 URIs trong SRS §3.2 `FR54–FR58` không khớp với 164 routes thực tế của FastAPI.
4. **Orphan Code / Unspecified Behavior:**
   - 4 endpoint mở công khai không cần JWT (`/api/graph/entities`, `/api/signals`, `/api/v1/sync/file-watcher/events`, `/stream`).
   - Nút `Xuất Word` / `Xuất PDF` trên `#reports` dù cả 3 tài liệu đã loại khỏi scope.
