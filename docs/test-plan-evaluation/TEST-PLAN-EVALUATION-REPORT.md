# TEST PLAN EVALUATION REPORT — GRAPHMIND (C1SE18)

**Ngày đánh giá:** 29/11/2026  
**Tài liệu được đánh giá:** `final_document/C1SE18_TestPlan_GraphMind_Ver1.0 (1).docx` (`164` paragraphs, `17` tables, `1` embedded image)  
**Chế độ đánh giá:** Strictly Read-Only (không chỉnh sửa Test Plan, Test Cases, Source Code hay Database).

---

## 1. Executive Summary

Tài liệu **Test Plan Document** của nhóm **C1SE18 (GraphMind)** có cấu trúc khung khá tốt và bám sát nghiệp vụ 6 phân hệ của hệ thống (Hybrid GraphRAG, Read-Only Cypher Guard, Single Active Session, Dynamic RBAC, AEGIS Local Agent & Kill Switch, 100-Question Benchmark, Locust 150 VU). **Tuy nhiên, tài liệu hiện tại CHƯA ĐỦ CHẤT LƯỢNG ĐỂ NỘP BẢN CUỐI** do tồn tại **17 ô bị bỏ trống ở các bảng trọng yếu**, sai lệch phiên bản cả 3 cơ sở dữ liệu so với hệ thống thực tế, dùng mô hình 5 vai trò cũ thay vì 4 vai trò MVP, bỏ sót toàn bộ stack Automation thực tế (`Playwright`, `DeepEval`, `Robot Framework`, `BVA/EP`, `GitHub Actions CI`), thiếu mục `Test Metrics` & bảng `Test Deliverables`, và còn ghi sai học vị `PhD. Tran Kim Sanh`.

- **Điểm đề xuất (thang 100 tham khảo):** **`62.0 / 100`** — **NEEDS REVISION BEFORE SUBMISSION**.
- **Đánh giá riêng 4 trụ cột:**
  1. **Test Plan Documentation Quality:** **55 / 100** (17 ô trống quan trọng ở Tables 5, 7, 12, 16; mâu thuẫn phiên bản `Ver1.0` vs `Version: 1.2`; thiếu Revision History, References, Metrics, Deliverables; sai học vị Mentor).
  2. **Test Strategy Quality:** **72 / 100** (Định hướng Black-box/White-box & AI evaluation tốt, nhưng thiếu mô tả `Integration Testing`, thiếu kỹ thuật EP/BVA/State Transition, và bỏ sót 5 công cụ Automation đang chạy thật trong repo).
  3. **Implementation Feasibility:** **HIGH FEASIBILITY (88 / 100)** (Hệ thống live Backend + Frontend + 3 DBs + `pytest 9.1.1`, `httpx 0.28.1`, `playwright`, `locust 2.47.0`, `deepeval 4.3.4`, CI `.github/workflows/ci.yml` hoạt động thực tế; `123 passed, 0 failed` unit tests).
  4. **Requirements Traceability:** **58 / 100** (Table 3 ánh xạ tốt Module ↔ `FR1–FR62`, nhưng không liên kết tới `US01–US69`, `PB01–PB79`, và 4 bộ `9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0.xlsx`).

---

## 2. Test Plan Structure Review

- **Cấu trúc 7 chương hiện có:** (1) Quality Objectives, (2) Test Scope, (3) Testing Strategy, (4) Test Criteria, (5) Test Management, (6) Risks and Assumptions, (7) Test Schedule.
- **Lỗi phiên bản & quản trị tài liệu (`TP-001`):**
  - Tên tệp: `C1SE18_TestPlan_GraphMind_Ver1.0 (1).docx`; Table 1: `C1SE18_TestPlan_GraphMind_Ver1.0.docx`; Header S2: `v1.0`.
  - Trang bìa (`P007`) lại ghi **`Version: 1.2`** (`23 November 2026`).
  - Không có bảng `Revision History`, không có mục `References` & `Acronyms/Definitions`.

---

## 3. Test Objectives Assessment

- **Điểm mạnh:** 6 mục tiêu ở Chương 1 cụ thể, gắn trực tiếp vào GraphMind (6 modules `FR1–FR62`, Hybrid GraphRAG single-hop/2-hop/cross-source + citations, Cypher Guard, JWT/JTI/OTP/RBAC/Audit Log, AEGIS + SHA-256, Locust + latency).
- **Hạn chế:** Mục tiêu số 6 (*"Limit defects that affect the user experience..."*) chưa định lượng; một số ngưỡng mục tiêu ở Table 7 bị để trống.

---

## 4. Test Scope Assessment

