/**
 * Graph Mind — API Service
 * Communicates with Python FastAPI backend (port 5000) with offline fallback
 */

const _defaultApiHost =
  typeof window !== "undefined" && window.location?.hostname
    ? window.location.hostname
    : "127.0.0.1";

export const API_ORIGIN = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE) ||
  `http://${_defaultApiHost}:5000`
).replace(/\/+$/, "");
export const API_BASE = `${API_ORIGIN}/api`;

// Automatically attach HttpOnly auth cookies (credentials: "include") for all backend API requests
if (typeof window !== "undefined" && typeof window.fetch === "function" && !window.__aegisFetchWrapped) {
  const _origFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    try {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      const isBackendUrl =
        url.startsWith(API_ORIGIN) ||
        url.startsWith("/api/") ||
        /^https?:\/\/(localhost|127\.0\.0\.1):5000\//.test(url);
      if (isBackendUrl && !init.credentials) {
        return _origFetch(input, { ...init, credentials: "include" });
      }
    } catch {}
    return _origFetch(input, init);
  };
  window.__aegisFetchWrapped = true;
}

export function triggerConcurrentLoginKicked(message) {
  const kickMsg = message || "Tài khoản của bạn vừa được đăng nhập từ một thiết bị hoặc trình duyệt khác. Bạn đã được tự động đăng xuất để bảo vệ dữ liệu.";
  try {
    localStorage.removeItem("aegis_token");
    localStorage.removeItem("aegis_auth_user");
    localStorage.removeItem("aegis_user");
    localStorage.removeItem("access_token");
    sessionStorage.setItem("aegis_kicked_notice", kickMsg);
  } catch (e) {}

  window.dispatchEvent(
    new CustomEvent("graphmind:concurrent-login-kicked", {
      detail: { message: kickMsg }
    })
  );
}


export async function fetchHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Graph Mind] Python backend unreachable, using local cache.");
  }
  return null;
}

export async function fetchSignals() {
  const hasSession = typeof localStorage !== "undefined" && Boolean(localStorage.getItem("aegis_auth_user") || localStorage.getItem("aegis_token"));
  if (!hasSession) return null;
  try {
    const res = await fetch(`${API_BASE}/signals`, { headers: getAuthHeaders(), credentials: "include" });
    if (res.ok) return await res.json();
  } catch (e) { }
  return null;
}

export async function fetchEntities() {
  const hasSession = typeof localStorage !== "undefined" && Boolean(localStorage.getItem("aegis_auth_user") || localStorage.getItem("aegis_token"));
  if (!hasSession) return null;
  try {
    const res = await fetch(`${API_BASE}/graph/entities`, { headers: getAuthHeaders(), credentials: "include" });
    if (res.ok) return await res.json();
  } catch (e) { }
  return null;
}

export async function verifyEntityApi(entityId, verified, auditor = "Dieu Hoang (CFO)", currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/graph/verify`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify({ entityId, verified, auditor })
    });
    if (res.ok) return await res.json();
  } catch (e) { }
  return null;
}

export async function saveEntityPropertiesApi(entityId, properties, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/graph/entity/${encodeURIComponent(entityId)}/properties`, {
      method: "PUT",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify(properties)
    });
    if (res.ok) return await res.json();
  } catch (e) { }
  return null;
}

export function getValidTokenForUser(currentUser = null) {
  const token = localStorage.getItem("aegis_token");
  if (!token) return "";
  let user = currentUser;
  if (!user) {
    try {
      const saved = localStorage.getItem("aegis_user");
      if (saved) user = JSON.parse(saved);
    } catch (e) {}
  }
  if (!user) return token;
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );
    const tokenRole = (payload.role || "").toLowerCase();
    const tokenUser = (payload.username || "").toLowerCase();
    const tokenEmail = (payload.email || "").toLowerCase();
    const userRole = (user.id || user.role || "").toLowerCase();
    const aliases = (user.aliases || []).map((a) => String(a).toLowerCase());
    const sameRole = !tokenRole || !userRole || tokenRole === userRole;
    const sameIdentity =
      !tokenUser ||
      tokenUser === (user.username || "").toLowerCase() ||
      (tokenEmail && tokenEmail === (user.email || "").toLowerCase()) ||
      aliases.includes(tokenUser) ||
      (tokenEmail && aliases.includes(tokenEmail));
    if (!sameRole || !sameIdentity) {
      localStorage.removeItem("aegis_token");
      localStorage.removeItem("aegis_auth_user");
      return "";
    }
  } catch (e) {}
  return token;
}

