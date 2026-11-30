# TECHNICAL REQUIREMENTS IMPROVEMENT PLAN — GRAPHMIND (C1SE18)

**Audit Date:** 28/11/2026  
**Objective:** Đưa bộ 3 tài liệu kỹ thuật từ **62.9/100 (FAIL)** và Source Code từ **76.5/100 (CONDITIONAL PASS)** lên mức **≥ 85–90/100 (PASS)** trước ngày bảo vệ Capstone Project 1.

---

## Priority 1 — MUST FIX BEFORE DEFENSE (Blockers / Critical & High)

| # | Hạng mục hành động | Tài liệu / Module ảnh hưởng | Liên kết chéo (Cross-Doc Impact) | Tiêu chí hoàn thành (Verification Gate) |
|---|---|---|---|---|
| **P1-1** | **Khóa bảo mật JWT cho 4 endpoint rò rỉ dữ liệu & sửa Account Enumeration trên Login** | `backend/` (`graph`, `signals`, `file_watcher`, `auth.py`), `frontend/` (chặn poll trước login) | `SRS NFR-02, BR-02, UC.01`, `US01, US17` | Gọi không token vào `/api/graph/entities`, `/api/signals`, `/api/v1/sync/file-watcher/events`, `/stream` đều trả `401 Unauthorized`; login sai trả thông báo trung tính và thống nhất thời gian khóa (5p hoặc 15p) với SRS `UC.01` E4. |
| **P1-2** | **Sửa lỗi `500 Internal Server Error` ở `GET /api/v1/workstations` & sửa 9 pytest fail/error** | `backend/` (`pb56_workstations`, `test_pb56_workstations.py`, `test_document_duplicate.py`, `test_concurrent_login.py`) | `SRS FR14, FR62, Appendix B`, `US41, US69`, `PB56, PB76, PB63` | `GET /api/v1/workstations` trả `200 OK`; chạy lại toàn bộ 10 bộ pytest cốt lõi đạt **0 failed, 0 errors**. |
| **P1-3** | **Đối chiếu & viết lại 100% bảng API SRS §4.5 và URI trong §3.2 (`FR53–FR62`) theo `/openapi.json`** | `SRS Ver1.2` (§3.2, §4.5 Table 164) | Đồng bộ trực tiếp với FastAPI (`164` routes) & SAD | 100% URI, HTTP method và request field (`identifier` thay vì `email`) khớp `/openapi.json`; không còn URI nào trả `404`/`405`. |
| **P1-4** | **Đồng bộ tuyệt đối Product Backlog DOCX ↔ XLSX ↔ Project Plan Ver1.2** | `PB Ver1.2.docx`, `PB Ver1.2.xlsx` | `Project Plan Ver1.2 (710h)`, `UserStory Ver1.2 (69 US)` | Đổi cột XLSX từ `Estimate(Hours)` → `Story Points (SP)`; khôi phục đủ 69 US IDs sạch trong XLSX; điền bảng Sprint Summary R84–R88; thống nhất quy đổi effort khớp `710h` của Project Plan. |
| **P1-5** | **Khép kín truy vết 2 chiều `SRS ↔ US ↔ PB` & sửa các ô văn bản bị hỏng** | `SRS`, `UserStory`, `PB DOCX/XLSX` | Toàn bộ 62 FR, 69 US, 79 PB | Thêm cột `SRS FR ID(s)` vào toàn bộ bảng US và PB; sửa ô Priority `FR61`, cột `"I want to..."` của `US68`, 3 cột bị lặp của `PB75`, và ô `US51` trong Ma trận §1.6. |
| **P1-6** | **Sửa lỗi hiển thị `$0 / 0` trên `#executive` & gỡ mâu thuẫn phạm vi trên `#reports`** | `ExecutiveView.jsx`, `ReportsView.jsx` | `SRS FR41, FR44, UC.21`, `US33, US35`, `PB57, PB65` | `#executive` hiển thị đúng KPI thật khớp `#home`; gỡ nút `Xuất Word`/`Xuất PDF` (hoặc cập nhật scope đồng nhất) và xóa text tĩnh `"2FA Active"` / `"52.283 Nodes"`. |
| **P1-7** | **Chốt quyết định 2 tính năng lệch Code–Doc: `FR2` (Register) & `FR12` (LLMOps UI)** | `SRS`, `US31/US44`, `PB43/PB66`, (tùy chọn) `AdminView.jsx` | Cross-doc toàn bộ 3 tài liệu | Hoặc bổ sung tab LLMOps nhỏ đọc `/api/llmops` trong `#admin`, hoặc ghi rõ API-only; đồng bộ `FR2`/`US31`/`PB43` thành Admin-provisioned Onboarding (hoặc triển khai `/auth/register`). |
| **P1-8** | **Đóng toàn bộ 10 "Open points" trong `FR53–FR62` & hiệu chỉnh SLA `NFR-01` khả thi** | `SRS` (§3.2, §5.1, §4.6, `UC.25`), `US35/US50`, `PB §2.1` | Đồng bộ với kết quả đo live thực tế | Xóa toàn bộ "Open points" bằng 1 thông số chốt theo code; cập nhật SLA `NFR-01` tách riêng Cached Read vs Neo4j Aggregation vs Local Ollama LLM; sửa `UC.25` không trỏ tới bảng `shift_daily_summaries` chưa tồn tại và chuyển `departments` ra khỏi `[PLANNED]`. |

