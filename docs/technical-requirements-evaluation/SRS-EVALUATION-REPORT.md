# SRS EVALUATION REPORT — GRAPHMIND (C1SE18)

**Target Document:** [C1SE18_SRS_GraphMind_Ver1.2 (1).docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_SRS_GraphMind_Ver1.2%20(1).docx)  
**Cross-Checked Against:** Proposal Ver1.2, Project Plan Ver1.2, User Stories Ver1.2, Product Backlog Ver1.2 (DOCX/XLSX), and Live Source Code (`backend/`, `frontend/`, PostgreSQL, Neo4j, Qdrant, Ollama)  
**Review Date:** 28/11/2026  
**SRS Document Score:** **62.0 / 100** (**FAIL — MAJOR REVISION REQUIRED**)  
**Live Implementation Verification Score (SRS Scope):** **76.5 / 100** (**CONDITIONAL PASS**)

---

## 1. Executive Summary

Tài liệu SRS `Ver1.2` của nhóm **C1SE18** đã có cấu trúc IEEE 830 đầy đủ ở cấp khung (62 Functional Requirements `FR1–FR62`, 8 NFR `NFR-01..08`, 6 Business Rules `BR-01..06`, 27 Use Cases `UC.01..27`, 67 sơ đồ UML/ERD/Ontology/State Machine và Ma trận truy vết 5 chiều Appendix B). Nhóm cũng đã bổ sung 10 yêu cầu bảo mật/nghiệp vụ nâng cao (`FR53–FR62`) và trung thực gắn nhãn `[Design target / not yet verified]` cho `NFR-04..07`.

Tuy nhiên, dưới tiêu chuẩn phản biện nghiêm khắc của hội đồng Capstone 1, tài liệu **chưa đạt chuẩn nghiệm thu** vì tồn tại **nhiều lỗi nghiêm trọng về tính chính xác kỹ thuật, khả năng kiểm thử và sai lệch trực tiếp với Source Code**:
1. **Sai lệch nghiêm trọng về API Interface (§4.5 Table 164 & §3.2):** Tài liệu khẳng định 24 REST APIs *"verified against the FastAPI backend routers"*, nhưng kiểm toán trực tiếp `/openapi.json` (`164` routes) và gọi live cho thấy **15+ URI không tồn tại (`404 Not Found`)** (ví dụ `/api/v1/copilot/chat`, `/api/v1/rbac/matrix`, `/api/v1/auth/register`, `/api/v1/dashboard/risks`, `/api/v1/documents/pending-approvals`, `/api/v1/shifts/reports`), và `GET /api/v1/dashboard/shift-reports` trả `405 Method Not Allowed`.
2. **52/62 FR (`FR1–FR52`) chỉ viết 1 dòng tóm tắt:** Thiếu hoàn toàn Actor, Pre-condition, Inputs, Processing, Outputs, Exception Flow và Acceptance Criteria; chỉ `FR53–FR62` có bảng đặc tả chuẩn.
3. **Lỗi biên tập/dán nhầm nội dung ngay trong bảng chính:** Ô Priority của `FR61` (Table 128 R62) bị dán nguyên đoạn mô tả Cypher Guard; trang bìa ghi `Submitted by C1S E18`, copy-paste `Proposal Review Panel Representative`, lệch học vị mentor (`MSc.` vs `PhD.`), tên file còn hậu tố `(1)`.
4. **10 "Open points" chưa đóng trong `FR53–FR62`:** Chứa các mâu thuẫn chưa được chốt (định dạng/dung lượng upload `.pdf/.xlsx 25MB` vs `.docx/.txt 50MB`, trạng thái shift report `APPROVED/REJECTED` vs `REVIEWED`, Redis blacklist dù stack không có Redis, 3 vs 5 lần thử OTP).
5. **Mâu thuẫn giữa SRS và thực tế kiểm thử live:** NFR-01 đặt SLA đọc `< 500 ms` và Briefing `≤ 5.0 s`, nhưng đo thực tế đơn người dùng là `974–1,361 ms` và `23.025 s`; `UC.25` ghi lưu vào bảng `shift_daily_summaries` (không tồn tại trong DB); bảo mật live để lọt 4 endpoint trả `200 OK` không cần JWT.

