import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  Folder,
  FolderPlus,
  Globe,
  History,
  ListTodo,
  MessageSquareText,
  Mic,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import SimpleWeatherWidget from './SimpleWeatherWidget';
import PrayerTimesPill from './PrayerTimesPill';
import SiteFavicon from './SiteFavicon';
import JalaliCalendar from './JalaliCalendar';
import TaskManager from './TaskManager';
import NotesWidget from './NotesWidget';
import PopularModalWidgets from './PopularModalWidgets';
import { toJalali, toPersianDigits } from '../utils/jalali';
import {
  FrequentSiteEntry,
  getFrequentSites,
  removeFrequentSite,
  trackSiteVisit,
} from '../utils/frequentSites';
import { GoogleGLogo, GoogleLensLogo } from './BrandIcons';
import type { Bookmark } from '../types';
import {
  addQuickBookmark,
  addQuickFolder,
  BOOKMARKS_UPDATED_EVENT,
  getFolderDirectCount,
  getHomeBookmarks,
  isDescendantFolder,
  loadUnifiedBookmarks,
  moveBookmarkToFolder,
  recordBookmarkClick,
  removeBookmarkCascade,
  reorderBookmarksInFolder,
  reorderHomeBookmarks,
  updateQuickBookmark,
} from '../utils/bookmarksStore';

export interface FeaturedNewsItem {
  title: string;
  description: string;
  link: string;
  pubDate?: string;
}

const SEARCH_HISTORY_KEY = 'search_history';

interface HomeDashboardProps {
  onOpenSites: () => void;
  onOpenMarketsTab?: () => void;
  onOpenAIHub: () => void;
  onOpenAIChat: () => void;
  onOpenNewsTab: () => void;
  onOpenLens: () => void;
}

type PopularSiteCategory = 'خدمات و خرید' | 'خبری و رسانه' | 'نقشه و سفر' | 'ابزار و کاربردی';

interface PopularSiteItem {
  id: string;
  title: string;
  url: string;
  category: PopularSiteCategory;
  isNewsAction?: boolean;
}

const POPULAR_CATEGORIES: ('همه' | PopularSiteCategory)[] = [
  'همه',
  'خدمات و خرید',
  'خبری و رسانه',
  'نقشه و سفر',
  'ابزار و کاربردی',
];

const POPULAR_SITES: PopularSiteItem[] = [
  // First 4 shown on Home card
  { id: 'news', title: 'خبرها', url: 'https://www.khabaronline.ir', category: 'خبری و رسانه', isNewsAction: true },
  { id: 'digikala', title: 'دیجی‌کالا', url: 'https://www.digikala.com', category: 'خدمات و خرید' },
  { id: 'aparat', title: 'آپارات', url: 'https://www.aparat.com', category: 'خبری و رسانه' },
  { id: 'snapp', title: 'اسنپ', url: 'https://snapp.ir', category: 'نقشه و سفر' },
  // Additional popular sites shown in the "مشاهده همه" popup
  { id: 'divar', title: 'دیوار', url: 'https://divar.ir', category: 'خدمات و خرید' },
  { id: 'torob', title: 'ترب', url: 'https://torob.com', category: 'خدمات و خرید' },
  { id: 'sheypoor', title: 'شیپور', url: 'https://www.sheypoor.com', category: 'خدمات و خرید' },
  { id: 'basalam', title: 'باسلام', url: 'https://basalam.com', category: 'خدمات و خرید' },
  { id: 'balad', title: 'بلد', url: 'https://balad.ir', category: 'نقشه و سفر' },
  { id: 'tapsi', title: 'تپسی', url: 'https://tapsi.ir', category: 'نقشه و سفر' },
  { id: 'neshan', title: 'نشان', url: 'https://neshan.org', category: 'نقشه و سفر' },
  { id: 'alibaba', title: 'علی‌بابا', url: 'https://www.alibaba.ir', category: 'نقشه و سفر' },
  { id: 'isna', title: 'ایسنا', url: 'https://www.isna.ir', category: 'خبری و رسانه' },
  { id: 'filimo', title: 'فیلیمو', url: 'https://www.filimo.com', category: 'خبری و رسانه' },
  { id: 'youtube', title: 'یوتیوب', url: 'https://www.youtube.com', category: 'خبری و رسانه' },
  { id: 'virgool', title: 'ویرگول', url: 'https://virgool.io', category: 'خبری و رسانه' },
  { id: 'timeir', title: 'تایم آی‌آر', url: 'https://www.time.ir', category: 'ابزار و کاربردی' },
  { id: 'translate', title: 'مترجم گوگل', url: 'https://translate.google.com', category: 'ابزار و کاربردی' },
  { id: 'soft98', title: 'سافت۹۸', url: 'https://soft98.ir', category: 'ابزار و کاربردی' },
  { id: 'mygov', title: 'دولت من', url: 'https://my.gov.ir', category: 'ابزار و کاربردی' },
  { id: 'post', title: 'رهگیری پست', url: 'https://tracking.post.ir', category: 'ابزار و کاربردی' },
  { id: 'jobinja', title: 'جابینجا', url: 'https://jobinja.ir', category: 'خدمات و خرید' },
  { id: 'snappfood', title: 'اسنپ‌فود', url: 'https://snappfood.ir', category: 'خدمات و خرید' },
  { id: 'ilovepdf', title: 'iLovePDF', url: 'https://www.ilovepdf.com', category: 'ابزار و کاربردی' },
];

const AI_ASSISTANTS = [
  { title: 'ChatGPT', url: 'https://chatgpt.com' },
  { title: 'Gemini', url: 'https://gemini.google.com' },
  { title: 'Copilot', url: 'https://copilot.microsoft.com' },
  { title: 'DeepSeek', url: 'https://chat.deepseek.com' },
];

const readPendingTasksCount = (): number => {
  try {
    const raw = localStorage.getItem('tasks_v2');
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      return parsed.filter((t: any) => !t?.completed).length;
    }
  } catch {}
  return 0;
};

const readNotesCount = (): number => {
  try {
    const raw = localStorage.getItem('notes_db');
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) return parsed.length;
  } catch {}
  return 0;
};

