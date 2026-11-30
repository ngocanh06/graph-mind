# TEST CASE OVERALL EVALUATION REPORT (SPRINT 1–4) — GRAPHMIND (C1SE18)

**Ngày đánh giá:** 29/11/2026  
**Đối tượng đánh giá:** 04 tệp Test Case Excel trong `final_document/9. TEST CASE/`:
- `C1SE18_TestCase_Sprint1_ver1.0.xlsx` (`39` TCs: `39 Pass, 0 Fail`)
- `C1SE18_TestCase_Sprint2_ver1.0.xlsx` (`33` TCs: `32 Pass, 1 Fail`)
- `C1SE18_TestCase_Sprint3_ver1.0.xlsx` (`22` TCs: `21 Pass, 1 Fail`)
- `C1SE18_TestCase_Sprint4_ver1.0.xlsx` (`26` TCs: `24 Pass, 2 Fail`)
- **Tổng cộng:** **`120` Test Cases** (`116 Pass`, `4 Fail`, `0 Pending`, `0 N/A` → `96.7%` Pass theo Excel).

**Chế độ đánh giá:** Strictly Read-Only (không chỉnh sửa bất kỳ file Excel hay Source Code nào).

---

## 1. Executive Summary

Bộ **120 Test Cases** của nhóm **C1SE18 (GraphMind)** vượt trội hơn mặt bằng đồ án sinh viên ở chỗ **có hệ thống script kiểm thử tự động thực sự đi kèm** (`pytest 9.1.1`, `httpx`, `Playwright`, `Locust 150-VU`, `DeepEval 4.3.4`, `GitHub Actions CI`), không trùng ID (`0` duplicates), không sao chép nguyên văn Expected sang Actual (`0` copy-paste), và dám ghi nhận trung thực **4 ca FAIL** thay vì làm đẹp giả tạo 100% Pass.

**Tuy nhiên, khi chạy kiểm chứng lại trực tiếp toàn bộ 6 bộ script `tests/sprint1..4/` trên codebase hiện tại (`75 passed, 10 failed` trong `7.20s`), chúng tôi phát hiện các sai lệch nghiêm trọng cần sửa trước khi nộp:**
1. **6 Test Cases ghi `Pass` trong Excel nhưng `FAIL` khi chạy lại thực tế (`TC-001` — CRITICAL):** `S2_KB_02`, `S2_KB_03`, `S2_BB_01` (lệch `ScopeContext` 2D RBAC `allowed_resources`), `S2_OTP_01`, `S2_OTP_02` (Backend đã nâng cấp trả `HTTP 200` chống OWASP User Enumeration nhưng Expected Result Excel vẫn giữ `404/403`), và `S3_SRC_01` (kiểm tra tĩnh chuỗi `/api/graph/verify` trong `main.py` bị vỡ sau refactor).
2. **~16 Test Cases chỉ là kiểm tra tĩnh (`file exists / compile() / route string`) (`TC-002` — HIGH):** Không thực thi logic runtime nhưng vẫn được tính vào kết quả chức năng/tích hợp.
3. **Mâu thuẫn phạm vi & phân loại trạng thái (`TC-003` — HIGH):** `S4_DASH_05` kiểm thử xuất PDF/Word (Out of Scope theo Proposal & Test Plan Ver 1.2); `S4_EXT_01` (Google Drive Stretch `PB06`) nên là `N/A` thay vì `Fail`; `S2_OTP_06` (thiếu mật khẩu SMTP) nên là `Blocked` thay vì `Fail`.
4. **Lỗi đồng bộ tài liệu (`TC-004`, `TC-005` — HIGH):** Cả 4 file trong `final_document/9. TEST CASE/` vẫn ghi **`PhD. Sanh, Tran Kim`** (`16` vị trí); toàn bộ 26 TC Sprint 4 ghi ngày tương lai **`2026-12-01`** (ngày kiểm tra `29/11/2026`); trộn tiếng Việt trong file tiếng Anh; thiếu BVA cho giới hạn upload **`25 MB`** (`FR53`) và chỉ kiểm `8/8` thay vì `10/10` từ khóa Cypher Guard.

