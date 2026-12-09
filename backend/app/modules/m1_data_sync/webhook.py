"""
AEGIS Local File Watcher Agent Webhook Endpoint
Module: M1 Data Synchronization (backend/app/modules/m1_data_sync/webhook.py)

Receives automatic file sync requests from AEGIS File Watcher Agent (Dockerized),
routes all operations through the Unified Core Ingestion Pipeline (pipeline.py),
manages Central Document Storage (/data) uploads, and handles realtime SSE push.
"""

import os
import re
import shutil
import logging
import asyncio
import hashlib
import hmac
import tempfile
import subprocess
from typing import Dict, Any, List, Optional
from datetime import datetime

from fastapi import APIRouter, UploadFile, File, Form, Header, HTTPException, Query, status, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

try:
    from app.db.neo4j.client import neo4j_client
    from app.core.departments import resolve_department, get_department_display_name, get_department_key
    from app.modules.m1_data_sync.pipeline import (
        process_document_ingestion,
        process_document_deletion,
        process_document_rename,
        get_watcher_ingested_docs,
        get_watcher_sync_logs,
        get_known_hashes,
        broadcast_watcher_event,
        register_sse_subscriber,
        unregister_sse_subscriber,
        SUPPORTED_EXTENSIONS,
        RestrictedSafeModeRegistry,
        acquire_ingestion_transaction_locks,
        acquire_rename_transaction_locks,
    )
except ImportError:
    from db.neo4j.client import neo4j_client
    from core.departments import resolve_department, get_department_display_name, get_department_key
    from modules.m1_data_sync.pipeline import (
        process_document_ingestion,
        process_document_deletion,
        process_document_rename,
        get_watcher_ingested_docs,
        get_watcher_sync_logs,
        get_known_hashes,
        broadcast_watcher_event,
        register_sse_subscriber,
        unregister_sse_subscriber,
        SUPPORTED_EXTENSIONS,
        RestrictedSafeModeRegistry,
        acquire_ingestion_transaction_locks,
        acquire_rename_transaction_locks,
    )

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/sync", tags=["M1 Data Sync - File Watcher"])

# Expected Agent API Key (configurable via env)
VALID_AGENT_API_KEY = os.getenv("AEGIS_AGENT_API_KEY", "dev-agent-key")

# Canonical Document Storage directory (Docker Named Volume mounted at /data)
DATA_ROOT = os.getenv("GRAPH_MIND_DATA_DIR", "/data")
MAX_UPLOAD_SIZE = 50 * 1024 * 1024  # 50 MB limit

CANONICAL_DEPARTMENTS = ["legal", "sales", "accounting_procurement", "it", "rnd"]


def _verify_agent_key(authorization: Optional[str]) -> None:
    """Verifies that the caller provides the valid agent API key using timing-safe hmac.compare_digest."""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Agent API Key. Configure AEGIS_AGENT_API_KEY."
        )
    auth_clean = authorization.strip()
    expected_bearer = f"Bearer {VALID_AGENT_API_KEY}"
    match_bearer = hmac.compare_digest(auth_clean, expected_bearer)
    match_raw = hmac.compare_digest(auth_clean, VALID_AGENT_API_KEY)
    if not (match_bearer or match_raw):
        logger.warning(f"[Watcher Webhook] Unauthorized request with invalid authorization header")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Agent API Key. Configure AEGIS_AGENT_API_KEY."
        )


def verify_agent_token(authorization: Optional[str] = Header(None, alias="Authorization")) -> None:
    """Verifies that the caller provides the valid agent API key (AEGIS Service Token)."""
    _verify_agent_key(authorization)


