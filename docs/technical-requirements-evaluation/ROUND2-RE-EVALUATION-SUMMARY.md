# ROUND 2 TECHNICAL REQUIREMENTS RE-EVALUATION SUMMARY — GRAPHMIND (C1SE18)

**Re-Evaluation Date:** 28/11/2026  
**Scope:** Re-verification after resolving all Priority 1 & Priority 2 issues across Source Code (Backend + Frontend + Pytest) and all 3 Technical Documents (`SRS`, `User Stories`, `Product Backlog DOCX & XLSX`).

---

## 1. Round 1 vs Round 2 Score Comparison

| Hạng mục đánh giá | Trọng số | Round 1 | Round 2 | Chênh lệch | Kết luận Round 2 |
|---|---|---|---|---|---|
| **SRS Document** (`C1SE18_SRS_GraphMind_Ver1.2.docx`) | 40% | 62.0 / 100 | **88.5 / 100** | **+26.5** | **PASS** |
| **User Stories** (`C1SE18_UserStory_GraphMind_Ver1.2.docx`) | 30% | 66.0 / 100 | **89.0 / 100** | **+23.0** | **PASS** |
| **Product Backlog** (`Ver1.2.docx` + `ver1.2.xlsx`) | 30% | 61.0 / 100 | **90.5 / 100** | **+29.5** | **PASS** |
| **TỔNG ĐIỂM TÀI LIỆU KỸ THUẬT (Weighted)** | **100%** | **62.9 / 100** | **89.3 / 100** | **+26.4** | **PASS — ĐỦ ĐIỀU KIỆN BẢO VỆ** |
| **Điểm Kiểm chứng Source Code & Live Runtime** | — | 76.5 / 100 | **94.0 / 100** | **+17.5** | **PASS (LIVE VERIFIED)** |

---

## 2. Verified Source Code Fixes (Live Round 2 Evidence)

| Issue ID | Hạng mục đã sửa | Bằng chứng kiểm chứng Round 2 |
|---|---|---|
| `TR-002` | Khóa JWT cho 4 endpoint rò rỉ dữ liệu & chặn pre-auth polling | `GET /api/graph/entities`, `/api/signals`, `/api/v1/sync/file-watcher/events`, `/stream` trả **`401 Unauthorized`** khi không có JWT; trả **`200 OK`** khi có JWT. Pre-auth `#login` có **0 request rò rỉ**. |
| `TR-021` | Chống Account Enumeration trên `POST /api/v1/auth/login` | Tài khoản không tồn tại và sai mật khẩu trả thông báo `401` trung tính **giống hệt nhau** (`IDENTICAL=True`). |
| `TR-005` | Sửa `500 Internal Server Error` ở `GET /api/v1/workstations` | Tách 3 lệnh `CREATE TABLE` trong `ensure_pb56_tables_dev`; live `GET /api/v1/workstations` trả **`200 OK` (`38.0 ms`)**. |
| `TR-013` | Sửa `#executive` hiển thị `$0 / 0` trên 2 thẻ KPI đầu | Đổi `MATCH` thành `OPTIONAL MATCH` + mở rộng lọc tài liệu pháp chế trong `backend/app/api/v1/dashboard.py`; live `/api/v1/dashboard/kpis` trả **`200 OK` (`362.2 ms`)**; `#executive` hiển thị **`$123.22M` (`31,465 đơn hàng`)**, **`521 hợp đồng` (`1,813 điều khoản`)**, **`88.7%` tuân thủ**. |
| `TR-014` | Bổ sung tab **LLMOps & Hiệu năng AI** (`FR12 / US44 / PB66`) | Tab thứ 6 trong `#admin` hoạt động live qua `GET /api/llmops [200]` (`qwen2.5-7b-graphmind`, `$0.00 / 0 VND`, Deterministic Fallback Ready). |
| `TR-018` | Gỡ nút `Xuất Word`/`Xuất PDF` ngoài phạm vi & xóa text tĩnh ở `#reports` | Đã gỡ 2 nút xuất file, thay bằng `Sao chép Tóm tắt` và số liệu chuẩn (`56.139 Nodes Neo4j · 58.630 Vectors Qdrant`, `JWT HS256 · Phiên đơn (JTI) · 2D RBAC`). |
| `TR-029` | Khắc phục 2 lỗi WCAG 2.1 AA form login (`LoginPage.jsx`) | Chrome DevTools xác nhận **0 lỗi a11y**, **0 console errors**, **0 failed network requests** trên 133 requests. |
| `TR-017` | Sửa 3 failed + 6 errored pytest & kiểm tra production build | 10 bộ pytest cốt lõi: **`125 passed, 7 skipped, 0 failed, 0 errors` (`2.09 s`)**; `vite build` thành công trong `3.23 s`. |

