# ROUND 2 SPRINT BACKLOG RE-EVALUATION — GRAPHMIND (C1SE18)

**Ngày kiểm chứng Vòng 2:** 28/11/2026  
**Công cụ kiểm chứng:** `excel-skill/scripts/analyze.py`, `openpyxl` assertion suite (`verify_sprint_round2.py`), đối chiếu chéo với `C1SE18_PRODUCT BACKLOG_GraphMind_ver1.2.xlsx` & `C1SE18_ProjectPlan_GraphMind_Ver1.2.docx`.

---

## 1. Tổng hợp Điểm số Vòng 1 → Vòng 2

| Tiêu chí | Tối đa | Vòng 1 | Vòng 2 | Chênh lệch | Bằng chứng Vòng 2 |
|---|---:|---:|---:|---:|---|
| 1. Sprint Information & Sprint Goal | 10 | 4.5 | **9.5** | **+5.0** | Đầy đủ `Sprint Goal` đo lường được, `Version Ver 1.2`, ngày giao chuyển không trùng (`09-01..09-21`, `09-22..10-19`, `10-20..11-09`, `11-10..12-01`). |
| 2. PBI Selection & Alignment | 15 | 6.5 | **14.5** | **+8.0** | Sheet `Selected PBIs` + cột `PBI ID`, `US ID`, `SP`, `Priority`, `Acceptance Criteria` phủ **78/78 MVP PBs (877 SP)** & **67/67 MVP User Stories** (100%). |
| 3. Task Breakdown & Completeness | 20 | 13.5 | **18.5** | **+5.0** | Đủ **125 unique `Task ID` (`S1-T01`..`S4-T30`)**, `Phase`, `Deliverable`, `Status`; **`0` merged cells** across all 20 sheets (`analyze.py: no issues found`). |
| 4. Estimation & Team Capacity | 15 | 8.0 | **13.5** | **+5.5** | Bảng đối soát công thức động **`710h Direct PBI + 188h Overhead = 898h Estimate`**; bảng `Team Capacity` + `Utilization %`; Sprint 4 chốt trung thực tính đến `2026-11-28` (`0` ô tương lai). |
| 5. Timeline & Dependencies | 10 | 5.5 | **9.0** | **+3.5** | Cột `Dependencies` theo `Task ID` cho cả 125 task; tách sạch 3 ngày giao chuyển Sprint; biểu đồ `LineChart` Burndown chuẩn `openpyxl`. |
| 6. Definition of Ready & Definition of Done | 10 | 2.5 | **9.5** | **+7.0** | Sheet `Overview & DoR-DoD` có đủ 5 tiêu chí DoR và 6 tiêu chí DoD; `DoD-6` của Sprint 4 ghi trung thực `Pending (3 Closure Docs)`. |
| 7. Testing & Quality Activities | 10 | 8.5 | **9.0** | **+0.5** | Gắn trực tiếp bằng chứng kiểm thử (`9. TEST CASE/`, `tests/sprint1..4/reports/`, `locust_sprint4.html`, `123` unit tests) vào cột `Deliverable`. |
| 8. Traceability & Actual Implementation | 10 | 7.5 | **8.5** | **+1.0** | 100% chuỗi truy vết `SRS -> US -> PB -> Sprint Task -> Deliverable`; ghi trung thực `In Progress` cho 4 task đóng dự án Sprint 4 đến `2026-11-28` (còn `28h` kế hoạch đến `01/12/2026`). |
| **TỔNG ĐIỂM** | **100** | **56.5** | **92.0 / 100** | **+35.5** | **PASS (Đạt chuẩn nộp Capstone 1)** |

---

## 2. Kết quả Kiểm chứng Tự động Vòng 2 (`excel-skill` & Assertions)

| Hạng mục Kiểm chứng | Kết quả Thực tế | Trạng thái |
|---|---|:---:|
| `excel-skill/scripts/analyze.py` (Sprint 1..4) | **`no issues found`** trên cả 4/4 workbook (`0` errors, `0` warnings, `0` XA008) | **PASS** |
| Merged Cells trong vùng dữ liệu (20 sheets) | **`0`** (`0, 0, 0, 0`) | **PASS** |
| Độ phủ MVP Product Backlog (`PB01`–`PB79` trừ Stretch `PB06`) | **`78 / 78` (100%)** — S1: 9, S2: 20, S3: 23, S4: 26 (`877 SP`) | **PASS** |
| Độ phủ MVP User Stories | **`67 / 67` (100%)** | **PASS** |
| Unique Task IDs (`S1-T01`..`S4-T30`) | **`125 / 125`** (không trùng, không trống) | **PASS** |
| Non-Overlapping Sprint Windows | S1 `09-01..09-21`, S2 `09-22..10-19`, S3 `10-20..11-09`, S4 `11-10..12-01` | **PASS** |
| Sprint 4 Future-Dated Actuals (`2026-11-29`..`2026-12-01`) | **`0` ô bị điền trước** (để trống trung thực; 4 task đóng dự án ghi `In Progress`) | **PASS** |
| Effort Reconciliation (`710h + 188h = 898h`) | Khớp 100% (`152+198+187+173 = 710h` Direct PBI; `40+52+48+48 = 188h` Overhead) | **PASS** |
| Native Excel Burndown `LineChart` | `4/4` workbook có biểu đồ chuẩn liên kết công thức động | **PASS** |

*Lưu ý sử dụng theo chuẩn `excel-skill`:* Khi mở 4 tệp `.xlsx` trên Microsoft Excel, Excel sẽ tự động tính toán lại toàn bộ giá trị công thức (`auto-recalc on open`) và hiển thị biểu đồ Burndown đầy đủ.
