# SPRINT BACKLOG EVALUATION REPORT — GRAPHMIND (C1SE18)

**Ngày đánh giá:** 28/11/2026  
**Đối tượng đánh giá:** 04 tài liệu Sprint Backlog trong `final_document/10. SPRINT BACKLOG/`:
- `C1SE18_Sprint1_GraphMind_Final.xlsx`
- `C1SE18_Sprint2_GraphMind_Final.xlsx`
- `C1SE18_Sprint3_GraphMind_Final.xlsx`
- `C1SE18_Sprint4_GraphMind_Final.xlsx`

**Tài liệu đối chiếu:** `C1SE18_Proposal_GraphMind_Ver1.2.docx`, `C1SE18_ProjectPlan_GraphMind_Ver1.2.docx`, `C1SE18_SRS_GraphMind_Ver1.2.docx`, `C1SE18_UserStory_GraphMind_Ver1.2.docx`, `C1SE18_ProductBacklog_GraphMind_Ver1.2.docx`, `C1SE18_PRODUCT BACKLOG_GraphMind_ver1.2.xlsx`, `C1SE18_DatabaseDesign_GraphMind_Ver1.2.docx`, `C1SE18_Architecture_GraphMind_Ver1.2.docx`, `9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0.xlsx`, và Source Code + Runtime thực tế.

---

## 1. Executive Summary

Dự án **GraphMind (C1SE18)** đã triển khai Source Code, cơ sở dữ liệu polyglot (PostgreSQL 18.4, Neo4j 5.18.0, Qdrant v1.8.2) và bộ kiểm thử tự động (Pytest, Playwright, Locust) ở mức **rất tốt** (5/5 phân hệ UI chính chạy sống PASS với `0` console errors và `0` failed requests). **Tuy nhiên, 04 tệp tài liệu Sprint Backlog hiện tại chưa đạt chuẩn nộp đồ án Capstone 1** nếu xét dưới góc độ Scrum Framework và kiểm toán tiến độ.

- **Điểm đề xuất (thang 100 tham khảo):** **`56.5 / 100`** — **CHƯA ĐẠT CHUẨN NỘP NGAY (NEEDS MAJOR REVISION)**.
- **4 lỗi nghiêm trọng (CRITICAL) cần sửa dứt điểm trước khi nộp:**
  1. **Ghi dữ liệu "Actual" cho các ngày tương lai trong Sprint 4 (`SB-001`):** Ngày kiểm toán là `28/11/2026` (trùng thời điểm tạo file), Project Plan ghi Milestone M4 là `In progress`, nhưng `Sprint4_Final.xlsx` đã điền sẵn số giờ thực tế giảm về `0` cho các ngày `29/11`, `30/11` và `01/12/2026` — kể cả cho 3 tài liệu đóng dự án chưa hề tồn tại (`Technical Report`, `AI Usage Disclosure Statement`, `Team Reflection & 360 Peer Evaluation`).
  2. **Đứt gãy truy vết với Product Backlog & User Stories (`SB-002`):** Không có cột `PBI ID`, `User Story ID`, `Story Points`, `Priority`, `Acceptance Criteria` hay `Task ID`. Chỉ **17/79 PB** được nhắc không chính thức trong tên task (**0 PB** ở Sprint 1), **0/69 US** được liên kết; **62/79 PB** bị đứt liên kết truy vết.
  3. **Mâu thuẫn lớn về tổng công số (Effort Reconciliation) (`SB-003`):** Tổng giờ của 4 Sprint Backlog là **`898.0h Estimate` / `967.0h Actual`**, chênh lệch **+188h (+26.5%)** và **+257h (+36.2%)** so với **`710 Calibrated Hours`** đã chốt trong `Project Plan Ver 1.2` và `Product Backlog Ver 1.2` mà không có bảng đối soát hay giải thích.
  4. **Thiếu hoàn toàn Sprint Goal, DoR, DoD và Dependencies (`SB-004`):** Không có `Sprint Goal` ở cả 4 workbook; không có `Definition of Ready`, `Definition of Done`, `Dependencies` và `Task Status` chuẩn.