---

## 2. Review Methodology

1. **Trích xuất toàn văn OOXML:** Dùng script Python đọc toàn bộ 391 đoạn văn, 53 bảng biểu và 67 ảnh nhúng trong `C1SE18_SRS_GraphMind_Ver1.2 (1).docx`.
2. **Đối chiếu chéo 4 tài liệu:** So khớp tự động toàn bộ mã `FR1–FR62`, `US01–US69`, `PB01–PB79`, `UC.01..27`, `BR-01..06`, `NFR-01..08` với Proposal Ver1.2, Project Plan Ver1.2, User Stories Ver1.2 và Product Backlog Ver1.2 (DOCX + XLSX).
3. **Kiểm chứng Source Code & Live Runtime:** Khởi chạy Backend FastAPI (`127.0.0.1:5000`), Frontend Vite (`localhost:5173`), Docker (`neo4j_db`, `qdrant_db`, `aegis_file_watcher`), PostgreSQL và Ollama; kiểm toán toàn bộ 164 routes trong `/openapi.json`, chạy live API tests, chạy 10 bộ pytest cốt lõi (132 test cases), và duyệt toàn bộ 9 màn hình chính trên trình duyệt Chrome qua Chrome DevTools MCP.

---

## 3. Document Structure & Completeness Review

| Mục SRS | Trạng thái | Nhận xét phản biện |
|---|---|---|
| Trang bìa & Metadata | **FAIL** | Tên file có `(1)`; `Submitted by C1S E18` (thừa khoảng trắng); copy-paste `Proposal Review Panel Representative`; mentor bìa là `MSc. Sanh, Kim Tran` nhưng §1.1 ghi `PhD. Tran Kim Sanh`; §1.4 dẫn ngày Proposal `08/11/2026` (cũ). |
| Ch. 1 Introduction | **PARTIAL** | Đầy đủ Purpose, Scope, Definitions, References nhưng ngày tài liệu tham chiếu lệch bản Ver1.2 mới nhất (`23/11/2026` / `28/11/2026`). |
| Ch. 2 Overall Description | **PARTIAL** | Mô tả tốt 4 vai trò chuẩn (`it_admin`, `executive`, `department_manager`, `standard_user`) và 6 module; nhưng **Table 112 (Data Access Matrix)** ghi Executive `CRUD` trên Risk Center còn Standard User là `None`, mâu thuẫn với `FR43`/`US23` và `RiskView.jsx`. |
| Ch. 3 Functional Requirements | **FAIL** | `FR1–FR52` chỉ là bảng tóm tắt 1 dòng; `FR61` vỡ ô Priority; `FR53–FR62` còn 10 "Open points" chưa chốt. |
| Ch. 4 External Interfaces & Data | **FAIL** | §4.5 sai 15+ URI so với FastAPI thực tế; §4.6 mô tả 13 bảng PostgreSQL tốt nhưng mâu thuẫn với `departments` (đã có trong DB) và `shift_daily_summaries` (chưa có nhưng `UC.25` vẫn ghi). |
| Ch. 5 NFRs | **PARTIAL** | Có 8 NFR, phân tách tốt Verified vs Design Target (`NFR-04..07`); nhưng SLA `NFR-01` không thực tế và bị vi phạm ngay ở bài test 1 user. |
| Ch. 6 System Models | **PASS (minor issues)** | Đủ 27 UC và 67 sơ đồ (BFD, UC, Activity, Sequence, Class, ERD, Ontology, State Machine); còn sót câu placeholder ở §6.6 (`"The diagrams below are to be added by the team."`). |
| Ch. 7 Business Rules & Constraints | **PASS** | `BR-01..06` rõ ràng, đặc biệt `BR-04` cô lập IT khỏi Department Manager; chưa gắn đủ ràng buộc validation cấp trường cho `FR1–FR52`. |
| Appendix A & B | **PARTIAL** | Glossary vẫn liệt kê schema cũ (`Order, Vendor, Contract`); Appendix B ghi `"24 automated pytest suites"` (thực tế 26 file) và gắn `"Verified (pytest suite)"` đồng loạt kể cả suite đang fail/error. |

