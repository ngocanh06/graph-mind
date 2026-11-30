# TEST PLAN FEASIBILITY REPORT — GRAPHMIND (C1SE18)

## 1. Kết luận Khả thi Tổng thể: **HIGH FEASIBILITY** (về hạ tầng & năng lực kỹ thuật)

Dù bản tài liệu `C1SE18_TestPlan_GraphMind_Ver1.0 (1).docx` còn 17 ô trống và sai lệch phiên bản DB, **bản thân kế hoạch kiểm thử hoàn toàn khả thi về mặt kỹ thuật, công cụ và nguồn lực** vì toàn bộ hệ thống và hạ tầng kiểm thử tự động đã thực sự được triển khai và vận hành ổn định trên môi trường thực tế.

---

## 2. Đánh giá Chi tiết theo 8 Trụ cột Khả thi

| Trụ cột | Thực trạng Kiểm chứng | Mức khả thi | Ghi chú / Ràng buộc |
|---|---|---:|---|
| **Backend Environment** | FastAPI + Uvicorn (port `5000`) khởi chạy sạch; `GET /api/health` → `200 OK` (`status: nominal`), `164` OpenAPI routes. | **HIGH** | Cần cập nhật tài liệu từ `Python 3.11` ghi chú tương thích `3.11–3.14`. |
| **Frontend Environment** | React 18 + Vite `5.4.21` (port `5173`) khởi chạy sạch (`HTTP 200`), build production `3.68s`, `VITE_API_BASE` + `nginx.conf` đã chuẩn hóa. | **HIGH** | — |
| **Database Environment** | PostgreSQL `18.4` (`graph-mind`, 14 bảng MVP), Neo4j `5.18.0` (`56,139` nodes, 2 full-text indexes `ONLINE`), Qdrant `v1.8.2` (`84,759` pts, payload indexes đầy đủ). | **HIGH** | Tài liệu Table 4 & Table 8 đang ghi sai version (`PG 16 / Neo4j 5.26 / Qdrant 1.12.1`) — cần sửa tài liệu, không phải lỗi môi trường. |
| **Test Automation Infrastructure** | Đầy đủ `backend/app/tests/unit/` (`123 passed, 6 skipped, 0 failed` trong `1.78s`), `tests/sprint1..4/`, `tests/bva_ep/`, `tests/robot/`, `.github/workflows/ci.yml` (4 jobs CI). | **HIGH** | `tests/bva_ep/test_bva_ep_forms.py` báo `0 tests ran` khi chạy trực tiếp từ root nếu không khớp `pytest.ini` — cần kiểm tra pattern thu thập test. |
| **Test Tools Installed** | Đã cài sẵn trực tiếp trên máy: `pytest 9.1.1`, `httpx 0.28.1`, `pytest-asyncio 1.4.0`, `playwright`, `locust 2.47.0`, `deepeval 4.3.4`, `pytest-html 4.2.0`. | **HIGH** | `robot` (`robotframework`) chưa cài trên host Python (được tách sang `docker-compose.robot.yml`). |
| **Team Resources** | 5 thành viên (có QA & Testing Lead `Phan Anh Bao`, tổng quỹ giờ QA/Test chiếm ~25–30% trong 4 Sprint Backlogs). | **HIGH** | Table 12 trong Test Plan cần điền đủ trách nhiệm cho 4 thành viên đang bị trống. |
| **Test Schedule** | Lịch kiểm thử 4 Sprint (`01/09/2026` – `01/12/2026`) khớp Project Plan & 4 Sprint Backlogs. | **MODERATE** | Table 16 bị trống 9/22 ô `Job Name` và trùng ngày giao Sprint — cần hoàn thiện trước khi nộp. |
| **Technical Dependencies** | Ollama local (`qwen2.5-7b-graphmind`, 8 GB VRAM) có cơ chế Deterministic Fallback `< 1.0 s`; SMTP TLS cho Email OTP cấu hình qua `.env`. | **HIGH** | Lưu ý giới hạn 8 GB VRAM khi chạy tải cao đồng thời với LLM (đã có Fallback bảo vệ). |
