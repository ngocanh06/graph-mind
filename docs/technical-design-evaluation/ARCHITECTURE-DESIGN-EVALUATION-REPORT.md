# ARCHITECTURE DESIGN EVALUATION REPORT (SAD) — GRAPHMIND (C1SE18)

**Target Document:** [C1SE18_Architecture_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_Architecture_GraphMind_Ver1.2.docx)  
**Cross-Checked Against:** Database Design Ver1.2, SRS Ver1.2, User Stories Ver1.2, Product Backlog Ver1.2, `docker-compose.yml`, Backend (`backend/app/`), Frontend (`frontend/src/`), and Live Runtime Verification  
**Review Date:** 28/11/2026  
**SAD Documentation Score:** **76.0 / 100** (**CONDITIONAL PASS — MODERATE REVISION REQUIRED**)  
**Implementation Consistency Score (Arch Layer):** **81.0 / 100**  
**Runtime Verification Result:** **PASS (164 FastAPI Routes, 46 React JSX Components, 5 Containers + Host PG/Ollama Verified)**

---

## 1. Executive Summary

Tài liệu **Architecture Design Document (SAD) Ver1.2** của nhóm **C1SE18** là một trong những tài liệu có tính trung thực kỹ thuật tốt nhất trong bộ hồ sơ: áp dụng cấu trúc ISO/IEC/IEEE 42010 hợp lý (Context, C&C View, Module View, Deployment View, Data Flow, Security View, Quality Attribute Scenarios `QAS-01..07`, Utility Tree và 5 Architecture Decision Records `ADR-01..05`). Đặc biệt, nhóm **không tô hồng kiến trúc trên giấy** — tài liệu thẳng thắn thừa nhận `m2_knowledge_editor`, `m4_decision_support`, `m5_multifacet_search` đang là package stub rỗng (`__init__.py`) với logic nằm trong `main.py` và `api/v1/`, cũng như giới hạn single-worker do `threading.RLock` in-memory (`ADR-05`).

Tuy nhiên, tài liệu **vẫn còn nhiều lỗi biên tập nghiêm trọng, ô bảng trống và một số sai lệch so với Source Code / Infrastructure** khiến hội đồng sẽ trừ điểm mạnh nếu không sửa:
1. **Lỗi cấu trúc bảng bị TRỐNG DỮ LIỆU:**
   - **Table 6.4 (Interface & Integration Catalogue):** **Toàn bộ Cột 2 (tiêu đề + cả 9 dòng dữ liệu) bị TRỐNG HOÀN TOÀN!**
   - **Table 5.2 (Utility Tree):** **2 ô `AQA Scenario` bị TRỐNG** (`R4: Explainability` và `R8: Modifiability`).
   - **Table 6.3 (Deployment Mapping):** **Ô `Image / Base Environment` của `graphmind_frontend` bị TRỐNG**.
2. **7 đường dẫn URL tài liệu tham khảo bị hỏng nặng:** Mục References `[3], [5], [6], [8], [9], [11], [12]` bị nối đúp chuỗi `https://www.google.com/search?q=...` vào cuối URL gốc.
3. **Tự mâu thuẫn ngay trong cùng 1 dòng bảng bảo mật (Table 6.5 R10 — CORS):** Cột 2 ghi *"Currently all origins are allowed together with credentials"* trong khi Cột 4 ghi *"IMPLEMENTED (reads CORS_ORIGINS whitelist from environment)"*.
4. **Sai lệch với hạ tầng thực tế & các tài liệu khác:** Table 6.3 & Figure 4 ghi `${DATA_DIR:-D:/data}:/data` nhưng `docker-compose.yml` hardcode `D:/data:/data` (không tương thích Linux/WSL2) cùng nhiều dev credentials hardcode; Table 5.3 R2 ghi sai đường dẫn `backend/app/tests/load/locustfile.py` (thực tế: `perf-tests/locustfile.py`) và `24 pytest suites` (thực tế: `26`); `QAS-01` và Figure 4 ghi GPU `16–24 GB VRAM` mâu thuẫn với SRS §4.2 (`8 GB VRAM`); trang bìa copy-paste `Proposal Review Panel Representative`, mentor `MSc.` vs `PhD.`, Table 3 Ref #6 ghi `Database Design Version 1.1` (bản thực là `1.2`).
5. **Nợ kiến trúc thực tế trong Source Code:** `main.py` phình to **3,332 dòng** (God Entrypoint), `nl2cypher_engine.py` **4,236 dòng**, `copilot.py` **2,349 dòng**, `dashboard.py` **1,318 dòng**, `pipeline.py` **2,118 dòng**, trong khi 3 module `m2/m4/m5` và `app/services/` là thư mục rỗng.

