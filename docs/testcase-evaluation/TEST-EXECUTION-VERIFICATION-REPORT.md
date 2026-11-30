# TEST EXECUTION VERIFICATION REPORT — GRAPHMIND (C1SE18)

**Ngày thực thi kiểm chứng:** 29/11/2026  
**Môi trường:** Windows, Python `3.14`, `pytest 9.1.1`, `httpx 0.28.1`, `pytest-asyncio 1.4.0`, `playwright`, `locust 2.47.0`, `deepeval 4.3.4`, `pytest-html 4.2.0`, PostgreSQL `18.4` (`graph-mind`), Neo4j `5.18.0`, Qdrant `v1.8.2`.

---

## 1. Commands Executed & Automation Results

| Lệnh Thực thi | Kết quả Thực tế | Thời gian | Đánh giá |
|---|---|---:|---|
| `pytest tests/sprint1/test_s1_auth_db_ingestion.py tests/sprint1/test_s1_deepeval_dataset.py tests/sprint2/test_s2_kb_rbac_otp_sync.py tests/sprint2/test_s2_deepeval_kg_lora.py tests/sprint3/test_s3_hybrid_cypher_governance.py tests/sprint4/test_s4_pb56_dashboard_benchmark.py -q` | **`75 passed, 10 failed`** | `7.20s` | **4 Fail khớp Excel + 6 Fail mới do drift code/test** |
| `cd backend; python -m pytest app/tests/unit/ -q` | **`123 passed, 6 skipped, 0 failed`** | `1.78s` | **VERIFIED PASS** |
| `excel-skill/scripts/analyze.py` trên 4 tệp `final_document/9. TEST CASE/*.xlsx` | **`errors=0, warnings=0`** (54–64 `[XA008]` merged cells/file) | — | **0 lỗi công thức** |
| Live Backend (`uvicorn` :5000) & Frontend (`vite` :5173) | Backend `/api/health` = `200 OK` (`164` routes), Frontend `/` = `HTTP 200` | — | **VERIFIED RUNNING** |

---

## 2. Chi tiết 10 Ca `FAILED` khi Re-execute (`75 passed / 10 failed`)

| Test Case ID | Excel Result | Re-exec Result | Nguyên nhân Thực tế (Exact Trace) | Đánh giá Cuối cùng |
|---|---|---|---|---|
| `S2_KB_02` | Pass | **FAIL** | `ScopeContext.is_department_allowed('sales')` trả `False` vì `allowed_resources=set()` rỗng trong fixture test | **Test Drift (Automation Defect)** |
| `S2_KB_03` | Pass | **FAIL** | Tương tự `S2_KB_02` (`allowed_resources=set()`) | **Test Drift (Automation Defect)** |
| `S2_BB_01` | Pass | **FAIL** | Decision Table cho `knowledge_manager -> sales` trả `False` vì `allowed_resources=set()` | **Test Drift (Automation Defect)** |
| `S2_OTP_01` | Pass | **FAIL** | `POST /forgot-password` trả `HTTP 200` (đã harden chống OWASP User Enumeration) thay vì `404` | **Stale Expected Result** |
| `S2_OTP_02` | Pass | **FAIL** | `POST /forgot-password` trả `HTTP 200` (chống User Enumeration) thay vì `403` | **Stale Expected Result** |
| `S3_SRC_01` | Pass | **FAIL** | `AssertionError: Missing route /api/graph/verify in main.py` (kiểm tra chuỗi tĩnh bị vỡ sau refactor) | **Brittle Static Test Defect** |
| `S2_OTP_06` | Fail | **FAIL** | Thiếu SMTP App Password trên máy local | **Should be `BLOCKED`** |
| `S3_HYB_06` | Fail | **FAIL** | Rule-based NL2Cypher không dịch được tiếng lóng 3-hop không có LLM | **VERIFIED FAIL (Known Limit)** |
| `S4_EXT_01` | Fail | **FAIL** | Google Drive/Sheets OAuth (Stretch `PB06`), không có tenant production | **Should be `N/A` (Out of Scope)** |
| `S4_BM_04` | Fail | **FAIL** | Hybrid Accuracy `60.0%` vs mục tiêu `>= 85.0%` trên 4-bit Qwen2.5-7B | **VERIFIED FAIL (Model Ceiling)** |

---

## 3. UI / Locust / Live E2E Verification Evidence
- **Playwright UI Reports:** Đã có đủ `tests/sprint1..4/reports/sprint{1..4}_playwright_report.html` + xác minh sống 5/5 views (`#copilot`, `#knowledge`, `#reports`, `#executive`, `#admin`) đạt `0` console errors & `0` failed requests (`145/145` HTTP `200`/`302`/`304`).
- **Locust Load Reports:** Đã có đủ `tests/sprint1..4/reports/locust_sprint{1..4}.html` & `*_stats.csv` (Sprint 4 đạt `150 VUs`, `4,013 reqs`, `0.00%` error rate, `p95=15ms` trên read target).
