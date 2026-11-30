# TEST CASE DUPLICATION & CONSISTENCY REPORT — GRAPHMIND (C1SE18)

## 1. Duplicate Test Cases & ID Uniqueness
- **Duplicate TC IDs:** **`0`** (120/120 ID duy nhất theo chuẩn `S{1..4}_{MODULE}_{NN}` và `LIVE_{NN}`).
- **Exact Copy-Paste `Actual == Expected`:** **`0`** (mọi `Actual Result` đều diễn đạt kết quả đo thực tế riêng biệt).
- **Trùng lặp nghiệp vụ vs Regression hợp lệ:**
  - `S1_AUTH_07` (Single Active Session trên mock/unit) vs `LIVE_02` (Single Active Session trên Live PostgreSQL) → **Regression / System E2E hợp lệ**, không phải trùng lặp dư thừa.
  - `S1_PERF_01..02` (20 VU) vs `S2_PERF_01..02` (20 VU) vs `S3_PERF_01..02` (20 VU) vs `S4_PERF_01..02` (150 VU) → **Tiến hóa tải theo từng Sprint hợp lệ**.
  - `S3_HYB_02` (Cypher Guard blocks `DETACH DELETE`) vs `S3_BB_01` (obfuscated case-insensitive) vs `S3_AI_01` (8 adversarial payloads via DeepEval) → Kiểm tra ở 3 góc độ khác nhau, hợp lệ.

## 2. Sprint-to-Sprint Inconsistencies Detected
1. **Ngôn ngữ trộn lẫn trong bản tiếng Anh (`ver1.0.xlsx`):** Sprint 1 hoàn toàn tiếng Anh, nhưng Sprint 2 (`Sheet 5`, `Sheet 6`), Sprint 3 (`Sheet 1..5`), Sprint 4 (`Sheet 1..4`) trộn tiếng Việt trong dòng `Module Code` và `Pre-condition` (ví dụ `Tìm kiếm đa chiều`, `Quản trị máy trạm`, `với Playwright Chromium`).
2. **Mâu thuẫn học vị GVHD:** Cả 4 file trong `final_document/9. TEST CASE/` vẫn ghi `PhD. Sanh, Tran Kim` (`16` ô), trái ngược với `MSc. Tran Kim Sanh` trong toàn bộ hồ sơ `Ver1.2`.
3. **Mâu thuẫn ngày kiểm thử:** `2026-09-22`, `2026-10-20`, `2026-11-10`, `2026-12-01` (trùng biên Sprint cũ & Sprint 4 ghi ngày tương lai so với `29/11/2026`).
4. **Mâu thuẫn vai trò RBAC:** `S1_WB_01` & `S2_UI_04` dùng vai trò cũ `it_admin`, `knowledge_manager`, trong khi `S2_RBAC_01` & `S2_RBAC_05` dùng 4 vai trò chuẩn MVP (`ADMIN, EXECUTIVE, DEPARTMENT_MANAGER, STANDARD_USER`).
5. **Mâu thuẫn phạm vi:** `S4_DASH_05` kiểm thử xuất PDF/Word (Out of Scope theo Proposal/Test Plan Ver 1.2); `S4_EXT_01` (Stretch PB06) bị ghi `Fail` thay vì `N/A`.
6. **Sai lệch Result khi chạy lại:** 6 ca (`S2_KB_02`, `S2_KB_03`, `S2_BB_01`, `S2_OTP_01`, `S2_OTP_02`, `S3_SRC_01`) ghi `Pass` trong Excel nhưng `FAIL` khi chạy lại trên codebase hiện tại.
