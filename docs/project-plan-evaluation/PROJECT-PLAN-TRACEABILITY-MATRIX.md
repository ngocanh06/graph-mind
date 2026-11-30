# MA TRẬN ĐỐI CHIẾU PROJECT PLAN ↔ PROPOSAL ↔ SOURCE CODE

**Quy ước trạng thái:** `MATCH` · `PARTIALLY MATCH` · `MISMATCH` · `MISSING` · `NOT APPLICABLE`.

## 1. Đối Chiếu Cấp Tổng Thể (Proposal ↔ Project Plan)

| STT | Proposal Ver1.2 | Project Plan Ver1.2 | Assessment | Ghi chú & Bằng chứng |
|---|---|---|---|---|
| 1 | Project Objectives (Mục 4: Research Track + System Track + Target KPIs) | Mục 3.1 (15 mục tiêu) & Mục 3.2 (43 Deliverables) | **MATCH** | Bao phủ đủ cả 6 module MVP và nhánh Research (509 Q&A, 100 benchmark, 3 baselines, 5 chỉ số). |
| 2 | Project Scope (Mục 7: In-Scope, Out-of-Scope, Assumptions & Constraints) | Mục 1.2 & Mục 3.1 (chỉ nêu In-Scope 6 module + Research) | **PARTIALLY MATCH** | Thiếu bảng Out-of-Scope, Constraints & Assumptions ngay trong Project Plan. |
| 3 | Functional Requirements (Mục 6.1 & 6.1a: 6 modules, 4 canonical roles) | Mục 2.3 (4 system roles) & Mục 3.3 (WBS 1–27) | **PARTIALLY MATCH** | Khớp 6 module & 4 vai trò; lệch nhẹ ở LLMOps Dashboard (WBS 21 vẫn cam kết UI Dashboard). |
| 4 | Technical Solution & NFR (Mục 6.5–6.8: SLA `<2000ms` read / `<15s` LLM, PR1 Crash Recovery) | Mục 4 (M3/M4), Mục 5.1, Mục 7.1 (`<500ms` read, `<=3.5s` Ollama) | **MISMATCH** | SLA Locust/Ollama chưa đồng bộ với Proposal Mục 6.8; WBS thiếu gói Docker Deployment & PR1 Crash Recovery. |
| 5 | Team Structure (Mục 12: phân công 5 thành viên) | Mục 2.1 (Bảng 53) & Mục 2.1.1 (RACI) | **MISMATCH** | Phân công vai trò của **4/5 thành viên** chéo ngược nhau giữa Proposal và Project Plan. |
| 6 | Expected Outcomes (Mục 13: Empirical Benchmark + MVP + Docs) | Mục 3.2 (Deliverables #36–43) & Mục 9 (Conclusion) | **MATCH** | Khớp đầy đủ Technical Report, AI Disclosure, 360° Peer Eval, Benchmark và MVP. |
| 7 | Project Duration (`01/09/2026 – 01/12/2026`, 4 Sprints, 13 tuần) | Mục 3.4.5 & Mục 4 (4 Sprints: `01/09–22/09`, `22/09–20/10`, `20/10–10/11`, `10/11–01/12`) | **MATCH** | Khớp chính xác 100% mốc thời gian 4 Sprint. |
| 8 | Project Constraints & Risks (Mục 7 & Mục 14: 11 rủi ro) | Mục 6 (14 rủi ro `R1–R14` có Mitigation, Contingency, Owner) | **MATCH** | Project Plan mở rộng chi tiết hơn Proposal (bổ sung rủi ro Security, Cypher Guard, Ollama timeout, Sprint 4 capacity). |

---

## 2. Ma Trận Truy Vết Chi Tiết (Proposal → WBS → Schedule → Owner → Deliverables → Source Code)

| Proposal Objective / Module | WBS | Sprint / Schedule | Owner (Project Plan) | Deliverable chính | Source Code & Live Evidence | Actual Status |
|---|---|---|---|---|---|---|
| **M6: Auth, Single Session, Email OTP** | WBS 2, 11c | Sprint 1–2 (`01/09–20/10`) | Hoang Anh / Anh Vu | Login/JWT, JTI revocation, 3-step OTP | `auth.py`, `session_service.py`, `forgot_password_router.py`. Live test: Login `200`, `401 CONCURRENT_LOGIN_KICKED`, OTP neutral `200`. | **COMPLETED** |
| **M6: Database Architecture (3 DBs)** | WBS 4 | Sprint 1 (`01/09–22/09`) | Ngoc Minh | PostgreSQL 13 tables, Neo4j, Qdrant | `backend/app/db/{postgres,neo4j,qdrant}`. Live: PG 13 bảng OK (28/11); Neo4j 56,139 nodes & Qdrant 58,630 pts OK (27/11). | **COMPLETED** |
| **M1: Data Ingestion, File Watcher, AEGIS & PB56** | WBS 5, 8, 9, 14, 19 | Sprint 1–4 (`01/09–01/12`) | Anh Vu / Anh Bao | SHA-256 guard, Watchdog Agent, PB56 Kill Switch | `aegis-agent/`, `pipeline.py`, `webhook.py`, `pb56_workstations.py`. Live: `workstations/status 200`, `enabled=true` (28/11); Watcher `200 OK` (27/11). | **COMPLETED** |
| **M2: Knowledge Base, Upload Approval, Editor & SOP** | WBS 7, 7b, 15, 15b, 15c | Sprint 2–3 (`22/09–10/11`) | Ngoc Minh / Hoang Anh | Document Explorer, Preview, HITL Editor, SOP, Pending Queue | `DocumentsView.jsx`, `KnowledgeView.jsx`, `SopView.jsx`, `document_approval_router.py`. Live: `sop 200` (4 SOP), `upload-approvals 200` (2 items), `docx-preview` OK. | **COMPLETED** |
| **M3: Hybrid AI Copilot, Cypher Guard, Ollama GGUF** | WBS 11, 13, 13b, 15e, 16 | Sprint 2–3 (`22/09–10/11`) | Ngoc Anh / Ngoc Minh / Anh Vu | Hybrid RRF `k=60`, Cypher Guard, Ollama `qwen2.5-7b-graphmind`, Citation & Graph Viewer | `copilot.py`, `context_fusion.py`, `inference/client.py`, `CopilotView.jsx`, `GraphPanel.jsx`. Live: Cypher `403/400/200`, Copilot + Citation + Graph 0 errors (27/11). | **COMPLETED** |
| **M4: Home, Executive Dashboard, Risk Center, Shift Reports & Briefing** | WBS 3, 15d, 19b, 19c | Sprint 1, 3, 4 | Anh Bao / Hoang Anh / Ngoc Anh | KPIs, 4 Risk Criteria, Shift Reports, Web AI Briefing | `dashboard.py`, `shift_reports.py`, `ExecutiveView/RiskView/ReportsView.jsx`. Live: `risk-alerts 200` (22 alerts), `briefing 200` Ollama, `shift-reports/mine 200`. *(Một số thẻ minh họa tĩnh vẫn còn trên `#home`/`#reports`.)* | **PARTIALLY COMPLETED** |
| **M5: Enterprise Multi-facet Search** | WBS 13 | Sprint 3 (`20/10–10/11`) | Hoang Anh | Unified Search & Multi-facet Filters | `SearchView.jsx`, `GET /api/search`, `/api/search/multifacet`. Live `200 OK` (27/11). | **COMPLETED** |
| **M6: Dynamic 2D RBAC Matrix, Users, Audit & LLMOps** | WBS 10, 20, 21 | Sprint 2 & 4 | Anh Vu | Users Admin, 2D Matrix, Audit Logs, LLMOps Dashboard | `user_admin_api.py`, `rbac_matrix_router.py`, `audit_service.py`, `GET /api/llmops`. Live: Users/Matrix/Audit (70 logs) `200 OK` (28/11). **Thiếu tab LLMOps trên UI `#admin`.** | **PARTIALLY COMPLETED** |
| **Research: 509 Q&A, Synthetic Linking & LoRA Fine-tuning** | WBS 5b, 11b | Sprint 1–2 (`01/09–20/10`) | Ngoc Minh | `train_dataset.json` (509), `05_finetuning_kaggle_unsloth.ipynb`, Ollama model | Đúng 509 mẫu ChatML + model `qwen2.5-7b-graphmind:latest` chạy thật trên Ollama (27/11). | **COMPLETED** |
| **Research: 100-Q Benchmark & 3 Baselines (5 metrics)** | WBS 22, 23 | Sprint 4 (`10/11–01/12`) | Ngoc Minh | `benchmark_100.json`, `run_benchmark.py`, `results_summary.json` | Đã chạy Retrieval Pilot 100 câu + Fine-tuning Pilot 6 câu (`+33.3pp`). Chưa hoàn tất full 100-câu LLM-as-judge & human validation. | **IN PROGRESS** |
| **QA: Locust Load Test (150 VUs) & E2E Tests** | WBS 23b, 27 | Sprint 4 (`10/11–01/12`) | Anh Bao / All team | `perf-tests/locustfile.py`, `pytest`, Robot Framework | Đã có `perf-tests/locustfile.py` (sai path trong Project Plan) và bộ `pytest`/Robot; kết quả chạy tải 150 VUs chính thức chưa ghi nhận (`UNVERIFIED`). | **IN PROGRESS** |
| **Closing: Technical Report, AI Disclosure, 360° Eval** | WBS 24–27 | Sprint 4 (`10/11–01/12`) | Ngoc Anh / Anh Vu / All | Báo cáo kỹ thuật, AI Disclosure, Reflection | Chưa tìm thấy bản final trong `final_document/` (hạn `01/12/2026`). | **IN PROGRESS** |
