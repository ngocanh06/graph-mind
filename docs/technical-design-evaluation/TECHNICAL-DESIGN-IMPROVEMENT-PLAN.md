# TECHNICAL DESIGN IMPROVEMENT PLAN — GRAPHMIND (C1SE18)

**Audit Date:** 28/11/2026  
**Goal:** Đưa **Database Design (`70.0/100`)** và **SAD (`76.0/100`)** lên chuẩn **≥ 88–90/100 (PASS)** trước ngày bảo vệ Capstone Project 1, không mở rộng công nghệ thừa thãi.

---

## Priority 1 — MUST FIX BEFORE SUBMISSION (Critical & High)

| # | Tài liệu / File cần sửa | Vị trí chính xác | Vấn đề & Bằng chứng | Đề xuất chỉnh sửa cụ thể | Ảnh hưởng (DB / SAD / Code) |
|---|---|---|---|---|---|
| **P1-1** | `DatabaseDesign_Ver1.2.docx` & `Architecture_Ver1.2.docx` | DBD §1.2, §2.4, §3.1.2, §3.1.9, Fig 6.1; SAD §4.1, §4.3, Fig 1/2/4 | PostgreSQL live tên **`graph-mind`** (PG 18.4) có **29 bảng**, trong đó **`departments` (8 dòng) đang hoạt động có FK vật lý** từ `users.department_id`, còn 13 bảng rỗng là di sản Alembic `a93ce8369026`. | Đưa `departments` sang nhóm bảng đã triển khai (**14 bảng MVP**), sửa tên DB thành `graph-mind`, và ghi nhận rõ trạng thái dọn dẹp các bảng di sản Alembic trong §5.8. | Đồng bộ tuyệt đối DBD ↔ SAD ↔ Live DB. |
| **P1-2** | `DatabaseDesign_Ver1.2.docx` (3 sơ đồ ảnh) | `Figure 6.1` (ERD), `Figure 6.2` (Ontology), `Figure 6.3` (Lineage) | Fig 6.1 ghi `role (BR-04, 5 codes)`, `department_id (no FK)`, `sha256_hash [P]`; Fig 6.2 chồng chữ lên `:SalesOrder` & Legend, sai số `:Department` (5 vs 8); Fig 6.3 chứa 2 dòng **`NEEDS CONFIRMATION`** và chữ tràn khung. | Vẽ lại sạch 3 ảnh sơ đồ khớp schema live (4 vai trò, có FK `departments`, xóa mọi `NEEDS CONFIRMATION`, sửa layout không đè chữ). | Nâng điểm ERD & Diagrams từ `11.5/18` lên `≥ 16/18`. |
| **P1-3** | `Architecture_Ver1.2.docx` | Table 6.4 (Col 2), Table 5.2 (`R4`, `R8`), Table 6.3 (`R2`), Table 5.3 (`R8`) | Table 6.4 trống nguyên Cột 2 (10 ô); Table 5.2 trống 2 ô AQA Scenario; Table 6.3 trống Image `graphmind_frontend`; Table 5.3 R8 dán nhầm `(Medium, Low)`. | Điền đủ cột 2 Table 6.4 (`Endpoint / Target`), điền 2 AQA Scenarios (`QAS-06`, `QAS-05`), điền `node:20-alpine -> nginx:alpine` ở Table 6.3 R2, sửa R8 Table 5.3. | Loại bỏ hoàn toàn lỗi trống bảng gây mất điểm trực diện ở SAD. |
| **P1-4** | `Architecture_Ver1.2.docx` & `docker-compose.yml` | SAD Table 6.5 R10 (CORS), QAS-01, Fig 4; `docker-compose.yml` | Table 6.5 R10 CORS tự mâu thuẫn; `docker-compose.yml` hardcode `D:/data:/data` & dev secrets (trái Table 6.3/Fig 4); QAS-01 & Fig 4 ghi `16–24 GB VRAM` & SLA cũ (lệch SRS Ver1.2). | Sửa Table 6.5 R10 thống nhất `CORS_ORIGINS`; cập nhật `docker-compose.yml` dùng `${DATA_DIR:-./data}:/data` & biến `.env`; đồng bộ SLA & `8 GB VRAM` với SRS Ver1.2. | Khớp hạ tầng Docker với SAD và đảm bảo tính di động Linux/WSL2. |
| **P1-5** | `DatabaseDesign_Ver1.2.docx` & Qdrant/Neo4j (`client.py`) | DBD Table 61, Table 64, Table 67; `backend/app/db/qdrant/client.py` | Live Qdrant `adventureworks_entities` (`26,129` pts) có **0 payload index**; `cuad_contracts` chạy `on_disk=false`, `quantization=null`, `ef_construct=100` (trái Table 64); live Neo4j có **0 full-text index**. | Bổ sung tạo payload index cho `adventureworks_entities` trong `qdrant/client.py`, cập nhật Table 64 khớp cấu hình thực tế, và tạo 2 full-text index trên Neo4j. | Khắc phục lỗ hổng hiệu năng lọc RBAC trên Qdrant và full-text search trên Neo4j. |

