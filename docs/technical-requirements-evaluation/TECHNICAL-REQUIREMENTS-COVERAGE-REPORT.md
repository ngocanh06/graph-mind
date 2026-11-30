# TECHNICAL REQUIREMENTS COVERAGE REPORT — GRAPHMIND (C1SE18)

**Audit Date:** 28/11/2026  
**Methodology:** Phân tách rõ **Documentation Linkage Coverage** (độ phủ liên kết trên giấy) và **Live Implementation Verification Coverage** (độ phủ thực sự chạy và vượt qua kiểm chứng trên hệ thống thật).

---

## 1. Executive Coverage Dashboard

| Lớp kiểm toán (Layer) | Tổng số mục tiêu | Đã liên kết trên Tài liệu (Doc Link) | Đã triển khai trong Code (Static) | Đã kiểm chứng Live PASS (Runtime Verified) | Lỗi / Thiếu / Chưa kiểm chứng |
|---|---|---|---|---|---|
| **SRS Functional Req (`FR1–FR62`)** | 62 | 62/62 có trong Appendix B (**100%**) — nhưng chỉ 10/62 (**16.1%**) có đặc tả chi tiết đầy đủ | 58/62 (**93.5%**) | 45/62 (**72.6%**) | 2 thiếu hoàn toàn (`FR2` register, `FR12` UI); 4 lỗi runtime (`FR14/62` 500, `FR41` `$0`, `FR44` SLA); 11 offline/research/stretch `PARTIAL/UNVERIFIED` |
| **SRS Non-Functional Req (`NFR-01..08`)** | 8 | 8/8 (**100%**) | 4/8 (**50.0%**) | 1/8 PASS đầy đủ (`NFR-03` fallback), 2/8 PARTIAL/FAIL (`NFR-01` latency, `NFR-02` unauth leak), 5/8 UNVERIFIED/Design Target | `NFR-01` vi phạm live; `NFR-02` rò rỉ 4 API không JWT; `NFR-05` lỗi a11y |
| **User Stories (`US01–US69`)** | 69 | **0/69 (0%)** có mã `FR` ngược; 69/69 (**100%**) có trong PB DOCX; **60/69 (87.0%)** sạch trong PB XLSX | 64/69 (**92.8%**) | 51/69 (**73.9%**) | 9 US hỏng/mất trong XLSX; `US31` & `US44` thiếu triển khai đầy đủ; `US33/41/69` lỗi runtime |
| **Product Backlog (`PB01–PB79`)** | 79 | **0/79 (0%)** có mã `FR`; 79/79 có trong DOCX & XLSX (nhưng sai đơn vị SP vs Hours ở XLSX) | 73/79 (**92.4%**) | 58/79 (**73.4%**) | 12 PBI quá khổ (`21–34 SP`); `PB75` hỏng 3 cột; `PB56/76` API 500; `PB43/66` thiếu API/UI |
| **API Endpoints (SRS §4.5 + §3.2 vs OpenAPI)** | 29 URIs nêu trong SRS | 29 URIs khai báo | **164 routes** thực tế trong FastAPI | **9/29 URIs trong SRS khớp OpenAPI (`31.0%`)** | **20/29 URIs (`69.0%`) sai đường dẫn (`404`) hoặc sai method (`405`)** |
| **Frontend Views (`frontend/src/views/`)** | 11 mục Nav + 5 tab Admin + Login/OTP | Mô tả trong SRS §4.1 | 46 file `.jsx` | 9/10 màn hình chính chạy **0 console error** | Thiếu tab LLMOps (`FR12`); `#executive` lỗi `$0`; `#reports` còn nút Word/PDF & static text |
| **Database Layer (PG / Neo4j / Qdrant)** | 13 PG tables + 10 Neo4j labels + 2 Qdrant colls | Mô tả trong SRS §4.6 | 14 PG tables (gồm `departments`), 10 Neo4j labels (`56,139` nodes), 2 Qdrant colls (`58,630` pts) | **92.3%** khớp thực tế | `shift_daily_summaries` (`UC.25`) không tồn tại; `departments` bị ghi nhầm `[PLANNED]` |
| **Automated Test Suites (`backend/app/tests/`)** | 26 file `test_*.py` (SRS ghi nhầm 24) | Appendix B ghi `"Verified"` đồng loạt | 26 file tồn tại | **123 / 132 test cases PASS (`93.2%`)** trong 10 bộ cốt lõi chạy live | **3 FAILED + 6 ERRORS (`6.8%`)** ở `test_pb56_workstations.py`, `test_document_duplicate.py`, `test_concurrent_login.py` |

