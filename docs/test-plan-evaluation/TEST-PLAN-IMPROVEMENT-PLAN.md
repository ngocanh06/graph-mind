# TEST PLAN IMPROVEMENT PLAN — GRAPHMIND (C1SE18)

Kế hoạch khắc phục chia theo 3 mức độ ưu tiên, tập trung sửa đúng các lỗi thực tế mà không tự mở rộng phạm vi Capstone 1.

---

## Priority 1 — Must Fix (Bắt buộc sửa trước khi nộp)

### P1.1. Điền đầy đủ 17 ô bị bỏ trống ở 4 bảng cốt lõi (`TP-003`, `TP-004`, `TP-005`)
1. **Table 5 R05 (`Integration Testing`):** Điền mô tả: *"Verify end-to-end data & API contracts across Frontend ↔ FastAPI ↔ PostgreSQL/Neo4j/Qdrant ↔ Ollama & AEGIS Agent, including atomic rollback on ingestion failure."*
2. **Table 7 (`Key Acceptance Thresholds`) — 3 ô trống:**
   - `R01 (Web Dashboard page load, NFR-01)`: **`< 2.0 s` (initial interactive load / Lighthouse LCP `< 2.5 s`)**.
   - `R04 (Local inference Qwen2.5-7B on Ollama, NFR-01)`: **`TTFT < 2.5 s; 1-hop <= 5.0 s, 2-hop <= 10.0 s (local 8 GB VRAM); fallback < 1.0 s if > 30 s`**.
   - `R05 (AEGIS Emergency Kill Switch, NFR-01/FR62)`: **`< 5.0 s` end-to-end sync halt confirmation + immutable audit log entry**.
3. **Table 12 (`Roles & Responsibilities`) — 4 ô trống + sửa học vị R06:**
   - `Phan Anh Bao (QA & Testing Lead)`: *"Own Test Plan, Sprint 1–4 Test Cases, Playwright UI E2E, Locust 150-VU Load Test, AEGIS Panel/Kill Switch testing, Bug Report & Test Summary."*
   - `Tran Thi Ngoc Anh (Team Leader / SM / FE Lead)`: *"Coordinate Sprint Review acceptance, verify Copilot/Citation Viewer UI, Shift Report UI, Executive Dashboard UI, and approve Test Closure."*
   - `Huynh Ngoc Minh (Data / AI & BE Dev)`: *"Verify 509 ChatML dataset, Controlled Synthetic Linking, NER/RE extraction, Hybrid Query/RRF pipeline, and 100-question 3-baseline DeepEval benchmark."*
   - `Tran Viet Anh Vu (Backend / Security / DevOps)`: *"Maintain Docker/DB test environment, verify PostgreSQL/Neo4j/Qdrant schemas, Dynamic RBAC Matrix, Email OTP, Read-Only Cypher Guard, and LLMOps API."*
   - `R06`: Sửa **`PhD. Tran Kim Sanh`** → **`MSc. Tran Kim Sanh`**.
4. **Table 16 (`Test Schedule`) — điền 9 ô `Job Name` trống (`1.3, 1.5, 2.1, 2.2, 2.3, 2.6, 3.4, 4.1, 4.6`) & tách ngày giao chuyển:**
   - `1.3`: *"Test cases for Home & Dashboard UI (Sprint 1)"*; `1.5`: *"Sprint 1 Test Execution Summary & Review Sign-off"*.
   - `2.1`: *"Test cases for Knowledge Base, Document Preview & NER/RE Quality"*; `2.2`: *"Test cases for AI Copilot Chat & Knowledge Graph Viewer"*; `2.3`: *"Test cases for Settings, Dynamic 2D RBAC Matrix, Audit Log & Email OTP"*; `2.6`: *"Sprint 2 Regression & Review Sign-off"*.
   - `3.4`: *"Sprint 3 Regression, Security Retest & Review Sign-off"*.
   - `4.1`: *"Test cases for Admin Analytics, LLMOps Telemetry & Hybrid Deployment"*; `4.6`: *"End-to-End Full-Stack System Test & Cross-Module Regression"*.
   - Tách ranh giới ngày không trùng: S1 `01/09–21/09`, S2 `22/09–19/10`, S3 `20/10–09/11`, S4 `10/11–01/12` (đồng bộ 100% với 4 Sprint Backlogs).