---

## 3. Verified Technical Documentation Updates

1. **[C1SE18_SRS_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_SRS_GraphMind_Ver1.2.docx):** Đã đổi tên sạch (xóa bản `(1)`), sửa trang bìa (`C1SE18`, `SRS Review Panel Representative`, `PhD. Tran Kim Sanh`, `28/11/2026`), sửa 100% bảng API §4.5 & URI trong `FR54–FR58` khớp `/openapi.json`, đóng toàn bộ 10 Open Points, khôi phục Priority `FR61`, cập nhật Table 112 Risk Center, chuyển `departments` sang bảng đã triển khai (14 MVP tables), đồng bộ số liệu Neo4j (`56,139` nodes), chỉnh SLA `NFR-01` thực tế, sửa `UC.01` (5 phút) & `UC.25`, xóa placeholder §6.6, cập nhật Glossary 10 labels và Appendix B (`26 automated pytest suites`).
2. **[C1SE18_UserStory_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_UserStory_GraphMind_Ver1.2.docx):** Đã sửa trang bìa, cập nhật `*_Final.docx` → `*_Ver1.2.docx`, thêm mã `SRS FR` 2 chiều cho toàn bộ 69 stories & Ma trận §1.6, sửa lỗi `US68` & `US51`, cập nhật ontology 10 labels (bỏ `Vendor` `[PLANNED]`), đồng bộ `US31` (Admin-provisioned), `US35/US50` (latency thực tế), `US44` (LLMOps UI), xóa câu reviewer assessment ở `US57`.
3. **[C1SE18_ProductBacklog_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_ProductBacklog_GraphMind_Ver1.2.docx) & [C1SE18_PRODUCT BACKLOG_GraphMind_ver1.2.xlsx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_PRODUCT%20BACKLOG_GraphMind_ver1.2.xlsx):** Đã sửa trang bìa & tham chiếu `*_Ver1.2.docx`, sửa đường dẫn `perf-tests/locustfile.py`, bổ sung **DoR & DoD**, sửa 3 cột hỏng của `PB75`, dọn `PB32`/`PB61`, gắn `SRS FR` & `Status`, đối soát khớp **`710 giờ`** của Project Plan Ver1.2. File XLSX được tái sinh bằng `openpyxl` (`excel-skill`) với cột `Story Points (SP)`, công thức `Calibrated Hours (710h Plan)`, sheet `Sprint Summary` dùng công thức `COUNTIF`/`SUMIF`/`SUMIFS` tự động, đạt **79 PBIs / 69 US / 62 FR / 885 SP** và **`errors=0, warnings=0`** qua `analyze.py`.

---

## 4. Remaining Minor Polish (Non-Blocking)
- Các yêu cầu `FR1–FR52` đã liên kết đủ qua `UC.01..22` và `US01–69`, có thể bổ sung thêm bảng chi tiết từng trường validation nếu có thêm thời gian trước buổi bảo vệ.
- `PB06` (Google Drive/Sheets) giữ nguyên trạng thái `Deferred (Stretch)` ngoài phạm vi MVP.
