# TEST CASE OVERALL SUMMARY (SPRINT 1–4) — GRAPHMIND (C1SE18)

## 1. Bảng Tổng hợp Số liệu Gốc (Excel) vs Xác minh Thực tế (Agent Re-execution)

| Sprint | Total (Excel) | Passed (Excel) | Failed (Excel) | Pending | N/A | Remain | Verified by Agent (Pytest Re-exec / Artifacts) |
|---|---:|---:|---:|---:|---:|---:|---|
| **Sprint 1** | 39 | 39 | 0 | 0 | 0 | 0 | **39/39 Verified** (100% pytest S1 PASS; Playwright & Locust HTML verified) |
| **Sprint 2** | 33 | 32 | 1 | 0 | 0 | 0 | **27 Verified Pass / 5 Drift Fail (`S2_KB_02/03, S2_BB_01, S2_OTP_01/02`) / 1 Blocked (`S2_OTP_06`)** |
| **Sprint 3** | 22 | 21 | 1 | 0 | 0 | 0 | **20 Verified Pass / 1 Drift Fail (`S3_SRC_01`) / 1 Verified Fail (`S3_HYB_06`)** |
| **Sprint 4** | 26 | 24 | 2 | 0 | 0 | 0 | **24 Verified Pass / 1 N/A Stretch (`S4_EXT_01`) / 1 Verified Fail (`S4_BM_04`)** |
| **TOTAL** | **120** | **116 (96.7%)** | **4 (3.3%)** | **0** | **0** | **0** | **110 Verified Pass / 6 Drift Fail / 2 Known Fail / 1 Blocked / 1 N/A** *(+ 123/123 backend unit tests PASS)* |

## 2. Điểm số Đánh giá Từng Sprint & Tổng thể (Thang 100 tham khảo)

| Phạm vi | Điểm đề xuất | Xếp loại |
|---|---:|---|
| **Sprint 1** (`C1SE18_TestCase_Sprint1_ver1.0.xlsx`) | **78.0 / 100** | Good (cần bỏ `PhD.`, cập nhật 4 roles) |
| **Sprint 2** (`C1SE18_TestCase_Sprint2_ver1.0.xlsx`) | **64.0 / 100** | Needs Revision (5 ca drift fail + `S2_OTP_06` Blocked + `PhD.`) |
| **Sprint 3** (`C1SE18_TestCase_Sprint3_ver1.0.xlsx`) | **68.0 / 100** | Needs Revision (`S3_SRC_01` drift fail + `8/8`→`10/10` Cypher + `PhD.`) |
| **Sprint 4** (`C1SE18_TestCase_Sprint4_ver1.0.xlsx`) | **70.0 / 100** | Conditional Pass (ngày tương lai `12-01` + `S4_DASH_05`/`S4_EXT_01` + `PhD.`) |
| **OVERALL TEST CASE QUALITY** | **70.0 / 100** | **CONDITIONAL PASS / NEEDS TARGETED REVISION** |
