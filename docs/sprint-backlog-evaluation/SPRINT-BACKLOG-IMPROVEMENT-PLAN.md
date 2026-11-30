# SPRINT BACKLOG IMPROVEMENT PLAN — GRAPHMIND (C1SE18)

Kế hoạch khắc phục được phân theo 3 mức ưu tiên. Không tự mở rộng Sprint Scope; chỉ chuẩn hóa lại cấu trúc, số liệu và truy vết của 04 tệp `C1SE18_Sprint1..4_GraphMind_Final.xlsx` để đạt chuẩn phản biện Capstone 1 (`≥ 90/100`).

---

## Priority 1 — Must Fix (Bắt buộc sửa trước khi nộp)

### P1.1. Sửa dữ liệu "Actual" tương lai trong Sprint 4 (`SB-001`)
1. **Vị trí:** `C1SE18_Sprint4_GraphMind_Final.xlsx` → Sheet `Actual` (`X16:AA50`) & Sheet `Chart` (`B24:B26`).
2. **Nội dung hiện tại:** Điền sẵn `Actual` cho `2026-11-29 (17h)`, `2026-11-30 (7h)`, `2026-12-01 (0h)` dù ngày hiện tại là `2026-11-28` và 3 tài liệu đóng dự án chưa hoàn thành.
3. **Vấn đề & Lý do:** Vi phạm tính trung thực dữ liệu kiểm toán tiến độ (fabricated actuals) và mâu thuẫn với `Project Plan Table 14` (`M4: In progress`).
4. **Đề xuất thay thế:** Để trống (hoặc `N/A`) cột `Actual` cho các ngày sau ngày chốt nộp báo cáo (`2026-11-28`), giữ nguyên `Remaining = 28h` cho các task chưa đóng (`R46`, `R47`, `R48`, `R49`) với trạng thái `In Progress`; chỉ đóng về `0h` khi thực sự đã hoàn thiện đủ 3 tài liệu đóng dự án vào `01/12/2026`.
5. **Kết quả mong đợi:** 100% thống nhất với trạng thái thực tế và Project Plan.

### P1.2. Bổ sung `Sprint Goal`, `DoR`, `DoD` và `Team Capacity` cho cả 4 Sprint (`SB-004`, `SB-008`)
1. **Vị trí:** `Sprint1..4_Final.xlsx` → Thêm vùng header chuẩn hoặc sheet `Overview_DoR_DoD`.
2. **Nội dung hiện tại:** Chỉ có 5 dòng metadata (`Project Name`, `Module Name`, `Team`, `Start Date`, `End Date`), không có `Sprint Goal`, `DoR`, `DoD`, `Capacity`.
3. **Đề xuất bổ sung:**
   - **Sprint 1 Goal:** *"Thiết lập kiến trúc Polyglot (PG/Neo4j/Qdrant), xác thực JWT + Single Active Session, pipeline ETL AdventureWorks/CUAD với SHA-256 Guard và bộ dữ liệu 509 cặp ChatML Q&A."*
   - **Sprint 2 Goal:** *"Hoàn thiện Knowledge Base, File Watcher API, tải lên tài liệu có SHA-256 Guard, Dynamic RBAC Matrix, Email OTP, giao diện AI Copilot + Graph Viewer và checkpoint LoRA đầu tiên."*
   - **Sprint 3 Goal:** *"Triển khai Hybrid Query Engine (RRF k=60), Read-Only Cypher Guard (10 từ khóa), Ollama GGUF Q4_K_M + Fallback, hàng đợi phê duyệt tài liệu, Shift Reports, SOP Editor và AEGIS Sync API."*
   - **Sprint 4 Goal:** *"Hoàn thiện Executive Dashboard + Smart Risk Center, AEGIS Kill Switch (PB56), LLMOps Telemetry, đánh giá 100 câu hỏi Benchmark trên 3 baselines, kiểm thử tải Locust 150 VU và bàn giao tài liệu đóng dự án."*
   - **DoR & DoD Checklist:** 5 tiêu chí DoR (mô tả rõ, có PB/US ID, có AC, có Estimate, rõ Dependencies) và 6 tiêu chí DoD (Code merged, PR reviewed, Unit/Integration Test passed, AC verified, không có Blocker/Critical bug, tài liệu/deliverable đã tồn tại).
   - **Team Capacity:** Bảng giờ khả dụng/tuần của 5 thành viên (ví dụ 15–18h/tuần × số tuần Sprint) đối chiếu trực tiếp với tổng giờ phân bổ.