export function getAuthHeaders(currentUser = null) {
  const headers = { "Content-Type": "application/json" };
  let user = currentUser;
  if (!user) {
    try {
      const saved = localStorage.getItem("aegis_user");
      if (saved) user = JSON.parse(saved);
    } catch (e) {}
  }
  const token = getValidTokenForUser(user);
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (user) {
    if (user.email) headers["X-User-Email"] = user.email;
    if (user.username) headers["X-User-Name"] = user.username;
    if (user.id) headers["X-User-Id"] = user.id;
    if (user.department) headers["X-User-Dept"] = encodeURIComponent(user.department);
    if (user.role || user.roleKey) headers["X-User-Role"] = user.roleKey || user.role;
    if (user.roleKey) headers["X-User-RoleKey"] = user.roleKey;
  }
  return headers;
}

export async function fetchCopilotSessions(mode = "personal", currentUser = null) {
  try {
    const query = mode ? `?mode=${encodeURIComponent(mode)}` : "";
    const res = await fetch(`${API_BASE}/copilot/sessions${query}`, {
      headers: getAuthHeaders(currentUser)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Copilot] fetchCopilotSessions failed:", e);
  }
  return null;
}

export async function pinCopilotSession(sessionId, isPinned = true, notes = "", department = null, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/copilot/sessions/${encodeURIComponent(sessionId)}/pin`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify({
        is_pinned: isPinned,
        notes: notes || undefined,
        department: department || currentUser?.department || undefined,
        is_shared: true,
      })
    });
    if (res.ok) return await res.json();
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Không thể cập nhật trạng thái ghim phiên hội thoại");
  } catch (e) {
    console.warn("[Copilot] pinCopilotSession failed:", e);
    throw e;
  }
}

export async function createCopilotSession(title = "Cuộc hội thoại mới", currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/copilot/sessions`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify({ title })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Copilot] createCopilotSession failed:", e);
  }
  return null;
}

export async function fetchCopilotSessionDetail(sessionId, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/copilot/sessions/${encodeURIComponent(sessionId)}`, {
      headers: getAuthHeaders(currentUser)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Copilot] fetchCopilotSessionDetail failed:", e);
  }
  return null;
}

export async function deleteCopilotSession(sessionId, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/copilot/sessions/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
      headers: getAuthHeaders(currentUser)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Copilot] deleteCopilotSession failed:", e);
  }
  return null;
}


export async function queryCopilot(query, lang = "vi", sessionId = null, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/copilot/ask`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify({ query, lang, session_id: sessionId })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Copilot] queryCopilot failed:", e);
  }
  return null;
}

export async function loginApi(identifier, password) {
  const res = await fetch(`${API_BASE}/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || "Đăng nhập không thành công.");
  }
  return data;
}

export async function getCurrentUserApi(token) {
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE}/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) return await res.json();
    if (res.status === 401) {
      // Clone để đọc body (fetch body chỉ đọc 1 lần)
      const clonedRes = res.clone();
      // Ưu tiên kiểm tra header X-Error-Code (nhanh, không lỗi parse)
      const headerCode = res.headers.get("X-Error-Code");
      if (headerCode === "CONCURRENT_LOGIN_KICKED") {
        triggerConcurrentLoginKicked();
        return null;
      }
      // Fallback: parse JSON body
      try {
        const errData = await clonedRes.json();
        // Backend main.py handler trả về: {"detail": "...", "error_code": "CONCURRENT_LOGIN_KICKED"}
        const errorCode = errData?.error_code
          || errData?.detail?.error_code;
        if (errorCode === "CONCURRENT_LOGIN_KICKED") {
          const msg = typeof errData?.detail === "string"
            ? errData.detail
            : (errData?.detail?.message || errData?.message);
          triggerConcurrentLoginKicked(msg || undefined);
          return null;
        }
      } catch (_e) {}
    }
  } catch (e) { }
  return null;
}

// ============================================================================
// NEO4J GRAPH API (LIVE REAL DATA)
// ============================================================================

export async function fetchNeo4jStatus(role = null) {
  try {
    let url = `${API_BASE}/neo4j/status`;
    if (role) url += `?role=${encodeURIComponent(role)}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Neo4j] status error:", e);
  }
  return null;
}

