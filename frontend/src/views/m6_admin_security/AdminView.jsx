import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ShieldCheck, Users, ClipboardList, UserPlus,
  AlertTriangle,
  Lock, Unlock, KeyRound, Trash2, RefreshCw, Sliders, Clock
} from "lucide-react";
import GranularRbacMatrix from "./GranularRbacMatrix";
import PendingApprovalsPanel from "./PendingApprovalsPanel";
import { Server } from "lucide-react";
import WorkstationsPanel from "../m1_data_sync/pb56_workstations/WorkstationsPanel";
import { fetchPb56Status } from "../m1_data_sync/pb56_workstations/workstationsApi";
import {
  PageHeader, Tabs, Badge, Button, SearchInput, Card, Alert
} from "../../components/ui";
import {
  ROLE_OPTIONS,
  RESOURCE_TYPES,
  canonicalRole,
  getSessionIdentity,
  fetchAdminUsers,
  createAdminUser,
  changeAdminUserRole,
  changeAdminUserDepartment,
  DEPARTMENT_OPTIONS,
  lockAdminUser,
  unlockAdminUser,
  resetAdminUserPassword,
  deleteAdminUser,
  fetchAuditLogs,
  fetchUploadApprovals,
} from "./adminApi";

const ACTION_VARIANT = {
  USER_CREATE: "success", USER_DELETE: "danger",
  ROLE_CHANGE: "warning", USER_LOCK: "danger", USER_UNLOCK: "success",
  PASSWORD_RESET: "info", LOGIN: "info", LOGIN_FAIL: "danger",
  PERM_CHANGE: "info",
};



const SYSTEM_USER_LABELS = {
  "Administrator": { vi: "Quản trị viên", en: "Administrator" },
  "Executive (Lãnh đạo)": { vi: "Lãnh đạo", en: "Executive" },
  "Manager (Quản lý)": { vi: "Quản lý", en: "Manager" },
  "Operations (Nhân viên nghiệp vụ)": { vi: "Nhân viên nghiệp vụ", en: "Operations" },
};

function formatUserDisplayName(u, isVi) {
  const raw = u?.full_name || u?.username || "—";
  const mapped = SYSTEM_USER_LABELS[raw];
  if (mapped) return isVi ? mapped.vi : mapped.en;
  return raw;
}