---

## 2. Coverage Breakdown by Proposal Module

| Module | FRs | US | PBIs | Doc Coverage (SRS→US→PB) | Live Verified Rate | Khoảng trống chính |
|---|---|---|---|---|---|---|
| **M1: Data Source & Sync Management** | 10 (`FR4,7,13–19,62`) | 8 | 9 | 100% (DOCX), 88% (XLSX) | **60%** | `GET /api/v1/workstations` trả `500`; `/file-watcher/events` & `/stream` không khóa JWT; `PB06` Google Drive Stretch `UNVERIFIED`. |
| **M2: Knowledge Management & Editor** | 9 (`FR20–26,53–54`) | 9 | 12 | 100% (DOCX), 89% (XLSX) | **83%** | `/api/graph/entities` không khóa JWT; `test_document_duplicate.py` 1 fail; SRS sai URI `/documents/pending-approvals` & `/knowledge/entities`. |
| **M3: Hybrid AI Copilot & Research** | 15 (`FR27,32–39,47,49–52,61`) | 19 | 17 | 100% | **80%** | SRS sai URI `/copilot/chat`; Ollama local vượt SLA `3.5s`; `US68`/`PB75` hỏng văn bản; 100-Q full benchmark chưa re-run trong phiên này. |
| **M4: Decision Support & Alerts** | 8 (`FR40–44,55–57`) | 9 | 8 | 100% (DOCX), 56% (XLSX — mất 4 US!) | **63%** | `#executive` KPI `$0`; Briefing `23.025s > 5s`; `#reports` còn nút Word/PDF; `shift_daily_summaries` không có; `GET /shift-reports` `405`. |
| **M5: Enterprise Multi-facet Search** | 7 (`FR28–31,45–46,48`) | 7 | 11 | 100% | **86%** | `GET /api/search/multifacet` trả `200` nhưng `974.7 ms > 500 ms`; `US04` vẫn dùng ví dụ `Vendor` (`[PLANNED]`). |
| **M6: System Admin & Security** | 13 (`FR1–3,5–6,8–12,58–60`) | 13 | 13 | 100% (DOCX), 77% (XLSX) | **72%** | Thiếu API `/auth/register` (`FR2`); thiếu UI LLMOps (`FR12`); account enumeration trên login; 4 endpoint không khóa JWT. |
| **Cross-Cutting QA & Closure** | `NFR-01..08` | 4 (`US56–59`) | 9 | 100% | **65%** | 3 failed + 6 errored pytest; PB §2.1 sai đường dẫn `locustfile.py`; `US57`/`PB61` nhắc nội dung Proposal đã xóa. |

---

## 3. Key Coverage Conclusions

1. **Độ phủ kỹ thuật (Code) tốt hơn độ phủ tài liệu (Docs):** Source Code thực tế đã hiện thực hơn 90% chức năng mục tiêu với hạ tầng chạy thật (`56,139` Neo4j nodes, `58,630` Qdrant points, Ollama local, 164 API routes, 46 React components), nhưng tài liệu kỹ thuật bị tụt hậu và mất đồng bộ nghiêm trọng (đặc biệt là 69% URI API trong SRS sai lệch và 9 US mất/lỗi + sai đơn vị SP/Hours trong PB XLSX).
2. **Không thể đánh đồng "Có trong tài liệu" với "Đã kiểm chứng":** Khoảng cách từ `100% Doc Link` xuống `72.6% Live Verified` chủ yếu đến từ 4 lỗi runtime thực sự (`500` ở `/workstations`, rò rỉ 4 endpoint không JWT, `$0` ở `#executive`, và 9 test fail/error trong pytest) cộng với 2 tính năng chưa có API/UI (`FR2` register, `FR12` LLMOps UI).
