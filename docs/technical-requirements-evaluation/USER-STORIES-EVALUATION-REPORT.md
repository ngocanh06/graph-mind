# USER STORIES EVALUATION REPORT — GRAPHMIND (C1SE18)

**Target Document:** [C1SE18_UserStory_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_UserStory_GraphMind_Ver1.2.docx)  
**Cross-Checked Against:** SRS Ver1.2, Product Backlog Ver1.2 (DOCX/XLSX), Proposal Ver1.2, Project Plan Ver1.2, and Live Source Code  
**Review Date:** 28/11/2026  
**User Stories Document Score:** **66.0 / 100** (**FAIL — MAJOR REVISION REQUIRED**)  
**Live Implementation Verification Score (US Scope):** **76.5 / 100** (**CONDITIONAL PASS**)

---

## 1. Executive Summary

Tài liệu User Stories `Ver1.2` chứa **69 User Stories (`US01–US69`)**, đã áp dụng chuẩn cấu trúc `As a/an ... I want to ... so that ...`, phân nhóm theo 4 vai trò chuẩn + Research Team, tách riêng các đầu mục quản trị dự án (`US56–US59`) vào §1.5 để tôn trọng nguyên tắc Agile/INVEST, và bổ sung 10 story mới (`US60–US69`) viết theo định dạng `Given/When/Then` rất rõ ràng.

Tuy nhiên, tài liệu **chưa đạt chuẩn hội đồng Capstone 1** vì:
1. **Đứt gãy truy vết ngược về SRS:** Có **0 mã `FR`** xuất hiện trong toàn bộ tài liệu (không có cột `SRS FR` trong bảng Story hay Ma trận §1.6).
2. **Chất lượng Acceptance Criteria không đồng đều:** ~50+ story cũ (`US01–US45`, `US51–US59`) chỉ dùng gạch đầu dòng mô tả chung, thiếu điều kiện biên/ngoại lệ; chỉ nhóm story mới (`US60–US69`, `US12`, `US31`, `US34`, `US35`, `US46`, `US50`) dùng `Given/When/Then`.
3. **Lỗi định dạng & dán nhầm dữ liệu:** `US68` (bảng Admin) dán nguyên đoạn đặc tả kỹ thuật Cypher Guard vào cột `"I want to..."` phá vỡ cấu trúc User Story; `US51` trong Ma trận §1.6 bị dán cả đoạn `"Evaluation Status (as of 23 Nov 2026)..."` vào cột `Product Backlog Item(s)`.
4. **Dữ liệu lạc hậu & sai lệch với Code/Proposal Ver1.2:** `US04` vẫn dùng thực thể `[PLANNED]` là `Vendor`; `US07/US14/US18/US25/US27` vẫn liệt kê schema 7 thực thể cũ (`Order, Vendor, Contract`); `US31` mô tả self-registration (không tồn tại trong Backend); `US44` mô tả LLMOps Dashboard UI (không tồn tại trong `#admin`); `US35` cam kết Executive Briefing `≤ 5.0 s` và `US50` cam kết Ollama `≤ 3.5 s` (thực tế đo `23.025 s`); `US57` còn nhắc *"AI-assisted independent reviewer assessment in the Proposal"* (đã xóa ở Proposal Ver1.2).
5. **Lỗi quản trị tài liệu:** Trang bìa copy-paste `Proposal Review Panel Representative`; §3 & §4 tham chiếu tên file cũ `*_Final.docx` thay vì `*_Ver1.2.docx`; hàng loạt story vẫn ghi `"Jira ID pending"` dù mốc ngày tài liệu là `23 Nov 2026`.

---

## 2. User Story Inventory & Distribution

| Phân nhóm (Section) | Khoảng ID | Số lượng | Nhận xét phân bổ |
|---|---|---|---|
| §1.1 Executive & Standard User | `US01–US07`, `US10–US12`, `US19–US23`, `US31–US37`, `US39`, `US60`, `US62`, `US67` | 26 | Bao phủ Copilot, Search, Dashboard, Risk, Upload, Shift Report, OTP. |
| §1.2 Department Manager | `US63`, `US64` | 2 | Tập trung review Shift Report và Daily Consolidation; vai trò hơi mỏng so với BR-04 (chưa tách rõ story soạn SOP draft của Dept Manager). |
| §1.3 System & Knowledge Administrator | `US08–US09`, `US13–US14`, `US17–US18`, `US29–US30`, `US38`, `US40–US44`, `US61`, `US65–US66`, `US68–US69` | 19 | Bao phủ RBAC Matrix, Approval Queue, Knowledge Editor, SOP, AEGIS Workstations/Kill Switch, Audit Log, LLMOps. |
| §1.4 Research Team (Technical/AI) | `US15–US16`, `US24–US28`, `US45–US55` | 18 | Thực chất là Technical Enabler & Research Tasks (ETL, Synthetic Linking, Fine-tuning, Benchmark), hợp lý cho Capstone nghiên cứu nhưng nhiều story quá lớn. |
| §1.5 Project Management & DoD | `US56–US59` | 4 | Tách riêng tốt theo khuyến nghị Scrum/INVEST. |
| **Tổng cộng** | **`US01–US69`** | **69** | Khớp 100% với Product Backlog DOCX (69 US) và SRS Appendix B, nhưng **lệch 9 US so với Product Backlog XLSX** (chỉ có 60 US). |