async def _verify_doc_action_auth(
    authorization: Optional[str] = Header(None, alias="Authorization"),
    token: Optional[str] = Query(None),
) -> Dict[str, Any]:
    """Requires caller to be a valid active User (JWT Bearer verified in DB + RBAC matrix) or valid Agent (API Key)."""
    auth_val = authorization or (f"Bearer {token}" if token else None)
    if not auth_val:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Yêu cầu đăng nhập hoặc cung cấp API Key để thực hiện thao tác tài liệu."
        )
    auth_clean = auth_val.strip()
    expected_bearer = f"Bearer {VALID_AGENT_API_KEY}"
    if hmac.compare_digest(auth_clean, expected_bearer) or hmac.compare_digest(auth_clean, VALID_AGENT_API_KEY):
        return {"type": "agent", "role": "it_admin", "is_admin": True, "permissions_by_resource": {}}

    raw_token = auth_val[7:] if auth_val.startswith("Bearer ") else auth_val
    try:
        import uuid as _uuid
        from sqlalchemy import select
        from app.core.security import decode_access_token
        from app.db.postgres.database import AsyncSessionLocal
        from app.db.postgres.models.user import User
        from app.modules.m6_admin_security.rbac import canonical_role, is_system_admin
        from app.modules.m6_admin_security.rbac_matrix_service import get_user_knowledge_permissions
        from app.modules.m6_admin_security.session_service import get_active_jti, assert_jti_active
    except ImportError:
        import uuid as _uuid
        from sqlalchemy import select
        from core.security import decode_access_token
        from db.postgres.database import AsyncSessionLocal
        from db.postgres.models.user import User
        from modules.m6_admin_security.rbac import canonical_role, is_system_admin
        from modules.m6_admin_security.rbac_matrix_service import get_user_knowledge_permissions
        from modules.m6_admin_security.session_service import get_active_jti, assert_jti_active

    payload = decode_access_token(raw_token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Phiên làm việc không hợp lệ hoặc đã hết hạn."
        )

    try:
        uid = _uuid.UUID(str(payload["sub"]))
    except (ValueError, TypeError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token subject không hợp lệ.")

    async with AsyncSessionLocal() as db:
        res = await db.execute(select(User).where(User.user_id == uid, User.deleted_at.is_(None)))
        user = res.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Tài khoản không tồn tại trong hệ thống.")
        if not user.is_active or getattr(user, "status", "active") == "locked":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Tài khoản đã bị khóa, liên hệ quản trị viên.")
        token_jti = payload.get("jti")
        if token_jti:
            stored_jti = await get_active_jti(db, uid)
            assert_jti_active(stored_jti, token_jti)
        perms = await get_user_knowledge_permissions(user, db)
        return {
            "type": "user",
            "sub": str(user.user_id),
            "role": canonical_role(user),
            "is_admin": is_system_admin(user),
            "permissions_by_resource": perms.permissions_by_resource,
        }


def _assert_doc_action_permission(auth_ctx: Dict[str, Any], canonical_dept: str, action: str) -> None:
    """Enforces Granular RBAC Matrix (can_upload / can_edit) and Department Scope on document write/delete endpoints."""
    if auth_ctx.get("type") == "agent" or auth_ctx.get("is_admin"):
        return
    try:
        from app.core.rbac import FOLDER_TO_RESOURCE
    except ImportError:
        from core.rbac import FOLDER_TO_RESOURCE
    res_type = FOLDER_TO_RESOURCE.get((canonical_dept or "").strip().lower(), (canonical_dept or "").strip().upper())
    cell = (auth_ctx.get("permissions_by_resource") or {}).get(res_type) or {}
    if not cell.get("can_query"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Truy cập bị từ chối: Vai trò [{auth_ctx.get('role')}] không có quyền thao tác phòng ban [{res_type}] (RBAC).",
        )
    if action == "upload" and not cell.get("can_upload"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Truy cập bị từ chối: Vai trò [{auth_ctx.get('role')}] không có quyền Tải lên (can_upload) ở phòng ban [{res_type}].",
        )
    if action in ("edit", "delete") and not cell.get("can_edit"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Truy cập bị từ chối: Vai trò [{auth_ctx.get('role')}] không có quyền Biên tập (can_edit) ở phòng ban [{res_type}].",
        )
    if action == "delete" and auth_ctx.get("role") not in ("it_admin", "knowledge_manager"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Chỉ Quản trị viên (Admin) hoặc Trưởng phòng có quyền Biên tập mới được xóa tài liệu.",
        )


def _sanitize_filename(filename: str) -> str:
    """Sanitize filename to prevent path traversal and shell injection."""
    base = os.path.basename(filename)
    # Strip any directory separators or null bytes
    clean = re.sub(r'[\\/\0]', '', base).strip()
    # Reject dangerous names
    if not clean or clean in (".", ".."):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tên tệp không hợp lệ hoặc chứa ký tự nguy hiểm (path traversal)."
        )
    return clean


