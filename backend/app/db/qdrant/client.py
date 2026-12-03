"""
Graph Mind — Qdrant Vector Database Client
Connects to Qdrant for semantic/vector search and collection exploration.
Uses local SentenceTransformer embedding model with graceful fallback.
"""

import os
import threading
from typing import Any, Dict, List, Optional

try:
    from qdrant_client import QdrantClient
    QDRANT_AVAILABLE = True
except ImportError:
    QDRANT_AVAILABLE = False

try:
    from app.core.config import settings
except ImportError:
    try:
        from core.config import settings
    except ImportError:
        settings = None


_EMBED_MODEL = None


def get_embed_model():
    """Lazy load SentenceTransformer model with graceful fallback."""
    global _EMBED_MODEL
    if _EMBED_MODEL is None:
        try:
            import importlib
            st_module = importlib.import_module("sentence_transformers")
            SentenceTransformer = getattr(st_module, "SentenceTransformer")
            _EMBED_MODEL = SentenceTransformer("all-MiniLM-L6-v2", local_files_only=True)
            print("[Qdrant] SentenceTransformer 'all-MiniLM-L6-v2' loaded successfully")
        except Exception:
            _EMBED_MODEL = False
    return _EMBED_MODEL if _EMBED_MODEL is not False else None


# ============================================================================
# PR1: LAYER-1 SERVER-SIDE RETRIEVAL GUARD (MANDATORY is_active = True)
# ============================================================================

class InvalidQueryFilterError(ValueError):
    """Raised when caller filter attempts to override or supply conditions on is_active."""
    pass


def validate_and_inject_layer1_guard(query_filter: Optional[Any], collection_name: str) -> Dict[str, Any]:
    """
    PR1 Layer-1 Server-Side Retrieval Guard (Backward Compatibility Enabled):
    Enforces mandatory exclusion of `is_active = False` (blocking in-flight/failed staging points).
    Allows legacy points (missing `is_active`) and PR1 V3 points (`is_active = True`)
    into candidate retrieval. Layer 2 strictly validates doc identity, hash, and metadata against Neo4j.
    Validates that caller filter does not attempt to override or filter on `is_active`.
    """
    if query_filter:
        def check_active(node):
            if isinstance(node, dict):
                if node.get("key") == "is_active":
                    raise InvalidQueryFilterError("Caller is not permitted to override or supply the 'is_active' filter condition.")
                for v in node.values():
                    check_active(v)
            elif isinstance(node, (list, tuple)):
                for item in node:
                    check_active(item)
            elif hasattr(node, "key") and getattr(node, "key") == "is_active":
                raise InvalidQueryFilterError("Caller is not permitted to override or supply the 'is_active' filter condition.")
            elif hasattr(node, "must") or hasattr(node, "should") or hasattr(node, "must_not"):
                for field in ["must", "should", "must_not"]:
                    val = getattr(node, field, None)
                    if val:
                        check_active(val)

        check_active(query_filter)

    guard_condition = {"key": "is_active", "match": {"value": False}}

    if not query_filter:
        return {"must_not": [guard_condition]}

    if isinstance(query_filter, dict):
        new_filter = dict(query_filter)
        existing_must_not = list(new_filter.get("must_not") or [])
        existing_must_not.append(guard_condition)
        new_filter["must_not"] = existing_must_not
        return new_filter

    try:
        from qdrant_client.http import models
        if isinstance(query_filter, models.Filter):
            filter_dict = query_filter.model_dump() if hasattr(query_filter, "model_dump") else query_filter.dict()
            existing_must_not = list(filter_dict.get("must_not") or [])
            existing_must_not.append(guard_condition)
            filter_dict["must_not"] = existing_must_not
            return filter_dict
    except Exception:
        pass

    return {"must_not": [guard_condition]}


