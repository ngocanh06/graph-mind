# RBAC Permission Matrix Audit — GraphMind

## 1. Matrix Dimensions
- **Roles (4):** `ADMIN` (BR-03), `EXECUTIVE` (BR-05), `DEPARTMENT_MANAGER` (BR-04), `STANDARD_USER` (BR-02).
- **Departments / Resource Types (5):** `SALES`, `LEGAL`, `ACCOUNTING_PROCUREMENT`, `IT`, `RND`.
- **Cell Permissions (5 flags + scope):** `can_query` (parent Department Access), `can_view_citation`, `can_view_sensitive` (Nhạy cảm), `can_edit` (Biên tập), `can_upload` (Tải lên), `data_scope` (`NONE` | `OWN_DEPARTMENT` | `ALL_DEPARTMENTS`).

## 2. Parent–Child Relationship & Conflict Resolution
| Scenario | Before Audit | After Fix |
|---|---|---|
| Disable `can_query` while `can_edit`/`can_upload`/`can_view_sensitive` = True | Frontend kept child flags `true`; Backend saved invalid cell | Both `GranularRbacMatrix.jsx` (`toggleQuery`) and `PolicyCellUpdate` (`_enforce_parent_child`) force all child flags to `False` and `data_scope="NONE"` |
| Enable `can_view_sensitive` for `STANDARD_USER` on `LEGAL` only | Ignored by `get_user_scope()` and hard-overridden to `False` in `build_acl_filter()` | Enforced per-department: `LEGAL` `CONFIDENTIAL`/`RESTRICTED` allowed; `SALES` `CONFIDENTIAL`/`RESTRICTED` still blocked |
| `can_edit=True`, `can_upload=False` | `get_user_knowledge_permissions()` returned `can_upload = can_upload or can_edit` (`True`) | Strictly returns `bool(p.can_upload)` when `can_query=True` |
| Invalid `role_code` / `resource_type` / `data_scope` via direct API | Accepted and inserted into DB | Rejected with HTTP `422 Unprocessable Entity` |

## 3. Global Scope Verification
- `EXECUTIVE` has Global Scope for **reading** across 5 departments (BR-05), including `CONFIDENTIAL` data, and Executive Dashboard/Briefing.
- `EXECUTIVE` is **blocked (403)** from: Admin RBAC Matrix (`RBAC-ISS-009` fixed), User Management (`RBAC-ISS-009` fixed), Graph Editor mutations (`RBAC-ISS-006` fixed), and Document Write/Delete when `can_edit`/`can_upload` are `False`.
- `STANDARD_USER` with all 5 departments enabled on the matrix still **cannot** access Admin APIs, Executive Dashboard, or hard-delete documents.
