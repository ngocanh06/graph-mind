"""
Graph Mind — Neo4j Graph Database Client
Connects to Neo4j using bolt protocol, queries live real data.
"""

import os
import re
import threading
from typing import Any, Dict, List, Optional

try:
    from neo4j import GraphDatabase
    NEO4J_AVAILABLE = True
except ImportError:
    NEO4J_AVAILABLE = False

try:
    from app.core.config import settings
except ImportError:
    try:
        from core.config import settings
    except ImportError:
        settings = None


def _clean_val(v: Any) -> Any:
    """Helper to convert Neo4j dates/times/nodes into JSON-serializable types."""
    if v is None:
        return None
    if hasattr(v, "isoformat"):
        return v.isoformat()
    if hasattr(v, "__str__") and type(v).__module__.startswith("neo4j"):
        return str(v)
    if isinstance(v, dict):
        return {k: _clean_val(val) for k, val in v.items()}
    if isinstance(v, (list, tuple, set)):
        return [_clean_val(x) for x in v]
    return v


def _extract_display_name(props: Dict[str, Any], labels: List[str], element_id: str) -> str:
    """Compute human-friendly display name based on properties and schema labels."""
    if "Name" in props and props["Name"]:
        return str(props["Name"])
    if "name" in props and props["name"]:
        return str(props["name"])
    if "title" in props and props["title"]:
        return str(props["title"])
    if "SalesOrderID" in props:
        return f"Order #{props['SalesOrderID']}"
    if "CustomerID" in props:
        return f"Customer #{props['CustomerID']}"
    if "EmployeeID" in props:
        fn = props.get("FirstName", "")
        ln = props.get("LastName", "")
        job = props.get("JobTitle", "")
        name = f"{fn} {ln}".strip()
        return f"{name} ({job})" if job else (name or f"Employee #{props['EmployeeID']}")
    if "ProductID" in props:
        return f"Product #{props['ProductID']}"
    if "SubCategoryID" in props:
        return f"SubCategory #{props['SubCategoryID']}"
    if "CategoryID" in props:
        return f"Category #{props['CategoryID']}"
    
    first_lbl = labels[0] if labels else "Node"
    return f"{first_lbl} {element_id.split(':')[-1] if ':' in element_id else element_id}"


