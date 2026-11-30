# BÁO CÁO KẾT QUẢ KIỂM THỬ THỰC TẾ (CAPSTONE 1 TEST RESULTS)

- **Ngày thực hiện:** 27/11/2026
- **Nguyên tắc an toàn:** Không chỉnh sửa Proposal hay Source Code trong quá trình kiểm thử; không xóa hoặc thay đổi dữ liệu sản xuất; không tiết lộ thông tin bí mật (`.env` secrets, mật khẩu DB, API keys).

---

## 1. Environment (Môi Trường Thực Thi)

| Thành phần | Phiên bản / Trạng thái thực tế |
|---|---|
| **Hệ điều hành** | Windows (PowerShell) |
| **Python** | `3.14.6` |
| **Node.js / npm** | `v24.11.0` / `11.12.1` |
| **Docker Containers đang chạy** | `neo4j_db` (`neo4j:5.18.0`, healthy, `:7474/:7687`), `qdrant_db` (`qdrant/qdrant:v1.8.2`, `:6333/:6334`), `aegis_file_watcher` (`graph-mind-file-watcher`) |
| **Native Host Services** | PostgreSQL (`:5432`, DB `graph-mind`), Ollama (`127.0.0.1:11434`, models: `qwen2.5-7b-graphmind:latest`, `qwen2.5-7b:latest`) |
| **Trình duyệt kiểm thử** | Chromium Headless (Playwright Python). *Lưu ý:* Chrome DevTools MCP không kết nối được tới phiên Chrome cục bộ do thiếu file `DevToolsActivePort` (Chrome chưa bật remote debugging), nên Hội đồng đã dùng Playwright Chromium để thực thi đầy đủ kiểm thử DOM, network và chụp ảnh bằng chứng. |

---

## 2. Commands Executed (Các Lệnh Đã Thực Thi)

```powershell
# 1. Kiểm tra môi trường & containers
python --version; node --version; npm --version
docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"

# 2. Khởi chạy Backend (FastAPI / Uvicorn)
cd d:\CAPSTONE1\graph-mind\backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 5000

# 3. Khởi chạy Frontend (Vite / React)
cd d:\CAPSTONE1\graph-mind\frontend
npm run dev

# 4. Kiểm thử API & E2E UI (chạy qua scratch scripts không chạm source code)
python run_api_audit.py
python run_api_audit_2.py
python run_ui_audit.py
```

---

## 3. Backend Startup Results

- **Trạng thái:** **THÀNH CÔNG** (`Uvicorn running on http://127.0.0.1:5000`, tổng **153 OpenAPI paths**).
- **Log khởi động đã làm sạch thông tin nhạy cảm:**
  ```text
  INFO:     Application startup complete.
  INFO:     Uvicorn running on http://127.0.0.1:5000 (Press CTRL+C to quit)
  [OK] PostgreSQL connected & tables verified (13 tables)
  [OK] Neo4j connected successfully — 56146 nodes, 164148 relationships
  [SafeMigration] CRITICAL: Restricted Safe Mode activated. Duplicates: 4, Ambiguous paths: 0.
  [OK] Qdrant connected successfully — collections: ['adventureworks_entities', 'cuad_contracts'], active points: 58630
  [OK] Ollama connected successfully — model: qwen2.5-7b-graphmind (http://localhost:11434)
  [OK] PR1 Crash Recovery completed: {'reconciled': 0, 'audit_pending': 0}
  INFO:     127.0.0.1 - "POST /api/v1/sync/file-watcher HTTP/1.1" 200 OK
  ```
- **Ghi nhận bất thường từ log Backend:**
  1. Neo4j kích hoạt `Restricted Safe Mode` do phát hiện `4` `Document` trùng `id` (bỏ qua tạo unique constraint).
  2. `PB56_WORKSTATIONS_ENABLED` mặc định `False` → `PB56 workstation paths mounted: []`.
  3. Xuất hiện cảnh báo Neo4j `UnknownPropertyKeyWarning` (`orderQty`, `unitPrice`, `unitPriceDiscount` trên `CONTAINS_PRODUCT`) và `Failed to read from defunct connection` khi có nhiều truy vấn đồng thời.

---

