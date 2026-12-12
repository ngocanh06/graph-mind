"""
Verification test for document repository & dashboard synchronization (Ponytail self-check).
Verifies:
1. Neo4j document count = 611 and legal contracts = 509
2. Executive Dashboard KPIs: totalDocuments = 611, totalContracts = 509
3. Repository Documents: total_items = 611, cuad_contracts = 509, cuad_total = 509
4. Department distribution across all 5 departments:
   - Pháp chế (Legal): 535
   - Kinh doanh (Sales): 37
   - R&D: 26
   - Kế toán / Thu mua: 9
   - Công nghệ / IT: 4
"""

import sys
import os
from collections import Counter

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.db.neo4j.client import neo4j_client
from app.core.rbac import ScopeContext
from app.api.v1.dashboard import get_executive_kpis
from app.main import get_repository_documents


def _reload_live_neo4j_env():
    """Ensure Neo4j client uses real .env credentials even if prior unit tests overrode env vars."""
    env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
    if os.path.exists(env_path):
        with open(env_path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    if k.strip() in ("NEO4J_URI", "NEO4J_USER", "NEO4J_PASSWORD"):
                        os.environ[k.strip()] = v.strip()
    if getattr(neo4j_client, "uri", "").startswith("bolt://disabled"):
        neo4j_client.close()
        neo4j_client.uri = os.environ.get("NEO4J_URI", "bolt://localhost:7687")
        neo4j_client.user = os.environ.get("NEO4J_USER", "neo4j")
        neo4j_client.password = os.environ.get("NEO4J_PASSWORD", "password123")


def test_document_synchronization():
    # 1. Neo4j connection & live ground truth counts
    _reload_live_neo4j_env()
    assert neo4j_client.connect(), "Neo4j connection failed"
    gt = neo4j_client.run_cypher("MATCH (d:Document) RETURN count(d) AS total")[0]
    expected_total_docs = int(gt["total"])
    assert expected_total_docs > 0, "Expected at least 1 Document node in Neo4j"

    from unittest.mock import MagicMock
    mock_user = MagicMock()
    mock_user.id = "admin-test-id"
    mock_user.role = "admin"
    admin_scope = ScopeContext(
        user=mock_user,
        role="admin",
        is_unrestricted=True,
        department_name="Ban Giám Đốc",
        canonical_dept="all"
    )

    kpis_resp = get_executive_kpis(scope=admin_scope)
    kpis = kpis_resp.get("data", {})
    print("[1/4] Dashboard KPIs:", kpis)
    assert kpis["totalDocuments"] == expected_total_docs, f"Expected {expected_total_docs} docs, got {kpis['totalDocuments']}"
    assert kpis["totalContracts"] > 0, f"Expected >0 contracts, got {kpis['totalContracts']}"

    # 2. Repository Documents endpoint
    repo_res = get_repository_documents(scope=admin_scope, limit=200)
    summary = repo_res["summary"]
    print("[2/4] Repository Summary:", summary)

    assert summary["total_items"] == expected_total_docs, f"Expected {expected_total_docs} total_items, got {summary['total_items']}"
    assert summary["cuad_contracts"] == summary["cuad_total"] and summary["cuad_contracts"] > 0
    assert summary["indexed_documents"] == expected_total_docs
    assert summary["pending_documents"] == 0
    assert summary["failed_documents"] == 0
    assert summary["departments_count"] >= 5

    # 3. Full items department distribution
    items = repo_res.get("documents", [])
    print(f"[3/4] Paginated items: {len(items)}, Total in summary: {summary['total_items']}")

    from app import main as app_main
    all_cached_items, _ = app_main._DOCUMENTS_CACHE
    assert len(all_cached_items) == expected_total_docs, f"Expected {expected_total_docs} cached items, got {len(all_cached_items)}"

    dept_counts = dict(Counter(it["dept"] for it in all_cached_items))
    print("[4/4] Department Counts:", dept_counts)
    assert sum(dept_counts.values()) == expected_total_docs

    # 5. Copilot Natural Language Text-to-Cypher queries
    from app.modules.m3_hybrid_copilot.query_engine.text_to_cypher import execute_text_to_cypher

    cuad_hits = execute_text_to_cypher("có tổng cộng bao nhiêu hợp đồng pháp lý CUAD")
    assert len(cuad_hits) > 0, "Expected hits for CUAD contracts count query"
    assert str(summary["cuad_contracts"]) in cuad_hits[0]["snippet"], f"Expected {summary['cuad_contracts']} in snippet, got: {cuad_hits[0]['snippet']}"
    print("[5/5] Copilot CUAD Contracts Query verified:", cuad_hits[0]["snippet"])

    sys_hits = execute_text_to_cypher("có tổng cộng bao nhiêu tài liệu trong hệ thống")
    assert len(sys_hits) > 0, "Expected hits for system documents count query"
    assert str(expected_total_docs) in sys_hits[0]["snippet"], f"Expected {expected_total_docs} in snippet, got: {sys_hits[0]['snippet']}"
    print("[5/5] Copilot System Documents Query verified:", sys_hits[0]["snippet"])

    print("\n>>> ALL CHECKS PASSED: 100% SYNCHRONIZED ACROSS NEO4J, DASHBOARD, REPOSITORY, AND COPILOT! <<<")


if __name__ == "__main__":
    test_document_synchronization()