---

## Priority 2 — SHOULD IMPROVE (Maintainability, Integrity & Polish)

| # | Tài liệu / File cần sửa | Vị trí | Vấn đề & Đề xuất | Ảnh hưởng |
|---|---|---|---|---|
| **P2-1** | `backend/alembic/` & ORM models | `alembic/versions/`, `models/*.py` | Tạo 1 baseline Alembic migration sạch: bổ sung 4 FK vật lý còn thiếu (`user_active_sessions.user_id`, `knowledge_access_policies.updated_by`, `knowledge_upload_approvals.uploaded_by_id`, `audit_logs.actor_id`), thêm `CHECK` constraints enum, xóa 3 PK index dư (`ix_users_id`, `ix_sop_documents_id`, `ix_shift_reports_id`), dọn 13 bảng rỗng di sản & chuyển `JSON` → `JSONB`. | Nâng mạnh điểm Constraints, Integrity & Migration Governance. |
| **P2-2** | `Architecture_Ver1.2.docx` | References `[3,5,6,8,9,11,12]`, Table 5.3 R2/R7, Table 6.4, Fig 2/6 | Sửa 7 URL hỏng bị nối chuỗi Google Search; sửa path `perf-tests/locustfile.py` & `26 pytest suites`; thêm `/api/llmops` vào Table 6.4; cập nhật tiêu đề `Ver 1.2` và từ khóa `ALTER, LOAD` ở Figure 6. | Đảm bảo SAD sạch lỗi kỹ thuật và nhất quán 100% với SRS Ver1.2. |
| **P2-3** | `DatabaseDesign_Ver1.2.docx` & `Architecture_Ver1.2.docx` | Trang bìa & §1.3/§1.4/§7 | Sửa `Proposal Review Panel Representative` → tên hội đồng tương ứng; thống nhất `PhD. Tran Kim Sanh`; đổi toàn bộ `*_Final.docx` → `*_Ver1.2.docx`; sửa Ref #6 của SAD sang `Database Design Ver 1.2`; dọn ghi chú Ver 1.1 ở DBD §7. | Tăng tính chuyên nghiệp và nhất quán toàn bộ hồ sơ Capstone 1. |
| **P2-4** | `backend/app/db/postgres/` | `audit_logs` | Thêm PostgreSQL trigger `BEFORE UPDATE OR DELETE ON audit_logs` thực thi bất biến `BR-03` ở tầng CSDL. | Đáp ứng triệt để yêu cầu bảo mật kiểm toán `BR-03`. |

---

## Priority 3 — OPTIONAL / POST-MVP REFACTORING

| # | Hạng mục | Ghi chú |
|---|---|---|
| **P3-1** | Tách dần inline routes từ `main.py` (3,332L) về `m2_knowledge_editor` / `m5_multifacet_search`, chuyển business logic từ `dashboard.py` về `m4_decision_support` và tách nhỏ `nl2cypher_engine.py` (4,236L). | Thực hiện ở pha bảo trì sau Capstone 1 để tránh rủi ro regression sát ngày bảo vệ (giữ nguyên `ADR-01` giải trình trung thực). |
| **P3-2** | Bổ sung bảng mô tả Transaction Isolation (`READ COMMITTED`) và concurrency handling trong DBD §5. | Nâng chiều sâu học thuật của tài liệu Database Design. |
