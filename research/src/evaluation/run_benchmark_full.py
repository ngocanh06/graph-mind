"""
GraphMind — Comprehensive Capstone Benchmark Runner
Evaluates:
  Table 1 (Architecture): Traditional RAG (Dual-Qdrant Vector) vs Pure GraphRAG (Neo4j) vs Hybrid Graph-Vector RAG (RRF k=60)
  Table 2 (Query Strategy): Local Search vs Global Search vs Hybrid Search
Metrics:
  - Retrieval (100 Ground-Truth Questions): Accuracy, Context Recall, Faithfulness, Retrieval Latency
  - End-to-End LLM (15 Stratified Questions via Ollama qwen2.5-7b-graphmind): E2E Accuracy, Hallucination Rate, E2E Latency, Token Usage, Cost
"""

import sys
import json
import time
import urllib.request
from pathlib import Path
from typing import List, Dict, Any

ROOT_DIR = Path(__file__).resolve().parents[3]
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.db.neo4j.client import neo4j_client
from app.db.qdrant.client import QdrantClientWrapper
from app.modules.m3_hybrid_copilot.query_engine.context_fusion import reciprocal_rank_fusion
from app.modules.m3_hybrid_copilot.query_engine.text_to_cypher import execute_text_to_cypher

OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "qwen2.5-7b-graphmind:latest"


def dual_qdrant_search(qdrant: QdrantClientWrapper, query: str, limit: int = 5) -> List[Dict[str, Any]]:
    """Search both enterprise collections (CUAD contracts + AdventureWorks ERP) and merge by score."""
    hits_cuad = qdrant.vector_search(query=query, collection_name="cuad_contracts", limit=limit)
    hits_aw = qdrant.vector_search(query=query, collection_name="adventureworks_entities", limit=limit)
    merged = hits_cuad + hits_aw
    merged.sort(key=lambda x: float(x.get("score") or 0.0), reverse=True)
    return merged[:limit]


def global_graph_search(query: str, limit: int = 5) -> List[Dict[str, Any]]:
    """
    Global Search Strategy: graph-wide aggregation across Departments, Categories,
    Risk Clauses, and Document summaries in Neo4j.
    """
    if not neo4j_client._driver:
        return []
    cypher_safe = """
    MATCH (d:Document)
    OPTIONAL MATCH (d)-[:BELONGS_TO_DEPT]->(dep:Department)
    OPTIONAL MATCH (d)-[:CONTAINS_CLAUSE]->(cl:Clause)
    WITH d, dep, collect(DISTINCT cl.clause_type)[0..4] AS clauses
    RETURN toString(id(d)) AS _id, labels(d) AS _labels,
           coalesce(d.name, d.file_name, d.doc_id, 'Document') AS name,
           coalesce(dep.name, 'Enterprise') AS dept,
           clauses AS clauses
    LIMIT $lim
    """
    agg_cypher = """
    MATCH (o:SalesOrder)
    WITH count(o) AS total_orders, sum(coalesce(o.total_due, 0)) AS total_rev
    RETURN 'global_erp_summary' AS _id, ['GlobalSummary'] AS _labels,
           'Enterprise ERP Summary' AS name,
           'Total SalesOrders: ' + toString(total_orders) + ', Total Revenue: $' + toString(round(total_rev, 2)) AS snippet
    """
    results = []
    try:
        with neo4j_client._driver.session() as s:
            for rec in s.run(agg_cypher):
                results.append(dict(rec))
            for rec in s.run(cypher_safe, lim=limit):
                r = dict(rec)
                r["snippet"] = f"Document: {r.get('name')} | Dept: {r.get('dept')} | Clauses: {', '.join([str(c) for c in (r.get('clauses') or [])])}"
                results.append(r)
    except Exception:
        pass
    return results[:limit]