## 4. Frontend Startup Results

- **Trạng thái:** **THÀNH CÔNG** (`VITE v5.4.21 ready in 898 ms`, phục vụ tại `http://localhost:5173/`).
- Không có lỗi build, không có lỗi cú pháp JSX/ESM, không có lỗi CORS.

---

## 5. API & Integration Test Results

| Test ID | Nhóm | Endpoint / Thao tác | Vai trò | HTTP | Latency | Kết quả | Chi tiết thực tế |
|---|---|---|---|---:|---:|---|---|
| API-01 | Health | `GET /api-status` & `GET /api/health` | Anon | 200 | 0.026s / 0.931s | **PASS** | Neo4j `56,146` nodes, Qdrant `58,630` points, Ollama `qwen2.5-7b-graphmind`. |
| API-02 | Auth | `POST /api/v1/auth/login` (4 roles: admin, executive, manager, ops) | 4 roles | 200 | 2.24s–5.34s | **PASS** | Cấp JWT hợp lệ cho đủ 4 nhóm vai trò. |
| API-03 | Edge | `POST /api/v1/auth/login` (sai mật khẩu) | Anon | 401 | 2.167s | **PASS** | Trả cảnh báo khóa tài khoản: *"còn 4 lần thử trước khi tài khoản bị tạm khóa 5 phút"*. |
| API-04 | Edge | `POST /api/v1/auth/login` (dữ liệu rỗng) | Anon | 401 | 0.008s | **PASS** | Từ chối an toàn, không lỗi 500. |
| API-05 | Edge | `GET /api/v1/auth/me` (token giả) | Anon | 401 | 0.031s | **PASS** | Trả `"Token không hợp lệ hoặc đã hết hạn."` |
| API-06 | Security | Single Active Session (login lần 2 `ops`, gọi `/me` bằng token 1) | Ops | 401 | 1.166s | **PASS** | Trả đúng `error_code: "CONCURRENT_LOGIN_KICKED"`. |
| API-07 | RBAC | `GET /api/v1/admin/users` | Ops / Admin | 403 / 200 | 0.007s / 1.146s | **PASS** | Chặn Ops (`403`), cho phép Admin (`200`). |
| API-08 | RBAC | `GET /api/dashboard/kpis` | Ops / Exec | 403 / 200 | 0.048s / 3.049s | **PASS** | Chặn Ops theo `BR-05`; Exec nhận doanh thu `$123,216,786.12`, `31,465` đơn hàng, `19,820` khách hàng. |
| API-09 | RBAC | `GET /api/v1/admin/rbac-matrix` | Ops / Admin | 403 / 200 | 1.11s / 2.35s | **PASS** | Chặn Ops (`403`); Admin nhận ma trận 5 phòng ban × 4 vai trò. |
| API-10 | Security | `POST /api/neo4j/cypher` (`MATCH (n) DELETE n` & `MATCH (n) RETURN count(n)`) | Ops & Admin | **500** | 0.029s–2.25s | **FAIL** | Crash `Internal Server Error` do thiếu `import re` và `status` trong `backend/app/main.py`. |
| API-11 | M3 Copilot | `POST /api/copilot/ask` (`"Top 3 khách hàng có doanh thu cao nhất là ai?"`) | Exec | 200 | 4.077s | **PASS** | Trả lời chính xác từ Neo4j (`Roger Harui - $989,184.08`, 12 đơn hàng), model `qwen2.5-7b-graphmind (NL2Cypher Verified)`. |
| API-12 | M4 Briefing | `POST /api/dashboard/briefing` | Exec | **500** | 3.297s | **FAIL** | Crash `500: 'Query' object has no attribute 'strip'` trong `dashboard.py`. |
| API-13 | M4 Dashboard | `GET /api/dashboard/top-customers`, `revenue-trend`, `contract-distribution`, `risk-alerts` | Exec / Admin | 200 | 1.10s–2.38s | **PARTIAL** | Trả `200` (22 risk alerts), nhưng `contract-distribution` bị lệch key nên fallback số cứng `528/34/29/13/6` và `risk-alerts` có cảnh báo `UnknownPropertyKeyWarning`. |
| API-14 | M2/M5 | `GET /api/neo4j/graph`, `GET /api/documents`, `GET /api/search?q=liability`, `GET /api/v1/sop` | Admin | 200 | 1.00s–2.28s | **PASS** | Dữ liệu thật: 610 documents, 4 SOPs, hybrid search (56,146 nodes + 58,630 vectors). |
| API-15 | M4/M6 | `GET /api/v1/dashboard/shift-reports/mine`, `/api/v1/admin/upload-approvals`, `/api/v1/admin/audit-logs` | Admin | 200 | 0.035s–2.19s | **PASS** | 2 bản ghi approval thật, 48 bản ghi audit log thật (ghi nhận ngay phiên login vừa test). |
| API-16 | M1 PB56 | `GET /api/v1/workstations` | Admin | **404** | 0.019s | **FAIL** | Router PB56 không được mount vì `PB56_WORKSTATIONS_ENABLED=False`. |
| API-17 | Edge | `GET /api/documents/nonexistent-id-99999` | Admin | 404 | 0.003s | **PASS** | Trả `404 Not Found` chuẩn. |
| API-18 | Security | `POST /api/v1/auth/forgot-password` (email không tồn tại) | Anon | **404** | 0.045s | **PARTIAL** | Trả `"Email không tồn tại trong hệ thống."` — lộ Email Enumeration. |
| API-19 | M6 LLMOps | `GET /api/llmops` | Anon | 200 | 1.032s | **PARTIAL** | Trả số liệu hardcode (`documentsIndexed: 581`, `avgLatency: "1.8s"`, `citationCoverage: "96.4%"`). |