---

## 2. Sprint Overview

| Sprint | Tệp tài liệu | Thời gian (theo Excel) | Số ngày lịch | Số Tasks | Estimate (hrs) | Actual (hrs) | Chênh lệch | Công thức Excel lỗi |
|---|---|---|---:|---:|---:|---:|---:|---:|
| Sprint 1 | `C1SE18_Sprint1_GraphMind_Final.xlsx` | `2026-09-01` → `2026-09-22` | 22 | 26 | 192.0 | 208.0 | +16.0 (+8.3%) | 0 |
| Sprint 2 | `C1SE18_Sprint2_GraphMind_Final.xlsx` | `2026-09-22` → `2026-10-20` | 29 | 36 | 250.0 | 269.0 | +19.0 (+7.6%) | 0 |
| Sprint 3 | `C1SE18_Sprint3_GraphMind_Final.xlsx` | `2026-10-20` → `2026-11-10` | 22 | 33 | 235.0 | 252.0 | +17.0 (+7.2%) | 0 |
| Sprint 4 | `C1SE18_Sprint4_GraphMind_Final.xlsx` | `2026-11-10` → `2026-12-01` | 22 | 30 | 221.0 | 238.0 | +17.0 (+7.7%) | 0 |
| **Tổng** | **4 workbooks (12 sheets)** | **`2026-09-01` → `2026-12-01`** | **92 (thực)** | **125** | **898.0** | **967.0** | **+69.0 (+7.7%)** | **0** |

*Cấu trúc mỗi workbook gồm 3 sheet: `Estimate`, `Actual`, `Chart` (2 biểu đồ trong `Actual`, 1 biểu đồ Burndown trong `Chart`).*

---

## 3. Sprint Goal Assessment

- **Hiện trạng:** Cả 4 workbook **không có dòng/ô nào ghi `Sprint Goal`**. Phần header (`R1:R5`) chỉ ghi `Project Name`, `Module Name (Sprint 1..4)`, `Development Team (C1SE18)`, `Start Date`, `End Date`.
- **Đánh giá:** Vi phạm cốt lõi của Scrum Guide (Sprint Goal là cam kết duy nhất của Sprint Backlog giúp nhóm định hướng giá trị nghiệp vụ thay vì chỉ chạy danh sách task kỹ thuật). Dù `Project Plan Ver 1.2` có mô tả phạm vi từng Sprint (Bảng Milestones M1–M4), nội dung này không được đưa vào các file Sprint Backlog.

---

## 4. Product Backlog Items Assessment

- **Đối chiếu với `C1SE18_PRODUCT BACKLOG_GraphMind_ver1.2.xlsx` (79 PBs: 78 MVP + 1 Stretch; 877 SP):**
  - Sprint 1: `Product Backlog` phân bổ **9 PBs (97 SP)** → `Sprint1_Final.xlsx` tham chiếu **`0` PB ID**.
  - Sprint 2: `Product Backlog` phân bổ **20 PBs (233 SP)** → `Sprint2_Final.xlsx` chỉ nhắc **3 PB ID** (`PB13, PB14, PB73`).
  - Sprint 3: `Product Backlog` phân bổ **23 PBs (269 SP)** → `Sprint3_Final.xlsx` chỉ nhắc **5 PB ID** (`PB52, PB68, PB69, PB70, PB72`).
  - Sprint 4: `Product Backlog` phân bổ **26 PBs (278 SP)** → `Sprint4_Final.xlsx` chỉ nhắc **9 PB ID** (`PB29, PB30, PB37, PB56, PB57, PB58, PB62, PB65, PB76`).
