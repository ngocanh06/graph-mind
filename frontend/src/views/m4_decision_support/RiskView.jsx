import React, { useState, useEffect } from "react";
import {
  Clock, TrendingDown, AlertTriangle, CheckCircle2,
  Bot, Check, ShieldAlert, Sparkles, Filter, RefreshCw,
  FileText, ExternalLink, ShieldCheck, ArrowRight, Database
} from "lucide-react";
import { PageHeader, Card, Badge, Button, EmptyState } from "../../components/ui";
import { fetchRiskAlerts, resolveRiskAlert } from "../../services/api";

function formatDocName(rawName) {
  if (!rawName) return "";
  let name = String(rawName).trim();
  name = name.replace(/\.(pdf|txt|docx|json)$/i, "");

  // Match pattern: COMPANY,INC_MM_DD_YYYY-EX-xx.x-AGREEMENT NAME(x)
  const cuadMatch = name.match(/^([A-Z0-9,.\s&]+?)_[0-9_]+-(?:EX-[0-9\.]+-)?(.+)$/i);
  if (cuadMatch) {
    let org = cuadMatch[1]
      .replace(/[,_]+/g, " ")
      .replace(/\bINC\b/i, "Inc.")
      .replace(/\bCORP\b/i, "Corp.")
      .replace(/\bLLC\b/i, "LLC")
      .replace(/\bLTD\b/i, "Ltd.")
      .trim();
    org = org.replace(/ADUROBIOTECH/i, "Aduro Biotech")
             .replace(/BIOAMBER/i, "BioAmber")
             .replace(/ATENTOSA/i, "Atento SA")
             .replace(/MARTINMIDSTREAM/i, "Martin Midstream");

    let docType = cuadMatch[2].replace(/[_-]+/g, " ").replace(/\(\d+\)/g, "").trim();
    docType = docType.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase());

    const yearMatch = rawName.match(/_(\d{4})[-_]|_(\d{2})_(\d{2})_(\d{4})/);
    const year = yearMatch ? (yearMatch[4] || yearMatch[1]) : "";
    const yearStr = year ? ` (${year})` : "";
    return `${org} — ${docType}${yearStr}`;
  }

  if (name.includes("—") || name.includes(" - ")) {
    return name.replace(/\.pdf$/i, "");
  }

  return name.replace(/[_-]+/g, " ");
}

function cleanAlertTitle(title, docId) {
  if (!title) return "";
  if (!docId) return title;
  const cleanDoc = formatDocName(docId);
  if (title.includes("thiếu điều khoản Giới hạn trách nhiệm") || title.includes("Limitation of Liability")) {
    return `Hợp đồng ${cleanDoc} thiếu điều khoản Giới hạn trách nhiệm`;
  }
  if (title.includes("thiếu điều khoản Chấm dứt") || title.includes("Termination")) {
    return `Hợp đồng ${cleanDoc} thiếu điều khoản Chấm dứt hợp đồng`;
  }
  if (title.includes("bồi hoàn thiệt hại") || title.includes("Indemnif")) {
    return `Hợp đồng ${cleanDoc} thiếu điều khoản Bồi hoàn thiệt hại`;
  }
  if (docId) {
    const rawBase = docId.replace(/\.(pdf|docx|txt)$/i, "");
    if (title.includes(docId)) return title.replace(docId, cleanDoc);
    if (title.includes(rawBase)) return title.replace(rawBase, cleanDoc);
    const spaceBase = rawBase.replace(/[_-]+/g, " ");
    if (title.includes(spaceBase)) return title.replace(spaceBase, cleanDoc);
  }
  return title;
}

