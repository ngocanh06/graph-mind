# TEST PLAN SCOPE & COVERAGE REPORT — GRAPHMIND (C1SE18)

## 1. Features to be Tested (In Scope — 6 Modules + Research + Cross-cutting)

| Phân hệ | Phạm vi FR (SRS Ver 1.2) | Đã có trong Test Plan (Table 3) | Đã có trong Test Cases (Sprint 1–4) | Đánh giá độ phủ |
|---|---|---:|---:|---|
| Module 1 – Data Source & Sync Management | `FR13–FR18, FR20–FR22, FR62` | Có | Có (S1, S2, S3, S4) | **Đầy đủ** (cần điền ngưỡng Kill Switch ở Table 7) |
| Module 2 – Knowledge Management & Editor | `FR23–FR26, FR53` | Có | Có (S2, S3) | **Đầy đủ** |
| Module 3 – Hybrid AI Copilot & Search | `FR27–FR30, FR32, FR33, FR35, FR61` | Có | Có (S2, S3, S4) | **Đầy đủ** (cần điền ngưỡng Ollama latency ở Table 7) |
| Module 4 – Decision Support & Alerts | `FR40–FR42, FR44, FR55–FR57` | Có | Có (S1, S3, S4) | **Đầy đủ** |
| Module 5 – Enterprise Multi-facet Search | `FR31, FR45, FR46` | Có | Có (S3) | **Đầy đủ** |
| Module 6 – System Admin & Security | `FR1–FR3, FR5, FR6, FR8, FR9, FR12, FR54, FR58–FR60` | Có | Có (S1, S2, S3, S4) | **Đầy đủ** (cần sửa 5 roles cũ → 4 roles MVP ở `P092`) |
| Research & Evaluation | `FR36, FR37, FR47–FR52` | Có | Có (S1, S2, S4) | **Đầy đủ** |
| Cross-cutting (HTTPS/TLS, Web SPA) | `FR7, FR34` | Có | Có (S1–S4 Playwright) | **Đầy đủ** |

---

## 2. Features Not to be Tested (Out of Scope — Mục 2.2)

- **Các tính năng tùy chọn / ưu tiên thấp:** `FR4, FR10, FR11, FR19, FR38, FR39, FR43` (chỉ kiểm thử nếu còn thời gian) — *Hợp lý, có căn cứ theo SRS/Product Backlog (ví dụ Stretch `PB06` Google Drive/Sheets).*
- **Xuất PDF/Word cho Executive Briefing:** Loại trừ khớp `Proposal Ver 1.2`.
- **Quá trình chạy training LoRA trên Kaggle T4 GPU:** Chỉ kiểm chứng đầu ra (`train_dataset.json`, checkpoint, GGUF trên Ollama) — *Hợp lý.*
- **Triển khai thương mại & chứng chỉ ISO 27001 / SOC 2:** Loại trừ khớp SRS.
- **Lưu ý cần sửa (`P062`):** Đoạn loại trừ các chỉ số `"NEEDS CONFIRMATION"` đã lỗi thời so với SRS/DBD/SAD Ver 1.2 và cần cập nhật lại.

---

## 3. Non-Functional Coverage & Missing/Unverified Areas

| Nhóm kiểm thử | Trạng thái trong Test Plan | Trạng thái thực tế trong Repo | Khoảng trống cần bổ sung |
|---|---|---|---|
| **Performance & Load (150 VU)** | Có (Table 5 & Table 7) | `perf-tests/locustfile.py`, `tests/sprint1..4/reports/locust_sprint*.html` | Điền 3 ngưỡng bị trống ở Table 7 (`Page Load`, `Ollama Inference`, `Kill Switch`). |
| **Security & Cypher Guard** | Có (JWT, JTI, OTP, RBAC, Cypher Guard) | `123` unit tests + security self-check (`approve_spoof=401`, `10` Cypher keywords) | Cập nhật đúng 4 roles MVP ở `P092` & thêm kiểm thử chống giả mạo header `X-User-Role`. |
| **Database & Schema Integrity** | Có (Table 4) | PG `18.4` (`graph-mind`), Neo4j `5.18.0` (2 FT indexes), Qdrant `v1.8.2` (payload indexes) | Sửa sai phiên bản 3 DB (`PG 16 / Neo4j 5.26 / Qdrant 1.12.1`) và tên volume `graphmind_documents`. |
| **UI Automation & BVA/EP** | **Bị thiếu trong Table 6** | Có sẵn `pytest-playwright`, `tests/bva_ep/`, `tests/robot/`, `.github/workflows/ci.yml` | Bổ sung vào Table 6 & mục `Test Methodology`. |
| **AI Answer Quality (DeepEval)** | Có ở mức khái niệm (`LLM-as-Judge`) | Có `deepeval 4.3.4`, `benchmark_100.json`, `results_summary.json` | Bổ sung `DeepEval` vào Table 6 & chỉ số đánh giá cụ thể (Relevancy, Faithfulness, Context Recall). |
| **Data Reset & Isolation** | **Thiếu hoàn toàn** | `PB56_TEST_DB_URL` được dùng trong unit test để tránh đụng DB thật | Bổ sung chiến lược `Test Data Reset & Isolation` ở Mục 3.4. |