def _resolve_canonical_folder(department: str) -> str:
    """Map department string to one of the 5 canonical folder names in /data."""
    dept_lower = (department or "").lower().strip()
    if any(k in dept_lower for k in ["legal", "pháp chế", "phap che", "phap_che"]):
        return "legal"
    if any(k in dept_lower for k in ["sales", "kinh doanh", "kinh_doanh"]):
        return "sales"
    if any(k in dept_lower for k in ["accounting", "procurement", "kế toán", "ke toan", "thu mua", "thu_mua"]):
        return "accounting_procurement"
    if any(k in dept_lower for k in ["it", "công nghệ", "cong nghe", "tech"]):
        return "it"
    if any(k in dept_lower for k in ["rnd", "r&d", "nghiên cứu"]):
        return "rnd"
    return "sales"


try:
    from app.core.central_storage import (
        save_file_to_storage,
        delete_file_from_storage,
        rename_file_in_storage,
        sanitize_filename,
        resolve_canonical_dept,
        check_document_duplicate,
    )
except ImportError:
    from core.central_storage import (
        save_file_to_storage,
        delete_file_from_storage,
        rename_file_in_storage,
        sanitize_filename,
        resolve_canonical_dept,
        check_document_duplicate,
    )


# ============================================================================
# CENTRAL STORAGE UPLOAD ENDPOINT
# ============================================================================

