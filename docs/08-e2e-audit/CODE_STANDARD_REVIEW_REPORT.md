# Code Standard Review Report — GraphMind (C1SE18)

- **Project Code**: `C1SE18`
- **Project Name**: `GraphMind` — *GraphRAG-based Enterprise Knowledge Management Platform for SME Decision Support*
- **Primary Deliverable**: `C1SE18_CODE_STANDARD_GraphMind_ver1.0.docx`
- **Template Reference**: `C2SE.27_CODE-STANDARD_SmartMealVN_ver1.0-1.docx` (used strictly for structure/layout reference; all SmartMealVN content replaced)
- **Review Date**: November 30, 2026

---

## 1. Project Technology Stack (Verified from Source Code)

| Layer | Technology / Library | Evidence in Repository |
| :--- | :--- | :--- |
| **Backend Language** | Python 3.11+ (CI: 3.11, local `.vscode`: 3.14) | `.github/workflows/ci.yml`, `.vscode/settings.json` |
| **Backend Framework** | FastAPI `>=0.110.0`, Uvicorn `>=0.28.0` | `backend/requirements.txt`, `backend/app/main.py` |
| **Validation & Settings** | Pydantic v2 `>=2.6.0`, `pydantic-settings >=2.2.0` | `backend/app/core/config.py`, `backend/app/schemas/` |
| **Relational DB & ORM** | PostgreSQL, SQLAlchemy 2.x Async (`asyncpg`), Alembic (`psycopg2-binary`) | `backend/app/db/postgres/database.py`, `backend/alembic/` |
| **Auth & Security** | `python-jose[cryptography]` (HS256 JWT + `jti`), `bcrypt`, `passlib`, `aiosmtplib` | `backend/app/core/security.py`, `backend/app/api/v1/auth.py` |
| **Graph Database** | Neo4j `5.18.0` (APOC), `neo4j >=5.18.0` | `docker-compose.yml`, `backend/app/db/neo4j/client.py` |
| **Vector Database & Embeddings** | Qdrant `v1.8.2`, `qdrant-client >=1.8.0,<1.10.0`, `sentence-transformers` (`all-MiniLM-L6-v2`) | `docker-compose.yml`, `backend/app/db/qdrant/client.py` |
| **LLM Inference** | Self-hosted Ollama (`qwen2.5-7b-graphmind`, port `11434`) | `.env.example`, `backend/app/modules/m3_hybrid_copilot/inference/client.py` |
| **Frontend Language & UI** | JavaScript (ES Modules, JSX), React `18.3.1`, Vite `5.4.2`, Nginx | `frontend/package.json`, `frontend/vite.config.js`, `frontend/nginx.conf` |
| **Frontend Libraries** | `d3-force ^3.0.0`, `docx-preview ^0.4.1`, `@fortawesome/fontawesome-free`, `lucide-react` (shimmed via `FaIconShim.jsx`) | `frontend/package.json`, `frontend/vite.config.js` |
| **Styling** | CSS3 Custom Properties (`frontend/src/index.css`, 3,379 lines, Light/Dark themes) | `frontend/src/index.css` |
| **Edge File Watcher** | Python `watchdog >=4.0.0`, `requests`, `pydantic` | `aegis-agent/requirements.txt`, `aegis-agent/src/watcher.py` |
| **Testing & CI/CD** | `pytest`, `pytest-asyncio`, `pytest-html`, `DeepEval`, `pytest-playwright`, `Locust`, GitHub Actions, Docker Compose | `.github/workflows/ci.yml`, `tests/sprint1..4/` |

---

## 2. Source Code Analysis Summary