export async function fetchNeo4jGraph(limit = 100, relLimit = 200, label = null, domain = null, relType = null, role = null) {
  try {
    let url = `${API_BASE}/neo4j/graph?limit=${limit}&rel_limit=${relLimit}`;
    if (label && label !== "ALL") url += `&label=${encodeURIComponent(label)}`;
    if (domain && domain !== "ALL") url += `&domain=${encodeURIComponent(domain)}`;
    if (relType && relType !== "ALL") url += `&rel_type=${encodeURIComponent(relType)}`;
    if (role) url += `&role=${encodeURIComponent(role)}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Neo4j] fetchNeo4jGraph error:", e);
  }
  return null;
}

export async function expandNeo4jNode(nodeId, limit = 25, role = null) {
  try {
    let url = `${API_BASE}/neo4j/expand/${encodeURIComponent(nodeId)}?limit=${limit}`;
    if (role) url += `&role=${encodeURIComponent(role)}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Neo4j] expandNeo4jNode error:", e);
  }
  return null;
}

export async function fetchNeo4jNode(nodeId, role = null) {
  try {
    let url = `${API_BASE}/neo4j/node/${encodeURIComponent(nodeId)}`;
    if (role) url += `?role=${encodeURIComponent(role)}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Neo4j] fetchNeo4jNode error:", e);
  }
  return null;
}

export async function searchNeo4jNodes(query, limit = 25, role = null) {
  try {
    let url = `${API_BASE}/neo4j/search?q=${encodeURIComponent(query)}&limit=${limit}`;
    if (role) url += `&role=${encodeURIComponent(role)}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Neo4j] searchNeo4jNodes error:", e);
  }
  return null;
}

export async function runCypherQuery(cypher, params = {}) {
  try {
    const res = await fetch(`${API_BASE}/neo4j/cypher`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ cypher, params })
    });
    if (res.ok) {
      const data = await res.json();
      return data.data || [];
    }
  } catch (e) {
    console.warn("[Neo4j] runCypherQuery error:", e);
  }
  return null;
}

// ============================================================================
// QDRANT VECTOR API (LIVE REAL DATA)
// ============================================================================

export async function fetchQdrantStatus() {
  try {
    const res = await fetch(`${API_BASE}/qdrant/status`, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Qdrant] fetchQdrantStatus error:", e);
  }
  return null;
}

export async function fetchQdrantCollections() {
  try {
    const res = await fetch(`${API_BASE}/qdrant/collections`, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Qdrant] fetchQdrantCollections error:", e);
  }
  return null;
}

export async function fetchQdrantPoints(collection, limit = 20, offset = 0) {
  try {
    let url = `${API_BASE}/qdrant/points?limit=${limit}&offset=${offset}`;
    if (collection) url += `&collection=${encodeURIComponent(collection)}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Qdrant] fetchQdrantPoints error:", e);
  }
  return null;
}

export async function searchQdrant(query, collection = null, top_k = 10) {
  try {
    const res = await fetch(`${API_BASE}/vector-search`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ query, collection, top_k, limit: top_k })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Qdrant] searchQdrant error:", e);
  }
  return null;
}

// ============================================================================
// COMBINED KNOWLEDGE EXPLORER API (NEO4J + QDRANT)
// ============================================================================

export async function searchKnowledgeExplorer(query, top_k = 8, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/knowledge-explorer/search?query=${encodeURIComponent(query)}&top_k=${top_k}`, {
      method: "POST",
      headers: getAuthHeaders(currentUser)
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Explorer] searchKnowledgeExplorer error:", e);
  }
  return null;
}

// ============================================================================
// REPOSITORY DOCUMENTS & ADVENTUREWORKS (REAL DATA)
// ============================================================================

