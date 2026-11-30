# SPRINT BACKLOG IMPLEMENTATION STATUS (PLANNED vs ACTUAL) — GRAPHMIND (C1SE18)

**Ngày kiểm chứng thực tế:** 28/11/2026  
**Nguyên tắc phân loại:** Không dựa vào ô `0h` trong Excel; mọi trạng thái dưới đây được xác minh trực tiếp qua Source Code, Database live, Runtime API/UI và kho tài liệu thực tế.

## 1. Tổng hợp Trạng thái 125 Tasks trên 4 Sprint

| Phân loại Thực tế | Số nhóm/Task đại diện | Tỷ lệ ước tính | Ghi chú |
|---|---:|---:|---|
| **VERIFIED COMPLETED** | 116 / 125 tasks | 92.8% | Đã xác minh trực tiếp qua Code + Live API/UI + DB + Test Reports |
| **PARTIALLY COMPLETED** | 4 / 125 tasks | 3.2% | Có Test Case Excel & HTML reports, nhưng thiếu file tài liệu chuẩn (`Test Plan`, `Test Summary / Bug Report`) trong `final_document/` |
| **NOT IMPLEMENTED (Missing Deliverable)** | 3 / 125 tasks | 2.4% | 3 tài liệu đóng dự án Sprint 4 chưa tồn tại (`Technical Report`, `AI Usage Disclosure Statement`, `Team Reflection & 360 Peer Evaluation`) |
| **UNVERIFIED (Ceremonies / Process)** | 2 nhóm xuyên suốt | 1.6% | Daily Scrum, PR Cross-Review, Sprint Review/Retrospective (không có biên bản họp trong repo để xác minh giờ thực tế) |
| **BLOCKED / FAILED** | 0 | 0.0% | Không có lỗi chặn kỹ thuật trên hệ thống live |

---

## 2. Bảng Đối chiếu Planned vs Actual theo từng Nhóm Chức năng (Sprint 1–4)