---

## 3. Structure & Format Quality

- **Điểm mạnh:** 68/69 story tuân thủ cột `As a/an | I want to... | so that... | Acceptance Criteria`, có chú thích Module, Sprint và Backlog ID cuối mỗi AC.
- **Lỗi cấu trúc nghiêm trọng:**
  1. **`US68` (Table 55 R18):** Cột `"I want to..."` bị dán nguyên đoạn mô tả kỹ thuật *"The Read-Only Cypher Guard validates every AI-generated query using regex and lexical keyword analysis..."* thay vì mục tiêu người dùng (`"enforce a Read-Only Cypher Guard on all AI-generated Neo4j queries"`).
  2. **`US51` (Table 62 R52 — Ma trận truy vết):** Cột `Product Backlog Item(s)` bị dán đè cả đoạn văn `Evaluation Status (as of 23 Nov 2026)...` (45+ từ) làm hỏng cấu trúc bảng truy vết.
  3. **Thiếu cột độc lập** cho `SRS FR ID`, `Priority`, `Estimate`, `Dependencies` — hiện dồn tất cả metadata (`Module`, `Sprint`, `Backlog`, `Jira`) vào cuối ô `Acceptance Criteria`.

---

## 4. Actor & Value Alignment

- **4 vai trò hệ thống chuẩn (`it_admin`, `executive`, `department_manager`, `standard_user`)** được sử dụng nhất quán ở bản Ver1.2.
- **Sai lệch thực thể/giá trị:**
  - `US04`: Ví dụ câu hỏi `"Which vendor supplies..."` dùng thực thể `Vendor` vốn là `[PLANNED]` (chưa tồn tại trong Neo4j).
  - `US07`, `US14`, `US18`, `US25`, `US27`: Còn ghi 7 thực thể cũ (`Customer, Product, Order, Employee, Vendor, Contract, Clause`) thay vì 10 label thực tế (`SalesOrder`, `Company`, `Document`, `Clause`, `Department`, ...).
  - `US31` ("New User"): Mô tả người dùng tự đăng ký tài khoản, trong khi hệ thống thực tế không mở public self-registration.

---

## 5. INVEST Evaluation

| Nguyên tắc INVEST | Mức đạt | Phân tích & Bằng chứng cụ thể |
|---|---|---|
| **I — Independent** | Trung bình | Nhiều story phụ thuộc chặt nhưng không khai báo dependency (vd `US64` phụ thuộc `US62/US63/US50`; `US61` phụ thuộc `US60`; `US35` phụ thuộc `US33/US50`). |
| **N — Negotiable** | Khá | Phần lớn story nêu mục tiêu nghiệp vụ đủ mở; trừ `US68` bị khóa cứng vào mô tả implementation trong cột `"I want to..."`. |
| **V — Valuable** | Khá | Nhóm End-user (`US01–US44`, `US60–US69`) có giá trị rõ; `US56–US59` đã tách riêng thành PM deliverables. |
| **E — Estimable** | Trung bình | Các story `US60–US69` ước lượng tốt (3–8 SP), nhưng `US28` (6 PBIs, 2 Sprints) và `US47` (34 SP) quá mơ hồ phạm vi ở cấp story. |
| **S — Small** | **Yếu** | Nhiều story là Epic ngụy trang: `US28` gộp tới 6 PBI (`PB20, PB21, PB24, PB25, PB28, PB37`) trải dài Sprint 3–4; `US25` gộp 4 PBI (`PB08–PB10, PB19`); `US47` tương ứng `34 SP`; `US02/US19` trải dài Sprint 2–3. |
| **T — Testable** | Trung bình yếu | `US60–US69` kiểm thử tốt (`Given/When/Then`); nhưng `US01–US44` phần lớn thiếu ngưỡng đo và luồng lỗi (vd `US44`, `US14`, `US18`, `US48`, `US49` chỉ có 1–2 gạch đầu dòng). |

