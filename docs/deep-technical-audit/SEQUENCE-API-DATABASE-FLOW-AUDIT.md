# DEEP AUDIT 3: SEQUENCE DIAGRAM ↔ API FLOW ↔ DATABASE TRANSACTION

**Audit Date:** 28/11/2026  
**Scope:** Line-by-line forensic trace of **5 critical multi-table / multi-store business flows** from Frontend → API → Controller → Service → Database Transaction/Rollback → Response, compared against SRS Sequence Diagrams (`UC.01, UC.15, UC.23, UC.24, UC.26`) and SAD Figure 5 (Data Flow).

---

## Flow 1: Document Upload & Admin Approval → Multi-Store Ingestion (`UC.23` / `FR53–FR54`)

- **Trace:** `DocumentsView.jsx` / `PendingApprovalsPanel.jsx` → `POST /api/v1/documents/submit-upload` & `POST /api/v1/admin/upload-approvals/{id}/approve` → `backend/app/modules/m6_admin_security/document_approval_router.py` → `central_storage.py` + `m1_data_sync/pipeline.py` → PostgreSQL (`knowledge_upload_approvals`, `audit_logs`) + Neo4j (`:Document`, `:Clause`) + Qdrant (`cuad_contracts`).
- **Critical Defects Discovered (NEW — NOT IN PROMPT 1):**
  1. **`DA-006` [CRITICAL — Privilege Escalation via Spoofed `X-User-Role` Header]:**
     - In `document_approval_router.py:222`: `user_role = (x_user_role or getattr(user, "role", "standard"))` → if a Standard User sends header `X-User-Role: admin`, `is_admin` becomes `True` and the upload **bypasses the PENDING queue and auto-approves into Neo4j & Qdrant!**
     - In `document_approval_router.py:500–505` (`approve_upload_request`): `if x_user_role: is_admin = effective_role == "ADMIN"` → **ANY Standard User can approve ANY pending document in the approval queue simply by passing header `X-User-Role: admin`!**
  2. **`DA-007` [CRITICAL — Broken Multi-Store Transaction / Silent Partial Failure]:**
     - In `document_approval_router.py:552–569`: After `save_file_to_storage()`, `process_document_ingestion()` is wrapped in `try ... except Exception as e: logger.warning(...)`, and then **unconditionally executes `item.status = "APPROVED"` and commits PostgreSQL!**
     - If Neo4j or Qdrant fails during ingestion, PostgreSQL permanently records the document as `APPROVED` (and returns HTTP 200) while the Knowledge Graph and Vector DB remain empty — **zero rollback and zero failure visibility to the admin**.
  3. **`DA-008` [MEDIUM — Validation Threshold Drift]:** `document_approval_router.py:218` enforces `MAX_UPLOAD_SIZE = 50 MB`, contradicting SRS `FR53` / `US60` / `PB67` (`25 MB`).
- **Positive Control Verified:** `document_approval_router.py:509` properly uses `select(...).with_for_update()` pessimistic row locking to prevent concurrent double-approval race conditions.

---

## Flow 2: Self-Service Email OTP Password Recovery (`UC.26` / `FR60`)

- **Trace:** `ForgotPasswordPage.jsx` → `POST /api/v1/auth/forgot-password` → `POST /api/v1/auth/verify-otp` → `POST /api/v1/auth/reset-password` → `backend/app/modules/m6_admin_security/forgot_password_router.py` → `otp_service.py` → PostgreSQL (`password_reset_otps`, `users`, `audit_logs`).
- **High Defects Discovered (NEW — NOT IN PROMPT 1):**
  1. **`DA-009` [HIGH — Missing Session Revocation After Password Reset]:**
     - SRS `UC.26` Step 6 and `US67` AC3 explicitly mandate: *"hashes the password, saves it and **revokes all sessions**"*.
     - In `forgot_password_router.py:107–147` (`reset_password`), the handler updates `user.password_hash` and writes `audit_logs`, **but NEVER calls `clear_active_session(db, user.user_id)`!** An attacker with a stolen JWT session remains logged in even after the victim resets their password!
  2. **`DA-010` [HIGH — OTP Lookup Hash Mismatch / Potential Replay Risk]:**
     - In `forgot_password_router.py:126`: `PasswordResetOtp.otp_hash == PasswordResetOtp.hash_otp(body.otp_code)` does NOT pass `body.email` to `hash_otp(...)`. When `otp_service.py` hashes OTPs with `HMAC-SHA256(SECRET_KEY, f"{email}:{otp}")`, the query at line 121 can return `None`, leaving `otp_row.is_used = False`!
  3. **`DA-011` [MEDIUM — Sequence Diagram Divergence]:**
     - SRS `UC.26` Step 4 states Step 2 (`verify-otp`) issues a temporary `reset_token` used by Step 3. Actual code (`forgot_password_router.py:97–102`) does NOT issue a `reset_token`; instead it extends `otp_row.expires_at` by `+10 minutes` and Step 3 re-submits the raw `otp_code`.

