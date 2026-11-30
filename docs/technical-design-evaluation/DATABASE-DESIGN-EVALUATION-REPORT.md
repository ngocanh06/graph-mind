# DATABASE DESIGN EVALUATION REPORT — GRAPHMIND (C1SE18)

**Target Document:** [C1SE18_DatabaseDesign_GraphMind_Ver1.2.docx](file:///d:/CAPSTONE1/graph-mind/final_document/C1SE18_DatabaseDesign_GraphMind_Ver1.2.docx)  
**Cross-Checked Against:** SAD Ver1.2, SRS Ver1.2, User Stories Ver1.2, Product Backlog Ver1.2, SQLAlchemy ORM Models, Alembic Migrations, and Live Introspection of PostgreSQL 18.4 (`graph-mind`), Neo4j 5.18.0, and Qdrant v1.8.2  
**Review Date:** 28/11/2026  
**Database Design Documentation Score:** **70.0 / 100** (**BORDERLINE PASS — REVISION REQUIRED**)  
**Implementation Consistency Score (DB Layer):** **74.0 / 100**  
**Runtime Verification Result:** **PASS (All 3 Stores Live & Verified)**

---

## 1. Executive Summary

Tài liệu **Database Design Ver1.2** của nhóm **C1SE18** có chiều sâu thiết kế đa mô hình (Multi-Model Storage: PostgreSQL + Neo4j + Qdrant) rất đáng ghi nhận cho đồ án Capstone 1: phân tách rõ nguyên tắc Single Source of Truth (§2.1), đặc tả chi tiết 34 bảng PostgreSQL (tách bạch 13 bảng `[IMPLEMENTED]` và 21 bảng `[PLANNED]`), 10 label Neo4j, 2 collection Qdrant, cơ chế Cross-Model Key Mapping (§4) và trung thực đánh dấu `[P]` cho các ràng buộc còn thiếu trong ORM.

Tuy nhiên, kiểm toán trực tiếp vào **PostgreSQL 18.4, Neo4j 5.18.0 và Qdrant v1.8.2 đang chạy live** cùng kiểm tra trực quan 3 sơ đồ hình ảnh (`Figure 6.1`, `6.2`, `6.3`) đã phơi bày **nhiều điểm mù nghiêm trọng giữa tài liệu và cơ sở dữ liệu thực tế**:
1. **PostgreSQL live có tới 29 bảng trong DB tên `graph-mind` (dấu gạch ngang!), không phải 13 bảng trong `graph_mind`:** Tài liệu hoàn toàn bỏ sót 16 bảng đang tồn tại thật trong DB live từ bản migration Alembic `a93ce8369026` — trong đó **`departments` (8 dòng) đang hoạt động thực tế và có physical FK `users.department_id → departments.department_id`**, nhưng tài liệu và ERD vẫn khẳng định `departments` là `[PLANNED]` và `users.department_id` không có FK! Ngoài ra còn 13 bảng rỗng trùng lặp song song (`otp_codes` vs `password_reset_otps`, `auth_sessions` vs `user_active_sessions`, `chat_sessions`/`chat_messages` vs `copilot_sessions`, `aegis_agents`/`sync_logs` vs `pb56_*`, `rbac_permissions` vs `knowledge_access_policies`).
2. **Lỗi trực quan và sai lệch ngay trong 3 sơ đồ nhúng (`Figure 6.1–6.3`):** `Figure 6.1` ERD vẫn ghi `role (BR-04, 5 codes)` (mâu thuẫn 4 vai trò), `department_id (no FK)`, `sha256_hash [P]` (đã có trong DB live); `Figure 6.2` bị chồng chữ lên `:SalesOrder` và ghi sai `:Department` có 5 node (live: 8 node); `Figure 6.3` còn nguyên 2 dòng draft **`NEEDS CONFIRMATION`** và tràn khung `audit_logs`!
3. **Sai lệch cấu hình Index & Storage trên Neo4j và Qdrant live:** Neo4j live có **0 full-text index** (trái ngược Table 61 khai báo `entity_fulltext_idx`, `clause_text_idx`); Qdrant `cuad_contracts` thực tế chạy `on_disk=false`, `quantization_config=null`, `ef_construct=100` (trái Table 64 ghi `on_disk=true`, `int8`, `ef_construct=128`), còn `adventureworks_entities` (`26,129` points) có **`payload_schema = {}` (0 payload index!)**.

---

## 2. Database Overview

- **Đánh giá:** Phần §1–§2 xác định rõ mục đích, phạm vi, kiến trúc 3 tầng lưu trữ (PostgreSQL SoR cho dữ liệu tác nghiệp ACID, Neo4j cho Knowledge Graph đa bước, Qdrant cho Semantic Index có thể tái tạo) và lưu file gốc tại volume cục bộ `/data`.
- **Sai lệch Metadata & Tham chiếu:**
  - Trang bìa copy-paste `Proposal Review Panel Representative:`, mentor `MSc. Sanh, Kim Tran` (lệch `PhD. Tran Kim Sanh`).
  - §1.4 vẫn dẫn tên file cũ `*_Final.docx` thay vì `*_Ver1.2.docx`; §7 P443 vẫn ghi *"Open items after version 1.1... correct SAD Ver 1.0"*.
  - Ghi tên DB `graph_mind` (gạch dưới) và `PostgreSQL 15+`, nhưng máy chủ live chạy **`PostgreSQL 18.4`** với tên DB **`graph-mind`** (gạch ngang).

---

## 3. Entity Identification Review

- **PostgreSQL:** 13 bảng MVP cốt lõi (`users`, `password_reset_otps`, `user_active_sessions`, `knowledge_access_policies`, `knowledge_permissions`, `audit_logs`, `knowledge_upload_approvals`, `pb56_workstations`, `pb56_workstation_sync_logs`, `pb56_sync_mode_audit_logs`, `sop_documents`, `copilot_sessions`, `shift_reports`) bao phủ tốt các luồng nghiệp vụ chính trong SRS (`FR1–FR62`).
- **Điểm mù nghiêm trọng:**
  - Bảng **`departments`** (8 dòng live, được `users.department_id` trỏ FK vật lý và backend truy vấn `SELECT name FROM departments`) bị xếp nhầm vào nhóm 21 bảng `[PLANNED]`.
  - Bảng **`rbac_permissions`** (10 dòng live) và **13 bảng di sản rỗng** từ migration Alembic (`aegis_agents`, `alerts`, `auth_sessions`, `baseline_runs`, `benchmark_questions`, `chat_messages`, `chat_sessions`, `data_scopes`, `documents`, `fine_tuning_runs`, `oauth_connections`, `otp_codes`, `sync_logs`) không được ghi nhận trong danh mục hiện trạng DB, tạo rủi ro nhầm lẫn nghiêm trọng cho thành viên mới và hội đồng khi kiểm tra DB live.
- **Neo4j:** 9 label có dữ liệu thực (`SalesOrder 31,465`, `Customer 19,820`, `Company 1,885`, `Clause 1,813`, `Document 603`, `Product 504`, `SubCategory 37`, `Department 8`, `Category 4`), còn `:Employee` có **0 node** trong DB live.

---

## 4. ERD Assessment (Visual Inspection of Figure 6.1, 6.2, 6.3)

Kiểm tra trực tiếp 3 hình sơ đồ đã trích xuất (`db_imgs/image4.png`, `image3.png`, `image2.png`):

| Sơ đồ | Độ rõ hình ảnh | Lỗi phát hiện khi kiểm tra trực quan |
|---|---|---|
| **Figure 6.1** (PostgreSQL Physical ERD — 13 tables) | Rõ, dùng ký hiệu Crow's Foot hợp lệ | (1) `users` ghi `role (BR-04, 5 codes)` — sai, hệ thống đã chốt **4 vai trò**; (2) `users` ghi `department_id (no FK)` — sai vì DB live có FK tới `departments`; (3) `knowledge_upload_approvals` ghi `sha256_hash [P]` — sai vì cột đã triển khai live; (4) `user_active_sessions` vẽ `PK,FK` thay vì `FK[P]` (mâu thuẫn Table 10 & Table 77). |
| **Figure 6.2** (Neo4j Ontology Schema) | Rõ, phân nhánh ERP vs Document tốt | (1) Nhãn `CONTAINS_PRODUCT` đè lên khung `:SalesOrder`; (2) mũi tên `BELONGS_TO_DEPT` cắt ngang dòng Legend; (3) ghi `:Department` có 5 node (live: 8 node), `Document: 595` (live: 603), `Clause: 1,798` (live: 1,813). |
| **Figure 6.3** (Cross-Model Key Mapping & Lineage) | Rõ bố cục 3 cột | (1) Chứa **2 dòng nháp chưa hoàn thiện** ngay trong ảnh: `"action (review events — codes NEEDS CONFIRMATION)"` (chữ còn tràn ra ngoài hộp `audit_logs`!) và chú thích chân trang `"the root link key is NEEDS CONFIRMATION."`. |

---

## 5. Relationship Assessment

- **Các quan hệ vật lý đã xác minh trong PostgreSQL live (20 Foreign Keys):**
  - Đúng thiết kế trên bảng MVP: `pb56_workstation_sync_logs.workstation_id → pb56_workstations.id (CASCADE)`, `pb56_sync_mode_audit_logs.workstation_id → pb56_workstations.id (CASCADE)`, `shift_reports.author_id → users.user_id (SET NULL)`, `sop_documents.author_id → users.user_id (SET NULL)`, `users.department_id → departments.department_id (SET NULL)`.
  - **Thiếu FK vật lý (rủi ro dữ liệu mồ côi):** `user_active_sessions.user_id`, `knowledge_access_policies.updated_by`, `knowledge_upload_approvals.uploaded_by_id`, `audit_logs.actor_id` (thực tế `audit_logs` chỉ có FK trên cột di sản `user_id`, không có trên `actor_id`!).
- **Neo4j Relationships:** Đủ 8 loại quan hệ (`CONTAINS_PRODUCT 121,317`, `PLACED_ORDER 31,465`, `PURCHASED 4,354`, `BELONGS_TO_DEPT 2,946`, `PARTY_TO 2,020`, `CONTAINS_CLAUSE 1,707`, `BELONGS_TO 295`, `PART_OF 37`).

---

## 6. Normalization Assessment

- **Chuẩn hóa 1NF–3NF:** Các bảng cốt lõi (`users`, `departments`, `knowledge_access_policies`, `pb56_*`, `knowledge_upload_approvals`) đạt 3NF tốt.
- **Phi chuẩn hóa có chủ đích (Hợp lý & được giải trình ở §3.1.11):**
  - `copilot_sessions.messages`, `shift_reports.cases`, `sop_documents.steps/tags` lưu JSON để đọc/ghi nguyên khối theo tài liệu cha (nhưng nên thống nhất sang `JSONB` thay vì `JSON`).
  - Cột snapshot (`uploaded_by_email`, `uploaded_by_role`, `author_name`) lưu tại thời điểm phát sinh để bảo toàn bằng chứng kiểm toán khi nhân sự đổi vai trò/nghỉ việc.
- **Bất thường trùng lặp nghiêm trọng (Redundancy / Dual Source of Truth):**
  - Ngoài `knowledge_permissions` vs `knowledge_access_policies` mà tài liệu đã thừa nhận, DB live còn tồn tại **5 cặp bảng trùng lặp nghiệp vụ song song** (legacy Alembic vs active ORM) và chính bảng **`audit_logs`** bị trộn 14 cột (vừa có `user_id/target_type/target_id/details` cũ, vừa có `actor_id/resource_type/resource_id/detail` mới)!

---

## 7. Table and Column Review

- **Naming Convention:** Tương đối nhất quán (`snake_case`), tuy nhiên `users` dùng `user_id` làm PK, `audit_logs` dùng `audit_id`, còn 11 bảng còn lại dùng `id`.
- **Sai lệch cột giữa Tài liệu và Live DB:**
  - `audit_logs`: Tài liệu mô tả 8 cột; live DB có **14 cột** (dư 6 cột di sản: `user_id`, `module_name`, `target_type`, `target_id`, `details`, `ip_address`).
  - `users.email`: Tài liệu ghi `VARCHAR(255)` (đã ghi chú code là `150`); live DB là `VARCHAR(150)`.
  - `knowledge_upload_approvals.sha256_hash`: Tài liệu đánh `[P]` (`CHAR(64)`); live DB đã có cột `VARCHAR(64)`.
  - `copilot_sessions.messages`, `sop_documents.steps/tags`, `shift_reports.cases`: Live dùng `json` thay vì `jsonb`.

---

## 8. Primary Key and Foreign Key Review

- **PK:** 100% bảng đều có Primary Key rõ ràng (UUID hoặc `VARCHAR(64)` cho `pb56_workstations.id`).
- **FK & Cascade Rules:** Quy tắc `ON DELETE CASCADE` (cho log con của workstation, session) và `ON DELETE SET NULL` (cho `sop_documents`, `shift_reports`, `audit_logs`, `users.department_id`) hợp lý về mặt nghiệp vụ (không xóa dây chuyền dữ liệu lịch sử).
- **Thiếu sót:** 4 cột tham chiếu ở bảng MVP đang thiếu FK vật lý (`user_active_sessions.user_id`, `knowledge_upload_approvals.uploaded_by_id`, `knowledge_access_policies.updated_by`, `audit_logs.actor_id`).

---

## 9. Constraints and Data Integrity

- **UNIQUE Constraints (Live Verified):** Đạt tốt trên `users.email`, `users.username`, `sop_documents.code`, `knowledge_access_policies(role_code, department_code, resource_type)`, `pb56_workstation_sync_logs(workstation_id, report_id)`.
- **CHECK Constraints:** **0 / 13 bảng MVP** có `CHECK` constraint vật lý trong PostgreSQL live (chỉ có 2 bảng di sản rỗng `alerts` & `chat_messages`). Toàn bộ ràng buộc enum (`status`, `role`, `data_scope`, `action_type`) đang phụ thuộc 100% vào lớp ứng dụng.
- **BR-03 Audit Immutability:** Chưa có DB trigger `BEFORE UPDATE OR DELETE` hoặc phân quyền SQL role read-only; mới chỉ dựa vào việc không mở API sửa/xóa.

---

## 10. Indexing and Performance (With Live `EXPLAIN` Evidence)

- **PostgreSQL (`79` indexes live):**
  - Chạy `EXPLAIN` trực tiếp: `knowledge_access_policies` dùng `Index Scan using ix_kap_role_dept` (**PASS**); `shift_reports` dùng `Index Scan using ix_shift_reports_department` (**PASS**); `users` & `audit_logs` dùng `Seq Scan` do bảng còn nhỏ (`4` và `82` dòng — hợp lý theo planner PostgreSQL).
  - **Index dư thừa:** Có **3 index thừa hoàn toàn** trùng với Primary Key: `ix_users_id` (trùng `users_pkey`), `ix_sop_documents_id` (trùng `sop_documents_pkey`), `ix_shift_reports_id` (trùng `shift_reports_pkey`).
- **Neo4j (`14` constraints, `16` indexes live):**
  - Có **4 cặp constraint trùng lặp** trên cùng label (`Category.CategoryID` & `Category.id`, `Customer.CustomerID` & `Customer.id`, `Product.ProductID` & `Product.id`, `SubCategory.SubCategoryID` & `SubCategory.id`) phản ánh lỗi trùng property khác hoa/thường.
  - **0 full-text index** trong live Neo4j (`entity_fulltext_idx` và `clause_text_idx` trong Table 61 không tồn tại!), khiến `search_nodes` phải quét toàn đồ thị.
- **Qdrant (Live REST verified):**
  - `cuad_contracts` (`58,630` points): `size=384, Cosine`, `ef_construct=100`, `on_disk=false`, `quantization_config=null` (lệch Table 64: `ef_construct=128`, `on_disk=true`, `int8`), có 6 payload indexes (`entity_type, department, document_id, contract_name, doc_id, is_active`).
  - `adventureworks_entities` (`26,129` points): **`payload_schema = {}` (0 payload index!)** — mọi lọc theo metadata trên collection này đều không có index.

---

## 11. Transaction and Concurrency

- **PostgreSQL:** Sử dụng SQLAlchemy 2.x Async (`AsyncSession`) với `commit()`/`rollback()` theo từng request.
- **Cross-Store Atomicity:** Không có 2-phase commit phân tán giữa PostgreSQL–Neo4j–Qdrant (hợp lý với quy mô Capstone), được bù đắp bằng **PR1 Crash Recovery Reconciliation** khi khởi động (`reconcile_crashed_operations()`), UUIDv5 deterministic point IDs, và `threading.RLock` in-memory trong `pipeline.py` (nhưng khóa này giới hạn Backend ở **1 worker process duy nhất**).
- **Thiếu mô tả chi tiết:** Tài liệu chưa mô tả isolation level (mặc định `READ COMMITTED`) và kịch bản race condition khi 2 quản trị viên duyệt cùng 1 tài liệu hoặc cập nhật đồng thời `knowledge_access_policies`.

---

## 12. Security and Data Privacy

- **Điểm tốt:** Mật khẩu hash bằng `bcrypt` (cost 12); OTP 6 số hash bằng `HMAC-SHA256(SECRET_KEY, email:otp)` với TTL 300s và tối đa 3 lần thử; Read-Only Cypher Guard chặn truy vấn ghi; Qdrant PR1 Layer-1 Guard chặn `is_active = false`.
- **Điểm cần khắc phục:** Bổ sung DB-level immutability trigger cho `audit_logs` (BR-03), chuẩn hóa `seed_users.py` chỉ chạy ở `development` và bỏ mật khẩu demo yếu trong môi trường triển khai thật.

---

## 13. Migration and Seed Data

- **Tình trạng Migration (YẾU — HIGH DEFECT):**
  - Trong repo chỉ có 1 file Alembic (`alembic/versions/a93ce8369026_migrate_to_ekai_postgres_schema.py`) và 1 file SQL rời (`pb56_workstations_migration.sql`), trong khi `main.py` chạy hàng loạt lệnh `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` và `CREATE TABLE IF NOT EXISTS` ngay lúc khởi động ứng dụng!
  - Hệ quả trực tiếp là DB live bị **tích tụ 13 bảng rỗng di sản** từ bản migration cũ và **6 cột thừa trên `audit_logs`**, không thể tái tạo sạch DB chỉ bằng `alembic upgrade head`.

---

## 14. Database–Source Code Comparison

*(Xem chi tiết đối chiếu từng bảng, từng cột, FK và Index tại [DATABASE-SCHEMA-COMPARISON.md](file:///d:/CAPSTONE1/graph-mind/docs/technical-design-evaluation/DATABASE-SCHEMA-COMPARISON.md).)*

---

## 15. Database Defects Summary

- **CRITICAL (1):** `TD-001` — DB live PostgreSQL có 29 bảng trong `graph-mind` (16 bảng không có trong danh mục hiện trạng, trong đó `departments` đang chạy thật có FK vật lý nhưng tài liệu ghi `[PLANNED]`, cộng 13 bảng di sản trùng lặp).
- **HIGH (5):** `TD-002` (3 sơ đồ ERD/Ontology/Lineage có lỗi: `5 codes`, `no FK`, `NEEDS CONFIRMATION`, chồng chữ); `TD-003` (Migration chain vỡ, tạo bảng bằng raw DDL runtime); `TD-004` (4 bảng MVP thiếu FK vật lý & 0 CHECK constraints); `TD-005` (Neo4j thiếu 100% full-text index & trùng constraint hoa/thường); `TD-006` (Qdrant `adventureworks_entities` 0 payload index & `cuad_contracts` lệch cấu hình Table 64).
- **MEDIUM (3):** `TD-007` (3 index thừa trùng PK trên PG); `TD-008` (`audit_logs` chưa có DB trigger BR-03 & trộn 14 cột); `TD-009` (JSON vs JSONB & tên DB `graph_mind` vs `graph-mind`).
- **LOW (1):** `TD-010` (Bìa `Proposal Review Panel`, `MSc.`/`PhD.`, dẫn file `*_Final.docx` và ghi chú Ver 1.1 ở §7).

---

## 16. Score Breakdown (Database Design — 100 Points)

| # | Tiêu chí | Trọng số | Điểm đạt | Ghi chú |
|---|---|---:|---:|---|
| 1 | Database Overview and Scope | 5 | **4.0** | Kiến trúc 3-store rõ; lệch tên DB `graph_mind`/`graph-mind`, bìa & ref cũ. |
| 2 | Entity Identification | 12 | **9.5** | 13 MVP + 21 Planned rõ; bỏ sót `departments` live & 14 bảng di sản. |
| 3 | ERD and Relationships | 18 | **11.5** | Lỗi trong cả 3 ảnh (`5 codes`, `no FK`, `NEEDS CONFIRMATION`, chồng chữ). |
| 4 | Database Normalization | 12 | **9.5** | Giải trình phi chuẩn hóa tốt; còn 5 cặp bảng song song & `audit_logs` trộn cột. |
| 5 | Table and Column Design | 12 | **8.5** | Chi tiết tốt; lệch cột `audit_logs` (14 vs 8), `users.email`, JSON/JSONB. |
| 6 | Primary Key, Foreign Key and Constraints | 12 | **7.5** | 4 bảng MVP thiếu FK; 0 CHECK constraints; sót FK `users → departments`. |
| 7 | Data Integrity and Business Rules | 10 | **7.0** | BR-01..06 ánh xạ tốt; BR-03 chưa có DB trigger; thiếu FK vật lý. |
| 8 | Indexing and Performance | 7 | **4.5** | 3 PK index thừa; 0 full-text index Neo4j; 0 payload index Qdrant `adventureworks_entities`. |
| 9 | Security and Data Protection | 5 | **4.0** | bcrypt/HMAC-SHA256/Guards tốt; thiếu DB trigger BR-03. |
| 10 | Consistency with Source Code | 7 | **4.0** | Trung thực đánh `[P]` nhưng bỏ sót hoàn toàn 16 bảng live & cấu hình Qdrant/Neo4j thực tế. |
| | **TỔNG ĐIỂM DATABASE DESIGN** | **100** | **70.0** | **BORDERLINE PASS — CẦN CHỈNH SỬA TRƯỚC KHI BẢO VỆ** |

---

## 17. Recommendations

1. Đồng bộ hóa tài liệu & 3 sơ đồ (`Figure 6.1–6.3`) với thực tế DB live: đưa `departments` sang nhóm bảng đã triển khai (14 bảng), gỡ `5 codes`, `no FK`, `sha256_hash [P]` và xóa toàn bộ dòng `NEEDS CONFIRMATION`.
2. Ghi nhận minh bạch trạng thái các bảng di sản Alembic trong phụ lục và tạo 1 baseline Alembic migration sạch dọn bỏ 13 bảng rỗng + 3 index thừa + bổ sung 4 FK vật lý còn thiếu.
3. Tạo payload index cho Qdrant `adventureworks_entities`, đồng bộ Table 64 với cấu hình Qdrant thực tế, và tạo full-text index cho Neo4j (`entity_fulltext_idx`, `clause_text_idx`).

---

## 18. Final Verdict

**BORDERLINE PASS (70.0/100) — CẦN CHỈNH SỬA TRƯỚC KHI NỘP HỘI ĐỒNG.** Nền tảng tư duy thiết kế đa mô hình tốt, nhưng không thể nộp nguyên trạng khi 3 sơ đồ còn chứa lỗi `"NEEDS CONFIRMATION"`/`5 codes` và bỏ sót tới 16 bảng đang tồn tại trong PostgreSQL live.