---

## 6. Acceptance Criteria Quality

- **Đạt chuẩn `Given/When/Then` (~16/69 stories ≈ 23.2%):** `US12`, `US31`, `US34`, `US35`, `US46`, `US50`, `US60–US69`.
- **Chưa đạt chuẩn (~53/69 stories ≈ 76.8%):** Chỉ dùng gạch đầu dòng mô tả tính năng, thiếu điều kiện đầu vào, đầu ra mong đợi và kịch bản lỗi (Negative / Edge cases).
- **AC không khả thi hoặc sai sự thật:**
  - `US35`: Cam kết Executive Briefing sinh trong `≤ 5.0 seconds` → thực tế local Ollama đo `23.025 s`.
  - `US50`: Cam kết trung bình `≤ 3.5 s per query` → vượt ngưỡng trên phần cứng local khi gọi LLM sinh câu dài.
  - `US44`: Yêu cầu màn hình LLMOps theo dõi Kaggle GPU & HF checkpoints → không có UI trong `#admin`.
  - `US69`: Ghi ngưỡng heartbeat cấu hình tới `120 s` (lệch với SRS `UC.07` `30 s`).

---

## 7. Business Rules & Exception Handling Coverage

- `US60–US69` xử lý ngoại lệ tốt (SHA-256 duplicate, 403 Forbidden, `401 CONCURRENT_LOGIN_KICKED`, OTP hết hạn/sai 3 lần, fallback khi Ollama timeout `> 30 s`, Kill Switch `≤ 3 s`).
- `US01–US55` thiếu hầu hết exception flows (mất kết nối Neo4j/Qdrant, file PDF hỏng/rỗng, từ khóa `< 2` ký tự, phân trang dữ liệu lớn, khóa tài khoản khi sai mật khẩu).
- `US57` AC1 vẫn nhắc *"including the AI-assisted independent reviewer assessment in the Proposal"* dù mục này đã bị gỡ bỏ ở Proposal Ver1.2.

---

## 8. SRS Coverage Analysis

- **Truy vết chiều SRS → US:** SRS Appendix B ánh xạ toàn bộ 62 FR sang 69 US (100% về mặt bảng SRS).
- **Truy vết chiều US → SRS:** **0 / 69 stories (0%)** có mã `FR` trong tài liệu User Stories! Khi giảng viên đọc riêng file `UserStory_Ver1.2.docx`, hoàn toàn không biết mỗi Story hiện thực yêu cầu `FR` nào trong SRS.

---

## 9. Traceability to Product Backlog & Jira

- **US → Product Backlog DOCX:** 69 / 69 US (100%) được ánh xạ sang `PB01–PB76` (còn `PB77–PB79` là QA Enablers không có US — chấp nhận được và đã ghi chú rõ).
- **US → Product Backlog XLSX:** **MẤT 9 USER STORIES** (`US30, US33, US34, US35, US41, US42, US44, US64, US66`) không xuất hiện dưới dạng ID tách biệt trong file Excel (do lỗi gộp chuỗi/mất dòng khi xuất bảng)!
- **Jira Traceability:** Khoảng 35+ stories vẫn để `"Jira ID pending"` dù ngày tài liệu là `23 Nov 2026` (gần cuối Sprint 4).

---

## 10. Alignment with Source Code & Live Verification