---

## Flow 3: Login & Single Active Session Enforcement (`UC.01` & `UC.26` / `FR1, FR59`)

- **Trace:** `LoginPage.jsx` → `POST /api/v1/auth/login` → `backend/app/api/v1/auth.py` → `session_service.py` → `audit_service.py` → PostgreSQL (`users`, `user_active_sessions`, `audit_logs`).
- **Transaction & Atomicity Analysis:**
  - `auth.py:133` calls `await db.commit()` after updating `users.last_login_at`, **THEN** `upsert_active_session()` runs a separate `await db.commit()` (`session_service.py`), **THEN** `log_action()` runs a third `commit()`!
  - **Finding (`DA-012` [MEDIUM — Non-Atomic Multi-Commit Login]):** Because login spans 3 separate commits across `users`, `user_active_sessions`, and `audit_logs`, a failure during `upsert_active_session` leaves `users.last_login_at` updated without a recorded session or audit entry.
  - **Token Expiry Drift (`DA-013` [MEDIUM]):** `.env.example` configures `ACCESS_TOKEN_EXPIRE_MINUTES=60` (60 min) with **no refresh token**, contradicting SRS `NFR-02` (`15-minute access token and 7-day refresh token`).

---

## Flow 4: Shift Handover Submit → Manager Review → AI Consolidation (`UC.24–25` / `FR55–FR57`)

- **Trace:** `ShiftReportEditor.jsx` / `DepartmentReportView.jsx` → `POST /api/v1/dashboard/shift-reports` → `POST /{id}/submit` → `POST /{id}/review` → `POST /api/v1/dashboard/department-report/synthesize` → `shift_reports.py` + `dashboard.py` → PostgreSQL (`shift_reports`) + Ollama.
- **Verification:**
  - SHA-256 tamper check (`_hash(r) != r.content_hash` → `409`), self-approval block (`r.author_id == scope.user.user_id` → `403`), department isolation (`scope.canonical_dept != r.department` → `403`), and mandatory rejection comment (`422`) are all cleanly implemented in `shift_reports.py`.
- **Defect Discovered (`DA-014` [MEDIUM — Missing Audit Trail on Shift Sign-Off]):**
  - SRS `UC.24` Main Flow Step 11 requires *"The system writes the audit log"*, **but `shift_reports.py:130–152` never calls `log_action(...)`!**

---

## Flow 5: Hybrid GraphRAG Copilot Ask (`UC.15` / `FR27–FR32, FR61`)

- **Trace:** `CopilotView.jsx` → `POST /api/v1/copilot/ask` → `api/v1/copilot.py` (2,349L) → `nl2cypher_engine.py` (4,236L) + `text_to_cypher.py` + `db/qdrant/client.py` (Layer-1 Guard) + `context_fusion.py` + `inference/client.py` (Ollama + `< 1.0 s` Fallback) → PostgreSQL (`copilot_sessions` JSON).
- **Defect Verified (`DA-015` [HIGH — Inconsistent Cypher Guard]):** `text_to_cypher.py:32` omits `CALL` and `LOAD` from `FORBIDDEN_KEYWORDS` (unlike `main.py:775`), creating an asymmetric guard surface between the Copilot NL2Cypher path and the direct `/api/neo4j/cypher` console.
