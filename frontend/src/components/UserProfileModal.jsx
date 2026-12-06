import React, { useState, useEffect } from "react";
import { ENTERPRISE_ROLES } from "../data/roles";
import { API_ORIGIN } from "../services/api";

const LIVE_NOTIF_KEY = "graphmind_live_notif";

export default function UserProfileModal({
  isOpen,
  onClose,
  currentUser,
  lang,
  theme,
  onThemeChange,
  onLangChange,
  onNavigate,
  defaultTab = "profile",
}) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [liveNotifEnabled, setLiveNotifEnabled] = useState(() => {
    try {
      return localStorage.getItem(LIVE_NOTIF_KEY) !== "false";
    } catch {
      return true;
    }
  });
  const [showPwdForm, setShowPwdForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");
  const isVi = lang === "vi";

  useEffect(() => {
    if (isOpen) {
      setActiveTab(defaultTab);
      setPwdError("");
      setPwdSuccess("");
    }
  }, [isOpen, defaultTab]);

  const handleToggleLiveNotif = () => {
    setLiveNotifEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(LIVE_NOTIF_KEY, next ? "true" : "false");
      } catch {}
      return next;
    });
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdError("");
    setPwdSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwdError(isVi ? "Vui lòng điền đầy đủ các trường mật khẩu." : "Please fill in all password fields.");
      return;
    }
    const pwdPolicy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;
    if (!pwdPolicy.test(newPassword)) {
      setPwdError(
        isVi
          ? "Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt."
          : "Password must be at least 8 characters and include uppercase, lowercase, number, and special character."
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError(isVi ? "Xác nhận mật khẩu mới không khớp." : "New password confirmation does not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setPwdError(isVi ? "Mật khẩu mới phải khác mật khẩu hiện tại." : "New password must differ from current password.");
      return;
    }

    setPwdLoading(true);
    try {
      const res = await fetch(`${API_ORIGIN}/api/v1/auth/change-password`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errMsg =
          typeof data?.detail === "string"
            ? data.detail
            : Array.isArray(data?.detail) && data.detail[0]?.msg
            ? data.detail[0].msg.replace(/^Value error,\s*/i, "")
            : (isVi ? "Đổi mật khẩu thất bại." : "Failed to change password.");
        setPwdError(errMsg);
      } else {
        setPwdSuccess(isVi ? "Đổi mật khẩu thành công!" : "Password changed successfully!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setPwdError(isVi ? "Không thể kết nối đến máy chủ." : "Unable to connect to server.");
    } finally {
      setPwdLoading(false);
    }
  };

  if (!isOpen) return null;

  const currentRoleConfig = ENTERPRISE_ROLES[currentUser?.id] || currentUser;
  const isExecutive = currentUser?.id === "executive" || currentUser?.username === "ceo" || currentUser?.username === "exec";
  const isAdmin = currentUser?.id === "it_admin" || currentUser?.username === "admin" || currentUser?.role === "admin" || isExecutive;

  const roleBadge = isVi
    ? (currentRoleConfig?.badge && currentRoleConfig.badge !== "EXECUTIVE DIRECTOR" ? currentRoleConfig.badge : "BAN GIÁM ĐỐC")
    : (currentRoleConfig?.badgeEn || "EXECUTIVE DIRECTOR");

  const deptName = isVi
    ? (currentRoleConfig?.department || "Ban Giám Đốc & Hội Đồng Quản Trị")
    : (currentRoleConfig?.departmentEn || "Executive Board & C-Suite");

  const fullName =
    (!isVi && currentRoleConfig?.nameEn)
      ? currentRoleConfig.nameEn
      : (currentUser?.full_name ||
          (currentUser?.name?.includes("(")
            ? (currentRoleConfig?.name || currentUser?.name?.replace(/\s*\(.*?\)/g, "").trim())
            : (currentUser?.name || currentUser?.username || (isVi ? "Người dùng" : "User"))));

  const clearanceLabel = isExecutive
    ? (isVi ? "Lãnh đạo toàn quyền" : "Executive Full Access")
    : isAdmin
      ? (isVi ? "Quản trị hệ thống" : "System Administrator")
      : (isVi ? "Quản lý / Nghiệp vụ" : "Operational");

  const sessionHost = typeof window !== "undefined" ? window.location.host : "localhost";
  const sessionProto = typeof window !== "undefined" && window.location.protocol === "https:" ? "HTTPS (TLS)" : "HTTP (Local)";

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl shadow-2xl border overflow-hidden animate-slideUp"
        style={{
          background: "var(--surface)",
          borderColor: "var(--border)",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.25), 0 8px 24px rgba(0, 0, 0, 0.15)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className="px-6 py-4 flex items-center justify-between border-b"
          style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                background: `${currentUser?.color || "#0891b2"}18`,
                color: currentUser?.color || "#0891b2",
              }}
            >
              <i className="fa-solid fa-id-card text-base" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-1)] leading-tight">
                {isVi ? "Hồ sơ Tài khoản & Cài đặt" : "User Profile & Account Settings"}
              </h3>
              <p className="text-[11px] text-[var(--text-3)] font-medium">
                {isVi ? "Thông tin định danh và tùy chọn hệ thống" : "Identity details and system preferences"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--surface)] transition-all cursor-pointer border border-transparent hover:border-[var(--border)]"
            title={isVi ? "Đóng" : "Close"}
          >
            <i className="fa-solid fa-xmark text-sm" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div
          className="flex border-b px-6 pt-2 gap-2"
          style={{ borderColor: "var(--border-soft)", background: "var(--surface-2)" }}
        >
          <button
            onClick={() => setActiveTab("profile")}
            className={`pb-3 px-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "profile"
                ? "border-[#0891b2] text-[#0891b2]"
                : "border-transparent text-[var(--text-3)] hover:text-[var(--text-1)]"
            }`}
          >
            <i className="fa-regular fa-user text-xs" />
            <span>{isVi ? "Thông tin người dùng" : "User Profile"}</span>
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`pb-3 px-3 text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "settings"
                ? "border-[#0891b2] text-[#0891b2]"
                : "border-transparent text-[var(--text-3)] hover:text-[var(--text-1)]"
            }`}
          >
            <i className="fa-solid fa-gear text-xs" />
            <span>{isVi ? "Cài đặt & Tùy chọn" : "Settings & Preferences"}</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-5">
          {activeTab === "profile" ? (
            /* TAB 1: THÔNG TIN NGƯỜI DÙNG */
            <div className="space-y-4">
              {/* Profile Card Banner */}
              <div
                className="p-4 rounded-xl border flex items-center gap-4"
                style={{
                  background: `linear-gradient(135deg, ${currentUser?.color || "#0891b2"}10, transparent)`,
                  borderColor: `${currentUser?.color || "#0891b2"}30`,
                }}
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-extrabold text-lg flex-shrink-0 shadow-md"
                  style={{
                    background: `linear-gradient(135deg, ${currentUser?.color || "#0891b2"} 0%, ${currentUser?.accentColor || "#06b6d4"} 100%)`,
                  }}
                >
                  {currentUser?.avatar || "US"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-base font-bold text-[var(--text-1)]">
                      {fullName}
                    </h4>
                    <span
                      className="text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider"
                      style={{
                        color: currentUser?.color || "#0891b2",
                        background: `${currentUser?.color || "#0891b2"}18`,
                        border: `1px solid ${currentUser?.color || "#0891b2"}35`,
                      }}
                    >
                      {roleBadge}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-3)] font-mono mt-0.5">
                    {currentUser?.email || "—"}
                  </p>
                  <p className="text-[11.5px] text-[var(--text-2)] mt-1 flex items-center gap-1.5 font-medium">
                    <i className="fa-solid fa-building text-[10px] text-[var(--text-4)]" />
                    <span>{deptName}</span>
                  </p>
                </div>
              </div>

              {/* Detail Grid */}
              <div
                className="rounded-xl border divide-y text-xs"
                style={{ borderColor: "var(--border-soft)", background: "var(--surface-2)" }}
              >
                <div className="p-3 flex justify-between items-center gap-2">
                  <span className="text-[var(--text-3)] font-medium flex items-center gap-2">
                    <i className="fa-solid fa-id-badge text-[var(--text-4)] text-xs" />
                    {isVi ? "Mã nhân viên:" : "User ID:"}
                  </span>
                  <span className="font-mono font-bold text-[var(--text-1)]">
                    {currentUser?.username ? `@${currentUser.username}` : `USR-${currentUser?.id?.toUpperCase() || "USER"}`}
                  </span>
                </div>

                <div className="p-3 flex justify-between items-center gap-2">
                  <span className="text-[var(--text-3)] font-medium flex items-center gap-2">
                    <i className="fa-solid fa-briefcase text-[var(--text-4)] text-xs" />
                    {isVi ? "Chức vụ đảm nhiệm:" : "Official Title:"}
                  </span>
                  <span className="font-semibold text-[var(--text-1)] text-right">
                    {isVi ? (currentRoleConfig?.title || "Giám Đốc Điều Hành") : (currentRoleConfig?.titleEn || "Executive Director")}
                  </span>
                </div>

                <div className="p-3 flex justify-between items-center gap-2">
                  <span className="text-[var(--text-3)] font-medium flex items-center gap-2">
                    <i className="fa-solid fa-shield-halved text-[var(--text-4)] text-xs" />
                    {isVi ? "Cấp độ phân quyền:" : "Security Clearance:"}
                  </span>
                  <span
                    className="font-bold text-[11px] px-2 py-0.5 rounded"
                    style={{
                      background: isExecutive ? "rgba(8, 145, 178, 0.12)" : "rgba(16, 185, 129, 0.12)",
                      color: isExecutive ? "#0891b2" : "#059669",
                      border: `1px solid ${isExecutive ? "rgba(8, 145, 178, 0.25)" : "rgba(16, 185, 129, 0.25)"}`,
                    }}
                  >
                    {clearanceLabel}
                  </span>
                </div>

                <div className="p-3 flex justify-between items-center gap-2">
                  <span className="text-[var(--text-3)] font-medium flex items-center gap-2">
                    <i className="fa-solid fa-key text-[var(--text-4)] text-xs" />
                    {isVi ? "Phương thức xác thực:" : "Authentication:"}
                  </span>
                  <span className="font-bold text-[#059669] flex items-center gap-1.5">
                    <i className="fa-solid fa-circle-check text-xs" />
                    {isVi ? "HttpOnly Cookie (JWT) + Email OTP" : "HttpOnly Cookie (JWT) + Email OTP"}
                  </span>
                </div>

                <div className="p-3 flex justify-between items-center gap-2">
                  <span className="text-[var(--text-3)] font-medium flex items-center gap-2">
                    <i className="fa-solid fa-circle-dot text-[var(--text-4)] text-xs" />
                    {isVi ? "Trạng thái tài khoản:" : "Account Status:"}
                  </span>
                  <span className="font-bold text-[#059669] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
                    {isVi ? "Đang hoạt động" : "Active"}
                  </span>
                </div>

                <div className="p-3 flex justify-between items-center gap-2">
                  <span className="text-[var(--text-3)] font-medium flex items-center gap-2">
                    <i className="fa-solid fa-network-wired text-[var(--text-4)] text-xs" />
                    {isVi ? "Phiên làm việc:" : "Active Session:"}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-2)]">
                    {sessionHost} • {sessionProto}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* TAB 2: CÀI ĐẶT & TÙY CHỌN */
            <div className="space-y-4 text-xs">
              {/* Ngôn ngữ hiển thị */}
              <div
                className="p-3.5 rounded-xl border flex items-center justify-between gap-3"
                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
              >
                <div>
                  <h5 className="font-bold text-[var(--text-1)] flex items-center gap-2">
                    <i className="fa-solid fa-globe text-[#0891b2]" />
                    {isVi ? "Ngôn ngữ hệ thống" : "System Language"}
                  </h5>
                  <p className="text-[11px] text-[var(--text-3)] mt-0.5">
                    {isVi ? "Chọn ngôn ngữ hiển thị trên toàn bộ giao diện" : "Choose the interface display language"}
                  </p>
                </div>
                <div className="flex gap-1.5 bg-[var(--surface)] p-1 rounded-lg border border-[var(--border)]">
                  <button
                    onClick={() => onLangChange("vi")}
                    className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                      lang === "vi"
                        ? "bg-[#0891b2] text-white shadow-2xs"
                        : "text-[var(--text-3)] hover:text-[var(--text-1)]"
                    }`}
                  >
                    Tiếng Việt
                  </button>
                  <button
                    onClick={() => onLangChange("en")}
                    className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                      lang === "en"
                        ? "bg-[#0891b2] text-white shadow-2xs"
                        : "text-[var(--text-3)] hover:text-[var(--text-1)]"
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              {/* Chế độ giao diện */}
              <div
                className="p-3.5 rounded-xl border flex items-center justify-between gap-3"
                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
              >
                <div>
                  <h5 className="font-bold text-[var(--text-1)] flex items-center gap-2">
                    <i className="fa-solid fa-palette text-[#f59e0b]" />
                    {isVi ? "Chế độ giao diện" : "Theme Mode"}
                  </h5>
                  <p className="text-[11px] text-[var(--text-3)] mt-0.5">
                    {isVi ? "Tùy chỉnh chế độ sáng tối bảo vệ mắt" : "Switch between Light and Dark mode"}
                  </p>
                </div>
                <div className="flex gap-1.5 bg-[var(--surface)] p-1 rounded-lg border border-[var(--border)]">
                  <button
                    onClick={() => onThemeChange("light")}
                    className={`px-3 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      theme === "light"
                        ? "bg-amber-500 text-white shadow-2xs"
                        : "text-[var(--text-3)] hover:text-[var(--text-1)]"
                    }`}
                  >
                    <i className="fa-solid fa-sun text-[11px]" />
                    <span>{isVi ? "Sáng" : "Light"}</span>
                  </button>
                  <button
                    onClick={() => onThemeChange("dark")}
                    className={`px-3 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      theme === "dark"
                        ? "bg-sky-500 text-white shadow-2xs"
                        : "text-[var(--text-3)] hover:text-[var(--text-1)]"
                    }`}
                  >
                    <i className="fa-solid fa-moon text-[11px]" />
                    <span>{isVi ? "Tối" : "Dark"}</span>
                  </button>
                </div>
              </div>

              {/* Thông báo thời gian thực (Toggle thật) */}
              <div
                className="p-3.5 rounded-xl border flex items-center justify-between gap-3"
                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
              >
                <div>
                  <h5 className="font-bold text-[var(--text-1)] flex items-center gap-2">
                    <i className={`fa-solid fa-bell ${liveNotifEnabled ? "text-[#10b981]" : "text-[var(--text-4)]"}`} />
                    {isVi ? "Thông báo theo dõi tệp thời gian thực" : "Live Watcher Notifications"}
                  </h5>
                  <p className="text-[11px] text-[var(--text-3)] mt-0.5">
                    {isVi ? "Tự động nhận thông báo nổi khi có tệp mới đồng bộ vào kho tri thức" : "Show pop-up alerts when new files sync into Central Storage"}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={liveNotifEnabled}
                  onClick={handleToggleLiveNotif}
                  className="flex items-center gap-2 cursor-pointer flex-shrink-0"
                  title={liveNotifEnabled ? (isVi ? "Bấm để tắt" : "Click to turn off") : (isVi ? "Bấm để bật" : "Click to turn on")}
                >
                  <span
                    className={`w-10 h-5.5 rounded-full p-0.5 transition-colors flex items-center ${
                      liveNotifEnabled ? "bg-[#10b981]" : "bg-slate-300 dark:bg-slate-600"
                    }`}
                    style={{ height: 22 }}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        liveNotifEnabled ? "translate-x-[18px]" : "translate-x-0"
                      }`}
                    />
                  </span>
                  <span className={`text-[11px] font-bold min-w-[46px] text-left ${liveNotifEnabled ? "text-[#059669]" : "text-[var(--text-3)]"}`}>
                    {liveNotifEnabled ? (isVi ? "Đang bật" : "On") : (isVi ? "Đã tắt" : "Off")}
                  </span>
                </button>
              </div>

              {/* Đổi mật khẩu */}
              <div
                className="p-3.5 rounded-xl border space-y-3"
                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h5 className="font-bold text-[var(--text-1)] flex items-center gap-2">
                      <i className="fa-solid fa-lock text-[#0891b2]" />
                      {isVi ? "Đổi mật khẩu tài khoản" : "Change Password"}
                    </h5>
                    <p className="text-[11px] text-[var(--text-3)] mt-0.5">
                      {isVi ? "Cập nhật mật khẩu đăng nhập định kỳ để tăng cường bảo mật" : "Update your account password to keep your account secure"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPwdForm((v) => !v);
                      setPwdError("");
                      setPwdSuccess("");
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface)] text-[var(--text-1)] hover:border-[#0891b2] transition-all cursor-pointer flex-shrink-0"
                  >
                    {showPwdForm ? (isVi ? "Thu gọn" : "Cancel") : (isVi ? "Đổi mật khẩu" : "Change")}
                  </button>
                </div>

                {showPwdForm && (
                  <form onSubmit={handleChangePassword} className="space-y-2.5 pt-2 border-t border-[var(--border-soft)]">
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                        {isVi ? "Mật khẩu hiện tại" : "Current Password"}
                      </label>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3 py-1.5 rounded-lg text-xs border border-[var(--border)] bg-[var(--surface)] text-[var(--text-1)] focus:outline-none focus:border-[#0891b2]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                          {isVi ? "Mật khẩu mới (≥ 8 ký tự)" : "New Password (≥ 8 chars)"}
                        </label>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-1.5 rounded-lg text-xs border border-[var(--border)] bg-[var(--surface)] text-[var(--text-1)] focus:outline-none focus:border-[#0891b2]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                          {isVi ? "Xác nhận mật khẩu mới" : "Confirm New Password"}
                        </label>
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-1.5 rounded-lg text-xs border border-[var(--border)] bg-[var(--surface)] text-[var(--text-1)] focus:outline-none focus:border-[#0891b2]"
                        />
                      </div>
                    </div>

                    {newPassword && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold">
                        {[
                          { ok: newPassword.length >= 8, text: isVi ? "≥ 8 ký tự" : "≥ 8 chars" },
                          { ok: /[A-Z]/.test(newPassword), text: isVi ? "Chữ hoa" : "Uppercase" },
                          { ok: /[a-z]/.test(newPassword), text: isVi ? "Chữ thường" : "Lowercase" },
                          { ok: /\d/.test(newPassword), text: isVi ? "Số" : "Number" },
                          { ok: /[^A-Za-z\d]/.test(newPassword), text: isVi ? "Ký tự đặc biệt" : "Special char" },
                        ].map(({ ok, text }) => (
                          <span key={text} style={{ color: ok ? "#16a34a" : "var(--text-4)" }}>
                            {ok ? "✓" : "○"} {text}
                          </span>
                        ))}
                      </div>
                    )}

                    {pwdError && (
                      <div className="text-[11px] font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                        {pwdError}
                      </div>
                    )}
                    {pwdSuccess && (
                      <div className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                        {pwdSuccess}
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={pwdLoading}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0891b2] text-white font-bold text-xs hover:bg-[#0e7490] disabled:opacity-60 transition-all cursor-pointer"
                      >
                        {pwdLoading
                          ? (isVi ? "Đang lưu..." : "Saving...")
                          : (isVi ? "Lưu mật khẩu mới" : "Save New Password")}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Quản trị hệ thống nâng cao */}
              {isAdmin && (
                <div
                  className="p-4 rounded-xl border flex items-center justify-between gap-3"
                  style={{
                    background: "rgba(8, 145, 178, 0.05)",
                    borderColor: "rgba(8, 145, 178, 0.25)",
                  }}
                >
                  <div>
                    <h5 className="font-bold text-[var(--text-1)] flex items-center gap-2 text-xs">
                      <i className="fa-solid fa-sliders text-[#0891b2]" />
                      {isVi ? "Trung tâm Quản trị Hệ thống" : "System Administration"}
                    </h5>
                    <p className="text-[11px] text-[var(--text-3)] mt-0.5">
                      {isVi ? "Cấu hình phân quyền, kiểm duyệt tài liệu và giám sát máy trạm" : "Manage RBAC matrix, document approvals, and telemetry"}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      onClose();
                      onNavigate?.("admin");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0891b2] text-white font-bold text-xs hover:bg-[#0e7490] transition-all cursor-pointer flex items-center gap-1.5 flex-shrink-0 shadow-xs"
                  >
                    <span>{isVi ? "Đi tới Quản trị" : "Open Admin"}</span>
                    <i className="fa-solid fa-arrow-right text-[10px]" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          className="px-6 py-3 border-t flex justify-end"
          style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
        >
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border border-[var(--border)] hover:bg-[var(--surface)] text-[var(--text-2)]"
          >
            {isVi ? "Đóng" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