| Nhóm User Stories | Trạng thái Live | Bằng chứng kiểm chứng |
|---|---|---|
| `US01, US66, US67` (Auth, Single Session, Email OTP) | **VERIFIED** | Login JWT `200`, Session A bị kick `401 CONCURRENT_LOGIN_KICKED` (`36.5 ms`), Forgot Password anti-enum `200` (`23.5 ms`), UI 3-step OTP hoạt động. |
| `US31` (Self-Registration) | **NOT IMPLEMENTED** | Không có route `/api/v1/auth/register` trong 164 routes OpenAPI và không có màn hình đăng ký công khai. |
| `US65, US13, US17` (2D RBAC, Users, Audit Log) | **VERIFIED (với lỗ hổng auth)** | `#admin` có đủ tab RBAC Matrix, Users (4 tài khoản live), Audit Logs (`200 OK`); nhưng 4 endpoint khác rò rỉ dữ liệu không cần JWT. |
| `US60, US61` (Staff Upload & Approval Queue) | **VERIFIED** | `#documents` có `Tài liệu gửi duyệt của tôi`, `#admin` có `Phê duyệt Tài liệu`, API `/api/v1/admin/upload-approvals` trả `200 OK`. |
| `US62, US63, US64` (Shift Reports & Consolidation) | **VERIFIED (lệch URI/DB)** | UI `#reports` có mode `Báo Cáo Cấp Phòng Ban`, API `/shift-reports/mine` trả `200`, `test_department_report.py` pass; nhưng `GET /shift-reports` trả `405` và bảng `shift_daily_summaries` chưa tồn tại. |
| `US02–US07, US20–US22, US68` (Copilot, Graph, Search, Cypher Guard) | **VERIFIED** | `#copilot`, `#knowledge` (`55,342` nodes), `#documents` (`604` docs), `/api/search/multifacet` (`200`), Cypher Guard chặn `DETACH DELETE` (`400`, `26.5 ms`). |
| `US32–US35, US23` (Home, Executive KPIs, Risks, Briefing) | **PARTIAL / BUG** | `#home` và `#risk` (22 cảnh báo) chạy tốt; **nhưng `#executive` lỗi hiển thị `$0 / 0`** ở 2 KPI đầu; `#reports` còn nút `Xuất Word`/`Xuất PDF` ngoài phạm vi; Briefing mất `23.025 s` (> `5.0 s`). |
| `US41, US69` (AEGIS Workstations & Kill Switch) | **PARTIAL / BUG** | Tab UI tồn tại & `/status` trả `200`; **nhưng `GET /api/v1/workstations` trả `500 Internal Server Error`** và 7 test trong `test_pb56_workstations.py` fail/error. |
| `US44` (LLMOps & Cost Dashboard) | **PARTIAL / NO UI** | API `GET /api/llmops` trả `200 OK`, nhưng **không có tab UI** trong `#admin`. |

---

## 11. Detailed Scoring Table (User Stories — 100 Points)

| # | Tiêu chí đánh giá | Trọng số | Điểm đạt | Ghi chú khấu trừ chính |
|---|---|---|---|---|
| 1 | User Story Structure | 15 | **11.5** | `US68` dán nhầm đoạn tech spec vào cột `"I want to..."`; `US51` lỗi bảng §1.6; thiếu cột metadata riêng. |
| 2 | Actor & Business Value | 10 | **7.5** | `US04` dùng `Vendor` (`[PLANNED]`); 5 story dùng schema 7 thực thể cũ; `US31` lệch thực tế. |
| 3 | INVEST Quality | 15 | **9.5** | `US28` (6 PBIs), `US25` (4 PBIs), `US47` (34 SP) vi phạm Small; thiếu khai báo dependency; `US57` lạc hậu. |
| 4 | Acceptance Criteria Quality | 25 | **14.5** | 76.8% story chưa dùng `Given/When/Then`; `US35`/`US50` SLA sai thực tế; `US44` không có UI. |
| 5 | Business Rules & Exceptions | 10 | **6.5** | `US01–US55` thiếu negative/exception flows; lệch ngưỡng heartbeat/lockout/OTP với SRS. |
| 6 | Requirement Coverage | 15 | **11.0** | Đủ 69 US nhưng **0 mã `FR`** liên kết ngược về SRS. |
| 7 | ID & Traceability | 10 | **5.5** | Không có cột `FR`; bìa copy-paste `Proposal Review Panel`; dẫn tên file `*_Final.docx`; 35+ `Jira ID pending`. |
| | **TỔNG ĐIỂM TÀI LIỆU USER STORIES** | **100** | **66.0** | **FAIL — CẦN CHỈNH SỬA LỚN** |

---

## 12. Verdict & Recommendations

- **Kết luận User Stories:** **KHÔNG ĐẠT (66.0/100 — Major Revision Required).**
- **Hành động bắt buộc:**
  1. Thêm cột `SRS FR ID(s)` vào toàn bộ bảng User Story và Ma trận §1.6 để khép kín truy vết 2 chiều `SRS ↔ US ↔ PB`.
  2. Sửa ngay 2 lỗi dán nhầm ở `US68` (cột `"I want to..."`) và `US51` (cột `PB` trong §1.6), sửa trang bìa và cập nhật toàn bộ tham chiếu `*_Final.docx` → `*_Ver1.2.docx`.
  3. Chuyển các story lớn (`US28`, `US25`, `US47`) hoặc chuẩn hóa AC theo `Given/When/Then` (tối thiểu cho toàn bộ story Priority 1/2), cập nhật schema 10 thực thể, gỡ `Vendor` khỏi `US04`, gỡ câu reviewer assessment khỏi `US57`, và đồng bộ thực tế `US31` (admin-provisioned), `US35/US50` (latency thực tế), `US44` (API-only hoặc bổ sung UI).