---

## 2. Architecture Overview

- Xác định rõ mục tiêu, 6 Functional Drivers (`FD-01..06`), 4 vai trò chuẩn (khớp BR-04) và 3 Technical Constraints (`CON-01..03`).
- **Lỗi cần sửa:** Trang bìa ghi `Proposal Review Panel Representative:` và `MSc. Sanh, Kim Tran` (mâu thuẫn §5.1 `PhD. Tran Kim Sanh`); Table 3 Ref #6 ghi `Database Design Document ... Version 1.1` dù file nộp là `Ver1.2`.

---

## 3. Architecture Style and Patterns

- **Kiến trúc thực tế:** **Client–Server Modular Monolith kết hợp Multi-Model Persistence (PostgreSQL + Neo4j + Qdrant)** và Edge Daemon (`AEGIS File Watcher`).
- **Đánh giá lựa chọn (`ADR-01` → `ADR-05`):** Rất hợp lý cho nhóm 5 sinh viên triển khai trên 1 máy trạm on-premise (không sa đà vào Microservices thừa thãi). 5 ADR nêu đủ Decision, Rationale và Consequence/Limitation.

---

## 4. Layer Architecture

- **Phân tầng thực tế:**
  1. **Presentation Layer:** React 18 + Vite SPA (`46` file `.jsx`, tổ chức tốt theo 6 thư mục `views/m1_*..m6_*`).
  2. **API / Gateway Layer:** FastAPI (`164` routes), rải ở `main.py` (37+ inline routes) và `api/v1/` (`auth`, `copilot`, `dashboard`, `sop`, `shift_reports`, `pb56_workstations`, `rbac`, `graph_editor`) + module routers trong `m6_admin_security` và `m1_data_sync`.
  3. **Domain / Service Layer:** Không đồng đều — `m1_data_sync`, `m3_hybrid_copilot`, `m6_admin_security` có service tách bạch; ngược lại `m2`, `m4`, `m5` là stub rỗng và business logic nằm thẳng trong controller (`dashboard.py` 1,318 LOC, `copilot.py` 2,349 LOC, `main.py` 3,332 LOC).
  4. **Data Access Layer:** `app/db/postgres/` (SQLAlchemy 2.x Async), `app/db/neo4j/client.py`, `app/db/qdrant/client.py`.
- **Vi phạm Separation of Concerns:** Fat Controllers (`copilot.py`, `dashboard.py`) và God Entrypoint (`main.py` 3,332 LOC) làm tăng coupling và khó bảo trì; `app/services/` chỉ có `__init__.py` rỗng.

---

## 5. Component and Module Design

- Frontend chia 6 module view (`m1_data_sync` → `m6_admin_security`) rất rõ ràng và bám sát 6 Proposal Modules.
- Backend `m6_admin_security` (15 files) và `m1_data_sync` (6 files) thiết kế tốt; riêng `m3_hybrid_copilot/query_engine/nl2cypher_engine.py` đạt **4,236 dòng** trong 1 file duy nhất (God Module, rủi ro bảo trì cao).
- Bảng Table 6.2 mô tả trung thực hiện trạng, giúp hội đồng nắm đúng cấu trúc thực tế.