- **Điểm đề xuất (thang 100 tham khảo):** **`70.0 / 100`** — **CONDITIONAL PASS / NEEDS TARGETED REVISION** *(Sprint 1: **78/100**, Sprint 2: **64/100**, Sprint 3: **68/100**, Sprint 4: **70/100**)*.

---

## 2. Project & Test Scope + 3. Workbook Structure

- Cả 4 workbook dùng chung cấu trúc chuẩn: `Test report` → `Overview` → 5–6 Module Sheets (`ID`, `Test case Description`, `Test case Procedure`, `Expected Result`, `Actual Result`, `Result`, `Test Date`).
- Không có lỗi công thức (`errors=0`), nhưng có 54–64 vùng merged cells (`[XA008]`) mỗi file và ô công thức chưa có giá trị cache (`data_only=True` trống).

---

## 4–7. Per-Sprint Evaluation Summary

| Sprint | Số TC | Excel (P/F) | Chạy lại thực tế (Agent) | Điểm đề xuất | Nhận xét chính |
|---|---:|---|---|---:|---|
| **Sprint 1** | 39 | 39P / 0F | **100% Pass** trên `test_s1_*` | **78 / 100** | Tốt nhất trong 4 Sprint (Auth, JTI, SHA-256, BVA 10MB, ECP, WB `resolve_role`, DeepEval 509 Q&A, Locust 20 VU). Trừ điểm do `S1_ING_04/05` & `S1_DB_01..03` là kiểm tra tĩnh, `S1_WB_01` dùng 5 role cũ, còn `PhD.`. |
| **Sprint 2** | 33 | 32P / 1F | **5 Pass giả bị FAIL khi chạy lại** + `S2_OTP_06` Fail | **64 / 100** | Điểm yếu nhất về đồng bộ regression: `S2_KB_02/03`, `S2_BB_01`, `S2_OTP_01/02` bị lệch so với code đã harden; `S2_OTP_06` nên là `Blocked`; còn `PhD.` & trộn tiếng Việt. |
| **Sprint 3** | 22 | 21P / 1F | **1 Pass giả (`S3_SRC_01`) FAIL** + `S3_HYB_06` Fail | **68 / 100** | Mạnh về RRF k=60, Cypher Guard (`S3_BB_01`, `S3_WB_01`, `S3_AI_01`), Citation redaction, Ollama fallback. Trừ điểm do `S3_SRC_01` vỡ sau refactor, `S3_AI_01` mới kiểm `8/8` (thiếu `ALTER/LOAD`), `S3_SRC_02/GOV_03/04` tĩnh. |
| **Sprint 4** | 26 | 24P / 2F | Khớp 2 Fail (`S4_EXT_01`, `S4_BM_04`), còn lại Pass | **70 / 100** | Ấn tượng với 150-VU Locust (`4,013 reqs, p95=15ms`), 100Q Benchmark, BVA 90s heartbeat, Live Full-Stack Docker. Trừ điểm do **ngày tương lai `2026-12-01`**, `S4_DASH_05` mâu thuẫn Out-of-Scope, `S4_EXT_01` nên là `N/A`, còn `PhD.`. |

---

## 8–16. Technical Testing Dimensions Assessment