@router.post("/upload")
async def upload_document_to_central_storage(
    file: UploadFile = File(...),
    department: str = Form("legal"),
    auth_ctx: Dict[str, Any] = Depends(_verify_doc_action_auth),
):
    """
    Central Document Storage Upload Handler:
    1. Validates extension (.pdf, .docx, .xlsx, .csv).
    2. Validates file size (max 50MB).
    3. Prevents path traversal and validates safe filename.
    4. Saves file directly into Central Document Storage (/data/{canonical_dept}/{filename}).
    5. Returns success only after the file has been physically written and verified.
    6. File Watcher detects the CREATE event and triggers the Unified Core Ingestion Pipeline.
    """
    try:
        safe_name = sanitize_filename(file.filename or "uploaded_document")
    except ValueError as val_err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(val_err)
        )

    ext = os.path.splitext(safe_name)[1].lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Định dạng tệp '{ext}' không được hỗ trợ. Chỉ chấp nhận: {', '.join(sorted(SUPPORTED_EXTENSIONS))}"
        )

    # PR1 Streaming Upload Validation (64 KiB chunks, 10 MiB limit for .txt, HTTP 413)
    max_upload_bytes = 10 * 1024 * 1024 if ext == ".txt" else MAX_UPLOAD_SIZE
    chunk_size = 64 * 1024
    chunks = []
    total_size = 0
    while True:
        chunk = await file.read(chunk_size)
        if not chunk:
            break
        total_size += len(chunk)
        if total_size > max_upload_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"Kích thước tệp vượt quá giới hạn cho phép ({max_upload_bytes // (1024*1024)} MB)."
            )
        chunks.append(chunk)
    content_bytes = b"".join(chunks)

    canonical_dept = resolve_canonical_dept(department)
    _assert_doc_action_permission(auth_ctx, canonical_dept, "upload")

    # Kiểm tra trùng lặp tên hoặc nội dung trong kho tài liệu
    is_duplicate, refusal_reason = await check_document_duplicate(
        filename=safe_name,
        content_bytes=content_bytes,
        target_dept=canonical_dept,
    )
    if is_duplicate:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=refusal_reason,
        )

    file_hash = hashlib.sha256(content_bytes).hexdigest()
    storage_path = f"/data/{canonical_dept}/{safe_name}"
    doc_id = f"DOC_{hashlib.sha256(f'{storage_path}:{file_hash}'.encode('utf-8')).hexdigest()[:8].upper()}"

    # Acquire lock before identity verification and hold through physical storage write and ingestion
    with acquire_ingestion_transaction_locks(storage_path, doc_id):
        is_unique, err_msg, _ = RestrictedSafeModeRegistry.verify_unique_target(
            neo4j_client,
            storage_path=storage_path,
            filename=safe_name,
            dept_key=canonical_dept,
            doc_id=doc_id
        )
        if not is_unique:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Restricted Safe Mode: {err_msg}"
            )

        try:
            storage_res = save_file_to_storage(content_bytes, safe_name, canonical_dept)
        except Exception as e:
            logger.error(f"[Upload] Central Storage write failed: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Lỗi ghi tệp vào Central Storage: {str(e)}"
            )

        # Immediately ingest into Qdrant & Neo4j with stable document_id & provenance
        try:
            ingest_res = await asyncio.to_thread(
                process_document_ingestion,
                content_bytes=content_bytes,
                filename=safe_name,
                department=canonical_dept,
                event_type="created",
                allow_skip_known=False
            )
            logger.info(f"[Upload] File '{safe_name}' successfully indexed into Qdrant & Neo4j (doc_id={ingest_res.get('data', {}).get('doc_id')})")
        except Exception as ing_err:
            logger.warning(f"[Upload] Immediate indexing notice for '{safe_name}': {ing_err}")
            ingest_res = {"success": False, "error": str(ing_err)}

        # Invalidate repository inventory cache so subsequent GET reflects it immediately
        try:
            try:
                from app.main import invalidate_inventory_cache
            except ImportError:
                from main import invalidate_inventory_cache
            invalidate_inventory_cache()
        except Exception:
            pass

        logger.info(f"[Upload] File '{safe_name}' successfully committed to {storage_res['storage_path']}")

    return {
        "success": True,
        "fileName": safe_name,
        "department": canonical_dept,
        "storagePath": storage_res["storage_path"],
        "fileHash": file_hash,
        "eventType": "created",
        "sizeBytes": len(content_bytes),
        "data": ingest_res,
        "message": f"Đã lưu tệp '{safe_name}' vào Central Storage ({storage_res['storage_path']}) và lập chỉ mục vào Neo4j & Qdrant."
    }


# ============================================================================
# DOCUMENT MANAGEMENT ACTION ENDPOINTS (RENAME, REPLACE, DELETE)
# ============================================================================

class RenameDocumentRequest(BaseModel):
    old_name: str
    new_name: str
    department: Optional[str] = "legal"