- **Kết quả:** **62/79 PB** không có mã liên kết trong Sprint Backlog; **0/69 User Stories** (`US01`–`US69`) xuất hiện trong bất kỳ file nào. Không thể kiểm chứng ngay từ Sprint Backlog liệu toàn bộ PBI mức độ ưu tiên `Must Have` của từng Sprint đã được chọn đủ hay chưa.

---

## 5. Task Breakdown Assessment

- **Điểm mạnh:** 125 tasks được chia theo luồng công việc rõ ràng (Planning/Docs → Design UI → Coding `[Front-end]/[Back-end]/[Research]/[Infra]` → Testing & Fix Bug → Release), phản ánh đúng kiến trúc đa tầng của GraphMind.
- **Điểm yếu:**
  - **Thiếu `Task ID`:** Cột A để trống toàn bộ từ dòng 16 trở đi; không thể tham chiếu mã task trong báo cáo lỗi, commit hay biên bản Daily Scrum.
  - **Thiếu mô tả đầu ra (`Deliverable`) và trạng thái (`Status`):** Không có cột `Description`, `Deliverable`, `Acceptance Criteria`, `Status`. Nhãn `On Time / Late / Early / Unfinished` ở cột G/H hàng 9–12 chỉ là chú giải màu ô.
  - **Gom nhiều tác vụ vào `All member`:** Các task 5–12h (`Daily Scrum & PR Cross-Review`, `Bug Fix & Retest`, `End-to-End Test Cases`, `Team Reflection & Demo Handover`) gán chung `All member` và chia đều 1/5 bằng công thức, làm mờ trách nhiệm cá nhân.
  - **Lỗi cấu trúc bảng Excel (`XA008`):** 108 vùng merged cells (`B:C`) trong vùng dữ liệu task (`Estimate` & `Actual`), gây khó lọc (Filter), sắp xếp (Sort) hoặc tự động tổng hợp dữ liệu.

---

## 6. Estimation Assessment

- **Không có Story Points:** Sprint Backlog chỉ dùng đơn vị `Hours` (Estimate & Actual), không liên kết với `877 Story Points` trong Product Backlog.
- **Mâu thuẫn tổng giờ (898h / 967h vs 710h):**
  - `Project Plan Ver 1.2` và `Product Backlog Ver 1.2` ghi rõ tổng nỗ lực hiệu chuẩn là **`710 Calibrated Hours`**.
  - 4 Sprint Backlog cộng lại là **`898h Estimate`** (+26.5%) và **`967h Actual`** (+36.2%). Chưa có cột tách `Non-PBI Overhead` (ceremonies, docs, review) để đối soát về `710h`.
- **Tính đồng nhất bất thường của tỷ lệ vượt giờ:** Cả 4 Sprint đều có tỷ lệ vượt giờ gần như giống hệt nhau (`+8.3%`, `+7.6%`, `+7.2%`, `+7.7%`), và đường Burndown `Actual` ở cả 4 Sprint đều giảm đều đặn mỗi ngày (kể cả Thứ 7, Chủ Nhật) rồi về đúng `0` vào đúng ngày cuối Sprint. Kết hợp với việc **Sprint 4 ghi sẵn giờ `Actual` cho tương lai (`29/11`–`01/12/2026`)**, dấu hiệu **điền số liệu hậu kiểm/giả lập (synthetic burndown)** rất rõ ràng.

---

## 7. Team Capacity and Workload

