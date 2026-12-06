import React, { useState, useEffect } from "react";
import Icon from './ui/Icon';
import { ENTERPRISE_ROLES, authenticateByEmail } from "../data/roles";
import { loginApi } from "../services/api";

export default function LoginPage({
  onEnterPlatform,
  onBackToLanding,
  onForgotPassword,
  onSelectRole,
  role = "executive",
  lang = "vi",
  t = {},
  kickedNotice = "",
  onClearKickedNotice = () => { }
}) {
  const isVi = lang === "vi";

  // Thông tin đăng nhập
  const [identifier, setIdentifier] = useState(() => {
    try {
      return localStorage.getItem("aegis_remembered_identifier") || "";
    } catch {
      return "";
    }
  });
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      const saved = localStorage.getItem("aegis_remember_me");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [kickedMessage, setKickedMessage] = useState(() => {
    return kickedNotice || (typeof sessionStorage !== "undefined" ? sessionStorage.getItem("aegis_kicked_notice") : "") || "";
  });

  useEffect(() => {
    if (kickedNotice) {
      setKickedMessage(kickedNotice);
    }
  }, [kickedNotice]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("aegis_kicked_notice")) {
        sessionStorage.removeItem("aegis_kicked_notice");
      }
    } catch (e) { }
  }, []);

  // Nhanh chóng chọn tài khoản mẫu đã seed trong DB
  const handleQuickSelect = (u, p) => {
    setIdentifier(u);
    setPassword(p);
    setErrorMessage("");
    setKickedMessage("");
    onClearKickedNotice?.();
  };

  // Xử lý gửi form đăng nhập
  const handleSubmit = async (e) => {
    e?.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const targetIdentifier = (identifier || "").trim();
    if (!targetIdentifier) {
      setErrorMessage(isVi ? "Vui lòng nhập tên đăng nhập hoặc email." : "Please enter username or email.");
      return;
    }
    if (!password) {
      setErrorMessage(isVi ? "Vui lòng nhập mật khẩu." : "Please enter password.");
      return;
    }

    setIsAuthenticating(true);

    try {
      // 1. Gọi API FastAPI xác thực qua PostgreSQL
      const data = await loginApi(targetIdentifier, password);

      // Lưu/xóa tên đăng nhập theo checkbox "Ghi nhớ phiên làm việc" (không lưu mật khẩu vào localStorage)
      try {
        localStorage.setItem("aegis_remember_me", rememberMe ? "true" : "false");
        if (rememberMe) {
          localStorage.setItem("aegis_remembered_identifier", targetIdentifier);
        } else {
          localStorage.removeItem("aegis_remembered_identifier");
        }
      } catch { }

      // JWT đã được backend lưu trong HttpOnly cookie (chống XSS); không lưu token vào localStorage
      localStorage.removeItem("aegis_token");
      localStorage.removeItem("access_token");
      if (data.user) {
        localStorage.setItem("aegis_auth_user", JSON.stringify(data.user));
      }

      setSuccessMessage(isVi ? "Xác thực thành công! Đang chuyển hướng..." : "Authentication successful! Redirecting...");

      // Ánh xạ sang cấu hình Role tương ứng trong frontend
      const targetRoleKey = data.user.role;
      const roleConfig = ENTERPRISE_ROLES[targetRoleKey] || authenticateByEmail(targetIdentifier);
      const userProfile = {
        ...roleConfig,
        name: data.user.full_name || roleConfig.name,
        email: data.user.email || roleConfig.email,
        username: data.user.username,
      };

      setIsAuthenticating(false);
      onSelectRole?.(userProfile.id);
      onEnterPlatform?.(userProfile);

    } catch (err) {
      console.warn("Backend auth failed:", err);
      // Hiển thị lỗi từ backend
      setErrorMessage(
        err.message || (isVi ? "Tài khoản hoặc mật khẩu không chính xác." : "Invalid username or password.")
      );
      setIsAuthenticating(false);
    }
  };

  return (
    <div style={{
      width: "100vw",
      minHeight: "100vh",
      display: "flex",
      fontFamily: "var(--f-body, 'Inter', sans-serif)",
      background: "#010f1a",
      color: "#ffffff"
    }}>
      {/* ============================================================ */}
      {/* CỘT TRÁI: GIỚI THIỆU PHÂN HỆ DOANH NGHIỆP & CHUẨN BẢO MẬT     */}
      {/* ============================================================ */}
      <div style={{
        flex: 1.1,
        background: "linear-gradient(145deg, #010c15 0%, #021829 60%, #04243d 100%)",
        borderRight: "1px solid rgba(0,229,255,0.15)",
        padding: "48px 56px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        position: "relative",
        overflow: "hidden"
      }}>
        {/* Glow hiệu ứng nền */}
        <div style={{
          position: "absolute",
          top: "-100px",
          right: "-100px",
          width: "350px",
          height: "350px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(0,229,255,0.12) 0%, transparent 70%)",
          pointerEvents: "none"
        }} />

        {/* Logo trên cùng */}
        <div
          onClick={onBackToLanding}
          style={{ display: "flex", alignItems: "center", gap: "12px", cursor: "pointer", zIndex: 2 }}
          title={isVi ? "Về trang chủ" : "Back to Home"}
        >
          <img
            src="/logo-icon.svg"
            alt="Graph Mind Logo"
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              objectFit: "contain",
              boxShadow: "0 4px 16px rgba(44, 131, 115, 0.4), 0 0 1px rgba(255, 255, 255, 0.3)",
              filter: "drop-shadow(0 2px 8px rgba(19, 62, 112, 0.3))"
            }}
          />
          <div>
            <div style={{ fontSize: "17px", fontWeight: "800", color: "#ffffff", letterSpacing: "-0.01em" }}>
              GRAPH MIND
            </div>
            <div style={{ fontSize: "9px", letterSpacing: "0.12em", color: "#2dd4bf", textTransform: "uppercase", fontWeight: "700" }}>
              ENTERPRISE DECISION PLATFORM
            </div>
          </div>
        </div>

        {/* Nội dung trung tâm: Cấu trúc phân quyền tác nhân */}
        <div style={{ zIndex: 2, maxWidth: "520px", margin: "36px 0" }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "5px 12px",
            borderRadius: "20px",
            background: "rgba(0,229,255,0.08)",
            border: "1px solid rgba(0,229,255,0.25)",
            fontSize: "11px",
            color: "#00e5ff",
            fontWeight: "700",
            marginBottom: "20px"
          }}>
            <Icon name="fa-solid fa-shield-halved" size={15} />
            <span>{isVi ? "CỔNG ĐĂNG NHẬP DOANH NGHIỆP BẢO MẬT" : "SECURE ENTERPRISE ACCESS PORTAL"}</span>
          </div>

          <h1 style={{
            fontSize: "27px",
            fontWeight: "800",
            lineHeight: "1.35",
            color: "#ffffff",
            marginBottom: "16px",
            letterSpacing: "-0.02em"
          }}>
            {isVi
              ? "Nền tảng Hỗ trợ Ra Quyết định & Quản trị Tri thức"
              : "Enterprise Decision Support & Knowledge Observatory"}
          </h1>

          <p style={{
            fontSize: "13px",
            color: "#94a3b8",
            lineHeight: "1.7",
            marginBottom: "24px"
          }}>
            {isVi
              ? "Hệ thống tự động đồng bộ không gian làm việc và kiểm soát quyền truy cập dữ liệu chính xác theo tài khoản định danh của bạn."
              : "The platform dynamically provisions workspaces and data boundaries mapped to your corporate identity."}
          </p>

          {/* Trụ cột Bảo mật & Kiến trúc Doanh nghiệp (Thay thế danh mục role nội bộ) */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "14px",
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "12px",
            padding: "18px"
          }}>
            <div style={{ borderLeft: "2.5px solid #00e5ff", paddingLeft: "12px" }}>
              <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#ffffff", display: "flex", alignItems: "center", gap: "6px" }}>
                <Icon name="fa-solid fa-user-shield" size={15} style={{ color: "#00e5ff", fontSize: "11px" }} />
                <span>{isVi ? "Kiểm Soát Phân Tầng" : "Granular RBAC / ABAC"}</span>
              </div>
              <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px", lineHeight: "1.4" }}>
                {isVi ? "Cô lập ngữ cảnh dữ liệu và hồ sơ theo từng phòng ban" : "Department-isolated data context & security boundary"}
              </div>
            </div>

            <div style={{ borderLeft: "2.5px solid #3fcb8e", paddingLeft: "12px" }}>
              <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#ffffff", display: "flex", alignItems: "center", gap: "6px" }}>
                <Icon name="fa-solid fa-shield-halved" size={15} style={{ color: "#3fcb8e", fontSize: "11px" }} />
                <span>{isVi ? "Bảo Mật Phiên JWT" : "Single Active Session"}</span>
              </div>
              <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px", lineHeight: "1.4" }}>
                {isVi ? "Thu hồi JTI tự động khi đăng nhập đồng thời & Nhật ký kiểm toán" : "JTI revocation on concurrent login & immutable audit trail"}
              </div>
            </div>

            <div style={{ borderLeft: "2.5px solid #e3a947", paddingLeft: "12px" }}>
              <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#ffffff", display: "flex", alignItems: "center", gap: "6px" }}>
                <Icon name="fa-solid fa-key" size={15} style={{ color: "#e3a947", fontSize: "11px" }} />
                <span>{isVi ? "Khôi Phục Email OTP" : "Self-Service Email OTP"}</span>
              </div>
              <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px", lineHeight: "1.4" }}>
                {isVi ? "Xác thực OTP 6 số (HMAC-SHA256, hiệu lực 5 phút, tối đa 3 lần thử)" : "6-digit HMAC-SHA256 OTP recovery (5-min expiry, 3-attempt cap)"}
              </div>
            </div>

            <div style={{ borderLeft: "2.5px solid #a78bfa", paddingLeft: "12px" }}>
              <div style={{ fontSize: "12.5px", fontWeight: "700", color: "#ffffff", display: "flex", alignItems: "center", gap: "6px" }}>
                <Icon name="fa-solid fa-server" size={15} style={{ color: "#a78bfa", fontSize: "11px" }} />
                <span>{isVi ? "Hạ Tầng Tự Chủ" : "On-Premise Self-Hosted"}</span>
              </div>
              <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px", lineHeight: "1.4" }}>
                {isVi ? "Qwen2.5-7B chạy cục bộ qua Ollama · 0 byte dữ liệu ra ngoài" : "Local Ollama Qwen2.5-7B inference · 0 bytes external leakage"}
              </div>
            </div>
          </div>
        </div>

        {/* Chân trang cột trái */}
        <div style={{ fontSize: "11.5px", color: "#64748b", fontFamily: "var(--f-mono)", zIndex: 2 }}>
          GraphMind Hybrid GraphRAG · JWT &amp; 2D RBAC · Python FastAPI Engine
        </div>
      </div>

      {/* ============================================================ */}
      {/* CỘT PHẢI: FORM ĐĂNG NHẬP CHÍNH THỨC CỦA DOANH NGHIỆP          */}
      {/* ============================================================ */}
      <div style={{
        flex: 0.9,
        background: "#ffffff",
        color: "#002b3d",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "48px 40px"
      }}>
        <div style={{ width: "100%", maxWidth: "420px" }}>
          {/* Header & Nút Quay lại */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "26px" }}>
            <div>
              <h2 style={{ fontSize: "23px", fontWeight: "800", color: "#002b3d", marginBottom: "4px", letterSpacing: "-0.01em" }}>
                {isVi ? "Đăng Nhập Doanh Nghiệp" : "Enterprise Sign In"}
              </h2>
              <div style={{ fontSize: "12.5px", color: "#64748b" }}>
                {isVi ? "Nhập tên đăng nhập hoặc email được cấp quyền" : "Enter your username or authorized email"}
              </div>
            </div>

            <button
              onClick={onBackToLanding}
              style={{
                background: "transparent",
                border: "1.5px solid #cbd5e1",
                borderRadius: "16px",
                padding: "6px 14px",
                fontSize: "12px",
                fontWeight: "600",
                color: "#475569",
                cursor: "pointer",
                transition: "all 0.15s ease"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "#002b3d";
                e.currentTarget.style.color = "#002b3d";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "#cbd5e1";
                e.currentTarget.style.color = "#475569";
              }}
            >
              <Icon name="fa-solid fa-arrow-left" size={15} style={{ marginRight: "6px" }} />
              {isVi ? "Trang Chủ" : "Landing"}
            </button>
          </div>

          {/* Cảnh báo bảo mật: Phiên bị đá do đăng nhập trùng tài khoản */}
          {kickedMessage && (
            <div style={{
              background: "#fffbeb",
              border: "1.5px solid #f59e0b",
              borderRadius: "10px",
              padding: "14px 16px",
              marginBottom: "18px",
              display: "flex",
              alignItems: "flex-start",
              gap: "12px",
              boxShadow: "0 4px 16px rgba(245, 158, 11, 0.2)",
              animation: "fadeIn 0.2s ease"
            }}>
              <span style={{ fontSize: "22px", lineHeight: "1", flexShrink: 0 }}>⚠️</span>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: "13.5px",
                  fontWeight: "800",
                  color: "#92400e",
                  marginBottom: "4px",
                  letterSpacing: "-0.01em"
                }}>
                  {isVi ? "Cảnh báo bảo mật phiên đăng nhập" : "Security Alert: Session Replaced"}
                </div>
                <div style={{
                  fontSize: "12.5px",
                  color: "#78350f",
                  lineHeight: "1.5",
                  fontWeight: "600"
                }}>
                  {kickedMessage}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setKickedMessage("");
                  onClearKickedNotice?.();
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "#92400e",
                  fontSize: "18px",
                  lineHeight: "1",
                  padding: "0 2px"
                }}
                title={isVi ? "Đóng thông báo" : "Dismiss"}
              >
                ×
              </button>
            </div>
          )}

          {/* Hộp chọn nhanh chỉ hiển thị khi bật cờ VITE_DEMO_ACCOUNTS=true */}
          {import.meta.env.VITE_DEMO_ACCOUNTS === "true" && (
            <div style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "10px 12px",
              marginBottom: "16px"
            }}>
              <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", marginBottom: "6px", display: "flex", justifyContent: "space-between" }}>
                <span>{isVi ? "TÀI KHOẢN MẪU (DEMO MODE):" : "DEMO ACCOUNTS:"}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px" }}>
                {[
                  { key: "exec", label: "exec", name: isVi ? "Lãnh đạo" : "Executive", color: "#0891b2" },
                  { key: "admin", label: "admin", name: "Admin", color: "#d97706" },
                  { key: "manager", label: "manager", name: isVi ? "Quản lý" : "Manager", color: "#059669" },
                  { key: "ops", label: "ops", name: isVi ? "Nghiệp vụ" : "Operations", color: "#2563eb" },
                ].map((acc) => (
                  <button
                    key={acc.key}
                    type="button"
                    onClick={() => handleQuickSelect(acc.key, "123456")}
                    style={{
                      background: identifier === acc.key ? `${acc.color}15` : "#ffffff",
                      border: `1.5px solid ${identifier === acc.key ? acc.color : "#cbd5e1"}`,
                      borderRadius: "6px",
                      padding: "6px 4px",
                      cursor: "pointer",
                      textAlign: "center",
                      transition: "all 0.15s ease"
                    }}
                  >
                    <div style={{ fontSize: "11.5px", fontWeight: "700", color: acc.color }}>{acc.label}</div>
                    <div style={{ fontSize: "9.5px", color: "#64748b", marginTop: "2px" }}>{acc.name}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Thông báo lỗi nếu đăng nhập sai */}
          {errorMessage && (
            <div style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#dc2626",
              padding: "10px 14px",
              borderRadius: "6px",
              fontSize: "12.5px",
              fontWeight: "600",
              marginBottom: "16px",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}>
              <Icon name="fa-solid fa-circle-exclamation" size={15} style={{ fontSize: "14px" }} />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Thông báo thành công */}
          {successMessage && (
            <div style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              color: "#16a34a",
              padding: "10px 14px",
              borderRadius: "6px",
              fontSize: "12.5px",
              fontWeight: "600",
              marginBottom: "16px",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}>
              <Icon name="fa-solid fa-circle-check" size={15} style={{ fontSize: "14px" }} />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Form Đăng Nhập */}
          <form onSubmit={handleSubmit}>
            {/* Trường Tên đăng nhập / Email */}
            <div style={{ marginBottom: "16px" }}>
              <label htmlFor="login-identifier" style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>
                <Icon name="fa-solid fa-user" size={15} style={{ marginRight: "6px", color: "#0284c7" }} />
                {isVi ? "Tên Đăng Nhập / Email" : "Username or Email"}
              </label>
              <input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                required
                placeholder={isVi ? "Tên đăng nhập hoặc email doanh nghiệp..." : "Username or corporate email..."}
                onChange={(e) => setIdentifier(e.target.value)}
                style={{
                  width: "100%",
                  padding: "11px 14px",
                  borderRadius: "6px",
                  border: "1.5px solid #cbd5e1",
                  fontSize: "14px",
                  color: "#0f172a",
                  fontWeight: "600",
                  outline: "none",
                  transition: "border-color 0.15s ease"
                }}
                onFocus={(e) => e.target.style.borderColor = "#0284c7"}
                onBlur={(e) => e.target.style.borderColor = "#cbd5e1"}
              />
            </div>

            {/* Trường Mật khẩu */}
            <div style={{ marginBottom: "18px" }}>
              <label htmlFor="login-password" style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>
                <Icon name="fa-solid fa-lock" size={15} style={{ marginRight: "6px", color: "#0284c7" }} />
                {isVi ? "Mật khẩu bảo mật" : "Password"}
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                placeholder={isVi ? "Nhập mật khẩu bảo mật..." : "Enter your password..."}
                required
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: "100%",
                  padding: "11px 14px",
                  borderRadius: "6px",
                  border: "1.5px solid #cbd5e1",
                  fontSize: "13.5px",
                  color: "#0f172a",
                  outline: "none",
                  transition: "border-color 0.15s ease"
                }}
                onFocus={(e) => e.target.style.borderColor = "#0284c7"}
                onBlur={(e) => e.target.style.borderColor = "#cbd5e1"}
              />
            </div>

            {/* Checkbox Ghi nhớ & Quên mật khẩu */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "22px", fontSize: "12px", color: "#64748b" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                {isVi ? "Ghi nhớ phiên làm việc" : "Remember session"}
              </label>
              <button
                type="button"
                onClick={() => onForgotPassword?.()}
                style={{
                  background: "none", border: "none", padding: 0,
                  color: "#0284c7", fontWeight: "600", cursor: "pointer",
                  fontSize: "12px", textDecoration: "none"
                }}
              >
                {isVi ? "Quên mật khẩu?" : "Forgot password?"}
              </button>
            </div>

            {/* Nút Đăng nhập chính */}
            <button
              type="submit"
              disabled={isAuthenticating}
              style={{
                width: "100%",
                padding: "12px",
                background: "#002b3d",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                fontSize: "13.5px",
                fontWeight: "700",
                cursor: isAuthenticating ? "wait" : "pointer",
                marginBottom: "12px",
                boxShadow: "0 4px 14px rgba(0,43,61,0.25)",
                transition: "background 0.2s ease",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                opacity: isAuthenticating ? 0.8 : 1
              }}
              onMouseEnter={(e) => { if (!isAuthenticating) e.currentTarget.style.background = "#011a27"; }}
              onMouseLeave={(e) => { if (!isAuthenticating) e.currentTarget.style.background = "#002b3d"; }}
            >
              {isAuthenticating ? (
                <>
                  <Icon name="fa-solid fa-spinner fa-spin" size={15} />
                  <span>{isVi ? "Đang xác thực bảo mật..." : "Authenticating..."}</span>
                </>
              ) : (
                <>
                  <span>{isVi ? "Đăng Nhập An Toàn" : "Sign In to Platform"}</span>
                  <Icon name="fa-solid fa-arrow-right" size={15} />
                </>
              )}
            </button>

          </form>

          {/* ============================================================ */}
          {/* HUY HIỆU BẢO MẬT TRIỂN KHAI THỰC TẾ                         */}
          {/* ============================================================ */}
          <div style={{
            marginTop: "28px",
            paddingTop: "18px",
            borderTop: "1px solid #f1f5f9",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "10px"
          }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "14px",
              fontSize: "11px",
              color: "#64748b"
            }}>
              <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <Icon name="fa-solid fa-lock" size={15} style={{ color: "#10b981", fontSize: "10px" }} />
                JWT · HS256
              </span>
              <span>•</span>
              <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <Icon name="fa-solid fa-shield-check" size={15} style={{ color: "#0284c7", fontSize: "10px" }} />
                2D Granular RBAC
              </span>
              <span>•</span>
              <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <Icon name="fa-solid fa-server" size={15} style={{ color: "#8b5cf6", fontSize: "10px" }} />
                On-Premise Ollama
              </span>
            </div>

            <div style={{ fontSize: "10.5px", color: "#94a3b8", textAlign: "center" }}>
              {isVi
                ? "Bảo vệ bởi Single Active Session (JTI), Email OTP & Phân quyền RBAC theo phòng ban."
                : "Protected by Single Active Session (JTI), Email OTP & department-isolated RBAC."}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
