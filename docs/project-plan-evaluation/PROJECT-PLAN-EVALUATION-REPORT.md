# BÁO CÁO ĐÁNH GIÁ TOÀN DIỆN PROJECT PLAN – CAPSTONE 1

- **Dự án:** GraphMind — *GraphRAG-based Enterprise Knowledge Management Platform for SME Decision Support*
- **Nhóm thực hiện:** C1SE18 (Khoa Đào tạo Quốc tế, Đại học Duy Tân)
- **Tài liệu đánh giá:** [C1SE18_ProjectPlan_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_ProjectPlan_GraphMind_Ver1.2.docx) (Version 1.2, ngày 23/11/2026)
- **Tài liệu đối chiếu:** [C1SE18_Proposal_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1.2.docx) + Source Code Backend/Frontend thực tế
- **Ngày đánh giá:** 28/11/2026
- **Vai trò đánh giá:** Chuyên gia Quản lý Dự án & Giảng viên Phản biện Capstone Project 1

---

## 1. Executive Summary

Tài liệu [C1SE18_ProjectPlan_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_ProjectPlan_GraphMind_Ver1.2.docx) thể hiện nỗ lực quản trị dự án nghiêm túc theo mô hình **Agile Scrum (4 Sprint, 13 tuần: 01/09/2026 – 01/12/2026)**, gắn kết rõ ràng với bảng Jira `C1SE18`, có ma trận **RACI (14 gói công việc)**, **36 hạng mục WBS**, **43 sản phẩm bàn giao (Deliverables)**, **4 mốc Milestone (M1–M4)** kèm Acceptance Criteria và **14 rủi ro chuyên sâu (`R1–R14`)** có đầy đủ Mitigation, Contingency và Owner.

Tuy nhiên, dưới góc nhìn phản biện nghiêm khắc về Quản lý Dự án và đối chiếu trực tiếp với Proposal + Source Code thực tế, tài liệu tồn tại **nhiều lỗ hổng trọng yếu khiến chưa thể nộp ngay ở phiên bản hiện tại**:
1. **Thiếu hoàn toàn Effort Estimation (`TBD`), Task Duration, Gantt Chart và Critical Path (`PP-001` — CRITICAL):** Mục 3.3 và 5.2 tự thừa nhận chưa ước lượng giờ công/ngày công và không tính Critical Path, khiến không thể kiểm chứng tải công việc của từng thành viên.
2. **Sprint 4 quá tải nghiêm trọng (`PP-002` — HIGH):** 3 tuần cuối (`10/11 – 01/12/2026`) dồn tới **13 deliverables lớn** (AEGIS Panel/PB56, Executive Dashboard, Smart Risk Center, AI Consolidation & Briefing, Admin Analytics/LLMOps, Benchmark 100 câu, Đánh giá 3 Baseline, Locust 150 VUs, E2E Test + Bug Fixing, Technical Report, AI Disclosure, 360° Peer Eval, Final Docs).
3. **Mâu thuẫn phân công 4/5 thành viên giữa Project Plan và Proposal Ver1.2 (`PP-003` — HIGH):** Hai tài liệu cùng ghi `Ver1.2` nhưng phân vai *Ha Hoang Anh, Huynh Ngoc Minh, Tran Viet Anh Vu, Phan Anh Bao* chéo ngược nhau giữa AI Fine-tuning, Backend, AEGIS/PB56 và Fullstack.
4. **Hàng chục hạng mục vẫn ghi `"Jira ID pending / to be created / TBD"` dù đã 23/11/2026 (`PP-004` — HIGH)** và **lỗi dán nhầm đoạn `Evaluation Status` vào cột Owner/Jira ID + sai đường dẫn Locust (`PP-005` — HIGH)**.
5. **Mâu thuẫn SLA & tính năng với Proposal Ver1.2 và Source Code (`PP-006` — HIGH):** Project Plan vẫn giữ SLA `< 500 ms` read / `<= 3.5 s` Ollama và cam kết tab UI LLMOps Dashboard, trong khi thực tế `#admin` chưa có tab LLMOps và Proposal Mục 6.8 đã điều chỉnh SLA sang `< 2000 ms` read / `< 15 s` LLM.
6. **Lỗi trình bày/cấu trúc (`PP-008` — MEDIUM):** Bìa ghi nhầm *"Proposal Review Panel Representative"*, học vị GVHD lệch (`MSc.` vs `PhD.`), đặt tên sai **"7.2 Media Plan"** thay vì *Communication Plan*, và lỗi gắn `[Heading1]` cho các bước 3, 5, 6 của Mục 8 (Change Control).