| Member | Vai trò (theo Project Plan) | Direct Tasks (4 Sprints) | Estimate (hrs) | Actual (hrs) | Tỷ trọng Actual | Đánh giá |
|---|---|---:|---:|---:|---:|---|
| **Anh, Tran Thi Ngoc** (`Ngoc Anh`) | Team Leader / SM / FE Lead | 23 | 174.8 | 181.2 | 18.7% | Cân bằng tổng thể; hơi thấp ở Sprint 1 (15.7%) |
| **Minh, Huynh Ngoc** (`Ngoc Minh`) | Data / AI & BE Developer | 24 | 192.8 | 213.2 | 22.0% | Khối lượng cao nhất; gánh phần Research/Benchmark |
| **Anh, Ha Hoang** (`Hoang Anh`) | Backend / Fullstack Developer | 23 | 196.8 | 211.2 | 21.8% | **Quá tải cục bộ ở Sprint 1 (25.8%) & Sprint 3 (26.4%)** |
| **Vu, Tran Viet Anh** (`Anh Vu`) | Backend / Security / DevOps | 22 | 174.8 | 189.2 | 19.6% | Cân bằng (15.7%–21.7%) |
| **Bao, Phan Anh** (`Anh Bao`) | FE / QA / AEGIS Agent | 17 | 158.8 | 172.2 | 17.8% | Thấp nhất tổng thể; **thấp cục bộ ở Sprint 3 (14.1%)** |
| **TỔNG** | **5 thành viên** | **109 (+16 All member)** | **898.0** | **967.0** | **100.0%** | **Không có số liệu Available Capacity (hrs/tuần) để đối chiếu — UNVERIFIED** |

---

## 8. Timeline and Dependencies

- **Trùng ngày giao chuyển Sprint:** `2026-09-22` (S1 End = S2 Start), `2026-10-20` (S2 End = S3 Start), `2026-11-10` (S3 End = S4 Start) — ghi nhận giờ làm việc ở cả hai Sprint trong cùng một ngày.
- **Không có ngày nghỉ cuối tuần:** Lịch đốt giờ chạy liên tục 7 ngày/tuần suốt 92 ngày (`01/09` → `01/12/2026`).
- **Thiếu hoàn toàn cột `Dependencies`:** Không khai báo phụ thuộc kỹ thuật (ví dụ: DB Schema → Backend API → Frontend Integration → E2E Testing), dù thứ tự ngày bắt đầu đốt giờ có phản ánh phần nào trình tự tuần tự.

---

## 9. Definition of Ready (DoR)

- **Hiện trạng:** Không có mục hoặc checklist DoR trong cả 4 Sprint Backlog.
- **Đánh giá thực tế:** Ở mức PBI trong `Product Backlog Ver 1.2` và `User Story Ver 1.2`, nhóm đã có Acceptance Criteria và Priority; tuy nhiên do không liên kết `PBxx`/`USxx` vào Sprint Backlog nên không thể xác minh điều kiện sẵn sàng của từng task trước khi kéo vào Sprint.

---

## 10. Definition of Done (DoD)

- **Hiện trạng:** Hoàn toàn thiếu DoD trong cả 4 Sprint Backlog.
- **Hậu quả thực tế:** Nhiều task ở Sprint 4 (như `Technical Report`, `AI Usage Disclosure Statement`, `Team Reflection & 360 Peer Evaluation`) được đánh dấu đốt hết về `0h` vào `01/12/2026` trong khi **file đầu ra chưa hề tồn tại** — minh chứng rõ việc đánh đồng "hết giờ dự kiến" với "Done".

---

## 11. Testing and Quality Activities

- **Điểm mạnh rất đáng ghi nhận:**
  - Tỷ trọng giờ cho Testing, Integration, Locust Load Test và Bug Fix chiếm ~25–30% tổng giờ ở cả 4 Sprint.
  - Bằng chứng kiểm thử thực tế phong phú: `9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0.xlsx`, `tests/sprint1..4/reports/` (Pytest HTML, Playwright UI HTML, Locust 150 VU HTML/CSV), và `backend/app/tests/unit/` đạt **`123 passed, 6 skipped, 0 failed`**.
- **Điểm cần bổ sung:** Thiếu file `Test Plan` và `Test Summary / Bug Report` chính thức trong `final_document/` (trùng với 2 task đã đánh dấu hoàn thành ở Sprint 1 và Sprint 4).