---

## 4. Functional Requirements Analysis

- **Tổng số FR:** 62 (`FR1–FR62`), chia 6 module.
- **Độ sâu đặc tả không đồng đều nghiêm trọng:**
  - `FR1–FR52` (83.9% tổng FR) chỉ nằm trong bảng tổng hợp 1 dòng (`Code | Name | Description | Priority`), **không có** Actor, Input, Output, Pre/Post-conditions, Exception Flow hay Acceptance Criteria cụ thể (phải suy ngược qua `UC.01..22` vốn gộp nhiều FR vào 1 UC).
  - Chỉ `FR53–FR62` (16.1%) có bảng đặc tả đầy đủ 10 thuộc tính, nhưng lại để mở 10 mục **"Open points (Tracked in project backlog)"** ngay trong bản `Ver1.2` giao nộp.
- **Lỗi dữ liệu bảng nghiêm trọng:**
  - `FR61` (Table 128 R62): Cột `Priority` bị dán nhầm toàn bộ đoạn văn `"The Read-Only Cypher Guard validates every AI-generated query..."` thay vì `High`.
- **Yêu cầu không khớp thực tế triển khai:**
  - `FR2` / §4.5 R14 yêu cầu self-registration `POST /api/v1/auth/register`: **không tồn tại** trong Backend (chỉ Admin tạo user qua `POST /api/v1/admin/users`).
  - `FR12` (LLMOps & Cost Dashboard): Chỉ có API `GET /api/llmops`, **không có giao diện UI** trong `#admin` hay thanh điều hướng.
  - `FR18` (`/api/v1/linking/customer-contract`) và `FR21/22` (`/api/v1/knowledge/graph/build`): Không có REST endpoint trong FastAPI (chỉ là script chạy offline).

---

## 5. Non-Functional Requirements Analysis

| NFR | Đánh giá độ rõ & khả năng kiểm thử | Kết quả kiểm chứng thực tế |
|---|---|---|
| `NFR-01` Performance | Định lượng rõ (`page load ≤ 2.0s`, `read p95 < 500ms @ 150 VUs`, `heavy < 2000ms`, `Ollama ≤ 3.5s`, `Briefing ≤ 5.0s`, `Kill Switch ≤ 3s`). | **VI PHẠM:** Đơn người dùng đo trực tiếp: `GET /api/v1/dashboard/kpis` = `1,023.8 ms`, `GET /api/v1/dashboard/risk-alerts` = `1,361.5 ms`, `GET /api/search/multifacet?q=Bike` = `974.7 ms`; Executive Briefing cục bộ Ollama mất `23.025 s` (gấp 4.6× ngưỡng `5.0 s`). |
| `NFR-02` Security | Định lượng rõ (JWT HS256 + `jti`, revoke `< 500 ms`, OTP 6 số/300s/3 lần, Cypher Guard, Audit Log bất biến, TLS 1.3, bcrypt ≥ 12). | **PASS MỘT PHẦN / LỖI NGHIÊM TRỌNG:** Revoke `jti` đạt `36.5 ms` (**PASS**); Cypher Guard chặn `DETACH DELETE` (`400`, `26.5 ms`, **PASS**); **NHƯNG** 4 endpoint (`/api/graph/entities`, `/api/signals`, `/api/v1/sync/file-watcher/events`, `/stream`) trả `200 OK` **không cần JWT**, và login trả lỗi phân biệt tồn tại tài khoản (`account enumeration`). |
| `NFR-03` Reliability | Rõ ràng (Fallback `< 1.0 s`, 0% unhandled error khi Ollama offline/timeout `> 30 s`). | **PARTIAL:** Deterministic fallback đã có trong code & `test_department_report.py` pass; tuy nhiên `GET /api/v1/workstations` trả `500 Internal Server Error` live (`asyncpg` multi-command error). |
| `NFR-04..07` Availability, Usability, Scalability, Portability | Trung thực gắn nhãn `[Design target / not yet verified]`. | **UNVERIFIED / LỖI A11Y:** `NFR-05` mục tiêu WCAG 2.1 AA nhưng form login thiếu `<label for>` và `id`/`name` (Chrome DevTools báo 2 lỗi a11y); frontend vẫn nhúng `cdn.tailwindcss.com`. |
| `NFR-08` Maintainability | Đề cập PEP 8, rotating logs, Docker Compose. | **PARTIAL:** Docker Compose hoạt động ổn (`neo4j_db`, `qdrant_db`, `aegis_file_watcher`), nhưng chưa có cấu hình lint/CI gate bắt buộc. |

