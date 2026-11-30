# ĐÁNH GIÁ CHUYÊN SÂU TIMELINE & TIẾN ĐỘ (PROJECT PLAN TIMELINE REVIEW)

## 1. Timeline Hiện Tại (Trích Từ Mục 3.4.5 & Mục 4)

- **Start Date:** `01/09/2026` · **End Date:** `01/12/2026` · **Tổng thời lượng:** `13 tuần` (~91 ngày lịch)
- **Cơ cấu 4 Sprints:**

| Sprint | Thời gian | Thời lượng | Số gói WBS | Số Deliverables | Mốc bàn giao | Trạng thái trong Project Plan |
|---|---|---:|---:|---:|---|---|
| **Sprint 1** | `01/09 – 22/09/2026` | 3 tuần (21 ngày) | 7 gói (`1–6, 5b`) | 9 (`#1–9`) | M1 (`22/09/2026`) | `Completed*` (chưa ghi ngày thực tế) |
| **Sprint 2** | `22/09 – 20/10/2026` | 4 tuần (28 ngày) | 9 gói (`7–12, 7b, 11b, 11c`) | 9 (`#10–18`) | M2 (`20/10/2026`) | `Completed*` (chưa ghi ngày thực tế) |
| **Sprint 3** | `20/10 – 10/11/2026` | 3 tuần (21 ngày) | 11 gói (`13–18, 13b, 15b–15e`) | 12 (`#19–30`) | M3 (`10/11/2026`) | `Completed*` (chưa ghi ngày thực tế) |
| **Sprint 4** | `10/11 – 01/12/2026` | 3 tuần (21 ngày) | 11 gói (`19–27, 19b–19c, 23b`) | 13 (`#31–43`) | M4 (`01/12/2026`) | `In progress` |

---

## 2. Đánh Giá Task Dependencies

Project Plan Mục 3.3 (P93) xác định **7 chuỗi phụ thuộc Finish-to-Start (FS)** hợp lý về mặt kỹ thuật:
1. `WBS 2 (Auth)` & `WBS 4 (DB Architecture)` → `WBS 7 (Knowledge Base)` & `WBS 10 (RBAC)`
2. `WBS 7b (Staff Document Upload)` → `WBS 15c (Document Approval Panel)`
3. `WBS 15d (Shift Report Submission)` + `WBS 15e (Ollama Serving)` → `WBS 19c (AI Daily Consolidation)`
4. `WBS 13 (Hybrid Query)` + `WBS 13b (Cypher Guard)` + `WBS 15e (Ollama Serving)` → `WBS 23 (Baseline Evaluation)`
5. `WBS 22 (100-Q Benchmark)` → `WBS 23 (Baseline Evaluation)`
6. `WBS 9 (File Watcher API)` + `WBS 14 (AEGIS Sync API)` → `WBS 19 (AEGIS Panel & PB56 Kill Switch)`
7. Tất cả Feature Packages → `WBS 27 (E2E Test & Final Documentation)`

**Thiếu sót về Dependencies:**
- Thiếu phụ thuộc từ `WBS 5b (509 Q&A + Synthetic Linking)` → `WBS 11b (LoRA Fine-tuning)` → `WBS 15e (Ollama GGUF Serving)`.
- Thiếu phụ thuộc từ `WBS 23 (Baseline Evaluation)` + `WBS 23b (Locust Load Test)` → `WBS 24 (Technical Report)`.

---

## 3. Task Duration & Critical Path

- **Trạng thái hiện tại:** **KHÔNG CÓ (MISSING / CRITICAL)**. Project Plan ghi nhận tại P93: *"no critical path is computed because task durations and effort are not yet estimated"*.
- **Đường găng thực tế (Critical Path suy luận từ cấu trúc phụ thuộc hiện tại):**
  `WBS 4 (DB Arch) → WBS 5b (509 Q&A & Linking) → WBS 11b (LoRA Fine-tuning Kaggle T4) → WBS 15e (Ollama GGUF) → WBS 13 (Hybrid Query Engine) → WBS 23 (3-Baseline Evaluation) → WBS 24 (Technical Report) → WBS 27 (Final Closing)`.
  Bất kỳ chậm trễ nào trên chuỗi này (như giới hạn GPU Kaggle 30h/tuần ở `WBS 11b` hoặc độ trễ chạy benchmark 100 câu trên LLM ở `WBS 23`) sẽ trực tiếp làm trễ mốc `M4 (01/12/2026)`.

---

## 4. Missing Activities & Schedule Conflicts

1. **Thiếu hoàn toàn Buffer Time (thời gian đệm):** Các Sprint nối tiếp khít ngày (`22/09 → 22/09`, `20/10 → 20/10`, `10/11 → 10/11`) mà không dự trù 2–3 ngày đệm cho integration/bug fixing trước mốc nộp `01/12/2026`.
2. **Thiếu gói công việc Infrastructure & Deployment Setup:** Không có task cài đặt môi trường Docker Compose (Neo4j, Qdrant, PostgreSQL, Ollama, AEGIS Agent) trong Sprint 1–2 và đóng gói triển khai demo trong Sprint 4.
3. **Xung đột quá tải ở Sprint 4 (Schedule Bottleneck):** Sprint 4 chỉ dài 3 tuần nhưng chứa đồng thời: 4 tính năng mới lớn (`19, 19b, 19c, 21`), 2 gói nghiên cứu nặng (`22, 23`), 2 gói kiểm thử toàn hệ thống (`23b, 27`) và 4 bộ tài liệu đóng dự án (`24, 25, 26, 27`).
4. **Dữ liệu thời gian không cập nhật (Stale Timeline):** Ngày phát hành tài liệu là `23/11/2026` nhưng toàn bộ Sprint 3–4 vẫn giữ nhãn `"planned / to be confirmed"` và không có ngày hoàn thành thực tế của M1–M3.

---

## 5. Timeline Recommendations (Không tự bịa lịch học, dựa đúng khung 01/09 – 01/12/2026)

1. Bổ sung bảng **Weekly Gantt Matrix (Tuần 1 → Tuần 13)** cho 36 gói WBS ngay trong Mục 4, kèm cột `Est. Duration (days)` và `Est. Effort (person-hours)` dựa trên giả định định mức rõ ràng (ví dụ: 5 SV × ~12 giờ/tuần ≈ 60 person-hours/tuần).
2. Ghi nhận tường minh **Critical Path** (chuỗi `4 → 5b → 11b → 15e → 13 → 23 → 24 → 27`) và chỉ ra các gói chạy song song giữa Backend/Frontend/AI.
3. Ghi rõ ngày hoàn thành thực tế cho `M1`, `M2`, `M3` (trích từ lịch sử Jira/Sprint Review) và phân rã 3 tuần của Sprint 4 theo mốc tuần (Tuần 11: hoàn tất code `19/19b/19c/21`; Tuần 12: chạy Benchmark/Locust/E2E & Bug-fix; Tuần 13: chốt Technical Report, AI Disclosure, rehearsing demo & nộp `01/12/2026`).
