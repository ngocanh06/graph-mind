# DEEP TECHNICAL AUDIT — FINAL REPORT (GRAPHMIND / C1SE18)

**Audit Date:** 28/11/2026  
**Builds On:** Prompt 1 Evaluation (`docs/technical-design-evaluation/`)  
**Audit Method:** SQLAlchemy `Base.metadata` vs Live PostgreSQL 18.4 column-level diff, Python AST import-cycle & layer-violation analysis, 5 E2E API/Transaction flow traces, and Docker/Frontend deployment forensics (100% read-only; zero files or DB modified).

---

## 1. Những Lỗi Nghiêm trọng Mới Phát hiện mà PROMPT 1 Chưa Bắt Được

Prompt 1 tập trung ở mức tài liệu, sơ đồ và schema tổng quan; cuộc **Deep Technical Audit** này đã đào sâu xuống tầng AST, ORM Metadata, Transaction và Dockerfile, phát hiện **12 lỗi kỹ thuật nghiêm trọng hoàn toàn mới**:

1. **`DA-006` [CRITICAL — Privilege Escalation qua Header `X-User-Role: admin`]:** Tại `document_approval_router.py:222` và `500–505`, cả API upload lẫn API phê duyệt tài liệu đều tin tưởng HTTP header `X-User-Role` do client gửi lên **đè lên JWT `user.role`** — bất kỳ Standard User nào cũng có thể tự duyệt tài liệu của mình hoặc duyệt bất kỳ tài liệu nào trong hàng đợi bằng cách gắn header `X-User-Role: admin`!
2. **`DA-007` [CRITICAL — Lỗi Atomicity Đa kho (Silent Partial Failure)]:** Tại `document_approval_router.py:552–569`, nếu `process_document_ingestion()` (Neo4j/Qdrant) ném exception, hệ thống chỉ `logger.warning()` rồi **vẫn gán `item.status = "APPROVED"` và commit PostgreSQL**, tạo trạng thái dữ liệu giả mạo (`APPROVED` nhưng không có node/vector).
3. **`DA-001` [CRITICAL — Chuỗi Alembic Migration Bị Đứt Hoàn toàn]:** `a93ce8369026_migrate_to_ekai_postgres_schema.py` khai báo `down_revision = '0186c646946f'` (file cha không tồn tại trong repo!) và cả `upgrade()`/`downgrade()` đều là `pass` rỗng — `alembic upgrade head` chắc chắn crash trên DB mới.
4. **`DA-002` & `DA-003` [CRITICAL/HIGH — Lệch ORM `Base.metadata` vs PostgreSQL Live]:** 2 FK đã khai báo trong ORM (`knowledge_upload_approvals.uploaded_by_id` và `user_active_sessions.user_id`) **không tồn tại trong DB live**; `users.username` là `nullable=True` trong ORM nhưng `NOT NULL` trong DB live (rủi ro `NotNullViolationError`); `audit_logs.status` là `NOT NULL` trong ORM nhưng `NULL` trong DB live.
5. **`DA-009` & `DA-010` [HIGH — Lỗ hổng Reset Password không thu hồi phiên & OTP hash lookup]:** `forgot_password_router.py:107–147` **không gọi `clear_active_session()`** sau khi đổi mật khẩu (vi phạm `UC.26` Step 6), và gọi `hash_otp(body.otp_code)` thiếu `email` có nguy cơ không đánh dấu được `is_used = True`.
6. **`DA-015` [HIGH — 3 Bộ Cypher Guard Lệch Nhau]:** `text_to_cypher.py:32` **thiếu `CALL` và `LOAD`** trong `FORBIDDEN_KEYWORDS` (khác với `main.py:775`), để hở `CALL dbms.*`/`CALL apoc.*`/`LOAD CSV` trên luồng Copilot NL2Cypher.
7. **`DA-019` [MEDIUM/HIGH — 4 Vòng Import Tuần Hoàn (Circular Imports) & 8 Vi phạm Phân tầng]:** AST xác nhận 4 vòng lặp `app.main ↔ webhook / google_connector / document_approval_router` và `pb56_model ↔ pb56_service`, cộng 7 file `api/v1/*` truy cập thẳng driver Neo4j/Qdrant.
8. **`DA-016` & `DA-017` [HIGH — Frontend Hardcode 9 URL `127.0.0.1:5000` & Thiếu `nginx.conf`]:** `frontend/Dockerfile` khai báo `ARG VITE_API_BASE` nhưng **không file JS nào đọc `import.meta.env.VITE_API_BASE`** (9 chỗ hardcode `127.0.0.1:5000`), và Nginx không có `try_files` SPA fallback hay `/api` reverse proxy — triển khai Docker trên máy khác sẽ hỏng 100% API.
9. **`DA-012`, `DA-013`, `DA-014`, `DA-008` [MEDIUM]:** Login thực hiện 3 lần `commit()` rời rạc không atomic; `.env.example` đặt JWT `60 phút` không có refresh token (lệch SRS `15 phút + 7 ngày`); `shift_reports.py:130–152` thiếu ghi `audit_logs`; giới hạn upload là `50 MB` trong code vs `25 MB` trong SRS.