class QdrantClientWrapper:
    def __init__(self):
        self._client = None
        self._connected = False
        self._collection = None
        self._host = "localhost"
        self._port = 6333
        self._lock = threading.Lock()

    def connect(self, force: bool = False) -> bool:
        if not QDRANT_AVAILABLE:
            return False
        if not force and self._connected and self._client is not None:
            return True
        with self._lock:
            if not force and self._connected and self._client is not None:
                return True
            return self._connect_locked()

    def _connect_locked(self) -> bool:
        host = (settings.QDRANT_HOST if settings else None) or os.getenv("QDRANT_HOST", "localhost")
        port = int((settings.QDRANT_PORT if settings else None) or os.getenv("QDRANT_PORT", "6333"))
        self._host = host
        self._port = port
        self._collection = (settings.QDRANT_COLLECTION_NAME if settings else None) or os.getenv("QDRANT_COLLECTION_NAME", "cuad_contracts")
        try:
            self._client = QdrantClient(host=host, port=port, timeout=60)
            resp = self._client.get_collections()
            col_names = [c.name for c in resp.collections]
            if self._collection not in col_names:
                if "cuad_contracts" in col_names:
                    self._collection = "cuad_contracts"
                else:
                    try:
                        from qdrant_client.http import models
                        self._client.create_collection(
                            collection_name=self._collection,
                            vectors_config=models.VectorParams(size=384, distance=models.Distance.COSINE)
                        )
                        print(f"[Qdrant] Created collection '{self._collection}' (size=384, distance=Cosine)")
                    except Exception as col_err:
                        if col_names:
                            self._collection = col_names[0]
                            print(f"[Qdrant] Collection notice: {col_err}")
            # Ensure keyword/bool indexes on critical lookup and RBAC filter fields across active collections
            for target_col in dict.fromkeys([self._collection, *(c for c in col_names if c in {"cuad_contracts", "adventureworks_entities"})]):
                try:
                    self._client.create_payload_index(collection_name=target_col, field_name="contract_name", field_schema="keyword")
                    self._client.create_payload_index(collection_name=target_col, field_name="doc_id", field_schema="keyword")
                    self._client.create_payload_index(collection_name=target_col, field_name="document_id", field_schema="keyword")
                    self._client.create_payload_index(collection_name=target_col, field_name="department", field_schema="keyword")
                    self._client.create_payload_index(collection_name=target_col, field_name="entity_type", field_schema="keyword")
                    self._client.create_payload_index(collection_name=target_col, field_name="is_active", field_schema="bool")
                except Exception:
                    pass
            self._connected = True
            print(f"[Qdrant] Connected to {host}:{port}, active collection={self._collection}")
            return True
        except Exception as e:
            print(f"[Qdrant] Could not connect to {host}:{port}: {e}")
            self._connected = False
            return False

    @property
    def is_connected(self) -> bool:
        return self._connected

    def get_collections(self) -> List[str]:
        if not self._connected and not self.connect():
            return []
        try:
            resp = self._client.get_collections()
            return [c.name for c in resp.collections]
        except Exception as e:
            print(f"[Qdrant] get_collections error: {e}")
            return []

    def get_collection_info(self, collection_name: str = None) -> Dict[str, Any]:
        if not self._connected and not self.connect():
            return {}
        col = collection_name or self._collection
        if not col:
            return {}
        try:
            info = self._client.get_collection(col)
            vector_size = None
            distance = None
            if hasattr(info.config.params, "vectors"):
                v_params = info.config.params.vectors
                if hasattr(v_params, "size"):
                    vector_size = v_params.size
                    distance = str(v_params.distance)
                elif isinstance(v_params, dict):
                    first_cfg = next(iter(v_params.values()), None)
                    if first_cfg:
                        vector_size = getattr(first_cfg, "size", None)
                        distance = str(getattr(first_cfg, "distance", None))

            return {
                "name": col,
                "vectors_count": getattr(info, "vectors_count", None) or getattr(info, "points_count", 0),
                "points_count": getattr(info, "points_count", 0),
                "status": str(info.status),
                "vector_size": vector_size,
                "distance": distance,
            }
        except Exception as e:
            print(f"[Qdrant] get_collection_info error: {e}")
            return {}

    def scroll_points(
        self,
        collection_name: str = None,
        limit: int = 20,
        offset: int = 0
    ) -> List[Dict[str, Any]]:
        """Scroll through points in collection with payloads."""
        if not self._connected and not self.connect():
            return []
        col = collection_name or self._collection
        if not col:
            return []
        try:
            results, _ = self._client.scroll(
                collection_name=col,
                limit=limit,
                offset=offset,
                with_payload=True,
                with_vectors=False,
            )
            points = []
            for r in results:
                payload = r.payload or {}
                doc_id_val = payload.get("document_id") or payload.get("doc_id") or payload.get("contract_id") or str(r.id)
                file_val = payload.get("source_file") or payload.get("contract_name") or payload.get("name") or "Document"
                chunk_idx_val = payload.get("chunk_index") if payload.get("chunk_index") is not None else payload.get("chunk_id")
                points.append({
                    "id": str(r.id),
                    "document_id": doc_id_val,
                    "doc_id": doc_id_val,
                    "source_file": file_val,
                    "contract_name": file_val,
                    "chunk_index": chunk_idx_val,
                    "chunk_id": chunk_idx_val,
                    "text": payload.get("text", ""),
                    "department": payload.get("department") or "",
                    "source": payload.get("source") or col,
                    "payload": payload,
                    "score": None,
                })
            return points
        except Exception as e:
            print(f"[Qdrant] scroll_points error: {e}")
            return []

    def get_document_chunks(
        self,
        doc_id: Optional[str] = None,
        contract_name: Optional[str] = None,
        collection_name: str = "cuad_contracts",
        limit: int = 50,
        *,
        acl_filter: Optional[Any] = None,
    ) -> List[Dict[str, Any]]:
        """
        Retrieve chunks for a specific document, ordered chronologically by chunk_index/chunk_id.
        Essential for GraphRAG document reading, structured summarization, and legal analysis.
        """
        if not self._connected and not self.connect():
            return []
        col = collection_name or "cuad_contracts"

        conditions = []
        if doc_id:
            conditions.append({"key": "doc_id", "match": {"value": str(doc_id)}})
            conditions.append({"key": "document_id", "match": {"value": str(doc_id)}})
        if contract_name:
            conditions.append({"key": "contract_name", "match": {"value": str(contract_name)}})
            conditions.append({"key": "source_file", "match": {"value": str(contract_name)}})

        if not conditions:
            return []

        raw_filter = {"should": conditions} if len(conditions) > 1 else {"must": conditions}
        if acl_filter and getattr(acl_filter, "qdrant_filter", None):
            raw_filter = {"must": [raw_filter, acl_filter.qdrant_filter]}
        effective_filter = validate_and_inject_layer1_guard(raw_filter, col)

        try:
            import urllib.request
            import json

            url = f"http://{self._host}:{self._port}/collections/{col}/points/scroll"
            req_data = json.dumps({
                "filter": effective_filter,
                "limit": limit,
                "with_payload": True,
                "with_vector": False
            }).encode("utf-8")

            req = urllib.request.Request(
                url,
                data=req_data,
                headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=6) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                points = data.get("result", {}).get("points", [])

            results = []
            for r in points:
                payload = r.get("payload", {})
                if acl_filter and not acl_filter.matches_payload(payload):
                    continue
                d_id = payload.get("doc_id") or payload.get("document_id") or doc_id
                c_name = payload.get("contract_name") or payload.get("source_file") or contract_name or "Document"
                raw_chunk = payload.get("chunk_id") if payload.get("chunk_id") is not None else payload.get("chunk_index")
                try:
                    c_idx = int(raw_chunk) if raw_chunk is not None else 0
                except (ValueError, TypeError):
                    c_idx = 0

                results.append({
                    "id": str(r.get("id")),
                    "document_id": d_id,
                    "doc_id": d_id,
                    "source_file": c_name,
                    "contract_name": c_name,
                    "chunk_index": c_idx,
                    "chunk_id": c_idx,
                    "text": payload.get("text", ""),
                    "department": payload.get("department", ""),
                    "source": payload.get("source") or col,
                    "payload": payload,
                    "score": 0.95,
                })

            results.sort(key=lambda x: x["chunk_index"])
            return results
        except Exception as e:
            print(f"[Qdrant] get_document_chunks error: {e}")
            return []

    def vector_search(
        self,
        query: str,
        collection_name: str = None,
        limit: int = 10,
        query_filter: Optional[Dict[str, Any]] = None,
        entity_type: Optional[Any] = None,
        table: Optional[str] = None,
        *,
        acl_filter: Optional[Any] = None,
    ) -> List[Dict[str, Any]]:
        """
        Semantic vector search using SentenceTransformer embedding.
        Falls back to keyword search if model is unavailable.
        Supports Qdrant payload filtering by entity_type (single or list) or table or custom query_filter.
        Integrates ACL filtering for departmental isolation and sensitive classification defense.
        """
        if not self._connected and not self.connect():
            return []
        col = collection_name or self._collection
        if not col or not query.strip():
            return []

        # Build filter if entity_type or table is provided
        effective_filter = query_filter
        if (entity_type or table) and not effective_filter:
            must_conditions = []
            if entity_type:
                if isinstance(entity_type, list):
                    must_conditions.append({"key": "entity_type", "match": {"any": entity_type}})
                else:
                    must_conditions.append({"key": "entity_type", "match": {"value": str(entity_type)}})
            if table:
                must_conditions.append({"key": "table", "match": {"value": str(table)}})
            effective_filter = {"must": must_conditions}

        # Inject ACL filter if provided
        if acl_filter and getattr(acl_filter, "qdrant_filter", None):
            if effective_filter:
                effective_filter = {"must": [effective_filter, acl_filter.qdrant_filter]}
            else:
                effective_filter = acl_filter.qdrant_filter

        # PR1 Layer-1 Server-Side Retrieval Guard: mandatory is_active = True
        effective_filter = validate_and_inject_layer1_guard(effective_filter, col)

        col_info = self.get_collection_info(col)
        target_dim = col_info.get("vector_size") or 768

        query_vec = None
        if target_dim == 768:
            try:
                import urllib.request
                import json
                req_ollama = urllib.request.Request(
                    "http://localhost:11434/api/embeddings",
                    data=json.dumps({"model": "nomic-embed-text", "prompt": query.strip()}).encode("utf-8"),
                    headers={"Content-Type": "application/json"}
                )
                with urllib.request.urlopen(req_ollama, timeout=5) as r_ol:
                    res_ol = json.loads(r_ol.read().decode("utf-8"))
                    query_vec = res_ol.get("embedding")
            except Exception as e_ol:
                print(f"[Qdrant] Ollama embedding failed: {e_ol}")

        if not query_vec:
            model = get_embed_model()
            if model:
                try:
                    query_vec = model.encode(query.strip()).tolist()
                except Exception:
                    query_vec = None

        if query_vec:
            try:
                import urllib.request
                import json
                url = f"http://{self._host}:{self._port}/collections/{col}/points/search"
                search_payload = {
                    "vector": query_vec,
                    "limit": limit,
                    "with_payload": True,
                    "with_vector": False
                }
                if effective_filter:
                    search_payload["filter"] = effective_filter

                req_data = json.dumps(search_payload).encode("utf-8")
                req = urllib.request.Request(
                    url,
                    data=req_data,
                    headers={"Content-Type": "application/json"}
                )
                with urllib.request.urlopen(req, timeout=6) as response:
                    res_json = json.loads(response.read().decode("utf-8"))
                    hits = res_json.get("result", [])
                    results = []
                    for h in hits:
                        payload = h.get("payload") or {}
                        if acl_filter and not acl_filter.matches_payload(payload):
                            continue
                        h_id = str(h.get("id"))
                        doc_id_val = payload.get("document_id") or payload.get("doc_id") or payload.get("contract_id") or h_id
                        file_val = payload.get("source_file") or payload.get("contract_name") or payload.get("name") or "Document"
                        chunk_idx_val = payload.get("chunk_index") if payload.get("chunk_index") is not None else payload.get("chunk_id")
                        results.append({
                            "id": h_id,
                            "score": round(float(h.get("score", 0)), 4),
                            "document_id": doc_id_val,
                            "doc_id": doc_id_val,
                            "source_file": file_val,
                            "contract_name": file_val,
                            "chunk_index": chunk_idx_val,
                            "chunk_id": chunk_idx_val,
                            "text": payload.get("text") or payload.get("searchable_text", ""),
                            "department": payload.get("department") or "",
                            "source": payload.get("source") or col,
                            "payload": payload,
                            "collection": col,
                        })
                    return results
            except Exception as e:
                print(f"[Qdrant] vector_search error, falling back to text search: {e}")

        # Fallback to text search
        return self.search_by_text(query, col, limit, acl_filter=acl_filter)

    def search_by_text(
        self,
        query: str,
        collection_name: str = None,
        limit: int = 10,
        *,
        acl_filter: Optional[Any] = None,
    ) -> List[Dict[str, Any]]:
        """Keyword text search across payloads with ACL isolation."""
        if not self._connected and not self.connect():
            return []
        col = collection_name or self._collection
        if not col:
            return []
        try:
            results, _ = self._client.scroll(
                collection_name=col,
                limit=300,
                with_payload=True,
                with_vectors=False,
            )
            q_lower = query.lower()
            tokens = [w for w in q_lower.split() if len(w) >= 3]
            matched = []
            for r in results:
                payload = r.payload or {}
                if acl_filter and not acl_filter.matches_payload(payload):
                    continue
                # PR1 Layer-1 Candidate Retrieval: exclude points where is_active is explicitly False.
                # Points with is_active=None (legacy) or is_active=True pass to Layer 2 for strict verification.
                if payload.get("is_active") is False:
                    continue
                combined = " ".join(str(v) for v in payload.values()).lower()
                score = 0.0
                if q_lower in combined:
                    score = 1.0
                elif tokens:
                    hit_cnt = sum(1 for t in tokens if t in combined)
                    if hit_cnt > 0:
                        score = round(hit_cnt / len(tokens), 2)
                if score > 0:
                    r_id = str(r.id)
                    doc_id_val = payload.get("document_id") or payload.get("doc_id") or payload.get("contract_id") or r_id
                    file_val = payload.get("source_file") or payload.get("contract_name") or payload.get("name") or "Document"
                    chunk_idx_val = payload.get("chunk_index") if payload.get("chunk_index") is not None else payload.get("chunk_id")
                    matched.append({
                        "id": r_id,
                        "score": score,
                        "document_id": doc_id_val,
                        "doc_id": doc_id_val,
                        "source_file": file_val,
                        "contract_name": file_val,
                        "chunk_index": chunk_idx_val,
                        "chunk_id": chunk_idx_val,
                        "text": payload.get("text", ""),
                        "department": payload.get("department") or "",
                        "source": payload.get("source") or col,
                        "payload": payload,
                        "collection": col,
                    })
            matched.sort(key=lambda x: x["score"], reverse=True)
            return matched[:limit]
        except Exception as e:
            print(f"[Qdrant] search_by_text error: {e}")
            return []

    def get_points_count(self, collection_name: str = None) -> int:
        if not self._connected and not self.connect():
            return 0
        col = collection_name or self._collection
        if not col:
            return 0
        try:
            info = self._client.get_collection(col)
            return getattr(info, "points_count", 0) or 0
        except Exception as e:
            print(f"[Qdrant] get_points_count error: {e}")
            return 0


# Singleton instance
qdrant_client = QdrantClientWrapper()