### P1.2. Đồng bộ phiên bản DB, Volume, 4 Roles MVP & Tên tệp `Ver1.2` (`TP-001`, `TP-002`, `TP-006`, `TP-008`)
- Đổi tên file chuẩn: `C1SE18_TestPlan_GraphMind_Ver1.2.docx`; đồng bộ `Ver 1.2` ở Cover, Table 1, Header S2; bổ sung bảng `Revision History` (`v1.0 → v1.2`) và bảng `References` (trỏ đúng các tài liệu `Ver1.2`).
- Sửa Table 4 & Table 8: **`PostgreSQL 18.4` (`graph-mind` on host)**, **`Neo4j 5.18.0`**, **`Qdrant v1.8.2`**, **`${DATA_DIR:-./data}:/data`**.
- Sửa `P092`: cập nhật từ 5 vai trò cũ về **4 vai trò chuẩn MVP** (`ADMIN`, `EXECUTIVE`, `DEPARTMENT_MANAGER`, `STANDARD_USER`) kèm chiến lược `Data Reset / Isolation` (`PB56_TEST_DB_URL`).
- Xóa các câu lỗi thời `"NEEDS CONFIRMATION"` (`P062`, `Table 13 R06`) và `"Sprint 3–4 assignments are not yet confirmed"` (`P162`, `Table 13 R05`).

### P1.3. Bổ sung Stack Automation thực tế & Kỹ thuật Thiết kế Test (`TP-007`)
- Cập nhật Table 6 (`Testing Support Tools`) bổ sung đủ 6 công cụ đang chạy thực tế trong repo: `pytest-playwright`, `DeepEval 4.3.4`, `Robot Framework (docker-compose.robot.yml)`, `pytest-html 4.2.0`, `BVA/EP Suite (tests/bva_ep/)`, và `GitHub Actions CI (.github/workflows/ci.yml)`.
- Bổ sung tiểu mục `Test Design Techniques` trong Mục 3.2 (EP, BVA cho form/file 25 MB/OTP 3 lần, Decision Table cho 2D RBAC Matrix, State Transition cho Upload Approval & Shift Reports).

---

## Priority 2 — Should Improve (Nên bổ sung để đạt 90+/100)

1. **Bổ sung mục `4.7 Test Metrics & Reporting` (`TP-009`):** Định nghĩa rõ công thức & phân biệt `Requirement Coverage`, `Test Case Coverage`, `Execution Coverage`, `Pass Rate`, `Defect Density`, `Automation Coverage`, `Code Coverage`.
2. **Bổ sung bảng `Test Deliverables` (`TP-011`):** Liệt kê rõ các file thực tế (`C1SE18_TestPlan_GraphMind_Ver1.2.docx`, `9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0.xlsx`, `tests/sprint1..4/reports/*.html`, `locust_sprint4.html`, `results_summary.json`, `Test Summary & Bug Report`).
3. **Hoàn thiện `5.4 Defect Lifecycle` (`TP-010`):** Thêm `Priority (P0–P3)`, luồng `New → Triaged → In Progress → Fixed → Retest → Closed/Reopened` và SLA xử lý Critical/High.
4. **Hoàn thiện `6.1 Risk Matrix` (`TP-012`):** Thêm cột `Risk ID (TR-01..TR-06)`, `Contingency Plan` và `Risk Owner`.

---

## Priority 3 — Optional

1. Đồng bộ học vị `MSc. Tran Kim Sanh` trên cả 4 tệp `9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0.xlsx` (`TP-013`).
2. Thêm mục `Definitions & Acronyms` (RRF, JTI, OTP, RBAC, BVA, EP, TTFT, VU, LCP, DeepEval).