- **8. Black-box Testing (`11.5/15`):** Có đầy đủ BVA (`S1_BB_01`, `S4_BB_01`), ECP (`S1_BB_02`, `S3_BB_01`), Decision Table (`S2_BB_01`), Negative Testing. **Thiếu:** BVA cho file upload `25 MB` (`FR53`), State Transition chi tiết cho Upload Approval & Shift Reports, và kiểm thử chống giả mạo `X-User-Role: admin`.
- **9. White-box Testing (`8.5/15`):** Có 4 ca White-box có ánh xạ hàm thật (`S1_WB_01`, `S2_WB_01`, `S3_WB_01`, `S4_WB_01`), nhưng tỷ trọng còn thấp (~6.7%), không có báo cáo `Code Coverage` (`pytest-cov`), và `S1_WB_01` còn dùng vai trò cũ `it_admin/knowledge_manager`.
- **10. API Testing:** Rất tốt (`httpx ASGITransport` + live port 5000), nhưng cần cập nhật `S2_OTP_01/02` theo chuẩn chống OWASP User Enumeration (`HTTP 200`).
- **11. UI Testing:** Playwright Chromium kiểm tra rendering & 0 JS errors xuyên suốt Sprint 1–4 (`S1_UI_01..07`, `S2_UI_01..05`, `S3_UI_01..04`, `S4_UI_01..04`).
- **12. Integration & 13. Database Testing:** Có sheet `5. Live Full-Stack Docker` (`LIVE_01..05`) kiểm chứng luồng thật PG + Neo4j + Qdrant + Ollama; tuy nhiên các ca `S1_DB_01..03`, `S2_SYNC_04`, `S3_GOV_04` chỉ kiểm tra ORM metadata tĩnh.
- **14. Performance Testing:** Locust `--headless` thực tế từ `20 VU` (S1–S3) lên `150 VU` (S4: `4,013` reqs, `0.00%` error, `p95=15ms` trên target mock/read endpoints). Lưu ý: không được suy diễn `p95=15ms` cho truy vấn LLM 7B thực tế.
- **15. Security Testing:** Mạnh (JWT, JTI kick, HMAC-SHA256 OTP, RBAC, Cypher Guard), cần nâng `S3_AI_01` lên `10/10` từ khóa cấm và bổ sung test chặn giả mạo `X-User-Role: admin`.
- **16. AI / GraphRAG Testing:** DeepEval 4.3.4 kiểm chứng `509` Q&A pairs, Synthetic Linking, LoRA config, Cypher safety, RRF k=60, `100Q` benchmark (`Hybrid 60.0% Acc / 76.0% Faithfulness`, trung thực ghi `Fail` ở `S4_BM_04` so với mục tiêu `85%`).

---

## 17–20. Traceability, Execution, Regression & Excel Accuracy

- **Execution Verification:** Chạy trực tiếp 6 bộ pytest Sprint 1–4 (`tests/sprint1..4/`) đạt **`75 passed, 10 failed` (`7.20s`)**, cộng `backend/app/tests/unit/` đạt **`123 passed, 6 skipped, 0 failed` (`1.78s`)**.
- **Excel Formulas:** `0` lỗi công thức (`errors=0`), nhưng cần chạy recalculate để lưu cached values và sửa 16 vị trí `PhD. Sanh, Tran Kim` → `MSc. Sanh, Tran Kim`.

---

## 21. Score Breakdown (Thang 100 tham khảo)

| Tiêu chí | Tối đa | Điểm đề xuất |
|---|---:|---:|
| Test Case Structure and Documentation | 10 | **7.0** |
| Test Description and Procedure | 10 | **7.5** |
| Expected Result and Actual Result | 15 | **10.0** |
| Black-box Test Design | 15 | **11.5** |
| White-box Test Design | 15 | **8.5** |
| Requirements and Function Coverage | 15 | **11.5** |
| Test Execution and Evidence | 10 | **7.0** |
| Sprint Consistency and Regression Testing | 5 | **3.5** |
| Test Report and Excel Accuracy | 5 | **3.5** |
| **TỔNG ĐIỂM** | **100** | **70.0 / 100** |

---

## 22. Recommendations & 23. Final Verdict

- **Kết luận:** **Đạt mức Khá (`70.0/100`) nhờ có hệ thống Automation thật, nhưng CẦN SỬA 5 NHÓM LỖI TRƯỚC KHI NỘP** (đồng bộ lại 6 test script bị drift `S2_KB_02/03, S2_BB_01, S2_OTP_01/02, S3_SRC_01`, sửa 16 vị trí `PhD.` → `MSc.` trong `final_document/9. TEST CASE/`, chỉnh ngày tương lai `2026-12-01` ở Sprint 4, phân loại đúng `Blocked`/`N/A` cho `S2_OTP_06` & `S4_EXT_01`, bỏ mâu thuẫn `S4_DASH_05`, và bổ sung BVA `25 MB` + 10 từ khóa Cypher Guard + chống giả mạo `X-User-Role`).
