import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Icon from '../../components/ui/Icon';
import { renderAsync } from 'docx-preview';
import {
  fetchRepositoryDocuments,
  fetchDocumentDetail,
  uploadDocument,
  submitDocumentUpload,
  fetchMyUploadApprovals,
  renameDocument,
  replaceDocument,
  deleteDocument,
  downloadDocumentFile,
  fetchDocumentRawBlob
} from '../../services/api';
import { DEPARTMENTS, resolveDepartment, getAllowedDepartmentsForRole } from '../../constants/departments';

// Helper to format CUAD technical filenames into readable company/contract titles
const formatDocTitle = (name) => {
  if (!name) return { main: "", sub: null };
  const clean = name.replace(/\.(pdf|docx|xlsx|csv|txt|json)$/i, "");

  if (name.includes("Hop_Dong_Cung_Cap_Dich_Vu_Phan_Mem")) {
    return { main: "Hợp đồng Cung cấp Dịch vụ Phần mềm (IT)", sub: name };
  }

  // Handle CUAD filenames like MARTINMIDSTREAMPARTNERSLP_01_23_2004-EX-10.3-TRANSPORTATION SERVICES AGREEMENT
  const m = clean.match(/^([^_\d]+?)(?:,?\s*INC|,?\s*CORP|,?\s*LLC|,?\s*LTD)?_[\d_]+-(?:EX-[\d\.]+-)?(.+)$/i);
  if (m) {
    let org = m[1].replace(/[,_]+/g, " ").replace(/\s+/g, " ").trim();
    if (/martin/i.test(org)) org = "Martin Midstream Partners LP";
    else if (/aduro/i.test(org)) org = "Aduro Biotech Inc";
    else if (/bioamber/i.test(org)) org = "Bioamber Inc";
    else if (/atento/i.test(org)) org = "Atento SA";
    else {
      org = org.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    }

    let docType = m[2].replace(/[_-]+/g, " ").replace(/\(\d+\)$/, "").trim();
    docType = docType.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");

    const yearMatch = name.match(/_(\d{4})[-_]/);
    const yearStr = yearMatch ? ` (${yearMatch[1]})` : "";
    return { main: `${org} — ${docType}${yearStr}`, sub: name };
  }

  const parts = clean.split("_");
  if (parts.length >= 2) {
    let company = parts[0].replace(/[,_]+/g, " ").trim();
    company = company.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    let contractType = parts[parts.length - 1];
    if (contractType.includes("-")) {
      const subParts = contractType.split("-");
      contractType = subParts[subParts.length - 1] || contractType;
    }
    contractType = contractType.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    const yearMatch = clean.match(/(20\d{2}|19\d{2})/);
    const yearStr = yearMatch ? ` (${yearMatch[1]})` : "";

    if (contractType && isNaN(contractType) && contractType.length > 2) {
      return { main: `${company} — ${contractType}${yearStr}`, sub: name };
    }
    return { main: `${company}${yearStr}`, sub: name };
  }
  return { main: name, sub: null };
};

