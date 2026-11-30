# ARCHITECTURE–SOURCE CODE COMPARISON — GRAPHMIND (C1SE18)

**Comparison Axes:** `C1SE18_Architecture_GraphMind_Ver1.2.docx (SAD)` vs Actual Repository (`backend/`, `frontend/`, `aegis-agent/`, `docker-compose.yml`)  
**Inspection Date:** 28/11/2026

---

## 1. Layer-by-Layer Comparison

| Architecture Layer (SAD) | Documented Responsibility | Actual Codebase Structure | Alignment Verdict |
|---|---|---|---|
| **Presentation Layer** | React 18 + Vite SPA, 6 modular views (`m1..m6`), D3-Force graph, SSE hook (`useWatcherEvents.js`) | `frontend/src/`: **46 `.jsx` files** cleanly organized in `views/m1_data_sync/` → `views/m6_admin_security/`, `components/ui/`, `hooks/useWatcherEvents.js` (JWT-authenticated), `services/api.js`. | **MATCH** (Cleanest layer in the repo) |
| **API / Gateway Layer** | FastAPI (`:5000`), `/api/v1/*` + legacy `/api/*`, JWT+JTI auth, SSE stream, 37 inline routes in `main.py` | **164 live OpenAPI routes** across `main.py` (**3,332 LOC**), `api/v1/` (8 routers: `auth.py`, `copilot.py` 2,349L, `dashboard.py` 1,318L, `sop.py` 733L, `shift_reports.py` 152L, `pb56_workstations.py` 269L, `rbac.py`, `graph_editor.py`), and module routers in `m1`/`m6`. | **PARTIALLY MATCH** (SAD honestly admits `main.py` debt, though LOC grew to 3,332L; Table 6.4 Col 2 blank & omits `/api/llmops`) |
| **Domain / Service Layer** | Modular Monolith (`m1`–`m6`); SAD admits `m2`, `m4`, `m5` are stubs | Active: `m1_data_sync/` (`pipeline.py` 2,118L, `webhook.py` 846L, `pb56_workstation_service.py` 780L), `m3_hybrid_copilot/` (`nl2cypher_engine.py` **4,236L**, `text_to_cypher.py` 495L, `context_fusion.py`, `semantic_layer.py`, `inference/client.py`), `m6_admin_security/` (15 files). **Empty 0-line stubs:** `m2_knowledge_editor/`, `m4_decision_support/`, `m5_multifacet_search/`, and `app/services/`. | **PARTIALLY MATCH** (Honest in SAD, but severe God-file & Fat-Controller debt in `main.py`, `nl2cypher_engine.py`, `copilot.py`, `dashboard.py`) |
| **Data Access Layer** | SQLAlchemy 2.x Async (`asyncpg`), Neo4j Bolt driver, Qdrant client (384-dim + Layer-1 guard) | `app/db/postgres/` (8 model files + 5 models inside `m1`/`m6`), `app/db/neo4j/client.py`, `app/db/qdrant/client.py`. | **PARTIALLY MATCH** (Models scattered across `db/postgres/models/` and `modules/m1`,`m6`; runtime raw DDL in startup) |
| **External Integrations & Edge** | AEGIS File Watcher (`watchdog`), Host PostgreSQL (`:5432`), Host Ollama (`:11434`), SMTP (`:587`), Optional Google Drive | `aegis-agent/` container running live; Host PG 18.4 (`graph-mind`) live; Host Ollama (`qwen2.5-7b-graphmind`) live; `otp_service.py` SMTP/TLS; `google_connector.py` routes mounted. | **MATCH** |

---

## 2. Deployment & Infrastructure Comparison (`SAD §4.3` vs `docker-compose.yml`)

| Container / Service | SAD Table 6.3 & Figure 4 | Actual `docker-compose.yml` | Discrepancy |
|---|---|---|---|
| `graphmind_frontend` | Table 6.3 R2 Image cell is **BLANK**; Figure 4 says `node:20-alpine -> nginx:alpine`, port `5173:80` | `build: ./frontend`, port `5173:80` | **DOC DEFECT:** Blank cell in Table 6.3 R2. |
| `graphmind_backend` | `python:3.11-slim`, port `5000:5000`, bind mount `${DATA_DIR:-D:/data}:/data` | `build: ./backend`, port `5000:5000`, **`volumes: - D:/data:/data`** (hardcoded Windows path!), hardcoded dev credentials | **BOTH DEFECT:** Compose hardcodes `D:/data` (breaks Linux portability) & dev secrets, contradicting Table 6.3. |
| `neo4j_db` | `neo4j:5.18.0` (APOC), ports `7474`, `7687` | `neo4j:5.18.0`, `NEO4J_PLUGINS=["apoc"]`, healthcheck enabled, hardcoded dev password | **PARTIAL:** Hardcoded dev password in compose. |
| `qdrant_db` | `qdrant/qdrant:v1.8.2`, ports `6333`, `6334` | `qdrant/qdrant:v1.8.2`, ports `6333:6333`, `6334:6334` | **MATCH**. |
| `aegis_file_watcher` | `python:3.11-slim`, outbound HTTP to backend, `/data` | `build: ./aegis-agent`, `D:/data:/data`, hardcoded dev agent key | **PARTIAL:** Hardcoded Windows path & dev agent key. |
| Host PostgreSQL & Ollama | Host-native via `host.docker.internal:5432` & `:11434` (`graph_mind`, `16–24 GB VRAM`) | Host-native PG 18.4 (`graph-mind`) & Ollama (`qwen2.5-7b-graphmind`) | **DOC MISMATCH:** DB name `graph-mind`, VRAM `8 GB` in SRS vs `16–24 GB` in SAD. |

---

## 3. Structural Code Health Metrics (Evidence of Technical Debt)

| File Path | Actual LOC | Architectural Role | Code Smell / Risk |
|---|---:|---|---|
| `backend/app/modules/m3_hybrid_copilot/query_engine/nl2cypher_engine.py` | **4,236** | Text-to-Cypher & Hybrid Orchestration | **God Module** — mixes schema rules, prompt builders, query heuristics, and execution. |
| `backend/app/main.py` | **3,332** | App Entrypoint + 37 inline routes | **God Entrypoint** — carries `m2` Graph CRUD, `m5` Multi-facet Search, `/api/llmops`, `/api/signals`. |
| `backend/app/api/v1/copilot.py` | **2,349** | Copilot API Controller | **Fat Controller** — embeds retrieval orchestration & formatting directly in route file. |
| `backend/app/modules/m1_data_sync/pipeline.py` | **2,118** | Ingestion & PR1 Crash Recovery | Single-worker `threading.RLock` constraint (`ADR-05`); high complexity. |
| `backend/app/api/v1/dashboard.py` | **1,318** | Executive Dashboard & Briefing Controller | **Fat Controller** — embeds raw Neo4j Cypher aggregations & Ollama briefing synthesis (`m4` stub empty). |
| `backend/app/modules/{m2,m4,m5}/__init__.py` & `app/services/__init__.py` | **0** | Placeholder packages | Empty stubs — acknowledged honestly in SAD Table 6.2 & `ADR-01`. |
