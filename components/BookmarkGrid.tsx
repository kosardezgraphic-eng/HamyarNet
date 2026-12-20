import React, { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Plus,
  Globe,
  ExternalLink,
  X,
  Trash2,
  Edit2,
  GripVertical,
  Folder,
  ArrowRight,
  Upload,
  Image as ImageIcon,
  Search,
  Home,
  ChevronLeft,
  MoreVertical,
} from "lucide-react";
import { Bookmark } from "../types";
import { SiteFavicon } from "./SiteFavicon";
import { trackSiteVisit } from "../utils/frequentSites";
import {
  BOOKMARKS_CLICKS_KEY,
  BOOKMARKS_UPDATED_EVENT,
  isDescendantFolder,
  loadUnifiedBookmarks,
  moveBookmarkToFolder,
  reorderBookmarksInFolder,
  saveUnifiedBookmarks,
  updateQuickBookmark,
} from "../utils/bookmarksStore";

const BookmarkGrid: React.FC = () => {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(loadUnifiedBookmarks);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<Bookmark | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [targetId, setTargetId] = useState<string | null>(null);

  useEffect(() => {
    const handleOutsideClick = () => {
      setMenuOpenId(null);
    };
    const handleSync = () => {
      setBookmarks(loadUnifiedBookmarks());
    };
    window.addEventListener("click", handleOutsideClick);
    window.addEventListener(BOOKMARKS_UPDATED_EVENT, handleSync);
    return () => {
      window.removeEventListener("click", handleOutsideClick);
      window.removeEventListener(BOOKMARKS_UPDATED_EVENT, handleSync);
    };
  }, []);

  const updateBookmarks = (next: Bookmark[]) => {
    setBookmarks(next);
    saveUnifiedBookmarks(next);
  };

  const [formData, setFormData] = useState({
    title: "",
    url: "",
    icon: "",
    type: "link" as "link" | "folder",
    parentId: null as string | null,
  });
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropHint, setDropHint] = useState<{
    targetId: string;
    mode: "before" | "after" | "inside";
  } | null>(null);
  const [breadcrumbDropHover, setBreadcrumbDropHover] = useState(false);
  const dragEndedAtRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [clickHistory, setClickHistory] = useState<
    { bookmarkId: string; timestamp: number }[]
  >(() => {
    try {
      const saved = localStorage.getItem("bookmark_clicks_v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
          return parsed.filter((c) => c.timestamp >= sevenDaysAgo);
        }
      } else {
        // Seed initial history so the section is populated with some default clicks
        const now = Date.now();
        // Give popular ones some initial clicks
        const initialSeeds = [
          { bookmarkId: "g1", timestamp: now - 1 * 3600 * 1000 },
          { bookmarkId: "g1", timestamp: now - 2 * 3600 * 1000 },
          { bookmarkId: "t3", timestamp: now - 3 * 3600 * 1000 },
          { bookmarkId: "t3", timestamp: now - 4 * 3600 * 1000 },
          { bookmarkId: "t4", timestamp: now - 5 * 3600 * 1000 },
          { bookmarkId: "h1", timestamp: now - 6 * 3600 * 1000 },
          { bookmarkId: "e2", timestamp: now - 7 * 3600 * 1000 },
          { bookmarkId: "p4", timestamp: now - 8 * 3600 * 1000 },
          { bookmarkId: "b1", timestamp: now - 9 * 3600 * 1000 },
          { bookmarkId: "j2", timestamp: now - 10 * 3600 * 1000 },
          { bookmarkId: "g3", timestamp: now - 11 * 3600 * 1000 },
          { bookmarkId: "p1", timestamp: now - 12 * 3600 * 1000 },
        ];
        localStorage.setItem(
          "bookmark_clicks_v2",
          JSON.stringify(initialSeeds),
        );
        return initialSeeds;
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  const recordClick = (bookmarkId: string) => {
    const updated = [
      ...clickHistory,
      { bookmarkId, timestamp: Date.now() },
    ].filter((c) => c.timestamp >= Date.now() - 7 * 24 * 60 * 60 * 1000);
    setClickHistory(updated);
    localStorage.setItem(BOOKMARKS_CLICKS_KEY, JSON.stringify(updated));
  };

  const top10Bookmarks = useMemo(() => {
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    // 1. Filter clicks in the last 7 days
    const recentClicks = clickHistory.filter(
      (c) => c.timestamp >= sevenDaysAgo,
    );

    // 2. Count occurrences
    const counts: Record<string, number> = {};
    recentClicks.forEach((c) => {
      counts[c.bookmarkId] = (counts[c.bookmarkId] || 0) + 1;
    });

    // 3. Sort by count desc
    const sortedIds = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);

    // 4. Map to bookmark objects, and slice top 10 links (exclude folder)
    return sortedIds
      .map((id) => bookmarks.find((b) => b.id === id))
      .filter((b): b is Bookmark => !!b && b.type === "link")
      .slice(0, 10);
  }, [clickHistory, bookmarks]);

  // Filter Logic:
  // 1. If searching, flatten all bookmarks and search by title/url.
  // 2. If not searching, show only current folder's children.
  const displayedBookmarks = useMemo(() => {
    if (searchQuery.trim()) {
      return bookmarks.filter(
        (b) =>
          b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (b.url && b.url.toLowerCase().includes(searchQuery.toLowerCase())),
      );
    }
    return bookmarks.filter((b) => b.parentId === currentFolderId);
  }, [bookmarks, currentFolderId, searchQuery]);

  const currentFolder = bookmarks.find((b) => b.id === currentFolderId);

  const openAdd = () => {
    setEditMode(false);
    setTargetId(null);
    setFormData({
      title: "",
      url: "",
      icon: "",
      type: "link",
      parentId: searchQuery ? null : currentFolderId,
    });
    setShowModal(true);
  };

  const openEdit = (b: Bookmark, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditMode(true);
    setTargetId(b.id);
    setFormData({
      title: b.title,
      url: b.url || "",
      icon: b.icon || "",
      type: b.type,
      parentId: b.parentId ?? null,
    });
    setShowModal(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, icon: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const saveBookmark = () => {
    if (!formData.title.trim()) return;
    if (formData.type === "link" && !formData.url.trim()) return;

    let finalUrl = formData.url.trim();
    if (formData.type === "link" && finalUrl && !/^https?:\/\//i.test(finalUrl)) {
      finalUrl = `https://${finalUrl}`;
    }

    if (editMode && targetId) {
      try {
        const next = updateQuickBookmark(targetId, {
          title: formData.title,
          url: formData.type === "link" ? finalUrl : undefined,
          icon: formData.icon,
          parentId: formData.parentId,
        });
        setBookmarks(next);
      } catch {
        return;
      }
    } else {
      const nb: Bookmark = {
        id: `bm_${Date.now()}`,
        title: formData.title.trim(),
        url: formData.type === "link" ? finalUrl : undefined,
        icon: formData.icon,
        isCustom: true,
        type: formData.type,
        parentId: formData.parentId,
      };
      updateBookmarks([nb, ...bookmarks]);
    }
    setShowModal(false);
  };

  const removeBookmark = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = bookmarks.find((b) => b.id === id) || null;
    if (target) setConfirmDeleteItem(target);
  };

  const executeDeleteBookmark = () => {
    if (!confirmDeleteItem) return;
    const idsToDelete = new Set([confirmDeleteItem.id]);
    const findChildren = (parentId: string) => {
      bookmarks.forEach((b) => {
        if (b.parentId === parentId) {
          idsToDelete.add(b.id);
          if (b.type === "folder") findChildren(b.id);
        }
      });
    };
    findChildren(confirmDeleteItem.id);
    updateBookmarks(bookmarks.filter((b) => !idsToDelete.has(b.id)));
    setConfirmDeleteItem(null);
  };

  const resetDrag = () => {
    dragEndedAtRef.current = Date.now();
    setDraggedId(null);
    setDropHint(null);
    setBreadcrumbDropHover(false);
  };

  const computeDropMode = (
    e: React.DragEvent,
    target: Bookmark,
    sourceId: string,
  ): "before" | "after" | "inside" => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    if (target.type === "folder") {
      const source = bookmarks.find((b) => b.id === sourceId);
      const canDropInside =
        sourceId !== target.id &&
        !(source?.type === "folder" && isDescendantFolder(bookmarks, target.id, sourceId));
      if (canDropInside && relX >= 0.2 && relX <= 0.8) {
        return "inside";
      }
    }
    return relX > 0.5 ? "before" : "after";
  };

  const handleDragStart = (e: React.DragEvent, itemId: string) => {
    if (searchQuery) return;
    e.dataTransfer.effectAllowed = "move";
    try {
      e.dataTransfer.setData("text/plain", itemId);
    } catch {}
    setDraggedId(itemId);
  };

  const handleDragOver = (e: React.DragEvent, target: Bookmark) => {
    if (searchQuery || !draggedId || draggedId === target.id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const mode = computeDropMode(e, target, draggedId);
    if (!dropHint || dropHint.targetId !== target.id || dropHint.mode !== mode) {
      setDropHint({ targetId: target.id, mode });
    }
  };

  const handleDrop = (e: React.DragEvent, target: Bookmark) => {
    e.preventDefault();
    e.stopPropagation();
    if (searchQuery || !draggedId || draggedId === target.id) {
      resetDrag();
      return;
    }
    const mode = computeDropMode(e, target, draggedId);
    if (mode === "inside" && target.type === "folder") {
      setBookmarks(moveBookmarkToFolder(draggedId, target.id));
    } else {
      setBookmarks(
        reorderBookmarksInFolder(currentFolderId, draggedId, target.id, mode === "after"),
      );
    }
    resetDrag();
  };

  const isEmoji = (str: string) =>
    /\p{Extended_Pictographic}/u.test(str) && str.length <= 8;

  const getApiUrl = (path: string): string => {
    if (
      typeof window !== "undefined" &&
      (window.location.protocol === "file:" ||
        window.location.protocol === "chrome-extension:")
    ) {
      const backendBase =
        "https://ais-pre-lbkzv33gme7gqllfajei7a-26096892793.us-east1.run.app";
      return `${backendBase}${path.startsWith("/") ? "" : "/"}${path}`;
    }
    return path;
  };

  const renderIcon = (b: Bookmark) => {
    if (b.type === "folder") {
      return (
        <Folder size={28} className="text-yellow-400 fill-yellow-400/20" />
      );
    }

    return (
      <SiteFavicon
        url={b.url}
        title={b.title}
        customIcon={b.icon}
        className="w-8 h-8 object-contain rounded-xl bg-white dark:bg-slate-800 p-1 shadow-xs"
        fallbackClassName="w-8 h-8 rounded-xl text-xs font-black text-white"
      />
    );
  };

  const navigateUp = () => {
    if (searchQuery) {
      setSearchQuery("");
    } else if (currentFolder) {
      setCurrentFolderId(currentFolder.parentId);
    }
  };

  const enterFolder = (folderId: string) => {
    setSearchQuery(""); // Clear search when entering a folder from search results
    setCurrentFolderId(folderId);
  };

  return (
    <div className="flex flex-col gap-3.5 h-full">
      {/* Top Used Bookmarks */}
      {top10Bookmarks.length > 0 && (
        <div className="bg-surface border border-border rounded-2xl p-2 px-3.5 flex flex-col gap-1 shadow-theme-sm">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[9.5px] font-black text-primary select-none">
              ⭐ پرکاربردترین وب‌سایت‌های هفته اخیر
            </span>
            <span className="text-[8px] text-text-muted opacity-70 select-none">
              رصد خودکار کلیک‌ها
            </span>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-2.5 pb-0.5 pt-1 justify-items-center w-full">
            {top10Bookmarks.map((b) => (
              <div
                key={`top-${b.id}`}
                onClick={() => {
                  recordClick(b.id);
                  if (b.url) trackSiteVisit(b.title, b.url);
                  window.open(b.url, "_blank");
                }}
                role="button"
                className="flex flex-col items-center justify-center gap-1 w-full max-w-[56px] group transition-all duration-200 cursor-pointer select-none"
                title={b.title}
              >
                <div className="w-8 h-8 flex items-center justify-center transform group-hover:scale-110 transition-transform duration-200">
                  <div className="w-6 h-6 flex items-center justify-center">
                    {renderIcon(b)}
                  </div>
                </div>
                <span className="text-[8.5px] text-text-secondary opacity-90 font-bold text-center truncate w-full group-hover:opacity-100 group-hover:text-primary transition-colors">
                  {b.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Header: Search & Navigation */}
      <div className="flex gap-2 items-center">
        {(currentFolderId || searchQuery) && (
          <button
            onClick={navigateUp}
            className="p-2 bg-surface hover:bg-card-hover rounded-xl text-text-primary transition-colors border border-border"
            title="بازگشت"
          >
            <ArrowRight size={16} />
          </button>
        )}

        <div className="relative flex-1">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو در بوک‌مارک‌ها..."
            className="w-full bg-surface-secondary border border-border text-text-primary rounded-xl py-2 pr-9 pl-9 text-xs focus:outline-none focus:border-primary/50 transition-colors"
          />
          <Search
            size={12}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted opacity-60"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-danger opacity-60 hover:opacity-100 transition-colors"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Breadcrumb (Only show if not searching) */}
      {!searchQuery && currentFolderId && (
        <div className="flex items-center gap-1 text-[11px] text-text-muted px-1">
          <button
            onClick={() => setCurrentFolderId(null)}
            onDragOver={(e) => {
              if (!draggedId) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              setBreadcrumbDropHover(true);
            }}
            onDragLeave={() => setBreadcrumbDropHover(false)}
            onDrop={(e) => {
              e.preventDefault();
              if (draggedId) {
                setBookmarks(moveBookmarkToFolder(draggedId, null));
              }
              resetDrag();
            }}
            className={`hover:text-primary flex items-center gap-1 px-1.5 py-0.5 rounded-lg transition-colors ${
              breadcrumbDropHover
                ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500"
                : ""
            }`}
          >
            <Home size={9} /> خانه
          </button>
          <ChevronLeft size={9} />
          <span className="font-bold text-text-primary text-[11px]">
            {currentFolder?.title}
          </span>
        </div>
      )}

      {/* Grid */}
      <div className="flex-1 overflow-y-auto custom-scrollbar overflow-x-hidden p-1">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 pb-4 animate-in fade-in duration-200">
          {displayedBookmarks.map((b) => {
            const isDragging = draggedId === b.id;
            const activeDropMode = dropHint?.targetId === b.id ? dropHint.mode : null;
            return (
              <div
                key={b.id}
                draggable={!searchQuery}
                onDragStart={(e) => handleDragStart(e, b.id)}
                onDragOver={(e) => handleDragOver(e, b)}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    if (dropHint?.targetId === b.id) setDropHint(null);
                  }
                }}
                onDrop={(e) => handleDrop(e, b)}
                onDragEnd={resetDrag}
                onClick={() => {
                  if (Date.now() - dragEndedAtRef.current < 160) return;
                  if (b.type === "folder") {
                    enterFolder(b.id);
                  } else {
                    recordClick(b.id);
                    if (b.url) trackSiteVisit(b.title, b.url);
                    window.open(b.url, "_blank");
                  }
                }}
                className={`group relative flex flex-col items-center justify-center p-2.5 bg-surface hover:bg-card-hover rounded-2xl border border-border transition-all transform hover:-translate-y-0.5 shadow-theme-sm text-center cursor-grab active:cursor-grabbing min-h-[78px] ${
                  isDragging ? "opacity-35 scale-95" : "opacity-100"
                } ${
                  activeDropMode === "inside"
                    ? "ring-2 ring-amber-500 scale-[1.04] bg-amber-50 dark:bg-amber-500/20"
                    : ""
                } ${menuOpenId === b.id ? "z-[60]" : "z-10 hover:z-20"}`}
              >
                {activeDropMode === "before" && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 bottom-2 -right-1.5 w-1 rounded-full bg-indigo-500 pointer-events-none"
                  />
                )}
                {activeDropMode === "after" && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 bottom-2 -left-1.5 w-1 rounded-full bg-indigo-500 pointer-events-none"
                  />
                )}
                {/* 3-Dots Compact Actions Menu */}
                <div
                  className={`absolute top-1 left-1 z-30 transition-opacity ${menuOpenId === b.id ? "opacity-100" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100"}`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpenId(menuOpenId === b.id ? null : b.id);
                    }}
                    className="p-1 text-text-muted hover:text-text-primary hover:bg-card-hover rounded-full transition-all focus:outline-none outline-none focus:ring-0 no-glass"
                    title="گزینه‌ها"
                  >
                    <MoreVertical size={13} />
                  </button>
                  {menuOpenId === b.id && (
                    <div
                      className="absolute left-0 mt-1 w-24 rounded-xl shadow-theme-lg py-1 z-50 animate-in fade-in zoom-in-95 duration-100 outline-none custom-dropdown"
                    >
                      <div
                        role="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpenId(null);
                          openEdit(b, e);
                        }}
                        className="w-full text-right px-2.5 py-1.5 hover:bg-card-hover text-[10px] text-text-secondary hover:text-text-primary transition-colors flex items-center gap-1.5 font-bold cursor-pointer outline-none focus:outline-none select-none"
                      >
                        <Edit2 size={10} />
                        <span>ویرایش</span>
                      </div>
                      <div
                        role="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpenId(null);
                          removeBookmark(b.id, e);
                        }}
                        className="w-full text-right px-2.5 py-1.5 hover:bg-card-hover text-[10px] text-danger hover:text-danger/90 transition-colors flex items-center gap-1.5 font-bold cursor-pointer outline-none focus:outline-none select-none"
                      >
                        <Trash2 size={10} />
                        <span>حذف</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="w-9 h-9 mb-1.5 flex items-center justify-center pointer-events-none">
                  {renderIcon(b)}
                </div>
                <span
                  className="text-[9.5px] md:text-[10px] font-bold truncate w-full px-1.5 leading-normal opacity-90 group-hover:opacity-100 text-text-primary transition-opacity pointer-events-none"
                  title={b.title}
                >
                  {activeDropMode === "inside" ? "انتقال" : b.title}
                </span>
                {b.type === "folder" && (
                  <span className="absolute bottom-1 right-1.5 text-[8px] text-text-muted opacity-50 flex items-center gap-0.5 pointer-events-none">
                    <Folder size={7} />
                  </span>
                )}

              {/* Parent Hint in Search Results */}
              {searchQuery && b.parentId && (
                <span className="absolute bottom-1 left-1.5 text-[7.5px] text-text-muted opacity-50 bg-surface-secondary px-1 rounded truncate max-w-[80%]">
                  {bookmarks
                    .find((p) => p.id === b.parentId)
                    ?.title.substring(0, 8)}
                  ...
                </span>
              )}
              </div>
            );
          })}

          {/* Add Button */}
          <button
            onClick={openAdd}
            className="flex flex-col items-center justify-center p-2 border-2 border-dashed border-slate-300 dark:border-white/15 rounded-2xl hover:border-indigo-400 dark:hover:border-white/30 hover:bg-slate-100/70 dark:hover:bg-white/5 transition-all min-h-[78px] gap-1 group text-text-muted"
          >
            <div className="w-8 h-8 rounded-full bg-slate-200/70 dark:bg-white/5 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Plus size={16} className="opacity-70 group-hover:opacity-100" />
            </div>
            <span className="text-[9px] opacity-75 font-bold group-hover:opacity-100 font-black">
              افزودن
            </span>
          </button>
        </div>
      </div>

      {showModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-surface text-text-primary w-full max-w-sm rounded-[2rem] border border-border shadow-theme-lg overflow-hidden animate-in zoom-in-95 relative">
              <div className="p-4 border-b border-border flex justify-between items-center bg-surface-secondary">
                <h3 className="font-bold">
                  {editMode ? "ویرایش مورد" : "ایجاد مورد جدید"}
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-1.5 hover:bg-card-hover rounded-full transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="bg-surface-secondary border border-border p-1 rounded-xl flex mb-4">
                  <button
                    onClick={() => setFormData({ ...formData, type: "link" })}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${formData.type === "link" ? "bg-primary text-white shadow-theme-md" : "text-text-muted hover:bg-card-hover"}`}
                  >
                    وب‌سایت
                  </button>
                  <button
                    onClick={() => setFormData({ ...formData, type: "folder" })}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${formData.type === "folder" ? "bg-primary text-white shadow-theme-md" : "text-text-muted hover:bg-card-hover"}`}
                  >
                    پوشه
                  </button>
                </div>

                <div>
                  <label className="text-xs opacity-70 mb-1 block pr-1">
                    عنوان
                  </label>
                  <input
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    placeholder="مثلا: گوگل"
                    className="w-full bg-surface-secondary border border-border rounded-xl px-4 py-3 focus:outline-none focus:border-primary text-sm transition-colors text-text-primary"
                    autoFocus
                  />
                </div>

                {formData.type === "link" && (
                  <div>
                    <label className="text-xs opacity-70 mb-1 block pr-1">
                      آدرس (URL)
                    </label>
                    <input
                      value={formData.url}
                      onChange={(e) =>
                        setFormData({ ...formData, url: e.target.value })
                      }
                      placeholder="example.ir"
                      className="w-full bg-surface-secondary border border-border rounded-xl px-4 py-3 focus:outline-none focus:border-primary text-sm transition-colors text-left dir-ltr text-text-primary"
                    />
                  </div>
                )}

                <div>
                  <label className="text-xs opacity-70 mb-1 block pr-1">
                    آیکون دلخواه
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={formData.icon}
                      onChange={(e) =>
                        setFormData({ ...formData, icon: e.target.value })
                      }
                      placeholder="ایموجی یا آدرس عکس"
                      className="flex-1 bg-surface-secondary border border-border rounded-xl px-4 py-3 focus:outline-none focus:border-primary text-sm transition-colors text-text-primary"
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="p-3 bg-surface-secondary border border-border rounded-xl hover:bg-card-hover transition-colors text-text-primary"
                      title="آپلود عکس"
                    >
                      <Upload size={18} />
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={handleFileUpload}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs opacity-70 mb-1 block pr-1">
                    {formData.type === "folder" ? "مکان پوشه" : "پوشه مقصد"}
                  </label>
                  <select
                    value={formData.parentId ?? ""}
                    onChange={(e) =>
                      setFormData({ ...formData, parentId: e.target.value || null })
                    }
                    className="w-full bg-surface-secondary border border-border rounded-xl px-4 py-3 focus:outline-none focus:border-primary text-sm transition-colors text-text-primary"
                  >
                    <option value="">ریشه (نمایش در صفحه خانه)</option>
                    {bookmarks
                      .filter(
                        (f) =>
                          f.type === "folder" &&
                          f.id !== targetId &&
                          !(
                            editMode &&
                            targetId &&
                            formData.type === "folder" &&
                            isDescendantFolder(bookmarks, f.id, targetId)
                          ),
                      )
                      .map((folder) => (
                        <option key={folder.id} value={folder.id}>
                          {folder.title}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="pt-2">
                  <button
                    onClick={saveBookmark}
                    className="w-full bg-primary hover:opacity-90 text-white py-3 rounded-xl font-bold transition-all shadow-theme-md"
                  >
                    {editMode ? "ذخیره تغییرات" : "افزودن"}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {confirmDeleteItem &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setConfirmDeleteItem(null);
            }}
          >
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white w-full max-w-xs rounded-3xl border border-slate-200 dark:border-white/15 shadow-2xl p-5 space-y-4 text-right">
              <div className="space-y-1">
                <h3 className="text-sm font-black">حذف {confirmDeleteItem.type === "folder" ? "پوشه" : "بوکمارک"}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  آیا از حذف «{confirmDeleteItem.title}» مطمئن هستید؟
                  {confirmDeleteItem.type === "folder" ? " تمام لینک‌های داخل این پوشه نیز حذف می‌شوند." : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={executeDeleteBookmark}
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
                >
                  حذف
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteItem(null)}
                  className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-white text-xs font-bold cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default BookmarkGrid;
