# SPRINT BACKLOG EXECUTION EVIDENCE — GRAPHMIND (C1SE18)

**Ngày thực hiện kiểm chứng:** 28/11/2026  
**Chế độ kiểm chứng:** Strictly Read-Only (không chỉnh sửa bất kỳ file Sprint Backlog, tài liệu, Source Code hay dữ liệu Database nào trong suốt quá trình đánh giá).

---

## 1. Environment

- **OS:** Windows (Workspace `d:\CAPSTONE1\graph-mind`)
- **Backend:** Python 3.14 + FastAPI + Uvicorn (`http://127.0.0.1:5000`)
- **Frontend:** Node.js + React + Vite v5.4.21 (`http://localhost:5173`)
- **Databases (Running Live):**
  - PostgreSQL `18.4` (`graph-mind`, 14 active MVP tables, Alembic head `a93ce8369026`)
  - Neo4j `5.18.0` (`bolt://127.0.0.1:7687`, `56,139` nodes, `164,141` relationships, 2 `ONLINE` full-text indexes)
  - Qdrant `v1.8.2` (`http://127.0.0.1:6333`, `cuad_contracts`: `58,630` pts, `adventureworks_entities`: `26,129` pts, payload indexes đầy đủ)
  - Ollama (`qwen2.5-7b-graphmind`, local GGUF Q4_K_M)

---

## 2. Commands Executed & Results

### 2.1. Excel Workbook Extraction & `excel-skill` Structural Audit
- **Lệnh:**
  - `python scratch/extract_sprint_backlogs.py`
  - `python .agents/skills/excel-skill/scripts/analyze.py final_document/10. SPRINT BACKLOG/C1SE18_Sprint{1..4}_GraphMind_Final.xlsx`
  - `python scratch/verify_sprint_deliverables.py`
- **Kết quả:**
  - 4/4 workbook mở đọc sạch ở cả 2 chế độ `data_only=False` (formulas) và `data_only=True` (cached values): **`0` formula errors (`#REF!`, `#DIV/0!`, `#VALUE!`, `#NAME?`)**.
  - `analyze.py`: `errors=0, warnings=0`, phát hiện `108` cảnh báo cấu trúc `[XA008]` (merged cells `B:C` trong vùng dữ liệu).
  - Tổng hợp công số: `125 tasks`, `898.0h Estimate`, `967.0h Actual` (S1: 192/208h, S2: 250/269h, S3: 235/252h, S4: 221/238h) so với `710h` trong `PRODUCT BACKLOG_ver1.2.xlsx` & `ProjectPlan_Ver1.2.docx`.

### 2.2. Backend Startup & API Verification
- **Lệnh khởi chạy:** `cd d:\CAPSTONE1\graph-mind\backend; python -m uvicorn app.main:app --host 127.0.0.1 --port 5000`
- **Kiểm chứng API:**
  - `GET http://127.0.0.1:5000/api/health` → **`HTTP 200 OK`**:
    `{"success":true,"data":{"status":"nominal","uptime":"99.98%","activeSources":581,"reasoningEngine":"Python Hybrid GraphRAG v2.6",...}}`
  - `GET http://127.0.0.1:5000/openapi.json` → **`164` active API endpoints**.
- **Automated Unit Tests (xác minh gần nhất trên cùng codebase):**
  - `python -m pytest app/tests/unit/ -q` → **`123 passed, 6 skipped, 0 failed` (3.09s)**.
  - Security self-check (`X-User-Role: admin` spoofing) → `approve_spoof=401`, `reject_spoof=401`, `cypher_guard_keywords=10`.

### 2.3. Frontend Startup & Chrome DevTools Live UI Verification
- **Lệnh khởi chạy:** `cd d:\CAPSTONE1\graph-mind\frontend; npm run dev` (`VITE v5.4.21 ready in 482 ms` tại `http://localhost:5173/`).
- **Kiểm chứng trực tiếp qua Chrome DevTools (tất cả 5 phân hệ Sprint 1–4):**
  1. **`#copilot` (Sprint 2–3):** **PASS** — `/api/copilot/sessions [200]`, hiển thị Personal/Department Pinned sessions, câu trả lời Hybrid GraphRAG, confidence `90%`, `3 Trích dẫn nguồn`, liên kết Neo4j.
  2. **`#knowledge` (Sprint 2–3):** **PASS** — `/api/neo4j/status [200]`, `/api/neo4j/graph [200]`, đồ thị live (`55.342` nodes tổng, `60 nodes · 48 liên kết` trên canvas), bộ lọc RBAC/Entity/Domain, hàng đợi duyệt (`4`), Cypher Console.
  3. **`#reports` (Sprint 3):** **PASS** — Chuyển đổi `Báo Cáo Chiến Lược Ban Giám Đốc` / `Báo Cáo Cấp Phòng Ban`, bảng đối soát 3 tầng, số liệu SecOps đồng bộ live.
  4. **`#executive` (Sprint 4):** **PASS** — `/api/dashboard/* [200]`, KPI live (`$123.22M` / `31,465` đơn hàng, `521` hợp đồng CUAD / `1,813` điều khoản, `88.7%` compliance, `22` cảnh báo rủi ro, `603` tài liệu), biểu đồ Revenue Trend & Top 5 Customers.
  5. **`#admin` (Sprint 2–4):** **PASS** — Đủ 6 tab (`Ma trận Phân quyền Tri thức`, `Phê duyệt Tài liệu`, `Quản lý Máy trạm & Agent`, `Người dùng & Vai trò`, `Nhật ký Kiểm toán`, `LLMOps & Hiệu năng AI`), `/api/v1/admin/users [200]`, `/api/v1/admin/upload-approvals [200]`, `/api/v1/workstations/status [200]`.
- **Tổng hợp Chrome DevTools:**
  - **Console Errors:** **`0`**
  - **Failed Network Requests (`status >= 400`):** **`0`** (`145/145` requests trả về `200`/`302`/`304`).
  - **Trạng thái server sau kiểm chứng:** Cả Backend (`task-838`) và Frontend (`task-839`) đã được dừng sạch.

### 2.4. Repository Artifacts Verification (Research & Testing Deliverables)
- **Đã xác nhận tồn tại:**
  - `9. TEST CASE/C1SE18_TestCase_Sprint1..4_ver1.0.xlsx` (+ bản `_VI.xlsx`)
  - `tests/sprint1..4/reports/` (`sprint4_pytest_report.html`, `sprint4_playwright_report.html`, `locust_sprint4.html`, `locust_sprint4_stats.csv`)
  - `perf-tests/locustfile.py`
  - `research/data/benchmark/benchmark_100.json`, `results_summary.json`
  - `research/data/qa_pairs/train_dataset.json`
  - `research/notebooks/05_finetuning_kaggle_unsloth.ipynb`
  - `Qwen2.5-7B-Instruct.Q4_K_M.gguf`, `Modelfile`
- **Đã xác nhận CHƯA TỒN TẠI trong `final_document/` hoặc `research/reports/`:**
  - `Technical Report (Methodology, Benchmark & Evaluation)` (`research/reports/` chỉ có `.gitkeep`)
  - `AI Usage Disclosure Statement`
  - `Team Reflection & 360 Peer Evaluation`
  - `Test Plan Document` & `Test Summary / Bug Report Document` (bản Word/PDF chính thức của C1SE18)
