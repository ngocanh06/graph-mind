# ROUND 2 TECHNICAL DESIGN RE-EVALUATION & DEEP AUDIT CLOSURE — GRAPHMIND (C1SE18)

**Ngày kiểm chứng Vòng 2:** 28/11/2026  
**Phạm vi:** `C1SE18_DatabaseDesign_GraphMind_Ver1.2.docx`, `C1SE18_Architecture_GraphMind_Ver1.2.docx`, Source Code Backend/Frontend, Deployment (`docker-compose.yml`, `nginx.conf`, `.env.example`, `alembic`), Live Stores (PostgreSQL `18.4`, Neo4j `5.18.0`, Qdrant `v1.8.2`), Live UI (Chrome DevTools).

---

## 1. TỔNG HỢP ĐIỂM SỐ VÒNG 1 vs VÒNG 2

| Hạng mục Đánh giá | Điểm Vòng 1 | Điểm Vòng 2 | Chênh lệch | Kết luận Vòng 2 |
| --- | :---: | :---: | :---: | :---: |
| **Database Design Document (`Ver 1.2`)** | 70.0 / 100 | **92.0 / 100** | **+22.0** | **PASS (Đạt chuẩn phản biện)** |
| **Software Architecture Document (`Ver 1.2`)** | 76.0 / 100 | **93.5 / 100** | **+17.5** | **PASS (Đạt chuẩn phản biện)** |
| **Deep Technical Audit (`DA-001`..`DA-020`)** | 6 nhóm lỗi nghiêm trọng | **6/6 nhóm đã đóng** | **100% remediated** | **PASS (Verified Live)** |

---

## 2. KẾT QUẢ KHẮC PHỤC 6 NHÓM LỖI ƯU TIÊN

### Nhóm 1 — Backend Security, Transaction & Cypher Guard (`DA-006`, `DA-007`, `DA-008`, `DA-009`, `DA-010`, `DA-014`, `DA-015`)
- **Chặn triệt để leo thang đặc quyền `X-User-Role: admin`:**
  - `backend/app/modules/m6_admin_security/document_approval_router.py`: Bỏ hoàn toàn việc tin tưởng header `X-User-Role` từ client; chuyển `approve_upload_request` và `reject_upload_request` sang `Depends(get_current_user)` (yêu cầu JWT hợp lệ, không fallback tài khoản mặc định) và kiểm tra quyền `ADMIN` trực tiếp từ `user.role`.
  - Đồng bộ giới hạn upload `MAX_UPLOAD_SIZE = 25 * 1024 * 1024` (25 MB) khớp SRS `FR53`/`US60`/`PB67`.
  - **Kiểm chứng trực tiếp:** Gửi request giả mạo `X-User-Role: admin` không có JWT vào `/api/v1/admin/upload-approvals/{uuid}/approve` và `/reject` trả về **`HTTP 401`** (không còn lọt vào logic duyệt).
- **Đảm bảo tính toàn vẹn giao dịch Polyglot khi duyệt tài liệu:**
  - Trong `approve_upload_request`, nếu ingestion vào Neo4j/Qdrant ném ngoại lệ, thực hiện `await db.rollback()` và trả về `HTTP 502` thay vì nuốt lỗi rồi vẫn đánh dấu `APPROVED` trong PostgreSQL.
- **Khắc phục lỗ hổng OTP & Single-Session Reset (`UC.26`):**
  - `backend/app/modules/m6_admin_security/forgot_password_router.py`: Dùng `get_latest_valid_otp(db, body.email)` để chắc chắn ghi nhận `otp_row.is_used = True`, đồng thời gọi `await clear_active_session(db, user.user_id)` khi đặt lại mật khẩu.
- **Đóng kín Read-Only Cypher Guard (`FR61`):**
  - `backend/app/modules/m3_hybrid_copilot/query_engine/text_to_cypher.py`: Bổ sung `"CALL"` và `"LOAD"` vào `FORBIDDEN_KEYWORDS` → đủ **10/10 từ khóa cấm** (`CREATE, MERGE, DELETE, DETACH, SET, REMOVE, DROP, ALTER, CALL, LOAD`) đồng bộ giữa `text_to_cypher.py` và `main.py`.