---

## 6. System Context

- **Figure 1 (System Context Diagram)** rõ ràng, đẹp, thể hiện đủ 4 nhóm tác nhân người dùng và 4 hệ thống ngoài/host (Host PostgreSQL `:5432`, Host Ollama `:11434`, Local Storage `/data`, SMTP `:587`).
- **Sai lệch nhỏ:** Ghi `DB: graph_mind (13 MVP Tables)` trong khi PostgreSQL live tên `graph-mind` và có 29 bảng (14 hoạt động + 15 di sản/alembic).

---

## 7. API and Communication Architecture

- Giao thức REST JSON (`/api/v1/*` + legacy `/api/*`), SSE (`/api/v1/sync/file-watcher/stream`), AEGIS HTTP REST (`X-Agent-API-Key`, 30s heartbeat, 2-phase ACK) đều khớp Source Code.
- **Lỗi trong tài liệu:**
  - **Table 6.4 (Interface Catalogue):** Cột 2 bị trống toàn bộ 10 ô (header + 9 dòng).
  - Thiếu đề cập endpoint `GET /api/llmops` (`FR12`) và chưa dẫn chiếu sang bảng API chi tiết đã đối chiếu `/openapi.json` ở SRS §4.5.

---

## 8. Authentication and Authorization

- Kiến trúc bảo vệ nhiều lớp (JWT HS256 + `jti`, bcrypt cost 12, Single Active Session `401 CONCURRENT_LOGIN_KICKED`, 2D Granular RBAC Matrix `knowledge_access_policies`, Department Isolation BR-04, Email OTP HMAC-SHA256) đã được xác minh hoạt động live ở Backend.
- **Kiểm chứng thực tế:** Toàn bộ các endpoint nhạy cảm (kể cả 4 endpoint vừa được khóa bổ sung `/api/graph/entities`, `/api/signals`, `/file-watcher/events`, `/stream`) đều xác thực JWT tại Backend (không chỉ ẩn ở UI).

---

## 9. Data Architecture

- Luồng dữ liệu 3 nhánh trong **Figure 5** (Flow A: Upload Approval & Ingestion; Flow B: Hybrid GraphRAG + Guards; Flow C: Shift Handover & Ollama Consolidation) sắc nét, chính xác với code thực tế (kể cả ghi chú trung thực rằng `shift_daily_summaries` chưa persist).
- **Sai lệch với DB thực tế:** Vẫn mô tả PostgreSQL có 13 bảng (`graph_mind`), chưa đồng bộ với hiện trạng `departments` đang hoạt động và 13 bảng di sản Alembic.

---

## 10. Architecture Diagrams Review (Visual Inspection of Figures 1–6)

| Sơ đồ | Độ rõ | Đánh giá độ khớp Source Code |
|---|---|---|
| **Figure 1** (System Context) | Rất tốt | Khớp 95%; lệch tên DB `graph_mind` (live: `graph-mind`) và số bảng (13 vs 14+15). |
| **Figure 2** (C&C View) | Rất tốt | Tiêu đề ảnh còn ghi `(Ver 1.1)`; khớp luồng runtime thực tế; lệch tên DB `graph_mind`. |
| **Figure 3** (Module View) | Rất tốt | Rất trung thực: thể hiện rõ `m1/m3/m6` active, `m2/m4/m5` stubs, `main.py` 3,306L (hiện 3,332L). |
| **Figure 4** (Deployment View) | Rất tốt | Lệch `docker-compose.yml`: ảnh ghi `${DATA_DIR:-D:/data}:/data` nhưng compose hardcode `D:/data:/data`; ghi GPU `16-24 GB` (SRS ghi `8 GB`). |
| **Figure 5** (Data Flow) | Rất tốt | Khớp 100% 3 luồng nghiệp vụ chính (Approval, Hybrid GraphRAG, Shift Consolidation). |
| **Figure 6** (Security Architecture) | Rất tốt | Tiêu đề ảnh còn `(Ver 1.1)`; Layer 3 liệt kê thiếu `ALTER` và `LOAD` (đã chặn trong `main.py`). |

