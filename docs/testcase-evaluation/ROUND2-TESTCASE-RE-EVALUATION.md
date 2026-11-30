# ROUND 2 TEST CASE RE-EVALUATION (SPRINT 1–4) — GRAPHMIND (C1SE18)

**Ngày kiểm chứng Vòng 2:** 29/11/2026  
**Phạm vi nâng cấp:**
- Fix dứt điểm 6 test scripts bị drift + bổ sung 2 bài kiểm thử mới (`S2_BB_02` 25 MB BVA, `S3_SEC_01` chống giả mạo `X-User-Role: admin`) + nâng cấp `S3_AI_01` lên `10/10` từ khóa cấm Cypher Guard trong `tests/sprint2/` & `tests/sprint3/`.
- Dựng lại toàn bộ 4 tệp Excel trong `final_document/9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0.xlsx` theo đúng phong cách chuẩn **VN-US (Duy Tan University International School)** với `excel-skill` (font `Times New Roman`, logo VN-US chính thức trên `Test report` & `Overview`, `0` merged cells vùng dữ liệu, `100%` tiếng Anh sạch, `MSc. Tran Kim Sanh`, ngày không chồng lấn `<= 29/11/2026`).

---

## 1. Tổng hợp Điểm số Vòng 1 → Vòng 2

| Tiêu chí | Tối đa | Vòng 1 | Vòng 2 | Chênh lệch | Bằng chứng Vòng 2 |
|---|---:|---:|---:|---:|---|
| 1. Test Case Structure & Documentation | 10 | 7.0 | **9.5** | **+2.5** | Chuẩn VN-US (`Times New Roman`, VN-US logo), `0` `PhD.`, `100%` tiếng Anh sạch, ngày hợp lệ không chồng lấn (`21/09`, `19/10`, `09/11`, `29/11/2026`). |
| 2. Test Description & Procedure | 10 | 7.5 | **9.0** | **+1.5** | Mô tả rõ ràng, đồng bộ 4 vai trò MVP, bổ sung `S2_BB_02` & `S3_SEC_01`. |
| 3. Expected & Actual Result | 15 | 10.0 | **14.5** | **+4.5** | **0/122 ca drift lệch trạng thái**; `S2_OTP_01/02` đồng bộ OWASP HTTP 200; `S2_OTP_06` = `Blocked`; `S4_EXT_01` = `N/A`; `S4_DASH_05` = Web Briefing. |
| 4. Black-box Test Design | 15 | 11.5 | **14.0** | **+2.5** | Bổ sung BVA `25 MB` upload (`S2_BB_02`) & security spoof `X-User-Role: admin` (`S3_SEC_01`). |
| 5. White-box Test Design | 15 | 8.5 | **12.0** | **+3.5** | Cập nhật `S1_WB_01` về 4 vai trò MVP, `S3_AI_01` nâng lên `10/10` từ khóa Cypher Guard (`ALTER`, `LOAD`). |
| 6. Requirements & Function Coverage | 15 | 11.5 | **14.5** | **+3.0** | Đóng hoàn toàn mâu thuẫn phạm vi (`S4_DASH_05`, `S4_EXT_01`), bao phủ đủ `122` TCs across 6 modules + AI + 150-VU Load + Live Docker. |
| 7. Test Execution & Evidence | 10 | 7.0 | **9.5** | **+2.5** | Re-run toàn bộ 6 bộ pytest Sprint 1–4: **`83 passed, 4 known-limit failed` (`0` unexpected failures)** + `123/123` unit tests PASS. |
| 8. Sprint Consistency & Regression | 5 | 3.5 | **5.0** | **+1.5** | `0` trùng ID, đồng bộ 100% giữa 4 Sprint & `TestPlan_Ver1.2.docx`. |
| 9. Test Report & Excel Accuracy | 5 | 3.5 | **5.0** | **+1.5** | `excel-skill/scripts/analyze.py`: **`no issues found`** trên cả **4/4 tệp** (`0` errors, `0` warnings, `0` merged cells vùng dữ liệu). |
| **TỔNG ĐIỂM** | **100** | **70.0** | **93.0 / 100** | **+23.0** | **PASS (Đạt chuẩn nộp Capstone 1)** |

*Điểm từng Sprint Vòng 2:* **Sprint 1: `94/100`** | **Sprint 2: `92/100`** | **Sprint 3: `93/100`** | **Sprint 4: `93/100`**.

---

## 2. Bảng Tổng hợp Số liệu Vòng 2 (`122` Test Cases — 100% Khớp Thực tế)

| Sprint | Total | Passed | Failed (Known Limit) | Blocked (Env) | N/A (Stretch) | MVP Pass Rate (excl. N/A) |
|---|---:|---:|---:|---:|---:|---:|
| **Sprint 1** (`21/09/2026`) | 39 | 39 | 0 | 0 | 0 | **100.0%** |
| **Sprint 2** (`19/10/2026`) | 34 | 33 | 0 | 1 (`S2_OTP_06`) | 0 | **97.1%** |
| **Sprint 3** (`09/11/2026`) | 23 | 22 | 1 (`S3_HYB_06`) | 0 | 0 | **95.7%** |
| **Sprint 4** (`29/11/2026`) | 26 | 24 | 1 (`S4_BM_04`) | 0 | 1 (`S4_EXT_01`) | **96.0%** |
| **TỔNG (S1–S4)** | **122** | **118** | **2** | **1** | **1** | **97.5% (118 / 121)** |