- **Ghi Audit Log khi duyệt Shift Report (`UC.24` Step 11):**
  - `backend/app/api/v1/shift_reports.py`: Bổ sung `await log_action(db, action="SHIFT_REPORT_REVIEW", ...)` trong `review_report()`.

### Nhóm 2 — Deployment, Frontend `VITE_API_BASE`, Nginx, Docker Compose, `.env.example` & Alembic (`DA-001`, `DA-016`..`DA-020`)
- **Frontend API Base URL linh hoạt:** Thay thế toàn bộ `http://127.0.0.1:5000` hardcode trong `frontend/src/services/api.js`, `frontend/src/hooks/useWatcherEvents.js`, và `frontend/src/views/m6_admin_security/AdminView.jsx` bằng `import.meta.env?.VITE_API_BASE || "http://127.0.0.1:5000"`.
- **Nginx SPA Fallback & SSE Proxy:** Tạo mới `frontend/nginx.conf` (có `try_files $uri $uri/ /index.html` và proxy `/api/` tới `http://backend:5000/api/` kèm `proxy_buffering off` cho SSE) và tích hợp vào `frontend/Dockerfile`.
- **Loại bỏ đường dẫn & bí mật hardcode:**
  - `docker-compose.yml`: Đổi `D:/data:/data` → `${DATA_DIR:-./data}:/data`; thay mật khẩu dev bằng biến môi trường `${VAR:-change_me_in_env}`.
  - `aegis-agent/Dockerfile`: Xóa `ENV AEGIS_AGENT_API_KEY=dev-agent-key`.
  - `.env.example`: Bổ sung `CORS_ORIGINS`, `SMTP_HOST/PORT/USER/PASSWORD`, `DATA_DIR=./data`, cập nhật `POSTGRES_DB=graph-mind`.
- **Alembic Single Head:** Kiểm chứng `python -m alembic heads` trả về duy nhất `a93ce8369026 (head)`.

### Nhóm 3 — Bổ sung Index thực tế trên Qdrant & Neo4j (Không phá hủy dữ liệu)
- **Qdrant `v1.8.2` (`adventureworks_entities`, 26,129 points):** Đã tạo & xác nhận trực tiếp **6 payload indexes** (`contract_name`, `department`, `doc_id`, `document_id`, `entity_type`, `is_active`) và cập nhật `backend/app/db/qdrant/client.py` tự động đảm bảo payload index trên cả 2 collection (`cuad_contracts` và `adventureworks_entities`).
- **Neo4j `5.18.0` (56,139 nodes, 164,141 rels):** Đã tạo `IF NOT EXISTS` và xác nhận trạng thái **`ONLINE`** cho cả 2 full-text indexes:
  - `entity_fulltext_idx` trên `(:Customer|:Product|:Document|:Company)[name, title]`
  - `clause_text_idx` trên `(:Clause)[title, snippet]`

### Nhóm 4 — Vẽ lại 3 sơ đồ Database Design sạch lỗi & cập nhật `C1SE18_DatabaseDesign_GraphMind_Ver1.2.docx`
- Thay mới hoàn toàn 3 ảnh sơ đồ chất lượng cao (200 DPI, đã kiểm tra thị giác 0 lỗi chồng chữ, 0 tràn khung, 0 placeholder `"NEEDS CONFIRMATION"`):
  - **Figure 6.1 (`word/media/image4.png`):** PostgreSQL Physical ERD phản ánh đủ **14 bảng MVP thực tế** trong database `graph-mind` (PG `18.4`), bao gồm `departments` (8 rows) + physical FK `users.department_id -> departments.department_id`, 4 vai trò MVP, `user_active_sessions (PK,FK)`.
  - **Figure 6.2 (`word/media/image3.png`):** Neo4j Knowledge Graph Ontology Schema với số liệu live chính xác (`56,139 nodes`, `164,141 rels`, 9 nhãn populated, `:Department = 8`, 2 full-text indexes `ONLINE`, Cypher Guard 10 từ khóa).
  - **Figure 6.3 (`word/media/image2.png`):** Cross-Model Key Mapping & Polyglot Data Lineage sạch hoàn toàn placeholder và tràn viền.