class Neo4jClient:
    def __init__(self):
        self._driver = None
        self._connected = False
        self._lock = threading.Lock()

    def connect(self, force: bool = False) -> bool:
        if not NEO4J_AVAILABLE:
            return False
        if not force and self._connected and self._driver is not None:
            return True
        with self._lock:
            if not force and self._connected and self._driver is not None:
                return True
            uri = (settings.NEO4J_URI if settings else None) or os.getenv("NEO4J_URI", "bolt://localhost:7687")
            user = (settings.NEO4J_USER if settings else None) or os.getenv("NEO4J_USER", "neo4j")
            password = (settings.NEO4J_PASSWORD if settings else None) or os.getenv("NEO4J_PASSWORD", "graphmind_secret")
            try:
                driver = GraphDatabase.driver(uri, auth=(user, password))
                with driver.session() as session:
                    session.run("RETURN 1")
                old_driver = self._driver
                self._driver = driver
                self._connected = True
                if old_driver is not None:
                    try:
                        old_driver.close()
                    except Exception:
                        pass
                print(f"[Neo4j] Connected successfully to {uri}")
                return True
            except Exception as e:
                print(f"[Neo4j] Could not connect to {uri}: {e}")
                self._connected = False
                return False

    @property
    def is_connected(self) -> bool:
        return self._connected

    def close(self):
        if self._driver:
            self._driver.close()
            self._connected = False

    def get_all_nodes(self, limit: int = 100, label: Optional[str] = None) -> List[Dict[str, Any]]:
        """Fetch nodes from Neo4j graph with optional label filter."""
        if not self._connected and not self.connect():
            return []
        try:
            query = "MATCH (n) RETURN n, labels(n) as labels LIMIT $limit"
            params: Dict[str, Any] = {"limit": limit}
            if label:
                clean_label = re.sub(r"[^a-zA-Z0-9_]", "", label)
                query = f"MATCH (n:`{clean_label}`) RETURN n, labels(n) as labels LIMIT $limit" if clean_label else query

            with self._driver.session() as session:
                result = session.run(query, parameters=params)
                nodes = []
                for record in result:
                    raw_props = dict(record["n"])
                    props = {k: _clean_val(v) for k, v in raw_props.items()}
                    labels = record["labels"] or []
                    elem_id = record["n"].element_id
                    display_name = _extract_display_name(props, labels, elem_id)

                    node_obj = {
                        "_id": elem_id,
                        "_labels": labels,
                        "name": display_name,
                        **props
                    }
                    nodes.append(node_obj)
                return nodes
        except Exception as e:
            print(f"[Neo4j] get_all_nodes error: {e}")
            return []

    def get_all_relationships(self, limit: int = 200, rel_type: Optional[str] = None) -> List[Dict[str, Any]]:
        """Fetch relationships with formatted source/target entities."""
        if not self._connected and not self.connect():
            return []
        try:
            clean_rel = re.sub(r"[^a-zA-Z0-9_]", "", rel_type) if rel_type else ""
            rel_clause = f"[r:`{clean_rel}`]" if clean_rel else "[r]"
            cypher = f"""
                MATCH (a)-{rel_clause}->(b)
                RETURN 
                    properties(a) AS a_props, labels(a) AS a_labels, elementId(a) AS a_id,
                    type(r) AS rel_type, properties(r) AS rel_props,
                    properties(b) AS b_props, labels(b) AS b_labels, elementId(b) AS b_id
                LIMIT $limit
            """
            with self._driver.session() as session:
                result = session.run(cypher, limit=limit)
                rels = []
                for record in result:
                    a_props = {k: _clean_val(v) for k, v in dict(record["a_props"] or {}).items()}
                    a_labels = record["a_labels"] or []
                    a_id = record["a_id"]
                    a_name = _extract_display_name(a_props, a_labels, a_id)

                    b_props = {k: _clean_val(v) for k, v in dict(record["b_props"] or {}).items()}
                    b_labels = record["b_labels"] or []
                    b_id = record["b_id"]
                    b_name = _extract_display_name(b_props, b_labels, b_id)

                    r_props = {k: _clean_val(v) for k, v in dict(record["rel_props"] or {}).items()}

                    rels.append({
                        "source": {
                            "id": a_id,
                            "name": a_name,
                            "labels": a_labels,
                            "properties": a_props
                        },
                        "rel_type": record["rel_type"],
                        "rel_props": r_props,
                        "target": {
                            "id": b_id,
                            "name": b_name,
                            "labels": b_labels,
                            "properties": b_props
                        }
                    })
                return rels
        except Exception as e:
            print(f"[Neo4j] get_all_relationships error: {e}")
            return []

    def get_connected_nodes(
        self,
        limit: int = 60,
        label: Optional[str] = None,
        domain: Optional[str] = None,
        rel_type: Optional[str] = None,
        scope: Optional[Any] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch nodes from Neo4j, prioritizing connected hierarchy based on domain and label filters."""
        if not self._connected and not self.connect():
            return []
        try:
            clean_dom = (domain or "").lower().strip()
            if label and label != "ALL":
                clean_lbl = re.sub(r"[^a-zA-Z0-9_]", "", label)
                if clean_lbl == "Document" and scope is not None and not getattr(scope, "is_unrestricted", False):
                    from app.modules.m3_hybrid_copilot.query_engine.text_to_cypher import (
                        CYPHER_SERVING_ELIGIBILITY_FILTER,
                        _cypher_scope_filter,
                    )
                    doc_where, _ = _cypher_scope_filter(scope)
                    cypher = f"""
                        MATCH (d:Document)
                        WHERE {CYPHER_SERVING_ELIGIBILITY_FILTER}
                        WITH d,
                             CASE
                               WHEN coalesce(d.department, d.dept, '') =~ '(?i).*(pháp chế|legal|hợp đồng).*' THEN 'Pháp chế (Legal)'
                               WHEN coalesce(d.department, d.dept, '') =~ '(?i).*(kinh doanh|sales).*' THEN 'Kinh doanh (Sales)'
                               WHEN coalesce(d.department, d.dept, '') =~ '(?i).*(r&d|nghiên cứu|rnd).*' THEN 'Nghiên cứu & Phát triển (R&D)'
                               WHEN coalesce(d.department, d.dept, '') =~ '(?i).*(kế toán|thu mua|accounting|procurement).*' THEN 'Kế toán & Thu mua'
                               WHEN coalesce(d.department, d.dept, '') =~ '(?i).*(công nghệ|it|cntt).*' THEN 'Công nghệ thông tin (IT)'
                               ELSE 'Phòng ban khác'
                             END AS canon_dept
                        {doc_where}
                        WITH d
                        OPTIONAL MATCH (d)-[r]-(m)
                        WITH d, collect(m)[0..1] as neighbors
                        UNWIND ([d] + neighbors) as item
                        WITH DISTINCT item
                        RETURN item as n, labels(item) as labels
                        LIMIT $limit
                    """
                else:
                    cypher = f"""
                        MATCH (n:`{clean_lbl}`)
                        OPTIONAL MATCH (n)-[r]-(m)
                        WITH n, collect(m)[0..1] as neighbors
                        UNWIND ([n] + neighbors) as item
                        WITH DISTINCT item
                        RETURN item as n, labels(item) as labels
                        LIMIT $limit
                    """
            elif clean_dom == "legal":
                # CUAD hierarchy: Document -> Clause, Company -> Document
                cypher = """
                    MATCH (d:Document)-[r:CONTAINS_CLAUSE]->(c:Clause)
                    OPTIONAL MATCH (comp:Company)-[:PARTY_TO]->(d)
                    WITH d, collect(c)[0..2] as clauses, collect(comp)[0..1] as comps
                    UNWIND ([d] + clauses + comps) as n
                    WITH DISTINCT n
                    RETURN n, labels(n) as labels
                    LIMIT $limit
                """
            elif clean_dom == "adventureworks":
                # ERP hierarchy: Category -> SubCategory -> Product, Customer -> SalesOrder
                cypher = """
                    MATCH (c:Category)<-[:PART_OF]-(s:SubCategory)
                    OPTIONAL MATCH (s)<-[:BELONGS_TO]-(p:Product)
                    WITH c, s, collect(p)[0..2] as prods
                    UNWIND ([c, s] + prods) as n
                    WITH DISTINCT n
                    RETURN n, labels(n) as labels
                    LIMIT $limit
                """
            else:
                # Balanced representation of both domains
                half_limit = max(10, limit // 2)
                cypher = f"""
                    CALL {{
                        MATCH (c:Category)<-[:PART_OF]-(s:SubCategory)
                        OPTIONAL MATCH (s)<-[:BELONGS_TO]-(p:Product)
                        WITH c, s, collect(p)[0..2] as prods
                        UNWIND ([c, s] + prods) as n
                        RETURN DISTINCT n, labels(n) as labels
                        LIMIT {half_limit}
                    }}
                    RETURN n, labels
                    UNION
                    CALL {{
                        MATCH (d:Document)-[r:CONTAINS_CLAUSE]->(cl:Clause)
                        OPTIONAL MATCH (comp:Company)-[:PARTY_TO]->(d)
                        WITH d, collect(cl)[0..2] as clauses, collect(comp)[0..1] as comps
                        UNWIND ([d] + clauses + comps) as n
                        RETURN DISTINCT n, labels(n) as labels
                        LIMIT {half_limit}
                    }}
                    RETURN n, labels
                """
            with self._driver.session() as session:
                result = session.run(cypher, limit=limit)
                nodes = []
                for record in result:
                    raw_props = dict(record["n"])
                    props = {k: _clean_val(v) for k, v in raw_props.items()}
                    labels = record["labels"] or []
                    elem_id = record["n"].element_id
                    display_name = _extract_display_name(props, labels, elem_id)
                    nodes.append({
                        "_id": elem_id,
                        "_labels": labels,
                        "name": display_name,
                        **props
                    })
                # If less than limit, fill up with other connected nodes
                if len(nodes) < limit:
                    extra = self.get_all_nodes(limit=limit, label=label)
                    seen = {n["_id"] for n in nodes}
                    for en in extra:
                        if en["_id"] not in seen and len(nodes) < limit:
                            nodes.append(en)
                            seen.add(en["_id"])
                return nodes
        except Exception as e:
            print(f"[Neo4j] get_connected_nodes error: {e}")
            return self.get_all_nodes(limit=limit, label=label)

    def expand_node_neighbors(self, node_id: str, limit: int = 25) -> Dict[str, Any]:
        """Fetch 1-hop connected neighbor nodes and relationships for a specific node."""
        if not self._connected and not self.connect():
            return {"nodes": [], "relationships": []}
        try:
            cypher = """
                MATCH (center)
                WHERE elementId(center) = $node_id OR center.id = $node_id OR center.name = $node_id
                MATCH (center)-[r]-(neighbor)
                WITH center, r, neighbor
                LIMIT $limit
                RETURN
                    elementId(neighbor) as n_id, labels(neighbor) as n_labels, properties(neighbor) as n_props,
                    type(r) as rel_type, properties(r) as rel_props,
                    elementId(startNode(r)) as start_id, elementId(endNode(r)) as end_id,
                    elementId(center) as c_id, labels(center) as c_labels, properties(center) as c_props
            """
            with self._driver.session() as session:
                records = list(session.run(cypher, node_id=node_id, limit=limit))
                nodes = []
                rels = []
                seen_nodes = set()
                if records:
                    c_id = records[0]["c_id"]
                    c_props = {k: _clean_val(v) for k, v in dict(records[0]["c_props"] or {}).items()}
                    c_labels = records[0]["c_labels"] or []
                    c_name = _extract_display_name(c_props, c_labels, c_id)
                    nodes.append({
                        "_id": c_id,
                        "_labels": c_labels,
                        "name": c_name,
                        **c_props
                    })
                    seen_nodes.add(c_id)
                else:
                    # Fallback: if node has 0 immediate edges, still return the center node
                    single_q = """
                        MATCH (center)
                        WHERE elementId(center) = $node_id OR center.id = $node_id OR center.name = $node_id
                        RETURN elementId(center) as c_id, labels(center) as c_labels, properties(center) as c_props
                        LIMIT 1
                    """
                    single_res = list(session.run(single_q, node_id=node_id))
                    if single_res:
                        c_id = single_res[0]["c_id"]
                        c_props = {k: _clean_val(v) for k, v in dict(single_res[0]["c_props"] or {}).items()}
                        c_labels = single_res[0]["c_labels"] or []
                        c_name = _extract_display_name(c_props, c_labels, c_id)
                        nodes.append({
                            "_id": c_id,
                            "_labels": c_labels,
                            "name": c_name,
                            **c_props
                        })
                for rec in records:
                    n_id = rec["n_id"]
                    if n_id not in seen_nodes:
                        n_props = {k: _clean_val(v) for k, v in dict(rec["n_props"] or {}).items()}
                        n_labels = rec["n_labels"] or []
                        n_name = _extract_display_name(n_props, n_labels, n_id)
                        nodes.append({
                            "_id": n_id,
                            "_labels": n_labels,
                            "name": n_name,
                            **n_props
                        })
                        seen_nodes.add(n_id)
                    rels.append({
                        "source": rec["start_id"],
                        "target": rec["end_id"],
                        "rel_type": rec["rel_type"],
                        "rel_props": {k: _clean_val(v) for k, v in dict(rec["rel_props"] or {}).items()}
                    })
                return {"nodes": nodes, "relationships": rels}
        except Exception as e:
            print(f"[Neo4j] expand_node_neighbors error: {e}")
            return {"nodes": [], "relationships": []}

    def get_relationships_for_nodes(self, node_ids: List[str], limit: int = 300) -> List[Dict[str, Any]]:
        """Fetch relationships between the provided node IDs."""
        if not self._connected and not self.connect() or not node_ids:
            return []
        try:
            cypher = """
                MATCH (a)-[r]->(b)
                WHERE elementId(a) IN $node_ids AND elementId(b) IN $node_ids
                RETURN 
                    properties(a) AS a_props, labels(a) AS a_labels, elementId(a) AS a_id,
                    type(r) AS rel_type, properties(r) AS rel_props,
                    properties(b) AS b_props, labels(b) AS b_labels, elementId(b) AS b_id
                LIMIT $limit
            """
            with self._driver.session() as session:
                result = session.run(cypher, node_ids=node_ids, limit=limit)
                rels = []
                for record in result:
                    a_props = {k: _clean_val(v) for k, v in dict(record["a_props"] or {}).items()}
                    a_labels = record["a_labels"] or []
                    a_id = record["a_id"]
                    a_name = _extract_display_name(a_props, a_labels, a_id)

                    b_props = {k: _clean_val(v) for k, v in dict(record["b_props"] or {}).items()}
                    b_labels = record["b_labels"] or []
                    b_id = record["b_id"]
                    b_name = _extract_display_name(b_props, b_labels, b_id)

                    r_props = {k: _clean_val(v) for k, v in dict(record["rel_props"] or {}).items()}

                    rels.append({
                        "source": {
                            "id": a_id,
                            "name": a_name,
                            "labels": a_labels,
                            "properties": a_props
                        },
                        "rel_type": record["rel_type"],
                        "rel_props": r_props,
                        "target": {
                            "id": b_id,
                            "name": b_name,
                            "labels": b_labels,
                            "properties": b_props
                        }
                    })
                # If few relationships found between the exact set, supplement with general rels
                if len(rels) < 10:
                    general_rels = self.get_all_relationships(limit=limit)
                    return general_rels
                return rels
        except Exception as e:
            print(f"[Neo4j] get_relationships_for_nodes error: {e}")
            return self.get_all_relationships(limit=limit)

    def get_node_by_id(self, node_id: str) -> Optional[Dict[str, Any]]:
        """Fetch single node and its immediate neighbors."""
        if not self._connected and not self.connect():
            return None
        try:
            with self._driver.session() as session:
                # 1. Fetch node
                res = session.run(
                    "MATCH (n) WHERE elementId(n) = $id OR n.id = $id OR n.name = $id RETURN n, labels(n) as labels",
                    id=node_id
                )
                rec = res.single()
                if not rec:
                    return None
                
                raw_props = dict(rec["n"])
                props = {k: _clean_val(v) for k, v in raw_props.items()}
                labels = rec["labels"] or []
                elem_id = rec["n"].element_id
                display_name = _extract_display_name(props, labels, elem_id)

                # 2. Fetch neighbor relationships (up to 30)
                n_res = session.run("""
                    MATCH (n)-[r]-(m)
                    WHERE elementId(n) = $id OR n.id = $id OR n.name = $id
                    RETURN 
                        elementId(n) as nid,
                        type(r) as rel_type,
                        properties(r) as r_props,
                        (elementId(startNode(r)) = elementId(n)) as is_outgoing,
                        elementId(m) as mid,
                        labels(m) as m_labels,
                        properties(m) as m_props
                    LIMIT 30
                """, id=node_id)

                neighbors = []
                for nr in n_res:
                    m_props = {k: _clean_val(v) for k, v in dict(nr["m_props"] or {}).items()}
                    m_labels = nr["m_labels"] or []
                    m_id = nr["mid"]
                    neighbors.append({
                        "rel_type": nr["rel_type"],
                        "is_outgoing": nr["is_outgoing"],
                        "target": {
                            "id": m_id,
                            "name": _extract_display_name(m_props, m_labels, m_id),
                            "labels": m_labels,
                            "properties": m_props
                        }
                    })

                return {
                    "_id": elem_id,
                    "_labels": labels,
                    "name": display_name,
                    "properties": props,
                    "neighbors": neighbors
                }
        except Exception as e:
            print(f"[Neo4j] get_node_by_id error: {e}")
            return None

    def search_nodes(
        self, query: str, limit: int = 25,
        *,
        acl_filter: Optional[Any] = None,
    ) -> List[Dict[str, Any]]:
        """Search nodes matching keyword in any property."""
        if not self._connected and not self.connect():
            return []
        try:
            q_clean = query.strip()
            # If query is integer ID, match exact IDs
            params: Dict[str, Any] = {"limit": limit}
            cypher = """
                MATCH (n)
                WHERE coalesce(n.status, '') <> 'FAILED'
                  AND coalesce(n.op_stage, '') <> 'TERMINAL_FAILED'
                  AND any(prop IN keys(n) WHERE 
                    CASE 
                        WHEN n[prop] IS :: LIST<ANY> THEN any(item IN n[prop] WHERE toLower(toString(item)) CONTAINS toLower($q))
                        ELSE toLower(toString(n[prop])) CONTAINS toLower($q)
                    END
                )
                RETURN n, labels(n) as labels
                LIMIT $limit
            """
            params["q"] = q_clean

            with self._driver.session() as session:
                result = session.run(cypher, parameters=params)
                nodes = []
                for record in result:
                    raw_props = dict(record["n"])
                    props = {k: _clean_val(v) for k, v in raw_props.items()}
                    if acl_filter and not acl_filter.matches_payload(props):
                        continue
                    labels = record["labels"] or []
                    elem_id = record["n"].element_id
                    nodes.append({
                        "_id": elem_id,
                        "_labels": labels,
                        "name": _extract_display_name(props, labels, elem_id),
                        **props
                    })
                return nodes
        except Exception as e:
            print(f"[Neo4j] search_nodes error: {e}")
            return []

    def run_cypher(
        self, cypher: str, params: Dict = None, raise_errors: bool = False,
        *,
        acl_filter: Optional[Any] = None,
    ) -> List[Dict[str, Any]]:
        """Execute a raw Cypher query and return serializable records."""
        if not self._connected and not self.connect():
            return []
        try:
            with self._driver.session() as session:
                result = session.run(cypher, parameters=params or {})
                cleaned = []
                for record in result:
                    d = {}
                    skip_record = False
                    for k, v in record.items():
                        if hasattr(v, "element_id"): # Node or Rel
                            props = {pk: _clean_val(pv) for pk, pv in dict(v).items()}
                            if acl_filter and not acl_filter.matches_payload(props):
                                skip_record = True
                                break
                            d[k] = {
                                "_id": v.element_id,
                                "_labels": list(v.labels) if hasattr(v, "labels") else [],
                                "type": v.type if hasattr(v, "type") else None,
                                "properties": props
                            }
                        else:
                            d[k] = _clean_val(v)
                    if skip_record:
                        continue
                    cleaned.append(d)
                return cleaned
        except Exception as e:
            print(f"[Neo4j] run_cypher error: {e}")
            if raise_errors:
                raise
            return []

    def get_node_count(self) -> int:
        results = self.run_cypher("MATCH (n) RETURN count(n) AS cnt")
        if results:
            return results[0].get("cnt", 0)
        return 0

    def get_relationship_count(self) -> int:
        results = self.run_cypher("MATCH ()-[r]->() RETURN count(r) AS cnt")
        if results:
            return results[0].get("cnt", 0)
        return 0

    def get_label_counts(self) -> Dict[str, int]:
        results = self.run_cypher(
            "MATCH (n) UNWIND labels(n) AS label RETURN label, count(*) AS cnt ORDER BY cnt DESC"
        )
        return {r["label"]: r["cnt"] for r in results}


# Singleton instance
neo4j_client = Neo4jClient()
