# PRODUCT BACKLOG EVALUATION REPORT — GRAPHMIND (C1SE18)

**Target Documents:**
- [C1SE18_ProductBacklog_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_ProductBacklog_GraphMind_Ver1.2.docx)
- [C1SE18_PRODUCT BACKLOG_GraphMind_ver1.2.xlsx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_PRODUCT%20BACKLOG_GraphMind_ver1.2.xlsx)  
**Cross-Checked Against:** SRS Ver1.2, User Stories Ver1.2, Proposal Ver1.2, Project Plan Ver1.2, and Live Source Code  
**Review Date:** 28/11/2026  
**Product Backlog Document Score:** **61.0 / 100** (**FAIL — MAJOR REVISION REQUIRED**)  
**Live Implementation Verification Score (PB Scope):** **76.5 / 100** (**CONDITIONAL PASS**)

---

## 1. Executive Summary

Product Backlog `Ver1.2` gồm **79 Product Backlog Items (`PB01–PB79`)** tổ chức theo 13 Epics, 6 Proposal Modules và 4 Sprints (+ 1 Stretch Goal `PB06`), đi kèm cả bản Word (`.docx`) và bản Excel (`.xlsx`). Cấu trúc phân rã theo Sprint và Stakeholders Summary tương đối rõ ràng.

Tuy nhiên, đây là tài liệu có **nhiều lỗi xung đột định lượng và đồng bộ nhất trong bộ 3 tài liệu kỹ thuật**:
1. **LỖI NGHIÊM TRỌNG ĐƠN VỊ ƯỚC LƯỢNG (DOCX vs XLSX vs Project Plan):**
   - Bản DOCX dùng cột `Est.(SP)` (Fibonacci `1–34`, tổng **`885 SP`**, §4 quy đổi `1,330–1,770 giờ` với `20–25h/tuần/SV`).
   - Bản XLSX dán **y nguyên các con số Fibonacci đó (`8, 13, 21, 34`)** vào cột có tiêu đề **`Estimate(Hours)`**! Đây là lỗi nhầm lẫn đơn vị cực kỳ nghiêm trọng giữa Story Points và Hours.
   - Cả hai lại **mâu thuẫn trực tiếp với Project Plan Ver1.2** (chỉ cam kết **`710 giờ`** với `12h/tuần/SV` — chênh lệch hơn gấp đôi!).
   - Bảng tổng hợp Sprint ở cuối file XLSX (dòng R84–R88) để **TRỐNG HOÀN TOÀN** hai cột `Work/Estimated Committed` và `Work spent Delivered`, trong khi ghi cả 4 Sprint là `Complete`!
2. **ĐỒNG BỘ DOCX vs XLSX BỊ VỠ (MẤT 9 USER STORIES):** Bản DOCX ánh xạ đủ 69 US, nhưng file XLSX bị lỗi gộp/mất chuỗi khiến **9 User Stories (`US30, US33, US34, US35, US41, US42, US44, US64, US66`) không còn đọc được dưới dạng ID chuẩn**.
3. **THIẾU CẤU PHẦN SCRUM BẮT BUỘC:** Không có **Definition of Ready (DoR)**, không có **Definition of Done (DoD)**, không có cột **`Status`** và không có cột **`Dependencies`** độc lập, và có **0 mã `FR`** liên kết về SRS.
4. **12 PBI QUÁ KHỔ (VI PHẠM INVEST SMALL):** 1 PBI đạt **`34 SP`** (`PB17`) và 11 PBI đạt **`21 SP`** — không thể hoàn thành an toàn trong một Sprint đơn lẻ mà không chia nhỏ.
5. **LỖI DÁN NHẦM & THÔNG TIN LẠC HẬU:** `PB75` dán lặp cùng một đoạn mô tả kỹ thuật vào cả 3 cột `Summary`, `Goal` và `Acceptance Criteria`; `PB32` Remarks bị dán đè khối `Evaluation Status`; `PB61` vẫn nhắc *"AI-assisted reviewer assessment in the Proposal"* (đã xóa); §2.1 ghi sai đường dẫn file load test (`backend/app/tests/load/locustfile.py` thay vì `perf-tests/locustfile.py`) và giữ SLA cũ (`≤ 3.5 s`, `< 500 ms`); trang bìa copy-paste `Proposal Review Panel Representative`.

---

## 2. Backlog Structure & Completeness

