# RBAC Test Execution Report — GraphMind

**Execution Date:** 2026-12-05  
**Target Environment:** Local Dev/Test (`Backend http://127.0.0.1:5000`, `Frontend http://localhost:5173`, `PostgreSQL :5432`, `Qdrant :6333`, `Neo4j :7687`).

## 1. Execution Summary
- **Automated Unit / Security / Regression Tests (`pytest`):** **94 executed — 94 PASS, 0 FAIL, 0 SKIPPED** (1.64s).
- **Live Authenticated API Security Probes:** **19 executed — 19 PASS, 0 FAIL** (after fixing `RBAC-ISS-009`, `EXEC -> /api/admin/rbac-matrix` and `/api/v1/admin/users` transitioned from `200` to `403`).
- **Live Qdrant Partial-Sensitive Filter Probe:** **1 executed — 1 PASS** (confirmed 2 `CONFIDENTIAL` Legal chunks matched).
- **Live Browser E2E Verification (Chrome DevTools):** **PASS** — `http://localhost:5173/#admin` loaded `GET /api/v1/admin/rbac-matrix` (`200 OK`, 20 policies across 4 roles × 5 departments), role filter switching and department scope switching verified with **0 HTTP 500s** and **0 JS/React console errors**; stale `executive` session was redirected away from `#admin` to `#home`.
- **Total Executed:** **115 PASS / 0 FAIL / 0 BLOCKED**.

## 2. Services Verified Live
- Backend (`http://127.0.0.1:5000/api/health`): `status: nominal`, Neo4j connected (56,145 nodes), Qdrant connected (58,728 points), 581 active documents.
- Frontend (`http://localhost:5173/#admin`): Running on Vite dev server; browser verification delegated to Chrome DevTools verifier.