- **In Scope (Table 3):** Bao phủ đầy đủ **6 modules** (`FR1–FR62`) + Research & Evaluation (`509 ChatML`, `100Q benchmark`, 3 baselines, 5 indicators) + Cross-cutting (`HTTPS/TLS`, React 18 + Vite).
- **Out of Scope (Mục 2.2):** Loại trừ rõ PDF/Word export Executive Briefing, quá trình chạy training trên Kaggle T4, chứng nhận thương mại ISO 27001/SOC 2.
- **Sai lệch (`TP-002`, `TP-006`):**
  - `P062` còn nhắc `"NEEDS CONFIRMATION"` (đã được chốt trong SRS/DBD/SAD Ver 1.2).
  - Table 4 ghi sai phiên bản cả 3 DB (`PostgreSQL 16`, `Neo4j 5.26 Community`, `Qdrant v1.12.1`) và sai tên volume Docker (`graphmind_documents`) so với hệ thống thực tế (`PostgreSQL 18.4`, `Neo4j 5.18.0`, `Qdrant v1.8.2`, bind mount `${DATA_DIR:-./data}:/data`).

---

## 5. Test Strategy Assessment

- **Điểm mạnh:** Phân biệt hợp lý Black-box (UI & REST API) vs White-box (Cypher Guard, JTI revocation, OTP counter, RRF fusion); đánh giá câu trả lời AI theo tính đúng + citation bằng LLM-as-Judge + manual check (`FR49`).
- **Điểm yếu nghiêm trọng (`TP-003`, `TP-007`):**
  - **Table 5 R05 (`Integration Testing`) bị trống hoàn toàn cột `Description`.**
  - **Table 6 (`Testing Support Tools`) bỏ sót toàn bộ stack Automation thực tế** đang có trong repo & CI: `pytest-playwright` (`tests/sprint1..4/test_s*_ui_playwright.py`), `DeepEval 4.3.4`, `Robot Framework` (`tests/robot/`, `docker-compose.robot.yml`), `pytest-html 4.2.0`, `BVA/EP` (`tests/bva_ep/`), và `GitHub Actions CI` (`.github/workflows/ci.yml`).

---

## 6. Test Levels and Test Types

- **Test Levels (Mục 3.2):** Đủ 4 cấp độ (Unit, Integration, System, Acceptance), nhưng mới chỉ mô tả gói gọn trong 1 câu (`P084`), chưa quy định rõ đầu vào/đầu ra và tiêu chí chuyển tầng.
- **Test Types (Table 5):** 10 loại kiểm thử hợp lý với GraphMind; cần điền mô tả cho `Integration Testing` (R05) và bổ sung `Database Testing` + `Automated CI Regression`.

---

## 7. Test Methodology

- **Hiện trạng:** Chỉ nêu chung `Black-box` và `White-box` (`P083`). **Chưa nêu cách áp dụng các kỹ thuật cụ thể** (Equivalence Partitioning, Boundary Value Analysis, Decision Table cho RBAC 2D Matrix, State Transition cho Document Approval & Shift Reports) — trong khi nhóm thực tế có cả thư mục `tests/bva_ep/test_bva_ep_forms.py`!

---

## 8. Test Environment

- **Sai lệch thực tế (`TP-006`):** Table 8 khai báo `PostgreSQL 16`, `Neo4j 5.26 Community`, `Qdrant v1.12.1`, volume `graphmind_documents`. Thực tế kiểm chứng trên máy & `docker-compose.yml` là **`PostgreSQL 18.4` (`graph-mind` trên host)**, **`Neo4j 5.18.0`**, **`Qdrant v1.8.2`**, và **`${DATA_DIR:-./data}:/data`**. Ngoài ra chưa tách rõ cấu hình môi trường Test vs Production và cách chạy `PB56_TEST_DB_URL` cho integration tests.

---

## 9. Test Data Management

- **Điểm mạnh:** Mục 3.4 chuẩn bị dữ liệu rất sát thực tế (AdventureWorks + CUAD 510 contracts, Controlled Synthetic Linking seed cố định, 509 ChatML, 100Q benchmark, file >25 MB / sai định dạng / trùng SHA-256 / corrupt, malicious Cypher, 4 kịch bản Risk Alerts).
- **Sai lệch (`TP-008`):** `P092` vẫn ghi **5 vai trò cũ** (`it_admin, knowledge_manager, executive, manager, standard`) — mâu thuẫn với **4 vai trò chuẩn MVP** trong SRS/DBD/SAD Ver 1.2 (`ADMIN`, `EXECUTIVE`, `DEPARTMENT_MANAGER`, `STANDARD_USER`). Đồng thời thiếu chiến lược **Data Reset / Cleanup** sau khi chạy test.

---

