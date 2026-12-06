import React, { useState, useEffect, useRef } from "react";
import { I18N } from "./data/i18n";
import { INITIAL_DATA } from "./data/mockData";
import { ENTERPRISE_ROLES } from "./data/roles";
import { API_BASE, getAuthHeaders, fetchHealth, fetchSignals, fetchEntities, getValidTokenForUser } from "./services/api";

import Topbar from "./components/Topbar";
import NavRail from "./components/NavRail";
import WatcherToast from "./components/WatcherToast";
import { useWatcherEvents } from "./hooks/useWatcherEvents";
import LandingPage from "./components/LandingPage";
import LoginPage from "./components/LoginPage";

import HomeView from "./views/m4_decision_support/HomeView";
import ExecutiveView from "./views/m4_decision_support/ExecutiveView";
import CopilotView from "./views/m3_hybrid_copilot/CopilotView";
import KnowledgeView from "./views/m2_knowledge_editor/KnowledgeView";
import SearchView from "./views/m5_multifacet_search/SearchView";
import ConnectorsView from "./views/m1_data_sync/ConnectorsView";
import RiskView from "./views/m4_decision_support/RiskView";
import DocumentsView from "./views/m2_knowledge_editor/DocumentsView";
import SopView from "./views/m2_knowledge_editor/SopView";
import ReportsView from "./views/m4_decision_support/ReportsView";
import AdminView from "./views/m6_admin_security/AdminView";
import KnowledgeExplorerView from "./views/m5_multifacet_search/KnowledgeExplorerView";
import ForgotPasswordPage from "./components/ForgotPasswordPage";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("[ErrorBoundary caught]:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, textAlign: "center", color: "#dc2626", background: "var(--surface, #fff)", margin: 20, borderRadius: 12, border: "1px solid #fca5a5" }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Đã xảy ra lỗi khi hiển thị giao diện</h2>
          <pre style={{ textAlign: "left", background: "#fef2f2", padding: 16, borderRadius: 8, fontSize: 12, overflowX: "auto", color: "#991b1b" }}>
            {String(this.state.error?.stack || this.state.error?.message || this.state.error)}
          </pre>
          <button onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }} style={{ marginTop: 16, padding: "8px 16px", borderRadius: 8, background: "#0284c7", color: "#fff", border: "none", cursor: "pointer", fontWeight: 700 }}>
            Tải lại trang
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const VALID_VIEWS = [
  "home",
  "executive",
  "copilot",
  "knowledge",
  "graph",
  "explorer",
  "search",
  "connectors",
  "risk",
  "documents",
  "sop",
  "sop_composer",
  "reports",
  "department_report",
  "admin"
];

function normalizeAppRole(r) {
  if (!r) return "executive";
  const s = String(r).toLowerCase().trim();
  if (s === "admin" || s === "secops" || s === "itadmin" || s === "it_admin") return "it_admin";
  if (s === "manager" || s === "lead" || s === "knowledge_manager" || s === "department_manager") return "knowledge_manager";
  if (s === "ceo" || s === "cfo" || s === "lanhdao" || s === "executive") return "executive";
  if (s === "sales" || s === "ops" || s === "user" || s === "standard" || s === "standard_user") return "standard";
  return s;
}

function isViewAllowedForRole(targetView, userRole) {
  const normView = (targetView === "graph" || targetView === "knowledge") ? "knowledge" : targetView;
  const normRole = normalizeAppRole(userRole);
  if (normRole === "it_admin") return true;
  if (normView === "admin" || normView === "connectors") return false;
  if (normView === "executive") return normRole === "executive";
  if (normView === "knowledge" || normView === "sop" || normView === "sop_composer") {
    return normRole === "executive" || normRole === "knowledge_manager";
  }
  return true;
}