---

## 11. Quality Attributes

- Cấu trúc `QAS-01..07` + Utility Tree (`Table 5.2`) + Implementation Status (`Table 5.3`) bài bản.
- **Lỗi nghiêm trọng:**
  - **Table 5.2:** 2 ô `AQA Scenario` để trống (`R4`, `R8`).
  - **Table 5.3 R2:** Ghi sai đường dẫn `backend/app/tests/load/locustfile.py` (thực tế: `perf-tests/locustfile.py`) và `24 pytest suites` (thực tế: `26`).
  - **Table 5.3 R8 (Compatibility):** Dán nhầm `(Medium, Low)` vào cột Status.
  - **QAS-01:** SLA `<= 3.5 s` Ollama và `< 500 ms` read p95 @ 150 VUs chưa đồng bộ với SRS Ver1.2 mới cập nhật và kết quả đo live (`974–1,361 ms` trên Neo4j aggregation).

---

## 12. Security Architecture

- **Điểm mạnh:** 5 lớp bảo vệ (`Figure 6`) + bảng `Table 6.5` phân định rõ Enforcement Point và trạng thái kiểm chứng, không để lộ bất kỳ secret nào trong tài liệu.
- **Lỗi cần sửa:**
  - **Table 6.5 R10 (CORS):** Tự mâu thuẫn giữa Cột 2 (*"all origins allowed"*) và Cột 4 (*"reads CORS_ORIGINS whitelist"*).
  - **`docker-compose.yml` (Implementation Defect đã ghi nhận trong R11):** Hardcode dev credentials cho Neo4j và AEGIS Agent Key thay vì đọc từ `.env`.

---

## 13. Technology Stack

- Stack mô tả (`Python 3.11 + FastAPI + SQLAlchemy 2.x Async`, `React 18 + Vite + D3-Force + Nginx`, `PostgreSQL`, `Neo4j 5.18.0 + APOC`, `Qdrant v1.8.2`, `Ollama Qwen2.5-7B-GraphMind GGUF Q4_K_M`, `all-MiniLM-L6-v2 384-dim`) **khớp 100%** với Source Code thực tế.
- **Lưu ý phiên bản thực tế:** Host đang chạy `PostgreSQL 18.4` và `Python 3.14.6` ở môi trường dev cục bộ (Docker container dùng `python:3.11-slim`).

---

## 14. Architecture–Source Code Comparison