## 10. Test Schedule

- **Lỗi nghiêm trọng (`TP-005`):**
  - **Table 16 bị TRỐNG 9/22 ô `Job Name`** (`1.3, 1.5, 2.1, 2.2, 2.3, 2.6, 3.4, 4.1, 4.6`).
  - Trùng ngày giao chuyển giữa các Sprint (`22/09`, `20/10`, `10/11`).
  - Mọi sub-task trong cùng 1 Sprint đều ghi chung 1 khoảng ngày (ví dụ `01/09–22/09`), không tách thứ tự `Test Prep → Execution → Bug Fix → Regression`.
  - `P162` vẫn ghi câu lỗi thời *"Owners of Sprint 3–4 items are planned assignments, to be confirmed at the corresponding Sprint Planning"*.

---

## 11. Roles and Responsibilities

- **Lỗi nghiêm trọng (`TP-004`):**
  - **Table 12 bị TRỐNG 4/5 ô `Test responsibility`** (`Phan Anh Bao — QA & Testing Lead`, `Tran Thi Ngoc Anh`, `Huynh Ngoc Minh`, `Tran Viet Anh Vu`) — chỉ duy nhất `Ha Hoang Anh` có nội dung!
  - **R06 ghi sai học vị `PhD. Tran Kim Sanh`** (phải sửa thành **`MSc. Tran Kim Sanh`** đồng bộ với toàn bộ bộ tài liệu Ver 1.2).

---

## 12–14. Entry, Exit, Pass/Fail & Suspension/Resumption Criteria

- **Điểm mạnh:** Đủ 6 tiểu mục ở Chương 4 (`Entry`, `Pass/Fail`, `Key Acceptance Thresholds`, `Completion >=95% executed & >=90% pass & 0 Critical/High`, `Suspension & Resumption`, `Exit Criteria`).
- **Lỗi nghiêm trọng (`TP-003`):** **Table 7 (`Key Acceptance Thresholds`) bị TRỐNG 3/9 ngưỡng cốt lõi:**
  - `R01`: `Web Dashboard page load` (`NFR-01`) → **TRỐNG** (nên điền `< 2.0 s` / Lighthouse LCP `< 2.5 s`).
  - `R04`: `Local inference of Qwen2.5-7B GGUF Q4_K_M on Ollama` (`NFR-01`) → **TRỐNG** (nên điền `TTFT < 2.5 s; 1-hop <= 5 s, 2-hop <= 10 s trên 8 GB VRAM`).
  - `R05`: `AEGIS Emergency Kill Switch` (`NFR-01, FR62`) → **TRỐNG** (nên điền `< 5.0 s` xác nhận ngắt đồng bộ + audit log).

---

## 15. Defect Management

- **Điểm mạnh:** Có đủ 7 trường Bug Report (Mục 5.4) và bảng 4 mức Severity (Table 11) kèm ví dụ rất cụ thể cho GraphMind.
- **Thiếu sót (`TP-010`):** Thiếu `Priority` (P0–P3 tách biệt với Severity), thiếu quy trình/vòng đời `Defect Lifecycle` (`New → Triaged → In Progress → Fixed → Retest → Closed / Reopened`) và SLA xử lý lỗi Critical/High.

---

## 16. Test Metrics and Reporting

- **Thiếu sót lớn (`TP-009`):** Không có mục riêng `Test Metrics and Reporting`. Chưa định nghĩa công thức & phân biệt rõ `Requirement Coverage`, `Test Case Coverage`, `Execution Coverage`, `Pass Rate`, `Defect Density`, `Automation Coverage`, và `Code Coverage`.

---

## 17. Test Deliverables

- **Thiếu sót lớn (`TP-011`):** Chỉ nhắc 1 dòng ở Exit Criteria (`P129`), không có bảng `Test Deliverables` chuẩn liệt kê rõ file bàn giao (`C1SE18_TestPlan_GraphMind_Ver1.2.docx`, `C1SE18_TestCase_Sprint1..4_ver1.0.xlsx`, `tests/sprint1..4/reports/*.html`, `locust_sprint4.html`, `results_summary.json`, `Test Summary & Bug Report`), người phụ trách và thời điểm nộp.

---

## 18. Risk Management

- **Điểm mạnh:** Table 13 nêu 6 rủi ro sát thực tế + Table 14 thang đo + Table 15 Assumptions có Owner.
- **Thiếu sót (`TP-012`):** Thiếu `Risk ID` (`R-01..R-06`), thiếu `Contingency Plan` (phương án dự phòng khi rủi ro xảy ra), thiếu `Risk Owner`; R05 & R06 còn nội dung lỗi thời.

---

## 19. Requirements Traceability