4. **Kết quả mong đợi:** Đạt 100% chuẩn Scrum Framework.

### P1.3. Bổ sung cột truy vết `Task ID`, `PBI ID`, `US ID`, `Story Points`, `Dependencies`, `Status`, `Deliverable` (`SB-002`, `SB-007`, `SB-009`)
1. **Vị trí:** `Sprint1..4_Final.xlsx` → Sheet `Estimate` & `Actual`, bảng task từ dòng 15 trở đi.
2. **Nội dung hiện tại:** Cột A trống; chỉ có `Task Name`, `Responsible Member`, `Estimate/Actual (hrs)` và dải ngày. 62/79 PB và 69/69 US không có liên kết ID.
3. **Đề xuất bổ sung:** Chuẩn hóa cột bảng task: `Task ID (S1-T01..)` | `PBI ID (PB01..PB78)` | `US ID (US01..US69)` | `Story Points` | `Task Name` | `Responsible Member` | `Dependencies` | `Status` | `Deliverable` | `Estimate/Actual (hrs)` | `[Daily Burndown]`. Ánh xạ đủ **78/78 MVP PBs** (giữ nguyên 1 Stretch PB ngoài Sprint).
4. **Kết quả mong đợi:** Đóng 100% chuỗi truy vết `SRS -> US -> PB -> Sprint Backlog -> Code -> Test`.

### P1.4. Đối soát tổng công số `898h / 967h` vs `710 Calibrated Hours` (`SB-003`)
1. **Vị trí:** `Sprint1..4_Final.xlsx` (bảng tổng hợp) và `C1SE18_PRODUCT BACKLOG_GraphMind_ver1.2.xlsx` (`Sprint Summary`).
2. **Nội dung hiện tại:** Tổng 4 Sprint Backlog là `898h Est / 967h Act`, trong khi Project Plan & Product Backlog chốt `710h`.
3. **Đề xuất thay thế:** Bổ sung 1 bảng đối soát ngắn (3 dòng) ngay dưới bảng Member Total:
   - `Direct PBI Engineering Effort`: **`710.0h`** (khớp 100% Project Plan & Product Backlog Ver 1.2)
   - `Scrum Ceremonies, Governance Docs & Release Overhead`: **`188.0h Est` / `257.0h Act`** (Planning, Daily Scrum, PR Review, Sprint Review/Retro, Progress/Closure Reports)
   - `Total Sprint Effort`: **`898.0h Est` / `967.0h Act`**
4. **Kết quả mong đợi:** Xóa bỏ hoàn toàn mâu thuẫn số liệu giữa Project Plan, Product Backlog và Sprint Backlog.

---

## Priority 2 — Should Improve (Nên cải thiện để đạt 90+/100)

1. **Tách ngày giao chuyển giữa các Sprint (`SB-006`):** Chỉnh ranh giới không trùng ngày: S1 (`01/09–21/09`), S2 (`22/09–19/10`), S3 (`20/10–09/11`), S4 (`10/11–01/12`).
2. **Hoàn thiện 3 tài liệu đóng dự án còn thiếu trong `final_document/` (`SB-005`):** `Technical Report`, `AI Usage Disclosure Statement`, `Team Reflection & 360 Peer Evaluation` (và đóng gói `Test Summary / Bug Report` từ `tests/sprint1..4/reports/`).
3. **Ghi chú cân bằng tải ở Sprint 1 & Sprint 3 (`SB-008`):** Giải thích lý do chênh lệch giờ cục bộ (`Hoang Anh` 26.4% vs `Anh Bao` 14.1% ở S3) hoặc chuyển bớt task hỗ trợ QA/Integration.

---

## Priority 3 — Optional (Tối ưu hình thức & vệ sinh repo)

1. **Bỏ merged cells `B:C` trong vùng dữ liệu task (`SB-011` / `XA008`):** Dùng 1 cột `Task Name` rộng hơn để hỗ trợ Filter/Sort sạch sẽ.
2. **Bổ sung `Version: 1.2` & `Revision History` (`SB-012`):** Đồng bộ tên phiên bản với toàn bộ bộ tài liệu `Ver1.2`.
3. **Dọn tệp mẫu nhóm khác (`SB-012`):** Xóa `C2SE.27_PRODUCT BACKLOG_SmartMealVN_ver1.0 (1).xlsx`, `C2SE.27_TEST PLAN_SmartMealVN_ver1.1 (1).docx`, và `9. TEST CASE/C2SE.27_TestCase_Sprint1..4_ver1.1.xlsx` khỏi kho nộp bài.
