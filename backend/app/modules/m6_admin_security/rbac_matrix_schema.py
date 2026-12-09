"""
Pydantic Schemas cho Ma trận Phân quyền Tri thức chi tiết (Granular RBAC) - PB02
"""
import uuid
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator, model_validator


# 5 cột phân quyền: 5 phòng ban kho tài liệu chuẩn
RESOURCE_TYPES = [
    "LEGAL",
    "SALES",
    "ACCOUNTING_PROCUREMENT",
    "IT",
    "RND",
]
VALID_ROLE_CODES = {"ADMIN", "EXECUTIVE", "DEPARTMENT_MANAGER", "STANDARD_USER"}
VALID_DEPT_CODES = {"ALL", "LEGAL", "SALES", "ACCOUNTING_PROCUREMENT", "IT", "RND"}
VALID_DATA_SCOPES = {"NONE", "OWN_DEPARTMENT", "ALL_DEPARTMENTS"}

# Danh sách 4 vai trò chuẩn của dự án và 5 phòng ban
ROLES = [
    {"code": "ADMIN", "name": "Admin hệ thống (SecOps / IT)", "badge": "warning"},
    {"code": "EXECUTIVE", "name": "Ban lãnh đạo (Executive Director)", "badge": "danger"},
    {"code": "DEPARTMENT_MANAGER", "name": "Trưởng phòng (Department Manager)", "badge": "success"},
    {"code": "STANDARD_USER", "name": "Chuyên viên (Standard User)", "badge": "info"},
]

DEPARTMENTS = [
    {"code": "ALL", "name": "Toàn công ty (Tất cả)"},
    {"code": "LEGAL", "name": "Pháp chế (Legal)"},
    {"code": "SALES", "name": "Kinh doanh (Sales)"},
    {"code": "ACCOUNTING_PROCUREMENT", "name": "Kế toán / Thu mua"},
    {"code": "IT", "name": "Công nghệ / IT"},
    {"code": "RND", "name": "R&D"},
]


class PolicyItemOut(BaseModel):
    id: uuid.UUID
    role_code: str
    department_code: str
    resource_type: str
    can_query: bool
    can_view_citation: bool
    can_edit: bool
    can_upload: bool = False
    can_view_sensitive: bool
    data_scope: str
    updated_by: Optional[uuid.UUID] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class PolicyCellUpdate(BaseModel):
    id: Optional[uuid.UUID] = None
    role_code: str
    department_code: str = "ALL"
    resource_type: str
    can_query: bool = False
    can_view_citation: bool = False
    can_edit: bool = False
    can_upload: bool = False
    can_view_sensitive: bool = False
    data_scope: str = "NONE"

    @field_validator("role_code")
    @classmethod
    def _val_role(cls, v: str) -> str:
        val = (v or "").strip().upper()
        if val not in VALID_ROLE_CODES:
            raise ValueError(f"role_code không hợp lệ: {v}")
        return val

    @field_validator("department_code")
    @classmethod
    def _val_dept(cls, v: str) -> str:
        val = (v or "ALL").strip().upper()
        if val not in VALID_DEPT_CODES:
            raise ValueError(f"department_code không hợp lệ: {v}")
        return val

    @field_validator("resource_type")
    @classmethod
    def _val_res(cls, v: str) -> str:
        val = (v or "").strip().upper()
        if val not in RESOURCE_TYPES:
            raise ValueError(f"resource_type không hợp lệ: {v}")
        return val

    @field_validator("data_scope")
    @classmethod
    def _val_scope(cls, v: str) -> str:
        val = (v or "NONE").strip().upper()
        if val not in VALID_DATA_SCOPES:
            raise ValueError(f"data_scope không hợp lệ: {v}")
        return val

    @model_validator(mode="after")
    def _enforce_parent_child(self):
        # Parent-child invariant: disabling department access clears all child flags
        if not self.can_query:
            self.can_view_citation = False
            self.can_edit = False
            self.can_upload = False
            self.can_view_sensitive = False
            self.data_scope = "NONE"
        elif self.data_scope == "NONE":
            self.data_scope = "ALL_DEPARTMENTS" if self.role_code in ("ADMIN", "EXECUTIVE") else "OWN_DEPARTMENT"
        return self


class BulkPolicyUpdateRequest(BaseModel):
    policies: List[PolicyCellUpdate]


class MatrixMetadataOut(BaseModel):
    resource_types: List[str] = RESOURCE_TYPES
    roles: List[dict] = ROLES
    departments: List[dict] = DEPARTMENTS


class RbacMatrixResponse(BaseModel):
    metadata: MatrixMetadataOut
    policies: List[PolicyItemOut]


class UserKnowledgePermissionsResponse(BaseModel):
    user_id: uuid.UUID
    role_code: str
    department_code: str
    allowed_resources: List[str]
    can_view_sensitive: bool
    data_scope: str
    permissions_by_resource: dict
