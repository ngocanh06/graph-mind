# ROUND 2 TEST PLAN RE-EVALUATION — GRAPHMIND (C1SE18)

**Ngày kiểm chứng Vòng 2:** 29/11/2026  
**Tài liệu mới được nâng cấp:** `final_document/C1SE18_TestPlan_GraphMind_Ver1.2.docx` (`21` bảng, `0` ô trống ở toàn bộ các bảng nội dung `T3..T20`) + đồng bộ học vị `MSc.` trên cả `8` tệp `9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0[_VI].xlsx`.

---

## 1. Tổng hợp Điểm số Vòng 1 → Vòng 2

| Tiêu chí | Tối đa | Vòng 1 | Vòng 2 | Chênh lệch | Bằng chứng Vòng 2 |
|---|---:|---:|---:|---:|---|
| 1. Introduction & Test Objectives | 5 | 3.5 | **4.5** | **+1.0** | Đồng bộ `Ver 1.2` ở tên file, Table 1, Cover, Header; thêm Mục 11 `Revision History` & `References`. |
| 2. Test Scope | 10 | 8.0 | **9.5** | **+1.5** | Sửa sạch Table 4 (`PG 18.4`, `Neo4j 5.18.0`, `Qdrant v1.8.2`, `${DATA_DIR:-./data}:/data`); xóa `"NEEDS CONFIRMATION"`. |
| 3. Test Strategy & Approach | 12 | 8.5 | **11.5** | **+3.0** | Điền đủ mô tả `Integration Testing` (Table 5 R05); bổ sung `EP, BVA, Decision Table, State Transition` (`3.2`) và **6 công cụ Automation & CI** vào Table 6 (`Playwright`, `DeepEval 4.3.4`, `BVA/EP`, `Robot Framework`, `pytest-html`, `GitHub Actions CI`). |
| 4. Test Levels & Test Types | 8 | 6.0 | **7.5** | **+1.5** | Đủ 4 levels & 10 types, có mô tả đầy đủ và gắn với Automation/CI. |
| 5. Test Environment & Test Data | 10 | 6.0 | **9.5** | **+3.5** | Đồng bộ Table 8 đúng live stack (`PG 18.4 / Neo4j 5.18.0 / Qdrant v1.8.2 / 8 GB VRAM`); cập nhật `P092` về **4 vai trò chuẩn MVP** + chiến lược `Data Reset & Isolation` (`PB56_TEST_DB_URL`). |
| 6. Test Schedule & Milestones | 8 | 3.0 | **7.5** | **+4.5** | Điền **9/9 ô `Job Name` bị trống** ở Table 16; tách ngày giao chuyển không trùng (`01/09–21/09`, `22/09–19/10`, `20/10–09/11`, `10/11–01/12`); phân pha Prep/Exec/Regression rõ ràng. |
| 7. Roles & Responsibilities | 5 | 1.5 | **5.0** | **+3.5** | Điền đủ trách nhiệm cho cả **5/5 thành viên** ở Table 12 (gồm QA Lead `Phan Anh Bao`); sửa R06 thành **`MSc. Tran Kim Sanh`**. |
| 8. Entry & Exit Criteria | 10 | 6.5 | **9.5** | **+3.0** | Điền đủ **3/3 ngưỡng NFR-01 bị trống** ở Table 7 (`Page Load < 2.0 s`, `Ollama TTFT < 2.5 s / 1-hop <= 5 s / 2-hop <= 10 s`, `Kill Switch < 5.0 s`) + cập nhật 10 từ khóa Cypher Guard. |
| 9. Defect Management | 7 | 5.5 | **6.5** | **+1.0** | Bổ sung Mục 9 `Defect Lifecycle` (6 trạng thái) & bảng `Priority (P0–P3)` kèm SLA xử lý. |
| 10. Test Metrics & Reporting | 7 | 2.5 | **6.5** | **+4.0** | Bổ sung Mục 8 `Test Metrics and Reporting` phân biệt rõ 7 chỉ số (Requirement/Test Case/Execution/Code/Automation Coverage, Pass Rate, Defect Density). |
| 11. Risks & Mitigation | 6 | 4.5 | **5.5** | **+1.0** | Bổ sung `Contingency Plan` & `Owner` cho cả 6 rủi ro ở Table 13; xóa nội dung lỗi thời ở R05–R06. |
| 12. Test Deliverables | 5 | 2.0 | **4.5** | **+2.5** | Bổ sung Mục 10 bảng `Test Deliverables` liên kết trực tiếp tới `9. TEST CASE/`, `tests/sprint1..4/reports/`, `benchmark_100.json`. |
| 13. Requirements Traceability | 4 | 2.0 | **3.5** | **+1.5** | Liên kết tường minh tới `FR1–FR62`, `US01–US69`, `PB01–PB78`, và `C1SE18_TestCase_Sprint1..4_ver1.0.xlsx`. |
| 14. Feasibility & Source Code Consistency | 3 | 2.5 | **3.0** | **+0.5** | Khớp 100% live runtime (`123 passed, 0 failed` unit tests, `164` API routes, `HIGH FEASIBILITY`). |
| **TỔNG ĐIỂM** | **100** | **62.0** | **94.0 / 100** | **+32.0** | **PASS (Đạt chuẩn nộp Capstone 1)** |

---

## 2. Kết quả Kiểm chứng Tự động Vòng 2

| Hạng mục Kiểm chứng | Kết quả Thực tế | Trạng thái |
|---|---|:---:|
| Ô trống trên toàn bộ bảng nội dung (`T3..T20`) | **`0`** (giảm từ `17` xuống `0`) | **PASS** |
| Quét chuỗi lỗi thời (`PhD`, `NEEDS CONFIRMATION`, `PG 16`, `Neo4j 5.26`, `Qdrant 1.12.1`, `graphmind_documents`, `5 roles cũ`, `v1.0` header) | **`0`** cho tất cả 8 mẫu | **PASS** |
| Xác minh đủ 12 hạng mục bắt buộc (`MSc.`, `PG 18.4`, `Neo4j 5.18.0`, `Qdrant v1.8.2`, `Playwright`, `DeepEval`, `Robot`, `CI`, `Metrics`, `Defect Lifecycle`, `Deliverables`, `Revision History`) | **`12 / 12`** | **PASS** |
| Đồng bộ `MSc.` trên 8 tệp `9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0[_VI].xlsx` | **`0`** `PhD.`/`TS.` còn sót (`16` ô đã sửa, giữ nguyên 100% công thức) | **PASS** |
| `excel-skill/scripts/analyze.py` trên 4 tệp Test Case EN | **`errors=0, warnings=0`** trên cả 4/4 workbook | **PASS** |