function getInitialRouting() {
  try {
    const hasToken = Boolean(localStorage.getItem("aegis_auth_user") || localStorage.getItem("aegis_token"));
    // 1. Kiểm tra query parameters (?view=... hoặc ?mode=...)
    const params = new URLSearchParams(window.location.search);
    const queryView = params.get("view");
    const queryMode = params.get("mode");

    if (queryMode === "login" || queryMode === "landing") {
      return { mode: queryMode, view: "executive" };
    }
    if (!hasToken) {
      return { mode: "login", view: "executive" };
    }

    if (queryView === "graph") {
      return { mode: "app", view: "knowledge" };
    }
    if (queryView && VALID_VIEWS.includes(queryView)) {
      return { mode: "app", view: queryView };
    }

    // 2. Kiểm tra URL hash (#admin, #search, #login, #landing, #graph...)
    const hash = window.location.hash.replace(/^#\/?/, "").toLowerCase();
    if (hash === "login") return { mode: "login", view: "executive" };
    if (hash === "landing") return { mode: "landing", view: "executive" };
    if (hash === "graph") return { mode: "app", view: "knowledge" };
    if (VALID_VIEWS.includes(hash)) {
      return { mode: "app", view: hash };
    }
  } catch (e) {
    console.error("Error determining initial route:", e);
  }

  // Mặc định luôn mở trang đăng nhập đầu tiên khi chạy FE
  return { mode: "login", view: "executive" };
}

export default function App() {
  const initialRoute = getInitialRouting();
  const [lang, setLang] = useState(() => localStorage.getItem("aegis_lang") || "vi");
  const [theme, setTheme] = useState(() => localStorage.getItem("aegis_theme") || "light");
  const [role, setRole] = useState(() => {
    try {
      const saved = localStorage.getItem("aegis_user");
      if (saved) {
        const u = JSON.parse(saved);
        const raw = u.role || u.id || "executive";
        if (raw === "admin" || raw === "secops") return "it_admin";
        if (raw === "manager" || raw === "lead") return "knowledge_manager";
        if (raw === "ceo" || raw === "cfo") return "executive";
        return raw;
      }
    } catch (e) { }
    return "executive";
  });
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem("aegis_user");
      if (saved) {
        const u = JSON.parse(saved);
        const canonId = (u?.id === "admin" || u?.role === "it_admin" || u?.id === "secops") ? "it_admin"
          : (u?.id === "manager" || u?.id === "lead") ? "knowledge_manager"
            : (u?.id === "ceo" || u?.id === "cfo") ? "executive"
              : (u?.id === "sales" || u?.id === "ops") ? "standard"
                : (u?.id || "executive");
        if (ENTERPRISE_ROLES[canonId]) {
          return { ...ENTERPRISE_ROLES[canonId], ...u, id: canonId };
        }
        return u;
      }
    } catch (e) { }
    return ENTERPRISE_ROLES.executive;
  });
  const [view, setView] = useState(initialRoute.view);
  const [pageMode, setPageMode] = useState(initialRoute.mode); // "app" | "landing" | "login"
  const [isRailOpen, setIsRailOpen] = useState(true);
  const [demoStep, setDemoStep] = useState(1);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [selectedDocId, setSelectedDocId] = useState(null);
  const [initialCopilotQuery, setInitialCopilotQuery] = useState("");

  const {
    events: notifEvents,
    unreadCount: notifUnreadCount,
    readIds: notifReadIds,
    toastEvent,
    markAsRead: markNotifRead,
    markAllRead: markAllNotifRead,
    dismissToast,
  } = useWatcherEvents();

  const activeRole = role || currentUser?.role || currentUser?.id;

  const handleNavigate = (targetView, payload = null) => {
    const normView = (targetView === "graph" || targetView === "knowledge") ? "knowledge" : targetView;
    if (!isViewAllowedForRole(normView, activeRole)) {
      setView("home");
      return;
    }
    if (normView === "documents" && payload) {
      setSelectedDocId(payload);
    } else if (normView === "knowledge") {
      setSelectedEntity(payload || null);
    } else if (normView === "copilot" && payload) {
      const queryStr = typeof payload === "string" ? payload : payload.query || "";
      setInitialCopilotQuery(queryStr);
    }
    setView(normView);
  };

  useEffect(() => {
    if (pageMode === "app" && !isViewAllowedForRole(view, activeRole)) {
      setView("home");
      try {
        window.history.replaceState(null, "", window.location.pathname + "#home");
      } catch (e) { }
    }
  }, [pageMode, view, activeRole]);

  const workspaceRef = useRef(null);
  useEffect(() => {
    if (workspaceRef.current) {
      workspaceRef.current.scrollTop = 0;
    }
  }, [view]);

  const [entities, setEntities] = useState(INITIAL_DATA.entities);
  const [signals, setSignals] = useState(INITIAL_DATA.signals);
  const [apiConnected, setApiConnected] = useState(false);

  const t = I18N[lang] || I18N.en;

  // Apply theme to document element
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("aegis_theme", theme);
  }, [theme]);

  // Persist language
  useEffect(() => {
    localStorage.setItem("aegis_lang", lang);
  }, [lang]);

  // Enable smooth window scrolling for Landing Page & Login
  useEffect(() => {
    if (pageMode === "landing" || pageMode === "login") {
      document.documentElement.style.scrollBehavior = "smooth";
      document.documentElement.style.overflow = "auto";
      document.body.style.overflow = "auto";
    } else {
      document.documentElement.style.scrollBehavior = "auto";
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
    }
  }, [pageMode]);

  // Đồng bộ pageMode & view vào localStorage và URL Hash
  useEffect(() => {
    try {
      localStorage.setItem("aegis_page_mode", pageMode);
      if (pageMode === "landing") {
        window.history.replaceState(null, "", window.location.pathname + "#landing");
      } else if (pageMode === "login") {
        window.history.replaceState(null, "", window.location.pathname + "#login");
      } else if (pageMode === "app") {
        localStorage.setItem("aegis_current_view", view);
        window.history.replaceState(null, "", window.location.pathname + "#" + view);
      }
    } catch (e) { }
  }, [pageMode, view]);

  // Lắng nghe sự kiện hashchange nếu người dùng điều hướng bằng URL
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, "").toLowerCase();
      if (hash === "login") {
        setPageMode("login");
      } else if (hash === "landing") {
        setPageMode("landing");
      } else if (VALID_VIEWS.includes(hash)) {
        const target = hash === "graph" ? "knowledge" : hash;
        setPageMode("app");
        if (isViewAllowedForRole(target, activeRole)) {
          setView(target);
        } else {
          setView("home");
          try {
            window.history.replaceState(null, "", window.location.pathname + "#home");
          } catch (e) { }
        }
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [activeRole]);

  // Check Python FastAPI backend
  useEffect(() => {
    async function initData() {
      const health = await fetchHealth();
      if (health && health.success) {
        setApiConnected(true);
      }
      const sigData = await fetchSignals();
      if (sigData && sigData.success && sigData.data) {
        setSignals(sigData.data);
      }
      const entData = await fetchEntities();
      if (entData && entData.success && entData.data) {
        setEntities(entData.data);
      }
    }
    initData();
  }, []);

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    const user = ENTERPRISE_ROLES[newRole] || ENTERPRISE_ROLES.executive;
    setCurrentUser(user);
    try {
      localStorage.setItem("aegis_user", JSON.stringify(user));
      getValidTokenForUser(user);
    } catch (e) { }
    setView("home");
  };

  const handleLogout = () => {
    try {
      const headers = getAuthHeaders();
      fetch(`${API_BASE}/v1/auth/logout`, { method: "POST", headers }).catch(() => { });
    } catch (e) { }
    try {
      localStorage.removeItem("aegis_token");
      localStorage.removeItem("aegis_auth_user");
      localStorage.removeItem("aegis_user");
      localStorage.removeItem("aegis_page_mode");
      localStorage.removeItem("aegis_current_view");
    } catch (e) { }
    setPageMode("login");
  };

  const handleDemoStep = (step) => {
    setDemoStep(step);
    setPageMode("app");
    if (step === 1) setView("executive");
    if (step === 2) setView("copilot");
    if (step === 3) setView("knowledge");
    if (step === 4) setView("risk");
    if (step === 5) setView("reports");
  };

  const handleUpdateEntity = (id, updates) => {
    setEntities((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...updates }
    }));
  };

  // 1. PUBLIC LANDING PAGE
  if (pageMode === "landing") {
    return (
      <LandingPage
        onEnterPlatform={() => setPageMode("login")}
        onShowLogin={() => setPageMode("login")}
        lang={lang}
        onLangChange={setLang}
        theme={theme}
        onThemeChange={setTheme}
        t={t}
      />
    );
  }

  // 2. LOGIN & ROLE SELECTION GATEWAY
  if (pageMode === "login") {
    return (
      <LoginPage
        onEnterPlatform={(authenticatedUser) => {
          const user = (authenticatedUser && authenticatedUser.id)
            ? authenticatedUser
            : (ENTERPRISE_ROLES[authenticatedUser] || ENTERPRISE_ROLES.executive);
          setCurrentUser(user);
          setRole(user.id);
          setView(user.defaultView || "executive");
          try {
            localStorage.setItem("aegis_user", JSON.stringify(user));
          } catch (e) { }
          setPageMode("app");
        }}
        onBackToLanding={() => setPageMode("landing")}
        onForgotPassword={() => setPageMode("forgot_password")}
        onSelectRole={(r) => {
          if (typeof r === "string" && ENTERPRISE_ROLES[r]) {
            setRole(r);
            setCurrentUser(ENTERPRISE_ROLES[r]);
          }
        }}
        role={role}
        lang={lang}
        t={t}
      />
    );
  }

  // 2b. FORGOT PASSWORD WIZARD
  if (pageMode === "forgot_password") {
    return (
      <ForgotPasswordPage
        onBackToLogin={() => setPageMode("login")}
        lang={lang}
      />
    );
  }

  // 3. ENTERPRISE WORKSPACE (ROLE-AWARE)
  return (
    <ErrorBoundary>
      <div className="app-container" style={{ display: "flex", flexDirection: "row", height: "100vh", width: "100vw", overflow: "hidden", background: "var(--bg-app)" }}>
        {/* Modern SaaS Watcher Toast Preview */}
        <WatcherToast
          event={toastEvent}
          onDismiss={dismissToast}
          lang={lang}
          onNavigate={handleNavigate}
        />

        {/* ── 1. FULL VERTICAL SIDEBAR (100% HEIGHT) ───────────────── */}
        <NavRail
          currentView={view}
          onNavigate={handleNavigate}
          onOpenLanding={() => setPageMode("landing")}
          onLogout={handleLogout}
          isOpen={isRailOpen}
          onToggleOpen={() => setIsRailOpen(!isRailOpen)}
          t={t}
          lang={lang}
          role={role}
          currentUser={currentUser}
          onRoleChange={handleRoleChange}
        />

        {/* ── 2. MAIN COLUMN: HEADER CONNECTED TO SIDEBAR + WORKSPACE ── */}
        <div className="shell" style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, height: "100vh", overflow: "hidden", background: "var(--bg-app)" }}>
          <Topbar
            view={view}
            lang={lang}
            theme={theme}
            role={role}
            currentUser={currentUser}
            onThemeChange={setTheme}
            onLangChange={setLang}
            onRoleChange={handleRoleChange}
            onOpenLanding={() => setPageMode("landing")}
            onLogout={handleLogout}
            onNavigate={handleNavigate}
            t={t}
            apiConnected={apiConnected}
            notifEvents={notifEvents}
            notifUnreadCount={notifUnreadCount}
            notifReadIds={notifReadIds}
            onMarkNotifRead={markNotifRead}
            onMarkAllNotifRead={markAllNotifRead}
          />

          <main ref={workspaceRef} className="workspace" style={{ flex: 1, minHeight: 0, minWidth: 0, overflowY: "auto", overflowX: "hidden", background: "var(--base)" }}>
            {view === "home" && (
              <HomeView
                onNavigate={handleNavigate}
                role={role}
                currentUser={currentUser}
                lang={lang}
                t={t}
              />
            )}

            {view === "executive" && isViewAllowedForRole("executive", activeRole) && (
              <ExecutiveView
                entities={entities}
                selectedEntity={selectedEntity}
                onSelectEntity={setSelectedEntity}
                signals={signals}
                onNavigate={handleNavigate}
                t={t}
                lang={lang}
                role={role}
                currentUser={currentUser}
              />
            )}

            {view === "copilot" && (
              <CopilotView
                onNavigate={handleNavigate}
                t={t}
                lang={lang}
                apiConnected={apiConnected}
                role={role}
                currentUser={currentUser}
                initialQuery={initialCopilotQuery}
                onClearInitialQuery={() => setInitialCopilotQuery("")}
              />
            )}

            {(view === "knowledge" || view === "graph") && isViewAllowedForRole("knowledge", activeRole) && (
              <KnowledgeView
                entities={entities}
                selectedEntity={selectedEntity}
                onSelectEntity={setSelectedEntity}
                onUpdateEntity={handleUpdateEntity}
                onNavigate={handleNavigate}
                t={t}
                lang={lang}
                role={role}
                currentUser={currentUser}
              />
            )}

            {view === "explorer" && (
              <div style={{ height: "100%", overflowY: "auto" }}>
                <KnowledgeExplorerView lang={lang} />
              </div>
            )}

            {view === "search" && (
              <SearchView
                onNavigate={handleNavigate}
                onSelectEntity={setSelectedEntity}
                t={t}
                lang={lang}
                role={role}
                currentUser={currentUser}
              />
            )}

            {view === "connectors" && isViewAllowedForRole("connectors", activeRole) && <ConnectorsView t={t} lang={lang} />}

            {view === "risk" && (
              <RiskView
                onNavigate={handleNavigate}
                t={t}
                lang={lang}
                role={role}
                currentUser={currentUser}
              />
            )}

            {view === "documents" && (
              <DocumentsView
                initialDocId={selectedDocId}
                onNavigate={handleNavigate}
                t={t}
                lang={lang}
                role={role}
                currentUser={currentUser}
              />
            )}

            {(view === "sop" || view === "sop_composer") && isViewAllowedForRole("sop", activeRole) && (
              <SopView
                onNavigate={handleNavigate}
                t={t}
                lang={lang}
                role={role}
                currentUser={currentUser}
                initialMode={view === "sop_composer" ? "composer" : "list"}
              />
            )}

            {(view === "reports" || view === "department_report") && (
              <ReportsView
                onNavigate={handleNavigate}
                t={t}
                lang={lang}
                role={role}
                currentUser={currentUser}
                initialMode={view === "department_report" ? "department" : undefined}
              />
            )}

            {view === "admin" && isViewAllowedForRole("admin", activeRole) && (
              <AdminView
                onNavigate={handleNavigate}
                t={t}
                lang={lang}
              />
            )}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