export async function fetchRepositoryDocuments(params = {}, currentUser = null) {
  try {
    const sp = new URLSearchParams();
    if (params.search) sp.set("search", params.search);
    if (params.doc_type && params.doc_type !== "ALL") sp.set("doc_type", params.doc_type);
    if (params.dept && params.dept !== "ALL") sp.set("dept", params.dept);
    if (params.status && params.status !== "ALL") sp.set("status", params.status);
    if (params.sort_by && params.sort_by !== "default") sp.set("sort_by", params.sort_by);
    if (params.new_only) sp.set("new_only", "true");
    if (params.limit) sp.set("limit", params.limit);
    if (params.offset !== undefined) sp.set("offset", params.offset);

    const res = await fetch(`${API_BASE}/documents?${sp.toString()}`, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Repository] fetchRepositoryDocuments error:", e);
  }
  return null;
}

export async function fetchDocumentDetail(docId, currentUser = null, department = null) {
  try {
    let url = `${API_BASE}/documents/detail?doc_id=${encodeURIComponent(docId)}`;
    if (department) url += `&department=${encodeURIComponent(department)}`;
    const res = await fetch(url, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
    if (res.status === 403 || res.status === 409 || res.status === 422) {
      const errData = await res.json().catch(() => ({}));
      return {
        success: false,
        status: res.status,
        error: errData.error || errData.detail || `Yêu cầu thất bại với mã lỗi ${res.status}`,
        candidates: errData.candidates || []
      };
    }
  } catch (e) {
    console.warn("[Repository] fetchDocumentDetail error:", e);
  }
  return null;
}

export async function fetchDocumentRawBlob(filename, department = "legal", currentUser = null) {
  const sp = new URLSearchParams();
  if (filename) sp.set("filename", filename);
  if (department) sp.set("department", department);

  let res = await fetch(`${API_BASE}/documents/raw?${sp.toString()}`, {
    headers: getAuthHeaders(currentUser),
  });
  if (!res.ok) {
    // Fallback to /documents/download
    res = await fetch(`${API_BASE}/documents/download?${sp.toString()}`, {
      headers: getAuthHeaders(currentUser),
    });
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Không thể nạp nội dung tệp gốc.");
  }
  return await res.blob();
}

export async function downloadDocumentFile(filename, department = "legal", currentUser = null) {
  const sp = new URLSearchParams();
  if (filename) sp.set("filename", filename);
  if (department) sp.set("department", department);

  const res = await fetch(`${API_BASE}/documents/download?${sp.toString()}`, {
    headers: getAuthHeaders(currentUser),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Không thể tải tệp gốc.");
  }
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
  return true;
}

export async function submitDocumentUpload(file, resourceType = "SALES", department = "sales", currentUser = null) {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("resource_type", resourceType);
    formData.append("department_code", department);
    formData.append("action_type", "UPLOAD_NEW");

    const headers = {};
    const token = localStorage.getItem("aegis_token") || localStorage.getItem("access_token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (currentUser?.email) headers["X-User-Email"] = currentUser.email;
    if (currentUser?.username) headers["X-User-Name"] = currentUser.username;
    if (currentUser?.id) headers["X-User-Id"] = currentUser.id;
    if (currentUser?.role || currentUser?.roleKey) headers["X-User-Role"] = currentUser.roleKey || currentUser.role;

    const res = await fetch(`${API_BASE}/documents/submit-upload`, {
      method: "POST",
      headers,
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { success: true, ...data };
    return { success: false, error: data.detail || data.message || `Lỗi tải lên (HTTP ${res.status})` };
  } catch (e) {
    console.warn("[Upload] submitDocumentUpload error:", e);
    return { success: false, error: e.message || "Không thể kết nối đến máy chủ Backend" };
  }
}

export async function fetchMyUploadApprovals(currentUser = null) {
  try {
    const headers = getAuthHeaders(currentUser);
    const res = await fetch(`${API_BASE}/admin/upload-approvals`, {
      headers,
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    return { success: false, items: [], error: data.detail || `HTTP ${res.status}` };
  } catch (e) {
    console.warn("[Approval] fetchMyUploadApprovals error:", e);
    return { success: false, items: [], error: e.message };
  }
}

export async function uploadDocument(file, department = "legal", currentUser = null) {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("department", department);

    const headers = {};
    const token = getValidTokenForUser(currentUser);
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (currentUser?.email) headers["X-User-Email"] = currentUser.email;
    if (currentUser?.username) headers["X-User-Name"] = currentUser.username;
    if (currentUser?.id) headers["X-User-Id"] = currentUser.id;

    const res = await fetch(`${API_BASE}/v1/sync/upload`, {
      method: "POST",
      headers,
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { success: true, ...data };
    return { success: false, error: data.detail || data.message || `Lỗi tải lên (HTTP ${res.status})` };
  } catch (e) {
    console.warn("[Upload] uploadDocument error:", e);
    return { success: false, error: e.message || "Không thể kết nối đến máy chủ Backend" };
  }
}

export async function renameDocument(oldName, newName, department = "legal", currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/documents/rename`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify({
        old_name: oldName,
        new_name: newName,
        department: department
      })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { success: true, ...data };
    return { success: false, error: data.detail || data.message || `Lỗi đổi tên (HTTP ${res.status})` };
  } catch (e) {
    console.warn("[Document] renameDocument error:", e);
    return { success: false, error: e.message || "Không thể kết nối đến máy chủ Backend" };
  }
}

export async function replaceDocument(file, oldName, department = "legal", currentUser = null) {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("old_name", oldName);
    formData.append("department", department);

    const headers = {};
    const token = getValidTokenForUser(currentUser);
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (currentUser?.email) headers["X-User-Email"] = currentUser.email;
    if (currentUser?.username) headers["X-User-Name"] = currentUser.username;
    if (currentUser?.id) headers["X-User-Id"] = currentUser.id;

    const res = await fetch(`${API_BASE}/documents/replace`, {
      method: "POST",
      headers,
      body: formData
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { success: true, ...data };
    return { success: false, error: data.detail || data.message || `Lỗi thay file (HTTP ${res.status})` };
  } catch (e) {
    console.warn("[Document] replaceDocument error:", e);
    return { success: false, error: e.message || "Không thể kết nối đến máy chủ Backend" };
  }
}

export async function deleteDocument(fileName, department = "legal", currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/documents/delete`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify({
        file_name: fileName,
        department: department
      })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { success: true, ...data };
    return { success: false, error: data.detail || data.message || `Lỗi xóa tài liệu (HTTP ${res.status})` };
  } catch (e) {
    console.warn("[Document] deleteDocument error:", e);
    return { success: false, error: e.message || "Không thể kết nối đến máy chủ Backend" };
  }
}


// ============================================================================
// MULTI-FACET SEARCH API (REAL DATABASE DATA)
// ============================================================================

export async function fetchMultiFacetSearch(query = "", mode = "hybrid", dept = "ALL", status = "ALL", limit = 60, currentUser = null, category = "ALL") {
  try {
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    if (mode) sp.set("mode", mode);
    if (dept && dept !== "ALL") sp.set("dept", dept);
    if (status && status !== "ALL") sp.set("status", status);
    if (category && category !== "ALL") sp.set("category", category);
    sp.set("limit", limit);

    const res = await fetch(`${API_BASE}/search?${sp.toString()}`, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
    if (res.status === 403) {
      const errData = await res.json().catch(() => ({}));
      return { success: false, error: errData.detail || "Không có quyền tra cứu phòng ban này (BR-02)." };
    }
  } catch (e) {
    console.warn("[Search] fetchMultiFacetSearch error:", e);
  }
  return null;
}

// ============================================================================
// ASSIGNED CONTRACTS & RISK ALERTS (LIVE DATABASE API)
// ============================================================================

export async function fetchAssignedContracts(role = "standard", dept = "Kinh doanh", limit = 8) {
  try {
    const sp = new URLSearchParams({ role, dept, limit: String(limit) });
    const res = await fetch(`${API_BASE}/contracts/assigned?${sp.toString()}`, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Contracts] fetchAssignedContracts error:", e);
  }
  return null;
}

export async function fetchRiskAlerts(roleOrUser = "standard", dept = "Kinh doanh") {
  try {
    const isUserObj = roleOrUser && typeof roleOrUser === "object";
    const userRole = isUserObj ? (roleOrUser.id || roleOrUser.role || "standard") : roleOrUser;
    const userDept = isUserObj ? (roleOrUser.department || dept) : dept;
    const headers = getAuthHeaders(isUserObj ? roleOrUser : null);

    const sp = new URLSearchParams({ role: userRole, dept: userDept });
    const res = await fetch(`${API_BASE}/dashboard/risk-alerts?${sp.toString()}`, { headers });
    if (res.ok) return await res.json();

    const resFallback = await fetch(`${API_BASE}/risk/alerts?${sp.toString()}`, { headers });
    if (resFallback.ok) return await resFallback.json();
  } catch (e) {
    console.warn("[Risk] fetchRiskAlerts error:", e);
  }
  return null;
}

export async function resolveRiskAlert(alertId, roleOrUser = null) {
  const isUserObj = roleOrUser && typeof roleOrUser === "object";
  const headers = getAuthHeaders(isUserObj ? roleOrUser : null);
  const res = await fetch(`${API_BASE}/dashboard/risk-alerts/${encodeURIComponent(alertId)}/resolve`, {
    method: "POST",
    headers,
  });
  if (!res.ok) throw new Error(`Resolve failed (${res.status})`);
  return await res.json();
}

// ============================================================================
// M1 DATA SYNC — AEGIS LOCAL FILE WATCHER STATUS API
// ============================================================================

export async function fetchWatcherSyncStatus() {
  try {
    const res = await fetch(`${API_ORIGIN}/api/v1/sync/file-watcher/status`, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Watcher] fetchWatcherSyncStatus error:", e);
  }
  return null;
}

export async function triggerMockWatcherDrop(fileName = "HD_CungCap_ThietBi_2026.pdf", department = "Kinh doanh") {
  try {
    const res = await fetch(`${API_ORIGIN}/api/v1/sync/file-watcher/test-event`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ fileName, department })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Watcher] triggerMockWatcherDrop error:", e);
  }
  return null;
}

// ============================================================================
// MODULE 4: EXECUTIVE DECISION SUPPORT & ALERTS (REAL DATABASE DATA)
// ============================================================================

export async function fetchExecutiveKPIs(currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/dashboard/kpis`, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Dashboard] fetchExecutiveKPIs error:", e);
  }
  return null;
}
export async function fetchTopCustomers(limit = 5, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/dashboard/top-customers?limit=${limit}`, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Dashboard] fetchTopCustomers error:", e);
  }
  return null;
}

export async function fetchRevenueTrend(currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/dashboard/revenue-trend`, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Dashboard] fetchRevenueTrend error:", e);
  }
  return null;
}

export async function fetchContractDistribution(currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/dashboard/contract-distribution`, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Dashboard] fetchContractDistribution error:", e);
  }
  return null;
}


export async function fetchRecentActivities(limit = 8, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/dashboard/recent-activities?limit=${limit}`, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Dashboard] fetchRecentActivities error:", e);
  }
  return null;
}

export async function generateExecutiveBriefing(timeframe = "month", focus = "executive", currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/dashboard/briefing`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify({ timeframe, focus })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Dashboard] generateExecutiveBriefing error:", e);
  }
  return null;
}