function cleanAlertDescription(desc, docId) {
  if (!desc) return "";
  if (!docId) return desc;
  const cleanDoc = formatDocName(docId);
  const rawBase = docId.replace(/\.(pdf|docx|txt)$/i, "");
  const spaceBase = rawBase.replace(/[_-]+/g, " ");
  let clean = desc;
  clean = clean.split(docId).join(cleanDoc);
  clean = clean.split(rawBase).join(cleanDoc);
  clean = clean.split(spaceBase).join(cleanDoc);
  clean = clean.replace(/hợp đồng\s+hợp đồng/gi, "hợp đồng");
  return clean;
}

export default function RiskView({ onNavigate, lang = "vi", role = "executive", currentUser }) {
  const isVi = lang === "vi";
  
  // 3-Tier Enterprise Role Matrix (SRS BR-02, BR-05, UC.20, US34, US23)
  const normRole = String(role || currentUser?.role || currentUser?.id || "executive").toLowerCase();
  const isExecOrAdmin = normRole === "executive" || normRole === "it_admin" || normRole === "admin" || normRole === "ceo" || normRole === "cfo" || currentUser?.id === "executive" || currentUser?.id === "it_admin" || currentUser?.id === "admin";
  const isManager = normRole === "knowledge_manager" || normRole === "manager" || normRole === "lead" || currentUser?.id === "knowledge_manager";

  const userDept = currentUser?.department || (isVi ? "Kinh doanh & Bán hàng" : "Sales & BD");

  const [filter, setFilter] = useState("all");
  const [resolved, setResolved] = useState({});
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [rbacInfo, setRbacInfo] = useState(null);
  const [isLoadingLive, setIsLoadingLive] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadAlerts = async () => {
    setIsLoadingLive(true);
    setLoadError(null);
    try {
      const res = await fetchRiskAlerts(currentUser || role, currentUser?.department || "Kinh doanh");
      if (res && res.success) {
        setLiveAlerts(Array.isArray(res.data) ? res.data : []);
        setSummary(res.summary || null);
        setRbacInfo(res.rbac || null);
      } else {
        setLiveAlerts([]);
        setLoadError(isVi ? "Không thể tải cảnh báo từ máy chủ." : "Failed to load alerts from server.");
      }
    } catch (err) {
      console.warn("[RiskView] Failed to fetch live alerts:", err);
      setLiveAlerts([]);
      setLoadError(isVi ? "Lỗi kết nối máy chủ cảnh báo rủi ro." : "Risk alert service unavailable.");
    } finally {
      setIsLoadingLive(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [role, currentUser]);

  const rawAlerts = liveAlerts;
  const allowLegal = rbacInfo ? Boolean(rbacInfo.allowLegal) : (isExecOrAdmin || (isManager && /pháp chế|legal/i.test(userDept)));

  const isFinancialAlert = (a) =>
    ["financial_risk", "order_drop", "FINANCIAL_RISK", "NEGATIVE_MARGIN", "ABNORMAL_DISCOUNT"].includes(a.category);
  const isLegalAlert = (a) =>
    ["legal_risk", "legal_anomaly", "LEGAL_COMPLIANCE", "contract_expiring"].includes(a.category);
  const isCriticalAlert = (a) =>
    (a.severity || "").toLowerCase() === "critical" || a.variant === "danger" || a.variant === "critical";

  const activeAlerts = rawAlerts.filter((a) => !resolved[a.id]);
  const countFinancial = activeAlerts.filter(isFinancialAlert).length;
  const countLegal = activeAlerts.filter(isLegalAlert).length;
  const countHigh = activeAlerts.filter(isCriticalAlert).length;

  const visible = activeAlerts.filter((a) => {
    if (filter === "financial_risk") return isFinancialAlert(a);
    if (filter === "legal_risk") return isLegalAlert(a);
    if (filter === "high") return isCriticalAlert(a);
    return true;
  });

  const handleResolve = async (id) => {
    setResolved((prev) => ({ ...prev, [id]: true }));
    try {
      await resolveRiskAlert(id, currentUser || role);
    } catch (err) {
      console.warn("[RiskView] Persist resolve failed:", err);
      setResolved((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const filterBtns = isExecOrAdmin
    ? [
        { key: "all", label: `${isVi ? "Tất cả cảnh báo vĩ mô" : "All Enterprise Alerts"} (${activeAlerts.length})` },
        { key: "high", label: `${isVi ? "Mức độ Nghiêm trọng" : "Critical"} (${countHigh})`, variant: "danger" },
        { key: "legal_risk", label: `${isVi ? "Rủi ro Pháp lý" : "Legal Risks"} (${countLegal})`, variant: "purple" },
        { key: "financial_risk", label: `${isVi ? "Rủi ro Tài chính & Giá vốn" : "Financial & Margin Risks"} (${countFinancial})`, variant: "warning" },
      ]
    : isManager
    ? [
        { key: "all", label: `${isVi ? "Tất cả cảnh báo phòng ban" : "All Department Alerts"} (${activeAlerts.length})` },
        { key: "high", label: `${isVi ? "Mức độ Cao" : "Critical"} (${countHigh})`, variant: "danger" },
        ...(allowLegal ? [{ key: "legal_risk", label: `${isVi ? "Rủi ro Pháp lý" : "Legal Risks"} (${countLegal})`, variant: "purple" }] : []),
        { key: "financial_risk", label: `${isVi ? "Rủi ro Tài chính" : "Financial Risks"} (${countFinancial})`, variant: "warning" },
      ]
    : [
        { key: "all", label: `${isVi ? "Cảnh báo Kinh doanh & Giá vốn" : "All Sales Alerts"} (${activeAlerts.length})` },
        { key: "high", label: `${isVi ? "Mức độ Cao" : "Critical"} (${countHigh})`, variant: "danger" },
        { key: "financial_risk", label: `${isVi ? "Rủi ro Giá vốn & Chiết khấu" : "Margin & Discount Risks"} (${countFinancial})`, variant: "warning" },
      ];

  const pageTitle = isExecOrAdmin
    ? (isVi ? "Trung tâm Cảnh báo Rủi ro" : "Risk & Alert Center")
    : isManager
    ? (isVi ? `Trung tâm Cảnh báo Rủi ro: ${userDept}` : `Department Risk Center: ${currentUser?.departmentEn || userDept}`)
    : (isVi ? "Cảnh báo Rủi ro Phòng Kinh doanh" : "Sales Department Risk Alerts");

  return (
    <div style={{ background: "var(--base, #F8FAFC)", minHeight: "100%", padding: "28px 32px 48px", boxSizing: "border-box" }}>
      <div style={{ maxWidth: 1400, margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px" }}>

        {/* ── HEADER TOOLBAR ─────────────────────────────────── */}
        <PageHeader
          title={pageTitle}
          actions={
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
              {filterBtns.map(({ key, label, variant }) => {
                const isActive = filter === key;
                return (
                  <Button
                    key={key}
                    variant={isActive ? (variant || "primary") : "secondary"}
                    size="sm"
                    onClick={() => setFilter(key)}
                  >
                    {label}
                  </Button>
                );
              })}
            </div>
          }
        />

        {/* ── THỐNG KÊ TỔNG QUAN THEO NHÓM VAI TRÒ ───────────── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            gap: "16px",
          }}
        >
          {/* Card 1: Rủi ro Tài chính & Giá vốn */}
          <div
            style={{
              background: "var(--surface, #FFFFFF)",
              border: "1px solid var(--border, #E2E8F0)",
              borderRadius: "12px",
              padding: "18px 20px",
              display: "flex",
              alignItems: "flex-start",
              gap: "14px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                background: "rgba(220,38,38,0.1)",
                color: "#DC2626",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                marginTop: 2,
              }}
            >
              <TrendingDown size={22} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-3, #64748B)" }}>
                {isVi ? "Rủi ro tài chính & giá vốn" : "Financial & Margin Risks"}
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginTop: "4px", marginBottom: "2px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "26px", fontWeight: 800, color: "var(--text-1, #0F172A)", lineHeight: 1 }}>
                  {countFinancial}
                </span>
                <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-1, #0F172A)", lineHeight: 1.3 }}>
                  {isVi ? "Đơn hàng bất thường" : "Anomalous Orders"}
                </span>
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-3, #64748B)", marginTop: "2px", lineHeight: 1.4 }}>
                {summary?.negativeMarginOrders
                  ? (isVi
                      ? `${summary.negativeMarginOrders.toLocaleString()} đơn bán dưới giá vốn trên Neo4j`
                      : `${summary.negativeMarginOrders.toLocaleString()} below-cost orders in Neo4j`)
                  : (isVi ? "Bán dưới giá vốn, chiết khấu vượt trần & sụt giảm VIP" : "Below-cost sales, discount spikes & VIP drops")}
              </div>
            </div>
          </div>

          {/* Card 2: Rủi ro Pháp lý & Hợp đồng */}
          <div
            style={{
              background: "var(--surface, #FFFFFF)",
              border: "1px solid var(--border, #E2E8F0)",
              borderRadius: "12px",
              padding: "18px 20px",
              display: "flex",
              alignItems: "flex-start",
              gap: "14px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                background: "rgba(139,92,246,0.1)",
                color: "#8B5CF6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                marginTop: 2,
              }}
            >
              <ShieldAlert size={22} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-3, #64748B)" }}>
                {isVi ? "Rủi ro điều khoản pháp lý" : "Legal Compliance Exposure"}
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginTop: "4px", marginBottom: "2px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "26px", fontWeight: 800, color: "var(--text-1, #0F172A)", lineHeight: 1 }}>
                  {countLegal}
                </span>
                <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-1, #0F172A)", lineHeight: 1.3 }}>
                  {isVi ? "Hợp đồng thiếu điều khoản" : "Contracts Lacking Clauses"}
                </span>
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-3, #64748B)", marginTop: "2px", lineHeight: 1.4 }}>
                {allowLegal
                  ? (summary?.totalAnalyzedContracts
                      ? (isVi
                          ? `${summary.missingLiability} thiếu trần bồi thường, ${summary.missingTermination} thiếu chấm dứt / ${summary.totalAnalyzedContracts} HĐ`
                          : `${summary.missingLiability} no liability cap, ${summary.missingTermination} no termination / ${summary.totalAnalyzedContracts} contracts`)
                      : (isVi ? "Theo dõi điều khoản bảo vệ trên đồ thị Neo4j" : "Tracked via Neo4j clause graph"))
                  : (isVi ? "Phạm vi dữ liệu thuộc phòng Pháp chế & Ban Điều hành" : "Scoped to Legal Department & Executives")}
              </div>
            </div>
          </div>

          {/* Card 3: Cảnh báo Mức độ Nghiêm trọng */}
          <div
            style={{
              background: "var(--surface, #FFFFFF)",
              border: "1px solid var(--border, #E2E8F0)",
              borderRadius: "12px",
              padding: "18px 20px",
              display: "flex",
              alignItems: "flex-start",
              gap: "14px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                background: "rgba(217,119,6,0.1)",
                color: "#D97706",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                marginTop: 2,
              }}
            >
              <AlertTriangle size={22} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-3, #64748B)" }}>
                {isVi ? "Cảnh báo mức độ nghiêm trọng" : "Critical Severity Alerts"}
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginTop: "4px", marginBottom: "2px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "26px", fontWeight: 800, color: "var(--text-1, #0F172A)", lineHeight: 1 }}>
                  {countHigh}
                </span>
                <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-1, #0F172A)", lineHeight: 1.3 }}>
                  {isVi ? "Cảnh báo ưu tiên cao" : "High Priority Alerts"}
                </span>
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-3, #64748B)", marginTop: "2px", lineHeight: 1.4 }}>
                {isVi ? "Cần phê duyệt & chỉ đạo xử lý từ Ban Điều hành" : "Requires Executive review & guidance"}
              </div>
            </div>
          </div>
        </div>

        {/* ── ALERTS LIST / EMPTY STATE ─────────────────────── */}
        {isLoadingLive ? (
          <EmptyState
            icon={RefreshCw}
            title={isVi ? "Đang truy vấn cảnh báo từ đồ thị tri thức Neo4j..." : "Loading live risk alerts from Neo4j..."}
            description={isVi ? "Hệ thống đang kiểm tra biên lợi nhuận, chiết khấu, doanh số VIP và điều khoản hợp đồng." : "Analyzing margins, discounts, VIP trends and contract clauses."}
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title={loadError || (isVi ? "Không còn cảnh báo rủi ro tồn đọng" : "No active risk alerts remaining")}
            description={
              loadError
                ? (isVi ? "Vui lòng kiểm tra kết nối backend và thử tải lại." : "Please verify backend connectivity and retry.")
                : isExecOrAdmin
                ? (isVi
                    ? "Toàn bộ hợp đồng và các giao dịch kinh doanh trên đồ thị tri thức đều an toàn, nằm trong biên độ tuân thủ chuẩn."
                    : "All enterprise contracts and business orders on the knowledge graph are safe and compliant.")
                : isManager
                ? (isVi
                    ? `Toàn bộ hợp đồng và hoạt động kinh doanh thuộc phạm vi ${userDept} đang vận hành ổn định.`
                    : `All contracts and activities within ${userDept} are running within normal parameters.`)
                : (isVi
                    ? "Toàn bộ giao dịch phòng Kinh doanh trong phạm vi phân quyền đều đã được xử lý hoặc ở trạng thái an toàn."
                    : "All assigned sales orders remain safe or resolved.")
            }
            actionLabel={isVi ? "Tải lại dữ liệu" : "Reload alerts"}
            onAction={() => { setFilter("all"); loadAlerts(); }}
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {visible.map((alert) => {
              const AlertIcon = alert.Icon || (alert.category === "legal_risk" ? ShieldAlert : (alert.category === "financial_risk" ? TrendingDown : AlertTriangle));
              return (
                <Card
                  key={alert.id}
                  padding="20px 24px"
                  style={{
                    position: "relative",
                    overflow: "hidden",
                    borderLeft: `4px solid ${
                      alert.variant === "danger"
                        ? "var(--red, #DC2626)"
                        : alert.variant === "warning"
                        ? "var(--amber, #D97706)"
                        : "#8B5CF6"
                    }`,
                  }}
                >
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flex: 1, minWidth: 0 }}>
                      <div style={{
                        width: 42,
                        height: 42,
                        borderRadius: 10,
                        background: alert.variant === "danger" ? "var(--red-soft, rgba(220,38,38,0.08))" : "var(--amber-soft, rgba(217,119,6,0.08))",
                        color: alert.variant === "danger" ? "var(--red, #DC2626)" : "var(--amber, #D97706)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0
                      }}>
                        <AlertIcon size={20} strokeWidth={2.2} />
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 0 }}>
                        {/* Badges */}
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <Badge variant={alert.variant} dot>
                            {alert.badgeLabel}
                          </Badge>
                          {alert.detectedAt && (
                            <span style={{ fontSize: 11.5, color: "var(--text-3, #64748B)" }}>
                              • {alert.detectedAt}
                            </span>
                          )}
                        </div>

                        {/* Title */}
                        <h3 style={{
                          fontSize: 15,
                          fontWeight: 700,
                          color: "var(--text-1, #0F172A)",
                          margin: "2px 0 0 0",
                          fontFamily: "var(--f-display, inherit)"
                        }}>
                          {cleanAlertTitle(alert.title, alert.docId)}
                        </h3>

                        {/* Description */}
                        <p style={{
                          fontSize: 13,
                          color: "var(--text-2, #334155)",
                          lineHeight: 1.55,
                          margin: "2px 0 8px 0"
                        }}>
                          {cleanAlertDescription(alert.description, alert.docId)}
                        </p>

                        {/* Metadata: Clean & Non-redundant */}
                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "14px", fontSize: 12, color: "var(--text-3, #64748B)" }}>
                          {(alert.meta || [])
                            .filter(m => !m.label?.includes("Tệp văn bản") && !m.label?.includes("Document File"))
                            .map((m, mIdx) => {
                              const isDocLink = m.isLink || m.label?.includes("Trích dẫn") || m.label?.includes("Nguồn");
                              const displayVal = isDocLink ? formatDocName(m.value || alert.docId) : m.value;
                              return (
                                <div key={mIdx} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                                  <span>{isDocLink ? (isVi ? "Hồ sơ gốc:" : "Source:") : m.label}</span>
                                  {isDocLink && (alert.docId || alert.aliasId) ? (
                                    <span
                                      onClick={() => onNavigate?.("documents", alert.docId || alert.aliasId)}
                                      style={{
                                        color: "var(--primary, #2563EB)",
                                        cursor: "pointer",
                                        textDecoration: "underline",
                                        fontWeight: 600,
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 3
                                      }}
                                      title={m.value}
                                    >
                                      <span>{displayVal}</span>
                                      <ExternalLink size={11} />
                                    </span>
                                  ) : (
                                    <strong style={{ color: m.highlight || "var(--text-1, #0F172A)" }}>{displayVal}</strong>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={Bot}
                        onClick={() => {
                          const targetFile = alert.docId || alert.contractId;
                          const query = (alert.category === "legal_risk" || alert.contractId || (targetFile && (targetFile.includes(".") || alert.aliasId)))
                            ? (isVi
                                ? `Đọc nội dung và phân tích rủi ro thực tế của tài liệu ${targetFile}, chỉ ra các lỗ hổng và đề xuất phương án bảo vệ`
                                : `Read content and analyze real risks of document ${targetFile}, identify vulnerabilities and suggest mitigations`)
                            : alert.orderId
                            ? (() => {
                                const cust = alert.meta?.find(m => m.label?.includes("Khách hàng") || m.label?.includes("Customer"))?.value || "";
                                const val = alert.meta?.find(m => m.label?.includes("Lỗ") || m.label?.includes("Giá trị") || m.label?.includes("Chiết khấu"))?.value || "";
                                return isVi
                                  ? `Phân tích đơn hàng Order #${alert.orderId}${cust ? ` của khách hàng ${cust}` : ""}${val ? ` (${val})` : ""} và đề xuất giải pháp kiểm soát giá vốn, chiết khấu trên đồ thị tri thức Neo4j`
                                  : `Analyze Order #${alert.orderId}${cust ? ` for customer ${cust}` : ""}${val ? ` (${val})` : ""} and review cost controls and discount policy in Neo4j`;
                              })()
                            : (isVi
                                ? `Phân tích cảnh báo rủi ro: ${alert.title}`
                                : `Analyze risk alert: ${alert.title}`);
                          onNavigate?.("copilot", { query });
                        }}
                      >
                        {isVi ? "Xử lý với Copilot" : "Ask Copilot"}
                      </Button>

                      {(alert.docId || alert.aliasId) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={ExternalLink}
                          onClick={() => onNavigate?.("documents", alert.docId || alert.aliasId)}
                        >
                          {isVi ? "Xem hồ sơ" : "View Doc"}
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Check}
                        style={{ color: "#059669", background: "rgba(5, 150, 105, 0.08)", border: "1px solid rgba(5, 150, 105, 0.2)" }}
                        onClick={() => handleResolve(alert.id)}
                      >
                        {isVi ? "Đã xử lý" : "Resolved"}
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