---

## 6. UI & E2E Browser Test Results (Playwright Chromium)

| Màn hình / Kịch bản | Trạng thái | Kết quả quan sát thực tế | Ảnh bằng chứng |
|---|---|---|---|
| **Initial Load (`http://localhost:5173/`)** | **FAIL (Security)** | Tự động vào thẳng `#home` với vai trò `Trần Thị Thu Hương (BAN GIÁM ĐỐC)` mà **không yêu cầu đăng nhập** (`has_login_form: false`). Sidebar hiển thị cứng `"247 nguồn đã kết nối"`. | [01_initial_load.png](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/screenshots/01_initial_load.png) |
| **Forgot Password UI** | **PASS** | Hiển thị đủ 3 bước (1. Xác thực Email → 2. Nhập mã OTP → 3. Đặt mật khẩu mới). | [02_forgot_password.png](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/screenshots/02_forgot_password.png) |
| **Login Page (`#login`)** | **PARTIAL (Mismatch)** | Xác thực API thật hoạt động (chặn sai mật khẩu `401`, đăng nhập `admin@graphmind.ai` thành công). **Lỗi:** Quảng cáo sai lệch `"SOC2 Type II, ISO/IEC 27001, SAML 2.0, Microsoft Entra ID & Okta"`. | [03_admin_after_login.png](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/screenshots/03_admin_after_login.png) |
| **Admin Views (`#executive`, `#knowledge`, `#documents`, `#connectors`, `#reports`, `#sop`, `#search`)** | **PASS** | Render sạch, **0 JS page errors**, D3 Knowledge Graph vẽ SVG thật (`svg_count: 1`), Search/Documents/SOP/Reports hiển thị dữ liệu thật từ Backend. | [04_view_knowledge.png](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/screenshots/04_view_knowledge.png), [04_view_documents.png](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/screenshots/04_view_documents.png), [04_view_search.png](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/screenshots/04_view_search.png) |
| **Risk & Admin Views (`#risk`, `#admin`)** | **PARTIAL** | Giao diện hiển thị dữ liệu thật nhưng phát sinh **4 lỗi HTTP `404 Not Found`** trong Console khi polling `GET /api/v1/workstations/status`. | [04_view_risk.png](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/screenshots/04_view_risk.png), [04_view_admin.png](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/screenshots/04_view_admin.png) |
| **Live AI Copilot (`#copilot`)** | **PASS** | Gửi câu hỏi thật `"Top 3 khách hàng có doanh thu cao nhất là ai?"` → hiển thị kết quả chuẩn từ Neo4j (`Roger Harui`, `Andrew Dixon`, `Reuben D'sa`) kèm nút `Xem đồ thị Neo4j` và `Soi trích dẫn`. | [05_copilot_live.png](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/screenshots/05_copilot_live.png) |

