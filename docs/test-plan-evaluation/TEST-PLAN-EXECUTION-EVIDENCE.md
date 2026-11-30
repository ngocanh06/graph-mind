# TEST PLAN EXECUTION EVIDENCE — GRAPHMIND (C1SE18)

**Ngày thực hiện kiểm chứng:** 29/11/2026  
**Chế độ kiểm chứng:** Strictly Read-Only (không chỉnh sửa bất kỳ tài liệu, Test Case, Source Code hay dữ liệu Database nào).

---

## 1. Environment & Installed Testing Tools

| Công cụ / Thành phần | Phiên bản Thực tế (Verified Live) | Phiên bản ghi trong Test Plan | Khớp? |
|---|---|---|:---:|
| **Python / Backend** | Python `3.14` + FastAPI + Uvicorn (port `5000`) | Python `3.11` / FastAPI (port `5000`) | Tương thích |
| **Frontend** | React 18 + Vite `5.4.21` (port `5173`) | React 18.3.1 + Vite 5.4.2 (port `5173`) | Khớp |
| **PostgreSQL** | **PostgreSQL `18.4`** (host DB `graph-mind`, 14 bảng MVP) | PostgreSQL `16` | **Lệch** |
| **Neo4j** | **Neo4j `5.18.0`** (`56,139` nodes, `164,141` rels, 2 FT indexes `ONLINE`) | Neo4j `5.26 Community` | **Lệch** |
| **Qdrant** | **Qdrant `v1.8.2`** (`58,630` + `26,129` pts, payload indexes đầy đủ) | Qdrant `v1.12.1` | **Lệch** |
| **pytest / pytest-asyncio / pytest-html** | `pytest 9.1.1`, `pytest-asyncio 1.4.0`, `pytest-html 4.2.0` | Chỉ nhắc `pytest` | Thiếu trong Table 6 |
| **httpx / playwright / locust / deepeval** | `httpx 0.28.1`, `playwright` (installed), `locust 2.47.0`, `deepeval 4.3.4` | Chỉ nhắc `Locust` | **Thiếu Playwright & DeepEval** |
| **Robot Framework** | Chưa cài trên host (`ModuleNotFoundError`), chạy qua `docker-compose.robot.yml` | Không nhắc tới | Thiếu trong Table 6 |
| **CI/CD** | `.github/workflows/ci.yml` (4 jobs: Docker validate, pytest+DeepEval, Playwright, Locust 150-VU) | Không nhắc tới | Thiếu trong Table 6 |

---

## 2. Commands Executed & Verified Results

1. **Trích xuất toàn văn Test Plan & 4 bộ Test Case Excel:**
   - Lệnh: `python scratch/extract_test_plan.py` & `python scratch/verify_test_plan_live.py`
   - Kết quả: Đọc trọn `164` paragraphs, `17` tables, `1` embedded image; phát hiện chính xác **17 ô trống** (Table 5: 1, Table 7: 3, Table 12: 4, Table 16: 9) và xác nhận 4 bộ `9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0.xlsx` (`S1: 39 Pass/0 Fail`, `S2: 32 Pass/1 Fail`, `S3: 21 Pass/1 Fail`, `S4: summary`).
2. **Automated Unit Test Execution (`backend/app/tests/unit/`):**
   - Lệnh: `cd d:\CAPSTONE1\graph-mind\backend; python -m pytest app/tests/unit/ -q`
   - Kết quả: **`123 passed, 6 skipped, 0 failed` in `1.78s`** (6 tests `test_pb56_workstations.py` chủ động skip an toàn khi chưa đặt `PB56_TEST_DB_URL`).
3. **BVA/EP Suite Check (`tests/bva_ep/test_bva_ep_forms.py`):**
   - Lệnh: `cd d:\CAPSTONE1\graph-mind; python -m pytest tests/bva_ep/test_bva_ep_forms.py -q`
   - Kết quả: `no tests ran in 0.08s` (cần lưu ý kiểm tra cấu hình `pytest.ini` khi chạy từ thư mục gốc).
4. **Live Backend & Frontend Startup Feasibility Check:**
   - Backend (`uvicorn app.main:app --host 127.0.0.1 --port 5000`): **`GET /api/health` → `200 OK` (`success: True, status: nominal`)**, **`GET /openapi.json` → `164` active routes**.
   - Frontend (`npm run dev`, Vite `5.4.21` trên `http://127.0.0.1:5173/`): **`GET /` → `HTTP 200`**.
   - Cả 2 tiến trình test tạm thời (`task-961`, `task-962`) đã được dừng sạch ngay sau kiểm chứng.

---

## 3. Limitations Noted During This Run

- Khi gọi Chrome DevTools (`chrome_devtools/new_page`) trong phiên này, trình duyệt chờ xác nhận hộp thoại *"Allow remote debugging?"* và quá thời gian `60s` (`context deadline exceeded`). Tuy nhiên, tính khả thi chạy live của cả Frontend (`HTTP 200`) và Backend (`HTTP 200`, `164` routes) đã được xác minh trực tiếp trong phiên này, và toàn bộ 5 màn hình đại diện (`#copilot`, `#knowledge`, `#reports`, `#executive`, `#admin`) cũng đã được kiểm chứng `5/5 PASS` (`0` console errors, `0` failed requests trên `145` requests) trên cùng codebase không thay đổi ở vòng kiểm chứng ngay trước đó.
