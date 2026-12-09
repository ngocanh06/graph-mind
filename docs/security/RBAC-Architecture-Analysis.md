# RBAC Architecture Analysis — GraphMind

## 1. Permission Resolution Model
- **Source of Truth:** PostgreSQL `users` (`role`, `department_id`, `is_active`, `status`, `deleted_at`) + `departments` + `knowledge_access_policies`.
- **No Client Trust:** `get_request_user()` rejects client-supplied role/user headers and reads `User` fresh from PostgreSQL using `sub` from verified JWT plus active `jti`.
- **Policy Precedence:** `get_user_scope()` and `get_user_knowledge_permissions()` query `knowledge_access_policies` for `(role_code, department_code IN [user_dept_code, 'ALL'])` and prefer department-specific rows over `'ALL'` fallback rows.
- **No Policy Cache Staleness:** RBAC policies are queried directly from PostgreSQL on each request; updates committed via `PUT /api/admin/rbac-matrix` take effect immediately on the very next request without waiting for token expiry.

## 2. Scope Semantics
| Scope | Roles | Effective Behavior |
|---|---|---|
| **GLOBAL SCOPE (`is_unrestricted = True`)** | `it_admin` (BR-03), `executive` (BR-05) | Cross-department read across all 5 departments. **NOT** equivalent to full system admin: `executive` is Read-Only (`can_edit=False`, `can_upload=False`), blocked from Admin APIs (`get_admin_user`) and Graph Editor mutations. |
| **DEPT SCOPE (`is_unrestricted = False`)** | `knowledge_manager` (BR-04), `standard` (BR-02) | Strictly filtered by `allowed_resources` (`can_query=True`) and per-department `sensitive_resources` (`can_query=True AND can_view_sensitive=True`). Fail-closed on unknown/missing department or classification metadata. |

## 3. Defense-in-Depth Layers
1. **Transport / Auth:** `HTTPBearer` + JWT signature + DB active/locked check + `jti` single-session check.
2. **Function-Level Authorization:** `get_admin_user` (Admin APIs), `assert_executive_access` (BR-05), `_require_editor` (Graph Editor), `_assert_doc_action_permission` (Document write/delete).
3. **Engine Pre-Filtering:** `ACLFilter.qdrant_filter` (strict `must` allowlist with per-dept `should` split when sensitivity is partial) and `ACLFilter.cypher_where`.
4. **Secondary In-Memory Gate:** `ACLFilter.matches_payload()` and `filter_graph_entities_by_scope()` re-verify every returned chunk/node fail-closed.
5. **Citation & Grounding Gate:** `ScopeContext.filter_citations()` redacts out-of-scope citations; empty evidence triggers `Refused (Ungrounded / ACL Restricted)`.