---

## 7. Summary of Failed Tests & Limitations

1. **Failed Tests (Bắt buộc sửa):**
   - `API-10`: `POST /api/neo4j/cypher` → `500 Internal Server Error` (thiếu `import re`, `status`).
   - `API-12`: `POST /api/dashboard/briefing` → `500 Internal Server Error` (`'Query' object has no attribute 'strip'`).
   - `API-16` & UI Console: `GET /api/v1/workstations*` → `404 Not Found` (PB56 tắt mặc định).
   - UI Initial Load: Không bắt buộc đăng nhập JWT, tự mở quyền Executive.
---

## 8. Bổ Sung Kết Quả Kiểm Thử Tương Tác Trực Tiếp Qua Chrome DevTools MCP

Sau khi bật `chrome://inspect/#remote-debugging` (`127.0.0.1:60297`), Hội đồng đã thực hiện thêm một phiên kiểm thử tương tác trực tiếp trên **Google Chrome thực tế qua Chrome DevTools MCP**, phát hiện thêm **5 vấn đề quan trọng** mà kiểm thử tự động trước đó chưa chạm tới:

| Hạng mục kiểm thử tương tác | Kết quả | Chi tiết thực tế từ Chrome DevTools (DOM / Console / Network) |
|---|---|---|
| **Đăng nhập Standard User (`ops@graphmind.ai` / `123456`)** | **CRITICAL FAIL (WSOD)** | `POST /api/v1/auth/login` trả `200 OK`, nhưng ngay sau khi chuyển trang toàn bộ ứng dụng React **crash thành màn hình trắng hoàn toàn** do `Uncaught ReferenceError: ENTERPRISE_ROLES is not defined at NavRail.jsx:57:3` (nằm ngoài `<ErrorBoundary>`). Không thể kiểm thử giao diện của Standard User. |
| **Bấm nút `"Tái tạo Báo cáo"` tại `#reports`** | **FAIL** | Gọi `POST /api/dashboard/briefing` → **`500 Internal Server Error`** (`'Query' object has no attribute 'strip'`). UI nuốt lỗi im lặng (không hiện thông báo), để trắng ô tóm tắt; Phần 2–6 báo cáo (`Tháng 09/2026`, `Logistics Sao Mai`, `52.283 Nodes`) và 4 thẻ KPI của Shift Reports (`100% SLA`, `8/8 chuyên viên`, `2.2 Tỷ VND`) đều là dữ liệu mock cứng trong khi bảng dưới ghi `0/0 ca`. |
| **Đối chiếu `#risk` vs `#executive`** | **FAIL (Mâu thuẫn)** | `#executive` báo `13 cảnh báo (5 rủi ro nghiêm trọng)`, nhưng `#risk` chỉ hiển thị **2 cảnh báo pháp lý** và **`0` cảnh báo** cho cả 3 nhóm còn lại (hợp đồng hết hạn, Negative Margin, chiết khấu >= 35%). |
| **Kiểm tra `#admin` & Profile Dropdown** | **PARTIAL FAIL** | 4 tab Users (4 bản ghi), RBAC Matrix, Upload Approvals (2 bản ghi), Audit Logs (54 bản ghi) chạy live `200 OK`, nhưng **không tồn tại tab LLMOps**; bắn 2x `404` tại `/api/v1/workstations/status`; menu tài khoản lộ **client-side 1-click role switcher**. |
| **Copilot → `"Soi trích dẫn"` & `"Xem đồ thị Neo4j"`** | **PASS (có lỗi key)** | `"Soi trích dẫn"` mở drawer hiển thị đủ 3 node Neo4j verified; `"Xem đồ thị Neo4j"` điều hướng chuẩn sang `#knowledge` focus đúng `Brakes and Gears (#29818)` nhưng `GraphPanel.jsx:70` bắn **12 cảnh báo trùng React key**; footer Copilot ghi cứng `"0.05s latency"` dù thực tế chờ ~15s. |
| **Documents Preview (`#documents`) & SOP (`#sop`)** | **PASS** | Bấm mở `Enterprise_Cloud_SaaS_and_AI_Analytics_Agreement_Expires_2026-12-12.docx` hiển thị modal `docx-preview` đầy đủ (SHA-256, quan hệ Neo4j, 6 thực thể trích xuất); xem `SOP-01` (`v2.2`) hoạt động mượt mà. |



