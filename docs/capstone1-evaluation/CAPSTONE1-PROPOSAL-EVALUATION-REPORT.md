# BÁO CÁO ĐÁNH GIÁ TOÀN DIỆN PROPOSAL CAPSTONE 1 & KIỂM CHỨNG SOURCE CODE

- **Dự án:** GraphMind — *GraphRAG-based Enterprise Knowledge Management Platform for SME Decision Support*
- **Nhóm thực hiện:** C1SE18 (International School, Duy Tan University)
- **Tài liệu đánh giá:** [C1SE18_Proposal_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1.2.docx) (Version 1.2, ngày 23/11/2026)
- **Ngày đánh giá:** 27/11/2026
- **Vai trò đánh giá:** Hội đồng phản biện Capstone Project 1 (Đánh giá tài liệu + Thực thi & kiểm chứng Source Code trực tiếp)

---

## 1. Executive Summary

Dự án **GraphMind** đề xuất một bài toán có giá trị thực tiễn và học thuật rõ ràng: kết hợp **Knowledge Graph (Neo4j)**, **Vector Semantic Search (Qdrant)** và **Open-Source LLM tự tinh chỉnh (Qwen2.5-7B-Instruct fine-tuned qua LoRA/Unsloth, phục vụ local qua Ollama)** để giải quyết bài toán phân mảnh tri thức giữa dữ liệu có cấu trúc (AdventureWorks CRM/ERP) và dữ liệu phi cấu trúc (CUAD 510 hợp đồng thương mại) trong SME.

Qua quá trình đọc toàn bộ Proposal DOCX (240 đoạn văn, 15 bảng, 4 hình ảnh) và **trực tiếp khởi chạy, kiểm thử Backend (FastAPI), Frontend (React/Vite), PostgreSQL, Neo4j, Qdrant, Ollama và AEGIS File Watcher**, Hội đồng ghi nhận:

- **Điểm mạnh cốt lõi:** Hệ thống là **sản phẩm thực thi thật**, không phải giao diện tĩnh hay mock thuần túy. Toàn bộ hạ tầng 5 thành phần (PostgreSQL 13 bảng, Neo4j `56,146` nodes / `164,148` relationships, Qdrant `58,630` vector points, Ollama model `qwen2.5-7b-graphmind`, và container `aegis_file_watcher`) đều khởi chạy thành công và tích hợp thực tế. Các chức năng trọng yếu như Hybrid Copilot Q&A, Single Active Session (`401 CONCURRENT_LOGIN_KICKED`), RBAC 4 vai trò, Dynamic RBAC Matrix, Document Upload Approvals, SOP Editor, Audit Logs đều hoạt động ở mức API và UI.
- **Lỗ hổng nghiêm trọng cần khắc phục ngay trước khi nộp/bảo vệ:**
  1. **Sai lệch phương pháp luận Benchmark (CRITICAL):** Bảng 9.1 trong Proposal công bố kết quả 100 câu hỏi (Hybrid Accuracy 60.0%, Faithfulness 76.0%, Latency 0.1713s) như thể là đánh giá end-to-end với LLM-as-judge và Fine-tuning Effectiveness; tuy nhiên kiểm chứng [run_benchmark.py](file:///d:/CAPSTONE1/graph-mind/research/src/evaluation/run_benchmark.py) cho thấy script **không gọi LLM**, chỉ so khớp từ khóa (`expected_keywords`) trên kết quả retrieval, và `Latency` chỉ là thời gian truy hồi.
  2. **Hai lỗi Runtime `500 Internal Server Error` trên API cốt lõi (CRITICAL/HIGH):** `POST /api/neo4j/cypher` crash 100% mọi request do thiếu `import re` và `status` trong [main.py](file:///d:/CAPSTONE1/graph-mind/backend/app/main.py); `POST /api/dashboard/briefing` (Executive Briefing Generator) crash `500: 'Query' object has no attribute 'strip'` trong [dashboard.py](file:///d:/CAPSTONE1/graph-mind/backend/app/api/v1/dashboard.py).
  3. **Tính năng PB56 Workstations bị tắt mặc định (HIGH):** Proposal cam kết AEGIS PB56 (heartbeat, 2-phase ACK, <=3s Emergency Kill Switch), nhưng `PB56_WORKSTATIONS_ENABLED` mặc định `False` khiến API trả `404` và Frontend liên tục bắn lỗi console `404` khi polling `/api/v1/workstations/status`.
  4. **Lỗ hổng bảo mật & nhất quán UI (HIGH):** Truy cập `http://localhost:5173/` không cần đăng nhập vẫn vào thẳng giao diện `Executive` (`#home`); màn hình Login quảng cáo chứng chỉ `SOC2 Type II, ISO/IEC 27001, SAML 2.0, Entra ID & Okta` trái ngược hoàn toàn với mục Out-of-Scope của Proposal; `/api/llmops` trả dữ liệu hardcode; Neo4j đang ở trạng thái **Restricted Safe Mode** do phát hiện `4` duplicate Document IDs.
  5. **Chất lượng tài liệu chưa đồng đều (MEDIUM):** Mục 11 (Scrum Process) là đoạn định nghĩa giáo trình chung chung bị vỡ dòng; mục 1.4 vẫn ghi `Ver1.1`; bảng 9.1 mâu thuẫn ví dụ 2-hop; đưa bảng "Independent Reviewer Assessment" do AI viết (tự chấm 7.5/10) vào tài liệu Proposal chính thức; thiếu mục Non-Functional Requirements định lượng riêng biệt và phân công nhân sự theo từng thành viên.

**Kết luận sơ bộ:** **CHẤP NHẬN CÓ ĐIỀU KIỆN (CONDITIONAL PASS — YÊU CẦU CHỈNH SỬA TRƯỚC KHI NỘP)**. Tổng điểm đề xuất tham khảo: **73.0 / 100** (Proposal Quality: **64.0 / 86**; Implementation Verification: **9.0 / 14**).

---

## 2. Project Overview (Bảng Tổng Quan Giai Đoạn 1)

| Hạng mục | Kết quả kiểm tra thực tế |
|---|---|
| **Tên dự án** | GraphMind — GraphRAG-based Enterprise Knowledge Management Platform for SME Decision Support (Nhóm C1SE18) |
| **Frontend** | React `18.3.1` + Vite `5.4.2` (SPA, `frontend/package.json`), D3 Force (`d3-force`), `docx-preview`, FontAwesome/Lucide shim. Chạy trên cổng `5173`. |
| **Backend** | Python `3.14.6` (Proposal ghi `3.11`), FastAPI `>=0.110.0`, Uvicorn, SQLAlchemy 2.0 Async + `asyncpg`, `python-jose`, `passlib/bcrypt`, `aiosmtplib`, `neo4j`, `qdrant-client`, `sentence-transformers`, `pdfplumber`, `openpyxl`, `python-docx`. Chạy trên cổng `5000`, tổng **153 OpenAPI paths**. |
| **Database** | 3 hệ quản trị chạy song song: (1) **PostgreSQL** (`graph-mind`, 13 bảng SQLAlchemy); (2) **Neo4j 5.18.0** (APOC, `56,146` nodes, `164,148` relationships); (3) **Qdrant v1.8.2** (collections `cuad_contracts` & `adventureworks_entities`, `58,630` points). |
| **LLM & AI Agent** | **Ollama** local (`127.0.0.1:11434`) đang phục vụ 2 model: `qwen2.5-7b-graphmind:latest` (fine-tuned) và `qwen2.5-7b:latest`; container **AEGIS File Watcher** (`aegis_file_watcher`, Python Watchdog) đang gửi webhook realtime về Backend. |
| **Kiến trúc** | Modular Monolith (FastAPI backend với 6 module nghiệp vụ `m1`–`m6` nhưng tập trung quá lớn vào `main.py` 3,319 dòng) + SPA Frontend + Hybrid Local Agent + Polyglot Persistence (PostgreSQL + Neo4j + Qdrant). |
| **Các module chính** | M1 Data Sync & Connectors (`aegis-agent`, Google Connector, PB56 Workstations); M2 Knowledge & SOP Editor; M3 Hybrid AI Copilot (NL2Cypher + Vector + RRF + Ollama); M4 Decision Support & Alerts (Executive KPIs, Risks, Shift Reports, Briefing); M5 Multi-facet Search & Graph Explorer; M6 Admin & Security (Auth, Single Session, Email OTP, Users, 2D RBAC Matrix, Upload Approvals, Audit Logs, LLMOps). |
| **Số lượng chức năng nhận diện được** | 6 nhóm module, ~28 chức năng nghiệp vụ chính (153 API endpoints, 13 giao diện view trên Frontend). |
| **Trạng thái source code** | Triển khai thực chất ở mức MVP cao (~80–85% chức năng có implementation thật), có test suite (`pytest`, `locustfile.py`, Robot Framework). Tuy nhiên vẫn tồn tại 2 lỗi 500 nghiêm trọng, 1 module tắt bằng feature flag, một số endpoint trả số liệu hardcode/fallback và các prompt hardcode bài tập mẫu. |
| **Các vấn đề ban đầu** | `main.py` quá lớn (3,319 dòng); Neo4j vào Restricted Safe Mode (4 duplicate IDs); PB56 tắt mặc định (`404`); 2 lỗi 500 runtime (`/api/neo4j/cypher`, `/api/dashboard/briefing`); Benchmark không gọi LLM; Unauthenticated default UI landing. |

---

## 3. Document Review

Toàn bộ tệp [C1SE18_Proposal_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1.2.docx) đã được trích xuất và kiểm tra đầy đủ (240 đoạn văn bản, 15 bảng, 4 hình ảnh nhúng: logo trang bìa, Figure 6.1 BFD, Figure 6.2 System Context Diagram, và hình Scrum ở Mục 11). Ngoài ra đã đối chiếu với thư mục [docs/01-proposal](file:///d:/CAPSTONE1/graph-mind/docs/01-proposal) và [docs/reports](file:///d:/CAPSTONE1/graph-mind/docs/reports).

- **Cấu trúc tổng thể:** Gồm 16 chương rõ ràng từ Introduction đến References, đáp ứng khung tài liệu Proposal đồ án nghiên cứu kết hợp xây dựng hệ thống.
- **Tồn tại về văn bản & biên tập:**
  - Mục 1.4 (*Document Set Version Map*) liệt kê cả 7 tài liệu là `Ver1.1` (kể cả chính `C1SE18_Proposal_GraphMind_Ver1.1.docx`) trong khi bìa và bảng Document Name là `Ver1.2`.
  - Lỗi thuật ngữ tiếng Anh lặp lại do dịch từ tiếng Việt: *"decentralization"* dùng thay cho *"authorization / access control"* (Mục 4.2, 6.7, 7); *"Ingredients"* thay cho *"Component / Layer"* (Bảng 6.7); *"Binding"* thay cho *"Constraints"* (Bảng Assumptions and Constraints); *"Question-answer pairs... Q&A kits"* (Bảng 14).
  - Lỗi gõ lặp trong Mục 6.1 Module 6: `(knowledge_access_policies / knowledge_access_policies)`.
  - Mục 11 (Scrum Process) bị ngắt dòng cứng giữa câu (`command-and` / `-control management`), thiếu chú thích (caption) cho hình ảnh Scrum.
  - Hình ảnh Figure 6.1 và Figure 6.2 có caption, nhưng các bảng từ Mục 1–8 và 10–15 **không được đánh số thống nhất** (chỉ có Table 9.1 và Table 13.1 có số hiệu bảng).

---

## 4. Proposal Assessment (Đánh Giá Chuyên Sâu 13 Hạng Mục)

### 4.1. Project Overview
- **Đạt:** Trình bày rõ mục đích tài liệu, đối tượng đọc (Hội đồng, nhóm C1SE18, SME giả lập) và cấu trúc 16 chương. Bảng viết tắt (Section 1.3) đầy đủ 25 thuật ngữ chuyên ngành (GraphRAG, CUAD, LoRA, RRF, GGUF, Ollama, JTI, OTP, SOP).
- **Hạn chế:** Mục 1.4 chưa cập nhật version `1.2`; phần bìa ghi song song "Capstone Project 1" và "Student-Level Scientific Research Project 2026" nhưng không giải thích mối liên hệ giữa hai chương trình.

### 4.2. Problem Statement
- **Đạt:** Xác định đúng nỗi đau thực tế của SME (dữ liệu ERP/CRM có cấu trúc tách rời hợp đồng pháp lý phi cấu trúc), đưa ví dụ câu hỏi liên nguồn thuyết phục (*"Which customers have a cap on liability clause and at the same time have a decrease in sales in the most recent quarter?"*), và giải thích hợp lý 3 lý do tự fine-tune LLM mã nguồn mở (Bảo mật dữ liệu, Chi phí biên gần 0, Tùy biến thuật ngữ nghiệp vụ).
- **Hạn chế:** **Thiếu hoàn toàn dẫn chứng định lượng / khảo sát thực tế** (ví dụ: báo cáo của Gartner/McKinsey hoặc khảo sát SME về thời gian tra cứu tài liệu, tỷ lệ thất thoát do rủi ro hợp đồng) để chứng minh mức độ nghiêm trọng của vấn đề.

### 4.3. Project Objectives
- **Đạt:** Phân tách rõ **Research Track** (6 mục tiêu) và **System Track (MVP)** (7 mục tiêu), gắn trực tiếp với Problem Statement và Research Gaps.
- **Hạn chế:** Chưa đặt **ngưỡng nghiệm thu định lượng (Acceptance Criteria / Target Thresholds)** cho các mục tiêu nghiên cứu (ví dụ: Hybrid GraphRAG cần đạt độ chính xác tối thiểu bao nhiêu %, giảm hallucination tối thiểu bao nhiêu % so với baseline, hay Fine-tuning Effectiveness cần tăng bao nhiêu điểm).

### 4.4. Project Scope
- **Đạt:** Có bảng In-Scope / Out-of-Scope rõ ràng và bảng Assumptions / Constraints (13 tuần, 5 SV, ngân sách 0 đồng, Kaggle T4 30h/tuần).
- **Hạn chế:**
  - Phạm vi quá tham vọng cho 5 sinh viên trong 13 tuần (vừa làm Research Track đầy đủ, vừa xây 6 module hệ thống Enterprise phức tạp). Chính bảng Table 13.1 trong Proposal cũng tự nhận xét *"the scope is too broad"*.
  - Mâu thuẫn giữa Scope và Source Code: Out-of-Scope loại trừ chứng chỉ SOC2/ISO 27001, nhưng UI Login lại hiển thị khẩu hiệu tuân thủ SOC2 Type II / ISO 27001 / SAML 2.0 / Okta; In-Scope bao gồm AEGIS PB56 Workstations nhưng mặc định tắt trong runtime.

### 4.5. Functional Requirements
- **Đạt:** Mục 6.1 mô tả 6 module chi tiết và Mục 6.1a ánh xạ 4 vai trò (System & Knowledge Admin, Executive, Department Manager, Standard User) với các chức năng Web và mã Business Rule (`BR-02`, `BR-04`, `BR-05`) / Functional Requirement (`FR53`, `FR55`, `FR56`, `FR57`, `FR60`).
- **Hạn chế:** Ở mức Proposal, các yêu cầu chức năng mới dừng ở mô tả cấp tính năng (bullet list), thiếu ma trận tóm tắt Input/Output, điều kiện biên và luồng ngoại lệ cho các quy trình quan trọng (ví dụ: xử lý khi Ollama timeout, xử lý xung đột khi 2 người sửa Graph, quy trình từ chối tài liệu).

### 4.6. Non-Functional Requirements (NFR)
- **Hạn chế lớn:** Proposal **không có mục Non-Functional Requirements chuyên biệt**. Các chỉ tiêu phi chức năng bị phân tán rời rạc:
  - *Performance:* Chỉ xuất hiện ngắn gọn ở Bảng 6.7 và 9.2 (Locust 150 VUs, SLA `p95 < 500ms` read, `< 2000ms` heavy/LLM). Thực tế đo API cho thấy nhiều endpoint read (như `/api/connectors`, `/api/dashboard/kpis`, `/api/v1/admin/rbac-matrix`, `/api/documents`) có độ trễ **1.1s – 3.0s** ngay cả với 1 người dùng đơn lẻ, vượt xa ngưỡng `500ms`.
  - *Security:* Có mục 10 khá tốt (JWT, OAuth 2.0, RBAC 2D, Single Active Session JTI, Email OTP 5 phút/3 lần sai, Read-Only Cypher Guard).
  - *Thiếu hoàn toàn tiêu chí đo lường cho:* Usability, Reliability, Availability, Maintainability, Scalability, Compatibility, Data Integrity (đặc biệt khi hệ thống dùng tới 3 CSDL cùng lúc dễ mất đồng bộ).

### 4.7. Proposed Solution / System Design
- **Đạt:** Kiến trúc Hybrid GraphRAG (Neo4j + Qdrant + RRF `k=60` + Enterprise Semantic Layer + Read-Only Cypher Guard + Ollama local) có cơ sở khoa học vững chắc. Bảng Schema Mapping (Mục 6.4) trung thực phân biệt `[Implemented]` (10 labels) và `[PLANNED]` (`Vendor`, `SOP_Document`).
- **Hạn chế:** Chưa phân tích cơ chế đảm bảo tính nhất quán dữ liệu phân tán (distributed consistency) giữa 3 CSDL (PostgreSQL, Neo4j, Qdrant) và Central Storage khi xảy ra lỗi giữa chừng (dù trong code thực tế nhóm có làm PR1 Crash Recovery & Safe Migration nhưng lại không mô tả trong Proposal).

### 4.8. Technology Stack
- **Đạt:** Lựa chọn công nghệ hiện đại, miễn phí/mã nguồn mở, phù hợp năng lực sinh viên và yêu cầu bảo mật SME.
- **Hạn chế:** Bảng 6.7 dùng từ *"Ingredients"* thiếu chuyên nghiệp; ghi `Python 3.11` (thực tế chạy `3.14.6`), ghi `database graph_mind` (thực tế `.env` là `graph-mind`, `.env.example` là `graphmind_db`).

### 4.9. Project Methodology
- **Yếu nhất trong toàn bộ Proposal:** Mục 11 (*Scrum Process*) chỉ gồm 1 hình không chú thích và 12 dòng định nghĩa giáo trình chung chung bị lỗi ngắt dòng. Hoàn toàn không trình bày: độ dài mỗi Sprint (2–3 tuần), nghi thức Scrum (Sprint Planning, Daily Standup, Review, Retrospective), công cụ quản lý backlog (chỉ nhắc Jira ở Bảng 15), tiêu chí Definition of Done (DoD), hay quy trình kiểm thử & nghiệm thu.

### 4.10. Timeline and Project Plan
- **Đạt:** Chia 4 Sprint rõ ràng từ `01/09/2026` đến `01/12/2026` (13 tuần), có deliverables rõ ràng cho từng Sprint và có dành thời gian cho Testing, Bug Fixing, Benchmark, Documentation ở Sprint 4.
- **Hạn chế:** **Không có phân công trách nhiệm cụ thể cho 5 thành viên** (ai làm Research/Fine-tuning, ai làm Backend, ai làm Frontend, ai làm QA/Testing), không có biểu đồ Gantt hay ước lượng man-hours.

### 4.11. Feasibility and Risk Management
- **Đạt:** 11 rủi ro (Bảng 14) bám sát thực tế triển khai (Synthetic Linking bias, PDF parsing, Q&A diversity, Kaggle T4 `51s/step` ceiling, dual-track time crunch, schema conflict, LLM-as-judge bias, data leakage). Đặc biệt Rủi ro #4 thể hiện tư duy thực tế tốt khi điều chỉnh tập train từ 2,000–3,000 xuống 509 mẫu chất lượng cao.
- **Hạn chế:** Thiếu phân tích có cấu trúc theo 4 trụ cột Feasibility (Technical, Operational, Time, Resource); bảng rủi ro thiếu Risk Owner và kế hoạch kích hoạt dự phòng (Contingency Plan).

### 4.12. Expected Outcomes and Deliverables
- **Đạt:** Nêu rõ ý nghĩa khoa học và thực tiễn.
- **Hạn chế:** Đưa hẳn tiểu mục **Independent Reviewer Assessment (Table 13.1)** do AI tạo ra (tự đánh giá 7.5/10, ghi nhầm `"100–200-question benchmark"` trong khi Section 9 ghi `100`) vào trong nội dung chính của Proposal. Nội dung tự phản biện bằng AI nên nằm ở phụ lục hoặc nhật ký nhóm, không nên đặt như một phần kết quả dự kiến của Proposal chính thức.

### 4.13. References and Presentation
- **Đạt:** 13 tài liệu tham khảo uy tín (Lewis et al. 2020, Edge et al. Microsoft GraphRAG 2024, Hendrycks CUAD 2021, Hu LoRA 2022, Cormack RRF 2009, RFC 7519, RFC 6749...) định dạng chuẩn IEEE.
- **Hạn chế:** Thiếu trích dẫn cho Qwen2.5, Unsloth và Ollama dù đây là 3 thành phần công nghệ cốt lõi của hệ thống; các bảng biểu chưa đánh số đồng bộ.

---

## 5. Source Code Architecture Review

- **Backend ([backend/app](file:///d:/CAPSTONE1/graph-mind/backend/app)):**
  - Tổ chức thư mục theo 6 module (`m1_data_sync` → `m6_admin_security`), tách lớp `api/v1`, `core`, `db/{postgres,neo4j,qdrant}`, `schemas`.
  - **Vấn đề kiến trúc nổi bật:** [main.py](file:///d:/CAPSTONE1/graph-mind/backend/app/main.py) phình to tới **3,319 dòng**, chứa trộn lẫn khởi tạo app, middleware, mount router và hàng chục endpoint xử lý trực tiếp Neo4j/Qdrant/Search/Documents/Connectors/LLMOps. Điều này làm giảm khả năng bảo trì và gây lỗi quên import (`re`, `status`) ngay trong `main.py`.
  - **Vấn đề chất lượng code & hardcode:**
    - [inference/client.py](file:///d:/CAPSTONE1/graph-mind/backend/app/modules/m3_hybrid_copilot/inference/client.py) (dòng 207–209, 361–368) hardcode trực tiếp đáp án bài toán quy hoạch tuyến tính (`Case1: Z_min = 17.690 USD; Case2: Z_min = 1.820 VNĐ/ngày, xA ≈ 193,33...`) vào system prompt của LLM production.
    - [dashboard.py](file:///d:/CAPSTONE1/graph-mind/backend/app/api/v1/dashboard.py) (dòng 161, 206–207, 245–250) hardcode `totalActiveCustomers: 19119`, `totalRevenue: 123216786.12`, `totalOrders: 31465`, và lệch khóa dictionary (`'Pháp chế'` vs `'Pháp chế (Legal)'`) khiến biểu đồ phân bố hợp đồng luôn lấy giá trị cứng `528/34/29/13/6`.
    - [main.py](file:///d:/CAPSTONE1/graph-mind/backend/app/main.py) (dòng 600–618) hardcode kết quả `/api/llmops` (`documentsIndexed: 581`, `avgLatency: "1.8s"`, `citationCoverage: "96.4%"`).
    - [google_connector.py](file:///d:/CAPSTONE1/graph-mind/backend/app/modules/m1_data_sync/google_connector.py) (dòng 222–231, 386–420) có fallback tự ghi `mock_token` khi OAuth exchange thất bại và tự tạo file `.txt` mẫu tiếng Việt khi không tải được file từ Google Drive.
- **Frontend ([frontend/src](file:///d:/CAPSTONE1/graph-mind/frontend/src)):**
  - Phân chia rõ ràng theo 6 module trong `src/views/m1_data_sync` → `m6_admin_security` và thư viện UI tái sử dụng trong `src/components/ui`.
  - [App.jsx](file:///d:/CAPSTONE1/graph-mind/frontend/src/App.jsx) (dòng 118, 125–142) mặc định `mode: "app", view: "home"` với `ENTERPRISE_ROLES.executive` khi chưa có token trong `localStorage`, bỏ qua màn hình đăng nhập.
- **Research ([research/](file:///d:/CAPSTONE1/graph-mind/research)):**
  - Có đầy đủ `train_dataset.json` (đúng **509** mẫu), `benchmark_100.json` (đúng **100** câu: 30 ERP, 30 CUAD, 40 MULTI), `05_finetuning_kaggle_unsloth.ipynb`, và `run_benchmark.py`.
  - Tuy nhiên `run_benchmark.py` **chỉ đo retrieval keyword-matching**, không chạy LLM và không có script đo **Fine-tuning Effectiveness** (base vs fine-tuned).

---

## 6. Backend Execution Results

- **Lệnh khởi chạy:** `cd backend; python -m uvicorn app.main:app --host 127.0.0.1 --port 5000`
- **Trạng thái:** **KHỞI CHẠY THÀNH CÔNG (HTTP 200)**
- **Kết nối hạ tầng thực tế ghi nhận từ log startup:**
  - PostgreSQL: `[OK] PostgreSQL connected & tables verified` (đủ 13 bảng).
  - Neo4j: `[OK] Neo4j connected successfully — 56146 nodes, 164148 relationships`.
  - Qdrant: `[OK] Qdrant connected successfully — collections: ['adventureworks_entities', 'cuad_contracts'], active points: 58630`.
  - Ollama: `[OK] Ollama connected successfully — model: qwen2.5-7b-graphmind (http://localhost:11434)`.
  - AEGIS File Watcher: Liên tục gửi `POST /api/v1/sync/file-watcher -> 200 OK` vào Backend.
- **Cảnh báo/Lỗi phát sinh trong quá trình chạy:**
  - `[SafeMigration] CRITICAL: Restricted Safe Mode activated. Duplicates: 4, Ambiguous paths: 0.` — Neo4j có 4 Document bị trùng `id`, bỏ qua tạo unique constraint.
  - Nhiều cảnh báo `UnknownPropertyKeyWarning` từ Neo4j (`orderQty`, `unitPrice`, `unitPriceDiscount` không tồn tại trên quan hệ `CONTAINS_PRODUCT`; `oldName`, `pending_rename_to` trên `Document`).
  - Xuất hiện lỗi kết nối `Failed to read from defunct connection` trên Neo4j khi có nhiều request đồng thời (driver tự reconnect nhưng gây trễ 1–2s).

---

## 7. Frontend Execution Results

- **Lệnh khởi chạy:** `cd frontend; npm run dev`
- **Trạng thái:** **KHỞI CHẠY THÀNH CÔNG** (`VITE v5.4.21 ready in 898 ms`, `http://localhost:5173/`).
- **Kiểm thử bằng trình duyệt:** Do Chrome DevTools MCP không kết nối được tới phiên Chrome cục bộ (`DevToolsActivePort` không tồn tại), Hội đồng đã thực hiện kiểm thử tự động toàn diện bằng trình duyệt **Chromium thực tế (Playwright)** trên 12 trạng thái/màn hình và chụp 14 ảnh bằng chứng tại [docs/capstone1-evaluation/screenshots/](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/screenshots).
- **Kết quả tổng quan UI:**
  - `Page JS runtime errors`: **0** (không có lỗi crash trắng trang).
  - `Console errors`: **5** (1 lỗi `401` chủ đích khi test sai mật khẩu, và **4 lỗi `404 Not Found`** do Frontend gọi `GET /api/v1/workstations/status` khi PB56 đang tắt).
  - Không có lỗi CORS trên các endpoint đang hoạt động.
  - Giao diện hiển thị tốt, tải dữ liệu thật từ Backend ở hầu hết các màn hình (Copilot, Knowledge Graph D3 SVG, Documents, Search, Risk, SOP, Reports, Admin).

---

## 8. Functional Testing Results

Chi tiết đầy đủ từng test case nằm tại [CAPSTONE1-TEST-RESULTS.md](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/CAPSTONE1-TEST-RESULTS.md). Tóm tắt:

| Module | Kết quả | Ghi chú thực tế |
|---|---|---|
| **Authentication & Session** | **PARTIAL PASS** | Login 4 vai trò OK (`200`), khóa sau 5 lần sai mật khẩu OK (`401`), Single Active Session kick phiên cũ (`401 CONCURRENT_LOGIN_KICKED`) OK, Forgot Password UI 3 bước OK. **Lỗi:** Frontend mặc định vào thẳng `#home` không bắt đăng nhập; Forgot Password API trả `404` lộ thông tin email tồn tại (Email Enumeration). |
| **RBAC & Admin (M6)** | **PASS (với lưu ý)** | `ops` bị chặn `403` tại `/api/v1/admin/users`, `/api/dashboard/kpis`, `/api/v1/admin/rbac-matrix`. Users API, RBAC Matrix 2D, Upload Approvals, Audit Logs (48 bản ghi) hoạt động thật. **Lỗi:** `/api/llmops` trả số liệu hardcode. |
| **Hybrid AI Copilot (M3)** | **PASS** | Truy vấn live trên cả API & UI (`"Top 3 khách hàng có doanh thu cao nhất là ai?"`) trả kết quả chính xác từ Neo4j (`Roger Harui - $989,184.08`, `Andrew Dixon`, `Reuben D'sa`), có nút xem đồ thị và trích dẫn. |
| **Decision Support & Alerts (M4)** | **PARTIAL FAIL** | Executive KPIs (`$123.2M`, `31,465` orders, `19,820` customers), Top Customers, Revenue Trend, Risk Alerts (`22` cảnh báo), Shift Reports API hoạt động. **Lỗi:** `POST /api/dashboard/briefing` **CRASH 500**; Contract Distribution & Risk Negative Margin bị lỗi khóa/thuộc tính Neo4j nên fallback/trống. |
| **Knowledge Graph & Editor (M2/M5)** | **PARTIAL FAIL** | Graph Explorer render SVG D3 thật, Multi-facet Search & Documents (`610` tài liệu) hoạt động. **Lỗi:** `POST /api/neo4j/cypher` **CRASH 500** trên mọi request; Neo4j đang ở Restricted Safe Mode (4 duplicate IDs). |
| **Data Sync & Connectors (M1)** | **PARTIAL FAIL** | AEGIS File Watcher container hoạt động live (`POST /api/v1/sync/file-watcher 200 OK`); Google Connector có API OAuth/Sync nhưng kèm fallback mock. **Lỗi:** PB56 Workstations tắt mặc định (`404`). |

---

## 9. API Integration Testing Results

Đã kiểm thử trực tiếp **30+ lượt gọi API** gồm luồng chuẩn, luồng phân quyền RBAC và các trường hợp bất thường (sai mật khẩu, dữ liệu rỗng, token giả, phiên đăng nhập đồng thời, Cypher injection `DELETE`, ID không tồn tại):
- **Đạt:** 22/30 trường hợp (Auth, Single Session, RBAC 403, KPIs, Copilot, Graph, Search, Documents, SOP, Shift Reports, RBAC Matrix, Upload Approvals, Audit Logs, 404 ID không tồn tại).
- **Thất bại / Bất thường:** 8 trường hợp — nổi bật nhất là `POST /api/neo4j/cypher` (`500` ở cả 3 test case: ops, admin DELETE, admin READ), `POST /api/dashboard/briefing` (`500`), `GET /api/v1/workstations` (`404`), và `POST /api/v1/auth/forgot-password` (`404` lộ email enumeration).

---

## 10. Proposal vs Source Code Traceability

Chi tiết đầy đủ 26 hạng mục đối chiếu nằm tại [CAPSTONE1-TRACEABILITY-MATRIX.md](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/CAPSTONE1-TRACEABILITY-MATRIX.md). Thống kê nhanh:
- **MATCH:** 13 hạng mục
- **PARTIALLY MATCH:** 7 hạng mục
- **MISMATCH:** 4 hạng mục (Benchmark methodology & LLM-as-judge; LLMOps Dashboard; PB56 Workstations default-off; Login UI SOC2/ISO27001/SAML claims vs Out-of-Scope)
- **NOT IMPLEMENTED:** 1 hạng mục (Đo lường Fine-tuning Effectiveness base vs fine-tuned trên benchmark)
- **NOT SPECIFIED:** 1 hạng mục (PR1 Crash Recovery & Restricted Safe Mode đã cài trong code nhưng không mô tả trong Proposal)

---

## 11. Technical Issues (Tóm Tắt)

Xem danh sách chi tiết 22 vấn đề tại [CAPSTONE1-ISSUE-LIST.md](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/CAPSTONE1-ISSUE-LIST.md):
- **CRITICAL (2):** `ISS-001` (Benchmark chỉ so khớp từ khóa retrieval, không chạy LLM/LLM-as-judge), `ISS-002` (`POST /api/neo4j/cypher` lỗi 500 do thiếu `import re` và `status`).
- **HIGH (6):** `ISS-003` (`POST /api/dashboard/briefing` lỗi 500 `'Query' object has no attribute 'strip'`), `ISS-004` (PB56 Workstations tắt mặc định `404` & gây spam lỗi console trên UI), `ISS-005` (Frontend mở thẳng `#home` quyền Executive không cần đăng nhập), `ISS-006` (Neo4j Restricted Safe Mode do 4 duplicate Document IDs & thiếu thuộc tính `orderQty`/`unitPrice`/`unitPriceDiscount`), `ISS-007` (`/api/llmops` trả dữ liệu hardcode không theo dõi Kaggle/checkpoints/latency thật), `ISS-008` (Hardcode đáp án bài tập Excel `Case1/Case2` vào system prompt LLM).

---

## 12. Documentation Issues (Tóm Tắt)

- **HIGH (2):** `ISS-009` (Mục 11 Scrum Process quá sơ sài, copy định nghĩa giáo trình và lỗi ngắt dòng), `ISS-010` (Thiếu mục Non-Functional Requirements định lượng & thiếu phân công thành viên trong Timeline).
- **MEDIUM (7):** `ISS-011` (Mâu thuẫn Login UI SOC2/ISO27001/SAML với Out-of-Scope), `ISS-012` (Đưa bảng AI self-review 7.5/10 vào mục Expected Outcomes), `ISS-013` (Problem Statement thiếu số liệu dẫn chứng định lượng), `ISS-014` (Objectives thiếu ngưỡng nghiệm thu định lượng), `ISS-015` (Bảng 9.1 mâu thuẫn mô tả 2-hop Vendor vs CUAD), `ISS-016` (Không nhất quán tên CSDL `graph_mind` / `graphmind_db` / `graph-mind` và Python 3.11 / 3.14), `ISS-017` (Mục 1.4 vẫn ghi `Ver1.1`).
- **LOW (5):** `ISS-018` đến `ISS-022` (lỗi từ vựng tiếng Anh *"Ingredients"*, *"decentralization"*, *"Binding"*, lặp `knowledge_access_policies / knowledge_access_policies`, thiếu số hiệu bảng, thiếu trích dẫn Qwen2.5/Unsloth/Ollama, `main.py` quá lớn 3,319 dòng).

---

## 13. Risk Assessment

- **Rủi ro bảo vệ hội đồng (Cao):** Nếu giảng viên mở mã nguồn `run_benchmark.py` hoặc bấm thử nút "Tạo Executive Briefing" / "Chạy Cypher" trong buổi demo, nhóm sẽ bị trừ điểm rất nặng vì tính trung thực khoa học (benchmark) và lỗi crash 500 trực tiếp.
- **Rủi ro hiệu năng (Trung bình):** Nhiều API đọc dữ liệu mất 1.1s–3.0s với 1 user đơn lẻ (vượt SLA `<500ms` mà Proposal tự đặt ra), cộng thêm lỗi `defunct connection` trên Neo4j khi tải song song.
- **Rủi ro bảo mật (Trung bình–Cao):** Mặc định đăng nhập sẵn Executive trên Frontend và lộ Email Enumeration ở Forgot Password có thể bị phản biện mạnh khi đối chiếu với Mục 10 (Security and Privacy).

---

## 14. Score Breakdown (Thang Điểm Tham Khảo 100 Điểm)

> **Lưu ý:** Đây là thang điểm tham khảo phục vụ phản biện (không phải rubric chính thức của trường do chưa được cung cấp). Hai phương diện **Chất lượng Proposal** và **Kiểm chứng Source Code** được tách riêng để đánh giá công bằng.

| STT | Tiêu chí | Điểm tối đa | Điểm đề xuất | Lý do chính & Bằng chứng |
|---|---|---:|---:|---|
| 1 | Project Overview | 5 | **4.0** | Rõ ràng, đủ bối cảnh & danh mục viết tắt; trừ 1.0 vì mục 1.4 vẫn ghi `Ver1.1` và trộn tên 2 chương trình trên bìa. |
| 2 | Problem Statement and Justification | 10 | **7.5** | Đúng bài toán SME, lý giải self-host LLM thuyết phục; trừ 2.5 vì thiếu số liệu/bằng chứng thực tế định lượng. |
| 3 | Project Objectives | 8 | **6.5** | Tách rõ Research & System Track, cụ thể hóa 509 Q&A / 100 benchmark; trừ 1.5 vì thiếu ngưỡng chấp nhận (acceptance KPI). |
| 4 | Project Scope | 8 | **6.0** | Có In/Out-of-Scope và Constraints; trừ 2.0 vì scope quá rộng cho 5 SV/13 tuần và mâu thuẫn với UI (SOC2/SAML) & PB56. |
| 5 | Requirements Specification | 10 | **6.0** | Có 6 module + ánh xạ 4 role rõ ràng; trừ 4.0 vì thiếu mục NFR định lượng riêng, thiếu I/O & luồng ngoại lệ. |
| 6 | Proposed Solution and System Design | 10 | **8.0** | Kiến trúc Hybrid GraphRAG + RRF + Schema Mapping tốt; trừ 2.0 vì chưa giải thích tính nhất quán 3 DB & `main.py` phình to. |
| 7 | Technology Stack and Feasibility | 8 | **7.0** | Stack phù hợp, 100% open-source khả thi; trừ 1.0 vì lệch tên DB (`graph_mind`/`graph-mind`) và thuật ngữ bảng 6.7. |
| 8 | Development Methodology | 6 | **3.0** | Mục 11 chỉ là đoạn định nghĩa Scrum chung chung bị vỡ dòng, thiếu quy trình thực hiện, nghi thức, DoD và kiểm thử. |
| 9 | Project Plan and Timeline | 6 | **4.5** | Chia 4 Sprint hợp lý có deliverables & testing; trừ 1.5 vì không phân công vai trò/nhiệm vụ cho từng thành viên. |
| 10 | Risk Management | 6 | **5.0** | 11 rủi ro thực tế, có cập nhật theo thực nghiệm Kaggle T4; trừ 1.0 vì thiếu Risk Owner và phân tích 4 trụ cột Feasibility. |
| 11 | Expected Outcomes and Deliverables | 5 | **4.0** | Rõ ràng về khoa học và sản phẩm; trừ 1.0 vì đưa bảng AI self-review 7.5/10 vào mục kết quả dự kiến. |
| 12 | References and Documentation Quality | 4 | **2.5** | 13 trích dẫn IEEE tốt; trừ 1.5 vì lỗi chính tả/dịch thuật, lỗi lặp tên bảng, mâu thuẫn Bảng 9.1, thiếu đánh số bảng. |
| 13 | Proposal – Source Code Consistency | 7 | **3.5** | Có triển khai thật cả 6 module; trừ 3.5 vì lệch nghiêm trọng ở Benchmark (`run_benchmark.py`), không có tab LLMOps trên `#admin`, mock cứng tại `#home`/`#reports`, PB56 tắt mặc định, UI SOC2/SAML. |
| 14 | Backend and Frontend Execution Evidence | 7 | **4.0** | Khởi chạy live toàn bộ stack (PG, Neo4j, Qdrant, Ollama, Watcher, FE) & Copilot/Citation/DocPreview/RBAC API/Session chạy thật; trừ 3.0 vì **Standard User (`ops`) crash màn hình trắng (WSOD)** tại `NavRail.jsx:57`, 2 lỗi 500 (`/api/neo4j/cypher`, `/api/dashboard/briefing`), `#risk` trả 0 cảnh báo tài chính, Safe Mode 4 duplicate IDs, unauth default UI. |
| | **TỔNG CỘNG** | **100** | **71.5** | **Proposal Quality: 64.0 / 86 (74.4%) · Implementation Verification: 7.5 / 14 (53.6%)** |

---

## 15. Recommendations

Xem kế hoạch khắc phục chi tiết theo 3 nhóm ưu tiên tại [CAPSTONE1-IMPROVEMENT-PLAN.md](file:///d:/CAPSTONE1/graph-mind/docs/capstone1-evaluation/CAPSTONE1-IMPROVEMENT-PLAN.md). Tóm lược 5 việc bắt buộc làm ngay:
1. Sửa trung thực Mục 9 của Proposal (hoặc bổ sung chạy LLM + Fine-tuning Effectiveness trong `run_benchmark.py`) để kết quả báo cáo khớp 100% với phương pháp đo.
2. Sửa ngay 2 lỗi `500 Internal Server Error` tại `POST /api/neo4j/cypher` và `POST /api/dashboard/briefing`.
3. Xử lý 4 duplicate Document IDs trong Neo4j, bật hoặc điều chỉnh trạng thái PB56 Workstations cho thống nhất giữa Proposal–Backend–Frontend, và xóa prompt hardcode `Case1/Case2`.
4. Yêu cầu đăng nhập mặc định trên Frontend (không auto-login Executive), gỡ bỏ nhãn quảng cáo SOC2/ISO27001/SAML 2.0 khỏi Login UI.
5. Viết lại Mục 11 (Scrum Process), bổ sung mục NFR định lượng, bảng phân công 5 thành viên, gỡ bảng AI self-review khỏi mục 13, và rà soát toàn bộ lỗi chính tả/version.

---

## 16. Final Verdict

- **Trạng thái nghiệm thu:** **CHẤP NHẬN CÓ ĐIỀU KIỆN (CONDITIONAL PASS — CHƯA NÊN NỘP NGAY Ở PHIÊN BẢN HIỆN TẠI)**.
- Nhóm C1SE18 đã xây dựng được một nền tảng kỹ thuật thực sự ấn tượng ở tầm Capstone 1 (có đủ dữ liệu thật, 3 CSDL, LLM local fine-tuned, và 6 module hoạt động). Tuy nhiên, **chính các điểm vênh giữa tuyên bố khoa học trong Proposal với thực tế cài đặt** (đặc biệt là Benchmark retrieval-only và 2 lỗi 500 runtime) sẽ là mục tiêu bị Hội đồng phản biện khai thác mạnh nhất. Nếu hoàn thành Nhóm 1 trong kế hoạch khắc phục (ước tính 2–3 ngày làm việc), đồ án hoàn toàn có khả năng đạt mức **85–90/100**.


---

## 17. TÁI ĐÁNH GIÁ VÒNG 2 (POST-FIX RE-EVALUATION — 27/11/2026)

Sau khi áp dụng toàn bộ các bản vá mã nguồn Backend/Frontend, khử trùng lặp Neo4j, chạy thực nghiệm **Fine-tuning Effectiveness** trên Ollama (`qwen2.5-7b:latest` vs `qwen2.5-7b-graphmind:latest`), và cập nhật hoàn chỉnh [C1SE18_Proposal_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1.2.docx) (`All OOXML validations PASSED`), Hội đồng đã khởi chạy lại toàn bộ hệ thống và kiểm thử xác minh qua API (8/8 PASS) và **Chrome DevTools MCP** (7/7 PASS, **0 console errors**, **0 failed HTTP requests trên 89 lệnh gọi**).

### Bảng Điểm So Sánh Vòng 1 vs Vòng 2 (Thang Điểm Tham Khảo 100 Điểm)

| STT | Tiêu chí | Điểm tối đa | Vòng 1 | Vòng 2 (Sau Fix) | Cải thiện đã xác minh |
|---|---|---:|---:|---:|---|
| 1 | Project Overview | 5 | 4.0 | **4.5** | Đồng bộ Version Map `Ver1.2` tại Mục 1.4. |
| 2 | Problem Statement and Justification | 10 | 7.5 | **9.0** | Bổ sung dẫn chứng định lượng McKinsey [17] (~19% thời gian tìm kiếm) & WorldCC [18] (~9% thất thoát doanh thu hợp đồng). |
| 3 | Project Objectives | 8 | 6.5 | **7.5** | Bổ sung *Quantitative Acceptance Criteria (Target KPIs)* cho Research Track & System Track. |
| 4 | Project Scope | 8 | 6.0 | **7.0** | Gỡ nhãn SOC2/ISO27001/SAML khỏi UI khớp Out-of-Scope; bật PB56 Workstations khớp In-Scope. |
| 5 | Requirements Specification | 10 | 6.0 | **8.5** | Bổ sung **Mục 6.8 Non-Functional Requirements & Reliability** định lượng rõ Performance, Security, Reliability, Usability. |
| 6 | Proposed Solution and System Design | 10 | 8.0 | **8.5** | Bổ sung mô tả PR1 Crash Recovery & Safe Migration bảo đảm tính nhất quán 3 CSDL. |
| 7 | Technology Stack and Feasibility | 8 | 7.0 | **7.5** | Sửa thuật ngữ bảng 6.7 (`Component`, `Python 3.11+`, `Authorization`), đồng bộ `.env.example`. |
| 8 | Development Methodology | 6 | 3.0 | **5.5** | Viết lại Mục 11 Scrum thực tế của nhóm C1SE18 (vai trò, nghi thức, Jira/Git PR, DoD, caption Figure 11.1). |
| 9 | Project Plan and Timeline | 6 | 4.5 | **5.5** | Bổ sung bảng phân công trách nhiệm 5 thành viên trong Mục 12. |
| 10 | Risk Management | 6 | 5.0 | **5.5** | Chuẩn hóa thuật ngữ & khớp thực tế triển khai. |
| 11 | Expected Outcomes and Deliverables | 5 | 4.0 | **4.5** | Gỡ bảng AI self-review (Table 13.1) khỏi Mục 13. |
| 12 | References and Documentation Quality | 4 | 2.5 | **3.5** | Bổ sung 5 trích dẫn IEEE `[14]–[18]` (Qwen2.5, Unsloth, Ollama, McKinsey, WorldCC), sửa toàn bộ lỗi thuật ngữ/lặp từ. |
| 13 | Proposal – Source Code Consistency | 7 | 3.5 | **6.0** | Minh bạch hóa Mục 9 (Retrieval-Stage Pilot + thực nghiệm Fine-tuning Effectiveness thật `+33.3pp`), đồng bộ LLMOps, PB56, Login UI. |
| 14 | Backend and Frontend Execution Evidence | 7 | 4.0 | **6.5** | **8/8 API PASS**, **7/7 Chrome DevTools PASS**, **0 console errors**, **0 failed HTTP (0/89)**, Neo4j thoát Safe Mode, Standard User hết WSOD, Briefing live Ollama 200 OK. |
| | **TỔNG CỘNG** | **100** | **71.5** | **89.0 / 100** | **Proposal Quality: 76.5 / 86 (89.0%) · Implementation Verification: 12.5 / 14 (89.3%)** |

### Kết Luận Nghiệm Thu Vòng 2
- **Trạng thái mới:** **ĐẠT (PASS — ĐỦ CHẤT LƯỢNG NỘP VÀ BẢO VỆ CAPSTONE 1)**.
- Toàn bộ **3 lỗi CRITICAL** (`ISS-001`, `ISS-002`, `ISS-023`) và phần lớn lỗi **HIGH / MEDIUM** đã được xử lý triệt để và xác minh bằng thực thi sống. Các hạng mục còn lại (`main.py` refactor, Tailwind CDN, các thẻ minh họa phụ trên `#home`/`#reports`) thuộc nhóm P2 cải thiện hậu Capstone 1, không ảnh hưởng tính hợp lệ khi nộp và bảo vệ.