- Table 3 ánh xạ tốt 6 Modules ↔ `FR1–FR62`. Tuy nhiên, thiếu ma trận liên kết tới `US01–US69`, `PB01–PB79`, và 4 bộ `9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0.xlsx` (`39` S1 + `33` S2 + `22` S3 + S4 Test Cases).

---

## 20. Source Code Verification & 21. Feasibility Assessment

- **Kết luận khả thi:** **HIGH FEASIBILITY** về mặt kỹ thuật: Backend (`FastAPI`, `164` routes, `GET /api/health` = `200 OK`), Frontend (`React 18 + Vite 5.4.21`, HTTP `200`), PostgreSQL `18.4`, Neo4j `5.18.0`, Qdrant `v1.8.2`, và 7/8 công cụ QA (`pytest 9.1.1`, `httpx 0.28.1`, `pytest-asyncio 1.4.0`, `playwright`, `locust 2.47.0`, `deepeval 4.3.4`, `pytest-html 4.2.0`) đều đã cài sẵn và chạy được (`123 passed, 6 skipped, 0 failed` trong `1.78s`).

---

## 22. Score Breakdown (Thang 100 tham khảo)

| Tiêu chí | Tối đa | Điểm đề xuất | Lý do ngắn gọn |
|---|---:|---:|---|
| Introduction and Test Objectives | 5 | **3.5** | Mục tiêu rõ nhưng mâu thuẫn Ver1.0 vs Ver1.2, thiếu Revision History & References. |
| Test Scope | 10 | **8.0** | Bao phủ đủ 6 modules FR1–FR62 & Out of Scope, nhưng sai version 3 DB & volume name. |
| Test Strategy and Approach | 12 | **8.5** | Black/White-box & AI Judge tốt, nhưng trống mô tả Integration Testing & thiếu Playwright/DeepEval/Robot/CI. |
| Test Levels and Test Types | 8 | **6.0** | Đủ 4 levels & 10 types nhưng Integration Testing trống mô tả, thiếu entry/exit từng level. |
| Test Environment and Test Data | 10 | **6.0** | Test Data tốt, nhưng Table 8 sai version 3 DB, P092 sai 5 roles cũ, thiếu Data Reset. |
| Test Schedule and Milestones | 8 | **3.0** | **Trống 9/22 ô Job Name** ở Table 16, trùng ngày Sprint, không tách pha Prep/Exec/Retest. |
| Roles and Responsibilities | 5 | **1.5** | **Trống 4/5 ô trách nhiệm** ở Table 12 (gồm QA Lead) + sai học vị `PhD. Tran Kim Sanh`. |
| Entry and Exit Criteria | 10 | **6.5** | Đủ 6 mục con, nhưng **trống 3/9 ngưỡng cốt lõi** ở Table 7. |
| Defect Management | 7 | **5.5** | Có Bug fields & Severity examples, nhưng thiếu Priority & Defect Lifecycle. |
| Test Metrics and Reporting | 7 | **2.5** | Thiếu mục riêng Test Metrics; không phân biệt các loại Coverage. |
| Risks and Mitigation | 6 | **4.5** | 6 rủi ro thực tế nhưng thiếu Risk ID, Contingency, Owner; có câu lỗi thời. |
| Test Deliverables | 5 | **2.0** | Thiếu bảng Test Deliverables chính thức. |
| Requirements Traceability | 4 | **2.0** | Thiếu liên kết tới US/PB và 4 bộ Test Cases Sprint 1–4. |
| Feasibility and Source Code Consistency | 3 | **2.5** | Môi trường & Automation chạy thật rất tốt (HIGH FEASIBILITY); trừ nhẹ do lệch version. |
| **TỔNG ĐIỂM** | **100** | **62.0 / 100** | **NEEDS REVISION BEFORE SUBMISSION** |

---

## 23. Recommendations & 24. Final Verdict

- **Kết luận cuối cùng:** **KHÔNG NÊN NỘP NGAY BẢN `Ver1.0 (1)` HIỆN TẠI.** Chỉ cần 1 vòng sửa tập trung (điền đủ **17 ô trống** ở Tables 5, 7, 12, 16; chuẩn hóa tên file & phiên bản `Ver1.2`; cập nhật đúng version `PG 18.4 / Neo4j 5.18.0 / Qdrant v1.8.2`, `4 roles MVP`, `MSc. Tran Kim Sanh`; bổ sung `Playwright / DeepEval / Robot / BVA-EP / GitHub Actions CI`, mục `Test Metrics`, bảng `Test Deliverables` & liên kết 4 bộ Test Cases Sprint 1–4), tài liệu có thể dễ dàng nâng từ `62.0/100` lên **`92+/100`**.