function ForbiddenBanner({ message, title = "Truy cập bị từ chối" }) {
  return (
    <Alert variant="danger" title={title}>
      {message || "Chỉ Admin hệ thống mới có quyền"}
    </Alert>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 200,
      background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center"
    }}>
      <div style={{
        background: "var(--surface)", border: "1px solid var(--border-strong)",
        borderRadius: "var(--r-lg)", padding: "28px 32px", width: 420, maxWidth: "90vw",
        boxShadow: "var(--shadow-xl)", animation: "modalEnter 0.2s cubic-bezier(0.16,1,0.3,1)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <span style={{ fontWeight: 700, fontSize: 16, color: "var(--text-1)" }}>{title}</span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-4)", fontSize: 20 }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function AdminView({ onNavigate, t = {}, lang = "vi" }) {
  const isVi = lang === "vi";
  const session = getSessionIdentity();
  const [activeTab, setActiveTab] = useState("roles");
  const [toastMsg, setToastMsg] = useState("");
  const [toastType, setToastType] = useState("ok");

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersForbidden, setUsersForbidden] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showLockConfirm, setShowLockConfirm] = useState(null);
  const [showResetModal, setShowResetModal] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [addForm, setAddForm] = useState({ email: "", password: "", full_name: "", role: "standard", department_code: "SALES" });
  const [resetPwd, setResetPwd] = useState("");
  const [resetPwdConfirm, setResetPwdConfirm] = useState("");
  const [resetPwdError, setResetPwdError] = useState("");

  const [auditLogs, setAuditLogs] = useState([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditForbidden, setAuditForbidden] = useState("");
  const [auditSearch, setAuditSearch] = useState("");
  const [auditResourceType, setAuditResourceType] = useState("");


  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [isPb56Enabled, setIsPb56Enabled] = useState(false);
  const [llmopsData, setLlmopsData] = useState(null);
  const [llmopsLoading, setLlmopsLoading] = useState(false);

  const loadLlmops = useCallback(async () => {
    setLlmopsLoading(true);
    try {
      const defaultHost = typeof window !== "undefined" && window.location?.hostname ? window.location.hostname : "127.0.0.1";
      const apiOrigin = ((typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE) || `http://${defaultHost}:5000`).replace(/\/+$/, "");
      const res = await fetch(`${apiOrigin}/api/llmops`, {
        credentials: "include",
      });
      if (res.ok) {
        const json = await res.json();
        setLlmopsData(json.data || json);
      }
    } catch {
      // ignore transient telemetry errors
    } finally {
      setLlmopsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "llmops") loadLlmops();
  }, [activeTab, loadLlmops]);

  useEffect(() => {
    fetchPb56Status()
      .then((res) => {
        if (res && res.enabled !== undefined) setIsPb56Enabled(Boolean(res.enabled));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchUploadApprovals()
      .then((res) => {
        if (res && res.success) {
          setPendingApprovalsCount(res.pending_count || 0);
        }
      })
      .catch(() => {});
  }, []);

  const showToast = useCallback((msg, type = "ok") => {
    setToastMsg(msg); setToastType(type);
    setTimeout(() => setToastMsg(""), 3500);
  }, []);

  const errorText = (err) => {
    if (err.status === 409) return `409 ${err.message}`;
    if (err.status === 403) return `403 ${err.message}`;
    return err.message || "Có lỗi xảy ra";
  };

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersForbidden("");
    try {
      const data = await fetchAdminUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      setUsers([]);
      if (e.status === 403) setUsersForbidden(e.message || "Chỉ Admin hệ thống mới có quyền");
      else if (e.status === 401) setUsersForbidden("Phiên đăng nhập đã hết hạn hoặc token không hợp lệ. Vui lòng đăng xuất và đăng nhập lại bằng tài khoản Admin (admin / 123456).");
      else showToast(errorText(e), "err");
    } finally {
      setUsersLoading(false);
    }
  }, [showToast]);

  const loadAudit = useCallback(async () => {
    setAuditLoading(true);
    setAuditForbidden("");
    try {
      const data = await fetchAuditLogs({
        actor: auditSearch,
        resourceType: auditResourceType,
      });
      setAuditLogs(data.items || []);
      setAuditTotal(data.total || 0);
    } catch (e) {
      setAuditLogs([]);
      if (e.status === 403) setAuditForbidden(e.message || "Chỉ Admin hệ thống mới có quyền");
      else if (e.status === 401) setAuditForbidden("Phiên đăng nhập đã hết hạn hoặc token không hợp lệ. Vui lòng đăng xuất và đăng nhập lại bằng tài khoản Admin (admin / 123456).");
      else showToast(errorText(e), "err");
    } finally {
      setAuditLoading(false);
    }
  }, [auditSearch, auditResourceType, showToast]);

  useEffect(() => { if (activeTab === "roles") loadUsers(); }, [activeTab, loadUsers]);
  useEffect(() => { if (activeTab === "audit") loadAudit(); }, [activeTab, loadAudit]);

  const handleAddUser = async () => {
    try {
      await createAdminUser(addForm);
      showToast("Đã tạo tài khoản");
      setShowAddModal(false);
      setAddForm({ email: "", password: "", full_name: "", role: "standard", department_code: "SALES" });
      loadUsers();
    } catch (e) {
      showToast(errorText(e), "err");
    }
  };

  const handleRoleChange = async (user, newRole) => {
    try {
      await changeAdminUserRole(user.user_id, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.user_id === user.user_id ? { ...u, role: newRole } : u))
      );
      showToast("Đã đổi vai trò");
      await loadUsers();
    } catch (e) {
      showToast(errorText(e), "err");
    }
  };


  const handleDepartmentChange = async (user, newDeptCode) => {
    try {
      const deptObj = DEPARTMENT_OPTIONS.find((d) => d.value === newDeptCode);
      await changeAdminUserDepartment(user.user_id, newDeptCode, deptObj?.id);
      setUsers((prev) =>
        prev.map((u) =>
          u.user_id === user.user_id
            ? {
                ...u,
                department_code: newDeptCode,
                department_name: deptObj?.label || newDeptCode,
                department_id: deptObj?.id || u.department_id,
              }
            : u
        )
      );
      showToast("Đã cập nhật phòng ban");
      await loadUsers();
    } catch (e) {
      showToast(errorText(e), "err");
    }
  };

  const handleLock = (user) => {
    setShowLockConfirm(user);
  };

  const confirmLock = async () => {
    if (!showLockConfirm) return;
    try {
      await lockAdminUser(showLockConfirm.user_id);
      showToast("Đã khóa tài khoản");
      setShowLockConfirm(null);
      loadUsers();
    } catch (e) {
      showToast(errorText(e), "err");
    }
  };

  const handleUnlock = async (user) => {
    try {
      await unlockAdminUser(user.user_id);
      showToast("Đã mở khóa tài khoản");
      loadUsers();
    } catch (e) { showToast(errorText(e), "err"); }
  };

  const formatLastActivity = (dtStr) => {
    if (!dtStr) return "Chưa từng hoạt động";
    try {
      const dt = new Date(dtStr);
      const diffSec = Math.floor((Date.now() - dt.getTime()) / 1000);
      if (diffSec < 60) return "Hoạt động vừa xong";
      if (diffSec < 3600) return `Hoạt động ${Math.floor(diffSec / 60)} phút trước`;
      if (diffSec < 86400) return `Hoạt động ${Math.floor(diffSec / 3600)} giờ trước`;
      const diffDays = Math.floor(diffSec / 86400);
      if (diffDays < 30) return `Hoạt động ${diffDays} ngày trước`;
      return `Hoạt động ngày ${dt.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })}`;
    } catch {
      return "Chưa từng hoạt động";
    }
  };

  const activeAdminCount = useMemo(() => {
    return users.filter(
      (u) =>
        canonicalRole(u.role) === "it_admin" &&
        (u.status || (u.is_active ? "active" : "locked")) === "active"
    ).length;
  }, [users]);

  const filteredUsers = useMemo(() => {
    if (statusFilter === "ALL") return users;
    return users.filter(
      (u) => (u.status || (u.is_active ? "active" : "locked")) === statusFilter
    );
  }, [users, statusFilter]);

  const handleResetPwd = async () => {
    setResetPwdError("");
    const pwdPolicy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;
    if (!pwdPolicy.test(resetPwd)) {
      setResetPwdError("Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.");
      return;
    }
    if (resetPwd !== resetPwdConfirm) {
      setResetPwdError("Xác nhận mật khẩu mới không khớp.");
      return;
    }
    try {
      await resetAdminUserPassword(showResetModal.user_id, resetPwd);
      showToast("Đã đặt lại mật khẩu thành công");
      setShowResetModal(null);
      setResetPwd("");
      setResetPwdConfirm("");
      setResetPwdError("");
    } catch (e) {
      const msg = errorText(e).replace(/^Value error,\s*/i, "");
      setResetPwdError(msg);
      showToast(msg, "err");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteAdminUser(showDeleteConfirm.user_id);
      showToast("Đã xóa tài khoản");
      setShowDeleteConfirm(null);
      loadUsers();
    } catch (e) { showToast(errorText(e), "err"); }
  };

  const adminTabs = [
    { id: "granular_rbac", label: isVi ? "Ma trận Phân quyền Tri thức" : "Granular RBAC Matrix", icon: Sliders },
    {
      id: "upload_approvals",
      label: isVi ? "Phê duyệt Tài liệu" : "Pending Approvals",
      icon: Clock,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined
    },
    { id: "roles", label: isVi ? "Người dùng & Vai trò" : "Users & Role Personas", icon: Users },
    { id: "audit", label: isVi ? "Nhật ký Kiểm toán" : "Audit Trail", icon: ClipboardList },
    { id: "llmops", label: isVi ? "LLMOps & Hiệu năng AI" : "LLMOps & AI Telemetry", icon: Server },
  ];

  return (
    <div style={{ background: "var(--base)", minHeight: "100%", padding: "24px 32px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 1440, margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>

        {toastMsg && (
          <div style={{
            position: "fixed", bottom: 24, right: 24, zIndex: 100,
            background: "var(--surface)", border: `1px solid ${toastType === "err" ? "var(--red)" : "var(--border-strong)"}`,
            borderRadius: "var(--r-md)", padding: "12px 18px", boxShadow: "var(--shadow-xl)",
            display: "flex", alignItems: "center", gap: 10,
            fontSize: 13, fontWeight: 600, color: "var(--text-1)",
            animation: "modalEnter 0.2s cubic-bezier(0.16, 1, 0.3, 1)"
          }}>
            {toastType === "err"
              ? <AlertTriangle size={16} color="var(--red)" />
              : <ShieldCheck size={16} color="var(--green)" />}
            <span>{toastMsg}</span>
          </div>
        )}

        {showAddModal && (
          <Modal title="Thêm người dùng mới" onClose={() => setShowAddModal(false)}>
            {[
              { label: "Email", key: "email", type: "email", placeholder: "test1@graphmind.ai" },
              { label: "Mật khẩu (≥8 ký tự)", key: "password", type: "password", placeholder: "••••••••" },
              { label: "Họ tên (tuỳ chọn)", key: "full_name", type: "text", placeholder: "Nguyễn Văn A" },
            ].map(({ label, key, type, placeholder }) => (
              <div key={key} style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", display: "block", marginBottom: 5 }}>{label}</label>
                <input
                  type={type} placeholder={placeholder} value={addForm[key]}
                  onChange={e => setAddForm(f => ({ ...f, [key]: e.target.value }))}
                  style={{
                    width: "100%", boxSizing: "border-box", padding: "9px 12px",
                    background: "var(--surface-2)", border: "1px solid var(--border)",
                    borderRadius: "var(--r-sm)", color: "var(--text-1)", fontSize: 13, outline: "none"
                  }}
                />
              </div>
            ))}
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", display: "block", marginBottom: 5 }}>Vai trò</label>
              <select
                value={addForm.role}
                onChange={e => setAddForm(f => ({ ...f, role: e.target.value }))}
                style={{
                  width: "100%", padding: "9px 12px", background: "var(--surface-2)",
                  border: "1px solid var(--border)", borderRadius: "var(--r-sm)",
                  color: "var(--text-1)", fontSize: 13
                }}
              >
                {ROLE_OPTIONS.map(({ value, label, labelEn }) => (
                  <option key={value} value={value}>{isVi ? label : (labelEn || label)}</option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", display: "block", marginBottom: 5 }}>
                {isVi ? "Phòng ban" : "Department"}
              </label>
              <select
                value={addForm.department_code || "SALES"}
                onChange={e => setAddForm(f => ({ ...f, department_code: e.target.value }))}
                style={{
                  width: "100%", padding: "9px 12px", background: "var(--surface-2)",
                  border: "1px solid var(--border)", borderRadius: "var(--r-sm)",
                  color: "var(--text-1)", fontSize: 13
                }}
              >
                {DEPARTMENT_OPTIONS.map(({ value, label, labelEn }) => (
                  <option key={value} value={value}>{isVi ? label : (labelEn || label)}</option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Button variant="ghost" size="sm" onClick={() => setShowAddModal(false)}>Hủy</Button>
              <Button variant="primary" size="sm" onClick={handleAddUser}>Tạo tài khoản</Button>
            </div>
          </Modal>
        )}

        {showResetModal && (
          <Modal
            title={`Đặt lại mật khẩu — ${showResetModal.email}`}
            onClose={() => {
              setShowResetModal(null);
              setResetPwd("");
              setResetPwdConfirm("");
              setResetPwdError("");
            }}
          >
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", display: "block", marginBottom: 5 }}>
                Mật khẩu mới (≥ 8 ký tự, hoa, thường, số, ký tự đặc biệt)
              </label>
              <input
                type="password" value={resetPwd} placeholder="Nhập mật khẩu mới..."
                onChange={e => { setResetPwd(e.target.value); setResetPwdError(""); }}
                style={{
                  width: "100%", boxSizing: "border-box", padding: "9px 12px",
                  background: "var(--surface-2)", border: "1px solid var(--border)",
                  borderRadius: "var(--r-sm)", color: "var(--text-1)", fontSize: 13, outline: "none"
                }}
              />
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-3)", display: "block", marginBottom: 5 }}>
                Xác nhận mật khẩu mới
              </label>
              <input
                type="password" value={resetPwdConfirm} placeholder="Nhập lại mật khẩu mới..."
                onChange={e => { setResetPwdConfirm(e.target.value); setResetPwdError(""); }}
                style={{
                  width: "100%", boxSizing: "border-box", padding: "9px 12px",
                  background: "var(--surface-2)", border: "1px solid var(--border)",
                  borderRadius: "var(--r-sm)", color: "var(--text-1)", fontSize: 13, outline: "none"
                }}
              />
            </div>
            {resetPwd && (
              <div style={{ marginBottom: 14, display: "flex", flexWrap: "wrap", gap: "6px 10px" }}>
                {[
                  { ok: resetPwd.length >= 8, text: "≥ 8 ký tự" },
                  { ok: /[A-Z]/.test(resetPwd), text: "Chữ hoa" },
                  { ok: /[a-z]/.test(resetPwd), text: "Chữ thường" },
                  { ok: /\d/.test(resetPwd), text: "Số" },
                  { ok: /[^A-Za-z\d]/.test(resetPwd), text: "Ký tự đặc biệt" },
                ].map(({ ok, text }) => (
                  <span key={text} style={{ fontSize: 11, fontWeight: 600, color: ok ? "#16a34a" : "var(--text-4)" }}>
                    {ok ? "✓" : "○"} {text}
                  </span>
                ))}
              </div>
            )}
            {resetPwdError && (
              <div style={{
                marginBottom: 14, padding: "8px 10px", borderRadius: 6,
                background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626",
                fontSize: 12, fontWeight: 600
              }}>
                {resetPwdError}
              </div>
            )}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Button variant="ghost" size="sm" onClick={() => { setShowResetModal(null); setResetPwd(""); setResetPwdConfirm(""); setResetPwdError(""); }}>Hủy</Button>
              <Button variant="primary" size="sm" onClick={handleResetPwd}>Đặt lại</Button>
            </div>
          </Modal>
        )}

        {showLockConfirm && (
          <Modal title="Xác nhận khóa tài khoản" onClose={() => setShowLockConfirm(null)}>
            <div style={{ marginBottom: 16 }}>
              <p style={{ color: "var(--text-2)", fontSize: 14, marginBottom: 12 }}>
                Người dùng <strong style={{ color: "var(--text-1)" }}>{showLockConfirm.full_name || showLockConfirm.username || showLockConfirm.email}</strong> sẽ bị đăng xuất và không thể đăng nhập.
              </p>
              {canonicalRole(showLockConfirm.role) === "it_admin" && (
                <div style={{
                  padding: "10px 14px",
                  borderRadius: "var(--r-sm)",
                  background: "rgba(239, 68, 68, 0.1)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  color: "var(--red)",
                  fontSize: 13,
                  lineHeight: 1.5,
                  fontWeight: 500,
                  marginBottom: 12
                }}>
                  <strong>CẢNH BÁO NGUY HIỂM:</strong> Bạn đang thực hiện khóa tài khoản Admin hệ thống. Hãy đảm bảo vẫn còn tài khoản quản trị khác hoạt động.
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Button variant="ghost" size="sm" onClick={() => setShowLockConfirm(null)}>Hủy</Button>
              <Button variant="danger" size="sm" onClick={confirmLock}>Xác nhận khóa</Button>
            </div>
          </Modal>
        )}

        {showDeleteConfirm && (
          <Modal title="Xác nhận xóa tài khoản" onClose={() => setShowDeleteConfirm(null)}>
            <p style={{ color: "var(--text-2)", fontSize: 14, marginBottom: 20 }}>
              Bạn có chắc muốn xóa vĩnh viễn tài khoản <strong style={{ color: "var(--text-1)" }}>{showDeleteConfirm.email}</strong>? Hành động này không thể hoàn tác.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Button variant="ghost" size="sm" onClick={() => setShowDeleteConfirm(null)}>Hủy</Button>
              <Button variant="danger" size="sm" onClick={handleDelete}>Xóa tài khoản</Button>
            </div>
          </Modal>
        )}

        <PageHeader
          title={t.admin_title || (isVi ? "Quản trị Hệ thống & Quản trị Tri thức" : "System Administration")}
          breadcrumbs={[
            { label: "GraphMind", href: "#home" },
            { label: isVi ? "Hệ thống" : "System" },
            { label: isVi ? "Quản trị & An ninh" : "Admin & Governance" }
          ]}
          role="SecOps / Admin"
          roleVariant="amber"
        />

        <div style={{
          background: "var(--surface)", border: "1px solid var(--border)",
          borderRadius: "var(--r-lg)", padding: "8px 16px", boxShadow: "var(--shadow-xs)"
        }}>
          <Tabs tabs={adminTabs} activeTab={activeTab} onChange={setActiveTab} variant="pills" />
        </div>

        {activeTab === "granular_rbac" && (
          <GranularRbacMatrix lang={lang} />
        )}

        {activeTab === "upload_approvals" && (
          <PendingApprovalsPanel
            lang={lang}
            showToast={showToast}
            onPendingCountChange={setPendingApprovalsCount}
          />
        )}

        {activeTab === "roles" && (
          <Card
            title={isVi ? "Danh bạ Tài khoản & Phân vai Doanh nghiệp" : "Enterprise Users & Role Personas"}
            icon={Users}
            actions={
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{
                  display: "inline-flex",
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--r-sm)",
                  padding: 2,
                  gap: 2
                }}>
                  {[
                    { id: "ALL", label: isVi ? "Tất cả" : "All" },
                    { id: "active", label: isVi ? "Hoạt động" : "Active" },
                    { id: "locked", label: isVi ? "Đã khóa" : "Locked" },
                  ].map((btn) => {
                    const isSelected = statusFilter === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => setStatusFilter(btn.id)}
                        style={{
                          padding: "4px 10px",
                          borderRadius: "var(--r-xs)",
                          fontSize: 12,
                          fontWeight: isSelected ? 700 : 500,
                          background: isSelected ? "var(--surface)" : "transparent",
                          color: isSelected ? "var(--text-1)" : "var(--text-3)",
                          border: isSelected ? "1px solid var(--border)" : "none",
                          boxShadow: isSelected ? "var(--shadow-xs)" : "none",
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                        }}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>
                <Button variant="ghost" size="sm" icon={RefreshCw} onClick={loadUsers}>
                  {isVi ? "Tải lại" : "Refresh"}
                </Button>
                <Button variant="primary" size="sm" icon={UserPlus} onClick={() => setShowAddModal(true)} disabled={Boolean(usersForbidden)}>
                  {isVi ? "Thêm Người dùng" : "Add User"}
                </Button>
              </div>
            }
          >
            {usersForbidden ? (
              <ForbiddenBanner message={usersForbidden} />
            ) : usersLoading ? (
              <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-4)", fontSize: 13 }}>
                <RefreshCw size={18} style={{ animation: "spin 1s linear infinite", marginBottom: 8 }} />
                <div>Đang tải danh sách người dùng...</div>
              </div>
            ) : (
              <div style={{ overflowX: "auto", margin: "-6px -8px" }}>
                <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
                  <colgroup>
                    <col style={{ width: "23%" }} />
                    <col style={{ width: "19%" }} />
                    <col style={{ width: "17%" }} />
                    <col style={{ width: "10%" }} />
                    <col style={{ width: "31%" }} />
                  </colgroup>
                  <thead>
                    <tr style={{ background: "var(--surface-2)", color: "var(--text-3)", borderBottom: "1px solid var(--border)" }}>
                      {["Người dùng", "Phòng ban", "Vai trò", "Trạng thái", "Thao tác"].map((h) => (
                        <th key={h} style={{ padding: "10px 10px", fontWeight: 700, fontSize: 11, textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const role = canonicalRole(u.role);
                      const isSelf = String(u.user_id) === String(session.userId);
                      const isAdministrator = u.email === "admin@graphmind.ai" || u.username === "admin" || u.full_name === "Administrator";
                      const isLocked = (u.status || (u.is_active ? "active" : "locked")) === "locked";
                      const isSystemAdmin = role === "it_admin";
                      const isLastAdmin = isSystemAdmin && !isLocked && activeAdminCount <= 1;

                      // Online indicator calculation (within 5 minutes AND status === 'active')
                      const lastActivity = u.last_active_at || u.last_login_at;
                      const isOnline = Boolean(
                        !isLocked &&
                        (u.status || (u.is_active ? "active" : "locked")) === "active" &&
                        lastActivity &&
                        (Date.now() - new Date(lastActivity).getTime()) <= 5 * 60 * 1000
                      );

                      return (
                        <tr
                          key={u.user_id}
                          style={{
                            borderBottom: "1px solid var(--border-soft)",
                            opacity: isLocked ? 0.65 : 1,
                            transition: "opacity 0.2s ease",
                          }}
                        >
                          <td style={{ padding: "10px 10px", color: "var(--text-1)", overflow: "hidden" }}>
                            <div style={{ display: "flex", alignItems: "flex-start", gap: 8, minWidth: 0 }}>
                              <span
                                title={isOnline ? "Đang hoạt động" : (lastActivity ? formatLastActivity(lastActivity) : "Chưa từng hoạt động")}
                                style={{
                                  width: 8,
                                  height: 8,
                                  marginTop: 5,
                                  borderRadius: "50%",
                                  background: isOnline ? "#10b981" : "#9ca3af",
                                  boxShadow: isOnline ? "0 0 6px rgba(16, 185, 129, 0.6)" : "none",
                                  flexShrink: 0,
                                }}
                              />
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div
                                  title={formatUserDisplayName(u, isVi)}
                                  style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                                >
                                  {formatUserDisplayName(u, isVi)}
                                </div>
                                <div
                                  title={u.email}
                                  style={{
                                    color: "var(--text-3)",
                                    fontFamily: "var(--f-mono)",
                                    fontSize: 11.5,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {u.email}
                                </div>
                                <div
                                  title={isOnline ? "Đang hoạt động" : (lastActivity ? formatLastActivity(lastActivity) : "Chưa từng hoạt động")}
                                  style={{
                                    fontSize: 10.5,
                                    marginTop: 1,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                    color: isOnline ? "#10b981" : "#9ca3af",
                                    fontWeight: isOnline ? 600 : 400,
                                  }}
                                >
                                  {isOnline ? "Đang hoạt động" : formatLastActivity(lastActivity)}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "10px 10px" }}>
                            <select
                              disabled={isLocked}
                              value={
                                (u.department_code === "FINANCE" ? "ACCOUNTING_PROCUREMENT" : u.department_code) || (
                                  u.department_name && (u.department_name.toLowerCase().includes("giám đốc") || u.department_name.toLowerCase().includes("board") || u.department_name.toLowerCase().includes("executive")) ? "BOARD" :
                                  u.department_name && (u.department_name.toLowerCase().includes("legal") || u.department_name.toLowerCase().includes("pháp chế")) ? "LEGAL" :
                                  u.department_name && (u.department_name.toLowerCase().includes("accounting") || u.department_name.toLowerCase().includes("kế toán") || u.department_name.toLowerCase().includes("thu mua")) ? "ACCOUNTING_PROCUREMENT" :
                                  u.department_name && (u.department_name.toLowerCase().includes("it") || u.department_name.toLowerCase().includes("công nghệ") || u.department_name.toLowerCase().includes("cntt")) ? "IT" :
                                  u.department_name && (u.department_name.toLowerCase().includes("r&d") || u.department_name.toLowerCase().includes("rnd")) ? "RND" :
                                  "SALES"
                                )
                              }
                              onChange={(e) => handleDepartmentChange(u, e.target.value)}
                              style={{
                                width: "100%",
                                maxWidth: "100%",
                                padding: "5px 6px",
                                borderRadius: "var(--r-xs)",
                                fontSize: 12,
                                fontWeight: 600,
                                background: "var(--surface-2)",
                                border: "1px solid var(--border)",
                                color: "var(--text-1)",
                                cursor: isLocked ? "not-allowed" : "pointer",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {DEPARTMENT_OPTIONS.map(({ value, label, labelEn }) => (
                                <option key={value} value={value}>{isVi ? label : (labelEn || label)}</option>
                              ))}
                            </select>
                          </td>
                          <td style={{ padding: "10px 10px" }}>
                            <select
                              disabled={isSelf || isAdministrator}
                              value={role}
                              onChange={(e) => handleRoleChange(u, e.target.value)}
                              title={isSelf ? (isVi ? "Không thể đổi vai trò của chính mình" : "Cannot change your own role") : (isAdministrator ? (isVi ? "Không thể đổi vai trò của Quản trị viên" : "Cannot change Administrator role") : "")}
                              style={{
                                width: "100%",
                                maxWidth: "100%",
                                padding: "5px 6px", borderRadius: "var(--r-xs)", fontSize: 12, fontWeight: 600,
                                background: "var(--surface-2)", border: "1px solid var(--border)",
                                color: "var(--text-1)",
                                cursor: (isSelf || isAdministrator) ? "not-allowed" : "pointer",
                                opacity: (isSelf || isAdministrator) ? 0.5 : 1,
                              }}
                            >
                              {ROLE_OPTIONS.map(({ value, label, labelEn }) => (
                                <option key={value} value={value}>{isVi ? label : (labelEn || label)}</option>
                              ))}
                            </select>
                          </td>
                          <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>
                            <Badge variant={isLocked ? "danger" : "success"} size="sm">
                              {isLocked ? "Đã khóa" : "Hoạt động"}
                            </Badge>
                          </td>
                          <td style={{ padding: "10px 10px" }}>
                            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                              {!isLocked ? (
                                <button
                                  type="button"
                                  title={
                                    isSelf
                                      ? "Không thể tự khóa tài khoản của chính mình"
                                      : isLastAdmin
                                      ? "Không thể khóa Admin hệ thống duy nhất đang hoạt động"
                                      : "Khóa tài khoản"
                                  }
                                  disabled={isSelf || isLastAdmin}
                                  onClick={() => handleLock(u)}
                                  style={{
                                    padding: "4px 7px",
                                    background: "var(--surface-3)",
                                    border: "1px solid var(--border)",
                                    borderRadius: "var(--r-xs)",
                                    cursor: (isSelf || isLastAdmin) ? "not-allowed" : "pointer",
                                    color: (isSelf || isLastAdmin) ? "var(--text-4)" : "var(--red)",
                                    opacity: (isSelf || isLastAdmin) ? 0.5 : 1,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    fontSize: 11,
                                    fontWeight: 600,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  <Lock size={12} /> Khóa
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  title="Mở khóa tài khoản"
                                  onClick={() => handleUnlock(u)}
                                  style={{
                                    padding: "4px 7px",
                                    background: "var(--surface-3)",
                                    border: "1px solid var(--border)",
                                    borderRadius: "var(--r-xs)",
                                    cursor: "pointer",
                                    color: "var(--text-1)",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    fontSize: 11,
                                    fontWeight: 600,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  <Unlock size={12} /> Mở khóa
                                </button>
                              )}
                              <button
                                type="button"
                                title="Đặt lại mật khẩu"
                                onClick={() => setShowResetModal(u)}
                                style={{
                                  padding: "4px 7px",
                                  background: "var(--surface-3)",
                                  border: "1px solid var(--border)",
                                  borderRadius: "var(--r-xs)",
                                  cursor: "pointer",
                                  color: "var(--blue)",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                <KeyRound size={12} /> Đặt lại mật khẩu
                              </button>
                              {!isSelf && !isAdministrator && (
                                <button
                                  type="button"
                                  title="Xóa tài khoản"
                                  onClick={() => setShowDeleteConfirm(u)}
                                  style={{
                                    padding: "4px 7px",
                                    background: "var(--surface-3)",
                                    border: "1px solid var(--border)",
                                    borderRadius: "var(--r-xs)",
                                    cursor: "pointer",
                                    color: "var(--red)",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    fontSize: 11,
                                    fontWeight: 600,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  <Trash2 size={12} /> Xóa
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-4)", fontSize: 13 }}>
                          {statusFilter !== "ALL" ? "Không có người dùng nào phù hợp với bộ lọc." : "Chưa có người dùng nào."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {activeTab === "audit" && (
          <Card
            title={isVi ? "Nhật ký Hoạt động Bất biến" : "Immutable Activity & Security Audit Trail"}
            subtitle={isVi ? "USER_CREATE, ROLE_CHANGE, USER_LOCK, PASSWORD_RESET, USER_DELETE, LOGIN" : "Account and login events"}
            icon={ClipboardList}
            actions={
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <div style={{ width: 220 }}>
                  <SearchInput
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder={isVi ? "Lọc theo tài khoản..." : "Filter by account..."}
                  />
                </div>
                <select
                  value={auditResourceType}
                  onChange={(e) => setAuditResourceType(e.target.value)}
                  style={{
                    padding: "7px 10px", background: "var(--surface-2)", border: "1px solid var(--border)",
                    borderRadius: "var(--r-sm)", color: "var(--text-1)", fontSize: 12
                  }}
                >
                  {RESOURCE_TYPES.map((opt) => (
                    <option key={opt.value || "all"} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <Button variant="ghost" size="sm" icon={RefreshCw} onClick={loadAudit}>
                  Tải lại
                </Button>
              </div>
            }
          >
            {auditForbidden ? (
              <ForbiddenBanner message={auditForbidden} />
            ) : auditLoading ? (
              <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-4)", fontSize: 13 }}>
                <RefreshCw size={18} style={{ animation: "spin 1s linear infinite", marginBottom: 8 }} />
                <div>Đang tải nhật ký...</div>
              </div>
            ) : (
              <>
                <div style={{ marginBottom: 10, fontSize: 12, color: "var(--text-4)" }}>
                  Hiển thị {auditLogs.length} / {auditTotal} dòng
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {auditLogs.map((log) => (
                    <div key={log.audit_id} style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "10px 14px", background: "var(--surface-2)",
                      border: "1px solid var(--border-soft)", borderRadius: "var(--r-md)", fontSize: 12.5
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, flexWrap: "wrap" }}>
                        <Badge variant={ACTION_VARIANT[log.action] || "info"} size="sm">{log.action}</Badge>
                        <Badge variant="neutral" size="sm">{(log.resource_type || "").toUpperCase() || "—"}</Badge>
                        <span style={{ color: "var(--text-2)" }}>{log.detail || "—"}</span>
                      </div>
                      <span style={{ fontFamily: "var(--f-mono)", color: "var(--text-4)", fontSize: 11, flexShrink: 0, marginLeft: 12 }}>
                        {new Date(log.created_at).toLocaleString("vi-VN")}
                      </span>
                    </div>
                  ))}
                  {auditLogs.length === 0 && (
                    <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-4)", fontSize: 13 }}>
                      Không có nhật ký nào phù hợp.
                    </div>
                  )}
                </div>
              </>
            )}
          </Card>
        )}

        {activeTab === "llmops" && (
          <Card
            title={isVi ? "Giám sát LLMOps & Hiệu năng Suy luận Cục bộ (FR12 / US44 / PB66)" : "LLMOps & Local Inference Telemetry (FR12 / US44 / PB66)"}
            action={
              <Button variant="ghost" size="sm" icon={RefreshCw} onClick={loadLlmops}>
                {isVi ? "Tải lại" : "Refresh"}
              </Button>
            }
          >
            {llmopsLoading ? (
              <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-4)", fontSize: 13 }}>
                <RefreshCw size={18} style={{ animation: "spin 1s linear infinite", marginBottom: 8 }} />
                <div>{isVi ? "Đang tải thông số LLMOps..." : "Loading LLMOps telemetry..."}</div>
              </div>
            ) : llmopsData ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
                <div style={{ padding: 14, borderRadius: "var(--r-md)", background: "var(--surface-2)", border: "1px solid var(--border-soft)" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase" }}>
                    {isVi ? "Mô hình cục bộ (Ollama)" : "Local Model (Ollama)"}
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text-1)", marginTop: 6 }}>
                    {llmopsData.model || llmopsData.active_model || "qwen2.5-7b-graphmind"}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--green)", marginTop: 4 }}>
                    {llmopsData.status || "GGUF Q4_K_M · On-Premise"}
                  </div>
                </div>
                <div style={{ padding: 14, borderRadius: "var(--r-md)", background: "var(--surface-2)", border: "1px solid var(--border-soft)" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase" }}>
                    {isVi ? "Tổng truy vấn / Token" : "Total Queries / Tokens"}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text-1)", marginTop: 6 }}>
                    {Number(llmopsData.total_queries ?? llmopsData.queries_count ?? 0).toLocaleString()} {isVi ? "truy vấn" : "queries"}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>
                    {Number(llmopsData.total_tokens ?? llmopsData.tokens_used ?? 0).toLocaleString()} tokens
                  </div>
                </div>
                <div style={{ padding: 14, borderRadius: "var(--r-md)", background: "var(--surface-2)", border: "1px solid var(--border-soft)" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase" }}>
                    {isVi ? "Độ trễ suy luận trung bình" : "Avg Inference Latency"}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "var(--cyan, #0891b2)", marginTop: 6 }}>
                    {llmopsData.avg_latency_ms ? `${Number(llmopsData.avg_latency_ms).toFixed(0)} ms` : (llmopsData.avg_latency_s ? `${llmopsData.avg_latency_s} s` : "N/A")}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>
                    {isVi ? "Cơ chế Deterministic Fallback: Sẵn sàng" : "Deterministic Fallback: Ready"}
                  </div>
                </div>
                <div style={{ padding: 14, borderRadius: "var(--r-md)", background: "var(--surface-2)", border: "1px solid var(--border-soft)" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-4)", textTransform: "uppercase" }}>
                    {isVi ? "Chi phí API bên thứ 3" : "3rd-Party API Cost"}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "var(--green)", marginTop: 6 }}>
                    $0.00 / 0 VND
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 4 }}>
                    {isVi ? "100% suy luận nội bộ (Zero-egress)" : "100% local inference (Zero-egress)"}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-4)", fontSize: 13 }}>
                {isVi ? "Chưa có dữ liệu telemetry từ /api/llmops." : "No telemetry data available from /api/llmops."}
              </div>
            )}
          </Card>
        )}

      </div>
    </div>
  );
}