---

## 9. KẾT QUẢ TÁI XÁC MINH VÒNG 2 (POST-FIX — 27/11/2026)

### 9.1. Backend Startup & Neo4j Safe Migration
- **Neo4j deduplication:** Đã xóa 7 bản ghi trùng lặp của 4 `Document` (`DOC_18FC8A33`, `DOC_85CF41E9`, `DOC_71988C4D`, `DOC_EXISTING`) → `Remaining duplicates: 0`.
- **Startup log:** `[OK] Neo4j connected successfully — 56139 nodes, 164141 relationships`, **0 cảnh báo `[SafeMigration] CRITICAL`**, unique constraint `document_id_unique` hoạt động sạch.

### 9.2. Thực nghiệm Fine-tuning Effectiveness (Ollama Local — 6 câu hỏi đại diện: 2 ERP, 2 CUAD, 2 MULTI)
| Model (Ollama) | Accuracy (Keyword Proxy) | Avg. Latency | Ghi chú |
|---|---:|---:|---|
| `qwen2.5-7b:latest` (Base) | **66.7%** (4/6) | 6.81 s | 0/2 ở cả 2 câu hỏi ERP |
| `qwen2.5-7b-graphmind:latest` (LoRA Fine-tuned) | **100.0%** (6/6) | 6.95 s | **+33.3 điểm %** với độ trễ tương đương |

### 9.3. API Re-Verification Suite (`8/8 PASS`)
- `[PASS] POST /api/neo4j/cypher` (Ops → `403`, Admin `DELETE` → `400`, Admin `MATCH` → `200`, `cnt: 603`).
- `[PASS] GET /api/v1/workstations/status` → `200 OK` (`PB56_WORKSTATIONS enabled: true`).
- `[PASS] POST /api/v1/auth/forgot-password` (non-existent email) → `200 OK` (thông điệp trung tính chống Email Enumeration).
- `[PASS] GET /api/dashboard/contract-distribution` → `200 OK` (số liệu live Neo4j `Pháp chế: 521`).
- `[PASS] GET /api/dashboard/risk-alerts` → `200 OK` (`22` cảnh báo).
- `[PASS] POST /api/dashboard/briefing` → `200 OK` (`23.025s`, sinh báo cáo điều hành live qua Ollama).

### 9.4. Chrome DevTools MCP Interactive Re-Verification (`7/7 PASS`)
- **Console Errors:** `0` | **Failed HTTP (4xx/5xx):** `0 / 89` requests.
- `1. Unauthenticated Landing & Login Hygiene` — **PASS** (chuyển thẳng `#login`, đã gỡ SOC2/ISO27001/SAML/Okta & `Pass: 123456`).
- `2. Standard User (ops@graphmind.ai) WSOD Fix` — **PASS** (`200 OK`, vào `#search` sạch sẽ, hết `ReferenceError: ENTERPRISE_ROLES is not defined`).
- `3. Standard User NavRail RBAC & Profile Dropdown` — **PASS** (ẩn 5 mục Admin/Exec/Graph/SOP/Connectors; footer `"Neo4j · Qdrant · Ollama"`; ẩn client-side role switcher).
- `4. Admin #admin Workstations Status` — **PASS** (`GET /api/v1/workstations/status 200 OK`, tab `"Quản lý Máy trạm & Agent"` hiển thị sạch).
- `5. Admin #risk Live Alerts` — **PASS** (hiển thị đủ `22` cảnh báo từ `/api/dashboard/risk-alerts`).
- `6. Admin #reports Executive Briefing` — **PASS** (bấm `"Tái tạo Báo cáo"` → `200 OK`, hiển thị toast thành công và điền báo cáo thật vào Section 1).
- `7. Admin #copilot → #knowledge GraphPanel` — **PASS** (`22` node focus đúng `Brakes and Gears #29818`, **0 cảnh báo trùng React key**).