---

## 12. Documentation Review

- **Ưu điểm:** Không có lỗi công thức Excel (`0` `#REF!`/`#DIV/0!`/`#VALUE!`); có 3 sheet chuẩn (`Estimate`, `Actual`, `Chart`) và biểu đồ Burndown trực quan.
- **Nhược điểm:** Thiếu trang bìa/thông tin phiên bản (`Version`, `Revision History`); 108 merged cells (`XA008`) trên mỗi file; để sót file tham khảo của nhóm khác (`C2SE.27_*SmartMealVN*`) trong thư mục gốc repo và `9. TEST CASE/`.

---

## 13–16. Cross-Document Consistency (PB, US, SRS, Project Plan)

| Đối chiếu | Mức độ nhất quán | Sai lệch chính đã phát hiện |
|---|---|---|
| **Sprint Backlog ↔ Product Backlog (`ver1.2.xlsx`)** | **Thấp (35%)** | Chỉ 17/79 PB được nhắc không chính thức; 62/79 PB không có liên kết; không có Story Points; lệch tổng giờ (898h/967h vs 710h). |
| **Sprint Backlog ↔ User Stories (`Ver1.2.docx`)** | **Rất thấp (0% ID)** | 0/69 `US01`–`US69` được tham chiếu trong 4 file Sprint Backlog. |
| **Sprint Backlog ↔ SRS (`Ver1.2.docx`)** | **Trung bình (65% nội dung, 0% ID)** | Nội dung chức năng bám sát 6 module SRS, nhưng không có mã `FRxx`/`UCxx`/`BRxx` nào để truy vết. |
| **Sprint Backlog ↔ Project Plan (`Ver1.2.docx`)** | **Trung bình-Khá (70%)** | Khớp mốc ngày Start/End và 5 thành viên; **nhưng mâu thuẫn tổng giờ (898h/967h vs 710h)** và **mâu thuẫn trạng thái Sprint 4** (Project Plan ghi M4 `In progress`, Sprint 4 Excel ghi `Actual = 0` đến `01/12/2026`). |

---

## 17. Source Code Verification (Live Evidence)

- **Backend (`FastAPI` + `uvicorn`, port `5000`):** Khởi chạy thành công, `GET /api/health` trả `200 OK` (`status: nominal`), `164` OpenAPI routes, kết nối live PostgreSQL `18.4` (`graph-mind`, 14 bảng MVP), Neo4j `5.18.0` (`56,139` nodes, `164,141` rels, 2 full-text indexes `ONLINE`), Qdrant `v1.8.2` (`58,630` + `26,129` points, payload indexes đầy đủ).
- **Frontend (`React` + `Vite`, port `5173`):** Kiểm chứng trực tiếp qua Chrome DevTools trên **5/5 màn hình đại diện Sprint 1–4** (`#copilot`, `#knowledge`, `#reports`, `#executive`, `#admin`) → **5/5 PASS**, **`0` console errors**, **`0` failed network requests** (`145/145` HTTP `200`/`302`/`304`).
- **Research & Testing Artifacts:** `research/data/benchmark/benchmark_100.json`, `results_summary.json`, `train_dataset.json`, `05_finetuning_kaggle_unsloth.ipynb`, `Qwen2.5-7B-Instruct.Q4_K_M.gguf`, `perf-tests/locustfile.py`, `tests/sprint1..4/reports/` đều **tồn tại thực tế**.
- **Chưa tồn tại (Gap):** `Technical Report`, `AI Usage Disclosure Statement`, `Team Reflection & 360 Peer Evaluation`, `Test Plan Document`, `Test Summary / Bug Report Document` trong `final_document/`.

---

## 18. Score Breakdown (Thang 100 tham khảo)