- **Backend (`backend/app/`)**: Implements a layered FastAPI architecture organized around `api/v1/`, `core/`, `db/` (PostgreSQL, Neo4j, Qdrant), `schemas/`, and 6 mirrored functional modules (`m1_data_sync` through `m6_admin_security`). Includes strong fail-closed security controls: startup secret validators (`config.py`), `jti`-based Single Active Session (`session_service.py`), 4-role/5-department RBAC (`core/rbac.py`), Neo4j duplicate Safe Migration mode (`main.py`), and Qdrant PR1 Layer-1 `is_active` retrieval guard (`db/qdrant/client.py`).
- **Frontend (`frontend/src/`)**: Pure JavaScript + React 18 SPA without TypeScript, Tailwind CSS, or `react-router-dom`. Uses custom state/URL/hash/`localStorage` routing in `App.jsx`, a React `ErrorBoundary`, 15 shared UI primitives in `src/components/ui/`, 6 domain view directories (`m1_data_sync`–`m6_admin_security`), a centralized API client (`src/services/api.js`), and real-time SSE + polling notifications (`src/hooks/useWatcherEvents.js`).
- **AEGIS Edge Agent (`aegis-agent/src/`)**: Standalone Dockerized Python daemon watching `/data` for CREATE/MODIFY/RENAME/DELETE with SHA-256 verification and primary/fallback webhook delivery.
- **Database Layer**: Polyglot persistence with 13 SQLAlchemy ORM models in PostgreSQL (`users`, `audit_logs`, `copilot_sessions`, `knowledge_permissions`, `password_reset_otps`, `shift_reports`, `sop_documents`, `user_active_sessions`, `pb56_workstations`, `pb56_workstation_sync_logs`, `pb56_sync_mode_audit_logs`, `knowledge_upload_approvals`, `knowledge_access_policies`), Neo4j Knowledge Graph, and Qdrant `cuad_contracts` collection.

---

## 3. Sections Completed

1. **Cover Page & Front Matter**: Duy Tan University logo, C1SE18 project title, team & mentor info, Document Information, Document Approvals (with blank signature/date placeholders), Revision History, and live Word Table of Contents.
2. **Section 1 — Introduction**: Purpose, Scope, Project Overview, Verified Technology Stack table, Objectives/Benefits, and Implemented vs. Required vs. Recommended classification convention.
3. **Section 2 — Python Coding Standards**: PEP 8 indentation/line length, docstrings, type hints, async FastAPI + `asyncio.to_thread` crypto offloading, naming table, fail-closed exception handling, import grouping, and best practices (with real Good/Bad/Corrected examples).
4. **Section 3 — JavaScript & React Frontend Coding Standards**: ES Module formatting, naming conventions, strict equality, functional components + `ErrorBoundary`, UI primitives, custom hooks (`useWatcherEvents.js` cleanup), state-driven routing, and centralized API/session handling.
5. **Section 4 — CSS & Styling Standards**: Master Design System (`index.css`), Light/Dark CSS custom properties, logical sections, low-specificity selectors, property ordering, responsive breakpoints & `prefers-reduced-motion`, and inline vs. CSS class guidance.
6. **Section 5 — Backend & API Standards**: REST `/api/v1/` versioning, layered architecture, Pydantic v2 validation, JWT + Single Active Session + RBAC, HTTP status code matrix, logging/security/env vars, and AEGIS Agent standards.
7. **Section 6 — Database Coding Standards**: PostgreSQL (SQLAlchemy 2.x async, UUID PKs, soft delete, `get_db()` transactions, Alembic), Neo4j (Cypher naming, parameterized queries, unique constraints, Safe Migration), and Qdrant (PR1 Layer-1 guard, permission filtering).
8. **Section 7 — Project Structure & Separation of Concerns**: Actual repository directory tree, M1–M6 cross-stack responsibility matrix, and Current Implementation vs. Recommended Standard table.
9. **Section 8 — Development Tools, Testing & CI/CD**: Verified tools (`pytest`, DeepEval, Playwright, Locust, Docker, GitHub Actions, Vite) separated from Recommended tools (Ruff, ESLint, Prettier, Pylance, GitLens) and Git workflow.
10. **Section 9 — References**: 18 verified official documentation links and internal C1SE18 Capstone documents.

---

## 4. Sections Adjusted from Template