// ============================================================================
// AGGREGATED DEPARTMENT ACTIVITY REPORT (Proposal Sect. 6.1a, BR-02, BR-04)
// ============================================================================

export async function fetchDepartmentActivityReport(dept = null, timeframe = "today", currentUser = null) {
  try {
    const sp = new URLSearchParams();
    if (dept && dept !== "ALL") sp.set("department", dept);
    if (timeframe) sp.set("timeframe", timeframe);
    const qStr = sp.toString() ? `?${sp.toString()}` : "";
    const res = await fetch(`${API_BASE}/dashboard/department-report${qStr}`, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
    if (res.status === 403) {
      const errData = await res.json().catch(() => ({}));
      return { success: false, status: 403, detail: errData.detail || "Không có quyền truy cập phạm vi phòng ban này (BR-02/BR-04)." };
    }
  } catch (e) {
    console.warn("[Dashboard] fetchDepartmentActivityReport error:", e);
  }
  return null;
}

async function shiftReportCall(path, method, body, currentUser) {
  try {
    const res = await fetch(`${API_BASE}/dashboard/shift-reports${path}`, {
      method,
      headers: getAuthHeaders(currentUser),
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    const detail = Array.isArray(data.detail) ? data.detail.map((d) => d.msg).join("; ") : data.detail;
    return { success: false, status: res.status, detail: detail || "Thao tác thất bại." };
  } catch (e) {
    console.warn("[ShiftReport] error:", e);
    return { success: false, detail: e.message };
  }
}

export const fetchMyShiftReports = (currentUser = null) => shiftReportCall("/mine", "GET", null, currentUser);
export const saveShiftReport = (id, body, currentUser = null) =>
  shiftReportCall(id ? `/${id}` : "", id ? "PUT" : "POST", body, currentUser);
export const submitShiftReport = (id, currentUser = null) => shiftReportCall(`/${id}/submit`, "POST", null, currentUser);

// decision: "approve" | "reject" (reject requires a comment)
export const signoffDepartmentShiftReport = (submissionId, comment = "", currentUser = null, decision = "approve") =>
  shiftReportCall(`/${submissionId}/review`, "POST", { decision, comment }, currentUser);

export const escalateDepartmentReports = (department, currentUser = null) =>
  shiftReportCall("/escalate", "POST", { department }, currentUser);

export const fetchEscalatedReports = (currentUser = null) =>
  shiftReportCall("/escalated", "GET", null, currentUser);

export async function synthesizeDepartmentReport(dept = null, timeframe = "today", currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/dashboard/department-report/synthesize`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify({ department: dept, timeframe }),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[Dashboard] synthesizeDepartmentReport error:", e);
  }
  return null;
}

// ============================================================================
// RBAC & SCOPE CHECK API (FR3, BR-02, BR-04)
// ============================================================================

export async function checkRbacPermission(params = {}, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/v1/rbac/check`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify(params),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[RBAC] checkRbacPermission error:", e);
  }
  return null;
}

// ============================================================================
// MODULE 2: SOP & KNOWLEDGE EDITOR API (FR26, UC.14, BR-04)
// ============================================================================

export async function fetchSopList(params = {}, currentUser = null) {
  try {
    const sp = new URLSearchParams();
    if (params.dept && params.dept !== "ALL") sp.set("dept", params.dept);
    if (params.status && params.status !== "ALL") sp.set("status", params.status);
    if (params.q) sp.set("q", params.q);

    const queryStr = sp.toString() ? `?${sp.toString()}` : "";
    const res = await fetch(`${API_BASE}/sop${queryStr}`, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[SOP] fetchSopList error:", e);
  }
  return null;
}

export async function fetchSopDetail(sopId, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/sop/${encodeURIComponent(sopId)}`, {
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[SOP] fetchSopDetail error:", e);
  }
  return null;
}

export async function saveSopDraft(payload, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/sop`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    console.warn("[SOP] saveSopDraft error:", e);
    return { ok: false, error: e.message };
  }
}

export async function publishSop(payload, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/sop/publish`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    console.warn("[SOP] publishSop error:", e);
    return { ok: false, error: e.message };
  }
}

export async function deleteSop(sopId, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/sop/${encodeURIComponent(sopId)}`, {
      method: "DELETE",
      headers: getAuthHeaders(currentUser),
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    console.warn("[SOP] deleteSop error:", e);
    return { ok: false, error: e.message };
  }
}

// ============================================================================
// MODULE 1: GOOGLE DRIVE & SHEETS CONNECTOR (FR4 & FR19)
// ============================================================================

export async function fetchGoogleConnectorStatus() {
  try {
    const res = await fetch(`${API_ORIGIN}/api/v1/connectors/google/status`, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[GoogleConnector] fetchGoogleConnectorStatus error:", e);
  }
  return null;
}

export async function fetchGoogleAuthUrl() {
  try {
    const res = await fetch(`${API_ORIGIN}/api/v1/connectors/google/auth-url`, { headers: getAuthHeaders() });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[GoogleConnector] fetchGoogleAuthUrl error:", e);
  }
  return null;
}

export async function configureGoogleOAuth(clientId, clientSecret, redirectUri, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/v1/connectors/google/configure`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[GoogleConnector] configureGoogleOAuth error:", e);
  }
  return null;
}

export async function disconnectGoogleOAuth(currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/v1/connectors/google/disconnect`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[GoogleConnector] disconnectGoogleOAuth error:", e);
  }
  return null;
}

export async function mockConnectGoogle(email, organization, currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/v1/connectors/google/mock-connect`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
      body: JSON.stringify({ email, organization })
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[GoogleConnector] mockConnectGoogle error:", e);
  }
  return null;
}

export async function syncGoogleDrive(currentUser = null) {
  try {
    const res = await fetch(`${API_BASE}/v1/connectors/google/sync`, {
      method: "POST",
      headers: getAuthHeaders(currentUser),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn("[GoogleConnector] syncGoogleDrive error:", e);
  }
  return null;
}



