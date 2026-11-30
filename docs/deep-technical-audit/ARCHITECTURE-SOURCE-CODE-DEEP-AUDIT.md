# DEEP AUDIT 2: SAD ↔ SOURCE CODE ARCHITECTURE (AST & DEPENDENCY ANALYSIS)

**Audit Date:** 28/11/2026  
**Method:** Python AST static import-graph analysis across all non-test `.py` files in `backend/app/`, LOC & responsibility profiling, and cross-checking against `C1SE18_Architecture_GraphMind_Ver1.2.docx` (SAD §4.1–§4.6).

---

## 1. Circular Dependencies Detected by AST (NEW FINDINGS — NOT IN PROMPT 1)

AST import-graph traversal identified **4 direct 2-node circular import cycles** in `backend/app/` (only surviving at runtime because of deferred in-function imports):

| # | Circular Import Cycle | Concrete Evidence & Coupling Risk |
|---|---|---|
| 1 | `app.main` ↔ `app.modules.m1_data_sync.google_connector` | `main.py` mounts `google_connector` router at startup while `google_connector.py` imports symbols back from `app.main`. |
| 2 | `app.main` ↔ `app.modules.m1_data_sync.webhook` | `main.py` mounts `webhook` router while `webhook.py` imports shared state/cache invalidators from `app.main`. |
| 3 | `app.main` ↔ `app.modules.m6_admin_security.document_approval_router` | `main.py` mounts `document_approval_router`, and `document_approval_router.py:573` does `from app.main import invalidate_inventory_cache`. |
| 4 | `app.modules.m1_data_sync.pb56_workstation_model` ↔ `app.modules.m1_data_sync.pb56_workstation_service` | Model layer imports back from Service layer (inverted dependency — models must remain leaf modules). |

**Architectural Impact:** Any refactoring or test import order change risks `ImportError` / partially initialized module failures, and makes `app.main` an untestable global hub.

---

## 2. Layer Violations & Cross-Module Coupling (AST Verified)

8 direct layer/module boundary violations were found:

1. **Presentation/API Layer Directly Accessing NoSQL Drivers (7 violations — No Repository/Service Abstraction):**
   - `app/api/v1/copilot.py` (2,349 LOC) directly imports `app.db.neo4j.client` and `app.db.qdrant.client`.
   - `app/api/v1/dashboard.py` (1,318 LOC) directly imports `app.db.neo4j.client` and `app.db.qdrant.client` (embeds raw Cypher strings inside FastAPI route handlers).
   - `app/api/v1/graph_editor.py` directly imports `app.db.neo4j.client`.
   - `app/api/v1/sop.py` (733 LOC) directly imports `app.db.neo4j.client` and `app.db.qdrant.client`.
2. **Cross-Module Vertical Boundary Violation:**
   - `app/modules/m6_admin_security/document_approval_router.py` directly imports ingestion pipeline internals from `app.modules.m1_data_sync.pipeline` instead of using a shared application event or service interface.

---

## 3. Duplicated & Divergent Security / Business Logic (NEW FINDING)

### 3.1. Three Separate, Inconsistent Read-Only Cypher Guards!
Instead of a single shared Cypher Guard enforced across all execution paths, **3 different regex/keyword lists** exist in the codebase — and one of them is **missing `CALL` and `LOAD`!**
- **`backend/app/main.py:775`:** `r"\b(DROP|DELETE|DETACH|REMOVE|CREATE|SET|ALTER|MERGE|CALL|LOAD)\b"` (**10 keywords** — blocks `CALL` and `LOAD`).
- **`backend/app/modules/m3_hybrid_copilot/query_engine/text_to_cypher.py:32`:** `FORBIDDEN_KEYWORDS = {"CREATE", "DELETE", "MERGE", "SET", "REMOVE", "DROP", "ALTER", "DETACH"}` (**8 keywords — MISSING `CALL` and `LOAD`!** A generated query containing `CALL dbms.*`, `CALL apoc.*`, or `LOAD CSV` bypasses `text_to_cypher.py`'s keyword set!).
- **`backend/app/modules/m3_hybrid_copilot/query_engine/nl2cypher_engine.py:56`:** Defines a third independent regex list (`r"\bDETACH\b"`, etc.).

### 3.2. Duplicated RBAC Role Resolution & Header Trust Vulnerability
- `auth.py`, `core/rbac.py`, `m6_admin_security/rbac.py`, and `document_approval_router.py` each implement slightly different role-normalization helpers (`canonical_role`, `resolve_user_role`, `normalize_role_code`).
- Worse, `document_approval_router.py:222` and `500–505` trust a client-supplied HTTP header **`X-User-Role`** OVER the authenticated JWT `user.role` (see Deep Audit 3 — Critical Privilege Escalation!).

---

## 4. Pattern Verification: Is "Modular Monolith" Actually Implemented?

| Layer / Pattern Claim (SAD) | Verdict | Evidence |
|---|---|---|
| **Frontend Component-Based Modular SPA** | **VERIFIED** | `frontend/src/views/m1_data_sync..m6_admin_security` (`46` `.jsx` files) + `components/ui/` design system primitives — clean separation. |
| **Backend Modular Monolith (`m1..m6`)** | **PARTIALLY IMPLEMENTED (Hybrid Fat-Monolith)** | Only `m1` (4,371L), `m3` (5,879L), `m6` (2,468L) are populated. `m2`, `m4`, `m5`, and `app/services/` are **0-line empty stubs**. `main.py` (3,332L), `nl2cypher_engine.py` (4,236L), `copilot.py` (2,349L), and `dashboard.py` (1,318L) act as God files/Fat Controllers. *(Credit: SAD Table 6.2 & ADR-01 honestly disclose this trade-off.)* |
| **Repository Pattern** | **NOT IMPLEMENTED** | No repository classes exist; routers and services execute raw SQLAlchemy `select()` / `text()` and raw `neo4j_client.run_cypher()` directly. |