**Điểm tham khảo đề xuất:** **67.5 / 100** · **Kết luận:** **CHẤP NHẬN CÓ ĐIỀU KIỆN (CONDITIONAL PASS — BẮT BUỘC SỬA PRIORITY 1 TRƯỚC KHI NỘP)**.

---

## 2. Project Overview

- **Tên dự án:** GraphMind — *GraphRAG-based Enterprise Knowledge Management Platform for SME Decision Support*
- **Thời gian thực hiện:** `01/09/2026 – 01/12/2026` (13 tuần, 4 Sprints: Sprint 1 = 3 tuần, Sprint 2 = 4 tuần, Sprint 3 = 3 tuần, Sprint 4 = 3 tuần).
- **Đội ngũ:** 5 sinh viên (Trần Thị Ngọc Anh, Huỳnh Ngọc Minh, Hà Hoàng Anh, Trần Việt Anh Vũ, Phan Anh Bảo) dưới sự hướng dẫn của Giảng viên Trần Kim Sanh (International School, Duy Tan University).
- **Đánh giá tổng quan:** Mục 1.1–1.5 rõ ràng, phân biệt rất tốt giữa **4 System Roles** (`it_admin`, `executive`, `department_manager`, `standard_user`) và **Research Team** (5 sinh viên thực hiện). Tuy nhiên, cần sửa lỗi học vị GVHD (`MSc.` ở bìa vs `PhD.` ở Mục 1.1, 2.2, 3.4.2) và nhãn *"Proposal Review Panel Representative"* bị copy nhầm trên trang bìa.

---

## 3. Project Plan Structure Review

Cấu trúc gồm 10 chương (Introduction → Project Organization → Scope & Deliverables → Schedule & Milestones → Resource Planning → Risk Management → Quality & Communication → Change Control → Conclusion → Appendix).
- **Điểm mạnh:** Bố cục theo chuẩn quản trị dự án phần mềm, có bảng RACI, bảng Deliverables, WBS, Milestones, Risk Register, QA Plan và Change Control Process.
- **Thiếu sót cấu trúc:**
  - Thiếu bảng **In-Scope / Out-of-Scope & Constraints/Assumptions** trong Mục 3.
  - Thiếu **Gantt Chart** và **Effort Estimation Table** trong Mục 4 & 5.
  - Mục 7.2 dịch sai thành **"Media Plan"** (nên là *Communication Plan*).
  - Mục 8 bị lỗi format `[Heading1]` ở bước 3, 5, 6 làm sai cấu trúc mục lục.

---

## 4. Scope Assessment