const HomeDashboard: React.FC<HomeDashboardProps> = ({
  onOpenSites,
  onOpenMarketsTab,
  onOpenAIHub,
  onOpenAIChat,
  onOpenNewsTab,
  onOpenLens,
}) => {
  const [now, setNow] = useState(new Date());
  const [allBookmarks, setAllBookmarks] = useState<Bookmark[]>(loadUnifiedBookmarks);
  const [showAdd, setShowAdd] = useState(false);
  const [editingBookmarkId, setEditingBookmarkId] = useState<string | null>(null);
  const [addType, setAddType] = useState<'link' | 'folder'>('link');
  const [addTargetFolderId, setAddTargetFolderId] = useState<string | null>(null);
  const [bmTitle, setBmTitle] = useState('');
  const [bmUrl, setBmUrl] = useState('');
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [confirmDeleteFolder, setConfirmDeleteFolder] = useState<Bookmark | null>(null);
  const [dragState, setDragState] = useState<{
    scope: 'home' | 'folder';
    itemId: string;
  } | null>(null);
  const [dropHint, setDropHint] = useState<{
    targetId: string;
    mode: 'before' | 'after' | 'inside';
  } | null>(null);
  const [moveOutHover, setMoveOutHover] = useState(false);
  const dragEndedAtRef = useRef(0);

  // Popular Sites popup & collapsible shutter state
  const [showAllPopular, setShowAllPopular] = useState(false);
  const [popularSearch, setPopularSearch] = useState('');
  const [popularCategory, setPopularCategory] = useState<'همه' | PopularSiteCategory>('همه');
  const [openShutter, setOpenShutter] = useState<'popular' | 'bookmarks' | null>(null);
  const [lastOpenShutter, setLastOpenShutter] = useState<'popular' | 'bookmarks'>('popular');
  const popularShutterRef = useRef<HTMLElement>(null);
  const bookmarksShutterRef = useRef<HTMLElement>(null);

  const toggleShutter = (id: 'popular' | 'bookmarks') => {
    setOpenShutter((prev) => {
      if (prev === id) return null;
      setLastOpenShutter(id);
      return id;
    });
  };

  // Bento Card 3-Tab state (Calendar default | Tasks | Notes) & floating corner round quick drawers
  const [widgetTab, setWidgetTab] = useState<'calendar' | 'tasks' | 'notes'>('calendar');
  const [quickPopup, setQuickPopup] = useState<'tasks' | 'notes' | null>(null);
  const [pendingTasksCount, setPendingTasksCount] = useState<number>(readPendingTasksCount);
  const [notesCount, setNotesCount] = useState<number>(readNotesCount);

  // Search bar & frequent sites state
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [frequentSites, setFrequentSites] = useState<FrequentSiteEntry[]>(getFrequentSites);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(SEARCH_HISTORY_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        setShowSearchDropdown(false);
      }
      if (
        popularShutterRef.current &&
        !popularShutterRef.current.contains(target) &&
        bookmarksShutterRef.current &&
        !bookmarksShutterRef.current.contains(target)
      ) {
        setOpenShutter(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSearchDropdown(false);
        setOpenShutter(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const syncFrequent = () => setFrequentSites(getFrequentSites());
    window.addEventListener('frequent_sites_updated', syncFrequent);
    return () => window.removeEventListener('frequent_sites_updated', syncFrequent);
  }, []);

  useEffect(() => {
    const syncBookmarks = () => setAllBookmarks(loadUnifiedBookmarks());
    const syncCounts = () => {
      setPendingTasksCount(readPendingTasksCount());
      setNotesCount(readNotesCount());
    };
    window.addEventListener(BOOKMARKS_UPDATED_EVENT, syncBookmarks);
    window.addEventListener('tasks_updated', syncCounts);
    window.addEventListener('notes_updated', syncCounts);
    return () => {
      window.removeEventListener(BOOKMARKS_UPDATED_EVENT, syncBookmarks);
      window.removeEventListener('tasks_updated', syncCounts);
      window.removeEventListener('notes_updated', syncCounts);
    };
  }, []);

  // Autocomplete suggestions via JSONP
  useEffect(() => {
    if (searchTerm.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      const cbName = 'hn_suggest_' + Date.now();
      (window as any)[cbName] = (data: any) => {
        if (Array.isArray(data?.[1])) setSuggestions(data[1].slice(0, 6));
        delete (window as any)[cbName];
        document.getElementById(cbName)?.remove();
      };
      const script = document.createElement('script');
      script.id = cbName;
      script.src = `https://suggestqueries.google.com/complete/search?client=chrome&q=${encodeURIComponent(
        searchTerm
      )}&callback=${cbName}`;
      script.onerror = () => {
        delete (window as any)[cbName];
        script.remove();
      };
      document.body.appendChild(script);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  const matchingFrequentSites = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return frequentSites.slice(0, 8);
    return frequentSites
      .filter(
        (site) =>
          site.title.toLowerCase().includes(q) || site.domain.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [frequentSites, searchTerm]);

  const dropdownRecentSearches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return searchHistory;
    const matches = searchHistory.filter((item) => item.toLowerCase().includes(q));
    const others = searchHistory.filter((item) => !item.toLowerCase().includes(q));
    return [...matches, ...others].slice(0, 5);
  }, [searchHistory, searchTerm]);

  const removeSearchHistoryItem = (itemToRemove: string) => {
    const updated = searchHistory.filter((item) => item !== itemToRemove);
    setSearchHistory(updated);
    try {
      if (updated.length > 0) {
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updated));
      } else {
        localStorage.removeItem(SEARCH_HISTORY_KEY);
      }
    } catch {}
  };

  const jalali = toJalali(now);
  const formattedJalaliDate = `${jalali.dayName} ${toPersianDigits(jalali.jd)} ${jalali.monthName} ${toPersianDigits(jalali.jy)}`;
  const hours = toPersianDigits(String(now.getHours()).padStart(2, '0'));
  const minutes = toPersianDigits(String(now.getMinutes()).padStart(2, '0'));

  const allExpandedHomeBookmarks = useMemo(
    () => getHomeBookmarks(allBookmarks, 48),
    [allBookmarks]
  );
  const homeBookmarks = useMemo(
    () => allExpandedHomeBookmarks.slice(0, 8),
    [allExpandedHomeBookmarks]
  );
  const extraHomeBookmarks = useMemo(
    () => allExpandedHomeBookmarks.slice(8),
    [allExpandedHomeBookmarks]
  );
  const extraPopularSites = useMemo(() => POPULAR_SITES.slice(4), []);
  const totalLinkBookmarksCount = useMemo(
    () => allBookmarks.filter((b) => b.type === 'link' && Boolean(b.url)).length,
    [allBookmarks]
  );
  const allFolders = useMemo(
    () => allBookmarks.filter((b) => b.type === 'folder'),
    [allBookmarks]
  );
  const activeFolder = useMemo(
    () => (activeFolderId ? allBookmarks.find((b) => b.id === activeFolderId && b.type === 'folder') || null : null),
    [allBookmarks, activeFolderId]
  );
  const activeFolderItems = useMemo(() => {
    if (!activeFolderId) return [];
    const children = allBookmarks.filter((b) => b.parentId === activeFolderId);
    return [
      ...children.filter((b) => b.type === 'folder'),
      ...children.filter((b) => b.type === 'link'),
    ];
  }, [allBookmarks, activeFolderId]);

  const filteredPopularSites = useMemo(() => {
    const q = popularSearch.trim().toLowerCase();
    return POPULAR_SITES.filter((site) => {
      if (popularCategory !== 'همه' && site.category !== popularCategory) return false;
      if (q && !site.title.toLowerCase().includes(q) && !site.url.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [popularCategory, popularSearch]);

  const openAddModal = (type: 'link' | 'folder' = 'link', targetFolderId: string | null = null) => {
    setEditingBookmarkId(null);
    setAddType(type);
    setAddTargetFolderId(targetFolderId);
    setBmTitle('');
    setBmUrl('');
    setShowAdd(true);
  };

  const openEditBookmarkModal = (item: Bookmark, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingBookmarkId(item.id);
    setAddType(item.type);
    setAddTargetFolderId(item.parentId ?? null);
    setBmTitle(item.title);
    setBmUrl(item.url || '');
    setShowAdd(true);
  };

  const handleAddBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bmTitle.trim()) return;
    try {
      if (editingBookmarkId) {
        if (addType === 'link' && !bmUrl.trim()) return;
        const next = updateQuickBookmark(editingBookmarkId, {
          title: bmTitle,
          url: addType === 'link' ? bmUrl : undefined,
          parentId: addTargetFolderId,
        });
        setAllBookmarks(next);
      } else if (addType === 'folder') {
        const next = addQuickFolder(bmTitle, addTargetFolderId);
        setAllBookmarks(next);
      } else {
        if (!bmUrl.trim()) return;
        const next = addQuickBookmark(bmTitle, bmUrl, addTargetFolderId);
        setAllBookmarks(next);
      }
      setEditingBookmarkId(null);
      setBmTitle('');
      setBmUrl('');
      setShowAdd(false);
    } catch {}
  };

  const handleDeleteBookmark = (item: Bookmark, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (item.type === 'folder') {
      setConfirmDeleteFolder(item);
      return;
    }
    const next = removeBookmarkCascade(item.id);
    setAllBookmarks(next);
  };

  const handleConfirmDeleteFolder = () => {
    if (!confirmDeleteFolder) return;
    const deletedId = confirmDeleteFolder.id;
    const next = removeBookmarkCascade(deletedId);
    setAllBookmarks(next);
    if (activeFolderId === deletedId) setActiveFolderId(null);
    setConfirmDeleteFolder(null);
  };

  const resetDrag = () => {
    dragEndedAtRef.current = Date.now();
    setDragState(null);
    setDropHint(null);
    setMoveOutHover(false);
  };

  const shouldIgnoreClickAfterDrag = () => Date.now() - dragEndedAtRef.current < 160;

  const computeDropMode = (
    e: React.DragEvent,
    target: Bookmark,
    sourceId: string
  ): 'before' | 'after' | 'inside' => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    if (target.type === 'folder') {
      const source = allBookmarks.find((b) => b.id === sourceId);
      const canDropInside =
        sourceId !== target.id &&
        !(source?.type === 'folder' && isDescendantFolder(allBookmarks, target.id, sourceId));
      if (canDropInside && relX >= 0.2 && relX <= 0.8) {
        return 'inside';
      }
    }
    // RTL grid: right edge (> 0.5) inserts before target, left edge inserts after target
    return relX > 0.5 ? 'before' : 'after';
  };

  const handleTileDragStart = (
    e: React.DragEvent,
    scope: 'home' | 'folder',
    itemId: string
  ) => {
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', itemId);
    } catch {}
    setDragState({ scope, itemId });
  };

  const handleTileDragOver = (
    e: React.DragEvent,
    scope: 'home' | 'folder',
    target: Bookmark
  ) => {
    if (!dragState || dragState.scope !== scope || dragState.itemId === target.id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const mode = computeDropMode(e, target, dragState.itemId);
    if (!dropHint || dropHint.targetId !== target.id || dropHint.mode !== mode) {
      setDropHint({ targetId: target.id, mode });
    }
  };

  const handleTileDrop = (
    e: React.DragEvent,
    scope: 'home' | 'folder',
    target: Bookmark
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceId = dragState?.scope === scope ? dragState.itemId : null;
    if (!sourceId || sourceId === target.id) {
      resetDrag();
      return;
    }
    const mode = computeDropMode(e, target, sourceId);
    if (mode === 'inside' && target.type === 'folder') {
      setAllBookmarks(moveBookmarkToFolder(sourceId, target.id));
    } else if (scope === 'home') {
      const visibleIds = homeBookmarks.map((b) => b.id);
      setAllBookmarks(
        reorderHomeBookmarks(visibleIds, sourceId, target.id, mode === 'after')
      );
    } else if (activeFolderId) {
      setAllBookmarks(
        reorderBookmarksInFolder(activeFolderId, sourceId, target.id, mode === 'after')
      );
    }
    resetDrag();
  };

  const executeSearch = (rawQuery?: string) => {
    const q = (rawQuery ?? searchTerm).trim();
    if (!q) return;

    const updatedHistory = [q, ...searchHistory.filter((item) => item !== q)].slice(0, 8);
    setSearchHistory(updatedHistory);
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(updatedHistory));
    setShowSearchDropdown(false);

    const looksLikeUrl =
      /^https?:\/\//i.test(q) ||
      (/^[a-zA-Z0-9-]+(\.[a-zA-Z]{2,})+(\/.*)?$/.test(q) && !q.includes(' '));

    if (looksLikeUrl) {
      const target = /^https?:\/\//i.test(q) ? q : `https://${q}`;
      try {
        const hostname = new URL(target).hostname.replace(/^www\./i, '');
        setFrequentSites(trackSiteVisit(hostname, target));
      } catch {}
      window.open(target, '_blank', 'noopener,noreferrer');
    } else {
      // If user searched the exact name of a tracked site, boost its score slightly too
      const matched = frequentSites.find(
        (s) => s.title.toLowerCase() === q.toLowerCase() || s.domain.toLowerCase() === q.toLowerCase()
      );
      if (matched) {
        setFrequentSites(trackSiteVisit(matched.title, matched.url));
      }
      window.open(
        `https://www.google.com/search?q=${encodeURIComponent(q)}`,
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  const handleVoiceSearch = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError('مرورگر شما از جست‌وجوی صوتی پشتیبانی نمی‌کند');
      setTimeout(() => setVoiceError(''), 3000);
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'fa-IR';
      rec.interimResults = false;
      setIsListening(true);
      rec.onresult = (ev: any) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        setIsListening(false);
        if (transcript) {
          setSearchTerm(transcript);
          executeSearch(transcript);
        }
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleOpenFrequentSite = (site: FrequentSiteEntry) => {
    setFrequentSites(trackSiteVisit(site.title, site.url));
    setShowSearchDropdown(false);
    window.open(site.url, '_blank', 'noopener,noreferrer');
  };

  const hasDropdownContent =
    searchTerm.trim().length === 0
      ? frequentSites.length > 0 || searchHistory.length > 0
      : matchingFrequentSites.length > 0 || suggestions.length > 0 || searchHistory.length > 0;

  return (
    <div className="w-full max-w-[1260px] mx-auto flex flex-col items-center justify-between gap-2.5 md:gap-3" dir="rtl">
      {/* Centered Hero Stack: Date + Clock + Weather Pill + Glowing Search Bar */}
      <div className="w-full flex flex-col items-center text-center gap-1.5 -mt-1 md:-mt-3">
        <p className="text-xs md:text-[13px] font-bold text-[#1e2952] dark:text-slate-200 tracking-tight drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] dark:drop-shadow-none">
          {formattedJalaliDate}
        </p>

        <div className="flex items-center justify-center gap-2.5 text-[#172144] dark:text-white select-none">
          <span className="text-3xl md:text-[38px] font-black leading-none tracking-tight tabular-nums">
            {hours}:{minutes}
          </span>
          <Clock size={24} strokeWidth={2.2} className="text-[#1f2c5c] dark:text-indigo-300 mt-0.5" />
        </div>

        <div className="relative z-50 flex flex-wrap items-center justify-center gap-2">
          <SimpleWeatherWidget compactPill />
          <PrayerTimesPill />
        </div>

        {/* Google Search Pill Bar */}
        <div className="w-full max-w-[740px] mt-1 relative z-40" ref={searchWrapRef}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeSearch();
            }}
            className="relative flex items-center h-[52px] md:h-[58px] rounded-full bg-white/95 dark:bg-slate-900/90 border-2 border-indigo-300/80 dark:border-indigo-400/40 shadow-[0_10px_32px_rgba(79,70,229,0.18),0_0_0_5px_rgba(255,255,255,0.42)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.45),0_0_0_4px_rgba(99,102,241,0.18)] px-4 md:px-5 transition-all focus-within:border-indigo-500"
          >
            <button
              type="submit"
              className="shrink-0 pl-2 flex items-center justify-center cursor-pointer"
              title="جستجو در گوگل"
            >
              <GoogleGLogo className="w-6 h-6" />
            </button>

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setShowSearchDropdown(true);
              }}
              onFocus={() => setShowSearchDropdown(true)}
              placeholder={isListening ? 'در حال گوش دادن...' : 'جستجو در گوگل یا وارد کردن آدرس...'}
              className="flex-1 bg-transparent border-none outline-none px-3 text-sm md:text-base font-medium text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400 text-right"
            />

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleVoiceSearch}
                className={`p-2 rounded-full transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-rose-500/15 text-rose-600'
                    : 'hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300'
                }`}
                title="جست‌وجوی صوتی"
              >
                <Mic size={19} />
              </button>
              <button
                type="button"
                onClick={onOpenLens}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                title="جست‌وجوی تصویری (Google Lens)"
              >
                <GoogleLensLogo className="w-5 h-5" />
              </button>
            </div>
          </form>

          {voiceError && (
            <div className="mt-1.5 text-[11px] font-bold text-rose-700 bg-white/95 dark:bg-slate-900/95 dark:text-rose-300 px-3 py-1 rounded-full shadow inline-block">
              {voiceError}
            </div>
          )}

          {/* Frequent Sites + Search Suggestions & History Dropdown */}
          {showSearchDropdown && hasDropdownContent && (
            <div className="absolute top-full left-0 right-0 mt-2 rounded-3xl bg-white/96 dark:bg-slate-900/96 backdrop-blur-2xl border border-slate-200/80 dark:border-white/15 shadow-2xl overflow-hidden text-right z-50">
              {searchTerm.trim().length > 0 ? (
                <div className="py-2">
                  {matchingFrequentSites.length > 0 && (
                    <div className="px-3 pb-2 border-b border-slate-100 dark:border-white/10">
                      <div className="px-2 py-1 text-[11px] font-extrabold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Globe size={12} className="text-indigo-500" />
                        <span>سایت‌های مرتبط شما</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {matchingFrequentSites.map((site) => (
                          <button
                            key={site.domain}
                            type="button"
                            onClick={() => handleOpenFrequentSite(site)}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/90 hover:bg-indigo-50 dark:bg-white/10 dark:hover:bg-indigo-500/20 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                          >
                            <SiteFavicon
                              url={site.url}
                              title={site.title}
                              className="w-4 h-4 rounded object-contain shrink-0"
                              fallbackClassName="w-4 h-4 rounded text-[9px] font-black text-white shrink-0"
                            />
                            <span>{site.title}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {suggestions.length > 0 && (
                    <ul className="py-1">
                      {suggestions.map((s, idx) => (
                        <li key={idx}>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchTerm(s);
                              executeSearch(s);
                            }}
                            className="w-full px-5 py-2.5 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-3 text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors text-right cursor-pointer"
                          >
                            <Search size={14} className="text-slate-400 shrink-0" />
                            <span className="truncate">{s}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {dropdownRecentSearches.length > 0 && (
                    <div className="px-3 pt-2 pb-1 border-t border-slate-100 dark:border-white/10">
                      <div className="flex items-center justify-between px-2 pb-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <History size={12} /> جست‌وجوهای اخیر
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchHistory([]);
                            localStorage.removeItem(SEARCH_HISTORY_KEY);
                          }}
                          className="text-rose-500 hover:underline cursor-pointer"
                        >
                          پاک کردن
                        </button>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        {dropdownRecentSearches.map((item, idx) => (
                          <div
                            key={`${item}-${idx}`}
                            className="group flex items-center justify-between gap-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 px-2.5 py-1.5 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSearchTerm(item);
                                executeSearch(item);
                              }}
                              className="flex-1 flex items-center gap-2.5 min-w-0 text-xs font-medium text-slate-700 dark:text-slate-200 text-right cursor-pointer"
                            >
                              <Clock size={12} className="text-slate-400 shrink-0" />
                              <span className="truncate">{item}</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeSearchHistoryItem(item);
                              }}
                              aria-label="حذف از تاریخچه"
                              className="p-1 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                            >
                              <X size={11} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3.5 space-y-3">
                  {/* Top Frequent / Most-Searched Sites with real website logos */}
                  {frequentSites.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between px-1.5 pb-2 text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <Globe size={13} className="text-indigo-500" />
                          <span>سایت‌های پرجست‌وجو و پربازدید شما</span>
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {frequentSites.slice(0, 8).map((site) => (
                          <div
                            key={site.domain}
                            className="group relative flex items-center gap-2.5 p-2 rounded-2xl bg-slate-50/90 hover:bg-indigo-50/80 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200/70 dark:border-white/10 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => handleOpenFrequentSite(site)}
                              className="flex-1 flex items-center gap-2.5 min-w-0 text-right cursor-pointer"
                            >
                              <div className="w-7 h-7 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center shrink-0 overflow-hidden">
                                <SiteFavicon
                                  url={site.url}
                                  title={site.title}
                                  className="w-5 h-5 rounded object-contain"
                                  fallbackClassName="w-5 h-5 rounded text-[10px] font-black text-white"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                  {site.title}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate font-mono" dir="ltr">
                                  {site.domain}
                                </p>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFrequentSites(removeFrequentSite(site.domain));
                              }}
                              aria-label="حذف از لیست"
                              className="p-1 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recent Google Searches */}
                  {searchHistory.length > 0 && (
                    <div className={frequentSites.length > 0 ? 'pt-2 border-t border-slate-200/70 dark:border-white/10' : ''}>
                      <div className="flex items-center justify-between px-1.5 pb-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <History size={12} /> جست‌وجوهای اخیر
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchHistory([]);
                            localStorage.removeItem(SEARCH_HISTORY_KEY);
                          }}
                          className="text-rose-500 hover:underline cursor-pointer"
                        >
                          پاک کردن
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                        {searchHistory.map((item, idx) => (
                          <div
                            key={`${item}-${idx}`}
                            className="group flex items-center justify-between gap-1 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 px-2.5 py-1.5 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSearchTerm(item);
                                executeSearch(item);
                              }}
                              className="flex-1 flex items-center gap-2 min-w-0 text-xs font-medium text-slate-700 dark:text-slate-200 text-right cursor-pointer"
                            >
                              <Clock size={12} className="text-slate-400 shrink-0" />
                              <span className="truncate">{item}</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeSearchHistoryItem(item);
                              }}
                              aria-label="حذف از تاریخچه"
                              className="p-1 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                            >
                              <X size={11} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bento Grid: Row 1 (Popular Sites 4 items / 4 cols + Unified Bookmarks 8 items / 8 cols) */}
      <div className="relative z-30 w-full grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Card 1: Popular Sites (4 visible + smooth overlay expansion inside same card) */}
        <div
          className={`relative lg:col-span-4 ${
            openShutter === 'popular' || (openShutter === null && lastOpenShutter === 'popular')
              ? 'z-20'
              : 'z-10'
          }`}
        >
          {/* Invisible spacer reserves exact collapsed height so Row 2 never shifts */}
          <div
            aria-hidden="true"
            className="invisible pointer-events-none select-none rounded-[24px] p-3.5 md:px-4 md:py-3.5 border border-transparent flex flex-col"
          >
            <div className="flex items-center justify-between mb-2.5 gap-2">
              <span className="flex items-center gap-2 text-sm font-black">
                <span className="h-[17px] w-[17px] inline-block" />
                <span>&nbsp;</span>
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 border border-transparent min-h-[76px]">
                <div className="w-10 h-10" />
                <span className="text-[11px] font-bold">&nbsp;</span>
              </div>
            </div>
            <div className="mt-2 pt-1.5 border-t border-transparent text-[11px] font-bold">
              &nbsp;
            </div>
          </div>

          <section
            ref={popularShutterRef}
            className={`absolute inset-x-0 top-0 rounded-[24px] p-3.5 md:px-4 md:py-3.5 backdrop-blur-2xl border flex flex-col transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              openShutter === 'popular'
                ? 'bg-white/95 dark:bg-slate-900/95 border-white dark:border-white/25 shadow-[0_24px_60px_rgba(15,23,42,0.28)]'
                : 'bg-white/70 dark:bg-slate-900/72 border-white/85 dark:border-white/15 shadow-[0_12px_32px_rgba(31,41,82,0.11)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2.5 gap-2">
              <h2 className="flex items-center gap-2 text-sm font-black text-[#172144] dark:text-white whitespace-nowrap shrink-0">
                <Flame size={17} className="text-orange-500 fill-orange-500/80" />
                <span>سایت‌های پرطرفدار</span>
              </h2>
            <button
              type="button"
              onClick={() => {
                setOpenShutter(null);
                setPopularSearch('');
                setPopularCategory('همه');
                setShowAllPopular(true);
              }}
              className="flex items-center gap-0.5 text-xs font-bold text-[#2b3b6e] dark:text-indigo-300 hover:text-indigo-600 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>مشاهده همه</span>
              <ChevronLeft size={14} />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 flex-1">
            {POPULAR_SITES.slice(0, 4).map((site) => {
              if (site.isNewsAction) {
                return (
                  <button
                    key={site.id}
                    type="button"
                    onClick={() => {
                      setOpenShutter(null);
                      setFrequentSites(trackSiteVisit(site.title, site.url));
                      onOpenNewsTab();
                    }}
                    className="group flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white/90 dark:border-white/10 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer min-h-[76px]"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1 group-hover:scale-105 transition-transform overflow-hidden">
                      <SiteFavicon
                        url={site.url}
                        title={site.title}
                        className="w-7 h-7 rounded-lg object-contain"
                        fallbackClassName="w-7 h-7 rounded-lg text-xs font-black text-white"
                      />
                    </div>
                    <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full">
                      {site.title}
                    </span>
                  </button>
                );
              }
              return (
                <a
                  key={site.id}
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setFrequentSites(trackSiteVisit(site.title, site.url))}
                  className="group flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white/90 dark:border-white/10 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all no-underline min-h-[76px]"
                >
                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1 group-hover:scale-105 transition-transform overflow-hidden">
                    <SiteFavicon
                      url={site.url}
                      title={site.title}
                      className="w-7 h-7 rounded-lg object-contain"
                      fallbackClassName="w-7 h-7 rounded-lg text-xs font-black text-white"
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full">
                    {site.title}
                  </span>
                </a>
              );
            })}
          </div>

          {/* Smooth Inline Expandable Hidden Popular Sites */}
          <div
            aria-hidden={openShutter !== 'popular'}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              openShutter === 'popular'
                ? 'grid-rows-[1fr] opacity-100'
                : 'grid-rows-[0fr] opacity-0 pointer-events-none'
            }`}
          >
            <div className="overflow-hidden">
              <div
                className={`pt-2 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  openShutter === 'popular' ? 'translate-y-0' : '-translate-y-2'
                }`}
              >
                <div className="grid grid-cols-4 gap-2 max-h-[340px] overflow-y-auto custom-scrollbar pb-0.5">
                  {extraPopularSites.map((site) => (
                    <a
                      key={`inline-${site.id}`}
                      href={site.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={openShutter === 'popular' ? 0 : -1}
                      onClick={() => setFrequentSites(trackSiteVisit(site.title, site.url))}
                      className="group flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white/90 dark:border-white/10 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all no-underline min-h-[76px]"
                      title={site.title}
                    >
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1 group-hover:scale-105 transition-transform overflow-hidden">
                        <SiteFavicon
                          url={site.url}
                          title={site.title}
                          className="w-7 h-7 rounded-lg object-contain"
                          fallbackClassName="w-7 h-7 rounded-lg text-xs font-black text-white"
                        />
                      </div>
                      <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full">
                        {site.title}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleShutter('popular')}
            aria-expanded={openShutter === 'popular'}
            className="w-full mt-2 pt-1.5 border-t border-slate-200/65 dark:border-white/10 flex items-center justify-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
          >
            <span>
              {openShutter === 'popular'
                ? 'بستن'
                : `بیشتر (${toPersianDigits(extraPopularSites.length)})`}
            </span>
            <ChevronDown
              size={14}
              className={`transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                openShutter === 'popular' ? 'rotate-180' : ''
              }`}
            />
          </button>
          </section>
        </div>

        {/* Card 2: My Bookmarks (8 visible + smooth overlay expansion inside same card, unified with Sites tab) */}
        <div
          className={`relative lg:col-span-8 ${
            openShutter === 'bookmarks' || (openShutter === null && lastOpenShutter === 'bookmarks')
              ? 'z-20'
              : 'z-10'
          }`}
        >
          {/* Invisible spacer reserves exact collapsed height across mobile & desktop so Row 2 never shifts */}
          <div
            aria-hidden="true"
            className="invisible pointer-events-none select-none rounded-[24px] p-3.5 md:px-4 md:py-3.5 border border-transparent flex flex-col"
          >
            <div className="flex items-center justify-between mb-2.5 gap-2">
              <span className="flex items-center gap-2 text-sm font-black">
                <span className="h-[17px] w-[17px] inline-block" />
                <span>&nbsp;</span>
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={`bm-spacer-${idx}`}
                  className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 border border-transparent min-h-[76px]"
                >
                  <div className="w-10 h-10" />
                  <span className="text-[11px] font-bold">&nbsp;</span>
                </div>
              ))}
            </div>
            <div className="mt-2 pt-1.5 border-t border-transparent text-[11px] font-bold">
              &nbsp;
            </div>
          </div>

          <section
            ref={bookmarksShutterRef}
            className={`absolute inset-x-0 top-0 rounded-[24px] p-3.5 md:px-4 md:py-3.5 backdrop-blur-2xl border flex flex-col transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              openShutter === 'bookmarks'
                ? 'bg-white/95 dark:bg-slate-900/95 border-white dark:border-white/25 shadow-[0_24px_60px_rgba(15,23,42,0.28)]'
                : 'bg-white/70 dark:bg-slate-900/72 border-white/85 dark:border-white/15 shadow-[0_12px_32px_rgba(31,41,82,0.11)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2.5 gap-2">
              <h2 className="flex items-center gap-2 text-sm font-black text-[#172144] dark:text-white whitespace-nowrap shrink-0">
                <Star size={17} className="text-amber-400 fill-amber-400" />
                <span>بوکمارک‌های من</span>
              </h2>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openAddModal('link', null)}
                className="flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus size={13} />
                <span>افزودن</span>
              </button>
              <span aria-hidden="true" className="text-slate-300 dark:text-white/20">·</span>
              <button
                type="button"
                onClick={() => openAddModal('folder', null)}
                className="flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:text-amber-600 dark:hover:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderPlus size={13} />
                <span>پوشه</span>
              </button>
              <span aria-hidden="true" className="text-slate-300 dark:text-white/20">·</span>
              <button
                type="button"
                onClick={onOpenSites}
                className="flex items-center gap-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                <span>مدیریت ({toPersianDigits(totalLinkBookmarksCount)})</span>
                <ChevronLeft size={13} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 flex-1">
            {homeBookmarks.map((item) => {
              const isDragging = dragState?.scope === 'home' && dragState.itemId === item.id;
              const activeDropMode =
                dragState?.scope === 'home' && dropHint?.targetId === item.id
                  ? dropHint.mode
                  : null;
              const dropIndicatorClass =
                activeDropMode === 'inside'
                  ? 'ring-2 ring-amber-500 scale-[1.04] bg-amber-100/90 dark:bg-amber-500/25 z-20'
                  : '';

              if (item.type === 'folder') {
                const count = getFolderDirectCount(allBookmarks, item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    draggable
                    onDragStart={(e) => handleTileDragStart(e, 'home', item.id)}
                    onDragOver={(e) => handleTileDragOver(e, 'home', item)}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        if (dropHint?.targetId === item.id) setDropHint(null);
                      }
                    }}
                    onDrop={(e) => handleTileDrop(e, 'home', item)}
                    onDragEnd={resetDrag}
                    onClick={() => {
                      if (shouldIgnoreClickAfterDrag()) return;
                      setActiveFolderId(item.id);
                    }}
                    className={`group relative flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-2xl bg-amber-50/75 hover:bg-amber-50 dark:bg-amber-500/10 dark:hover:bg-amber-500/15 border border-amber-200/75 dark:border-amber-400/20 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all cursor-grab active:cursor-grabbing min-h-[76px] ${
                      isDragging ? 'opacity-40 scale-95' : ''
                    } ${dropIndicatorClass}`}
                    title={`${item.title} (${toPersianDigits(count)} مورد)`}
                  >
                    {activeDropMode === 'before' && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 bottom-2 -right-1.5 w-1 rounded-full bg-indigo-500 pointer-events-none"
                      />
                    )}
                    {activeDropMode === 'after' && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 bottom-2 -left-1.5 w-1 rounded-full bg-indigo-500 pointer-events-none"
                      />
                    )}
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => openEditBookmarkModal(item, e)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          openEditBookmarkModal(item, e as unknown as React.MouseEvent);
                        }
                      }}
                      aria-label="ویرایش پوشه"
                      className="absolute top-1 right-1 p-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 opacity-0 group-hover:opacity-100 hover:bg-indigo-600 hover:text-white transition-all cursor-pointer"
                    >
                      <Pencil size={10} />
                    </span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => handleDeleteBookmark(item, e)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          handleDeleteBookmark(item, e as unknown as React.MouseEvent);
                        }
                      }}
                      aria-label="حذف پوشه"
                      className="absolute top-1 left-1 p-1 rounded-full bg-rose-500/10 text-rose-500 opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                    >
                      <Trash2 size={10} />
                    </span>
                    <div className="relative w-10 h-10 rounded-xl bg-amber-100/90 dark:bg-amber-500/20 shadow-sm flex items-center justify-center pointer-events-none">
                      <Folder size={22} className="text-amber-600 dark:text-amber-300 fill-amber-400/40" />
                    </div>
                    <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full pointer-events-none">
                      {activeDropMode === 'inside' ? 'انتقال' : item.title}
                    </span>
                  </button>
                );
              }
              return (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable
                  onDragStart={(e) => handleTileDragStart(e, 'home', item.id)}
                  onDragOver={(e) => handleTileDragOver(e, 'home', item)}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      if (dropHint?.targetId === item.id) setDropHint(null);
                    }
                  }}
                  onDrop={(e) => handleTileDrop(e, 'home', item)}
                  onDragEnd={resetDrag}
                  onClick={(e) => {
                    if (shouldIgnoreClickAfterDrag()) {
                      e.preventDefault();
                      return;
                    }
                    recordBookmarkClick(item.id);
                    if (item.url) setFrequentSites(trackSiteVisit(item.title, item.url));
                  }}
                  className={`group relative flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white/90 dark:border-white/10 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all no-underline cursor-grab active:cursor-grabbing min-h-[76px] ${
                    isDragging ? 'opacity-40 scale-95' : ''
                  }`}
                  title={item.title}
                >
                  {activeDropMode === 'before' && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 bottom-2 -right-1.5 w-1 rounded-full bg-indigo-500 pointer-events-none"
                    />
                  )}
                  {activeDropMode === 'after' && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 bottom-2 -left-1.5 w-1 rounded-full bg-indigo-500 pointer-events-none"
                    />
                  )}
                  <button
                    type="button"
                    onClick={(e) => openEditBookmarkModal(item, e)}
                    aria-label="ویرایش بوکمارک"
                    className="absolute top-1 right-1 p-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 opacity-0 group-hover:opacity-100 hover:bg-indigo-600 hover:text-white transition-all cursor-pointer"
                  >
                    <Pencil size={10} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteBookmark(item, e)}
                    aria-label="حذف بوکمارک"
                    className="absolute top-1 left-1 p-1 rounded-full bg-rose-500/10 text-rose-500 opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                  >
                    <Trash2 size={10} />
                  </button>
                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1 overflow-hidden pointer-events-none">
                    <SiteFavicon
                      url={item.url}
                      title={item.title}
                      customIcon={item.icon}
                      className="w-7 h-7 rounded-lg object-contain"
                      fallbackClassName="w-7 h-7 rounded-lg text-xs font-black text-white"
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full pointer-events-none">
                    {item.title}
                  </span>
                </a>
              );
            })}

            {homeBookmarks.length < 8 &&
              Array.from({ length: 8 - homeBookmarks.length }).map((_, idx) => (
                <button
                  key={`empty-bm-${idx}`}
                  type="button"
                  onClick={() => openAddModal('link', null)}
                  className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-2xl border-2 border-dashed border-slate-400/50 dark:border-white/20 bg-white/35 hover:bg-white/75 dark:bg-white/5 dark:hover:bg-white/10 text-[#1e2952] dark:text-slate-300 transition-all cursor-pointer min-h-[76px]"
                >
                  <Plus size={17} strokeWidth={2.2} />
                  <span className="text-[10px] font-bold">افزودن</span>
                </button>
              ))}
          </div>

          {/* Smooth Inline Expandable Hidden Bookmarks */}
          <div
            aria-hidden={openShutter !== 'bookmarks'}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              openShutter === 'bookmarks'
                ? 'grid-rows-[1fr] opacity-100'
                : 'grid-rows-[0fr] opacity-0 pointer-events-none'
            }`}
          >
            <div className="overflow-hidden">
              <div
                className={`pt-2 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  openShutter === 'bookmarks' ? 'translate-y-0' : '-translate-y-2'
                }`}
              >
                {extraHomeBookmarks.length === 0 ? (
                  <div className="py-4 text-center space-y-2">
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      هنوز بوکمارک بیشتری ثبت نشده است.
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        tabIndex={openShutter === 'bookmarks' ? 0 : -1}
                        onClick={() => openAddModal('link', null)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Plus size={13} />
                        <span>افزودن بوکمارک</span>
                      </button>
                      <button
                        type="button"
                        tabIndex={openShutter === 'bookmarks' ? 0 : -1}
                        onClick={() => openAddModal('folder', null)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 text-[11px] font-bold cursor-pointer"
                      >
                        <FolderPlus size={13} />
                        <span>پوشه جدید</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 max-h-[340px] overflow-y-auto custom-scrollbar pb-0.5">
                    {extraHomeBookmarks.map((item) => {
                      if (item.type === 'folder') {
                        const count = getFolderDirectCount(allBookmarks, item.id);
                        return (
                          <button
                            key={`bm-inline-${item.id}`}
                            type="button"
                            tabIndex={openShutter === 'bookmarks' ? 0 : -1}
                            onClick={() => setActiveFolderId(item.id)}
                            className="group relative flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-2xl bg-amber-50/75 hover:bg-amber-50 dark:bg-amber-500/10 dark:hover:bg-amber-500/15 border border-amber-200/75 dark:border-amber-400/20 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer min-h-[76px]"
                            title={`${item.title} (${toPersianDigits(count)} مورد)`}
                          >
                            <span
                              role="button"
                              tabIndex={openShutter === 'bookmarks' ? 0 : -1}
                              onClick={(e) => openEditBookmarkModal(item, e)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  openEditBookmarkModal(item, e as unknown as React.MouseEvent);
                                }
                              }}
                              aria-label="ویرایش پوشه"
                              className="absolute top-1 right-1 p-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 opacity-0 group-hover:opacity-100 hover:bg-indigo-600 hover:text-white transition-all cursor-pointer"
                            >
                              <Pencil size={10} />
                            </span>
                            <span
                              role="button"
                              tabIndex={openShutter === 'bookmarks' ? 0 : -1}
                              onClick={(e) => handleDeleteBookmark(item, e)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  handleDeleteBookmark(item, e as unknown as React.MouseEvent);
                                }
                              }}
                              aria-label="حذف پوشه"
                              className="absolute top-1 left-1 p-1 rounded-full bg-rose-500/10 text-rose-500 opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                            >
                              <Trash2 size={10} />
                            </span>
                            <div className="w-10 h-10 rounded-xl bg-amber-100/90 dark:bg-amber-500/20 shadow-sm flex items-center justify-center">
                              <Folder size={22} className="text-amber-600 dark:text-amber-300 fill-amber-400/40" />
                            </div>
                            <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full">
                              {item.title}
                            </span>
                          </button>
                        );
                      }
                      return (
                        <a
                          key={`bm-inline-${item.id}`}
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          tabIndex={openShutter === 'bookmarks' ? 0 : -1}
                          onClick={() => {
                            recordBookmarkClick(item.id);
                            if (item.url) setFrequentSites(trackSiteVisit(item.title, item.url));
                          }}
                          className="group relative flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white/90 dark:border-white/10 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all no-underline min-h-[76px]"
                          title={item.title}
                        >
                          <button
                            type="button"
                            tabIndex={openShutter === 'bookmarks' ? 0 : -1}
                            onClick={(e) => openEditBookmarkModal(item, e)}
                            aria-label="ویرایش بوکمارک"
                            className="absolute top-1 right-1 p-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 opacity-0 group-hover:opacity-100 hover:bg-indigo-600 hover:text-white transition-all cursor-pointer"
                          >
                            <Pencil size={10} />
                          </button>
                          <button
                            type="button"
                            tabIndex={openShutter === 'bookmarks' ? 0 : -1}
                            onClick={(e) => handleDeleteBookmark(item, e)}
                            aria-label="حذف بوکمارک"
                            className="absolute top-1 left-1 p-1 rounded-full bg-rose-500/10 text-rose-500 opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                          >
                            <Trash2 size={10} />
                          </button>
                          <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1 overflow-hidden">
                            <SiteFavicon
                              url={item.url}
                              title={item.title}
                              customIcon={item.icon}
                              className="w-7 h-7 rounded-lg object-contain"
                              fallbackClassName="w-7 h-7 rounded-lg text-xs font-black text-white"
                            />
                          </div>
                          <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full">
                            {item.title}
                          </span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleShutter('bookmarks')}
            aria-expanded={openShutter === 'bookmarks'}
            className="w-full mt-2 pt-1.5 border-t border-slate-200/65 dark:border-white/10 flex items-center justify-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
          >
            <span>
              {openShutter === 'bookmarks'
                ? 'بستن'
                : `بیشتر${extraHomeBookmarks.length > 0 ? ` (${toPersianDigits(extraHomeBookmarks.length)})` : ''}`}
            </span>
            <ChevronDown
              size={14}
              className={`transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                openShutter === 'bookmarks' ? 'rotate-180' : ''
              }`}
            />
          </button>
          </section>
        </div>
      </div>

      {/* Bento Grid: Row 2 (Compact 2-Col Calendar/Tasks/Notes 7 cols + Merged Compact AI Section 5 cols) */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Right Card: 3-Tab Widget (Calendar default | Tasks | Notes) */}
        <section className="lg:col-span-7 rounded-[24px] p-3.5 bg-white/75 dark:bg-slate-900/75 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-[0_12px_32px_rgba(31,41,82,0.11)] flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-1 bg-slate-100/85 dark:bg-white/5 p-1 rounded-xl border border-slate-200/75 dark:border-white/10 shrink-0">
            {[
              { id: 'calendar' as const, label: 'تقویم', icon: CalendarDays },
              { id: 'tasks' as const, label: 'کارهای من', icon: ListTodo },
              { id: 'notes' as const, label: 'یادداشت‌ها', icon: StickyNote },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = widgetTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWidgetTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/75 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon size={13} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-h-0">
            {widgetTab === 'calendar' && <JalaliCalendar compact />}
            {widgetTab === 'tasks' && <TaskManager compact />}
            {widgetTab === 'notes' && <NotesWidget compact />}
          </div>
        </section>

        {/* Left Card: Merged Compact AI Hub (HamyarNet AI Promo + AI Assistants) */}
        <section className="lg:col-span-5 rounded-[24px] p-3.5 md:p-4 bg-gradient-to-br from-[#e2e7ff]/90 via-[#e8e1ff]/88 to-white/80 dark:from-indigo-950/85 dark:via-slate-900/90 dark:to-purple-950/75 backdrop-blur-2xl border border-white/85 dark:border-indigo-400/20 shadow-[0_12px_32px_rgba(79,70,229,0.14)] flex flex-col justify-between gap-3">
          {/* Top Compact Hero: Robot Mascot + Heading + CTA */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col items-start justify-center gap-2 min-w-0">
              <h2 className="text-[15px] md:text-base font-black leading-snug text-[#172144] dark:text-white text-balance">
                با همیارنت، هوشمندتر جست‌وجو کن!
              </h2>
              <button
                type="button"
                onClick={onOpenAIChat}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-extrabold shadow-md shadow-indigo-600/25 hover:scale-[1.02] active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquareText size={14} />
                <span>شروع گفت‌وگو</span>
              </button>
            </div>

            <div className="w-[78px] h-[78px] md:w-[88px] md:h-[88px] shrink-0 rounded-2xl overflow-hidden shadow-md border border-white/80 dark:border-white/15 bg-white/60 dark:bg-slate-800/60">
              <img
                src="/assets/images/hamyar_robot_mascot.jpg"
                alt="دستیار هوشمند همیارنت"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Hairline Divider */}
          <div className="border-t border-indigo-200/70 dark:border-white/10" />

          {/* Bottom Compact Assistants Row */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs md:text-[13px] font-black text-[#172144] dark:text-white">
                <Sparkles size={15} className="text-violet-600 dark:text-violet-400" />
                <span>دستیارای هوش مصنوعی</span>
              </h3>
              <button
                type="button"
                onClick={onOpenAIHub}
                className="flex items-center gap-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>مشاهده همه</span>
                <ChevronLeft size={13} />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {AI_ASSISTANTS.map((ai) => (
                <a
                  key={ai.title}
                  href={ai.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setFrequentSites(trackSiteVisit(ai.title, ai.url))}
                  className="group flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-2xl bg-white/85 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white/90 dark:border-white/10 shadow-sm hover:-translate-y-0.5 transition-all no-underline"
                >
                  <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1 group-hover:scale-105 transition-transform overflow-hidden">
                    <SiteFavicon
                      url={ai.url}
                      title={ai.title}
                      className="w-6 h-6 rounded-md object-contain"
                      fallbackClassName="w-6 h-6 rounded-md text-[10px] font-black text-white"
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full">
                    {ai.title}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* All Popular Sites Popup Modal */}
      {showAllPopular && (
        <div
          className="fixed inset-0 z-[900] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-md"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAllPopular(false);
          }}
        >
          <div className="w-full max-w-4xl max-h-[86vh] rounded-[28px] bg-white/96 dark:bg-slate-900/96 backdrop-blur-2xl border border-slate-200 dark:border-white/15 p-5 md:p-6 shadow-2xl flex flex-col gap-4 text-right text-slate-900 dark:text-white relative">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-orange-500/10 text-orange-500">
                  <Flame size={20} className="fill-orange-500/80" />
                </div>
                <div>
                  <h3 className="text-base font-black">همه سایت‌های پرطرفدار</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    دسترسی سریع به {toPersianDigits(POPULAR_SITES.length)} وب‌سایت پرکاربرد روزانه
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAllPopular(false)}
                aria-label="بستن"
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
              <div className="flex items-center gap-1 overflow-x-auto bg-slate-100/90 dark:bg-white/5 p-1 rounded-xl border border-slate-200/75 dark:border-white/10">
                {POPULAR_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPopularCategory(cat)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      popularCategory === cat
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative sm:w-56 shrink-0">
                <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={popularSearch}
                  onChange={(e) => setPopularSearch(e.target.value)}
                  placeholder="جستجو در سایت‌ها..."
                  className="w-full pr-8 pl-3 py-2 rounded-xl bg-slate-100/90 dark:bg-white/10 border border-slate-200/80 dark:border-white/15 text-xs outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-0.5 space-y-5">
              {filteredPopularSites.length === 0 ? (
                <div className="py-10 text-center text-xs font-bold text-slate-400">
                  سایتی با این جستجو پیدا نشد.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                  {filteredPopularSites.map((site) => {
                    if (site.isNewsAction) {
                      return (
                        <button
                          key={`modal-${site.id}`}
                          type="button"
                          onClick={() => {
                            setFrequentSites(trackSiteVisit(site.title, site.url));
                            setShowAllPopular(false);
                            onOpenNewsTab();
                          }}
                          className="group flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-2xl bg-slate-50 hover:bg-indigo-50/70 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10 hover:-translate-y-0.5 transition-all cursor-pointer"
                        >
                          <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform overflow-hidden">
                            <SiteFavicon
                              url={site.url}
                              title={site.title}
                              className="w-8 h-8 rounded-lg object-contain"
                              fallbackClassName="w-8 h-8 rounded-lg text-xs font-black text-white"
                            />
                          </div>
                          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate max-w-full">
                            {site.title}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <a
                        key={`modal-${site.id}`}
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setFrequentSites(trackSiteVisit(site.title, site.url))}
                        className="group flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-2xl bg-slate-50 hover:bg-indigo-50/70 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10 hover:-translate-y-0.5 transition-all no-underline"
                      >
                        <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform overflow-hidden">
                          <SiteFavicon
                            url={site.url}
                            title={site.title}
                            className="w-8 h-8 rounded-lg object-contain"
                            fallbackClassName="w-8 h-8 rounded-lg text-xs font-black text-white"
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate max-w-full">
                          {site.title}
                        </span>
                      </a>
                    );
                  })}
                </div>
              )}

              <PopularModalWidgets
                onOpenMarketsTab={onOpenMarketsTab}
                onOpenNewsTab={onOpenNewsTab}
                onCloseModal={() => setShowAllPopular(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Active Folder Contents Popup Modal */}
      {activeFolder && (
        <div
          className="fixed inset-0 z-[880] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-md"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setActiveFolderId(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[80vh] rounded-[28px] bg-white/96 dark:bg-slate-900/96 backdrop-blur-2xl border border-slate-200 dark:border-white/15 p-5 md:p-6 shadow-2xl flex flex-col gap-4 text-right text-slate-900 dark:text-white relative">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {activeFolder.parentId && (
                  <button
                    type="button"
                    onClick={() => setActiveFolderId(activeFolder.parentId)}
                    aria-label="بازگشت به پوشه قبلی"
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                )}
                <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 shrink-0">
                  <Folder size={20} className="fill-amber-400/40" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black truncate">{activeFolder.title}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {toPersianDigits(activeFolderItems.length)} مورد داخل این پوشه
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveFolderId(null)}
                aria-label="بستن"
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 shrink-0 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAddModal('link', activeFolder.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  <span>افزودن لینک</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAddModal('folder', activeFolder.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <FolderPlus size={14} />
                  <span>زیرپوشه جدید</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveFolderId(null);
                  onOpenSites();
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>مدیریت در سایت‌ها</span>
                <ChevronLeft size={13} />
              </button>
            </div>

            {dragState?.scope === 'folder' && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  setMoveOutHover(true);
                }}
                onDragLeave={() => setMoveOutHover(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragState?.scope === 'folder') {
                    const targetParentId = activeFolder.parentId ?? null;
                    setAllBookmarks(moveBookmarkToFolder(dragState.itemId, targetParentId));
                  }
                  resetDrag();
                }}
                className={`rounded-xl border-2 border-dashed px-3 py-2 text-center text-xs font-bold transition-colors shrink-0 ${
                  moveOutHover
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-300 dark:border-white/20 text-slate-500 dark:text-slate-300'
                }`}
              >
                {activeFolder.parentId
                  ? 'برای انتقال به پوشه قبلی اینجا رها کنید'
                  : 'برای انتقال به صفحه خانه (ریشه) اینجا رها کنید'}
              </div>
            )}

            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {activeFolderItems.length === 0 ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-center text-slate-400">
                  <Folder size={34} className="opacity-40" />
                  <p className="text-xs font-bold">این پوشه هنوز خالی است.</p>
                  <p className="text-[11px]">برای شروع یک لینک یا زیرپوشه اضافه کنید.</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 pb-1 pt-0.5 px-0.5">
                  {activeFolderItems.map((child) => {
                    const isDragging =
                      dragState?.scope === 'folder' && dragState.itemId === child.id;
                    const activeDropMode =
                      dragState?.scope === 'folder' && dropHint?.targetId === child.id
                        ? dropHint.mode
                        : null;
                    const dropIndicatorClass =
                      activeDropMode === 'inside'
                        ? 'ring-2 ring-amber-500 scale-[1.04] bg-amber-100/90 dark:bg-amber-500/25 z-20'
                        : '';

                    if (child.type === 'folder') {
                      const subCount = getFolderDirectCount(allBookmarks, child.id);
                      return (
                        <button
                          key={child.id}
                          type="button"
                          draggable
                          onDragStart={(e) => handleTileDragStart(e, 'folder', child.id)}
                          onDragOver={(e) => handleTileDragOver(e, 'folder', child)}
                          onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                              if (dropHint?.targetId === child.id) setDropHint(null);
                            }
                          }}
                          onDrop={(e) => handleTileDrop(e, 'folder', child)}
                          onDragEnd={resetDrag}
                          onClick={() => {
                            if (shouldIgnoreClickAfterDrag()) return;
                            setActiveFolderId(child.id);
                          }}
                          className={`group relative flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-2xl bg-amber-50/75 hover:bg-amber-50 dark:bg-amber-500/10 dark:hover:bg-amber-500/15 border border-amber-200/75 dark:border-amber-400/20 hover:-translate-y-0.5 transition-all cursor-grab active:cursor-grabbing ${
                            isDragging ? 'opacity-40 scale-95' : ''
                          } ${dropIndicatorClass}`}
                          title={`${child.title} (${toPersianDigits(subCount)} مورد)`}
                        >
                          {activeDropMode === 'before' && (
                            <span
                              aria-hidden="true"
                              className="absolute top-2 bottom-2 -right-1.5 w-1 rounded-full bg-indigo-500 pointer-events-none"
                            />
                          )}
                          {activeDropMode === 'after' && (
                            <span
                              aria-hidden="true"
                              className="absolute top-2 bottom-2 -left-1.5 w-1 rounded-full bg-indigo-500 pointer-events-none"
                            />
                          )}
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => openEditBookmarkModal(child, e)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                openEditBookmarkModal(child, e as unknown as React.MouseEvent);
                              }
                            }}
                            aria-label="ویرایش زیرپوشه"
                            className="absolute top-1.5 right-1.5 p-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 opacity-0 group-hover:opacity-100 hover:bg-indigo-600 hover:text-white transition-all cursor-pointer"
                          >
                            <Pencil size={11} />
                          </span>
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => handleDeleteBookmark(child, e)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                handleDeleteBookmark(child, e as unknown as React.MouseEvent);
                              }
                            }}
                            aria-label="حذف زیرپوشه"
                            className="absolute top-1.5 left-1.5 p-1 rounded-full bg-rose-500/10 text-rose-500 opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                          >
                            <Trash2 size={11} />
                          </span>
                          <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center pointer-events-none">
                            <Folder size={24} className="text-amber-600 dark:text-amber-300 fill-amber-400/40" />
                          </div>
                          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate max-w-full pointer-events-none">
                            {activeDropMode === 'inside' ? 'انتقال' : child.title}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <a
                        key={child.id}
                        href={child.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        draggable
                        onDragStart={(e) => handleTileDragStart(e, 'folder', child.id)}
                        onDragOver={(e) => handleTileDragOver(e, 'folder', child)}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                            if (dropHint?.targetId === child.id) setDropHint(null);
                          }
                        }}
                        onDrop={(e) => handleTileDrop(e, 'folder', child)}
                        onDragEnd={resetDrag}
                        onClick={(e) => {
                          if (shouldIgnoreClickAfterDrag()) {
                            e.preventDefault();
                            return;
                          }
                          recordBookmarkClick(child.id);
                          if (child.url) setFrequentSites(trackSiteVisit(child.title, child.url));
                        }}
                        className={`group relative flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-2xl bg-slate-50 hover:bg-indigo-50/70 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10 hover:-translate-y-0.5 transition-all no-underline cursor-grab active:cursor-grabbing ${
                          isDragging ? 'opacity-40 scale-95' : ''
                        }`}
                        title={child.title}
                      >
                        {activeDropMode === 'before' && (
                          <span
                            aria-hidden="true"
                            className="absolute top-2 bottom-2 -right-1.5 w-1 rounded-full bg-indigo-500 pointer-events-none"
                          />
                        )}
                        {activeDropMode === 'after' && (
                          <span
                            aria-hidden="true"
                            className="absolute top-2 bottom-2 -left-1.5 w-1 rounded-full bg-indigo-500 pointer-events-none"
                          />
                        )}
                        <button
                          type="button"
                          onClick={(e) => openEditBookmarkModal(child, e)}
                          aria-label="ویرایش بوکمارک"
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 opacity-0 group-hover:opacity-100 hover:bg-indigo-600 hover:text-white transition-all cursor-pointer"
                        >
                          <Pencil size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteBookmark(child, e)}
                          aria-label="حذف بوکمارک"
                          className="absolute top-1.5 left-1.5 p-1 rounded-full bg-rose-500/10 text-rose-500 opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                        >
                          <Trash2 size={11} />
                        </button>
                        <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1.5 overflow-hidden pointer-events-none">
                          <SiteFavicon
                            url={child.url}
                            title={child.title}
                            customIcon={child.icon}
                            className="w-8 h-8 rounded-lg object-contain"
                            fallbackClassName="w-8 h-8 rounded-lg text-xs font-black text-white"
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate max-w-full pointer-events-none">
                          {child.title}
                        </span>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Add / Edit Bookmark / Folder Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-[900] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-md"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowAdd(false);
              setEditingBookmarkId(null);
            }
          }}
        >
          <form
            onSubmit={handleAddBookmark}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 p-6 shadow-2xl space-y-4 text-right text-slate-900 dark:text-white relative"
          >
            <button
              type="button"
              onClick={() => {
                setShowAdd(false);
                setEditingBookmarkId(null);
              }}
              aria-label="بستن"
              className="absolute top-4 left-4 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-2.5">
              <div
                className={`p-2 rounded-xl ${
                  addType === 'folder'
                    ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300'
                    : 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300'
                }`}
              >
                {editingBookmarkId ? (
                  <Pencil size={18} />
                ) : addType === 'folder' ? (
                  <FolderPlus size={20} />
                ) : (
                  <BookmarkPlus size={20} />
                )}
              </div>
              <div>
                <h3 className="text-base font-black">
                  {editingBookmarkId
                    ? addType === 'folder'
                      ? 'ویرایش پوشه'
                      : 'ویرایش بوکمارک'
                    : addType === 'folder'
                    ? 'ثبت پوشه جدید'
                    : 'افزودن بوکمارک شخصی'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {editingBookmarkId
                    ? 'عنوان، آدرس یا پوشه مقصد را تغییر دهید.'
                    : addType === 'folder'
                    ? 'لینک‌های خود را در پوشه دسته‌بندی کنید.'
                    : 'سایت دلخواه خود را برای دسترسی سریع اضافه کنید.'}
                </p>
              </div>
            </div>

            {!editingBookmarkId && (
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setAddType('link')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    addType === 'link'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10'
                  }`}
                >
                  بوکمارک
                </button>
                <button
                  type="button"
                  onClick={() => setAddType('folder')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    addType === 'folder'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10'
                  }`}
                >
                  پوشه
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                {addType === 'folder' ? 'نام پوشه' : 'عنوان سایت'}
              </label>
              <input
                type="text"
                value={bmTitle}
                onChange={(e) => setBmTitle(e.target.value)}
                placeholder={addType === 'folder' ? 'مثلاً: کار و پروژه' : 'مثلاً: ایمیل من'}
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                required
                autoFocus
              />
            </div>

            {addType === 'link' && (
              <div>
                <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                  نشانی (URL)
                </label>
                <input
                  type="text"
                  value={bmUrl}
                  onChange={(e) => setBmUrl(e.target.value)}
                  placeholder="https://example.com"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 text-left"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                {addType === 'folder' ? 'مکان پوشه' : 'پوشه مقصد'}
              </label>
              <select
                value={addTargetFolderId ?? ''}
                onChange={(e) => setAddTargetFolderId(e.target.value || null)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 text-slate-800 dark:text-slate-100"
              >
                <option value="">ریشه (نمایش در صفحه خانه)</option>
                {allFolders
                  .filter(
                    (folder) =>
                      folder.id !== editingBookmarkId &&
                      !(
                        editingBookmarkId &&
                        addType === 'folder' &&
                        isDescendantFolder(allBookmarks, folder.id, editingBookmarkId)
                      )
                  )
                  .map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.title}
                    </option>
                  ))}
              </select>
            </div>

            <button
              type="submit"
              className={`w-full py-3 rounded-xl text-white text-sm font-black shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                addType === 'folder'
                  ? 'bg-amber-500 hover:bg-amber-400 shadow-amber-500/25'
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/25'
              }`}
            >
              <span>
                {editingBookmarkId
                  ? 'ذخیره تغییرات'
                  : addType === 'folder'
                  ? 'ایجاد پوشه'
                  : 'ذخیره بوکمارک'}
              </span>
              {editingBookmarkId ? (
                <Pencil size={14} />
              ) : addType === 'folder' ? (
                <FolderPlus size={15} />
              ) : (
                <ExternalLink size={14} />
              )}
            </button>
          </form>
        </div>
      )}

      {/* Delete Folder Confirmation Modal */}
      {confirmDeleteFolder && (
        <div
          className="fixed inset-0 z-[920] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-md"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteFolder(null);
          }}
        >
          <div className="w-full max-w-xs rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 p-5 shadow-2xl space-y-4 text-right text-slate-900 dark:text-white">
            <div className="space-y-1.5">
              <h3 className="text-sm font-black">حذف پوشه «{confirmDeleteFolder.title}»</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                با حذف این پوشه، تمام لینک‌ها و زیرپوشه‌های داخل آن نیز حذف می‌شوند.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmDeleteFolder}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                حذف پوشه
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteFolder(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Two Floating Circular Quick-Access Buttons in Bottom-Left Corner (Tasks & Notes) */}
      <div className="fixed bottom-20 md:bottom-24 left-4 md:left-7 z-[350] flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setQuickPopup(quickPopup === 'tasks' ? null : 'tasks')}
          aria-label="کارهای من"
          title="کارهای من"
          className={`relative w-12 h-12 rounded-full backdrop-blur-2xl border shadow-[0_10px_28px_rgba(30,41,82,0.22)] flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer ${
            quickPopup === 'tasks'
              ? 'bg-indigo-600 text-white border-indigo-400'
              : 'bg-white/88 hover:bg-white dark:bg-slate-900/88 dark:hover:bg-slate-800 border-white/90 dark:border-white/20 text-indigo-600 dark:text-indigo-300'
          }`}
        >
          <ListTodo size={20} />
          {pendingTasksCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow tabular-nums">
              {toPersianDigits(pendingTasksCount)}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setQuickPopup(quickPopup === 'notes' ? null : 'notes')}
          aria-label="یادداشت‌ها"
          title="یادداشت‌ها"
          className={`relative w-12 h-12 rounded-full backdrop-blur-2xl border shadow-[0_10px_28px_rgba(30,41,82,0.22)] flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer ${
            quickPopup === 'notes'
              ? 'bg-amber-500 text-white border-amber-300'
              : 'bg-white/88 hover:bg-white dark:bg-slate-900/88 dark:hover:bg-slate-800 border-white/90 dark:border-white/20 text-amber-600 dark:text-amber-300'
          }`}
        >
          <StickyNote size={20} />
          {notesCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center shadow tabular-nums">
              {toPersianDigits(notesCount)}
            </span>
          )}
        </button>
      </div>

      {/* Quick Pop-over Modal for Floating Tasks or Notes Button */}
      {quickPopup && (
        <div
          className="fixed inset-0 z-[850] flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-md"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setQuickPopup(null);
          }}
        >
          <div className="w-full max-w-2xl h-[75vh] max-h-[640px] rounded-[28px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 p-5 md:p-6 shadow-2xl flex flex-col gap-4 relative text-right text-slate-900 dark:text-white">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2 rounded-xl ${
                    quickPopup === 'tasks'
                      ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {quickPopup === 'tasks' ? <ListTodo size={20} /> : <StickyNote size={20} />}
                </div>
                <div>
                  <h3 className="text-base font-black">
                    {quickPopup === 'tasks' ? 'کارهای من' : 'یادداشت‌های شخصی'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {quickPopup === 'tasks'
                      ? 'مدیریت کارها و اولویت‌های روزانه'
                      : 'ثبت سریع یادداشت‌ها و نکات مهم'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickPopup(null)}
                aria-label="بستن"
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {quickPopup === 'tasks' ? <TaskManager /> : <NotesWidget />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomeDashboard;