| Tiêu chí | Tối đa | Điểm đề xuất | Lý do ngắn gọn |
|---|---:|---:|---|
| Sprint Information and Sprint Goal | 10 | **4.5** | Thiếu Sprint Goal ở cả 4 file, thiếu Version/Revision History, trùng ngày ranh giới Sprint. |
| PBI Selection and Alignment | 15 | **6.5** | Thiếu cột PBI/US/SP/Priority/AC; 62/79 PB & 69/69 US không có liên kết ID. |
| Task Breakdown and Completeness | 20 | **13.5** | Phân rã 125 task theo FE/BE/Research/Test tốt, nhưng thiếu Task ID, Description, Deliverable, Status và dùng nhiều merged cells. |
| Estimation and Team Capacity | 15 | **8.0** | Công thức Excel sạch, tổng 4 Sprint cân bằng, nhưng lệch 898h/967h vs 710h, Sprint 4 có số liệu Actual tương lai, lệch tải cục bộ 1.87x ở Sprint 3, thiếu Available Capacity. |
| Timeline and Dependencies | 10 | **5.5** | Có Burndown hàng ngày nhưng thiếu Dependencies, trùng ngày giao Sprint, làm việc liên tục cả cuối tuần, dữ liệu tương lai ở Sprint 4. |
| Definition of Ready and Definition of Done | 10 | **2.5** | Thiếu hoàn toàn DoR và DoD trong cả 4 Sprint Backlog. |
| Testing and Quality Activities | 10 | **8.5** | Tỷ trọng Test tốt + bằng chứng Pytest/Playwright/Locust/Excel Test Case mạnh; chỉ thiếu file Test Plan & Test Summary trong `final_document/`. |
| Traceability and Actual Implementation | 10 | **7.5** | Source Code & Live Runtime rất tốt (5/5 views PASS), nhưng đứt truy vết ID và thiếu 3 tài liệu đóng dự án Sprint 4. |
| **TỔNG ĐIỂM** | **100** | **56.5 / 100** | **NEEDS MAJOR REVISION trước khi nộp Capstone 1** |

---

## 19. Recommendations & 20. Final Verdict

- **Kết luận cuối cùng:** **KHÔNG NÊN NỘP NGAY BẢN HIỆN TẠI.** Source Code và hệ thống thực tế của nhóm đủ sức đạt điểm rất cao (85–90+), nhưng 04 file Sprint Backlog hiện tại có những lỗ hổng hình thức và quản trị rất dễ bị giảng viên phản biện trừ nặng (đặc biệt là **số liệu Actual tương lai ở Sprint 4**, **thiếu Sprint Goal / DoD / PBI-US mapping**, và **lệch 188h–257h với Project Plan**).
- **Ưu tiên khắc phục ngay (Priority 1):**
  1. Bổ sung sheet `Overview & DoR-DoD` (hoặc vùng header chuẩn) chứa **Sprint Goal**, **Version**, **Team Capacity**, **DoR**, **DoD** cho cả 4 Sprint.
  2. Bổ sung các cột chuẩn cho bảng Task: `Task ID`, `PBI ID`, `US ID`, `Story Points`, `Dependencies`, `Status`, `Deliverable` — phủ đủ **78/78 MVP PBs** và **69/69 US**!
  3. Sửa ngay dữ liệu **Actual tương lai (`29/11`–`01/12/2026`)** trong `Sprint4_Final.xlsx` thành trạng thái trung thực (`In Progress` tính đến ngày nộp hoặc hoàn thiện đủ 3 tài liệu đóng dự án trước ngày chốt `01/12/2026`).
  4. Đối soát rõ tổng giờ `898h` vs `710h` (tách rõ `710h PBI Development` + `188h Scrum Ceremonies/Docs/QA Overhead`, hoặc cập nhật đồng bộ với Project Plan) và tách ngày giao chuyển giữa các Sprint (ví dụ S2 bắt đầu `23/09`, S3 bắt đầu `21/10`, S4 bắt đầu `11/11`).
