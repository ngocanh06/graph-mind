# KẾ HOẠCH KHẮC PHỤC & CẢI THIỆN (CAPSTONE 1 IMPROVEMENT PLAN)

Kế hoạch được phân chia thành **3 nhóm ưu tiên**, không mở rộng phạm vi (không thêm tính năng ngoài MVP 13 tuần), tập trung xử lý triệt để các lỗi ảnh hưởng trực tiếp đến điểm số và buổi bảo vệ Capstone 1.

---

## NHÓM 1: BẮT BUỘC SỬA TRƯỚC KHI NỘP (CRITICAL & HIGH — Ưu tiên P0)

### 1.0. Sửa ngay lỗi Crash màn hình trắng (WSOD) khi đăng nhập Standard User (`ISS-023`)
- **Lý do:** Phát hiện mới qua Chrome DevTools MCP — tài khoản `ops@graphmind.ai` đăng nhập `200 OK` nhưng toàn bộ app React crash thành màn hình trắng (`Uncaught ReferenceError: ENTERPRISE_ROLES is not defined at NavRail.jsx:57:3`). Nếu giảng viên test đăng nhập tài khoản nhân viên, buổi demo sẽ hỏng ngay lập tức.
- **Vị trí cần sửa:** [frontend/src/components/NavRail.jsx](file:///d:/CAPSTONE1/graph-mind/frontend/src/components/NavRail.jsx#L1-L60) và [frontend/src/App.jsx](file:///d:/CAPSTONE1/graph-mind/frontend/src/App.jsx).
- **Cách sửa cụ thể:** Import `ENTERPRISE_ROLES` từ `../data/roles` trong `NavRail.jsx`, đồng thời bọc toàn bộ root layout (bao gồm `<NavRail>`) trong `<ErrorBoundary>`.
- **Mức độ ưu tiên:** P0 (Khẩn cấp — 5 phút sửa).
- **Kết quả mong đợi:** Đăng nhập `ops@graphmind.ai` hiển thị đầy đủ giao diện đúng phạm vi RBAC của Standard User, không còn WSOD.

### 1.1. Đồng bộ trung thực Phương pháp & Kết quả Benchmark (ISS-001)
- **Lý do:** Đây là lỗ hổng học thuật lớn nhất. Proposal Mục 9 tuyên bố đánh giá end-to-end với LLM-as-judge và Fine-tuning Effectiveness, nhưng `run_benchmark.py` hiện tại chỉ chạy keyword matching trên retrieval và không gọi Ollama.
- **Vị trí cần sửa:** [C1SE18_Proposal_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1.2.docx) (Mục 9.2–9.3, Table 9.1) và/hoặc [run_benchmark.py](file:///d:/CAPSTONE1/graph-mind/research/src/evaluation/run_benchmark.py).
- **Cách sửa cụ thể:**
  - *Phương án nhanh (1 ngày):* Ghi minh bạch trong Mục 9.3 rằng Bảng 9.1 là **Retrieval-Stage Pilot Benchmark** (đo độ trễ truy hồi và độ phủ từ khóa ngữ cảnh trên 100 câu hỏi), đồng thời chạy một script nhỏ so sánh 20–30 câu đại diện giữa `qwen2.5-7b:latest` (base) và `qwen2.5-7b-graphmind:latest` (fine-tuned) trên Ollama để có số liệu **Fine-tuning Effectiveness** & **End-to-End LLM Latency** thật.
- **Mức độ ưu tiên:** P0 (Bắt buộc).
- **Kết quả mong đợi:** Số liệu Proposal khớp 100% với mã nguồn thực nghiệm, bảo vệ được tính liêm chính khoa học trước Hội đồng.

### 1.2. Sửa 2 lỗi Runtime `500 Internal Server Error` trên Backend (ISS-002, ISS-003)
- **Lý do:** Cả hai tính năng (`Read-Only Cypher Guard` và `Executive Briefing Generator`) đều được nêu rõ trong Proposal và có nguy cơ crash ngay khi giảng viên demo.
- **Vị trí cần sửa:** [backend/app/main.py](file:///d:/CAPSTONE1/graph-mind/backend/app/main.py#L1-L25) và [backend/app/api/v1/dashboard.py](file:///d:/CAPSTONE1/graph-mind/backend/app/api/v1/dashboard.py#L770-L810).
- **Cách sửa cụ thể:**
  - Trong `main.py`: thêm `import re` và `from fastapi import ..., status`.
  - Trong `dashboard.py`: tách logic lấy danh sách cảnh báo rủi ro ra hàm helper `_compute_risk_alerts(...)` không phụ thuộc `fastapi.Query`, gọi hàm helper này trong cả `get_risk_alerts()` và `generate_executive_briefing()`.
- **Mức độ ưu tiên:** P0 (Bắt buộc).
- **Kết quả mong đợi:** `POST /api/neo4j/cypher` chặn đúng `403` (Ops), `400` (DELETE), `200` (MATCH); `POST /api/dashboard/briefing` trả `200` với bản tóm tắt điều hành từ Ollama.

### 1.3. Xử lý đồng bộ PB56 Workstations & Bắt buộc Đăng nhập Frontend (ISS-004, ISS-005)
- **Lý do:** Frontend đang tự mở thẳng màn hình Executive không cần đăng nhập (vi phạm bảo mật JWT/RBAC Mục 10) và bắn 4 lỗi `404` console vì PB56 tắt mặc định.
- **Vị trí cần sửa:** [frontend/src/App.jsx](file:///d:/CAPSTONE1/graph-mind/frontend/src/App.jsx#L118-L142), [backend/app/core/config.py](file:///d:/CAPSTONE1/graph-mind/backend/app/core/config.py#L28) và `.env` / `.env.example`.
- **Cách sửa cụ thể:**
  - Trong `App.jsx`: nếu không có `aegis_token` trong `localStorage`, điều hướng mặc định về `mode: "login"` thay vì `mode: "app"` với `ENTERPRISE_ROLES.executive`.
  - Bật `PB56_WORKSTATIONS_ENABLED=true` trong `.env` / `.env.example` (hoặc tắt polling `/api/v1/workstations/status` ở Frontend nếu quyết định không demo PB56 và cập nhật lại Proposal tương ứng).
- **Mức độ ưu tiên:** P0 (Bắt buộc).
- **Kết quả mong đợi:** Mở `http://localhost:5173/` bắt buộc đăng nhập; 0 lỗi `404` trong Browser Console.

### 1.4. Dọn dẹp Hardcode Prompt, Fake UI Claims & Dữ liệu trùng lặp Neo4j (ISS-006, ISS-008, ISS-011)
- **Lý do:** Tránh mất điểm uy tín kỹ thuật khi Hội đồng kiểm tra code và giao diện.
- **Vị trí cần sửa:** [inference/client.py](file:///d:/CAPSTONE1/graph-mind/backend/app/modules/m3_hybrid_copilot/inference/client.py#L207-L209), [LoginPage.jsx](file:///d:/CAPSTONE1/graph-mind/frontend/src/components/LoginPage.jsx), [dashboard.py](file:///d:/CAPSTONE1/graph-mind/backend/app/api/v1/dashboard.py#L244-L250) và Neo4j DB.
- **Cách sửa cụ thể:**
  - Xóa hoàn toàn các dòng hardcode `Case1: Z_min = 17.690 USD; Case2: Z_min = 1.820 VNĐ/ngày` trong `inference/client.py`.
  - Gỡ nhãn `"SOC2 Type II, ISO/IEC 27001, SAML 2.0, Microsoft Entra ID & Okta"` khỏi `LoginPage.jsx`.
  - Sửa key dictionary trong `get_contract_distribution()` khớp với kết quả Cypher (`'Pháp chế'` → `'Pháp chế (Legal)'`), kiểm tra lại tên thuộc tính `CONTAINS_PRODUCT` cho truy vấn Negative Margin, và dọn 4 `Document` trùng `id` trong Neo4j để thoát `Restricted Safe Mode`.
- **Mức độ ưu tiên:** P0 (Bắt buộc).
- **Kết quả mong đợi:** Backend khởi động sạch (không còn `[SafeMigration] CRITICAL`), UI khớp 100% với Scope của Proposal, không còn prompt hardcode.

---

## NHÓM 2: NÊN SỬA ĐỂ CẢI THIỆN ĐIỂM (MEDIUM — Ưu tiên P1)

### 2.1. Viết lại Mục 11 (Scrum Process) & Bổ sung Mục NFR + Phân công thành viên (ISS-009, ISS-010)
- **Lý do:** Đây là 3 phần Proposal bị trừ điểm nhiều nhất ở góc độ Software Engineering & Project Management.
- **Vị trí cần sửa:** Proposal Mục 6 (thêm 6.8 NFR), Mục 11 (Scrum Process), Mục 12 (Bảng Sprint).
- **Cách sửa cụ thể:**
  - Viết lại Mục 11 dài ~1 trang mô tả quy trình Scrum thực tế của nhóm C1SE18 (vai trò Scrum Master/PO/Dev, độ dài Sprint, Daily Standup/Sprint Review/Retrospective, Jira workflow, Git branch/PR, Definition of Done, quy trình Test). Thêm caption cho hình Scrum.
  - Thêm bảng **6.8 Non-Functional Requirements** định lượng rõ Performance (cập nhật SLA khớp thực tế hạ tầng local), Security, Reliability (bổ sung mô tả PR1 Crash Recovery mà nhóm đã cài đặt), Maintainability, Usability.
  - Thêm cột **Assigned Members** cho 5 sinh viên vào Bảng Sprint Mục 12.
- **Mức độ ưu tiên:** P1 (Nên sửa).
- **Kết quả mong đợi:** Nâng điểm tiêu chí Requirements, Methodology và Project Plan thêm +5 đến +7 điểm.

### 2.2. Chuẩn hóa Nội dung học thuật & Tính nhất quán Proposal (ISS-007, ISS-012, ISS-013, ISS-014, ISS-015, ISS-016, ISS-017)
- **Lý do:** Loại bỏ các mâu thuẫn nội bộ và tăng độ tin cậy học thuật.
- **Vị trí cần sửa:** Proposal Mục 1.4, 2, 4.2, 6.1 (LLMOps), 6.7, 9.1, 13 (Table 13.1), 16; và `forgot_password_router.py`.
- **Cách sửa cụ thể:**
  - Gỡ Table 13.1 (*Independent Reviewer Assessment* do AI tạo) khỏi Mục 13.
  - Bổ sung 2–3 dẫn chứng định lượng vào Problem Statement (Mục 2) và tiêu chí nghiệm thu định lượng vào Objectives (Mục 4.2).
  - Sửa Mục 6.1 (LLMOps) cho khớp thực tế (Inference Telemetry thay vì Kaggle/HF Hub tracking); sửa ví dụ 2-hop ở Bảng 9.1 (bỏ thực thể `Vendor`, dùng ví dụ CUAD); đồng bộ tên DB (`graph_mind`), version map (`Ver1.2`), và thêm trích dẫn IEEE cho Qwen2.5, Unsloth, Ollama.
  - Trong `forgot_password_router.py`: đổi phản hồi `404` thành `200` trung tính để chống Email Enumeration.
- **Mức độ ưu tiên:** P1 (Nên sửa).
- **Kết quả mong đợi:** Tài liệu nhất quán, chuyên nghiệp, không còn lỗ hổng phản biện dễ bị khai thác.

### 2.3. Hiệu đính thuật ngữ tiếng Anh & định dạng bảng biểu (ISS-018, ISS-019, ISS-020)
- **Lý do:** Nâng tính chuyên nghiệp trình bày học thuật.
- **Vị trí cần sửa:** Toàn văn Proposal DOCX.
- **Cách sửa cụ thể:** Thay *"Ingredients"* → *"Component"*, *"decentralization"* → *"authorization / access control"*, *"Binding"* → *"Constraints"*, xóa lặp `(knowledge_access_policies / knowledge_access_policies)`, đánh số đồng bộ toàn bộ 15 bảng (`Table 1.1` → `Table 15.1`).
- **Mức độ ưu tiên:** P1.
- **Kết quả mong đợi:** Văn bản chuẩn tiếng Anh chuyên ngành CNTT.

---

## NHÓM 3: CÓ THỂ CẢI THIỆN SAU (LOW / POST-CAPSTONE 1 — Ưu tiên P2)

### 3.1. Refactor `backend/app/main.py` (ISS-021)
- **Lý do:** `main.py` dài 3,319 dòng gây khó bảo trì và dễ phát sinh lỗi thiếu import.
- **Cách sửa cụ thể:** Tách các endpoint Neo4j, Qdrant, Search, Documents, Connectors, LLMOps từ `main.py` sang các file router riêng trong `app/api/v1/` sau khi hoàn tất bảo vệ Capstone 1.
- **Mức độ ưu tiên:** P2.

### 3.2. Tối ưu Neo4j Connection Pool & Caching cho Dashboard API (ISS-022)
- **Lý do:** Giảm độ trễ các endpoint đọc (`1.1s–3.0s`) và khắc phục cảnh báo `defunct connection` dưới tải đồng thời.
- **Cách sửa cụ thể:** Cấu hình `max_connection_lifetime` / `liveness_check_timeout` cho Neo4j driver, bổ sung TTL cache nhẹ (30–60s) cho các truy vấn tổng hợp KPI Dashboard, và hiển thị số nguồn thực từ `/api/health` thay vì số cứng `"247 nguồn đã kết nối"` trên sidebar Frontend.
- **Mức độ ưu tiên:** P2.


---

## TRẠNG THÁI THỰC THI KẾ HOẠCH (27/11/2026)

- **Nhóm 1 (P0 — Bắt buộc trước khi nộp):** **HOÀN THÀNH 100%** (1.0 WSOD `NavRail.jsx`, 1.1 Benchmark & Fine-tuning Eval, 1.2 hai lỗi `500` Backend, 1.3 PB56 & Auth gate Frontend, 1.4 Prompt hardcode, Login UI, Neo4j deduplication).
- **Nhóm 2 (P1 — Nên sửa để cải thiện điểm):** **HOÀN THÀNH 100%** (2.1 Mục 11 Scrum, Mục 6.8 NFR, phân công 5 thành viên Mục 12; 2.2 Gỡ Table 13.1 AI review, dẫn chứng McKinsey/WorldCC, Target KPIs, ví dụ 2-hop CUAD, chống Email Enumeration; 2.3 Hiệu đính toàn văn tiếng Anh & thêm `[14]–[18]` trong [C1SE18_Proposal_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1.2.docx)).
- **Nhóm 3 (P2 — Cải thiện sau Capstone 1):** Giữ cho Sprint hậu kỳ (refactor `main.py`, tinh chỉnh Neo4j pool, thay Tailwind CDN).
