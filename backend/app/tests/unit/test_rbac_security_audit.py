"""Security audit regression tests for RBAC-ISS-001 through RBAC-ISS-006."""
import uuid
import pytest
from fastapi import HTTPException
from pydantic import ValidationError

from app.core.rbac import ScopeContext, build_acl_filter
from app.db.postgres.models.user import User
from app.modules.m1_data_sync.webhook import _assert_doc_action_permission
from app.modules.m6_admin_security.rbac_matrix_schema import PolicyCellUpdate
from app.api.v1 import graph_editor


def _user(role: str, is_superuser: bool = False) -> User:
    return User(
        user_id=uuid.uuid4(),
        email=f"{role}@graphmind.ai",
        username=role,
        role=role,
        status="active",
        is_active=True,
        is_superuser=is_superuser,
    )


def _scope(role: str, dept: str, allowed_depts: set, allowed_res: set, sensitive_res=None, unrestricted: bool = False) -> ScopeContext:
    return ScopeContext(
        user=_user(role, is_superuser=unrestricted),
        role=role,
        is_unrestricted=unrestricted,
        department_name=dept,
        canonical_dept=dept,
        allowed_depts=allowed_depts,
        allowed_resources=allowed_res,
        sensitive_resources=sensitive_res,
    )


# RBAC-ISS-001: Document write/delete authorization enforcement
def test_doc_action_permission_enforces_matrix_and_role():
    std_ctx = {
        "type": "user",
        "role": "standard",
        "is_admin": False,
        "permissions_by_resource": {
            "SALES": {"can_query": True, "can_edit": True, "can_upload": True},
            "LEGAL": {"can_query": True, "can_edit": False, "can_upload": False},
        },
    }
    # Allowed in own dept
    _assert_doc_action_permission(std_ctx, "sales", "upload")
    _assert_doc_action_permission(std_ctx, "sales", "edit")
    # Standard cannot hard-delete even when can_edit=True
    with pytest.raises(HTTPException) as exc:
        _assert_doc_action_permission(std_ctx, "sales", "delete")
    assert exc.value.status_code == 403
    # Blocked in Legal when can_upload/can_edit=False
    with pytest.raises(HTTPException) as exc:
        _assert_doc_action_permission(std_ctx, "legal", "upload")
    assert exc.value.status_code == 403
    # Blocked in unlisted IT department
    with pytest.raises(HTTPException) as exc:
        _assert_doc_action_permission(std_ctx, "it", "edit")
    assert exc.value.status_code == 403

    # Manager with can_edit in SALES can delete in SALES, blocked in LEGAL
    mgr_ctx = {
        "type": "user",
        "role": "knowledge_manager",
        "is_admin": False,
        "permissions_by_resource": {
            "SALES": {"can_query": True, "can_edit": True, "can_upload": True},
        },
    }
    _assert_doc_action_permission(mgr_ctx, "sales", "delete")
    with pytest.raises(HTTPException):
        _assert_doc_action_permission(mgr_ctx, "legal", "delete")

    # Admin & Agent allowed everywhere
    _assert_doc_action_permission({"type": "agent", "is_admin": True}, "legal", "delete")
    _assert_doc_action_permission({"type": "user", "role": "it_admin", "is_admin": True}, "it", "delete")


# RBAC-ISS-005: PolicyCellUpdate strict enum validation & parent-child invariant
def test_policy_cell_update_validation_and_parent_child_invariant():
    cell = PolicyCellUpdate(
        role_code="standard_user",
        department_code="all",
        resource_type="legal",
        can_query=False,
        can_view_citation=True,
        can_edit=True,
        can_upload=True,
        can_view_sensitive=True,
        data_scope="OWN_DEPARTMENT",
    )
    assert cell.role_code == "STANDARD_USER"
    assert cell.resource_type == "LEGAL"
    assert cell.can_view_citation is False
    assert cell.can_edit is False
    assert cell.can_upload is False
    assert cell.can_view_sensitive is False
    assert cell.data_scope == "NONE"

    with pytest.raises(ValidationError):
        PolicyCellUpdate(role_code="SUPER_HACKER", resource_type="LEGAL")
    with pytest.raises(ValidationError):
        PolicyCellUpdate(role_code="ADMIN", resource_type="INVALID_DEPT")
    with pytest.raises(ValidationError):
        PolicyCellUpdate(role_code="ADMIN", resource_type="LEGAL", data_scope="GOD_MODE")


# RBAC-ISS-006: Graph Editor rejects Executive & cross-department Manager edits
def test_graph_editor_blocks_executive_and_cross_dept_manager(monkeypatch):
    exec_scope = _scope("executive", "executive", {"*"}, {"*"}, unrestricted=True)
    with pytest.raises(HTTPException) as exc:
        graph_editor._require_editor(exec_scope)
    assert exc.value.status_code == 403

    std_scope = _scope("standard", "sales", {"sales"}, {"SALES"})
    with pytest.raises(HTTPException) as exc:
        graph_editor._require_editor(std_scope)
    assert exc.value.status_code == 403

    mgr_scope = _scope("knowledge_manager", "sales", {"sales"}, {"SALES"}, sensitive_res={"SALES"})
    graph_editor._require_editor(mgr_scope)  # allowed role

    # Cross-department Legal node must be blocked for Sales Manager
    monkeypatch.setattr(
        graph_editor.neo4j_client,
        "run_cypher",
        lambda q, p=None, **kw: [
            {"_id": "n-legal-1", "_labels": ["Contract"], "props": {"department": "legal", "classification": "INTERNAL", "name": "NDA.pdf"}}
        ],
    )
    with pytest.raises(HTTPException) as exc:
        graph_editor._assert_entity_in_scope("n-legal-1", mgr_scope)
    assert exc.value.status_code == 403


# RBAC-ISS-004: Per-department sensitive_resources in build_acl_filter
def test_per_dept_sensitive_acl_filter():
    scope = _scope("standard", "sales", {"sales", "legal"}, {"SALES", "LEGAL"}, sensitive_res={"LEGAL"})
    acl = build_acl_filter(scope)
    assert acl.matches_payload({"department": "legal", "classification": "CONFIDENTIAL"}) is True
    assert acl.matches_payload({"department": "sales", "classification": "CONFIDENTIAL"}) is False
    assert acl.matches_payload({"department": "sales", "classification": "INTERNAL"}) is True


def test_risk_alert_resolve_enforces_scope():
    from app.api.v1.dashboard import _assert_can_manage_alert

    sales_std = _scope("standard", "Kinh doanh (Sales)", {"sales"}, {"SALES"})
    # Standard Sales user can manage financial alerts, but cannot resolve legal/contract alerts
    actor, _ = _assert_can_manage_alert("fin-margin-123", sales_std)
    assert actor == "standard"
    with pytest.raises(HTTPException) as exc:
        _assert_can_manage_alert("legal-no-liab-42", sales_std)
    assert exc.value.status_code == 403
    with pytest.raises(HTTPException) as exc:
        _assert_can_manage_alert("contract-exp-42", sales_std)
    assert exc.value.status_code == 403

    # Legal Manager and Executive can manage legal alerts
    legal_mgr = _scope("knowledge_manager", "Pháp chế (Legal)", {"legal"}, {"LEGAL"})
    _assert_can_manage_alert("legal-no-liab-42", legal_mgr)
    exec_scope = _scope("executive", "Ban Giám Đốc", {"*"}, {"*"}, unrestricted=True)
    _assert_can_manage_alert("contract-exp-42", exec_scope)
