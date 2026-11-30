# KẾ HOẠCH KHẮC PHỤC PROJECT PLAN (PROJECT PLAN IMPROVEMENT PLAN)

Kế hoạch chỉnh sửa [C1SE18_ProjectPlan_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_ProjectPlan_GraphMind_Ver1.2.docx) được chia thành 3 nhóm ưu tiên (không tự mở rộng phạm vi Capstone 1).

---

## PRIORITY 1 – MUST FIX (Bắt buộc sửa trước khi nộp)

### 1.1. Bổ sung bảng Effort Estimation, Task Duration, Gantt 13 tuần & Critical Path (`PP-001`, `PP-002`)
- **Vị trí:** Mục 3.3 (WBS), Mục 4 (Schedule & Milestones), Mục 5.2 (Human Resources).
- **Lý do:** Để trống `TBD` toàn bộ Effort Estimation và không có Critical Path/Gantt là lỗi `CRITICAL` trong môn Quản lý Dự án phần mềm.
- **Cách sửa cụ thể:** Thêm cột `Est. Duration (days)` và `Est. Effort (person-hours)` vào bảng WBS (nêu rõ giả định định mức giờ/tuần của sinh viên), bổ sung bảng Gantt theo 13 tuần (W1–W13), ghi tường minh chuỗi Critical Path và kế hoạch chia nhánh song song ở Sprint 4 (Tuần 11–13).
- **Kết quả mong đợi:** Chứng minh được tính khả thi về nguồn lực và tiến độ cho 5 thành viên trong 13 tuần.

### 1.2. Đồng bộ 100% Phân công Vai trò giữa Project Plan và Proposal Ver1.2 (`PP-003`)
- **Vị trí:** Project Plan Mục 2.1 (Bảng 53) & Mục 2.1.1 (RACI) ↔ Proposal Ver1.2 Mục 12.
- **Lý do:** Hai tài liệu cùng bản `Ver1.2` đang phân công chéo ngược nhau cho 4/5 thành viên (*Hoàng Anh, Ngọc Minh, Anh Vũ, Anh Bảo*).
- **Cách sửa cụ thể:** Chốt theo phân công thực tế trên Jira `C1SE18` trong Project Plan (đã có chứng từ Sprint 1–2) và cập nhật lại đoạn phân công 5 thành viên ở Mục 12 của cả 2 bản Proposal (`Ver1.2` EN & VI) cho khớp 1-1.
- **Kết quả mong đợi:** Loại bỏ hoàn toàn mâu thuẫn nhân sự giữa hai tài liệu chính.

### 1.3. Dọn sạch lỗi Copy-Paste, Đường dẫn sai, SLA vênh và trạng thái `"TBD / pending"` (`PP-004`, `PP-005`, `PP-006`)
- **Vị trí:** Bảng 3.2 (`R15, R36, R39`), Bảng 3.3 (`R36`), Mục 4 (`M1–M4`), Mục 5.1, Mục 7.1.
- **Lý do:** Dán nhầm đoạn `Evaluation Status...` vào ô Owner/Jira ID, ghi sai đường dẫn `backend/app/tests/load/locustfile.py`, giữ SLA `< 500ms` / `<= 3.5s` không khớp Proposal Mục 6.8 và cam kết tab UI LLMOps chưa tồn tại.
- **Cách sửa cụ thể:**
  - Tách đoạn `Evaluation Status` ra khỏi ô bảng 3.2 (R39) và bảng 3.3 (R36); xóa lặp `(knowledge_access_policies / knowledge_access_policies)`.
  - Sửa đường dẫn Locust thành `perf-tests/locustfile.py`.
  - Đồng bộ SLA Mục 4 (`M3/M4`) & Mục 7.1 theo Proposal Ver1.2 Mục 6.8 (`p95 < 2000 ms` read, `< 15 s` local 7B LLM); cập nhật Deliverable #35 / WBS 21 thành `Admin Analytics & Inference Telemetry API (/api/llmops)`.
  - Cập nhật toàn bộ mã Jira thật và trạng thái thực tế tính đến cuối Sprint 4 thay cho `"Jira ID pending / to be confirmed / TBD"`.
- **Kết quả mong đợi:** Project Plan nhất quán 100% với Proposal Ver1.2 và Source Code thực tế.

### 1.4. Sửa lỗi Định dạng, Trang bìa, Học vị GVHD & Cấu trúc Heading (`PP-008`)
- **Vị trí:** Trang bìa, Mục 1.1, Mục 2.2, Mục 3.4.2, Mục 7.2, Mục 8.
- **Lý do:** Lỗi định dạng làm hỏng Mục lục và thiếu chuyên nghiệp.
- **Cách sửa cụ thể:** Sửa bìa thành *"Project Plan Review Panel Representative"*, thống nhất học vị GVHD (`MSc. Tran Kim Sanh`), đổi tên Mục 7.2 từ *"Media Plan"* thành *"Communication Plan"*, và đổi các bước `3, 5, 6` trong Mục 8 từ `[Heading1]` về văn bản thường (Normal/List).
- **Kết quả mong đợi:** Mục lục sạch, chuẩn mực học thuật.

---

## PRIORITY 2 – SHOULD IMPROVE (Nên sửa để nâng điểm lên 85–90/100)

1. **Bổ sung tóm tắt Out-of-Scope, Constraints & Assumptions vào Mục 3.1 + gói WBS Deployment (`PP-007`):** Thêm gói `4b — Docker & Multi-DB Setup` và `27b — Deployment Packaging`.
2. **Bổ sung bảng Phân loại lỗi (Severity) & Bug Tracking vào Mục 7.1 (`PP-009`):** Định nghĩa rõ `Blocker / Critical / Major / Minor` khớp tiêu chí nghiệm thu M4.
3. **Nâng cấp Bảng Rủi ro Mục 6 (`PP-010`):** Thêm cột `Risk Level` tổng hợp, chốt quy tắc `R14` và thêm rủi ro `R15` về tính nhất quán 3 CSDL (kèm PR1 Crash Recovery).
4. **Bổ sung bảng Yêu cầu Phần cứng cục bộ vào Mục 5.1 (`PP-011`):** Ghi rõ cấu hình tối thiểu (RAM >= 16GB, VRAM >= 6GB, Docker Desktop, Python 3.11+, phiên bản Ollama).

---

## PRIORITY 3 – OPTIONAL (Cải thiện bổ sung)

1. Thêm cột `Tool / Channel` vào bảng Communication Plan Mục 7.2 (`PP-012`) và chuẩn hóa định dạng ngày `DD/MM/YYYY` (`PP-013`).
2. Thay Bảng 125 (đang lặp lại nội dung Bảng 119/88) bằng bảng Weekly Schedule gọn gàng hơn (`PP-014`).


---

## TRẠNG THÁI THỰC THI KẾ HOẠCH (28/11/2026)

- **Priority 1 – Must Fix (`PP-001` → `PP-006`, `PP-008`):** **HOÀN THÀNH 100%**.
- **Priority 2 – Should Improve (`PP-007`, `PP-009` → `PP-011`):** **HOÀN THÀNH 100%**.
- **Priority 3 – Optional (`PP-012` → `PP-014`):** **HOÀN THÀNH 100%**.
- **Điểm tái đánh giá Vòng 2:** **91.5 / 100 (PASS — Sẵn sàng nộp)**.