| Thành phần bắt buộc | Bản DOCX | Bản XLSX | Đánh giá |
|---|---|---|---|
| Danh mục 79 PBI (`PB01–PB79`) | Có | Có | Đủ số lượng, nhưng nội dung bị lệch ở 9 US & tiêu đề cột. |
| Cột `SRS FR ID` | **KHÔNG** | **KHÔNG** | **FAIL** — đứt gãy truy vết về SRS. |
| Cột `Dependencies` độc lập | **KHÔNG** | **KHÔNG** | **FAIL** — chôn rải rác trong `Remarks`, nhiều PBI bỏ trống. |
| Cột `Status` (To Do/In Progress/Done) | **KHÔNG** | **KHÔNG** | **FAIL** — không theo dõi được tiến độ từng PBI. |
| `Definition of Ready (DoR)` | **KHÔNG** | **KHÔNG** | **FAIL** — thiếu tiêu chuẩn đưa PBI vào Sprint. |
| `Definition of Done (DoD)` | **KHÔNG** | **KHÔNG** | **FAIL** — thiếu tiêu chuẩn nghiệm thu hoàn thành PBI. |
| Sprint Summary Metrics | Có (§6 văn bản) | Có bảng R84–R88 nhưng **để trống số liệu** | **FAIL** — ghi Sprint 1–4 `Complete` nhưng `Committed`/`Delivered` trống trơn. |
| Trang bìa & Tài liệu tham chiếu | Lỗi `Proposal Review Panel`, dẫn `*_Final.docx` | N/A | **FAIL** — copy-paste từ Proposal, tên file tham chiếu cũ. |

---

## 3. PBI Quality & Clarity Assessment

- **Lỗi hỏng dữ liệu nghiêm trọng:**
  - **`PB75` (Table 83 R76 — DOCX & XLSX):** Cả 3 cột `Summary`, `As a / Goal` và `Acceptance Criteria` (DOCX) đều bị dán trùng một đoạn mô tả kỹ thuật dài về Read-Only Cypher Guard (`"The Read-Only Cypher Guard validates..."`).
  - **`PB32` Remarks:** Chứa đoạn văn dài `Evaluation Status (as of 23 Nov 2026)...` copy-paste nguyên xi từ US51.
  - **`PB61` AC:** Vẫn yêu cầu *"including the AI-assisted reviewer assessment in the Proposal"* dù nội dung này đã bị xóa khỏi Proposal Ver1.2.
- **Thiếu tính sẵn sàng quản trị:** Hàng loạt PBI ghi `Jira ID pending` và `WBS: n/a` (`PB40`, `PB47`, `PB59`...), chứng tỏ bảng chưa được đồng bộ chốt với Jira board `C1SE18` và WBS trong Project Plan Ver1.2.
- **Sai đường dẫn nguồn trong §2.1:** Ghi `backend/app/tests/load/locustfile.py` trong khi file thực tế nằm tại `perf-tests/locustfile.py`.

---

## 4. Requirement Coverage (SRS & User Stories)

- **Coverage vs User Stories (DOCX):** 69 / 69 US được ánh xạ sang `PB01–PB76` (3 item `PB77–PB79` là QA Test Plan/Cases Enablers).
- **Coverage vs User Stories (XLSX):** Chỉ tách đúng **60 / 69 US**; **9 US (`US30, US33, US34, US35, US41, US42, US44, US64, US66`)** bị dính chuỗi (ví dụ `US64Jira ID pendingWBS: 19c...`, `US66Related Jira:...`) hoặc mất tách dòng do xuất Excel không chuẩn hóa.
- **Coverage vs SRS (`FR1–FR62`):** **0 / 79 PBIs (0%)** ghi mã `FR` trực tiếp trong Product Backlog.

---

## 5. Prioritization Review

- Thang ưu tiên 3 mức (`1 = High/Must`, `2 = Medium/Should`, `3 = Low/Could`) nhìn chung hợp lý:
  - Các chức năng nền tảng (Auth, ETL, Graph, Hybrid RAG, Approval, Shift Report, RBAC Matrix, Single Session, OTP, Cypher Guard) nằm ở Priority `1`.
  - Stretch Goal duy nhất (`PB06` — Google Drive/Sheets) được tách rõ khỏi 4 Sprint cam kết.
- **Điểm cần chỉnh:** `PB40` (Standard User Risk Alerts, Priority 3) và `PB59` (Session Pinning, Priority 3) ghi `WBS: n/a` và ghi chú *"scope to be confirmed at Refinement"* dù đã ở cuối Sprint 4 (`23 Nov 2026`).

---

## 6. Estimation Realism & Consistency

- **Lỗi đơn vị DOCX vs XLSX:**
  - DOCX: `Est.(SP)` — tổng **885 SP** (Fibonacci: 3, 5, 8, 13, 21, 34).
  - XLSX: **`Estimate(Hours)`** — giữ nguyên y hệt các số Fibonacci (`8, 13, 21, 34`) → sai hoàn toàn về mặt bản chất quản trị dự án!