- **Project Identity & Front Matter**: Replaced all SmartMealVN / C2SE.27 / Capstone Project 2 metadata with GraphMind / C1SE18 / Capstone Project 1 metadata verified from `final_document/C1SE18_Architecture_GraphMind_Ver1_3.docx`.
- **Section 2 (Programming Languages)**: Replaced generic Node.js/JavaScript-only section with dedicated **Section 2: Python Coding Standards** (reflecting FastAPI, SQLAlchemy 2.x, AEGIS Agent) and **Section 3: JavaScript & React Frontend Coding Standards**.
- **Section 4 (CSS/Styling)**: Adapted from generic BEM/Sass template to GraphMind's actual CSS3 Custom Properties Master Design System (`frontend/src/index.css`) while keeping BEM as a *Recommended Improvement* for new complex components.
- **Section 5 (Backend/API)**: Expanded significantly from the template's brief Node.js notes to cover FastAPI, Pydantic v2, JWT `jti` Single Active Session, 4-role/5-department RBAC, HTTP status codes, fail-closed `.env` validation, and AEGIS Agent webhooks.
- **Section 6 (Database)**: Newly added comprehensive **Polyglot Persistence** standards (PostgreSQL, Neo4j, Qdrant) aligned with `C1SE18_DatabaseDesign_GraphMind_Ver1_3.docx` and actual code.
- **Section 7 (Project Structure)**: Replaced generic Node.js/React folder sketch with GraphMind's actual directory tree and M1–M6 module alignment.
- **Section 8 (Tools)**: Separated verified CI/testing tools from unconfigured/recommended IDE linters & formatters.

---

## 5. Sections Removed and Reasons

- **Node.js / Express.js Backend Conventions** (`model.js`, `controller.js`, `service.js`, `process.env` in Node.js): Removed because GraphMind's backend is **Python/FastAPI**, not Node.js.
- **Sass / Less Preprocessor Rules**: Removed as active standards because neither Sass nor Less is installed in `frontend/package.json`.
- **Unverified VS Code Extensions** (`Auto Rename Tag`, `Path Intellisense`, `CSS Formatter` presented as mandatory in the SmartMealVN template): Removed from "Implemented" list; replaced with tools actually present in the repository plus a clearly labeled "Recommended" table.

---

## 6. Missing Information (Preserved as Placeholders)