@router.post("/documents/rename")
def api_rename_document(
    payload: RenameDocumentRequest,
    auth_ctx: Dict[str, Any] = Depends(_verify_doc_action_auth),
):
    """
    Rename Document:
    1. Renames file in Central Storage (/data/{dept}/{old_name} -> /data/{dept}/{new_name}).
    2. Updates Qdrant payload without re-embedding.
    3. Updates Neo4j Document node and storagePath.
    4. Broadcasts SSE event.
    5. Invalidates cache.
    """
    try:
        safe_old = sanitize_filename(payload.old_name)
        safe_new = sanitize_filename(payload.new_name)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    dept = resolve_canonical_dept(payload.department)
    _assert_doc_action_permission(auth_ctx, dept, "edit")
    old_path = f"/data/{dept}/{safe_old}"
    new_path = f"/data/{dept}/{safe_new}"

    with acquire_rename_transaction_locks(old_path, new_path, safe_old):
        is_unique, err_msg, _ = RestrictedSafeModeRegistry.verify_unique_target(
            neo4j_client,
            storage_path=old_path,
            filename=safe_old,
            dept_key=dept,
            doc_id=None
        )
        if not is_unique:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Restricted Safe Mode: {err_msg}"
            )

        # Check extension match
        old_ext = os.path.splitext(safe_old)[1].lower()
        new_ext = os.path.splitext(safe_new)[1].lower()
        if not new_ext:
            safe_new += old_ext
        elif new_ext != old_ext:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Phần mở rộng tệp mới ('{new_ext}') phải khớp với phần mở rộng tệp cũ ('{old_ext}')."
            )

        # Rename in storage
        renamed = rename_file_in_storage(safe_old, safe_new, dept)
        if not renamed:
            logger.warning(f"[Rename] Storage rename returned False for {safe_old} -> {safe_new}")

        # Update databases
        res = process_document_rename(safe_old, safe_new, dept)
        if not res.get("success"):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT if res.get("status") in ["conflict", "fenced_out", "rename_fenced_out"] else status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=res.get("error", "Rename operation failed")
            )

        try:
            try:
                from app.main import invalidate_inventory_cache
            except ImportError:
                from main import invalidate_inventory_cache
            invalidate_inventory_cache()
        except Exception:
            pass

        return {
            "success": True,
            "old_name": safe_old,
            "new_name": safe_new,
            "department": dept,
            "storage_path": f"/data/{dept}/{safe_new}",
            "data": res
        }


@router.post("/documents/replace")
async def api_replace_document(
    file: UploadFile = File(...),
    old_name: str = Form(...),
    department: str = Form("legal"),
    auth_ctx: Dict[str, Any] = Depends(_verify_doc_action_auth),
):
    """
    Replace Document:
    1. Overwrites file in Central Storage (/data/{dept}/{old_name}).
    2. Re-ingests file: clears old vectors, extracts new chunks, updates Neo4j.
    3. Broadcasts SSE event.
    4. Invalidates cache.
    """
    try:
        safe_name = sanitize_filename(old_name)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    dept = resolve_canonical_dept(department)
    _assert_doc_action_permission(auth_ctx, dept, "edit")
    ext = os.path.splitext(safe_name)[1].lower()
    max_upload_bytes = 10 * 1024 * 1024 if ext == ".txt" else MAX_UPLOAD_SIZE
    chunk_size = 64 * 1024
    chunks = []
    total_size = 0
    while True:
        chunk = await file.read(chunk_size)
        if not chunk:
            break
        total_size += len(chunk)
        if total_size > max_upload_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"Kích thước tệp vượt quá giới hạn cho phép ({max_upload_bytes // (1024*1024)} MB)."
            )
        chunks.append(chunk)
    content_bytes = b"".join(chunks)

    # Overwrite in Central Storage
    storage_res = save_file_to_storage(content_bytes, safe_name, dept)

    # Force re-ingestion with modified event
    ingest_res = await asyncio.to_thread(
        process_document_ingestion,
        content_bytes=content_bytes,
        filename=safe_name,
        department=dept,
        event_type="modified",
        old_name=safe_name,
        allow_skip_known=False
    )

    try:
        try:
            from app.main import invalidate_inventory_cache
        except ImportError:
            from main import invalidate_inventory_cache
        invalidate_inventory_cache()
    except Exception:
        pass

    return {
        "success": True,
        "filename": safe_name,
        "department": dept,
        "storage_path": storage_res["storage_path"],
        "data": ingest_res
    }


class DeleteDocumentRequest(BaseModel):
    file_name: str
    department: Optional[str] = "legal"