- **Xung đột Effort với Project Plan Ver1.2:**
  - Product Backlog §4 ước tính `885 SP ≈ 1,330–1,770 giờ` (tính theo 5 SV × 20–25h/tuần × 13 tuần).
  - Project Plan Ver1.2 cam kết **`710 giờ`** (5 SV × 12h/tuần × 13 tuần). Mức chênh lệch **+87% đến +149%** khiến hội đồng không thể tin cậy năng lực lập kế hoạch của nhóm.
- **12 PBI quá khổ (Oversized):**
  - `34 SP`: `PB17` (LoRA/PEFT Fine-tuning pipeline).
  - `21 SP`: 11 PBIs (bao gồm `PB41` Knowledge Editor và các PBI pipeline/RAG lớn). Các item `≥ 21 SP` cần được tách thành các PBI `≤ 8 SP` hoặc `≤ 13 SP` để kiểm soát rủi ro Sprint.

---

## 7. Dependency Management

- Không có cột `Dependencies` riêng; phụ thuộc chỉ được ghi bằng văn bản tự do trong `Remarks` ở một số PBI mới (`PB67–PB76`), còn phần lớn `PB01–PB66` bỏ trống phụ thuộc kỹ thuật.
- Thiếu sơ đồ hoặc bảng Critical Path cho chuỗi phụ thuộc cốt lõi: `PB45 (DB) → PB01 (Auth) → PB72 (RBAC Matrix) → PB67/68 (Upload Approval) → PB11/12 (Neo4j/Qdrant) → PB20–28 (Hybrid RAG) → PB55 (Ollama) → PB65/71 (Briefing & Shift Consolidation)`.

---

## 8. Acceptance Criteria Review

- Nhóm `PB67–PB74`, `PB76` có AC `Given/When/Then` chi tiết.
- `PB75` bị hỏng hoàn toàn AC (dán trùng đoạn mô tả).
- Nhóm `PB01–PB66` phần lớn chỉ có 1–3 gạch đầu dòng ngắn, chưa đủ định lượng để QA viết test case độc lập.
- Một số AC trong Backlog mâu thuẫn thực tế: `PB43` (self-registration không có API), `PB65` (Briefing `≤ 5.0 s`), `PB55` (Ollama `≤ 3.5 s`), `PB66` (LLMOps Dashboard thiếu UI).

---

## 9. Sprint Readiness & Executability (DoR / DoD)

- **DoR:** Không được định nghĩa.
- **DoD:** Không được định nghĩa (dù User Stories §1.5 nhắc tới Sprint DoD).
- **Thực thi phân công:** Bảng Backlog không có cột `Assignee` / `Owner` (chỉ nêu vai trò chung ở §8 Stakeholders Summary), khiến một PBI chưa đủ thông tin để phân công trực tiếp nếu không đối chiếu lại Jira.

---

## 10. Traceability Across SRS, User Stories & Project Plan

- **PB → US:** Đủ 69 US trong DOCX, thiếu/lỗi 9 US trong XLSX.
- **PB → SRS (`FR`):** **0% (không có cột `FR`)**.
- **PB → Project Plan (`WBS`):** Có ghi trong `Remarks`, nhưng nhiều PBI ghi `WBS: n/a` (`PB40`, `PB47`, `PB59`), và tổng Effort lệch gấp đôi (`1,330–1,770h` vs `710h`).

---

## 11. Implementation Verification vs Source Code

- Kiểm chứng live cho thấy nhóm **đã xây dựng thực chất phần lớn tính năng cốt lõi** của 79 PBIs (164 FastAPI routes, 46 React JSX components, 13+ bảng PostgreSQL, 56,139 nodes Neo4j, 58,630 points Qdrant, Ollama `qwen2.5-7b-graphmind`, 26 file pytest).
- **Tuy nhiên, các khoảng trống thực tế làm sai lệch trạng thái "Complete" ở cả 4 Sprint trong XLSX:**
  - `PB43` (Registration): Không có endpoint `/api/v1/auth/register`.
  - `PB56` / `PB76` (Workstations & Kill Switch): `GET /api/v1/workstations` trả **`500 Internal Server Error`** và 7 test trong `test_pb56_workstations.py` fail/error.
  - `PB57` (Executive Dashboard): `#executive` lỗi hiển thị `$0 / 0` trên 2 thẻ KPI đầu.
  - `PB65` (Executive Briefing): Mất `23.025 s` (vượt `≤ 5.0 s`); màn hình `#reports` còn nút `Xuất Word`/`Xuất PDF` trái với AC *"out of scope"*.
  - `PB66` (LLMOps Dashboard): Không có UI tab trong `#admin`.
  - `PB01–PB04` (Security/RBAC): 4 endpoint rò rỉ dữ liệu không cần JWT.
  - `PB63` (E2E & Testing): 3 failed + 6 errored trong 10 bộ pytest cốt lõi đã chạy.