export default function DocumentsView({ onNavigate, t, lang, role, currentUser, initialDocId }) {
  const isVi = lang === "vi";
  const isStandard = role === "standard" || role === "sales" || currentUser?.roleKey === "SALES_OPS" || currentUser?.id === "standard";
  const isAdmin = (role === "admin" || role === "it_admin" || currentUser?.roleKey === "IT_ADMIN") && !isStandard;

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [docFilter, setDocFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL");
  const [filterNewest, setFilterNewest] = useState("ALL"); // "ALL" | "NEW_ONLY" | "NEWEST_FIRST" | "NAME_ASC"
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState("grid"); // "grid" | "table"

  // Live Repository Data states
  const [docsList, setDocsList] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [summary, setSummary] = useState({
    total_items: 0,
    indexed_documents: 0,
    pending_documents: 0,
    failed_documents: 0,
    cuad_total: 0,
    cuad_contracts: 0,
    adventureworks_total: 0,
    adventureworks_datasets: 0,
    total_chunks: 0,
    cuad_chunks: 0,
    neo4j_nodes: 0,
    neo4j_relationships: 0,
    departments_count: 5
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(16);
  const [isLoading, setIsLoading] = useState(false);

  // Drawer & Selection state
  const [selectedDocId, setSelectedDocId] = useState(initialDocId || null);
  const [activeDocDetail, setActiveDocDetail] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(Boolean(initialDocId));
  const [isDrawerFullscreen, setIsDrawerFullscreen] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(125);
  const [verifiedDocs, setVerifiedDocs] = useState({});
  const [toastMsg, setToastMsg] = useState("");
  const [reloadTrigger, setReloadTrigger] = useState(0);
  const [drawerError, setDrawerError] = useState("");

  // Visual Document Preview States (Original File vs AI Chunks)
  const [previewTab, setPreviewTab] = useState("original"); // "original" | "chunks"
  const [rawBlob, setRawBlob] = useState(null);
  const [rawBlobUrl, setRawBlobUrl] = useState(null);
  const [isLoadingRaw, setIsLoadingRaw] = useState(false);
  const [rawError, setRawError] = useState("");
  const [isRenderingDocx, setIsRenderingDocx] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const docxContainerRef = useRef(null);

  // Action Menu & Management Modal States
  const [activeMenuDocId, setActiveMenuDocId] = useState(null);

  const [renameModalDoc, setRenameModalDoc] = useState(null);
  const [renameNewName, setRenameNewName] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameError, setRenameError] = useState("");

  const [replaceModalDoc, setReplaceModalDoc] = useState(null);
  const [replaceFile, setReplaceFile] = useState(null);
  const [isReplacing, setIsReplacing] = useState(false);
  const [replaceError, setReplaceError] = useState("");

  const [deleteModalDoc, setDeleteModalDoc] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Upload Modal State (+ Upload tài liệu)
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadDept, setUploadDept] = useState("sales");
  const [uploadResourceType, setUploadResourceType] = useState("SALES");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState("");

  // My Upload Approvals Queue State
  const [isMyApprovalsOpen, setIsMyApprovalsOpen] = useState(false);
  const [myApprovalsList, setMyApprovalsList] = useState([]);
  const [myPendingCount, setMyPendingCount] = useState(0);
  const [loadingMyApprovals, setLoadingMyApprovals] = useState(false);

  const loadMyApprovals = useCallback(async () => {
    setLoadingMyApprovals(true);
    try {
      const res = await fetchMyUploadApprovals(currentUser);
      if (res && res.success) {
        setMyApprovalsList(res.items || []);
        setMyPendingCount(res.pending_count || 0);
      }
    } catch (e) {
      console.warn("loadMyApprovals error", e);
    } finally {
      setLoadingMyApprovals(false);
    }
  }, [currentUser?.email, currentUser?.id, currentUser?.role]);

  useEffect(() => {
    loadMyApprovals();
  }, [loadMyApprovals]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3500);
  };

  // Close active dropdown menu when clicking anywhere else
  useEffect(() => {
    const handleOutsideClick = () => setActiveMenuDocId(null);
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, []);

  const handleUploadSubmit = async (e) => {
    e?.preventDefault();
    if (!uploadFile) {
      setUploadError(isVi ? "Vui lòng chọn một tệp để tải lên." : "Please select a file to upload.");
      return;
    }
    const ext = uploadFile.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "xlsx", "csv", "txt"].includes(ext)) {
      setUploadError(isVi ? "Chỉ hỗ trợ các định dạng .pdf, .docx, .xlsx, .csv, .txt." : "Only .pdf, .docx, .xlsx, .csv, .txt are supported.");
      return;
    }
    const maxAllowedSize = ext === "txt" ? 10 * 1024 * 1024 : 50 * 1024 * 1024;
    if (uploadFile.size > maxAllowedSize) {
      setUploadError(isVi ? `Kích thước tệp vượt quá giới hạn ${maxAllowedSize / (1024 * 1024)}MB.` : `File exceeds ${maxAllowedSize / (1024 * 1024)}MB limit.`);
      return;
    }

    setIsUploading(true);
    setUploadError("");
    setUploadSuccessMsg("");

    const res = await submitDocumentUpload(uploadFile, uploadResourceType, uploadDept, currentUser);
    setIsUploading(false);

    if (res && res.success) {
      if (res.status === "PENDING") {
        setUploadSuccessMsg(isVi
          ? "✓ Tài liệu đã được gửi lên hàng đợi. Vui lòng chờ Quản trị viên Hệ thống & Tri thức (Admin) phê duyệt trước khi đồng bộ vào AI Copilot."
          : "✓ Document submitted to queue. Pending Admin approval before syncing with AI Copilot.");
        showToast(isVi ? "Tài liệu đang chờ Admin duyệt" : "Document pending Admin approval");
      } else {
        setUploadSuccessMsg(isVi
          ? `✓ Đã phê duyệt và lưu ${uploadFile.name} vào Central Storage (/data/${uploadDept}/). Ingestion Pipeline đang phân tích...`
          : `✓ Approved & saved ${uploadFile.name} to /data/${uploadDept}/. Ingestion Pipeline analyzing...`);
        showToast(isVi ? `Đã lưu ${uploadFile.name} vào Central Storage` : `Saved ${uploadFile.name} to Central Storage`);
        setCurrentPage(1);
        setReloadTrigger((prev) => prev + 1);
      }
      loadMyApprovals();
      setTimeout(() => {
        setIsUploadModalOpen(false);
        setUploadFile(null);
        setUploadSuccessMsg("");
      }, 2200);
    } else {
      setUploadError(res?.error || (isVi ? "Tải lên thất bại. Vui lòng kiểm tra quyền RBAC đối với loại tri thức này." : "Upload failed. Please check your RBAC permissions."));
    }
  };

  // Rename Action Handler
  const handleOpenRename = (doc, e) => {
    e?.stopPropagation();
    setActiveMenuDocId(null);
    setRenameModalDoc(doc);
    setRenameNewName(doc.name || "");
    setRenameError("");
  };

  const handleRenameSubmit = async (e) => {
    e?.preventDefault();
    if (!renameModalDoc || !renameNewName.trim()) return;
    setIsRenaming(true);
    setRenameError("");
    const res = await renameDocument(
      renameModalDoc.name,
      renameNewName.trim(),
      renameModalDoc.department || renameModalDoc.deptKey || "legal",
      currentUser
    );
    setIsRenaming(false);
    if (res && res.success) {
      showToast(isVi ? `Đã đổi tên thành ${renameNewName.trim()}` : `Renamed to ${renameNewName.trim()}`);
      setRenameModalDoc(null);
      setReloadTrigger((prev) => prev + 1);
    } else {
      setRenameError(res?.error || (isVi ? "Đổi tên thất bại." : "Rename failed."));
    }
  };

  // Replace File Action Handler
  const handleOpenReplace = (doc, e) => {
    e?.stopPropagation();
    setActiveMenuDocId(null);
    setReplaceModalDoc(doc);
    setReplaceFile(null);
    setReplaceError("");
  };

  const handleReplaceSubmit = async (e) => {
    e?.preventDefault();
    if (!replaceModalDoc || !replaceFile) return;
    setIsReplacing(true);
    setReplaceError("");
    const res = await replaceDocument(
      replaceFile,
      replaceModalDoc.name,
      replaceModalDoc.department || replaceModalDoc.deptKey || "legal",
      currentUser
    );
    setIsReplacing(false);
    if (res && res.success) {
      showToast(isVi ? `Đã thay tệp ${replaceModalDoc.name}. Ingestion đang đồng bộ...` : `Replaced ${replaceModalDoc.name}. Ingestion syncing...`);
      setReplaceModalDoc(null);
      setReplaceFile(null);
      setReloadTrigger((prev) => prev + 1);
    } else {
      setReplaceError(res?.error || (isVi ? "Thay file thất bại." : "Replace failed."));
    }
  };

  // Delete File Action Handler
  const handleOpenDelete = (doc, e) => {
    e?.stopPropagation();
    setActiveMenuDocId(null);
    setDeleteModalDoc(doc);
    setDeleteError("");
  };

  const handleDeleteSubmit = async () => {
    if (!deleteModalDoc) return;
    setIsDeleting(true);
    setDeleteError("");
    const res = await deleteDocument(
      deleteModalDoc.name,
      deleteModalDoc.department || deleteModalDoc.deptKey || "legal",
      currentUser
    );
    setIsDeleting(false);
    if (res && res.success) {
      showToast(isVi ? `Đã xóa tài liệu ${deleteModalDoc.name}` : `Deleted ${deleteModalDoc.name}`);
      if (selectedDocId === deleteModalDoc.id || selectedDocId === deleteModalDoc.name) {
        setIsDrawerOpen(false);
        setActiveDocDetail(null);
      }
      const deletedName = deleteModalDoc.name;
      const deletedId = deleteModalDoc.id;
      setDeleteModalDoc(null);
      setDocsList((prev) => (prev || []).filter((d) => d.name !== deletedName && d.id !== deletedId && d.raw_id !== deletedName));
      setTotalCount((prev) => Math.max(0, prev - 1));
      setReloadTrigger((prev) => prev + 1);
    } else {
      setDeleteError(res?.error || (isVi ? "Xóa tài liệu thất bại." : "Delete failed."));
    }
  };

  // Listen for realtime File Watcher events (CREATED, MODIFIED, DELETED, RENAMED)
  useEffect(() => {
    let debounceTimer = null;
    const handleWatcherEvent = (e) => {
      const evt = e.detail;
      if (evt && evt.eventType === "deleted") {
        if (selectedDocId && (selectedDocId === evt.fileName || selectedDocId === evt.docId)) {
          setSelectedDocId(null);
          setActiveDocDetail(null);
          setIsDrawerOpen(false);
        }
      }
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        setReloadTrigger((prev) => prev + 1);
      }, 1500);
    };

    window.addEventListener("graphmind:watcher-event", handleWatcherEvent);
    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      window.removeEventListener("graphmind:watcher-event", handleWatcherEvent);
    };
  }, [selectedDocId]);

  // Fetch real documents & datasets from FastAPI backend
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    fetchRepositoryDocuments({
      search: searchQuery,
      doc_type: docFilter,
      dept: deptFilter,
      status: statusFilter,
      sort_by: filterNewest === "NEWEST_FIRST" ? "newest" : (filterNewest === "NAME_ASC" ? "name_asc" : "default"),
      new_only: filterNewest === "NEW_ONLY",
      limit: pageSize,
      offset: (currentPage - 1) * pageSize
    }, currentUser).then((res) => {
      if (!active) return;
      if (res && res.success) {
        setDocsList(res.data || []);
        setTotalCount(res.total || 0);
        if (res.summary) setSummary(res.summary);
      }
      setIsLoading(false);
    });
    return () => { active = false; };
  }, [searchQuery, docFilter, deptFilter, statusFilter, filterNewest, currentPage, pageSize, reloadTrigger, currentUser]);

  const accessibleDocs = useMemo(() => {
    return docsList || [];
  }, [docsList]);

  const visibleDepartments = useMemo(() => {
    const allowedDepts = summary?.allowed_departments;
    const allowedRes = summary?.allowed_resources;
    if (!allowedDepts && !allowedRes) return DEPARTMENTS;
    return DEPARTMENTS.filter((d) => {
      if (allowedDepts && (allowedDepts.includes(d.key) || allowedDepts.includes(d.folder))) return true;
      if (allowedRes && (allowedRes.includes(d.key.toUpperCase()) || (d.key === "accounting_procurement" && allowedRes.includes("ACCOUNTING_PROCUREMENT")))) return true;
      return false;
    });
  }, [summary?.allowed_departments, summary?.allowed_resources]);

  const isLegalAllowed = useMemo(() => {
    if (summary?.allowed_resources && summary.allowed_resources.length > 0) {
      return summary.allowed_resources.includes("LEGAL");
    }
    if (summary?.allowed_departments && summary.allowed_departments.length > 0) {
      return summary.allowed_departments.includes("legal");
    }
    return (summary?.cuad_contracts || 0) > 0;
  }, [summary?.allowed_resources, summary?.allowed_departments, summary?.cuad_contracts]);

  // Ensure uploadDept defaults to an allowed department
  useEffect(() => {
    if (visibleDepartments.length > 0 && !visibleDepartments.some((d) => (d.folder || d.key) === uploadDept)) {
      setUploadDept(visibleDepartments[0].folder || visibleDepartments[0].key);
    }
  }, [visibleDepartments, uploadDept]);

  const newDocsCount = summary.new_docs_count ?? summary.watcher_docs ?? 0;
  const filteredDocs = accessibleDocs;

  const activeDoc =
    activeDocDetail ||
    docsList.find((d) => d.id === selectedDocId || d.raw_id === selectedDocId || d.name === selectedDocId || d.oldName === selectedDocId) ||
    (selectedDocId ? { id: selectedDocId, name: selectedDocId, type: "PDF", statusBadge: "Đang tải...", access: "AES-256", schema: "CUAD_v1", hash: selectedDocId } : docsList[0]) ||
    {};
  const isDocVerified = activeDoc ? (verifiedDocs[activeDoc.id] || activeDoc.statusState === "active") : false;

  const handleOpenDrawer = (docId) => {
    setSelectedDocId(docId);
    setIsDrawerOpen(true);
    setIsLoadingDetail(true);
    setActiveDocDetail(null);
    setDrawerError("");
    setPreviewTab("original");
    setRawBlob(null);
    setRawError("");
    fetchDocumentDetail(docId, currentUser).then((res) => {
      if (res && res.success) {
        setActiveDocDetail(res.data);
      } else if (res && res.error) {
        setDrawerError(res.error);
      }
      setIsLoadingDetail(false);
    });
  };

  // Revoke rawBlobUrl when drawer closes
  useEffect(() => {
    if (!isDrawerOpen && rawBlobUrl) {
      URL.revokeObjectURL(rawBlobUrl);
      setRawBlobUrl(null);
      setRawBlob(null);
    }
  }, [isDrawerOpen]);

  // Fetch raw document bytes for in-browser visual preview (PDF, DOCX)
  useEffect(() => {
    if (!activeDocDetail || !isDrawerOpen) return;
    const fname = activeDocDetail.name || activeDocDetail.raw_id || activeDocDetail.id || "";
    const ext = (fname.split('.').pop() || '').toLowerCase();

    if (rawBlobUrl) {
      URL.revokeObjectURL(rawBlobUrl);
      setRawBlobUrl(null);
    }
    setRawBlob(null);
    setRawError("");

    if (ext === "pdf" || ext === "docx") {
      setIsLoadingRaw(true);
      const deptKey = activeDocDetail.deptKey || activeDocDetail.department || "legal";

      fetchDocumentRawBlob(fname, deptKey, currentUser)
        .then((blob) => {
          setRawBlob(blob);
          const objUrl = URL.createObjectURL(blob);
          setRawBlobUrl(objUrl);
          setIsLoadingRaw(false);
        })
        .catch((err) => {
          console.warn("[DocumentsView] fetchDocumentRawBlob error:", err);
          setRawError(err.message || (isVi ? "Không thể tải tệp gốc để xem trước." : "Failed to load raw file preview."));
          setIsLoadingRaw(false);
        });
    }
  }, [activeDocDetail?.name, activeDocDetail?.id, isDrawerOpen]);

  // Render Microsoft Word (.docx) directly using docx-preview with full-text fallback
  useEffect(() => {
    if (!rawBlob || previewTab !== "original" || !isDrawerOpen) return;
    const fname = (activeDocDetail?.name || activeDoc?.name || "").toLowerCase();
    if (!fname.endsWith(".docx")) return;

    let isMounted = true;
    setIsRenderingDocx(true);
    setRawError("");

    const renderDoc = async () => {
      try {
        // Wait for container to be mounted in DOM
        if (!docxContainerRef.current) {
          await new Promise((r) => setTimeout(r, 80));
        }
        if (!docxContainerRef.current || !isMounted) return;

        docxContainerRef.current.innerHTML = "";
        const arrayBuffer = await rawBlob.arrayBuffer();

        await renderAsync(arrayBuffer, docxContainerRef.current, null, {
          inWrapper: false,
          ignoreWidth: false,
          breakPages: true,
          experimental: false,
          renderHeaders: true,
          renderFooters: true,
          useBase64URL: true,
        });

        // Verification: ensure text content is rendered
        const textContent = (docxContainerRef.current.innerText || "").trim();
        if (!textContent && activeDocDetail?.chunks_list?.length > 0) {
          // If empty, inject formatted text paragraphs
          docxContainerRef.current.innerHTML = `
            <div style="font-family: 'Times New Roman', serif; line-height: 1.8; color: #1e293b; padding: 12px;">
              <div style="border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 24px;">
                <h1 style="font-size: 22px; font-weight: bold; margin: 0 0 6px 0; color: #0f172a;">${activeDocDetail.name}</h1>
                <p style="font-size: 12px; color: #64748b; margin: 0;">Văn bản gốc trích xuất từ Central Storage</p>
              </div>
              ${activeDocDetail.chunks_list.map(c => `<p style="margin-bottom: 16px; text-align: justify; font-size: 14px;">${c.text.replace(/\n/g, '<br/>')}</p>`).join('')}
            </div>
          `;
        }
        if (isMounted) setIsRenderingDocx(false);
      } catch (err) {
        console.error("[DocumentsView] docx-preview render error:", err);
        if (isMounted) {
          if (docxContainerRef.current && activeDocDetail?.chunks_list?.length > 0) {
            docxContainerRef.current.innerHTML = `
              <div style="font-family: 'Times New Roman', serif; line-height: 1.8; color: #1e293b; padding: 12px;">
                <div style="border-bottom: 2px solid #0891b2; padding-bottom: 12px; margin-bottom: 24px;">
                  <h1 style="font-size: 22px; font-weight: bold; margin: 0 0 6px 0; color: #0f172a;">${activeDocDetail.name}</h1>
                  <p style="font-size: 12px; color: #64748b; margin: 0;">Chế độ đọc toàn văn dự phòng</p>
                </div>
                ${activeDocDetail.chunks_list.map(c => `<p style="margin-bottom: 16px; text-align: justify; font-size: 14px;">${c.text.replace(/\n/g, '<br/>')}</p>`).join('')}
              </div>
            `;
          } else {
            setRawError(isVi ? "Không thể kết xuất đồ họa Word. Bạn có thể xem tại tab Phân mảnh AI hoặc tải tệp về máy." : "Could not render visual Word layout.");
          }
          setIsRenderingDocx(false);
        }
      }
    };

    renderDoc();

    return () => {
      isMounted = false;
    };
  }, [rawBlob, previewTab, isDrawerOpen, activeDocDetail?.name]);

  // Auto-open specific document drawer if navigated with initialDocId
  useEffect(() => {
    if (initialDocId === "upload") {
      setIsUploadModalOpen(true);
      setUploadError("");
      setUploadSuccessMsg("");
      setUploadFile(null);
    } else if (initialDocId) {
      handleOpenDrawer(initialDocId);
    }
  }, [initialDocId]);

  const handleVerifyCurrentDoc = () => {
    if (!activeDoc || !activeDoc.id) return;
    setVerifiedDocs((prev) => ({ ...prev, [activeDoc.id]: true }));
    showToast(isVi ? `Đã xác thực và đồng bộ toàn bộ thực thể của ${activeDoc.name} vào Neo4j!` : `Verified and synchronized entities from ${activeDoc.name} into Neo4j!`);
  };

  const handleDownloadDoc = async () => {
    if (!activeDoc || !activeDoc.name) return;
    if (!isAdmin) {
      showToast(isVi ? "Chính sách C4: Tài khoản Standard/Dept Manager chỉ được xem trước (Read-Only). Liên hệ IT Admin để tải tệp gốc." : "Policy C4: Standard/Dept Manager accounts are Read-Only. Contact IT Admin to download raw file.");
      return;
    }
    setIsDownloading(true);
    showToast(isVi ? `Đang ghi nhận Audit Log & tải xuống ${activeDoc.name}...` : `Logging Audit Trail & downloading ${activeDoc.name}...`);
    try {
      await downloadDocumentFile(activeDoc.name, activeDoc.deptKey || activeDoc.dept || 'legal', currentUser);
      showToast(isVi ? `✓ Đã tải xuống thành công ${activeDoc.name}` : `✓ Downloaded ${activeDoc.name} successfully`);
    } catch (err) {
      console.error("[DownloadDoc] Error:", err);
      showToast(isVi ? `Lỗi tải tệp: ${err.message}` : `Download error: ${err.message}`);
    } finally {
      setIsDownloading(false);
    }
  };

  const resetFilters = () => {
    setSearchQuery("");
    setDocFilter("ALL");
    setDeptFilter("ALL");
    setDateFilter("ALL");
    setFilterNewest("ALL");
    setStatusFilter("ALL");
    setCurrentPage(1);
  };


  return (
    <section className="view active text-on-surface flex flex-col gap-space-md min-h-screen" style={{ background: "var(--base)" }}>
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-surface-container-high border border-primary/40 text-on-surface px-space-md py-space-sm rounded-DEFAULT shadow-2xl flex items-center gap-space-sm animate-bounce">
          <Icon name="fa-solid fa-circle-check text-primary text-[18px]" size={18} />
          <span className="font-body-sm text-body-sm font-medium">{toastMsg}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* HEADER BANNER (SCREEN-015) */}
      {/* ========================================================================= */}
      <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-xs">
        <div className="space-y-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-secondary-fixed text-on-secondary-fixed text-xs font-bold">
              {isVi ? "Nạp Vector & Đồ thị" : "Vector + Graph Ingestion"}
            </span>
          </div>
          <h1 className="text-xl xl:text-2xl font-bold text-on-surface tracking-tight whitespace-nowrap">
            {isVi ? "Kho tài liệu & Dữ liệu Tri thức" : "Knowledge Base (Document & Data Explorer)"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="btn-upload-document-modal"
            onClick={() => {
              setIsUploadModalOpen(true);
              setUploadError("");
              setUploadSuccessMsg("");
              setUploadFile(null);
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 14px",
              borderRadius: "8px",
              fontSize: "12.5px",
              fontWeight: "700",
              background: "var(--cyan, #0891b2)",
              color: "#ffffff",
              border: "none",
              cursor: "pointer",
              boxShadow: "0 1px 3px rgba(8, 145, 178, 0.25)",
              transition: "all 0.15s ease"
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = "#0e7490"}
            onMouseLeave={(e) => e.currentTarget.style.background = "var(--cyan, #0891b2)"}
          >
            <Icon name="fa-solid fa-cloud-arrow-up" size={14} />
            <span>{isVi ? "Tải lên tài liệu" : "Upload Document"}</span>
          </button>

          <button
            id="btn-my-approvals-modal"
            onClick={() => {
              setIsMyApprovalsOpen(true);
              loadMyApprovals();
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 12px",
              borderRadius: "8px",
              fontSize: "12.5px",
              fontWeight: "600",
              background: "var(--surface-2, #f8fafc)",
              color: "var(--text-1, #0f172a)",
              border: "1px solid var(--border, #e2e8f0)",
              cursor: "pointer",
              transition: "all 0.15s ease"
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = "var(--surface-3, #f1f5f9)"}
            onMouseLeave={(e) => e.currentTarget.style.background = "var(--surface-2, #f8fafc)"}
          >
            <Icon name="fa-solid fa-clock-rotate-left" size={13} style={{ color: "var(--text-3, #64748b)" }} />
            <span>{isVi ? "Tài liệu gửi duyệt của tôi" : "My Upload Queue"}</span>
            {myPendingCount > 0 && (
              <span style={{
                padding: "1px 6px",
                borderRadius: "10px",
                background: "#f59e0b",
                color: "#ffffff",
                fontSize: "10.5px",
                fontWeight: "800"
              }}>
                {myPendingCount}
              </span>
            )}
          </button>

          {isAdmin ? (
            <>
              <button
                onClick={() => {
                  if (onNavigate) {
                    onNavigate("sop_composer");
                  } else {
                    showToast(isVi ? "Chuyển tới trình soạn thảo SOP" : "Navigating to SOP Composer");
                  }
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 12px",
                  borderRadius: "8px",
                  fontSize: "12.5px",
                  fontWeight: "600",
                  background: "var(--surface-2, #f8fafc)",
                  color: "var(--text-1, #0f172a)",
                  border: "1px solid var(--border, #e2e8f0)",
                  cursor: "pointer",
                  transition: "all 0.15s ease"
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = "var(--surface-3, #f1f5f9)"}
                onMouseLeave={(e) => e.currentTarget.style.background = "var(--surface-2, #f8fafc)"}
              >
                <Icon name="fa-solid fa-circle-plus" size={13} style={{ color: "var(--text-3, #64748b)" }} />
                <span>{isVi ? "Soạn thảo SOP" : "Compose SOP"}</span>
              </button>
              <button
                onClick={() => showToast(isVi ? "Đang đồng bộ Schema với Neo4j & Qdrant..." : "Synchronizing Schema with Neo4j & Qdrant...")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 12px",
                  borderRadius: "8px",
                  fontSize: "12.5px",
                  fontWeight: "600",
                  background: "var(--surface-2, #f8fafc)",
                  color: "var(--text-1, #0f172a)",
                  border: "1px solid var(--border, #e2e8f0)",
                  cursor: "pointer",
                  transition: "all 0.15s ease"
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = "var(--surface-3, #f1f5f9)"}
                onMouseLeave={(e) => e.currentTarget.style.background = "var(--surface-2, #f8fafc)"}
              >
                <Icon name="fa-solid fa-rotate" size={13} style={{ color: "var(--text-3, #64748b)" }} />
                <span>{isVi ? "Đồng bộ cấu trúc" : "Sync Schema"}</span>
              </button>
            </>
          ) : (
            <div style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              borderRadius: "8px",
              background: "var(--surface-2, #f8fafc)",
              border: "1px solid var(--border, #e2e8f0)",
              fontSize: "11.5px",
              fontWeight: "600",
              color: "var(--text-3, #64748b)"
            }}>
              <Icon name="fa-solid fa-shield-halved text-primary" size={12} />
              <span>{isVi ? "Quyền xem trước & Nạp tệp" : "Preview & Upload Tier"}</span>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* REALTIME INGESTION PROGRESS BANNER */}
      {/* ========================================================================= */}
      {summary.cuad_total > 0 && (() => {
        const isCuadPending = summary.cuad_contracts < summary.cuad_total;
        return isCuadPending ? (
          <div className="p-4 md:p-5 rounded-2xl border transition-all bg-primary/5 border-primary/30 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold bg-primary text-white animate-pulse">
                  <Icon name="fa-solid fa-arrows-rotate" size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-on-surface">
                      {isVi ? "Tiến trình đồng bộ tài liệu" : "CUAD Ingestion Pipeline Progress"}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                      {isVi ? "Đang xử lý" : "Processing"}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {isVi
                      ? `Đang trích xuất văn bản & nạp vector Qdrant + đồ thị Neo4j (${summary.cuad_contracts} / ${summary.cuad_total} files)`
                      : `Extracting text, embedding Qdrant chunks & merging Neo4j graph (${summary.cuad_contracts} / ${summary.cuad_total} files)`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 min-w-[240px]">
                <div className="flex-1 space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-on-surface-variant font-mono">
                      {summary.cuad_contracts} / {summary.cuad_total}
                    </span>
                    <span className="text-emerald-600 font-bold font-mono">
                      {summary.cuad_total > 0 ? (Math.round((summary.cuad_contracts / summary.cuad_total) * 1000) / 10).toFixed(1) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-surface-container-high h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${summary.cuad_total > 0 ? Math.min(100, Math.round((summary.cuad_contracts / summary.cuad_total) * 1000) / 10) : 0}%`
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="px-4 py-2.5 rounded-xl border border-emerald-500/25 bg-emerald-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all text-xs">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs flex-shrink-0">
                <Icon name="fa-solid fa-check" size={12} />
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-on-surface">
                  {isVi ? "Đồng bộ tài liệu" : "CUAD Ingestion Pipeline"}:
                </span>
                <span className="text-on-surface-variant">
                  {isVi
                    ? `Toàn bộ ${summary.cuad_contracts}/${summary.cuad_total} Hợp đồng CUAD & ${summary.adventureworks_datasets}/${summary.adventureworks_total} AdventureWorks đã được lập chỉ mục đầy đủ trong Qdrant & Neo4j.`
                    : `All ${summary.cuad_contracts}/${summary.cuad_total} CUAD contracts & ${summary.adventureworks_datasets}/${summary.adventureworks_total} AdventureWorks fully indexed in Qdrant & Neo4j.`}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-auto">
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                100% {isVi ? "Hoàn tất" : "Synced"}
              </span>
              <span className="font-mono text-emerald-700 font-bold text-[11px]">
                {summary.cuad_contracts}/{summary.cuad_total}
              </span>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* DASHBOARD STATISTICS CARDS (6 REQUIRED REAL-DATA KPIS) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Card 1: Total Documents */}
        <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">
              {isVi ? "Tổng tài liệu" : "Total Documents"}
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-xs">
              <Icon name="fa-solid fa-folder-open" size={13} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-on-surface font-mono">
              {summary.total_items || totalCount}
            </div>
            <p className="text-[11px] text-outline mt-0.5 truncate">
              {isLegalAllowed
                ? (isVi
                  ? `${summary.cuad_contracts || 0} hợp đồng + ${summary.adventureworks_datasets || 0} bộ dữ liệu`
                  : `${summary.cuad_contracts || 0} CUAD + ${summary.adventureworks_datasets || 0} AW`)
                : `${summary.total_items || totalCount} ${isVi ? "tài liệu nội bộ" : "internal documents"}`}
            </p>
          </div>
        </div>

        {/* Card 2: Indexed Documents (Click to filter) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setStatusFilter((prev) => (prev === "INDEXED" ? "ALL" : "INDEXED"));
            setCurrentPage(1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setStatusFilter((prev) => (prev === "INDEXED" ? "ALL" : "INDEXED"));
              setCurrentPage(1);
            }
          }}
          title={isVi ? "Nhấn để lọc các tài liệu đã lập chỉ mục" : "Click to filter indexed documents"}
          className={`bg-surface-container-lowest p-4 rounded-2xl border shadow-xs flex flex-col justify-between cursor-pointer transition-all hover:border-emerald-400 ${statusFilter === "INDEXED" ? "border-emerald-500 ring-2 ring-emerald-400/30" : "border-outline-variant/30"}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">
              {isVi ? "Đã lập chỉ mục" : "Indexed Documents"}
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs">
              <Icon name="fa-solid fa-circle-check" size={13} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-emerald-700 font-mono">
              {summary.indexed_documents}
            </div>
            <p className="text-[11px] text-emerald-600 mt-0.5">
              {isVi ? "Đã đồng bộ ✓" : "Qdrant + Neo4j ✓"}
            </p>
          </div>
        </div>

        {/* Card 3: Processing / Pending (Click to filter) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setStatusFilter((prev) => (prev === "PENDING" ? "ALL" : "PENDING"));
            setCurrentPage(1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setStatusFilter((prev) => (prev === "PENDING" ? "ALL" : "PENDING"));
              setCurrentPage(1);
            }
          }}
          title={isVi ? "Nhấn để lọc các tài liệu đang xử lý / chờ" : "Click to filter pending documents"}
          className={`bg-surface-container-lowest p-4 rounded-2xl border shadow-xs flex flex-col justify-between cursor-pointer transition-all hover:border-amber-400 ${statusFilter === "PENDING" ? "border-amber-500 ring-2 ring-amber-400/30" : "border-outline-variant/30"}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700">
              {isVi ? "Đang xử lý / Chờ" : "Processing / Pending"}
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-xs">
              <Icon name="fa-solid fa-hourglass-half" size={13} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-amber-700 font-mono">
              {summary.pending_documents}
            </div>
            <p className="text-[11px] text-amber-600 mt-0.5">
              {summary.pending_documents > 0 ? (isVi ? "Trong hàng đợi nạp" : "In queue") : (isVi ? "Đã hoàn tất" : "All synced")}
            </p>
          </div>
        </div>

        {/* Card 4: Failed (Click to filter) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setStatusFilter((prev) => (prev === "FAILED" ? "ALL" : "FAILED"));
            setCurrentPage(1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setStatusFilter((prev) => (prev === "FAILED" ? "ALL" : "FAILED"));
              setCurrentPage(1);
            }
          }}
          title={isVi ? "Nhấn để lọc các tài liệu thất bại" : "Click to filter failed documents"}
          className={`bg-surface-container-lowest p-4 rounded-2xl border shadow-xs flex flex-col justify-between cursor-pointer transition-all hover:border-rose-400 ${statusFilter === "FAILED" ? "border-rose-500 ring-2 ring-rose-400/30" : "border-outline-variant/30"}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">
              {isVi ? "Thất bại" : "Failed"}
            </span>
            <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center text-xs">
              <Icon name="fa-solid fa-triangle-exclamation" size={13} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-on-surface font-mono">
              {summary.failed_documents || 0}
            </div>
            <p className="text-[11px] text-outline mt-0.5">
              {isVi ? "0 lỗi kiểm duyệt" : "0 pipeline errors"}
            </p>
          </div>
        </div>

        {/* Card 5: Total Chunks (Qdrant) */}
        <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-primary">
              {isVi ? "Tổng phân mảnh" : "Total Chunks"}
            </span>
            <div className="w-7 h-7 rounded-lg bg-primary-fixed/50 text-primary flex items-center justify-center text-xs">
              <Icon name="fa-solid fa-cube" size={13} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-primary font-mono">
              {summary.total_chunks?.toLocaleString() || 0}
            </div>
            <p className="text-[11px] text-outline mt-0.5">
              {isVi ? "Kho chỉ mục tài liệu" : "cuad_contracts DB"}
            </p>
          </div>
        </div>

        {/* Card 6: Departments */}
        <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-on-surface-variant">
              {isVi ? "Phòng ban" : "Departments"}
            </span>
            <div className="w-7 h-7 rounded-lg bg-cyan-50 text-cyan-700 flex items-center justify-center text-xs">
              <Icon name="fa-solid fa-building" size={13} />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-on-surface font-mono">
              {summary.departments_count || visibleDepartments.length}
            </div>
            <p className="text-[11px] text-outline mt-0.5 truncate" title={visibleDepartments.map(d => isVi ? d.displayName : d.displayNameEn).join(", ")}>
              {visibleDepartments.map(d => isVi ? d.displayName : d.displayNameEn).join(", ")}
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* FILTER & SEARCH TOOLBAR */}
      {/* ========================================================================= */}
      <div className="bg-surface-container-lowest p-4 md:p-5 rounded-2xl border border-outline-variant/30 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search bar */}
          <div className="w-full lg:flex-1 lg:min-w-[220px]" style={{ position: "relative" }}>
            <span style={{
              position: "absolute",
              left: "12px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-3, #64748b)",
              display: "flex",
              alignItems: "center",
              pointerEvents: "none",
              zIndex: 1
            }}>
              <Icon name="fa-solid fa-magnifying-glass" size={14} />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 46px 8px 36px",
                background: "var(--surface-2, #ffffff)",
                border: "1px solid var(--border, #e2e8f0)",
                borderRadius: "10px",
                fontSize: "13px",
                color: "var(--text-1, #0f172a)",
                boxSizing: "border-box",
                outline: "none",
                transition: "border-color 0.15s, box-shadow 0.15s"
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "#0284c7";
                e.target.style.boxShadow = "0 0 0 3px rgba(2,132,199,0.15)";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "var(--border, #e2e8f0)";
                e.target.style.boxShadow = "none";
              }}
              placeholder={isVi ? "Tìm kiếm tên tài liệu, điều khoản, mã số hợp đồng, metadata..." : "Search document name, clause, contract ID, metadata..."}
            />

          </div>

          {/* Filter 1: Type */}
          <div className="w-full sm:w-auto sm:min-w-[135px] max-w-full">
            <select
              value={docFilter}
              onChange={(e) => setDocFilter(e.target.value)}
              className="w-full py-2 px-3 bg-surface-container-low rounded-xl text-xs md:text-sm text-on-surface border-0 ring-1 ring-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">{isVi ? "Loại: Tất cả" : "Type: All"}</option>
              {isLegalAllowed && <option value="PDF">{isVi ? "Hợp đồng pháp lý" : "CUAD Contracts (PDF)"}</option>}
              <option value="Sheets">{isVi ? "Dữ liệu doanh nghiệp" : "CRM/ERP Data (XLSX)"}</option>
              <option value="SOP">{isVi ? "Quy trình nội bộ" : "SOP Procedures (DOCX)"}</option>
              {isLegalAllowed && <option value="NDA">{isVi ? "Thỏa thuận bảo mật" : "NDA Agreements"}</option>}
              <option value="JSON">{isVi ? "Dữ liệu đồ thị" : "JSON Graph Data"}</option>
            </select>
          </div>

          {/* Filter 2: Dept (Exact 5 Canonical Departments, 'ALL' is filter-only) */}
          <div className="w-full sm:w-auto sm:min-w-[165px] max-w-full">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full py-2 px-3 bg-surface-container-low rounded-xl text-xs md:text-sm text-on-surface border-0 ring-1 ring-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">{isVi ? "Phòng ban: Tất cả" : "Dept: All"}</option>
              {visibleDepartments.map((d) => (
                <option key={d.key} value={d.filterValue}>
                  {isVi ? d.displayName : d.displayNameEn}
                </option>
              ))}
            </select>
          </div>

          {/* Filter 3: Trạng thái (Status) */}
          <div className="w-full sm:w-auto sm:min-w-[165px] max-w-full">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full py-2 px-3 bg-surface-container-low rounded-xl text-xs md:text-sm text-on-surface border-0 ring-1 ring-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
            >
              <option value="ALL">{isVi ? "Trạng thái: Tất cả" : "Status: All"}</option>
              <option value="INDEXED">{isVi ? `Đã lập chỉ mục (${summary.indexed_documents || 0})` : `Indexed (${summary.indexed_documents || 0})`}</option>
              <option value="PENDING">{isVi ? `Đang xử lý / Chờ (${summary.pending_documents || 0})` : `Pending (${summary.pending_documents || 0})`}</option>
              <option value="FAILED">{isVi ? `Thất bại (${summary.failed_documents || 0})` : `Failed (${summary.failed_documents || 0})`}</option>
            </select>
          </div>

          {/* Filter 4: Sắp xếp & Lọc tài liệu mới */}
          <div className="w-full sm:w-auto sm:min-w-[180px] max-w-full">
            <select
              value={filterNewest}
              onChange={(e) => {
                setFilterNewest(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full min-w-0 truncate py-2 px-3 bg-surface-container-low rounded-xl text-xs md:text-sm text-on-surface border-0 ring-1 ring-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary font-medium"
            >
              <option value="ALL">{isVi ? "Mới nhất trước (Mặc định)" : "Newest First (Default)"}</option>
              <option value="NEW_ONLY">{isVi ? "⚡ Chỉ tài liệu mới thêm" : "⚡ Only Recently Added"}</option>
              <option value="NEWEST_FIRST">{isVi ? "Mới nhất trước" : "Newest First"}</option>
              <option value="NAME_ASC">{isVi ? "Tên A → Z" : "Name A → Z"}</option>
            </select>
          </div>

          {/* View Mode Toggle & Reset */}
          <div className="flex items-center justify-end gap-2 shrink-0 ml-auto">
            <div className="bg-surface-container-low p-1 rounded-xl flex items-center border border-outline-variant/30">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${viewMode === "grid" ? "bg-surface-container-lowest text-primary shadow-xs" : "text-on-surface-variant hover:text-on-surface"
                  }`}
                title={isVi ? "Dạng lưới" : "Grid Cards"}
              >
                <Icon name="fa-solid fa-grip" size={15} />
                <span className="hidden sm:inline">{isVi ? "Lưới" : "Grid"}</span>
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${viewMode === "table" ? "bg-surface-container-lowest text-primary shadow-xs" : "text-on-surface-variant hover:text-on-surface"
                  }`}
                title={isVi ? "Dạng bảng" : "Table List"}
              >
                <Icon name="fa-solid fa-list" size={15} />
                <span className="hidden sm:inline">{isVi ? "Bảng" : "Table"}</span>
              </button>
            </div>

            <button
              onClick={resetFilters}
              className="p-2 px-3 rounded-xl bg-surface-container-low text-on-surface hover:bg-surface-container border border-outline-variant/30 transition-colors flex items-center justify-center text-xs"
              title={isVi ? "Làm mới bộ lọc" : "Reset filters"}
            >
              <Icon name="fa-solid fa-filter-circle-xmark text-[14px]" size={14} />
            </button>
          </div>
        </div>

        {/* Quick Filter Chips (Tất cả, Mới thêm gần đây, Theo phòng ban...) */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-surface-container/60">
          <span className="text-[11px] font-semibold text-on-surface-variant flex items-center gap-1.5 mr-1">
            <Icon name="fa-solid fa-bolt text-amber-500 text-[12px]" size={12} />
            <span>{isVi ? "Lọc nhanh:" : "Quick Filter:"}</span>
          </span>

          {/* Chip 1: Tất cả */}
          <button
            onClick={() => {
              setFilterNewest("ALL");
              setDocFilter("ALL");
              setDeptFilter("ALL");
              setStatusFilter("ALL");
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${filterNewest === "ALL" && docFilter === "ALL" && deptFilter === "ALL" && statusFilter === "ALL"
              ? "bg-primary text-white shadow-xs"
              : "bg-surface-container-low text-on-surface hover:bg-surface-container border border-outline-variant/30"
              }`}
          >
            <span>{isVi ? "Tất cả tài liệu" : "All Documents"}</span>
            <span className="text-[10px] opacity-80 font-mono">({summary.total_items || totalCount})</span>
          </button>

          {/* Chip: Đang xử lý / Chờ (Pending) */}
          <button
            onClick={() => {
              setStatusFilter(statusFilter === "PENDING" ? "ALL" : "PENDING");
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${statusFilter === "PENDING"
              ? "bg-amber-600 text-white shadow-xs ring-2 ring-amber-400/40"
              : "bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100"
              }`}
            title={isVi ? "Chỉ hiển thị các file đang xử lý / chờ (Pending)" : "Show only pending / processing files"}
          >
            <Icon name="fa-solid fa-hourglass-half text-[11px]" size={11} />
            <span>{isVi ? "Đang xử lý / Chờ" : "Pending"}</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${statusFilter === "PENDING" ? "bg-white/20 text-white" : "bg-amber-200/80 text-amber-900"
              }`}>
              {summary.pending_documents || 0}
            </span>
          </button>

          {/* Chip 2: MỚI THÊM GẦN ĐÂY */}
          <button
            onClick={() => {
              setFilterNewest(filterNewest === "NEW_ONLY" ? "ALL" : "NEW_ONLY");
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${filterNewest === "NEW_ONLY"
              ? "bg-emerald-600 text-white shadow-xs ring-2 ring-emerald-400/40"
              : "bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100"
              }`}
            title={isVi ? "Lọc riêng các tài liệu vừa được nạp từ File Watcher hoặc tải lên gần đây" : "Filter newly added documents from File Watcher"}
          >
            <span className={`w-2 h-2 rounded-full ${filterNewest === "NEW_ONLY" ? "bg-white" : "bg-emerald-500"} animate-pulse`}></span>
            <span>{isVi ? "Mới thêm gần đây" : "Recently Added"}</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${filterNewest === "NEW_ONLY" ? "bg-white/20 text-white" : "bg-emerald-200/80 text-emerald-900"
              }`}>
              {newDocsCount}
            </span>
          </button>

          {/* Chip 3: Mới nhất trước */}
          <button
            onClick={() => {
              setFilterNewest(filterNewest === "NEWEST_FIRST" ? "ALL" : "NEWEST_FIRST");
              setCurrentPage(1);
            }}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${filterNewest === "NEWEST_FIRST"
              ? "bg-primary text-white shadow-xs"
              : "bg-surface-container-low text-on-surface hover:bg-surface-container border border-outline-variant/30"
              }`}
          >
            <Icon name="fa-solid fa-arrow-down-wide-short text-[11px]" size={11} />
            <span>{isVi ? "Mới nhất trước" : "Newest First"}</span>
          </button>

          {/* Chip 4: Hợp đồng CUAD (Chỉ hiện khi role có quyền xem Pháp chế) */}
          {isLegalAllowed && (
            <button
              onClick={() => {
                setDocFilter(docFilter === "PDF" ? "ALL" : "PDF");
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${docFilter === "PDF"
                ? "bg-rose-600 text-white shadow-xs"
                : "bg-surface-container-low text-on-surface hover:bg-surface-container border border-outline-variant/30"
                }`}
            >
              <Icon name="fa-solid fa-file-pdf text-rose-500 text-[11px]" size={11} />
              <span>CUAD PDF ({summary.cuad_contracts || 0})</span>
            </button>
          )}

          {/* Active filter badge if filtering */}
          {(filterNewest !== "ALL" || docFilter !== "ALL" || deptFilter !== "ALL" || statusFilter !== "ALL" || searchQuery) && (
            <button
              onClick={resetFilters}
              className="ml-auto text-[11px] font-medium text-primary hover:underline flex items-center gap-1"
            >
              <Icon name="fa-solid fa-xmark text-[10px]" size={10} />
              <span>{isVi ? "Xóa bộ lọc" : "Clear filters"}</span>
            </button>
          )}
        </div>

        {/* Quick Status Indicator Bar */}
        <div className="flex flex-wrap items-center justify-between pt-2 border-t border-surface-container text-xs text-on-surface-variant font-medium">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              {isVi ? "Hiển thị" : "Showing"}{" "}
              <strong className="text-on-surface">{filteredDocs.length}</strong> / {totalCount} {isVi ? "tài liệu & bộ dữ liệu" : "documents & datasets"}
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-outline-variant"></span>
            <span className="flex items-center gap-1.5 text-primary font-semibold">
              <span className="w-2 h-2 rounded-full bg-primary inline-block"></span>
              {isLegalAllowed
                ? `${summary.cuad_contracts || 0} ${isVi ? "Hợp đồng CUAD" : "CUAD Contracts"}`
                : `${summary.total_items || totalCount} ${isVi ? "Tài liệu phòng ban" : "Department Documents"}`}
            </span>
            <span className="flex items-center gap-1.5 text-tertiary font-semibold">
              <span className="w-2 h-2 rounded-full bg-tertiary inline-block"></span> {summary.cuad_chunks?.toLocaleString()} {isVi ? "Vector Chunks" : "Vector Chunks"}
            </span>
            <span className="flex items-center gap-1.5 text-secondary font-semibold">
              <span className="w-2 h-2 rounded-full bg-secondary inline-block"></span> {summary.neo4j_nodes?.toLocaleString()} {isVi ? "Thực thể Neo4j" : "Neo4j Entities"}
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DOCUMENT CARD GRID VIEW (4-COLUMN RESPONSIVE) */}
      {/* ========================================================================= */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {isLoading ? (
            <div className="col-span-full p-12 text-center bg-surface-container-lowest rounded-2xl border border-outline-variant/30 text-outline">
              <Icon name="fa-solid fa-spinner animate-spin text-3xl mb-3 text-primary" size={24} />
              <div className="font-semibold text-on-surface">
                {isVi ? "Đang tải danh sách tài liệu..." : "Loading documents..."}
              </div>
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="col-span-full p-12 text-center bg-surface-container-lowest rounded-2xl border border-outline-variant/30 text-outline">
              <Icon name="fa-regular fa-folder-open text-3xl mb-2 text-outline/40" size={15} />
              <div className="font-semibold text-on-surface">
                {filterNewest === "NEW_ONLY"
                  ? (isVi ? "Chưa có tài liệu mới nào được thêm gần đây" : "No newly added documents yet")
                  : (isVi ? "Không tìm thấy tài liệu phù hợp" : "No matching documents found")}
              </div>
              <p className="text-xs text-outline mt-1">
                {filterNewest === "NEW_ONLY"
                  ? (isVi ? "Hãy đưa file vào Docker document volume '/data' hoặc bấm 'Nạp tài liệu mới'." : "Place a file into Docker document volume '/data' or click 'Ingest Document'.")
                  : (isVi ? "Thử xóa bộ lọc hoặc tìm kiếm với từ khóa khác." : "Try clearing filters or searching with another keyword.")}
              </p>
              {filterNewest === "NEW_ONLY" && (
                <button
                  onClick={() => setFilterNewest("ALL")}
                  className="mt-3 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5"
                >
                  <Icon name="fa-solid fa-list text-[12px]" size={12} />
                  <span>{isVi ? "Xem tất cả tài liệu" : "View all documents"}</span>
                </button>
              )}
            </div>
          ) : (
            filteredDocs.map((doc) => {
              const isSelected = selectedDocId === doc.id;
              const formattedTitle = formatDocTitle(doc.name);

              // Icon & color styling based on file type
              let iconName = "fa-solid fa-file-pdf";
              let iconBoxClass = "text-rose-600 bg-rose-50 border-rose-200";
              if (doc.type === "Sheets") {
                iconName = "fa-solid fa-file-excel";
                iconBoxClass = "text-emerald-600 bg-emerald-50 border-emerald-200";
              } else if (doc.type === "NDA") {
                iconName = "fa-solid fa-shield-halved";
                iconBoxClass = "text-cyan-700 bg-cyan-50 border-cyan-200";
              } else if (doc.type === "SOP") {
                iconName = "fa-solid fa-file-lines";
                iconBoxClass = "text-blue-600 bg-blue-50 border-blue-200";
              } else if (doc.type === "JSON") {
                iconName = "fa-solid fa-file-code";
                iconBoxClass = "text-cyan-600 bg-cyan-50 border-cyan-200";
              }

              return (
                <div
                  key={doc.id}
                  onClick={() => handleOpenDrawer(doc.id)}
                  className={`cursor-pointer group relative bg-surface-container-lowest p-5 rounded-2xl border transition-all duration-200 flex flex-col justify-between space-y-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 ${doc.risk === "High"
                    ? "border-error/40 hover:border-error"
                    : isSelected
                      ? "border-primary ring-2 ring-primary/20"
                      : (doc.isNew || doc.source === "aegis_local_file_watcher" || doc.statusBadge?.includes("Mới"))
                        ? "border-emerald-300/80 bg-gradient-to-b from-emerald-50/25 to-surface-container-lowest hover:border-emerald-500 shadow-emerald-500/5"
                        : "border-outline-variant/30 hover:border-primary"
                    }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shadow-2xs flex-shrink-0 ${iconBoxClass}`}>
                      <Icon name={iconName} size={18} />
                    </div>
                    {/* Top Right: Risk & Type Badge instead of duplicate Xem chi tiet button */}
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${doc.risk === "High" ? "bg-rose-50 text-rose-700 border border-rose-200" :
                        doc.risk === "Medium" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                          "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}>
                        {doc.riskLabel || (doc.risk === "High" ? (isVi ? "Rủi ro cao" : "High Risk") : doc.risk === "Medium" ? (isVi ? "Cảnh báo" : "Medium Risk") : (isVi ? "An toàn" : "Safe"))}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant font-mono text-[10px] font-semibold border border-outline-variant/20">
                        {doc.type}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-semibold text-primary bg-primary-fixed/50 px-2 py-0.5 rounded-md">
                        {doc.category}
                      </span>
                      {(doc.isNew || doc.source === "aegis_local_file_watcher" || doc.statusBadge?.includes("Mới") || doc.statusBadge?.includes("cập nhật")) && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-300 px-2 py-0.5 rounded-md flex items-center gap-1 shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          {doc.statusBadge || (isVi ? "Mới thêm" : "New")}
                        </span>
                      )}
                      {doc.oldName && (
                        <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-md flex items-center gap-1 shadow-2xs" title={`Tên cũ: ${doc.oldName}`}>
                          <Icon name="fa-solid fa-arrow-right-arrow-left text-[9px]" size={9} />
                          <span>{isVi ? "Đổi từ: " : "From: "}<span className="line-through">{doc.oldName}</span></span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-on-surface mt-2 group-hover:text-primary transition-colors line-clamp-1" title={doc.name}>
                      {formattedTitle.main}
                    </h3>
                    {formattedTitle.sub && (
                      <p className="text-[11px] font-mono text-outline truncate mt-0.5" title={doc.name}>
                        {doc.name}
                      </p>
                    )}
                    <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1.5">
                      <span>{(doc.deptLabel || "").replace(/\s*\(.*?\)/g, "").trim() || doc.dept}</span>
                      <span>•</span>
                      <span>{doc.date}</span>
                    </p>
                  </div>

                  <div className="space-y-1.5 bg-surface-container-low p-2.5 rounded-xl border border-outline-variant/20">
                    <div className="flex justify-between items-center text-xs text-on-surface-variant">
                      <span>{isVi ? "Trạng thái:" : "Status:"}</span>
                      <span className={`font-bold px-2 py-0.5 rounded text-[10px] flex items-center gap-1 ${doc.status === "INDEXED"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                        : doc.status === "FAILED"
                          ? "bg-rose-50 text-rose-700 border border-rose-300"
                          : "bg-amber-50 text-amber-700 border border-amber-300"
                        }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${doc.status === "INDEXED" ? "bg-emerald-500" : doc.status === "FAILED" ? "bg-rose-500" : "bg-amber-500 animate-pulse"
                          }`}></span>
                        {isVi ? (doc.status === "INDEXED" ? "ĐÃ LẬP CHỈ MỤC" : doc.status === "FAILED" ? "THẤT BẠI" : "CHỜ XỬ LÝ") : doc.status}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-on-surface-variant">
                      <span>{isVi ? "Phân mảnh Vector:" : "Vector Chunks:"}</span>
                      <span className="font-bold text-on-surface font-mono">{doc.chunks} {isVi ? "phân mảnh" : "chunks"}</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px] pt-1 border-t border-outline-variant/20 text-on-surface-variant">
                      <span className="flex items-center gap-1">
                        <span>Qdrant:</span>
                        <strong className={doc.qdrant_indexed ? "text-emerald-600 font-bold" : "text-slate-400"}>
                          {doc.qdrant_indexed ? "✓" : "—"}
                        </strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <span>Neo4j:</span>
                        <strong className={doc.neo4j_synced ? "text-emerald-600 font-bold" : "text-slate-400"}>
                          {doc.neo4j_synced ? "✓" : "—"}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-surface-container text-xs">
                    <span className="text-on-surface-variant font-mono text-[11px]">ID: {doc.id}</span>
                    <span className="font-bold text-primary flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      {isVi ? "Xem chi tiết" : "View Details"} <Icon name="fa-solid fa-chevron-right text-[11px]" size={12} />
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* ========================================================================= */
        /* DOCUMENT TABLE LIST VIEW */
        /* ========================================================================= */
        <div className="panel bg-surface-container-lowest rounded-2xl border border-outline-variant/30 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="doc-table w-full text-left font-body-sm text-body-sm">
              <thead>
                <tr className="border-b border-outline-variant/30 bg-surface-container-low text-outline font-label-caps text-label-caps uppercase text-xs">
                  <th className="p-3.5">{isVi ? "Tài liệu" : "Document"}</th>
                  <th className="p-3.5">{isVi ? "Mã ID" : "ID"}</th>
                  <th className="p-3.5">{isVi ? "Phòng ban" : "Department"}</th>
                  <th className="p-3.5">{isVi ? "Định dạng" : "Type"}</th>
                  <th className="p-3.5">{isVi ? "Dung lượng / Phân mảnh" : "Size / Chunks"}</th>
                  <th className="p-3.5">{isVi ? "Trạng thái Tri thức" : "Knowledge Status"}</th>
                  <th className="p-3.5">{isVi ? "Rủi ro" : "Risk"}</th>
                  <th className="p-3.5 text-center">{isVi ? "Thao tác" : "Action"}</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-outline">
                      <Icon name="fa-solid fa-spinner animate-spin text-2xl mb-2 text-primary" size={20} />
                      <div className="font-semibold text-on-surface">
                        {isVi ? "Đang tải danh sách tài liệu..." : "Loading documents..."}
                      </div>
                    </td>
                  </tr>
                ) : filteredDocs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-outline">
                      <div className="font-semibold text-on-surface">
                        {filterNewest === "NEW_ONLY"
                          ? (isVi ? "Chưa có tài liệu mới nào được thêm gần đây" : "No newly added documents yet")
                          : (isVi ? "Không có tài liệu nào trong danh sách." : "No documents in list.")}
                      </div>
                      <p className="text-xs text-outline mt-1">
                        {filterNewest === "NEW_ONLY"
                          ? (isVi ? "Hãy đưa file vào Docker document volume '/data' hoặc bấm 'Nạp tài liệu mới'." : "Place a file into Docker document volume '/data' or click 'Ingest Document'.")
                          : (isVi ? "Thử xóa bộ lọc hoặc tìm kiếm với từ khóa khác." : "Try clearing filters or searching with another keyword.")}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredDocs.map((doc) => {
                    const isSelected = selectedDocId === doc.id;
                    const isItemVerified = verifiedDocs[doc.id] || doc.statusState === "active";

                    return (
                      <tr
                        key={doc.id}
                        onClick={() => handleOpenDrawer(doc.id)}
                        className={`cursor-pointer border-b border-outline-variant/10 transition-colors ${isSelected
                          ? "bg-surface-container-high/60 font-semibold"
                          : (doc.isNew || doc.source === "aegis_local_file_watcher" || doc.statusBadge?.includes("Mới"))
                            ? "bg-emerald-50/30 hover:bg-emerald-50/60"
                            : "hover:bg-surface-container-low"
                          }`}
                      >
                        <td className="p-3.5 flex items-center gap-2.5 text-on-surface">
                          <Icon
                            name={
                              doc.type === "Sheets"
                                ? "fa-solid fa-file-excel text-emerald-600"
                                : doc.type === "NDA"
                                  ? "fa-solid fa-shield-halved text-cyan-700"
                                  : doc.type === "SOP"
                                    ? "fa-solid fa-file-lines text-blue-600"
                                    : doc.type === "JSON"
                                      ? "fa-solid fa-file-code text-cyan-600"
                                      : "fa-solid fa-file-pdf text-rose-600"
                            }
                            size={16}
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="truncate max-w-[280px] font-medium block">{doc.name}</span>
                              {(doc.isNew || doc.source === "aegis_local_file_watcher" || doc.statusBadge?.includes("Mới") || doc.statusBadge?.includes("cập nhật")) && (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-300 px-1.5 py-0.5 rounded-md inline-flex items-center gap-1 flex-shrink-0">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                  {doc.statusBadge || (isVi ? "Mới thêm" : "New")}
                                </span>
                              )}
                              {doc.oldName && (
                                <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-300 px-1.5 py-0.5 rounded-md inline-flex items-center gap-1 flex-shrink-0" title={`Tên cũ: ${doc.oldName}`}>
                                  <span>{isVi ? "Đổi từ: " : "From: "}<span className="line-through">{doc.oldName}</span></span>
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-outline block">{doc.category}</span>
                          </div>
                        </td>
                        <td className="p-3.5 font-mono text-outline text-xs">{doc.id}</td>
                        <td className="p-3.5 text-on-surface-variant text-xs">{(doc.deptLabel || "").replace(/\s*\(.*?\)/g, "").trim() || doc.dept}</td>
                        <td className="p-3.5 font-mono text-outline text-xs">{doc.type}</td>
                        <td className="p-3.5 text-xs text-on-surface-variant">{doc.size} • {doc.chunks}</td>
                        <td className="p-3.5">
                          <div className="flex flex-col gap-1">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase inline-flex items-center gap-1 w-max ${doc.status === "INDEXED"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                              : doc.status === "FAILED"
                                ? "bg-rose-50 text-rose-700 border border-rose-300"
                                : "bg-amber-50 text-amber-700 border border-amber-300"
                              }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${doc.status === "INDEXED" ? "bg-emerald-500" : doc.status === "FAILED" ? "bg-rose-500" : "bg-amber-500 animate-pulse"
                                }`}></span>
                              {isVi ? (doc.status === "INDEXED" ? "ĐÃ LẬP CHỈ MỤC" : doc.status === "FAILED" ? "THẤT BẠI" : "CHỜ XỬ LÝ") : doc.status}
                            </span>
                            <div className="text-[10px] text-on-surface-variant flex items-center gap-2">
                              <span>Qdrant: <strong className={doc.qdrant_indexed ? "text-emerald-600 font-bold" : "text-slate-400"}>{doc.qdrant_indexed ? "✓" : "—"}</strong></span>
                              <span>Neo4j: <strong className={doc.neo4j_synced ? "text-emerald-600 font-bold" : "text-slate-400"}>{doc.neo4j_synced ? "✓" : "—"}</strong></span>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${doc.risk === "High" ? "bg-rose-50 text-rose-700 border border-rose-200" : doc.risk === "Medium" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-blue-50 text-blue-700 border border-blue-200"
                            }`}>
                            {doc.riskLabel}
                          </span>
                        </td>
                        <td className="p-3.5 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDrawer(doc.id);
                            }}
                            className="px-3 py-1 rounded-lg bg-primary-fixed text-primary hover:bg-primary hover:text-white transition-all text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          >
                            <Icon name="fa-regular fa-eye" size={13} />
                            <span>{isVi ? "Xem chi tiết" : "View Details"}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Footer */}
      <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant">
        <div className="flex items-center gap-3">
          <span>{isVi ? "Hiển thị" : "Show"}</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="bg-surface-container-low px-2.5 py-1.5 rounded-lg text-on-surface font-medium border border-outline-variant/30 focus:outline-none"
          >
            <option value={8}>8 {isVi ? "dòng / trang" : "rows / page"}</option>
            <option value={16}>16 {isVi ? "dòng / trang" : "rows / page"}</option>
            <option value={32}>32 {isVi ? "dòng / trang" : "rows / page"}</option>
          </select>
          <span>{isVi ? `tổng cộng ${totalCount} bản ghi` : `total ${totalCount} records`}</span>
        </div>
        <div className="flex items-center gap-1.5 font-semibold">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            className={`px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/30 transition-colors flex items-center gap-1 ${currentPage <= 1 ? "opacity-40 cursor-not-allowed" : "text-on-surface hover:bg-surface-container"
              }`}
          >
            <Icon name="fa-solid fa-chevron-left text-[11px]" size={15} /> {isVi ? "Trước" : "Prev"}
          </button>

          <span className="px-3 py-1.5 bg-surface-container text-on-surface font-mono rounded-lg">
            {currentPage} / {Math.max(1, Math.ceil(totalCount / pageSize))}
          </span>

          <button
            onClick={() => setCurrentPage((p) => Math.min(Math.max(1, Math.ceil(totalCount / pageSize)), p + 1))}
            disabled={currentPage >= Math.ceil(totalCount / pageSize)}
            className={`px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant/30 transition-colors flex items-center gap-1 ${currentPage >= Math.ceil(totalCount / pageSize) ? "opacity-40 cursor-not-allowed" : "text-on-surface hover:bg-surface-container"
              }`}
          >
            {isVi ? "Sau" : "Next"} <Icon name="fa-solid fa-chevron-right text-[11px]" size={15} />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DRAWER-004: DOCUMENT PREVIEW DRAWER (60% WIDTH OVERLAY SLIDE-OVER) */}
      {/* ========================================================================= */}
      {isDrawerOpen && activeDoc && (
        <div className="fixed inset-0 z-[200] overflow-hidden flex justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300 animate-fadeIn"
            onClick={() => setIsDrawerOpen(false)}
          ></div>

          {/* Drawer Panel (Responsive Desktop Width or Fullscreen) */}
          <div
            className={`relative z-10 bg-surface-container-lowest shadow-2xl flex flex-col h-full border-l border-outline-variant/40 transition-all duration-300 animate-slideLeft ${isDrawerFullscreen ? "w-full" : "w-full lg:w-[86vw] xl:w-[82vw] 2xl:w-[78vw] max-w-[1440px]"
              }`}
          >
            {/* Drawer Header Bar */}
            <div className="bg-surface-container-low px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-surface-container">
              {(() => {
                const docTitle = formatDocTitle(activeDoc.name);
                return (
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-xs flex-shrink-0 ${activeDoc.type === "Sheets" ? "bg-emerald-50 text-emerald-600 border-emerald-200" : activeDoc.type === "NDA" ? "bg-cyan-50 text-cyan-700 border-cyan-200" : activeDoc.type === "SOP" ? "bg-blue-50 text-primary border-blue-200" : "bg-rose-50 text-rose-600 border-rose-200"
                      }`}>
                      <Icon name={activeDoc.icon || (activeDoc.type === "Sheets" ? "fa-solid fa-file-excel" : activeDoc.type === "NDA" ? "fa-solid fa-file-contract" : "fa-solid fa-file-pdf")} size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-bold text-on-surface truncate" title={activeDoc.name}>
                          {docTitle.main}
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex-shrink-0">
                          {activeDoc.statusBadge}
                        </span>
                        {activeDoc.oldName && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-300 text-[11px] font-semibold flex items-center gap-1.5 shadow-2xs flex-shrink-0">
                            <Icon name="fa-solid fa-arrow-right-arrow-left text-[10px]" size={10} />
                            <span>{isVi ? "Đổi tên từ: " : "Renamed from: "}<span className="line-through font-mono">{activeDoc.oldName}</span></span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-outline font-mono mt-0.5 truncate max-w-xl" title={activeDoc.name}>
                        {activeDoc.name}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Header Right Actions: Only Fullscreen & Close */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => setIsDrawerFullscreen(!isDrawerFullscreen)}
                  className={`p-2 rounded-xl transition-colors cursor-pointer ${isDrawerFullscreen
                    ? "bg-primary-fixed text-primary font-bold shadow-xs"
                    : "bg-surface-container hover:bg-surface-container-high text-on-surface"
                    }`}
                  title={isDrawerFullscreen ? (isVi ? "Thu nhỏ cửa sổ" : "Exit Fullscreen") : (isVi ? "Toàn màn hình" : "Fullscreen")}
                >
                  <Icon name={isDrawerFullscreen ? "fa-solid fa-compress" : "fa-solid fa-expand"} size={15} />
                </button>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface transition-colors cursor-pointer"
                  title={isVi ? "Đóng" : "Close"}
                >
                  <Icon name="fa-solid fa-xmark text-[16px]" size={16} />
                </button>
              </div>
            </div>

            {/* Drawer Body: Responsive Split Left (Document Canvas) / Right (Metadata & Graph Inspector) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto min-w-0">
              {/* Left Pane (Document Canvas Simulation) */}
              <div className="lg:col-span-7 xl:col-span-8 min-w-0 bg-surface-container-low/40 p-5 lg:p-6 flex flex-col justify-between space-y-4 border-b lg:border-b-0 lg:border-r border-surface-container overflow-y-auto overflow-x-hidden">
                {/* Modern View Mode Tabs & Document Toolbar */}
                <div className="bg-surface-container-lowest px-4 py-2.5 rounded-xl border border-outline-variant/30 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                  {/* Left: View Mode Tabs (Segmented Control) */}
                  <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-xl border border-outline-variant/20">
                    <button
                      type="button"
                      onClick={() => setPreviewTab("original")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${previewTab === "original"
                        ? "bg-primary text-white shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                        }`}
                      title={isVi ? "Xem văn bản gốc trực quan" : "View original document layout"}
                    >
                      <Icon name="fa-regular fa-file-lines text-[13px]" size={14} />
                      <span>{isVi ? "Văn bản gốc" : "Original View"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab("chunks")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${previewTab === "chunks"
                        ? "bg-primary text-white shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                        }`}
                      title={isVi ? "Xem phân mảnh Vector & Graph" : "View Vector Chunks"}
                    >
                      <Icon name="fa-solid fa-layer-group text-[13px]" size={14} />
                      <span>{isVi ? "Phân mảnh AI" : "AI Chunks"}</span>
                      {activeDocDetail?.chunks_list?.length > 0 && (
                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${previewTab === "chunks" ? "bg-white/20 text-white" : "bg-primary/10 text-primary"
                          }`}>
                          {activeDocDetail.chunks_list.length}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Actions, Badges & Zoom */}
                  <div className="flex items-center gap-2">
                    <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-container-high text-on-surface-variant text-[11px] font-mono font-bold">
                      <Icon name="fa-solid fa-file-lines text-[10px] text-primary" size={10} />
                      {((activeDoc?.name || "").split('.').pop() || "DOC").toUpperCase()}
                    </span>

                    <button
                      type="button"
                      onClick={handleDownloadDoc}
                      disabled={isDownloading}
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-outline-variant/30"
                      title={isVi ? "Tải tệp gốc về máy" : "Download original file"}
                    >
                      <Icon name={isDownloading ? "fa-solid fa-spinner animate-spin" : "fa-solid fa-download"} size={13} />
                      <span className="hidden md:inline">{isVi ? "Tải về" : "Download"}</span>
                    </button>

                    <div className="h-4 w-px bg-outline-variant/30 mx-0.5"></div>

                    {/* Zoom */}
                    <div className="flex items-center gap-1 text-xs font-semibold bg-surface-container-low px-2 py-1 rounded-lg border border-outline-variant/20">
                      <button
                        type="button"
                        onClick={() => setPreviewZoom(Math.max(75, previewZoom - 25))}
                        className="p-1 rounded hover:bg-surface-container text-on-surface"
                        title="Zoom Out"
                      >
                        <Icon name="fa-solid fa-magnifying-glass-minus text-[12px]" size={13} />
                      </button>
                      <span className="text-on-surface px-1 min-w-[3rem] text-center font-mono text-[11px]">{previewZoom}%</span>
                      <button
                        type="button"
                        onClick={() => setPreviewZoom(Math.min(200, previewZoom + 25))}
                        className="p-1 rounded hover:bg-surface-container text-on-surface"
                        title="Zoom In"
                      >
                        <Icon name="fa-solid fa-magnifying-glass-plus text-[12px]" size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewZoom(100)}
                        className="p-1 rounded hover:bg-surface-container text-outline hover:text-on-surface ml-1"
                        title="Reset 100%"
                      >
                        <Icon name="fa-solid fa-arrow-rotate-left text-[11px]" size={12} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Document Page Sheet Rendering */}
                <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/30 shadow-sm space-y-5 flex-1 overflow-y-auto leading-relaxed">
                  {isLoadingDetail ? (
                    <div className="p-12 text-center text-outline space-y-3">
                      <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                      <p className="text-xs font-semibold">{isVi ? "Đang tải dữ liệu thực tế từ Neo4j / Qdrant..." : "Loading live data from Neo4j / Qdrant..."}</p>
                    </div>
                  ) : drawerError ? (
                    <div className="p-8 text-center text-xs space-y-3 bg-red-50/60 rounded-xl border border-red-200 m-4">
                      <Icon name="fa-solid fa-shield-halved text-2xl text-red-600" size={24} />
                      <div className="text-red-900 font-bold text-sm">
                        {isVi ? "Giới hạn quyền truy cập theo phòng ban" : "Department Scope Access Restriction"}
                      </div>
                      <p className="text-red-800 text-xs max-w-md mx-auto leading-relaxed">{drawerError}</p>
                    </div>
                  ) : previewTab === "original" ? (
                    /* TAB 1: ORIGINAL DOCUMENT VIEWER */
                    <div className="space-y-4">
                      {/* Sub-Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-surface-container">
                        <div>
                          <p className="text-[11px] font-bold tracking-widest text-primary uppercase font-mono">
                            {isVi ? "BẢN XEM TRƯỚC TÀI LIỆU NGUYÊN BẢN" : "ORIGINAL DOCUMENT PREVIEW"}
                          </p>
                          <h2 className="text-base sm:text-lg font-bold text-on-surface mt-0.5">
                            {formatDocTitle(activeDoc.name).main}
                          </h2>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 text-[11px] font-semibold flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          {isVi ? "Tài liệu gốc đồng bộ" : "Direct Storage Synced"}
                        </span>
                      </div>

                      {/* Content Switch by File Type */}
                      {((activeDoc?.name || "").split('.').pop() || "").toLowerCase() === "docx" ? (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-3 bg-blue-50/70 dark:bg-blue-950/30 rounded-xl border border-blue-200/60 text-xs text-blue-900 dark:text-blue-200">
                            <span className="flex items-center gap-2 font-medium">
                              <Icon name="fa-solid fa-file-word text-blue-600 text-base" size={16} />
                              {isVi ? "Định dạng Microsoft Word (.docx) • Dựng nguyên bản từ Central Storage" : "Microsoft Word (.docx) layout • Central Storage"}
                            </span>
                            <span className="text-[11px] font-mono text-blue-700/80">A4 Document View</span>
                          </div>

                          <div className="relative bg-slate-100/90 dark:bg-slate-900/60 p-4 md:p-8 rounded-2xl flex justify-center overflow-x-auto min-h-[650px] border border-outline-variant/20 shadow-inner">
                            {/* Loading overlay - does NOT unmount docxContainerRef */}
                            {(isLoadingRaw || isRenderingDocx) && (
                              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/85 dark:bg-slate-900/85 backdrop-blur-xs rounded-2xl space-y-3">
                                <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
                                <p className="text-xs font-semibold text-on-surface">
                                  {isVi ? "Đang tải và kết xuất định dạng Word nguyên bản..." : "Rendering Word document layout..."}
                                </p>
                                <p className="text-[11px] text-outline font-mono">{activeDoc.name}</p>
                              </div>
                            )}

                            {rawError && (
                              <div className="p-6 text-center space-y-3 bg-amber-50/80 border border-amber-200 rounded-xl text-amber-900 w-full max-w-xl mx-auto my-auto z-10">
                                <Icon name="fa-solid fa-circle-exclamation text-amber-600 text-xl" size={20} />
                                <p className="text-xs font-semibold">{rawError}</p>
                                <button
                                  type="button"
                                  onClick={handleDownloadDoc}
                                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Icon name="fa-solid fa-download text-xs" size={12} />
                                  {isVi ? "Tải về máy để mở bằng Microsoft Word" : "Download to open in Word"}
                                </button>
                              </div>
                            )}

                            <div
                              ref={docxContainerRef}
                              className={`bg-white text-slate-900 shadow-xl rounded-lg p-6 md:p-12 max-w-4xl w-full min-h-[750px] border border-slate-200 docx-preview-sheet ${rawError ? "hidden" : "block"
                                }`}
                              style={{
                                transform: previewZoom !== 100 ? `scale(${previewZoom / 100})` : 'none',
                                transformOrigin: 'top center',
                                transition: 'transform 0.2s ease'
                              }}
                            />
                          </div>
                        </div>
                      ) : ((activeDoc?.name || "").split('.').pop() || "").toLowerCase() === "pdf" ? (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-3 bg-rose-50/70 dark:bg-rose-950/30 rounded-xl border border-rose-200/60 text-xs text-rose-900 dark:text-rose-200">
                            <span className="flex items-center gap-2 font-medium">
                              <Icon name="fa-solid fa-file-pdf text-rose-600 text-base" size={16} />
                              {isVi ? "Tệp PDF nguyên bản • Trình xem tích hợp trình duyệt" : "Original PDF • Browser Viewer"}
                            </span>
                            <div className="flex items-center gap-3">
                              <span className="text-[11px] font-mono text-rose-700/80">{activeDoc.size || "1.2 MB"}</span>
                              <button
                                type="button"
                                onClick={handleDownloadDoc}
                                className="px-2.5 py-1 rounded-md bg-rose-600 text-white font-semibold text-[11px] hover:bg-rose-700 transition-colors inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Icon name="fa-solid fa-download text-[10px]" size={10} />
                                <span>{isVi ? "Tải về" : "Download"}</span>
                              </button>
                            </div>
                          </div>

                          {isLoadingRaw ? (
                            <div className="p-16 text-center space-y-3 bg-surface-container-low rounded-2xl border border-outline-variant/30">
                              <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                              <p className="text-xs font-semibold text-on-surface">{isVi ? "Đang tải tệp PDF..." : "Loading PDF..."}</p>
                            </div>
                          ) : rawBlobUrl ? (
                            <div className="rounded-2xl overflow-hidden border border-outline-variant/30 shadow-md bg-slate-900">
                              <iframe
                                src={`${rawBlobUrl}#toolbar=1&navpanes=1`}
                                className="w-full h-[750px] border-none"
                                title={activeDoc.name}
                              />
                            </div>
                          ) : (
                            /* Graceful Rich Text Fallback for PDF when raw blob is unavailable */
                            <div className="bg-white dark:bg-surface-container-low p-6 rounded-2xl border border-outline-variant/20 shadow-xs space-y-4">
                              <div className="pb-3 border-b border-outline-variant/20 flex items-center justify-between text-xs text-on-surface-variant font-mono">
                                <span className="font-bold text-primary flex items-center gap-1.5">
                                  <Icon name="fa-solid fa-file-lines" size={13} />
                                  {isVi ? "NỘI DUNG ĐIỀU KHOẢN HỢP ĐỒNG TRÍCH XUẤT" : "EXTRACTED CLAUSES (CUAD OCR)"}
                                </span>
                                <span>{activeDocDetail?.chunks_list?.length || activeDoc.chunk_count || 4} Đoạn trích</span>
                              </div>
                              <div className="text-sm font-sans leading-relaxed text-on-surface space-y-3.5 select-text">
                                {activeDocDetail?.chunks_list?.length > 0 ? (
                                  activeDocDetail.chunks_list.map((c, idx) => (
                                    <div key={idx} className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                                      <div className="text-[11px] font-mono font-bold text-primary mb-1">
                                        § Đoạn trích #{idx + 1}
                                      </div>
                                      <p className="whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-200 text-xs sm:text-sm">
                                        {c.text}
                                      </p>
                                    </div>
                                  ))
                                ) : (
                                  <div className="space-y-3">
                                    <div className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/20">
                                      <div className="text-[11px] font-mono font-bold text-primary mb-1">§ Điều khoản chính (Section 1.1)</div>
                                      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                                        {activeDocDetail?.snippet || activeDocDetail?.text || `Tài liệu hợp đồng ${formatDocTitle(activeDoc.name).main} đã được lập chỉ mục toàn văn trong hệ thống đồ thị tri thức Neo4j và phân mảnh vector Qdrant. Nhấn tab "Phân mảnh AI" để kiểm tra chi tiết các vector embedding và liên kết thực thể pháp lý.`}
                                      </p>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (["csv", "xlsx"].includes(((activeDoc?.name || "").split('.').pop() || "").toLowerCase())) && activeDocDetail?.records?.length > 0 ? (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-3 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/60 text-xs text-emerald-900 dark:text-emerald-200">
                            <span className="flex items-center gap-2 font-medium">
                              <Icon name="fa-solid fa-table-cells text-emerald-600 text-base" size={16} />
                              {isVi ? `Bảng tính dữ liệu (${((activeDoc?.name || "").split('.').pop() || "").toUpperCase()}) • ${activeDocDetail.records.length} bản ghi` : `Spreadsheet • ${activeDocDetail.records.length} records`}
                            </span>
                          </div>

                          <div className="overflow-x-auto border border-outline-variant/20 rounded-xl shadow-xs">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-surface-container-low font-bold text-outline uppercase tracking-wider">
                                <tr>
                                  <th className="p-2.5 font-mono text-center w-12 border-b border-outline-variant/20">#</th>
                                  {Object.keys(activeDocDetail.records[0]).map((key) => (
                                    <th key={key} className="p-2.5 font-mono border-b border-outline-variant/20">{key}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {activeDocDetail.records.map((row, rIdx) => (
                                  <tr key={rIdx} className="border-b border-outline-variant/10 hover:bg-surface-container-low/60 transition-colors">
                                    <td className="p-2.5 font-mono text-center text-outline-variant font-bold">{rIdx + 1}</td>
                                    {Object.values(row).map((val, cIdx) => (
                                      <td key={cIdx} className="p-2.5 font-mono text-on-surface">
                                        {val === null || val === undefined ? "-" : String(val)}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ) : (
                        /* Continuous Document Reader Mode (Fallback for Text / Markdown / Extracted Text) */
                        <div className="bg-white dark:bg-surface-container-low p-8 rounded-2xl border border-outline-variant/20 shadow-xs space-y-4">
                          <div className="pb-3 border-b border-outline-variant/20 flex items-center justify-between text-xs text-on-surface-variant font-mono">
                            <span>{isVi ? "CHẾ ĐỘ ĐỌC VĂN BẢN TOÀN VĂN" : "FULL TEXT READER MODE"}</span>
                            <span>{activeDocDetail?.chunks_list?.length || 0} Đoạn trích</span>
                          </div>
                          <div className="text-sm font-sans leading-relaxed text-on-surface space-y-4 select-text">
                            {activeDocDetail?.chunks_list?.length > 0 ? (
                              activeDocDetail.chunks_list.map((c, idx) => (
                                <p key={idx} className="whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-200">
                                  {c.text}
                                </p>
                              ))
                            ) : (
                              <p className="text-outline italic">{isVi ? "Không có nội dung văn bản để hiển thị." : "No text content available to display."}</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* TAB 2: AI VECTOR CHUNKS AUDIT */
                    <div className="space-y-4">
                      <div className="text-center pb-4 border-b border-surface-container">
                        <p className="text-xs font-bold tracking-widest text-primary uppercase font-mono">
                          {isVi ? "PHÂN MẢNH VECTOR & ĐỒ THỊ" : "AI VECTOR & GRAPH CHUNKS"}
                        </p>
                        <h2 className="text-xl font-bold text-on-surface mt-1">{activeDoc.name}</h2>
                        <p className="text-xs text-on-surface-variant font-mono">
                          {isVi ? `Tập tin chứa ${activeDoc.chunk_count || activeDocDetail?.chunks_list?.length || 0} Vector Chunks (Kích thước nhúng 384 dims)` : `Contains ${activeDoc.chunk_count || activeDocDetail?.chunks_list?.length || 0} Vector Chunks (384-dim embeddings)`}
                        </p>
                      </div>

                      {activeDocDetail?.chunks_list?.length > 0 ? (
                        <div className="space-y-3">
                          {activeDocDetail.chunks_list.map((c, idx) => (
                            <div key={idx} className="bg-amber-100/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/50 p-4 rounded-xl shadow-xs space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-amber-900 dark:text-amber-300 flex items-center gap-1.5 font-bold">
                                  <Icon name="fa-solid fa-highlighter text-amber-700 dark:text-amber-400" size={15} /> Chunk #{c.chunk_id !== undefined ? c.chunk_id : idx}
                                </span>
                                <span className="bg-amber-200 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 font-bold px-2 py-0.5 rounded-full text-[11px]">
                                  {activeDoc.source === "aegis_local_file_watcher" || activeDocDetail?.source === "aegis_local_file_watcher"
                                    ? "Watcher Chunk"
                                    : "Qdrant Vector Hit"}
                                </span>
                              </div>
                              <p className="text-amber-950 dark:text-amber-100 text-sm font-normal leading-relaxed whitespace-pre-wrap font-sans">
                                {c.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center text-xs text-outline space-y-2">
                          <Icon name="fa-solid fa-layer-group text-2xl text-outline/40" size={20} />
                          <p>{isVi ? "Tài liệu này chưa có dữ liệu vector chunk." : "No vector chunk data available."}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Pane (Metadata & Schema Inspector Pane) */}
              <div className="lg:col-span-5 xl:col-span-4 min-w-0 bg-surface-container-lowest p-5 lg:p-6 flex flex-col justify-between space-y-6 overflow-y-auto overflow-x-hidden">
                <div className="space-y-5 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-on-surface flex items-center gap-2">
                      <Icon name="fa-solid fa-circle-nodes text-primary text-[18px]" size={18} />
                      <span>{isVi ? "Metadata & Quan hệ Đồ thị" : "Metadata & Graph Mapping"}</span>
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-primary-fixed text-primary font-bold text-xs">
                      Neo4j Indexed
                    </span>
                  </div>

                  {/* Key Metadata Table (Section 21 Standard) */}
                  <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/30 space-y-2 text-xs min-w-0">
                    {activeDoc.oldName && (
                      <div className="flex justify-between py-1.5 border-b border-surface-container bg-amber-50/70 px-2.5 rounded-lg border border-amber-200 gap-2">
                        <span className="text-amber-900 font-semibold flex-shrink-0">{isVi ? "Tên cũ (Trước đổi):" : "Previous Name:"}</span>
                        <span className="font-bold text-amber-950 font-mono line-through truncate text-right">{activeDoc.oldName}</span>
                      </div>
                    )}
                    <div className="flex justify-between py-1 border-b border-surface-container gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">{isVi ? "Tên tài liệu:" : "Document Name:"}</span>
                      <span className="font-bold text-on-surface truncate text-right flex-1" title={activeDoc.name}>
                        {formatDocTitle(activeDoc.name).main}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-surface-container gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">{isVi ? "Khóa bảo mật:" : "Security Access:"}</span>
                      <span className="font-mono text-[11px] font-semibold text-on-surface bg-surface-container-high px-2 py-0.5 rounded">
                        {activeDoc.access || "RBAC Strict (Level 3)"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-surface-container gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">{isVi ? "Schema dữ liệu:" : "Data Schema:"}</span>
                      <span className="font-mono text-[11px] font-semibold text-primary truncate max-w-[180px] text-right" title={activeDoc.schema || "AEGIS Pháp chế Schema"}>
                        {activeDoc.schema || "AEGIS Pháp chế"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-surface-container gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">{isVi ? "Phòng ban:" : "Department:"}</span>
                      <span className="font-bold text-on-surface text-right truncate">
                        {(activeDoc.deptLabel || activeDoc.department || "").replace(/\s*\(.*?\)/g, "").trim()}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-surface-container gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">{isVi ? "Mã định danh (ID):" : "Document ID:"}</span>
                      <span className="font-mono font-bold text-on-surface">{activeDoc.id}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-surface-container gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">{isVi ? "Trạng thái:" : "Status:"}</span>
                      <span className={`font-bold px-2 py-0.5 rounded text-[11px] inline-flex items-center gap-1 ${activeDoc.status === "INDEXED"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                        : activeDoc.status === "FAILED"
                          ? "bg-rose-50 text-rose-700 border border-rose-300"
                          : "bg-amber-50 text-amber-700 border border-amber-300"
                        }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${activeDoc.status === "INDEXED" ? "bg-emerald-500" : activeDoc.status === "FAILED" ? "bg-rose-500" : "bg-amber-500 animate-pulse"
                          }`}></span>
                        {isVi ? (activeDoc.status === "INDEXED" ? "Đã lập chỉ mục" : activeDoc.status === "FAILED" ? "Thất bại" : "Chờ xử lý") : (activeDoc.status || "INDEXED")}
                      </span>
                    </div>
                    <div className="flex flex-col py-1 border-b border-surface-container min-w-0">
                      <span className="text-on-surface-variant mb-0.5">{isVi ? "Kho lưu trữ trung tâm:" : "Central Storage:"}</span>
                      <span className="font-mono text-[11px] text-primary bg-primary/5 px-2 py-1 rounded border border-primary/20 break-all select-all">
                        {activeDoc.storage_path || activeDoc.storagePath || `/data/${activeDoc.deptKey || 'legal'}/${activeDoc.name}`}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-surface-container gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">{isVi ? "Dung lượng:" : "File Size:"}</span>
                      <span className="font-semibold text-on-surface">{activeDoc.size || "1.2 MB"}</span>
                    </div>
                    <div className="flex flex-col py-1 border-b border-surface-container min-w-0">
                      <span className="text-on-surface-variant mb-0.5">SHA-256 Hash:</span>
                      <span className="font-mono text-[10px] text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded truncate select-all" title={activeDoc.hash || activeDoc.file_hash}>
                        {activeDoc.hash || activeDoc.file_hash || "SHA-256 Verified"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-surface-container gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">{isVi ? "Thời gian tạo:" : "Created At:"}</span>
                      <span className="font-semibold text-on-surface">{activeDoc.created_at || activeDoc.lastSynced}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-surface-container gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">{isVi ? "Thời gian cập nhật:" : "Updated At:"}</span>
                      <span className="font-semibold text-on-surface">{activeDoc.updated_at || activeDoc.lastSynced}</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-surface-container gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">Qdrant Vector DB:</span>
                      <span className="flex items-center gap-1 font-bold text-xs text-emerald-600 text-right">
                        <span>✓ {isVi ? "Đã lập chỉ mục" : "Indexed"}</span>
                        <span className="text-on-surface font-mono text-[11px]">({activeDoc.chunk_count || activeDoc.chunks || 0} {isVi ? "mảnh" : "chunks"})</span>
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-1 gap-2">
                      <span className="text-on-surface-variant flex-shrink-0">Neo4j Graph DB:</span>
                      <span className="font-bold text-xs text-emerald-600 text-right">
                        {activeDoc.neo4j_synced !== false ? (isVi ? "✓ Đã đồng bộ" : "✓ Synced") : (isVi ? "Chờ xử lý" : "Pending")}
                      </span>
                    </div>
                  </div>

                  {/* Neo4j Graph Relationship Summary */}
                  <div className="space-y-2 min-w-0">
                    <p className="text-xs uppercase font-bold tracking-wider text-on-surface-variant flex items-center gap-1.5">
                      <Icon name="fa-solid fa-diagram-project text-primary text-[12px]" size={12} />
                      <span>{isVi ? "Đồ thị quan hệ tài liệu" : "Document Relationship Graph"}</span>
                    </p>
                    <div className="bg-surface-container-low p-3.5 rounded-xl border border-outline-variant/30 space-y-2.5 text-xs min-w-0">
                      <div className="flex items-center gap-2 pb-2 border-b border-outline-variant/15 text-xs font-bold text-primary">
                        <Icon name="fa-solid fa-file-contract" size={13} />
                        <span className="truncate" title={activeDoc.name}>
                          {formatDocTitle(activeDoc.name).main || activeDoc.name}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {activeDoc.neo4jRel?.map((rel, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-xs flex-wrap">
                            <span className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded ${rel.isRisk ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              }`}>
                              [{rel.rel}]
                            </span>
                            <Icon name="fa-solid fa-arrow-right text-[10px] text-outline shrink-0" size={10} />
                            <span className={`font-semibold px-2 py-0.5 rounded break-all ${rel.isRisk ? "bg-rose-50 text-rose-900 border border-rose-200" : "bg-cyan-50 text-cyan-900 border border-cyan-200"
                              }`}>
                              {rel.to}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Extracted Entity Triples List */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="uppercase font-bold tracking-wider text-on-surface-variant">
                        {isVi ? "Thực thể tri thức đã bóc tách" : "Extracted Entity Triples"}
                      </span>
                      <span className="font-mono text-primary font-bold">
                        {activeDoc.entities?.length || 0} {isVi ? "THỰC THỂ" : "ENTITIES"}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {activeDoc.entities?.map((ent, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 bg-surface-container-low rounded-lg border border-outline-variant/10 text-xs"
                        >
                          <span className="text-outline font-semibold uppercase text-[11px]">{ent.key}</span>
                          <span className={`font-mono font-bold ${ent.type === "risk" ? "text-error" : ent.type === "financial" ? "text-primary" : "text-on-surface"
                            }`}>
                            {ent.val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Actions & Policy Callout */}
                <div className="space-y-3 pt-4 border-t border-surface-container">
                  {/* Security Policy Callout */}
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed flex items-start gap-2">
                    <Icon name="fa-solid fa-shield-halved text-amber-700 text-[16px] shrink-0 mt-0.5" size={16} />
                    <div>
                      <strong className="font-bold">{isVi ? "Chính sách bảo mật tài liệu: " : "Document Security Policy: "}</strong>
                      {isVi
                        ? "Tài khoản Standard & Dept Manager chỉ được xem trước (Read-Only). Quyền Tải xuống tài liệu gốc được kiểm soát chặt chẽ theo Audit Log."
                        : "Standard & Dept Manager accounts are restricted to Read-Only preview. Raw file downloads are restricted and audited."}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <button
                      onClick={handleVerifyCurrentDoc}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold shadow transition-all flex items-center justify-center gap-2 ${isDocVerified
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : "bg-primary text-on-primary hover:bg-blue-700"
                        }`}
                    >
                      <Icon name={isDocVerified ? "fa-solid fa-check" : "fa-solid fa-shield-check"} size={14} />
                      <span>
                        {isDocVerified
                          ? (isVi ? "Đã xác thực & Đồng bộ vào Neo4j" : "✓ Verified & Committed to Neo4j")
                          : (isVi ? "Xác thực Toàn bộ Thực thể" : "Verify All Extractions (HITL)")}
                      </span>
                    </button>

                    <button
                      onClick={handleDownloadDoc}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2 ${isAdmin
                        ? "bg-surface-container-high text-on-surface hover:bg-surface-container border-outline-variant/40"
                        : "bg-surface-container-low text-outline border-outline-variant/20 cursor-not-allowed opacity-75"
                        }`}
                    >
                      <Icon name="fa-solid fa-cloud-arrow-down text-[15px]" size={15} />
                      <span>{isVi ? "Tải xuống tài liệu gốc" : "Download Raw Document"}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${isAdmin ? "bg-primary/10 text-primary" : "bg-outline-variant/40 text-outline"
                        }`}>
                        {isAdmin ? (isVi ? "Admin Đã xác thực" : "Admin Verified") : (isVi ? "Chỉ Admin" : "Admin Only")}
                      </span>
                    </button>

                    {/* Quản lý tệp kho lưu trữ (Đổi tên, Thay file, Xóa) */}
                    <div className="pt-2 border-t border-surface-container">
                      <p className="text-[11px] font-bold text-outline uppercase tracking-wider mb-2">
                        {isVi ? "Quản lý tệp kho lưu trữ" : "File Management"}
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          onClick={(e) => handleOpenRename(activeDoc, e)}
                          className="py-2 px-2 rounded-xl bg-surface-container-low hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 text-on-surface border border-outline-variant/30 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                          title={isVi ? "Đổi tên tài liệu" : "Rename"}
                        >
                          <Icon name="fa-solid fa-pen-to-square text-amber-600" size={13} />
                          <span>{isVi ? "Đổi tên" : "Rename"}</span>
                        </button>
                        <button
                          onClick={(e) => handleOpenReplace(activeDoc, e)}
                          className="py-2 px-2 rounded-xl bg-surface-container-low hover:bg-blue-50 hover:text-blue-800 hover:border-blue-300 text-on-surface border border-outline-variant/30 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                          title={isVi ? "Thay file mới" : "Replace File"}
                        >
                          <Icon name="fa-solid fa-arrow-right-arrow-left text-blue-600" size={13} />
                          <span>{isVi ? "Thay file" : "Replace"}</span>
                        </button>
                        <button
                          onClick={(e) => handleOpenDelete(activeDoc, e)}
                          className="py-2 px-2 rounded-xl bg-surface-container-low hover:bg-error/10 hover:text-error hover:border-error/30 text-on-surface border border-outline-variant/30 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                          title={isVi ? "Xóa tài liệu" : "Delete"}
                        >
                          <Icon name="fa-regular fa-trash-can text-error" size={13} />
                          <span>{isVi ? "Xóa" : "Delete"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setIsDrawerOpen(false);
                          const targetDoc = activeDoc?.name || activeDoc?.raw_id || activeDoc?.id || selectedDocId || null;
                          if (onNavigate) onNavigate("knowledge", targetDoc);
                        }}
                        className="flex-1 py-2 px-3 rounded-xl bg-surface-container-low text-on-surface hover:bg-surface-container border border-outline-variant/30 text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                      >
                        <Icon name="fa-solid fa-circle-nodes text-primary" size={15} />
                        <span>{isVi ? "Mở trên Đồ thị" : "Open in Graph"}</span>
                      </button>
                      <button
                        onClick={() => {
                          setIsDrawerOpen(false);
                          if (onNavigate) onNavigate("copilot");
                        }}
                        className="flex-1 py-2 px-3 rounded-xl bg-surface-container-low text-on-surface hover:bg-surface-container border border-outline-variant/30 text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                      >
                        <Icon name="fa-solid fa-robot text-cyan-600" size={15} />
                        <span>{isVi ? "Hỏi Copilot" : "Ask Copilot"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* UPLOAD DOCUMENT MODAL (+ Upload tài liệu) */}
      {/* ========================================================================= */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between bg-surface-container-low/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Icon name="fa-solid fa-cloud-arrow-up text-[18px]" size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-on-surface">
                    {isVi ? "Tải lên tài liệu mới" : "Upload New Document"}
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    {isVi ? "Lưu vào Kho Lưu Trữ Trung Tâm (/data) & Tự Động Nạp" : "Save to Central Storage (/data) & Auto-Ingest"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all cursor-pointer"
              >
                <Icon name="fa-solid fa-xmark text-[16px]" size={16} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Phòng ban / Loại tri thức Selector (Gộp gọn 1 ô chuẩn UX) */}
              <div>
                <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-2">
                  {isVi ? "Phòng ban / Loại tri thức" : "Department / Knowledge Type"}
                </label>
                <select
                  value={uploadDept}
                  onChange={(e) => {
                    const dept = e.target.value;
                    setUploadDept(dept);
                    if (dept === "legal") setUploadResourceType("LEGAL");
                    else if (dept === "sales") setUploadResourceType("SALES");
                    else if (dept === "accounting_procurement") setUploadResourceType("ACCOUNTING_PROCUREMENT");
                    else if (dept === "it") setUploadResourceType("IT");
                    else if (dept === "rnd") setUploadResourceType("RND");
                  }}
                  className="w-full py-2.5 px-3 bg-surface-container-low rounded-xl text-sm text-on-surface border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs"
                >
                  {visibleDepartments && visibleDepartments.length > 0 ? (
                    visibleDepartments.map((d) => (
                      <option key={d.key} value={d.folder || d.key}>
                        {isVi ? d.displayName : d.shortName} — /data/{d.folder || d.key}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="sales">{isVi ? "Kinh doanh" : "Sales"}</option>
                      <option value="legal">{isVi ? "Pháp chế" : "Legal"}</option>
                      <option value="accounting_procurement">{isVi ? "Kế toán / Thu mua" : "Accounting & Procurement"}</option>
                      <option value="it">{isVi ? "Công nghệ / CNTT" : "Information Technology (IT)"}</option>
                      <option value="rnd">{isVi ? "Nghiên cứu & Phát triển" : "Research & Development (R&D)"}</option>
                    </>
                  )}
                </select>
                <span className="text-[11px] text-on-surface-variant mt-1.5 block">
                  {isVi ? "Tài liệu sẽ được phân bổ và áp dụng quyền kiểm duyệt theo Ma trận Phân quyền của phòng ban." : "Document will be routed and permissions applied according to department RBAC matrix."}
                </span>
              </div>

              {/* Informational Policy Banner */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                <Icon name="fa-solid fa-clock text-amber-600 mt-0.5" size={14} />
                <span className="leading-relaxed">
                  {isAdmin
                    ? (isVi
                      ? "Bạn đang đăng nhập với quyền Admin hệ thống. Tài liệu tải lên sẽ được tự động phê duyệt và lập chỉ mục trực tiếp vào Kho tri thức AI."
                      : "You are logged in as Admin. Documents will be auto-approved and ingested immediately.")
                    : (isVi
                      ? "Quy trình kiểm duyệt: Tài liệu sau khi gửi sẽ nằm ở trạng thái 'Chờ phê duyệt' để Admin hệ thống kiểm tra tính hợp lệ trước khi đồng bộ vào AI Copilot."
                      : "Approval Flow: Your document will enter 'Pending Approval' status for Admin review before syncing into the AI Knowledge Base.")}
                </span>
              </div>

              {/* File Dropzone */}
              <div>
                <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-2">
                  {isVi ? "Tệp tài liệu (.pdf, .docx, .xlsx, .csv, .txt)" : "Document File (.pdf, .docx, .xlsx, .csv, .txt)"}
                </label>
                <div
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${uploadFile
                    ? "border-primary bg-primary/5"
                    : "border-outline-variant/60 hover:border-primary hover:bg-surface-container-low"
                    }`}
                  onClick={() => document.getElementById("file-upload-input")?.click()}
                >
                  <input
                    id="file-upload-input"
                    type="file"
                    accept=".pdf,.docx,.xlsx,.csv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setUploadFile(e.target.files[0]);
                        setUploadError("");
                      }
                    }}
                  />
                  {uploadFile ? (
                    <div className="flex items-center justify-center gap-3">
                      <Icon name="fa-solid fa-file-circle-check text-primary text-[28px]" size={28} />
                      <div className="text-left">
                        <p className="text-sm font-bold text-on-surface">{uploadFile.name}</p>
                        <p className="text-xs text-on-surface-variant">
                          {(uploadFile.size / (1024 * 1024)).toFixed(2)} MB • {uploadFile.name.split('.').pop()?.toUpperCase()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setUploadFile(null);
                        }}
                        className="ml-auto text-xs text-error hover:underline"
                      >
                        {isVi ? "Đổi tệp" : "Change"}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Icon name="fa-solid fa-cloud-arrow-up text-on-surface-variant text-[28px]" size={28} />
                      <p className="text-sm font-semibold text-on-surface">
                        {isVi ? "Nhấp hoặc kéo thả tệp vào đây" : "Click or drag file here"}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {isVi ? "Hỗ trợ PDF, DOCX, XLSX, CSV, TXT (TXT tối đa 10MB, khác 50MB)" : "Supports PDF, DOCX, XLSX, CSV, TXT (TXT max 10MB, others 50MB)"}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Error Message */}
              {uploadError && (
                <div className="p-3 rounded-xl bg-error/10 border border-error/30 text-error text-xs flex items-center gap-2">
                  <Icon name="fa-solid fa-circle-exclamation text-[14px]" size={14} />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Success Message */}
              {uploadSuccessMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2.5">
                  <Icon name="fa-solid fa-circle-check text-[16px] mt-0.5 text-emerald-600" size={16} />
                  <span className="leading-relaxed font-medium">{uploadSuccessMsg}</span>
                </div>
              )}

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container-high transition-all"
                  disabled={isUploading}
                >
                  {isVi ? "Hủy" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={!uploadFile || isUploading}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold text-on-primary bg-primary shadow transition-all flex items-center gap-2 ${!uploadFile || isUploading ? "opacity-60 cursor-not-allowed" : "hover:bg-blue-700 cursor-pointer"
                    }`}
                  style={{ backgroundColor: "#2563eb", color: "#ffffff" }}
                >
                  {isUploading ? (
                    <>
                      <Icon name="fa-solid fa-spinner animate-spin text-[14px]" size={14} />
                      <span>{isVi ? "Đang gửi lên hàng đợi..." : "Submitting..."}</span>
                    </>
                  ) : (
                    <>
                      <Icon name="fa-solid fa-paper-plane text-[13px]" size={13} />
                      <span>{isAdmin ? (isVi ? "Tải lên & Duyệt ngay" : "Upload & Approve") : (isVi ? "Gửi tài liệu chờ duyệt" : "Submit for Approval")}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MY UPLOAD APPROVALS QUEUE MODAL (Trạng thái tài liệu đã gửi của tôi) */}
      {/* ========================================================================= */}
      {isMyApprovalsOpen && (
        <div className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between bg-surface-container-low/50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Icon name="fa-solid fa-clock-rotate-left text-[17px]" size={17} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-on-surface">
                    {isVi ? "Trạng thái tài liệu đã gửi của tôi" : "My Submitted Documents Queue"}
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    {isVi ? "Theo dõi tiến độ kiểm duyệt và nạp vào Kho tri thức của Admin" : "Track status of documents submitted for Admin review"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsMyApprovalsOpen(false)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all"
              >
                <Icon name="fa-solid fa-xmark text-[16px]" size={16} />
              </button>
            </div>

            {/* Content List */}
            <div className="p-6 overflow-y-auto flex-1">
              {loadingMyApprovals ? (
                <div className="py-12 text-center text-sm text-on-surface-variant">
                  {isVi ? "Đang tải dữ liệu hàng đợi..." : "Loading queue..."}
                </div>
              ) : myApprovalsList.length === 0 ? (
                <div className="py-12 text-center text-on-surface-variant space-y-2">
                  <Icon name="fa-solid fa-folder-open text-[32px] text-outline-variant" size={32} />
                  <p className="text-sm font-medium">{isVi ? "Bạn chưa gửi tài liệu nào lên hàng đợi" : "No documents submitted yet"}</p>
                  <p className="text-xs text-outline">{isVi ? "Bấm '+ Upload tài liệu' để tải tệp lên chờ phê duyệt." : "Click '+ Upload' to submit files."}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myApprovalsList.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-outline-variant/30 bg-surface-container-low/60 hover:bg-surface-container transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${item.file_type === "PDF"
                          ? "bg-red-500/10 text-red-600"
                          : item.file_type === "CSV"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-blue-500/10 text-blue-600"
                          }`}>
                          {item.file_type}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-on-surface leading-tight">
                            {item.file_name}
                          </div>
                          <div className="text-xs text-on-surface-variant mt-1 flex flex-wrap items-center gap-2">
                            <span className="font-medium text-primary">{item.resource_type}</span>
                            <span>•</span>
                            <span>{(item.file_size / 1024).toFixed(1)} KB</span>
                            <span>•</span>
                            <span>{item.created_at ? new Date(item.created_at).toLocaleString("vi-VN") : "—"}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center sm:justify-end gap-2">
                        {item.status === "PENDING" && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold border border-amber-500/25">
                            <Icon name="fa-solid fa-clock text-[11px]" size={11} />
                            <span>{isVi ? "Đang chờ Admin duyệt" : "Pending Review"}</span>
                          </span>
                        )}
                        {item.status === "APPROVED" && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-500/25">
                            <Icon name="fa-solid fa-check text-[11px]" size={11} />
                            <span>{isVi ? "Đã phê duyệt" : "Approved"}</span>
                          </span>
                        )}
                        {item.status === "REJECTED" && (
                          <div className="flex flex-col items-end">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 text-red-700 dark:text-red-300 text-xs font-bold border border-red-500/25">
                              <Icon name="fa-solid fa-xmark text-[11px]" size={11} />
                              <span>{isVi ? "Bị từ chối" : "Rejected"}</span>
                            </span>
                            {item.review_note && (
                              <span className="text-[11px] text-error mt-1 max-w-[220px] text-right truncate" title={item.review_note}>
                                Lý do: {item.review_note}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 border-t border-outline-variant/20 flex items-center justify-between bg-surface-container-low/40">
              <span className="text-xs text-on-surface-variant">
                {myPendingCount > 0
                  ? (isVi ? `${myPendingCount} tài liệu đang chờ Admin kiểm duyệt` : `${myPendingCount} items pending`)
                  : (isVi ? "Tất cả tài liệu đã được xử lý" : "All items reviewed")}
              </span>
              <button
                type="button"
                onClick={() => setIsMyApprovalsOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-on-surface bg-surface-container-high hover:bg-surface-container transition-all"
              >
                {isVi ? "Đóng" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* RENAME DOCUMENT MODAL */}
      {/* ========================================================================= */}
      {renameModalDoc && (
        <div className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between bg-surface-container-low/50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Icon name="fa-solid fa-pen-to-square text-[18px]" size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-on-surface">
                    {isVi ? "Đổi tên tài liệu" : "Rename Document"}
                  </h3>
                  <p className="text-xs text-on-surface-variant font-mono truncate max-w-[240px]">
                    {renameModalDoc.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setRenameModalDoc(null)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all cursor-pointer"
              >
                <Icon name="fa-solid fa-xmark text-[16px]" size={16} />
              </button>
            </div>

            <form onSubmit={handleRenameSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-2">
                  {isVi ? "Tên tệp mới (Kèm phần mở rộng)" : "New File Name (With Extension)"}
                </label>
                <input
                  type="text"
                  value={renameNewName}
                  onChange={(e) => setRenameNewName(e.target.value)}
                  className="w-full py-2.5 px-3 bg-surface-container-low rounded-xl text-sm text-on-surface border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary font-mono shadow-2xs"
                  placeholder="Contract_NewName.pdf"
                  required
                />
              </div>

              <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/30 text-[11.5px] text-on-surface-variant flex items-start gap-2.5">
                <Icon name="fa-solid fa-circle-info text-amber-600 mt-0.5" size={14} />
                <span className="leading-relaxed">
                  {isVi
                    ? "Tên tệp sẽ được đồng bộ cập nhật trong Central Storage (/data), payload Qdrant và đồ thị Neo4j mà không làm mất liên kết hay phải nhúng lại vector."
                    : "File name will be synchronized in Central Storage (/data), Qdrant payload, and Neo4j graph without re-embedding."}
                </span>
              </div>

              {renameError && (
                <div className="p-3 rounded-xl bg-error/10 border border-error/30 text-error text-xs flex items-center gap-2">
                  <Icon name="fa-solid fa-circle-exclamation text-[14px]" size={14} />
                  <span>{renameError}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRenameModalDoc(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container-high transition-all cursor-pointer"
                  disabled={isRenaming}
                >
                  {isVi ? "Hủy" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isRenaming || !renameNewName.trim() || renameNewName.trim() === renameModalDoc.name}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-primary shadow transition-all hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
                >
                  {isRenaming ? (
                    <>
                      <Icon name="fa-solid fa-spinner animate-spin text-[14px]" size={14} />
                      <span>{isVi ? "Đang đổi tên..." : "Renaming..."}</span>
                    </>
                  ) : (
                    <>
                      <Icon name="fa-solid fa-check text-[14px]" size={14} />
                      <span>{isVi ? "Lưu thay đổi" : "Save Changes"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REPLACE DOCUMENT FILE MODAL */}
      {/* ========================================================================= */}
      {replaceModalDoc && (
        <div className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-outline-variant/20 flex items-center justify-between bg-surface-container-low/50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <Icon name="fa-solid fa-arrow-right-arrow-left text-[18px]" size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-on-surface">
                    {isVi ? "Thay thế nội dung tệp" : "Replace Document File"}
                  </h3>
                  <p className="text-xs text-on-surface-variant font-mono truncate max-w-[260px]">
                    {replaceModalDoc.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReplaceModalDoc(null)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all cursor-pointer"
              >
                <Icon name="fa-solid fa-xmark text-[16px]" size={16} />
              </button>
            </div>

            <form onSubmit={handleReplaceSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-2">
                  {isVi ? "Chọn tệp tài liệu mới để ghi đè" : "Select Replacement File"}
                </label>
                <div
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${replaceFile
                    ? "border-primary bg-primary/5"
                    : "border-outline-variant/60 hover:border-primary hover:bg-surface-container-low"
                    }`}
                  onClick={() => document.getElementById("file-replace-input")?.click()}
                >
                  <input
                    id="file-replace-input"
                    type="file"
                    accept=".pdf,.docx,.xlsx,.csv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setReplaceFile(e.target.files[0]);
                        setReplaceError("");
                      }
                    }}
                  />
                  {replaceFile ? (
                    <div className="flex items-center justify-center gap-3">
                      <Icon name="fa-solid fa-file-circle-check text-primary text-[28px]" size={28} />
                      <div className="text-left">
                        <p className="text-sm font-bold text-on-surface">{replaceFile.name}</p>
                        <p className="text-xs text-on-surface-variant">
                          {(replaceFile.size / (1024 * 1024)).toFixed(2)} MB • {replaceFile.name.split('.').pop()?.toUpperCase()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReplaceFile(null);
                        }}
                        className="ml-auto text-xs text-error hover:underline cursor-pointer"
                      >
                        {isVi ? "Đổi tệp" : "Change"}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Icon name="fa-solid fa-cloud-arrow-up text-on-surface-variant text-[28px]" size={28} />
                      <p className="text-sm font-semibold text-on-surface">
                        {isVi ? "Nhấp hoặc kéo thả tệp mới vào đây" : "Click or drag replacement file"}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {isVi ? "Tối đa 50MB (PDF, DOCX, XLSX, CSV)" : "Max 50MB (PDF, DOCX, XLSX, CSV)"}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[11.5px] text-blue-900 flex items-start gap-2.5">
                <Icon name="fa-solid fa-arrows-rotate text-blue-600 mt-0.5" size={14} />
                <span className="leading-relaxed">
                  {isVi
                    ? "Hệ thống sẽ ghi đè vào Central Storage, xóa các vector chunks cũ, tự động trích xuất nội dung tệp mới, lập chỉ mục Qdrant và cập nhật Document trong Neo4j."
                    : "System will overwrite file in Central Storage, purge old vectors, re-chunk and embed into Qdrant, and update Neo4j."}
                </span>
              </div>

              {replaceError && (
                <div className="p-3 rounded-xl bg-error/10 border border-error/30 text-error text-xs flex items-center gap-2">
                  <Icon name="fa-solid fa-circle-exclamation text-[14px]" size={14} />
                  <span>{replaceError}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReplaceModalDoc(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container-high transition-all cursor-pointer"
                  disabled={isReplacing}
                >
                  {isVi ? "Hủy" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={!replaceFile || isReplacing}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-primary shadow transition-all hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
                >
                  {isReplacing ? (
                    <>
                      <Icon name="fa-solid fa-spinner animate-spin text-[14px]" size={14} />
                      <span>{isVi ? "Đang thay thế & Ingest..." : "Replacing & Ingesting..."}</span>
                    </>
                  ) : (
                    <>
                      <Icon name="fa-solid fa-arrow-right-arrow-left text-[14px]" size={14} />
                      <span>{isVi ? "Tải lên & Thay thế" : "Upload & Replace"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {deleteModalDoc && (
        <div className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest border border-error/40 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-error/20 flex items-center justify-between bg-rose-50/60">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-error/15 text-error flex items-center justify-center">
                  <Icon name="fa-solid fa-triangle-exclamation text-[18px]" size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-on-surface">
                    {isVi ? "Xác nhận xóa tài liệu" : "Confirm Document Deletion"}
                  </h3>
                  <p className="text-xs text-error font-semibold">
                    {isVi ? "Hành động này không thể hoàn tác" : "This action cannot be undone"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDeleteModalDoc(null)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all cursor-pointer"
              >
                <Icon name="fa-solid fa-xmark text-[16px]" size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant">{isVi ? "Tên tệp:" : "File Name:"}</span>
                  <span className="font-mono font-bold text-on-surface truncate max-w-[220px]" title={deleteModalDoc.name}>{deleteModalDoc.name}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant">{isVi ? "Phòng ban:" : "Department:"}</span>
                  <span className="font-semibold text-on-surface">{deleteModalDoc.deptLabel || deleteModalDoc.department}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-on-surface-variant">{isVi ? "Mã định danh:" : "Document ID:"}</span>
                  <span className="font-mono text-outline">{deleteModalDoc.id}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs leading-relaxed flex items-start gap-2.5">
                <Icon name="fa-solid fa-circle-exclamation text-error text-[16px] shrink-0 mt-0.5" size={16} />
                <span>
                  {isVi
                    ? "Tài liệu sẽ bị xóa vĩnh viễn khỏi Central Storage (/data), toàn bộ vector chunks trong Qdrant sẽ bị dọn dẹp, và Document node trong Neo4j sẽ được gỡ bỏ."
                    : "The raw file will be deleted from Central Storage (/data), vectors removed from Qdrant, and Document node purged from Neo4j."}
                </span>
              </div>

              {deleteError && (
                <div className="p-3 rounded-xl bg-error/10 border border-error/30 text-error text-xs flex items-center gap-2">
                  <Icon name="fa-solid fa-circle-exclamation text-[14px]" size={14} />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteModalDoc(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container-high transition-all cursor-pointer"
                  disabled={isDeleting}
                >
                  {isVi ? "Hủy bỏ" : "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSubmit}
                  disabled={isDeleting}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-error hover:bg-rose-700 shadow transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
                >
                  {isDeleting ? (
                    <>
                      <Icon name="fa-solid fa-spinner animate-spin text-[14px]" size={14} />
                      <span>{isVi ? "Đang xóa..." : "Deleting..."}</span>
                    </>
                  ) : (
                    <>
                      <Icon name="fa-regular fa-trash-can text-[14px]" size={14} />
                      <span>{isVi ? "Xác nhận xóa vĩnh viễn" : "Delete Permanently"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