---

## 6. Business Rules & Validation Review

- **Điểm mạnh:** 6 quy tắc `BR-01..06` (Controlled Synthetic Linking, Department Data Scope, Audit Log Immutability, Role Governance & IT Isolation, Executive Full Access, SHA-256 Idempotency Guard) rõ ràng và được ánh xạ vào `UC.01..27`.
- **Điểm yếu & Mâu thuẫn:**
  1. `UC.01` E4 ghi khóa tài khoản **15 phút** sau 5 lần sai, nhưng live Backend trả thông báo khóa **5 phút** (`"Bạn còn 4 lần thử trước khi tài khoản bị tạm khóa 5 phút."`).
  2. `FR53` Open point: chưa thống nhất `.pdf/.xlsx 25 MB` vs `.docx/.txt 50 MB` (trong khi §4.5 R2 ghi `.pdf, .xlsx, .csv, .docx`).
  3. `FR60` Open point: chưa thống nhất 3 vs 5 lần nhập sai OTP; thực tế UI và code dùng 3 lần.
  4. `FR62` Open point: heartbeat timeout 30s vs 90s vs 120s chưa đồng bộ giữa `UC.07`, `FR62` và `US69`.
  5. `FR1–FR52` thiếu bảng validation cấp trường (độ dài chuỗi, định dạng email, giới hạn ký tự tìm kiếm, giá trị âm).

---

## 7. External Interface Requirements Review

- **§4.1 User Interfaces:** Mô tả đúng React 18 + Vite SPA, nhưng bỏ sót thực tế là màn hình **LLMOps & Cost Dashboard** không tồn tại trong UI, còn `#reports` lại có nút `Xuất Word` / `Xuất PDF` vốn bị loại khỏi scope.
- **§4.5 API Interface Summary (LỖI NGHIÊM TRỌNG NHẤT CỦA SRS):**
  - Tài liệu tuyên bố 24 URI trong Table 164 đã *"verified against the FastAPI backend routers"*, nhưng đối chiếu trực tiếp với `/openapi.json` (`164` routes) chứng minh **15+ URI hoàn toàn sai đường dẫn (trả `404`)**:
    - `/api/v1/dashboard/shift-reports/consolidate` → Thực tế: `/api/v1/dashboard/department-report/synthesize`
    - `/api/v1/rbac/matrix` → Thực tế: `/api/v1/admin/rbac-matrix`
    - `/api/v1/copilot/chat` & `/api/v1/copilot/query` → Thực tế: `/api/v1/copilot/ask`
    - `/api/v1/auth/register` → **Không tồn tại** (Admin tạo user qua `/api/v1/admin/users`)
    - `/api/v1/auth/forgot-password/{request-otp,verify-otp,reset-password}` → Thực tế: `/api/v1/auth/forgot-password`, `/api/v1/auth/verify-otp`, `/api/v1/auth/reset-password`
    - `/api/v1/sync/webhook` & `/api/v1/sync/events` → Thực tế: `/api/v1/sync/file-watcher` & `/api/v1/sync/file-watcher/stream`
    - `/api/v1/knowledge/entities` → Thực tế: `/api/graph/entities`
    - `/api/v1/dashboard/executive` → Thực tế: `/api/v1/dashboard/kpis`, `/revenue-trend`, `/top-customers`, `/contract-distribution`
    - `/api/v1/dashboard/risks` & `/api/v1/alerts/risk` → Thực tế: `/api/v1/dashboard/risk-alerts` & `/api/risk/alerts`
    - `/api/v1/linking/customer-contract` & `/api/v1/knowledge/graph/build` → **Không có REST API** (offline script)
    - Ngoài ra, **5 URI trong §3.2 (`FR54, FR55, FR56, FR58`)** (`/api/v1/documents/pending-approvals`, `/api/v1/documents/{id}/approve`, `/api/v1/shifts/reports`, `/api/v1/shifts/pending-reviews`, `/api/v1/rbac/matrix`) cũng trả `404` và tự mâu thuẫn với chính §4.5!
    - `POST /api/v1/auth/login` trong code nhận field `identifier` + `password`, không phải `email` + `password` như §4.5 R13 mô tả.

