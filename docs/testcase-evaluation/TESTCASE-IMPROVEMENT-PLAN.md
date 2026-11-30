# TEST CASE IMPROVEMENT PLAN — GRAPHMIND (C1SE18)

## Priority 1 — Must Fix (Bắt buộc sửa trước khi nộp)

1. **Sửa 6 ca Test Script bị drift so với codebase hiện tại (`TC-001`):**
   - `tests/sprint2/test_s2_kb_rbac_otp_sync.py`: Truyền đủ `allowed_resources` hợp lệ khi khởi tạo `ScopeContext` cho `S2_KB_02`, `S2_KB_03`, `S2_BB_01`; cập nhật Expected Result của `S2_OTP_01` & `S2_OTP_02` sang `HTTP 200` (bảo mật chống OWASP User Enumeration — đồng bộ với `forgot_password_router.py`).
   - `tests/sprint3/test_s3_hybrid_cypher_governance.py`: Thay kiểm tra chuỗi tĩnh `/api/graph/verify` trong `main.py` (`S3_SRC_01`) bằng kiểm tra OpenAPI/router thực tế.
   - Xóa `|| true` khỏi `.github/workflows/ci.yml` để CI báo đỏ thật khi có regression.
2. **Sửa 16 vị trí `PhD. Sanh, Tran Kim` → `MSc. Sanh, Tran Kim` trong `final_document/9. TEST CASE/*.xlsx` (`TC-004`).**
3. **Sửa ngày tương lai `2026-12-01` ở Sprint 4 & đồng bộ ngày không chồng lấn (`TC-005`):** Chuyển `Test Date` Sprint 4 về ngày thực thi thực tế (`<= 2026-11-29`) và đồng bộ Sprint 1–3 (`2026-09-21`, `2026-10-19`, `2026-11-09`).
4. **Chuẩn hóa trạng thái & phạm vi (`TC-003`):**
   - `S2_OTP_06`: Chuyển `Fail` → **`Blocked`** (thiếu SMTP credential).
   - `S4_EXT_01`: Chuyển `Fail` → **`N/A`** (Stretch `PB06` ngoài MVP Scope).
   - `S4_DASH_05`: Ghi chú rõ `Web Executive Briefing Print/Copy` (khớp Proposal & Test Plan Ver 1.2 loại trừ xuất file PDF/Word thương mại).

## Priority 2 — Should Improve

1. **Bổ sung 3 Test Case bảo mật/biên còn thiếu (`TC-006`):**
   - BVA cho giới hạn upload **`25 MB` PDF/XLSX** (`25MB-1B`, `25MB`, `25MB+1B` theo SRS `FR53`).
   - Security test chặn giả mạo header **`X-User-Role: admin`** trên `/api/v1/admin/upload-approvals/{id}/approve` (`401/403`).
   - Nâng `S3_AI_01` từ `8/8` lên **`10/10`** từ khóa cấm Cypher Guard (thêm `ALTER`, `LOAD`).
2. **Đồng bộ 4 vai trò chuẩn MVP (`TC-006`):** Thay `it_admin`, `knowledge_manager` trong `S1_WB_01` & `S2_UI_04` bằng `ADMIN, EXECUTIVE, DEPARTMENT_MANAGER, STANDARD_USER`.
3. **Bổ sung báo cáo `Code Coverage` (`pytest --cov=app`)** và gắn nhãn rõ các ca kiểm tra tĩnh (`[Static]`) (`TC-002`, `TC-008`).

## Priority 3 — Optional

1. Thống nhất 100% tiếng Anh trong các tệp `C1SE18_TestCase_Sprint2..4_ver1.0.xlsx` (xóa các cụm tiếng Việt lẫn trong `Module Code`/`Pre-condition`).
2. Lưu cached values cho các công thức `Test report` (`Overview!E37`, `SUM(E7:E10)`) và bổ sung cột `FR/US/PB ID`.