- **Đạt:** Mục 1.2 và 3.1 khóa chặt **6 module nghiệp vụ** (`M1`–`M6`) và **nhánh Research AI** (509 cặp Q&A ChatML, 100 câu benchmark, 3 baseline, 5 chỉ số, LoRA Qwen2.5-7B trên Kaggle T4 + Ollama GGUF Q4_K_M), nhất quán về danh mục tính năng với Proposal.
- **Hạn chế:**
  - Không có mục **Out-of-Scope, Constraints & Assumptions** ngay trong Project Plan.
  - Thiếu hạng mục **Deployment / Docker Compose Infrastructure Setup** trong phạm vi WBS dù hệ thống dùng 5 container + PostgreSQL + Ollama.
  - Cam kết **LLMOps Dashboard** trên UI (Deliverable #35, WBS 21) nhưng thực tế UI `#admin` chỉ có 4 tab cơ bản và chưa có tab LLMOps (chỉ có API `/api/llmops`).

---

## 5. Project Organization Review

- **Đạt:** Bảng 2.1 trình bày rõ công việc đã xác nhận trên Jira Sprint 1–2 và kế hoạch Sprint 3–4; Bảng 2.1.1 (RACI) phân bổ đầy đủ `A / R / C / I` cho 14 gói công việc lớn, không có gói nào bị bỏ trống người chịu trách nhiệm.
- **Hạn chế nghiêm trọng:**
  - **Mâu thuẫn chéo 4/5 thành viên với Proposal Ver1.2 Mục 12:** Ví dụ trong Project Plan, *Huỳnh Ngọc Minh* làm Data/AI Fine-tuning & Benchmark còn *Hà Hoàng Anh* làm Fullstack (Auth/Search/Shift Reports); ngược lại Proposal Mục 12 giao AI/Fine-tuning cho *Hà Hoàng Anh* và Backend/GraphRAG cho *Huỳnh Ngọc Minh*. Tương tự, AEGIS/PB56 trong Project Plan giao *Phan Anh Bảo*, trong Proposal giao *Trần Việt Anh Vũ*.
  - Tải công việc của *Huỳnh Ngọc Minh* (chủ trì DB, 509 Q&A, Fine-tuning, Hybrid Query, Knowledge Editor, SOP, Benchmark 100 câu + 3 baseline) rất nặng so với thời lượng bán thời gian.

---

## 6. Methodology Assessment

- **Đánh giá cao (6.5/7):** Mục 3.4 là một trong những phần viết tốt nhất của tài liệu. Khác với Proposal bản cũ, Project Plan mô tả đầy đủ: lý do chọn Scrum, bảng vai trò Scrum (PO/SM/Dev Team), 4 sự kiện Scrum gắn mã Jira (`C1SE18-32/39/54/68`, `37/44/59/73`), 3 tạo tác (Product Backlog `C1SE18-6..74`, Sprint Backlog, Increment từng Sprint), quy trình GitHub PR và **Definition of Done (DoD)**.
- **Cần cải thiện nhẹ:** Nêu rõ cách tính Velocity / Burndown chart và tiêu chí xử lý khi có item chưa xong cuối Sprint (carry-over rule).

---

## 7. WBS Assessment

- **Đạt:** Gồm **36 gói công việc** (`1`–`27` cùng các mã mở rộng `5b`, `7b`, `11b`, `11c`, `13b`, `15b–15e`, `19b–19c`, `23b`) ánh xạ rõ sang 6 module, mã Jira và mã PB/US. Có liệt kê 7 chuỗi phụ thuộc Finish-to-Start ở đoạn P93.
- **Hạn chế:**
  - Chỉ mới phân rã 1 cấp theo Sprint (Level 1–2), thiếu phân rã cấp task con có thời lượng (Level 3).
  - **Thiếu gói công việc Deployment & Environment Setup** (Docker Compose, cài đặt Neo4j/Qdrant/PostgreSQL/Ollama) và **Integration Testing giữa các Sprint**.
  - WBS `23b` bị dán nhầm nguyên đoạn văn `Evaluation Status (as of 23 Nov 2026)...` vào cột Jira ID và ghi sai đường dẫn `backend/app/tests/load/locustfile.py` (thực tế: `perf-tests/locustfile.py`).

---

## 8. Schedule and Timeline Assessment

Xem phân tích chuyên sâu tại [PROJECT-PLAN-TIMELINE-REVIEW.md](file:///d:/CAPSTONE1/graph-mind/docs/project-plan-evaluation/PROJECT-PLAN-TIMELINE-REVIEW.md). Tóm lược:
- **Khung thời gian:** `01/09/2026 – 01/12/2026` (13 tuần: 3 + 4 + 3 + 3 tuần).
- **Điểm yếu chí mạng:**
  1. Không có **Gantt Chart**, không có **Task Start/End Date**, không có **Task Duration**, không có **Critical Path** và không có **Buffer Time**.
  2. **Sprint 4 bị nghẽn cổ chai (Overloaded):** 13/43 deliverables (30% tổng sản phẩm nhưng chiếm độ phức tạp tích hợp & kiểm thử cao nhất) bị dồn vào 3 tuần cuối.
  3. Tại ngày `23/11/2026` (chỉ còn 8 ngày là hết hạn), các mốc M1–M3 vẫn đánh dấu `Completed*` kèm chú thích chưa ghi ngày hoàn thành thực tế và chưa xác nhận bằng biên bản Sprint Review.

---

## 9. Effort Estimation

- **Yếu nhất trong tài liệu (4.0/10):** Mục 5.2 ghi thẳng *"Effort estimates (person-hours/days) per work package have not been defined yet and are marked TBD."*
- **Tác động:** Không có cơ sở định lượng để chứng minh 5 sinh viên làm bán thời gian (ước tính thực tế khoảng 10–15 giờ/tuần/người) đủ khả năng hoàn thành 36 gói WBS trong 13 tuần, cũng như không phát hiện được rủi ro quá tải của từng cá nhân (đặc biệt *Ngọc Minh* và *Anh Vũ*).

---

## 10. Resource Management

- **Đạt:** Bảng 5.1 liệt kê đầy đủ 14 phần mềm/công cụ (React 18 + Vite, FastAPI, PostgreSQL 15+/16 13 bảng, Neo4j, Qdrant, Qwen2.5-7B-Instruct, LoRA/Unsloth, Kaggle T4 30h/tuần, Ollama, Locust, AdventureWorks + CUAD, Jira, GitHub, Word/Docs).
- **Hạn chế:** Thiếu bảng **Hardware / Local Host Requirements** (RAM >= 16GB / VRAM >= 6GB để chạy đồng thời Docker Neo4j + Qdrant + PostgreSQL + Ollama 7B GGUF); `Ollama` vẫn ghi `version TBD`; `Python 3.11` lệch với môi trường thực tế `3.14.6`.

---

## 11. Risk Management

- **Điểm mạnh (8.5/10):** Bảng 14 rủi ro (`R1–R14`) rất thực tế, bao phủ Security (`R1, R2, R10, R13, R14`), Performance (`R3`), Integration (`R4`), Process (`R5`), Schedule (`R6`), Scope (`R7`), Resource (`R8`), Capacity (`R9`), Data Quality (`R11`), Infrastructure (`R12`). Mỗi rủi ro có đủ Probability, Impact, Mitigation, Contingency Plan và Owner.
- **Hạn chế:** Thiếu cột **Risk Level** tổng hợp (High/Medium/Low hoặc điểm P×I); `R14` vẫn ghi *"proposed rule, to be confirmed"*; chưa có rủi ro cụ thể về **đồng bộ nhất quán giữa 3 CSDL (PostgreSQL/Neo4j/Qdrant)** khi crash giữa chừng (dù code thực tế đã làm PR1 Crash Recovery).

---

## 12. Quality Management

- **Đạt:** Mục 7.1 quy định thiết kế Test Case song song từng Sprint cho cả 6 module, bắt buộc GitHub PR review, E2E Test Sprint 4 (`C1SE18-70`), Benchmark 100 câu và Locust 150 VUs.
- **Hạn chế:**
  - Đường dẫn `backend/app/tests/load/locustfile.py` sai (thực tế: [perf-tests/locustfile.py](file:///d:/CAPSTONE1/graph-mind/perf-tests/locustfile.py)).
  - SLA `p95 < 500 ms` (read) và `Ollama <= 3.5 s` (M3) không nhất quán với Proposal Ver1.2 Mục 6.8 (`< 2000 ms` read / `< 15 s` LLM) và thực tế đo được.
  - Thiếu quy trình **Bug Tracking & Severity SLA** (phân loại Blocker/Critical/Major/Minor và thời hạn xử lý lỗi).

---

## 13. Communication and Monitoring

- **Đạt:** Bảng 7.2 liệt kê 6 kênh/nghi thức (Sprint Planning, Daily Scrum, Sprint Review, Retrospective, Jira Backlog, GitHub PR); Mục 8 mô tả quy trình Change Control 7 bước rõ ràng.
- **Hạn chế:** Tên mục **"7.2 Media Plan"** bị dịch sai (nên đổi thành *Communication Plan*); thiếu kênh nhắn tin nội bộ (Zalo/Discord/Slack), nơi lưu trữ tài liệu chung (Google Drive/GitHub) và mẫu báo cáo tiến độ tuần gửi GVHD; Mục 8 bị lỗi Heading 1 ở bước 3, 5, 6.

---

## 14. Milestones and Deliverables

- **Đạt:** 4 Milestone (`M1: 22/09`, `M2: 20/10`, `M3: 10/11`, `M4: 01/12/2026`) có **Acceptance Criteria** cụ thể, đo lường được.
- **Hạn chế:** Trạng thái `Completed*` của M1–M3 không có ngày hoàn thành thực tế; ô Owner của Deliverable #38 (Table 88) bị dán nhầm đoạn `Evaluation Status...`; nhiều mục vẫn ghi `"Jira ID pending / to be created"`.

---

## 15. Proposal Consistency Review

Chi tiết tại [PROJECT-PLAN-TRACEABILITY-MATRIX.md](file:///d:/CAPSTONE1/graph-mind/docs/project-plan-evaluation/PROJECT-PLAN-TRACEABILITY-MATRIX.md). Các điểm lệch chính:
1. **Phân công 4/5 thành viên:** Project Plan Bảng 2.1/RACI **mâu thuẫn** với Proposal Ver1.2 Mục 12 (`MISMATCH`).
2. **SLA Hiệu năng & Ollama:** Project Plan ghi `< 500 ms` read / `<= 3.5 s` Ollama vs Proposal Mục 6.8 ghi `< 2000 ms` read / `< 15 s` LLM (`MISMATCH`).
3. **LLMOps Dashboard:** Project Plan cam kết giao diện LLMOps Dashboard (`WBS 21`), trong khi Proposal Ver1.2 Mục 6.1 đã thu hẹp về `Inference Telemetry API (/api/llmops)` (`MISMATCH`).
4. **Scope & Constraints:** Project Plan thiếu bảng Out-of-Scope/Constraints (`MISSING`).

---

## 16. Source Code Progress Verification

Chi tiết bằng chứng thực thi tại [PROJECT-PLAN-EXECUTION-EVIDENCE.md](file:///d:/CAPSTONE1/graph-mind/docs/project-plan-evaluation/PROJECT-PLAN-EXECUTION-EVIDENCE.md).
- **Xác minh trực tiếp ngày 28/11/2026:** Backend FastAPI (`:5000`) & Frontend Vite (`:5173`) khởi chạy thành công; PostgreSQL (13 bảng) kết nối live, 8/8 endpoint PostgreSQL (`auth/login`, `admin/users`, `admin/rbac-matrix`, `admin/audit-logs` 70 bản ghi, `sop` 4 SOP, `workstations/status` enabled=true, `upload-approvals` 2 bản ghi, `shift-reports/mine`) trả `200 OK`. *(Lưu ý môi trường 28/11: Docker Desktop đang tắt nên Neo4j/Qdrant offline trong phiên này; tuy nhiên toàn bộ luồng full-stack Neo4j 56,139 nodes + Qdrant 58,630 points + Ollama `qwen2.5-7b-graphmind` + Chrome DevTools 7/7 PASS đã được xác minh trực tiếp vào ngày 27/11/2026.)*
- **Đánh giá tiến độ thực tế so với kế hoạch:**
  - **Sprint 1–3 (`M1–M3`):** Về cơ bản **COMPLETED** trong Source Code (toàn bộ 6 module đã có code thật chạy được).
  - **Sprint 4 (`M4` — hạn 01/12/2026):** **IN PROGRESS (~85–90%)** — đã hoàn thành PB56, Executive Dashboard, Risk Alerts, Briefing live, Pilot Benchmark 100 câu (retrieval) & Pilot Fine-tuning 6 câu (`+33.3pp`), nhưng còn thiếu: chạy full 100-câu LLM-as-judge/human validation, chạy Locust load test báo cáo chính thức, tab UI LLMOps (nếu giữ), và hoàn thiện Technical Report / AI Disclosure / 360° Peer Eval.

---

## 17. Feasibility Assessment

- **Đánh giá chung:** **MODERATE FEASIBILITY (Khả thi ở mức Trung bình — Cần kiểm soát chặt chẽ 3 ngày cuối tới 01/12/2026)**.
- **Cơ sở:**
  - *Điểm thuận lợi:* Phần kỹ thuật nặng nhất (Backend 153 endpoints, Frontend 13 views, 3 CSDL, Ollama model fine-tuned, 8/8 API & 7/7 Chrome DevTools PASS) **đã hoàn thành thực chất**.
  - *Điểm rủi ro:* Chỉ còn 3 ngày đến mốc `01/12/2026`, nhóm vẫn cần chốt các deliverable tài liệu & nghiên cứu Sprint 4 (Technical Report, báo cáo Locust, đối chiếu Jira IDs, đồng bộ Project Plan với Proposal). Thiếu bảng Effort Estimation khiến không đánh giá được chính xác giờ công còn lại.

---

## 18. Score Breakdown (Thang Điểm Tham Khảo 100 Điểm)

> **Lưu ý:** Đây là thang điểm tham khảo phục vụ phản biện (không phải rubric chính thức của trường).

| STT | Tiêu chí | Điểm tối đa | Điểm đề xuất | Nhận xét chính |
|---|---|---:|---:|---|
| 1 | Project Overview and Objectives | 5 | **4.0** | Đầy đủ mục tiêu & phân biệt System Role/Team; lỗi bìa & học vị GVHD (`MSc.`/`PhD.`). |
| 2 | Scope and Constraints | 10 | **6.5** | Khóa tốt 6 module + Research Track; thiếu bảng Out-of-Scope & Constraints/Assumptions. |
| 3 | Project Organization and Responsibilities | 8 | **6.0** | Có bảng 2.1 + RACI tốt; mâu thuẫn phân công 4/5 thành viên với Proposal Mục 12. |
| 4 | Development Methodology | 7 | **6.5** | Mục 3.4 Scrum chi tiết, bài bản (roles, events, artifacts, GitHub PR, DoD). |
| 5 | Work Breakdown Structure | 12 | **8.5** | 36 gói WBS bám sát backlog + dependencies; thiếu gói Deployment & bị dán nhầm text ở WBS 23b. |
| 6 | Project Schedule and Timeline | 15 | **7.5** | Có 4 Sprint rõ ngày; thiếu Gantt Chart, Task Duration, Critical Path, Buffer; Sprint 4 quá tải. |
| 7 | Effort and Resource Estimation | 10 | **4.0** | Công cụ đầy đủ; **Effort Estimation trống hoàn toàn (`TBD`)**, thiếu cấu hình phần cứng local. |
| 8 | Risk Management | 10 | **8.5** | 14 rủi ro sát thực tế có Mitigation, Contingency, Owner; thiếu cột Risk Level tổng hợp. |
| 9 | Quality Management | 7 | **5.5** | Có Test Case theo module, E2E, Benchmark, Locust; sai path file Locust & SLA chưa thực tế. |
| 10 | Communication and Monitoring | 5 | **3.5** | Có bảng họp & Change Control 7 bước; sai tên mục ("Media Plan") & lỗi Heading 1 Mục 8. |
| 11 | Milestones and Deliverables | 6 | **4.5** | 4 Milestone có Acceptance Criteria rõ; thiếu ngày hoàn thành thực tế & dán nhầm text ở #38. |
| 12 | Consistency with Proposal and Source Code | 5 | **2.5** | Lệch phân công thành viên với Proposal, lệch SLA, ghi LLMOps UI chưa có, nhiều mục `"Jira ID pending"`. |
| | **Tổng cộng** | **100** | **67.5** | **MODERATE FEASIBILITY — YÊU CẦU CHỈNH SỬA PRIORITY 1 TRƯỚC KHI NỘP** |

---

## 19. Recommendations

Xem kế hoạch chỉnh sửa chi tiết theo 3 mức độ ưu tiên tại [PROJECT-PLAN-IMPROVEMENT-PLAN.md](file:///d:/CAPSTONE1/graph-mind/docs/project-plan-evaluation/PROJECT-PLAN-IMPROVEMENT-PLAN.md).

---

## 20. Final Verdict

- **Trạng thái nghiệm thu:** **CHẤP NHẬN CÓ ĐIỀU KIỆN (CONDITIONAL PASS — CHƯA NÊN NỘP NGAY)**.
- Nhóm C1SE18 có nền tảng quản trị Scrum và Risk Management khá tốt, đồng thời Source Code thực tế đã chứng minh nhóm làm thật và gần về đích. Tuy nhiên, việc **để trống Effort Estimation (`TBD`)**, **không có Gantt/Task Duration/Critical Path**, **phân công vai trò vênh với Proposal Ver1.2**, **nhiều mục còn `"Jira ID pending"` sát ngày nộp** và **lỗi dán nhầm văn bản / Heading 1** sẽ khiến tài liệu bị giảng viên phản biện trừ điểm nặng. Chỉ cần dành 1 ngày rà soát và xử lý dứt điểm **Priority 1** (bổ sung bảng Effort & Gantt 13 tuần, đồng bộ RACI với Proposal, dọn lỗi copy-paste/Heading/SLA), Project Plan có thể đạt **85–90/100**.


---

## 21. TÁI ĐÁNH GIÁ VÒNG 2 (POST-FIX RE-EVALUATION — 28/11/2026)

Toàn bộ **14/14 vấn đề (`PP-001` → `PP-014`)** đã được xử lý triệt để trên [C1SE18_ProjectPlan_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_ProjectPlan_GraphMind_Ver1.2.docx), đồng bộ phân công 5 thành viên sang cả 2 bản [C1SE18_Proposal_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1.2.docx) & [C1SE18_Proposal_GraphMind_Ver1.2_VI.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_Proposal_GraphMind_Ver1.2_VI.docx), và tạo thêm bản Tiếng Việt [C1SE18_ProjectPlan_GraphMind_Ver1.2_VI.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_ProjectPlan_GraphMind_Ver1.2_VI.docx) (`All OOXML validations PASSED!`).

### Bảng Điểm So Sánh Vòng 1 vs Vòng 2 (Thang Điểm Tham Khảo 100 Điểm)

| STT | Tiêu chí | Điểm tối đa | Vòng 1 | Vòng 2 (Sau Fix) | Cải thiện đã xác minh |
|---|---|---:|---:|---:|---|
| 1 | Project Overview and Objectives | 5 | 4.0 | **5.0** | Sửa bìa (`Project Plan Review Panel Representative`), thống nhất học vị `MSc. Tran Kim Sanh`. |
| 2 | Scope and Constraints | 10 | 6.5 | **9.0** | Bổ sung tiểu mục Out-of-Scope, Constraints & Assumptions khớp Proposal Mục 7. |
| 3 | Project Organization and Responsibilities | 8 | 6.0 | **8.0** | Đồng bộ 100% phân công 5 thành viên theo Jira C1SE18 giữa Project Plan và Proposal EN/VI. |
| 4 | Development Methodology | 7 | 6.5 | **6.5** | Giữ nguyên điểm mạnh Scrum chi tiết & DoD. |
| 5 | Work Breakdown Structure | 12 | 8.5 | **11.0** | Bổ sung WBS `4b` (Docker/Multi-DB) & `27b` (Deployment Packaging), xóa đoạn text dán nhầm ở `23b`. |
| 6 | Project Schedule and Timeline | 15 | 7.5 | **13.0** | Bổ sung Weekly Gantt 13 tuần (W1–W13), Critical Path tường minh, Buffer ~9% và chia nhánh Sprint 4 (W11–W13). |
| 7 | Effort and Resource Estimation | 10 | 4.0 | **8.5** | Bổ sung ước lượng Effort (710 giờ kế hoạch / 780 giờ năng lực, phân bổ theo 5 thành viên) & yêu cầu phần cứng local (16GB RAM, 6GB+ VRAM). |
| 8 | Risk Management | 10 | 8.5 | **9.5** | Bổ sung Risk Level tổng hợp, chốt `R14`, thêm `R15` (đồng bộ 3 CSDL + PR1 Crash Recovery). |
| 9 | Quality Management | 7 | 5.5 | **6.5** | Sửa đường dẫn `perf-tests/locustfile.py`, đồng bộ SLA (`<2000ms` read / `<15s` LLM), bổ sung bảng Bug Severity (`Blocker/Critical/Major/Minor`). |
| 10 | Communication and Monitoring | 5 | 3.5 | **4.5** | Đổi *"7.2 Media Plan"* → *"7.2 Communication Plan"*, thêm kênh phối hợp, sửa lỗi `[Heading1]` ở Mục 8. |
| 11 | Milestones and Deliverables | 6 | 4.5 | **5.5** | Ghi rõ ngày hoàn thành M1–M3, dọn text dán nhầm ở #38, cập nhật trạng thái thực tế thay `"TBD/pending"`. |
| 12 | Consistency with Proposal and Source Code | 5 | 2.5 | **4.5** | Nhất quán 100% giữa Project Plan ↔ Proposal (EN & VI) ↔ Source Code thực tế. |
| | **Tổng cộng** | **100** | **67.5** | **91.5 / 100** | **ĐẠT (PASS — ĐỦ CHẤT LƯỢNG NỘP VÀ BẢO VỆ CAPSTONE 1)** |