---

## 2. Những Kết luận từ PROMPT 1 Đã Được Xác minh Bằng Bằng chứng Cấp Mã nguồn

- **Xác minh 100%:** PostgreSQL live (`graph-mind`, PG 18.4) có 29 bảng (14 hoạt động gồm `departments` + 15 di sản/alembic), 3 PK index thừa, 0 `CHECK` constraints trên 13 bảng MVP; Neo4j có 0 full-text index & 4 cặp constraint trùng; Qdrant `adventureworks_entities` có 0 payload index & `cuad_contracts` chạy `on_disk=false`/`quantization=null`.
- **Xác minh 100%:** 5 file thực thi raw DDL lúc runtime (`database.py`, `pb56_workstation_service.py`, `document_approval_router.py`, `rbac_matrix_service.py`, `session_service.py`); 3 module `m2/m4/m5` và `app/services/` rỗng; 4 God files/Fat Controllers (`nl2cypher_engine.py` 4,236L, `main.py` 3,332L, `copilot.py` 2,349L, `dashboard.py` 1,318L).
- **Xác minh 100%:** `docker-compose.yml` hardcode `D:/data:/data` & dev credentials; `aegis-agent/Dockerfile` còn nướng sẵn `AEGIS_AGENT_API_KEY=dev-agent-key` vào image.

---

## 3. Top 6 Lỗi Bắt buộc Phải Sửa Trước Khi Bảo vệ Capstone 1

| Ưu tiên | Issue ID | Hạng mục bắt buộc sửa | Lý do ưu tiên tuyệt đối |
|---|---|---|---|
| **1** | `DA-006` | Xóa ngay cơ chế tin tưởng header `X-User-Role` trong `document_approval_router.py:222,500–505` | **Lỗ hổng leo thang đặc quyền P0** — Standard User tự duyệt được mọi tài liệu chỉ bằng 1 HTTP header. |
| **2** | `DA-009`, `DA-010`, `DA-015` | Thu hồi phiên (`clear_active_session`) khi reset password, sửa `hash_otp` đánh dấu `is_used`, và hợp nhất 1 hàm Cypher Guard chặn đủ 10 từ khóa (gồm `CALL`, `LOAD`) | Đóng kín 3 lỗ hổng bảo mật thực tế trái ngược trực tiếp cam kết SRS `FR60`/`FR61`/`UC.26`. |
| **3** | `DA-007` | Sửa `approve_upload_request` không đánh dấu `APPROVED` khi Neo4j/Qdrant ingestion thất bại | Ngăn hỏng tính toàn vẹn dữ liệu đa kho (PostgreSQL vs Neo4j/Qdrant). |
| **4** | `DA-001`, `DA-002`, `DA-003` | Tạo 1 Alembic baseline migration sạch (thay thế stub `a93ce8369026`), đồng bộ FK & nullability giữa ORM và live PostgreSQL | Đảm bảo hệ thống khởi tạo sạch được từ đầu bằng `alembic upgrade head`. |
| **5** | `DA-016`, `DA-017`, `DA-018` | Dùng `import.meta.env.VITE_API_BASE` thay 9 chỗ hardcode `127.0.0.1:5000`, thêm `nginx.conf`, sửa `D:/data` → `${DATA_DIR:-./data}` trong `docker-compose.yml` | Đảm bảo bản đóng gói Docker chạy được ngoài `localhost` và trên Linux/WSL2. |
| **6** | Prompt 1 `P1-1..P1-5` | Cập nhật đồng bộ `DatabaseDesign_Ver1.2.docx` (vẽ lại sạch 3 ảnh sơ đồ) và `Architecture_Ver1.2.docx` (điền ô bảng trống, sửa 7 URL hỏng, CORS, VRAM, DB name) | Đưa toàn bộ bộ tài liệu kỹ thuật & thiết kế lên mức `≥ 88–90/100 PASS`. |