---

## Priority 2 — SHOULD IMPROVE (Quality & Scrum Maturity)

| # | Hạng mục hành động | Tài liệu / Module ảnh hưởng | Liên kết chéo | Kết quả kỳ vọng |
|---|---|---|---|---|
| **P2-1** | **Bổ sung DoR, DoD, cột `Dependencies` và cột `Status` cho Product Backlog** | `PB DOCX/XLSX` | `UserStory §1.5`, `Project Plan` | Backlog sẵn sàng thực thi Scrum, có critical path rõ ràng và trạng thái trung thực từng PBI. |
| **P2-2** | **Nâng cấp chất lượng `FR1–FR52` và chuẩn hóa AC `Given/When/Then` cho `US01–US55`** | `SRS §3.1`, `UserStory §1.1–1.4`, `PB Table 83` | QA Test Cases | Toàn bộ yêu cầu Priority 1 & 2 có đầu vào/đầu ra, điều kiện biên và luồng lỗi kiểm thử được. |
| **P2-3** | **Chia nhỏ 12 PBI cỡ `21–34 SP` & tách Epic ngụy trang (`US28`, `US25`, `US47`)** | `UserStory`, `PB DOCX/XLSX` | Sprint Backlog §6 | Không còn PBI đơn lẻ `> 13 SP` chưa có sub-task breakdown. |
| **P2-4** | **Chuẩn hóa Metadata, Trang bìa, Tên file & Tham chiếu Ver1.2** | Cả 3 tài liệu (`SRS`, `US`, `PB`) | `Proposal Ver1.2`, `Project Plan Ver1.2` | Đổi tên `C1SE18_SRS_GraphMind_Ver1.2.docx` (bỏ `(1)`); sửa `C1S E18`, xóa `Proposal Review Panel Representative`, thống nhất `PhD. Tran Kim Sanh`, đổi `*_Final.docx` → `*_Ver1.2.docx`, sửa `perf-tests/locustfile.py` ở PB §2.1, xóa câu reviewer assessment ở `US57`/`PB61`. |
| **P2-5** | **Đồng bộ Ontology 10 labels & Table 112 (Data Access Matrix)** | `SRS` (Table 112, Appendix A), `US04/07/14/18/25/27` | Neo4j live schema | Không còn nhắc `Vendor` (chưa triển khai) hay schema 7 thực thể cũ; Table 112 khớp `FR43`/`US23`. |
| **P2-6** | **Khắc phục Accessibility (WCAG 2.1 AA) trên form Login & bỏ `cdn.tailwindcss.com`** | `frontend/` (`LoginPage.jsx`, `index.html`) | `SRS NFR-05` | 0 lỗi a11y trên Chrome DevTools và bundle Tailwind local khi build Vite. |

---

## Priority 3 — OPTIONAL POLISH (Nice to Have)

| # | Hạng mục hành động | Tài liệu / Module ảnh hưởng | Ghi chú |
|---|---|---|---|
| **P3-1** | Xóa câu placeholder §6.6 trong SRS và cập nhật snapshot số node Neo4j (`56,139` nodes, `164,141` rels). | `SRS` (§4.6, §6.6) | Tăng độ chỉn chu khi hội đồng đối chiếu trực tiếp Neo4j Browser. |
| **P3-2** | Điền đủ Jira ID thay cho `"Jira ID pending"` và bổ sung story soạn SOP Draft cho Department Manager (`BR-04`). | `UserStory`, `PB DOCX/XLSX` | Hoàn thiện truy vết quản trị dự án cuối Sprint 4. |
| **P3-3** | Tối ưu hiệu năng truy vấn Neo4j cho `/api/v1/dashboard/kpis` (`1,023ms`), `/risk-alerts` (`1,361ms`) và `/search/multifacet` (`974ms`) bằng caching/index. | `backend/` | Đưa độ trễ đọc thực tế tiệm cận ngưỡng `< 500 ms` của `NFR-01`. |