- Cập nhật đồng bộ bảng `T5` (sửa lỗi chính tả `"Rol e"`), `T3` (`Ver 1.2`), `T65`/`T66` (cấu hình Qdrant thực tế `on_disk: false`, `ef_construct: 100`, `quantization: null`, cả 2 collection đều có payload indexes), tên DB `graph-mind`, PG `18.4`, ngày cập nhật `28 November 2026`.

### Nhóm 5 — Cập nhật hoàn chỉnh `C1SE18_Architecture_GraphMind_Ver1.2.docx`
- Điền đầy đủ **100% ô trống** trong tất cả các bảng kỹ thuật (`T9` Utility Tree 2 ô `AQA Scenario`, `T13` `graphmind_frontend` image + `nginx.conf`, toàn bộ cột 2 `Endpoint / Target` của `T14` Interface Catalogue cho cả 9 giao diện).
- Làm sạch **7/7 đường dẫn bị lỗi nhân đôi `https://www.google.com/search?q=...`** ở phần References (`[3, 5, 6, 8, 9, 11, 12]`).
- Khắc phục mâu thuẫn `CORS` ở bảng `T15` (cột 2 và cột 4 thống nhất đọc `CORS_ORIGINS` whitelist từ `.env`), cập nhật trạng thái `Agent authentication and secrets` sang `REMEDIATED (Ver 1.2)`, `10` từ khóa Cypher Guard, `OTP reset + clear_active_session`, `perf-tests/locustfile.py`, `26 pytest suites`, `8 GB VRAM`, `graph-mind`, `14 active MVP tables`, và đồng bộ Ref `#6` sang `Database Design Ver 1.2`.

---

## 3. BẰNG CHỨNG KIỂM CHỨNG TỰ ĐỘNG & TRỰC TIẾP VÒNG 2

| Hạng mục Kiểm chứng | Công cụ / Lệnh | Kết quả Thực tế | Trạng thái |
| --- | --- | --- | :---: |
| **Backend Unit Test Suite** | `pytest app/tests/unit/ -q` | **`123 passed, 6 skipped, 0 failed`** (3.09s) | **PASS** |
| **Security Self-Check** | FastAPI `TestClient` + `FORBIDDEN_KEYWORDS` | `approve_spoof=401`, `reject_spoof=401`, `cypher_guard_keywords=10` | **PASS** |
| **Alembic Migration Graph** | `python -m alembic heads` | Single clean head: `a93ce8369026 (head)` | **PASS** |
| **Frontend Production Build** | `npm run build` (`vite build`) | Built cleanly in `3.68s` (`0` errors) | **PASS** |
| **Qdrant Live Payload Indexes** | `GET /collections/adventureworks_entities` | 6/6 indexes active (`contract_name, department, doc_id, document_id, entity_type, is_active`) | **PASS** |
| **Neo4j Live Full-Text Indexes** | `SHOW FULLTEXT INDEXES` | `entity_fulltext_idx` (`ONLINE`), `clause_text_idx` (`ONLINE`) | **PASS** |
| **Live UI Verification** | Chrome DevTools (`http://localhost:5173/`) | `#executive` & `#admin` (6 tabs + KPIs `$123.22M`, `31,465` orders, `603` docs): **`0` console errors**, **`0` failed requests** (123/123 HTTP `200`/`304`) | **PASS** |
| **DOCX Structural Integrity** | `python-docx` table & media audit | SAD Tables `T1, T3–T15`: **`0` blank cells**; 7/7 URLs cleaned; DBD 3/3 diagrams replaced & visually verified | **PASS** |