@router.post("/documents/delete")
def api_delete_document(
    payload: DeleteDocumentRequest,
    auth_ctx: Dict[str, Any] = Depends(_verify_doc_action_auth),
):
    """
    Delete Document:
    1. Deletes raw file from Central Storage.
    2. Deletes vectors from Qdrant.
    3. Deletes Document and exclusive Clauses from Neo4j (preserves shared Company/Department).
    4. Broadcasts SSE event.
    5. Invalidates cache.
    """
    try:
        safe_name = sanitize_filename(payload.file_name)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    dept = resolve_canonical_dept(payload.department)
    _assert_doc_action_permission(auth_ctx, dept, "delete")
    storage_path = f"/data/{dept}/{safe_name}"

    with acquire_ingestion_transaction_locks(storage_path, safe_name):
        is_unique, err_msg, doc_node = RestrictedSafeModeRegistry.verify_unique_target(
            neo4j_client,
            storage_path=storage_path,
            filename=safe_name,
            dept_key=dept,
            doc_id=None
        )
        if not is_unique:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Restricted Safe Mode: {err_msg}"
            )

        # Delete from Central Storage
        delete_file_from_storage(safe_name, dept)

        # Delete from databases with force_purge=True
        effective_hash = (doc_node.get("file_hash") or doc_node.get("hash")) if doc_node else None
        del_res = process_document_deletion(
            filename=safe_name,
            department=dept,
            file_hash=effective_hash,
            force_purge=True
        )

        # Force removal from watcher ingested state file and memory
        try:
            import app.modules.m1_data_sync.pipeline as pipe_mod
            pipe_mod._WATCHER_INGESTED_DOCS = [
                d for d in pipe_mod._WATCHER_INGESTED_DOCS
                if d.get("name") != safe_name and d.get("raw_id") != safe_name and d.get("id") != safe_name
            ]
            pipe_mod._save_json(pipe_mod._DOCS_FILE, pipe_mod._WATCHER_INGESTED_DOCS)
        except Exception:
            pass

        try:
            try:
                from app.main import invalidate_inventory_cache
            except ImportError:
                from main import invalidate_inventory_cache
            invalidate_inventory_cache()
        except Exception:
            pass

        return {
            "success": True,
            "filename": safe_name,
            "department": dept,
            "data": del_res
        }


# ============================================================================
# FILE WATCHER WEBHOOK ENDPOINTS
# ============================================================================

@router.post("/file-watcher")
async def ingest_file_from_watcher(
    file: UploadFile = File(...),
    file_hash: Optional[str] = Form(None),
    department: str = Form("sales"),
    file_name: Optional[str] = Form(None),
    event_type: str = Form("created"),
    agent_auth: None = Depends(verify_agent_token),
):
    """
    Webhook endpoint invoked by AEGIS File Watcher Daemon when file is created or modified.
    Executes the Unified Core Ingestion Pipeline:
    - SHA-256 Idempotency Check
    - Multi-format extraction (.pdf, .docx, .xlsx, .csv)
    - Sliding-window chunking
    - Qdrant Vector Upsert (deterministic IDs)
    - Neo4j Graph MERGE (Document, Company, Clause)
    - Realtime SSE broadcast
    """
    actual_name = file_name or file.filename or "unknown_file"
    actual_name = _sanitize_filename(actual_name)
    ext = os.path.splitext(actual_name)[1].lower()

    max_upload_bytes = 10 * 1024 * 1024 if ext == ".txt" else MAX_UPLOAD_SIZE
    chunk_size = 64 * 1024
    chunks = []
    total_size = 0
    while True:
        chunk = await file.read(chunk_size)
        if not chunk:
            break
        total_size += len(chunk)
        if total_size > max_upload_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"Kích thước tệp vượt quá giới hạn cho phép ({max_upload_bytes // (1024*1024)} MB)."
            )
        chunks.append(chunk)
    content_bytes = b"".join(chunks)

    result = await asyncio.to_thread(
        process_document_ingestion,
        content_bytes=content_bytes,
        filename=actual_name,
        department=department,
        event_type=event_type,
        allow_skip_known=True
    )

    # Invalidate cache if available
    try:
        try:
            from app.main import invalidate_cuad_cache
        except ImportError:
            from main import invalidate_cuad_cache
        invalidate_cuad_cache()
    except Exception:
        pass

    return result