---

## 8. Data Requirements Review

- **PostgreSQL (§4.6 Table 167):** Đặc tả chi tiết 13 bảng MVP (`users`, `password_reset_otps`, `user_active_sessions`, `knowledge_access_policies`, `knowledge_permissions`, `audit_logs`, `knowledge_upload_approvals`, `pb56_workstations`, `pb56_workstation_sync_logs`, `pb56_sync_mode_audit_logs`, `sop_documents`, `copilot_sessions`, `shift_reports`) khớp log startup SQLAlchemy.
  - **Sai lệch 1:** Log SQL live cho thấy hệ thống truy vấn bảng `departments` (`SELECT name FROM departments WHERE department_id = $1`), nghĩa là `departments` **đã tồn tại**, trái ngược với P170 xếp `departments` vào 21 bảng `[PLANNED]`.
  - **Sai lệch 2:** `UC.25` Post-condition ghi *"stored in `shift_daily_summaries`"*, nhưng bảng này nằm trong danh sách 21 bảng `[PLANNED]` và không tồn tại trong DB.
  - **Sai lệch 3:** `FR59` Open point nhắc đến *"Redis blacklist"* dù hệ thống không sử dụng Redis.
- **Neo4j & Qdrant:** Neo4j live có `56,139` nodes, `164,141` relationships (`SalesOrder 31,465`, `Customer 19,820`, `Company 1,885`, `Clause 1,813`, `Document 603`), lệch nhẹ so với số tĩnh trong SRS (`Document 595`, `Clause 1,798`, `Company 1,891`). Qdrant live có `58,630` points trên 2 collections (`cuad_contracts`, `adventureworks_entities`) — khớp. Glossary (Appendix A) vẫn liệt kê schema cũ `Order, Vendor, Contract`.

---

## 9. Use Cases & System Models Review

- **Độ phủ mô hình:** 27 Use Cases (`UC.01..27`) và 67 sơ đồ nhúng (1 BFD, 5 UC diagrams, 27 Activity, 27 Sequence, 1 Class, 1 ERD, 1 Ontology, 2 State Machines) là nỗ lực tài liệu hóa rất tốt.
- **Lỗi cụ thể:**
  1. §6.6 vẫn sót dòng chữ placeholder `"The diagrams below are to be added by the team."` ngay trên Figure 6.6 và 6.7 đã nhúng.
  2. `UC.01` E4 ghi khóa 15 phút (code thực tế 5 phút).
  3. `UC.25` ghi lưu bảng `shift_daily_summaries` (không tồn tại).
  4. `UC.06` (Google Drive/Sheets) gắn `[Optional]` nhưng trong code đã có route `/api/v1/connectors/google/auth-url` và `/sync` — cần đồng bộ trạng thái.

---

## 10. Requirement Quality Assessment (Ambiguity, Consistency, Testability, Feasibility)

| Tiêu chí | Điểm đánh giá | Bằng chứng |
|---|---|---|
| **Unambiguity (Không mơ hồ)** | Trung bình yếu | 10 Open points chưa đóng trong `FR53–FR62`; nhiều cụm từ chung chung ở `FR1–FR52` (`"appropriately"`, `"high quality"`). |
| **Consistency (Nhất quán)** | Yếu | Tự mâu thuẫn giữa §3.2 vs §4.5 (URI khác nhau), Table 112 vs FR43 (quyền Risk Center của Standard User), §4.6 vs `UC.25` (`shift_daily_summaries`), §4.6 vs Glossary (10 labels vs 7 labels cũ). |
| **Testability (Khả năng kiểm thử)** | Trung bình yếu | `FR53–FR62` kiểm thử được; `FR1–FR52` thiếu hoàn toàn tiêu chí nghiệm thu định lượng. |
| **Feasibility (Khả thi)** | Trung bình | Kiến trúc Hybrid GraphRAG khả thi (đã chạy live), nhưng SLA `NFR-01` (`≤ 3.5 s` Ollama / `≤ 5.0 s` Briefing / `< 500 ms` read @ 150 VUs trên phần cứng cục bộ 8GB VRAM) **không khả thi** và đã thất bại khi đo thực tế. |