- **Review Panel Representative Name**: Kept as `[TBD — Review Panel Representative]` on the Cover Page.
- **Approval Signatures & Approval Dates**: Left blank in Cover Page and Document Approvals tables for manual/formal sign-off.
- **Official Course Code for Capstone Project 1**: Architecture Doc lists `Capstone Project 1 — Student-Level Scientific Research Project 2026` without a specific course number (unlike SmartMealVN's `CMU-IS 451`), so no fabricated course number was invented.

---

## 7. Technical Inconsistencies Observed (Code vs. Target Standards)

| # | Area | Observed in Source Code | Impact & Recommended Resolution |
| :--- | :--- | :--- | :--- |
| 1 | **Monolithic `main.py`** | `backend/app/main.py` is 3,331 lines and still hosts direct endpoints (`/api/documents`, `/api/search`, `/api/neo4j/*`, `/api/qdrant/*`). | **Recommended Improvement**: Extract inline routes into dedicated routers under `app/api/v1/`. |
| 2 | **Dual API Prefixes** | Several routers are mounted twice (`/api/v1/*` and `/api/*`) for backward compatibility. | **Required Standard**: New endpoints must only use `/api/v1/*`; deprecate `/api/*` aliases after frontend migration. |
| 3 | **Dual Import Fallbacks** | `try: from app.x ... except ImportError: from x ...` appears across backend files. | **Recommended Improvement**: Standardize `PYTHONPATH=backend` so clean absolute `from app.*` imports work everywhere. |
| 4 | **Mixed Schema Migration Strategy** | Combines Alembic (`backend/alembic/`), raw SQL (`pb56_workstations_migration.sql`), and startup `ALTER TABLE` in `create_all_tables()`. | **Required Standard**: Consolidate all future schema changes into versioned Alembic migrations. |
| 5 | **Mixed Logging (`logging` + `print`)** | `main.py`, `neo4j/client.py`, and `qdrant/client.py` mix `logger.*` with `print()`. | **Required Standard**: Replace `print()` with `logging.getLogger(__name__)`. |
| 6 | **No Automated Linter/Formatter Config** | No `pyproject.toml` (Ruff/Black), `.eslintrc`, or `.prettierrc` exists in the repo. | **Recommended Improvement**: Add Ruff (Python) and ESLint + Prettier (Frontend) and enforce in `.github/workflows/ci.yml`. |
| 7 | **`NEO4J_PASSWORD` Default & In-Memory Lockout** | `config.py` has strong fail-closed validators for `SECRET_KEY`, `AEGIS_AGENT_API_KEY`, and `POSTGRES_PASSWORD`, but `NEO4J_PASSWORD` defaults to `"graphmind_secret"`. `_FAILED_LOGINS` in `auth.py` is in-memory. | **Recommended Improvement**: Add a fail-closed validator for `NEO4J_PASSWORD` and persist login lockout state if scaling to multiple Uvicorn workers. |
| 8 | **Monolithic CSS + Inline Primitive Styles** | `frontend/src/index.css` is 3,379 lines while `Button.jsx` uses inline style objects. | **Recommended Improvement**: Split CSS by domain or adopt Vite CSS Modules (`*.module.css`). |

---

## 8. Final Validation Result

- **Automated XML Audit**: `0` occurrences of `SmartMealVN`, `C2SE.27`, or template author names found in `C1SE18_CODE_STANDARD_GraphMind_ver1.0.docx`.
- **Microsoft Word Field & PDF Render Audit**: Table of Contents and `PAGE`/`NUMPAGES` fields updated via Word automation; 24 pages rendered cleanly to PDF/PNG with zero blank pages, zero clipped tables, and intact headings/code blocks.
- **Overall Status**: **PASS — Ready for Capstone Project 1 Submission**.

---

## 9. Validation Checklist

- [x] Project information is correct (`C1SE18`, `GraphMind`, Duy Tan University, Mentor & Team verified against `C1SE18_Architecture_GraphMind_Ver1_3.docx`).
- [x] Technology stack is verified (Python/FastAPI, SQLAlchemy 2.x Async, PostgreSQL, Neo4j 5.18, Qdrant 1.8.2, Ollama Qwen2.5-7B, React 18, Vite 5, CSS3, Watchdog, pytest/DeepEval/Playwright/Locust).
- [x] Coding standards match the project (Python, JS/React, CSS3, FastAPI, Polyglot DB — no fabricated TypeScript/Node.js/Tailwind standards).
- [x] Code examples are valid (syntactically valid Good/Bad/Corrected examples drawn from actual project patterns).
- [x] Project structure is accurate (matches real `backend/`, `frontend/`, `aegis-agent/`, `tests/`, `.github/` layout).
- [x] Backend/API standards are consistent (REST `/api/v1/`, Pydantic v2, JWT `jti`, RBAC, HTTP status codes, AEGIS webhooks).
- [x] Database standards are consistent (PostgreSQL, Neo4j Cypher, Qdrant PR1 Layer-1 guard).
- [x] Security standards are covered (fail-closed secrets, bcrypt offloading, Single Active Session, RBAC, parameterized SQL/Cypher, CORS, production doc hiding).
- [x] References are valid (18 verified official URLs and internal project docs).
- [x] Word formatting is complete (Cover Page, Front Matter, Headers/Footers, Page Numbers, styled tables, monospace code blocks, no orphaned headings or blank pages).
- [x] Table of Contents is correct (live Word TOC field updated via Word automation).
- [x] No irrelevant SmartMealVN content remains (verified programmatically across all XML parts).