class DeleteEventPayload(BaseModel):
    file_name: str
    file_hash: Optional[str] = None
    department: str = "sales"
    authorization: Optional[str] = None


@router.post("/file-watcher/deleted")
def handle_file_deleted(payload: DeleteEventPayload, agent_auth: None = Depends(verify_agent_token)):
    """
    Invoked by AEGIS File Watcher when a monitored file is deleted from Central Storage.
    Removes Qdrant vectors and owned Document/Clause nodes in Neo4j while strictly
    preserving shared Company, Department, Customer nodes.
    """
    safe_name = _sanitize_filename(payload.file_name)
    dept = resolve_canonical_dept(payload.department)
    storage_path = f"/data/{dept}/{safe_name}"

    with acquire_ingestion_transaction_locks(storage_path, safe_name):
        is_unique, err_msg, _ = RestrictedSafeModeRegistry.verify_unique_target(
            neo4j_client,
            storage_path=storage_path,
            filename=safe_name,
            dept_key=dept,
            doc_id=None
        )
        if not is_unique:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Restricted Safe Mode: {err_msg}"
            )

        result = process_document_deletion(
            filename=safe_name,
            department=dept,
            file_hash=payload.file_hash
        )

        try:
            try:
                from app.main import invalidate_cuad_cache
            except ImportError:
                from main import invalidate_cuad_cache
            invalidate_cuad_cache()
        except Exception:
            pass

        return result


class RenameEventPayload(BaseModel):
    old_name: str
    new_name: str
    department: str = "sales"
    authorization: Optional[str] = None


@router.post("/file-watcher/renamed")
def handle_file_renamed(payload: RenameEventPayload, agent_auth: None = Depends(verify_agent_token)):
    """
    Invoked by AEGIS File Watcher when a file is renamed or moved within Central Storage.
    Updates metadata in Qdrant & Neo4j without re-embedding to preserve doc_id and vector integrity.
    """
    old_name = _sanitize_filename(payload.old_name)
    new_name = _sanitize_filename(payload.new_name)
    dept = resolve_canonical_dept(payload.department)
    old_path = f"/data/{dept}/{old_name}"
    new_path = f"/data/{dept}/{new_name}"

    with acquire_rename_transaction_locks(old_path, new_path, old_name):
        is_unique, err_msg, _ = RestrictedSafeModeRegistry.verify_unique_target(
            neo4j_client,
            storage_path=old_path,
            filename=old_name,
            dept_key=dept,
            doc_id=None
        )
        if not is_unique:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Restricted Safe Mode: {err_msg}"
            )

        result = process_document_rename(
            old_name=old_name,
            new_name=new_name,
            department=dept
        )

        try:
            try:
                from app.main import invalidate_cuad_cache
            except ImportError:
                from main import invalidate_cuad_cache
            invalidate_cuad_cache()
        except Exception:
            pass

        return result


@router.get("/file-watcher/status")
def get_watcher_sync_status(auth: Dict[str, Any] = Depends(_verify_doc_action_auth)):
    """Returns live telemetry and recent ingestion events from AEGIS Local Agents."""
    logs = get_watcher_sync_logs()
    return {
        "success": True,
        "agent": "AEGIS Central File Watcher Daemon",
        "active_endpoint": "/api/v1/sync/file-watcher",
        "supported_extensions": sorted(list(SUPPORTED_EXTENSIONS)),
        "total_events_logged": len(logs),
        "recent_syncs": logs[:10]
    }