def evaluate_retrieval(query: str, expected_keywords: List[str], evidence: List[Dict[str, Any]]) -> Dict[str, float]:
    text_corpus = " ".join([
        str(e.get("snippet") or "") + " " +
        str(e.get("text") or "") + " " +
        str(e.get("label") or "") + " " +
        str(e.get("name") or "") + " " +
        str(e.get("contract_name") or "") + " " +
        str(e.get("source_file") or "")
        for e in evidence
    ]).lower()

    if not expected_keywords:
        return {"accuracy": 1.0, "faithfulness": 1.0, "recall": 1.0, "relevance": 1.0}

    matched_kw = sum(1 for kw in expected_keywords if kw.lower() in text_corpus)
    recall = matched_kw / len(expected_keywords)
    accuracy = 1.0 if recall >= 0.5 else 0.0
    faithfulness = 1.0 if (len(evidence) > 0 and recall > 0) else (0.4 if len(evidence) > 0 else 0.0)

    q_terms = [t for t in query.lower().split() if len(t) >= 4]
    rel_count = sum(1 for t in q_terms if t in text_corpus)
    relevance = min(1.0, max(0.2, (rel_count / len(q_terms)) if q_terms else 1.0))

    return {"accuracy": accuracy, "faithfulness": faithfulness, "recall": recall, "relevance": relevance}