---

## 11. Alignment with Proposal & Project Plan

- **Khớp:** 6 module, 4 vai trò chuẩn, loại bỏ PDF/Word export khỏi scope, 509 cặp ChatML, 100 câu benchmark.
- **Lệch:**
  1. SRS §1.4 tham chiếu Proposal ngày `08/11/2026` (bản mới là `23/11/2026` / `28/11/2026`).
  2. SRS Appendix B.2 giữ `885 SP` (tương đương 1,330–1,770 giờ theo PB), mâu thuẫn với Project Plan Ver1.2 (`710 giờ`).
  3. SRS `FR2` giữ self-registration dù hệ thống thực tế là admin-provisioned.

---

## 12. Alignment with User Stories & Product Backlog

- SRS Appendix B ánh xạ đủ `US01–US69` và `PB01–PB79` → `FR1–FR62`.
- **Tuy nhiên truy vết chỉ là 1 chiều:** Cả User Stories và Product Backlog đều có **0 mã `FR`**, khiến không thể truy ngược từ Story/PBI về SRS mà không tra cứu chéo thủ công qua Appendix B.
- Một số mô tả lệch giữa SRS và US/PB: `FR53` (25MB vs 50MB), `FR62` (30s/90s vs 120s), `FR61` (lỗi dán nhầm Priority).

---

## 13. Alignment with Source Code & Live Verification

- **Hoạt động thực tế (Verified):** Auth JWT + Single Active Session (`401 CONCURRENT_LOGIN_KICKED` 36.5ms), Forgot Password anti-enum (`200` 23.5ms), Read-Only Cypher Guard (`400` trên `DETACH DELETE`, `200` trên `MATCH`), Neo4j (`56,139` nodes), Qdrant (`58,630` points), Ollama (`qwen2.5-7b-graphmind`), 2D RBAC Matrix, Upload Approvals, SOP Wiki, Copilot Sessions, Risk Alerts, Multi-facet Search.
- **Sai lệch / Lỗi thực tế (Failed / Missing):**
  1. **15+ URI trong §4.5 và 5 URI trong §3.2 trả `404 Not Found`**.
  2. **4 endpoint rò rỉ dữ liệu không cần JWT** (`/api/graph/entities`, `/api/signals`, `/api/v1/sync/file-watcher/events`, `/stream`).
  3. **`GET /api/v1/workstations` trả `500 Internal Server Error`** (lỗi `asyncpg` multi-command trong `ensure_pb56_tables`).
  4. **Thiếu UI LLMOps (`FR12`)** và **thiếu API Register (`FR2`)**.
  5. **`#executive` hiển thị `$0 / 0`** ở 2 thẻ KPI đầu; **`#reports` còn nút Xuất Word/PDF** và text demo `"2FA Active"` / `"52.283 Nodes"`.
  6. **Pytest không pass 100% như Appendix B khẳng định:** Chạy 10 bộ cốt lõi cho **123 passed, 3 failed, 6 errors** (`test_pb56_workstations.py`, `test_document_duplicate.py`, `test_concurrent_login.py`).

---

## 14. Key Strengths & Critical Weaknesses

### Điểm mạnh
- Cấu trúc IEEE 830 bài bản, có 27 Use Cases, 67 sơ đồ và Ma trận truy vết 5 chiều (Appendix B).
- `FR53–FR62` đặc tả chi tiết, có đủ pre/post/exception flow.
- Trung thực phân tách Verified vs Design Target cho `NFR-04..07`.