| Sprint / Nhóm Task | Planned Status (Excel) | Actual Status (Verified) | Evidence (Bằng chứng thực tế) | Gap / Sai lệch |
|---|---|---|---|---|
| **S1: Proposal & Project Plan Alignment** | Done (`0h`) | **VERIFIED COMPLETED** | `final_document/C1SE18_Proposal_GraphMind_Ver1.2.docx` & `C1SE18_ProjectPlan_GraphMind_Ver1.2.docx` | Không có |
| **S1: Sprint 1 Test Plan Document (`R19`)** | Done (`0h`) | **PARTIALLY COMPLETED** | Có `9. TEST CASE/C1SE18_TestCase_Sprint1_ver1.0.xlsx` nhưng không có file `C1SE18_TestPlan_*.docx` trong `final_document/` (chỉ có file mẫu `C2SE.27_TEST PLAN_SmartMealVN`). | Thiếu file Test Plan chính thức của C1SE18 |
| **S1: Database Architecture (PG, Neo4j, Qdrant)** | Done (`0h`) | **VERIFIED COMPLETED** | PG `18.4` (`graph-mind`, 14 bảng MVP, Alembic head `a93ce8369026`), Neo4j `5.18.0` (`56,139` nodes, 2 FT indexes `ONLINE`), Qdrant `v1.8.2` (`84,759` pts, payload indexes đầy đủ). | Không có |
| **S1: Auth UI & JWT/RBAC/Single Session JTI** | Done (`0h`) | **VERIFIED COMPLETED** | `backend/app/api/v1/auth.py`, `core/security.py`, `m6_admin_security/session_service.py`, `frontend/src/components/LoginPage.jsx`; đăng nhập live PASS. | Không có |
| **S1: AdventureWorks ETL, CUAD PDF & 509 ChatML Dataset** | Done (`0h`) | **VERIFIED COMPLETED** | `m1_data_sync/`, `research/data/qa_pairs/train_dataset.json`, `research/src/ner_re/extract_cuad_kg.py`; dữ liệu live đã nạp đầy đủ vào Neo4j & Qdrant. | Không có |
| **S2: SRS, User Stories, Product Backlog & SAD Docs** | Done (`0h`) | **VERIFIED COMPLETED** | Đủ bộ `Ver1.2.docx` + `PRODUCT BACKLOG_ver1.2.xlsx` trong `final_document/`. | Thiếu liên kết PB/US ID ngược vào Sprint Backlog |
| **S2: Knowledge Base, Staff Upload, File Watcher, NER/RE** | Done (`0h`) | **VERIFIED COMPLETED** | `m2_knowledge_base/`, `m1_data_sync/pipeline.py`, `aegis-agent/`; live `#knowledge` PASS (`603` docs, `55.342` nodes). | Không có |
| **S2: AI Copilot Chat, Graph Viewer, RBAC Matrix, Email OTP** | Done (`0h`) | **VERIFIED COMPLETED** | `m3_hybrid_copilot/`, `forgot_password_router.py`, `rbac_matrix_*`; live `#copilot` & `#admin` PASS (`0` errors). | Không có |
| **S2: Kaggle T4 Unsloth LoRA Fine-Tuning** | Done (`0h`) | **VERIFIED COMPLETED** | `research/notebooks/05_finetuning_kaggle_unsloth.ipynb`, `Qwen2.5-7B-Instruct.Q4_K_M.gguf`, `Modelfile`. | Không có |
| **S3: Hybrid Query Engine (RRF), Read-Only Cypher Guard, Ollama** | Done (`0h`) | **VERIFIED COMPLETED** | `text_to_cypher.py` (10 forbidden keywords), `Modelfile`, live `#copilot` trả lời có citations (`90%` confidence, `3 Trích dẫn nguồn`). | Không có |
| **S3: Document Approval, Shift Reports, Multi-facet Search, AEGIS Sync** | Done (`0h`) | **VERIFIED COMPLETED** | `document_approval_router.py` (JWT hardened, `approve_spoof=401`), `shift_reports.py`, live `#reports` & `#admin` PASS. | Không có |
| **S4: AEGIS Panel & Kill Switch, Executive Dashboard, Risk Alerts, LLMOps** | Done (`0h` ngày `01/12`) | **VERIFIED COMPLETED** | Live `#executive` (`$123.22M`, `31,465` orders, `521` contracts, `22` risk alerts) & `#admin` (6 tabs incl. `LLMOps & Hiệu năng AI`) PASS (`0` errors). | Excel ghi ngày hoàn thành tương lai (`01/12/2026`) |
| **S4: 100-Question Benchmark, 3-Baseline Eval & Locust 150 VU** | Done (`0h` ngày `01/12`) | **VERIFIED COMPLETED** | `research/data/benchmark/benchmark_100.json`, `results_summary.json`, `perf-tests/locustfile.py`, `tests/sprint4/reports/locust_sprint4.html`, `sprint4_pytest_report.html`, `sprint4_playwright_report.html`. | Excel ghi ngày tương lai (`01/12/2026`) |
| **S4: Technical Report (`R46`)** | Done (`0h` ngày `01/12`) | **NOT IMPLEMENTED** | Không tìm thấy file Technical Report trong `final_document/` hay `research/reports/` (chỉ có `.gitkeep`). | **Thiếu deliverable thực tế dù Excel đánh `0h`** |
| **S4: AI Usage Disclosure Statement (`R47`)** | Done (`0h` ngày `01/12`) | **NOT IMPLEMENTED** | Không tìm thấy file AI Usage Disclosure Statement trong `final_document/` hoặc repo. | **Thiếu deliverable thực tế dù Excel đánh `0h`** |
| **S4: Test Report, Bug Report, Test Summary (`R48`)** | Done (`0h` ngày `01/12`) | **PARTIALLY COMPLETED** | Có HTML reports trong `tests/sprint1..4/reports/` và Test Case Excel trong `9. TEST CASE/`, chưa có tài liệu tổng hợp `Test Summary / Bug Report` trong `final_document/`. | Chưa đóng gói thành báo cáo tổng hợp để nộp |
| **S4: Team Reflection, 360 Peer Evaluation & Final Demo (`R49`)** | Done (`0h` ngày `01/12`) | **NOT IMPLEMENTED** | Không tìm thấy file Reflection, 360 Peer Evaluation hay Final Demo slides trong `final_document/`. | **Thiếu deliverable thực tế dù Excel đánh `0h`** |
| **S1–S4: Daily Scrum, PR Cross-Review, Review/Retro (`All member`)** | Done (`0h`) | **UNVERIFIED** | Không có biên bản họp Daily Scrum / Retrospective trong repo để đối chiếu số giờ ghi nhận. | Không thể xác minh giờ họp thực tế |