def _verify_watcher_jwt(
    authorization: Optional[str] = Header(default=None),
    token: Optional[str] = Query(default=None),
):
    """Require valid Bearer JWT (header or ?token= for SSE EventSource) per NFR-02."""
    raw = None
    if authorization and authorization.lower().startswith("bearer "):
        raw = authorization.split(" ", 1)[1].strip()
    elif token:
        raw = token.strip()
    if not raw:
        raise HTTPException(status_code=401, detail="Yêu cầu xác thực JWT.")
    from app.core.security import decode_access_token
    payload = decode_access_token(raw)
    if not payload or "sub" not in payload:
        raise HTTPException(status_code=401, detail="Token không hợp lệ hoặc đã hết hạn.")
    return payload


@router.get("/file-watcher/events")
def get_all_watcher_events(limit: int = 50, auth: Dict[str, Any] = Depends(_verify_doc_action_auth)):
    """Returns event log for Notification Center."""
    logs = get_watcher_sync_logs()
    return {
        "success": True,
        "events": logs[:limit],
        "total": len(logs)
    }


@router.get("/file-watcher/latest")
def get_latest_watcher_event(auth: Dict[str, Any] = Depends(_verify_doc_action_auth)):
    """Returns the single most recent event."""
    logs = get_watcher_sync_logs()
    latest = logs[0] if logs else None
    return {
        "success": True,
        "latest": latest,
        "total": len(logs)
    }


@router.get("/file-watcher/known-hashes")
def get_known_hashes_endpoint(agent_auth: None = Depends(verify_agent_token)):
    """
    Returns list of all file SHA-256 hashes already indexed in GraphMind.
    Enables AEGIS File Watcher Initial Sync to skip already-indexed files idempotently.
    """
    hashes = get_known_hashes()
    return {
        "success": True,
        "count": len(hashes),
        "hashes": list(hashes)
    }


@router.get("/file-watcher/stream")
async def stream_watcher_events(auth: Dict[str, Any] = Depends(_verify_doc_action_auth)):
    """
    Server-Sent Events (SSE) live push stream for instant 0ms notification in frontend.
    Dispatches created, modified, deleted, renamed events in realtime.
    """
    q: asyncio.Queue = asyncio.Queue()
    register_sse_subscriber(q)

    async def _gen():
        try:
            yield ": connected\n\n"
            while True:
                data = await q.get()
                yield data
        except asyncio.CancelledError:
            pass
        finally:
            unregister_sse_subscriber(q)

    return StreamingResponse(
        _gen(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


class TestEventPayload(BaseModel):
    fileName: str = "Demo_HopDong.pdf"
    department: str = "Pháp chế"
    sizeBytes: int = 204800
    chunksCount: int = 8
    entitiesExtracted: int = 5
    eventType: str = "created"


@router.post("/file-watcher/test-event")
def inject_test_event(payload: TestEventPayload, auth: Dict[str, Any] = Depends(_verify_doc_action_auth)):
    """Dev/demo helper: inject a fake ingestion event to test frontend SSE ticker."""
    now_dt = datetime.now()
    import hashlib as _hl, time as _t
    fake_hash = _hl.sha256(f"{payload.fileName}{_t.time()}".encode()).hexdigest()

    dept_def = resolve_department(payload.department)
    dept_name = dept_def["displayName"]
    dept_key = dept_def["key"]

    entry = {
        "id": f"evt_{int(now_dt.timestamp() * 1000)}",
        "eventType": payload.eventType,
        "fileName": payload.fileName,
        "docId": f"DOC_{fake_hash[:8].upper()}",
        "fileHash": fake_hash,
        "department": dept_name,
        "deptKey": dept_key,
        "sizeBytes": payload.sizeBytes,
        "chunksCount": payload.chunksCount,
        "entitiesExtracted": payload.entitiesExtracted,
        "qdrantIndexed": False,
        "neo4jSynced": False,
        "timestamp": now_dt.isoformat(),
        "formattedTime": now_dt.strftime("%d/%m/%Y %H:%M"),
        "status": payload.eventType,
        "summary": f"{'Đã thêm' if payload.eventType == 'created' else 'Đã cập nhật'} {payload.fileName} ({dept_name})"
    }

    broadcast_watcher_event(entry)
    return {"success": True, "injected": entry}