---

## 12. Key Strengths & Critical Weaknesses

### Điểm mạnh
- Đầy đủ 79 PBI phân nhóm theo 13 Epics, 6 Modules, 4 Sprints + Stretch Goal rõ ràng.
- Các PBI mới (`PB67–PB74`, `PB76`) có AC `Given/When/Then` và ghi chú phụ thuộc tốt.

### Điểm yếu nghiêm trọng (Bắt buộc sửa)
- **CRITICAL:** Sai lệch đơn vị `Est.(SP)` (DOCX) vs `Estimate(Hours)` (XLSX) và lệch gấp đôi tổng effort với Project Plan (`1,330–1,770h` vs `710h`).
- **CRITICAL:** File XLSX bị lỗi dính chuỗi làm mất 9 US IDs và để trống toàn bộ số liệu Sprint Summary dù đánh dấu cả 4 Sprint `Complete`.
- **HIGH:** Thiếu DoR, DoD, cột `SRS FR`, cột `Status`, cột `Dependencies`; 12 PBI quá khổ (`21–34 SP`); `PB75` hỏng cả 3 cột nội dung.

---

## 13. Detailed Scoring Table (Product Backlog — 100 Points)

| # | Tiêu chí đánh giá | Trọng số | Điểm đạt | Ghi chú khấu trừ chính |
|---|---|---|---|---|
| 1 | Backlog Completeness | 15 | **9.5** | Thiếu DoR, DoD, cột `Status` và `Dependencies`; XLSX để trống số liệu Sprint. |
| 2 | PBI Structure & Clarity | 15 | **10.0** | `PB75` dán trùng 3 cột; `PB32` bẩn Remarks; `PB61` lạc hậu; nhiều `Jira ID pending` & `WBS: n/a`. |
| 3 | Requirement Coverage | 15 | **10.0** | 0 mã `FR`; XLSX mất 9 US IDs so với DOCX. |
| 4 | Prioritization | 15 | **11.0** | Thang 1–3 rõ, tách Stretch `PB06`; còn mục `"to be confirmed"` dù đã cuối Sprint 4. |
| 5 | Estimation | 10 | **4.0** | Lỗi đơn vị `SP` vs `Hours` ở XLSX; lệch 2× Effort với Project Plan; 12 PBI `21–34 SP`. |
| 6 | Dependencies | 10 | **5.5** | Không có cột riêng; thiếu phần lớn phụ thuộc cho `PB01–PB66`. |
| 7 | Acceptance Criteria | 10 | **6.0** | `PB75` hỏng AC; §2.1 sai đường dẫn `locustfile.py` & SLA cũ; nhiều PBI AC quá sơ sài. |
| 8 | Readiness & Traceability | 10 | **5.0** | Thiếu `FR`, DOCX≠XLSX, bìa `Proposal Review Panel`, dẫn file `*_Final.docx`. |
| | **TỔNG ĐIỂM PRODUCT BACKLOG** | **100** | **61.0** | **FAIL — CẦN CHỈNH SỬA LỚN** |

---

## 14. Verdict & Mandatory Revisions

- **Kết luận Product Backlog:** **KHÔNG ĐẠT (61.0/100 — Major Revision Required).**
- **Bắt buộc chỉnh sửa:**
  1. Đồng bộ tuyệt đối DOCX và XLSX: đổi tiêu đề cột XLSX từ `Estimate(Hours)` sang `Story Points (SP)`, chuẩn hóa lại đủ 69 US IDs, điền đầy đủ bảng tổng hợp Sprint, và thống nhất hệ số quy đổi Effort với Project Plan Ver1.2 (`710 giờ`).
  2. Bổ sung mục **Definition of Ready (DoR)**, **Definition of Done (DoD)**, và 3 cột bắt buộc: `SRS FR ID(s)`, `Dependencies`, `Status`.
  3. Sửa lỗi hỏng nội dung ở `PB75`, dọn `PB32`/`PB61`, sửa đường dẫn `perf-tests/locustfile.py` ở §2.1, sửa trang bìa và tham chiếu `*_Ver1.2.docx`.
  4. Chia nhỏ hoặc ghi rõ sub-tasks cho 12 PBI cỡ `21–34 SP`, và chỉ đánh dấu `Complete` cho các PBI đã thực sự pass kiểm chứng live.