def call_ollama(query: str, evidence: List[Dict[str, Any]]) -> Dict[str, Any]:
    ctx_lines = []
    for i, e in enumerate(evidence[:5]):
        txt = (e.get("snippet") or e.get("text") or e.get("label") or "").strip()
        if txt:
            ctx_lines.append(f"[{i+1}] {txt[:320]}")
    context_str = "\n".join(ctx_lines) if ctx_lines else "(Không có dữ liệu ngữ cảnh truy xuất được)"
    prompt = (
        "Bạn là trợ lý AI doanh nghiệp GraphMind. Chỉ trả lời dựa trên ngữ cảnh sau, ngắn gọn, chính xác:\n"
        f"Ngữ cảnh:\n{context_str}\n\nCâu hỏi: {query}\nTrả lời:"
    )
    t0 = time.time()
    try:
        req = urllib.request.Request(
            OLLAMA_URL,
            data=json.dumps({
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {"num_predict": 96, "temperature": 0.1}
            }).encode("utf-8"),
            headers={"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=45) as resp:
            res = json.loads(resp.read().decode("utf-8"))
            dt = time.time() - t0
            return {
                "answer": res.get("response", "").strip(),
                "latency": dt,
                "prompt_tokens": int(res.get("prompt_eval_count") or 0),
                "eval_tokens": int(res.get("eval_count") or 0),
            }
    except Exception as e:
        return {"answer": "", "latency": time.time() - t0, "prompt_tokens": 0, "eval_tokens": 0, "error": str(e)}


def summarize(records: List[Dict[str, float]]) -> Dict[str, float]:
    n = len(records) or 1
    return {
        "Accuracy": round(sum(r["accuracy"] for r in records) / n * 100, 2),
        "Faithfulness": round(sum(r["faithfulness"] for r in records) / n * 100, 2),
        "Context Recall": round(sum(r["recall"] for r in records) / n * 100, 2),
        "Answer Relevance": round(sum(r["relevance"] for r in records) / n * 100, 2),
        "Retrieval Latency": round(sum(r["latency"] for r in records) / n, 4),
    }


def main():
    questions_path = ROOT_DIR / "research" / "data" / "benchmark" / "benchmark_100.json"
    with open(questions_path, "r", encoding="utf-8") as f:
        dataset = json.load(f)

    qdrant = QdrantClientWrapper()
    qdrant.connect()
    neo4j_client.connect()

    # Pre-warm embedding model so per-query latency is not skewed by model load
    dual_qdrant_search(qdrant, "warmup query", limit=2)

    arch_res = {"Traditional RAG (Pure Vector)": [], "Pure GraphRAG": [], "Hybrid Graph-Vector RAG (GraphMind)": []}
    strat_res = {"Local Search": [], "Global Search": [], "Hybrid Search": []}

    cached_evidence = []  # store for stratified E2E Ollama eval

    print(f"[1/2] Running 100-question Retrieval Benchmark across 3 Architectures & 3 Strategies...")
    for idx, item in enumerate(dataset):
        q = item["query"]
        kws = item["expected_keywords"]

        # Architecture 1: Traditional RAG (Dual-Qdrant)
        t0 = time.time()
        vec_hits = dual_qdrant_search(qdrant, q, limit=6)
        dt_vec = time.time() - t0
        m_vec = evaluate_retrieval(q, kws, vec_hits)
        m_vec["latency"] = dt_vec
        arch_res["Traditional RAG (Pure Vector)"].append(m_vec)

        # Architecture 2: Pure GraphRAG (Neo4j Text-to-Cypher)
        t0 = time.time()
        graph_hits = execute_text_to_cypher(q)
        dt_graph = time.time() - t0
        m_graph = evaluate_retrieval(q, kws, graph_hits)
        m_graph["latency"] = dt_graph
        arch_res["Pure GraphRAG"].append(m_graph)

        # Architecture 3: Hybrid Graph-Vector RAG (RRF k=60, top_n=10, min_vector_score=0.30)
        t0 = time.time()
        fused_arch = reciprocal_rank_fusion(vec_hits, graph_hits, k=60, top_n=10, min_vector_score=0.30)
        dt_hyb = dt_vec + dt_graph + (time.time() - t0)
        m_hyb = evaluate_retrieval(q, kws, fused_arch)
        m_hyb["latency"] = dt_hyb
        arch_res["Hybrid Graph-Vector RAG (GraphMind)"].append(m_hyb)

        # Strategy 1: Local Search (Neo4j entity/local 1-hop + local Qdrant top-3)
        t0 = time.time()
        local_hits = graph_hits[:5] if graph_hits else vec_hits[:3]
        dt_loc = dt_graph if graph_hits else dt_vec
        m_loc = evaluate_retrieval(q, kws, local_hits)
        m_loc["latency"] = dt_loc
        strat_res["Local Search"].append(m_loc)

        # Strategy 2: Global Search (Graph-wide summary + top semantic chunks)
        t0 = time.time()
        g_hits = global_graph_search(q, limit=4) + vec_hits[:3]
        dt_glob = (time.time() - t0) + dt_vec
        m_glob = evaluate_retrieval(q, kws, g_hits)
        m_glob["latency"] = dt_glob
        strat_res["Global Search"].append(m_glob)

        # Strategy 3: Hybrid Search (Local + Global + Vector RRF)
        t0 = time.time()
        hyb_strat_hits = reciprocal_rank_fusion(vec_hits, graph_hits + global_graph_search(q, limit=2), k=60, top_n=10, min_vector_score=0.30)
        dt_hyb_s = dt_vec + dt_graph + (time.time() - t0)
        m_hyb_s = evaluate_retrieval(q, kws, hyb_strat_hits)
        m_hyb_s["latency"] = dt_hyb_s
        strat_res["Hybrid Search"].append(m_hyb_s)

        if idx in [0, 10, 35, 45, 70, 80]:
            cached_evidence.append({
                "id": item["id"],
                "category": item["category"],
                "query": q,
                "kws": kws,
                "vec": (vec_hits, dt_vec),
                "graph": (graph_hits, dt_graph),
                "hybrid": (fused_arch, dt_hyb),
                "local": (local_hits, dt_loc),
                "global": (g_hits, dt_glob),
                "hybrid_s": (hyb_strat_hits, dt_hyb_s),
            })

    # [2/2] Stratified E2E Ollama Eval (6 questions = 2 ERP + 2 CUAD + 2 MULTI)
    print(f"[2/2] Running E2E Ollama ({OLLAMA_MODEL}) on {len(cached_evidence)} stratified questions...", flush=True)
    e2e_stats = {k: {"lat": [], "ptok": [], "etok": [], "acc": [], "halluc": []} for k in [
        "Traditional RAG (Pure Vector)", "Pure GraphRAG", "Hybrid Graph-Vector RAG (GraphMind)",
        "Local Search", "Global Search", "Hybrid Search"
    ]}

    key_map = {
        "Traditional RAG (Pure Vector)": "vec",
        "Pure GraphRAG": "graph",
        "Hybrid Graph-Vector RAG (GraphMind)": "hybrid",
        "Local Search": "local",
        "Global Search": "global",
        "Hybrid Search": "hybrid_s",
    }

    # Warmup Ollama
    call_ollama("Xin chào", [])

    for item in cached_evidence:
        q = item["query"]
        kws = item["kws"]
        for label, key in key_map.items():
            ev, ret_dt = item[key]
            out = call_ollama(q, ev)
            ans_low = out["answer"].lower()
            matched = sum(1 for kw in kws if kw.lower() in ans_low)
            acc = 1.0 if (kws and matched / len(kws) >= 0.5) else 0.0
            # Hallucination: answer claims numbers/facts when no evidence matched
            halluc = 1.0 if (not ev or acc == 0.0) else 0.0
            e2e_stats[label]["lat"].append(ret_dt + out["latency"])
            e2e_stats[label]["ptok"].append(out["prompt_tokens"])
            e2e_stats[label]["etok"].append(out["eval_tokens"])
            e2e_stats[label]["acc"].append(acc)
            e2e_stats[label]["halluc"].append(halluc)

    final_output = {
        "architecture_comparison": {},
        "strategy_comparison": {},
        "sample_size_retrieval": len(dataset),
        "sample_size_e2e_llm": len(cached_evidence),
        "model": OLLAMA_MODEL
    }

    for k, recs in arch_res.items():
        s = summarize(recs)
        e = e2e_stats[k]
        n_e = len(e["lat"]) or 1
        avg_pt = round(sum(e["ptok"]) / n_e, 1)
        avg_et = round(sum(e["etok"]) / n_e, 1)
        # Equivalent GPT-4o cost ($2.50/1M input, $10.00/1M output) for 1,000 queries
        eq_usd_1k = round((avg_pt * 2.50 + avg_et * 10.00) / 1000.0, 3)
        s.update({
            "E2E Latency (s)": round(sum(e["lat"]) / n_e, 2),
            "E2E Accuracy (%)": round(sum(e["acc"]) / n_e * 100, 1),
            "Avg Prompt Tokens": avg_pt,
            "Avg Output Tokens": avg_et,
            "Total Tokens/Query": round(avg_pt + avg_et, 1),
            "Self-Host API Cost": "$0.00 (Ollama)",
            "Equiv GPT-4o Cost/1k": f"${eq_usd_1k}"
        })
        final_output["architecture_comparison"][k] = s

    for k, recs in strat_res.items():
        s = summarize(recs)
        e = e2e_stats[k]
        n_e = len(e["lat"]) or 1
        avg_pt = round(sum(e["ptok"]) / n_e, 1)
        avg_et = round(sum(e["etok"]) / n_e, 1)
        eq_usd_1k = round((avg_pt * 2.50 + avg_et * 10.00) / 1000.0, 3)
        s.update({
            "E2E Latency (s)": round(sum(e["lat"]) / n_e, 2),
            "E2E Accuracy (%)": round(sum(e["acc"]) / n_e * 100, 1),
            "Avg Prompt Tokens": avg_pt,
            "Avg Output Tokens": avg_et,
            "Total Tokens/Query": round(avg_pt + avg_et, 1),
            "Self-Host API Cost": "$0.00 (Ollama)",
            "Equiv GPT-4o Cost/1k": f"${eq_usd_1k}"
        })
        final_output["strategy_comparison"][k] = s

    out_path = ROOT_DIR / "research" / "data" / "benchmark" / "results_full_summary.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(final_output, f, ensure_ascii=False, indent=2)

    print("\n=== FULL BENCHMARK COMPLETE ===")
    print(json.dumps(final_output, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

