# SPRINT BACKLOG TIMELINE & WORKLOAD REVIEW — GRAPHMIND (C1SE18)

## 1. Sprint Duration & Boundary Audit

| Sprint | Start Date | End Date | Số ngày trên Sheet | Ngày trùng với Sprint kề | Trạng thái trong Project Plan | Trạng thái trong Sprint Excel (`Actual`) |
|---|---|---|---:|---|---|---|
| Sprint 1 | `2026-09-01` | `2026-09-22` | 22 ngày lịch | Trùng `2026-09-22` với S2 | Completed* | `0h` remaining (`2026-09-22`) |
| Sprint 2 | `2026-09-22` | `2026-10-20` | 29 ngày lịch | Trùng `22/09` (S1) & `20/10` (S3) | Completed* | `0h` remaining (`2026-10-20`) |
| Sprint 3 | `2026-10-20` | `2026-11-10` | 22 ngày lịch | Trùng `20/10` (S2) & `10/11` (S4) | Completed* | `0h` remaining (`2026-11-10`) |
| Sprint 4 | `2026-11-10` | `2026-12-01` | 22 ngày lịch | Trùng `2026-11-10` với S3 | **In progress** | **`0h` remaining (`2026-12-01` — FUTURE DATE!)** |

### Các xung đột lịch trình (Timeline Conflicts)
1. **Dữ liệu tương lai ở Sprint 4 (`CRITICAL`):** Ngày kiểm chứng là `28/11/2026`. Sheet `Actual` của Sprint 4 ghi còn `28h` vào `28/11`, rồi tự điền tiếp `17h` (`29/11`), `7h` (`30/11`), `0h` (`01/12`). Cần xóa dữ liệu tương lai khỏi bảng `Actual` (chỉ giữ trên đường `Estimate` dự báo) cho đến khi thực sự hoàn thành.
2. **Trùng 3 ngày giao chuyển Sprint (`HIGH`):** `22/09`, `20/10`, `10/11` đều có giờ đốt ở cả hai Sprint cùng lúc (ví dụ `22/09` vừa kết thúc Sprint 1 Review vừa khởi động Sprint 2 Planning trong 2 file độc lập).
3. **Không có ngày nghỉ cuối tuần (`MEDIUM`):** Toàn bộ 92 ngày lịch (bao gồm 13 dịp cuối tuần) đều có giờ đốt đều đặn.

---

## 2. Workload Distribution theo từng Sprint (Actual Hours)

| Thành viên | Sprint 1 (h / %) | Sprint 2 (h / %) | Sprint 3 (h / %) | Sprint 4 (h / %) | Tổng Estimate (h) | Tổng Actual (h / %) | Đánh giá cân bằng |
|---|---|---|---|---|---:|---:|---|
| **Ngoc Anh** | 32.6 (15.7%) | 49.4 (18.4%) | 52.6 (20.9%) | 46.6 (19.6%) | 174.8 | 181.2 (18.7%) | Cân bằng (thấp nhẹ ở S1) |
| **Ngoc Minh** | 41.6 (20.0%) | 63.4 (23.6%) | 57.6 (22.9%) | 50.6 (21.3%) | 192.8 | 213.2 (22.0%) | Cao đều (gánh Data/AI/Research) |
| **Hoang Anh** | **53.6 (25.8%)** | 50.4 (18.7%) | **66.6 (26.4%)** | 40.6 (17.1%) | 196.8 | 211.2 (21.8%) | **Lệch cao ở S1 & S3** |
| **Anh Vu** | 40.6 (19.5%) | 57.4 (21.3%) | 39.6 (15.7%) | 51.6 (21.7%) | 174.8 | 189.2 (19.6%) | Cân bằng tốt |
| **Anh Bao** | 39.6 (19.0%) | 48.4 (18.0%) | **35.6 (14.1%)** | 48.6 (20.4%) | 158.8 | 172.2 (17.8%) | **Thấp cục bộ ở S3 (1.87x vs Hoang Anh)** |
| **TỔNG** | **208.0** | **269.0** | **252.0** | **238.0** | **898.0** | **967.0 (100%)** | *Available Capacity: UNVERIFIED* |

---

## 3. Dependencies, Critical Tasks & Testing Schedule

- **Dependencies:** Không được khai báo thành cột riêng trong bất kỳ workbook nào. Tuy nhiên, kiểm tra chuỗi ngày đốt giờ cho thấy luồng thực tế theo trình tự: `Planning/Schema (Ngày 1–7)` → `Design UI (Ngày 2–9)` → `Coding FE/BE/Research (Ngày 6–20)` → `Testing (Ngày 16–24)` → `Bug Fix & Review (3–4 ngày cuối)`.
- **Critical Tasks (Đường găng):**
  - S1: `Database Architecture (PG/Neo4j/Qdrant)` → `JWT & Single Session JTI` → `AdventureWorks ETL & CUAD Preprocessing`.
  - S2: `Document Ingestion API` → `NER/RE & Neo4j/Qdrant Loading` → `AI Copilot & Graph Viewer`.
  - S3: `Hybrid Query Engine (RRF)` + `Read-Only Cypher Guard` + `Ollama GGUF Serving` → `Document Approval & Shift Reports`.
  - S4: `100-Question Benchmark & 3-Baseline Evaluation` + `Locust 150 VU Load Test` + `Executive Dashboard & Risk Alerts` → `Technical Report & Final Handover`.
- **Testing Schedule:** Được bố trí hợp lý (chiếm ~25–30% tổng giờ ở cả 4 Sprint, có 4–5 ngày cuối cho Regression, Bug Fix & Retest).
- **Khuyến nghị điều chỉnh lịch trình:** (1) Tách ngày ranh giới giữa các Sprint để không chồng lấn; (2) Bổ sung cột `Dependencies` theo `Task ID`; (3) Chốt `Actual` Sprint 4 đúng ngày `28/11/2026` (không điền trước cho ngày tương lai); (4) Ghi rõ `Available Capacity` của từng thành viên (ví dụ 15–18h/tuần/sinh viên) để chứng minh tính khả thi.