*(Xem chi tiết bảng đối chiếu từng layer, module, controller, service, route và frontend component tại [ARCHITECTURE-SOURCE-CODE-COMPARISON.md](file:///d:/CAPSTONE1/graph-mind/docs/technical-design-evaluation/ARCHITECTURE-SOURCE-CODE-COMPARISON.md).)*

---

## 15. Architecture Defects Summary

- **HIGH (4):** `TD-011` (Ô trống nghiêm trọng ở Table 6.4 nguyên cột 2, Table 5.2 2 ô, Table 6.3 1 ô); `TD-012` (Nợ cấu trúc nặng: `main.py` 3,332L, `nl2cypher_engine.py` 4,236L, `copilot.py` 2,349L, 3 module stub rỗng); `TD-013` (`docker-compose.yml` hardcode `D:/data:/data` & dev credentials, lệch Table 6.3/Figure 4); `TD-014` (Table 6.5 R10 CORS tự mâu thuẫn + QAS-01 lệch SLA & VRAM với SRS).
- **MEDIUM (3):** `TD-015` (7 URL hỏng có chuỗi Google Search trong References); `TD-016` (Sai path `locustfile.py` & `24` vs `26` pytest suites); `TD-017` (Tên DB `graph_mind` vs `graph-mind`, Figure 2 & 6 còn nhãn `Ver 1.1`, thiếu `ALTER`/`LOAD`).
- **LOW (2):** `TD-018` (Trang bìa `Proposal Review Panel`, `MSc.`/`PhD.`, Ref #6 ghi Database Design `Ver 1.1`); `TD-019` (Table 5.3 R8 Compatibility dán nhầm `(Medium, Low)`).

---

## 16. Score Breakdown (SAD — 100 Points)

| # | Tiêu chí | Trọng số | Điểm đạt | Ghi chú |
|---|---|---:|---:|---|
| 1 | Architecture Overview and Scope | 8 | **6.0** | Rõ ràng; lỗi bìa, Ref #6 `Ver 1.1`, 7 URL hỏng trong References. |
| 2 | Architectural Style and Decisions | 10 | **8.5** | 5 ADR xuất sắc, hợp lý với quy mô Capstone 1. |
| 3 | Layer and Component Design | 15 | **11.5** | Trung thực cao; nợ kỹ thuật God files (`main.py`, `nl2cypher_engine.py`) & 3 stubs. |
| 4 | System Context and Integration | 8 | **6.0** | Context rõ; Table 6.4 trống nguyên Cột 2. |
| 5 | API and Communication Architecture | 10 | **7.0** | REST/SSE/AEGIS rõ; thiếu `/api/llmops`, sai path `locustfile.py`. |
| 6 | Data Architecture | 10 | **7.5** | 3 luồng dữ liệu chính xác; chưa đồng bộ 29 bảng live `graph-mind`. |
| 7 | Architecture Diagrams | 12 | **9.5** | 6 sơ đồ sắc nét; lệch nhẹ Figure 4 (`${DATA_DIR}`, VRAM) & Figure 6 (`Ver 1.1`). |
| 8 | Security Architecture | 8 | **6.0** | 5 lớp bảo vệ tốt; mâu thuẫn Table 6.5 R10 CORS; compose hardcode keys. |
| 9 | Quality Attributes | 7 | **4.5** | 2 ô trống ở Table 5.2; lỗi R8 Table 5.3; SLA QAS-01 cũ. |
| 10 | Consistency with Source Code | 12 | **9.5** | Rất trung thực về kiến trúc code; trừ nhẹ do `docker-compose.yml` & `24`/`26` suites. |
| | **TỔNG ĐIỂM SAD** | **100** | **76.0** | **CONDITIONAL PASS — CẦN CHỈNH SỬA TRUNG BÌNH** |

---

## 17. Recommendations

1. Điền đầy đủ toàn bộ các ô trống ở **Table 6.4 (Cột 2)**, **Table 5.2 (`R4`, `R8`)**, **Table 6.3 (`R2`)** và sửa dòng `R8` Table 5.3.
2. Sửa toàn bộ **7 URL hỏng** ở mục References, sửa mâu thuẫn **CORS** ở Table 6.5 R10, cập nhật đường dẫn `perf-tests/locustfile.py`, `26 pytest suites`, SLA `QAS-01` & VRAM `8 GB` đồng bộ với SRS Ver1.2.
3. Chuyển `D:/data:/data` và dev credentials trong `docker-compose.yml` sang biến môi trường `${DATA_DIR:-./data}` / `.env`, và cập nhật tiêu đề `Ver 1.2` + `graph-mind` trên các sơ đồ.

---

## 18. Final Verdict

**CONDITIONAL PASS (76.0/100).** Kiến trúc hệ thống phù hợp, trung thực với Source Code và có chất lượng sơ đồ tốt; chỉ cần hoàn tất các lỗi biên tập (ô trống bảng, URL hỏng, mâu thuẫn CORS/SLA/compose) là đạt chuẩn bảo vệ xuất sắc (`≥ 88/100`).