### Điểm yếu nghiêm trọng (Bắt buộc sửa)
- **CRITICAL:** 15+ API URI trong §4.5 và 5 URI trong §3.2 sai hoàn toàn so với FastAPI thực tế (`404`).
- **CRITICAL:** 4 endpoint Backend rò rỉ dữ liệu không cần xác thực JWT (vi phạm trực tiếp `NFR-02` & `BR-02`).
- **HIGH:** `FR1–FR52` chỉ là 1 dòng tóm tắt, không đủ chuẩn đặc tả kiểm thử; `FR61` lỗi dán nhầm cột Priority; 10 Open points chưa đóng.
- **HIGH:** `GET /api/v1/workstations` lỗi `500`; `NFR-01` SLA bị vi phạm ngay ở 1 user; `UC.25` tham chiếu bảng DB không tồn tại.

---

## 15. Detailed Scoring Table (SRS — 100 Points)

| # | Tiêu chí đánh giá | Trọng số | Điểm đạt | Ghi chú khấu trừ chính |
|---|---|---|---|---|
| 1 | Introduction & Overall Description | 10 | **6.5** | Tên file `(1)`, lỗi bìa `C1S E18` / `Proposal Review Panel`, lệch mentor `MSc.`/`PhD.`, Table 112 mâu thuẫn FR43. |
| 2 | Functional Requirements | 25 | **14.5** | `FR1–FR52` chỉ 1 dòng thiếu AC/Exception; `FR61` vỡ cột Priority; 10 Open points chưa chốt; `FR2` register không tồn tại. |
| 3 | Non-functional Requirements | 15 | **8.5** | `NFR-01` SLA không thực tế & vi phạm live; `NFR-02` bị phá bởi 4 endpoint không auth; `NFR-05` lỗi a11y form login. |
| 4 | Business Rules & Validation | 10 | **7.5** | `BR-01..06` rõ nhưng lệch thời gian khóa (15p vs 5p), OTP (3 vs 5), file size (25MB vs 50MB). |
| 5 | External Interfaces | 10 | **4.0** | 15+ URI ở §4.5 và 5 URI ở §3.2 trả `404`; `GET /shift-reports` trả `405`; sai field `email` vs `identifier`. |
| 6 | Data Requirements | 10 | **7.0** | `UC.25` dùng bảng chưa có `shift_daily_summaries`; `departments` đã có nhưng ghi `[PLANNED]`; Glossary cũ. |
| 7 | Use Cases & System Models | 10 | **8.0** | Đủ 27 UC & 67 sơ đồ; sót placeholder §6.6, lệch `UC.01` E4 và `UC.25`. |
| 8 | Quality, Consistency & Traceability | 10 | **6.0** | Appendix B ghi sai số suite (24 vs 26), gắn `"Verified"` cho test đang fail/error, tự mâu thuẫn nội bộ. |
| | **TỔNG ĐIỂM TÀI LIỆU SRS** | **100** | **62.0** | **FAIL — CẦN CHỈNH SỬA LỚN TRƯỚC KHI BẢO VỆ** |

---

## 16. Verdict & Mandatory Revisions

- **Kết luận SRS:** **KHÔNG ĐẠT (62.0/100 — Major Revision Required).**
- **Bắt buộc chỉnh sửa trước khi nộp hội đồng:**
  1. Đối chiếu toàn bộ §4.5 và §3.2 với `/openapi.json` thực tế, xóa/sửa toàn bộ 20+ URI sai đường dẫn và cập nhật schema `LoginRequest` (`identifier`).
  2. Đóng toàn bộ 10 "Open points" trong `FR53–FR62`, sửa ô Priority của `FR61`, bổ sung Input/Output/Exception/AC tối thiểu cho các FR cốt lõi trong `FR1–FR52`.
  3. Hiệu chỉnh SLA `NFR-01` về mức khả thi có bằng chứng đo đạc (tách riêng Local GPU/CPU latency và p95 load test) và cập nhật `Table 112`, `UC.01`, `UC.25`, §4.6 (`departments`), Glossary, trang bìa và tên file chuẩn `C1SE18_SRS_GraphMind_Ver1.2.docx`.
  4. Khắc phục song song các lỗi live trong Source Code (bảo vệ JWT cho 4 endpoint rò rỉ, sửa lỗi `500` ở `/api/v1/workstations`, sửa `#executive` KPI `$0`, đồng bộ nút Word/PDF ở `#reports`, và sửa 3 failed / 6 errored pytest).
