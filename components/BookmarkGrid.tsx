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
import { checkBackendStatus } from "../utils/resilientApi";

const INITIAL_BOOKMARKS: Bookmark[] = [
  // --- Folders ---
  {
    id: "f_gov",
    title: "دولت و خدمات عمومی",
    isCustom: false,
    type: "folder",
    parentId: null,
  },
  {
    id: "f_jud",
    title: "قوه قضاییه (ثنا و اسناد)",
    isCustom: false,
    type: "folder",
    parentId: null,
  },
  {
    id: "f_edu",
    title: "آموزش و مدارس و دانشگاه",
    isCustom: false,
    type: "folder",
    parentId: null,
  },
  {
    id: "f_police",
    title: "انتظامی، خودرو و نظام وظیفه",
    isCustom: false,
    type: "folder",
    parentId: null,
  },
  {
    id: "f_bank",
    title: "مالیات، بانک و تجارت",
    isCustom: false,
    type: "folder",
    parentId: null,
  },
  {
    id: "f_health",
    title: "تأمین اجتماعی، بیمه و سلامت",
    isCustom: false,
    type: "folder",
    parentId: null,
  },
  {
    id: "f_jobs",
    title: "آزمون‌ها و استخدامی",
    isCustom: false,
    type: "folder",
    parentId: null,
  },
  {
    id: "f_tools",
    title: "ابزارهای کمکی کافی‌نت",
    isCustom: false,
    type: "folder",
    parentId: null,
  },

  // --- Gov Items ---
  {
    id: "g1",
    title: "پنجره ملی خدمات دولت هوشمند",
    url: "https://my.gov.ir",
    isCustom: false,
    type: "link",
    parentId: "f_gov",
  },
  {
    id: "g2",
    title: "سازمان ثبت احوال کشور",
    url: "https://www.sabteahval.ir",
    isCustom: false,
    type: "link",
    parentId: "f_gov",
  },
  {
    id: "g3",
    title: "سامانه رهگیری مرسولات پستی",
    url: "https://tracking.post.ir",
    isCustom: false,
    type: "link",
    parentId: "f_gov",
  },
  {
    id: "g4",
    title: "سامانه سهام عدالت",
    url: "https://sahamedalat.ir",
    isCustom: false,
    type: "link",
    parentId: "f_gov",
  },
  {
    id: "g5",
    title: "سامانه ملی املاک و اسکان",
    url: "https://amlak.mrud.ir",
    isCustom: false,
    type: "link",
    parentId: "f_gov",
  },
  {
    id: "g6",
    title: "سامانه جامع خدمات حمایتی",
    url: "https://hemayat.mcls.gov.ir",
    isCustom: false,
    type: "link",
    parentId: "f_gov",
  },
  {
    id: "g7",
    title: "پنجره واحد هوشمند کارت سوخت",
    url: "https://mob.gov.ir",
    isCustom: false,
    type: "link",
    parentId: "f_gov",
  },
  {
    id: "g8",
    title: "تهران من (خدمات شهروندی)",
    url: "https://my.tehran.ir",
    isCustom: false,
    type: "link",
    parentId: "f_gov",
  },

  // --- Judicial Items ---
  {
    id: "j1",
    title: "درگاه خدمات الکترونیک قضایی (عدل ایران)",
    url: "https://adliran.ir",
    isCustom: false,
    type: "link",
    parentId: "f_jud",
  },
  {
    id: "j2",
    title: "سامانه ابلاغ الکترونیک قضایی",
    url: "https://eblagh.adliran.ir",
    isCustom: false,
    type: "link",
    parentId: "f_jud",
  },
  {
    id: "j3",
    title: "سامانه نوبت‌دهی قضایی",
    url: "https://nobat.adliran.ir",
    isCustom: false,
    type: "link",
    parentId: "f_jud",
  },
  {
    id: "j4",
    title: "ثبت نام و احراز هویت ثنا",
    url: "https://sana.adliran.ir",
    isCustom: false,
    type: "link",
    parentId: "f_jud",
  },
  {
    id: "j5",
    title: "سامانه ثبت من (اسناد و املاک)",
    url: "https://my.ssaa.ir",
    isCustom: false,
    type: "link",
    parentId: "f_jud",
  },
  {
    id: "j6",
    title: "گواهی عدم سوء پیشینه",
    url: "https://adliran.ir/Home/SelectLink/2",
    isCustom: false,
    type: "link",
    parentId: "f_jud",
  },
  {
    id: "j7",
    title: "دیوان عدالت اداری (ساجد)",
    url: "https://sajed.divan-edalat.ir",
    isCustom: false,
    type: "link",
    parentId: "f_jud",
  },

  // --- Education Items ---
  {
    id: "e1",
    title: "سازمان سنجش آموزش کشور (کنکور و آزمون‌ها)",
    url: "https://sanjesh.org",
    isCustom: false,
    type: "link",
    parentId: "f_edu",
  },
  {
    id: "e2",
    title: "مای مدیو (پورتال هوشمند مدارس)",
    url: "https://my.medu.ir",
    isCustom: false,
    type: "link",
    parentId: "f_edu",
  },
  {
    id: "e3",
    title: "سامانه تاییدیه تحصیلی آموزش و پرورش",
    url: "https://emt.medu.ir",
    isCustom: false,
    type: "link",
    parentId: "f_edu",
  },
  {
    id: "e4",
    title: "سامانه سجاد (امور دانشجویان)",
    url: "https://portal.saorg.ir",
    isCustom: false,
    type: "link",
    parentId: "f_edu",
  },
  {
    id: "e5",
    title: "مرکز پذیرش دانشگاه آزاد اسلامی",
    url: "https://azmoon.iau.ir",
    isCustom: false,
    type: "link",
    parentId: "f_edu",
  },
  {
    id: "e6",
    title: "سامانه آموزشیار دانشگاه آزاد",
    url: "https://std.iau.ir",
    isCustom: false,
    type: "link",
    parentId: "f_edu",
  },
  {
    id: "e7",
    title: "سامانه گلستان پیام نور",
    url: "https://reg.pnu.ac.ir",
    isCustom: false,
    type: "link",
    parentId: "f_edu",
  },
  {
    id: "e8",
    title: "سامانه هم‌آوا علمی کاربردی",
    url: "https://edu.uast.ac.ir",
    isCustom: false,
    type: "link",
    parentId: "f_edu",
  },

  // --- Police Items ---
  {
    id: "p1",
    title: "سامانه سخا (نظام وظیفه و انتظامی)",
    url: "https://sakha.epolice.ir",
    isCustom: false,
    type: "link",
    parentId: "f_police",
  },
  {
    id: "p2",
    title: "نوبت‌دهی تعویض پلاک خودرو",
    url: "https://nobatdehi.epolice.ir",
    isCustom: false,
    type: "link",
    parentId: "f_police",
  },
  {
    id: "p3",
    title: "درگاه خدمات الکترونیک انتظامی (پلیس +۱۰)",
    url: "https://epolice.ir",
    isCustom: false,
    type: "link",
    parentId: "f_police",
  },
  {
    id: "p4",
    title: "پرداخت خلافی و جرایم (راهور ۱۲۰)",
    url: "https://rahvar120.ir",
    isCustom: false,
    type: "link",
    parentId: "f_police",
  },
  {
    id: "p5",
    title: "خدمات الکترونیکی گذرنامه",
    url: "https://egozar.epolice.ir",
    isCustom: false,
    type: "link",
    parentId: "f_police",
  },
  {
    id: "p6",
    title: "رهگیری مدارک خودرو و گواهینامه",
    url: "https://postya.ir",
    isCustom: false,
    type: "link",
    parentId: "f_police",
  },
  {
    id: "p7",
    title: "نوبت‌دهی معاینه فنی خودرو",
    url: "https://symfa.ir",
    isCustom: false,
    type: "link",
    parentId: "f_police",
  },

  // --- Bank & Tax Items ---
  {
    id: "b1",
    title: "درگاه ملی خدمات مالیاتی کشور",
    url: "https://my.tax.gov.ir",
    isCustom: false,
    type: "link",
    parentId: "f_bank",
  },
  {
    id: "b2",
    title: "سامانه ثبت‌نام کارتخوان (شاپرک)",
    url: "https://shaparak.ir",
    isCustom: false,
    type: "link",
    parentId: "f_bank",
  },
  {
    id: "b3",
    title: "سامانه تایید و چک صیادی",
    url: "https://sayad.shaparak.ir",
    isCustom: false,
    type: "link",
    parentId: "f_bank",
  },
  {
    id: "b4",
    title: "سامانه جامع ارزش افزوده",
    url: "https://evat.ir",
    isCustom: false,
    type: "link",
    parentId: "f_bank",
  },
  {
    id: "b5",
    title: "سامانه جامع سجام (بورس)",
    url: "https://sejam.ir",
    isCustom: false,
    type: "link",
    parentId: "f_bank",
  },
  {
    id: "b6",
    title: "سامانه جامع تجارت ایران (NTSW)",
    url: "https://ntsw.ir",
    isCustom: false,
    type: "link",
    parentId: "f_bank",
  },
  {
    id: "b7",
    title: "پنجره واحد تجارت فرامرزی (گمرک)",
    url: "https://irica.ir",
    isCustom: false,
    type: "link",
    parentId: "f_bank",
  },

  // --- Health Items ---
  {
    id: "h1",
    title: "درگاه خدمات غیرحضوری تامین اجتماعی",
    url: "https://eservices.tamin.ir",
    isCustom: false,
    type: "link",
    parentId: "f_health",
  },
  {
    id: "h2",
    title: "بیمه سلامت ایرانیان",
    url: "https://bimehsalamatiranian.ir",
    isCustom: false,
    type: "link",
    parentId: "f_health",
  },
  {
    id: "h3",
    title: "بیمه سلامت (نسخه الکترونیک)",
    url: "https://ihio.gov.ir",
    isCustom: false,
    type: "link",
    parentId: "f_health",
  },
  {
    id: "h4",
    title: "سامانه بیمه آتیه سازان حافظ",
    url: "https://atyehsazan.ir",
    isCustom: false,
    type: "link",
    parentId: "f_health",
  },
  {
    id: "h5",
    title: "پورتال رسمی سازمان تامین اجتماعی",
    url: "https://tamin.ir",
    isCustom: false,
    type: "link",
    parentId: "f_health",
  },
  {
    id: "h6",
    title: "پذیرش ۲۴ (نوبت‌دهی آنلاین پزشکان)",
    url: "https://www.paziresh24.com",
    isCustom: false,
    type: "link",
    parentId: "f_health",
  },

  // --- Job & Recruitment Items ---
  {
    id: "j_b1",
    title: "سایت جامع کاریابی ای‌استخدام",
    url: "https://e-estekhdam.com",
    isCustom: false,
    type: "link",
    parentId: "f_jobs",
  },
  {
    id: "j_b2",
    title: "پرتال جامع ایران استخدام",
    url: "https://iranestekhdam.ir",
    isCustom: false,
    type: "link",
    parentId: "f_jobs",
  },
  {
    id: "j_b3",
    title: "مرکز آزمون جهاد دانشگاهی",
    url: "https://hrtc.ir",
    isCustom: false,
    type: "link",
    parentId: "f_jobs",
  },
  {
    id: "j_b4",
    title: "استخدام آزمون‌های سنجش",
    url: "https://sanjesh.org",
    isCustom: false,
    type: "link",
    parentId: "f_jobs",
  },
  {
    id: "j_b5",
    title: "سامانه آزمون استخدام بخش خصوصی",
    url: "https://inre.ir",
    isCustom: false,
    type: "link",
    parentId: "f_jobs",
  },

  // --- Tools Items ---
  {
    id: "t1",
    title: "ابزار قدرتمند PDF (مبدل و ویرایشگر)",
    url: "https://ilovepdf.com",
    isCustom: false,
    type: "link",
    parentId: "f_tools",
  },
  {
    id: "t2",
    title: "تغییر فرمت و بهینه‌سازی عکس تصاویر",
    url: "https://tinypng.com",
    isCustom: false,
    type: "link",
    parentId: "f_tools",
  },
  {
    id: "t3",
    title: "سایت تایم آی‌آر (تقویم و اوقات شرعی)",
    url: "https://time.ir",
    isCustom: false,
    type: "link",
    parentId: "f_tools",
  },
  {
    id: "t4",
    title: "مترجم آنلاین گوگل",
    url: "https://translate.google.com",
    isCustom: false,
    type: "link",
    parentId: "f_tools",
  },
  {
    id: "t5",
    title: "مرجع دانلود نرم‌افزارهای دسکتاپ",
    url: "https://soft98.ir",
    isCustom: false,
    type: "link",
    parentId: "f_tools",
  },
  {
    id: "t6",
    title: "سامانه همتا (رجیستری گوشی تلفن همراه)",
    url: "https://hamta.ntsw.ir",
    isCustom: false,
    type: "link",
    parentId: "f_tools",
  },
  {
    id: "t7",
    title: "ابزار برش و اصلاح عکس پرسنلی بیفانکی",
    url: "https://www.befunky.com/create/crop-image/",
    isCustom: false,
    type: "link",
    parentId: "f_tools",
  },
];

const BookmarkGrid: React.FC = () => {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => {
    const saved = localStorage.getItem("bookmarks_v5");
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch (e) {
        console.error("Error parsing bookmarks:", e);
      }
    }
    return INITIAL_BOOKMARKS;
  });
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [targetId, setTargetId] = useState<string | null>(null);

  useEffect(() => {
    const handleOutsideClick = () => {
      setMenuOpenId(null);
    };
    window.addEventListener("click", handleOutsideClick);
    return () => {
      window.removeEventListener("click", handleOutsideClick);
    };
  }, []);

  const [formData, setFormData] = useState({
    title: "",
    url: "",
    icon: "",
    type: "link" as "link" | "folder",
  });
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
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
    localStorage.setItem("bookmark_clicks_v2", JSON.stringify(updated));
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

  useEffect(() => {
    localStorage.setItem("bookmarks_v5", JSON.stringify(bookmarks));
  }, [bookmarks]);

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
    setFormData({ title: "", url: "", icon: "", type: "link" });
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
    if (!formData.title) return;
    if (formData.type === "link" && !formData.url) return;

    let finalUrl = formData.url;
    if (formData.type === "link" && finalUrl && !finalUrl.startsWith("http")) {
      finalUrl = `https://${finalUrl}`;
    }

    if (editMode && targetId) {
      setBookmarks(
        bookmarks.map((b) =>
          b.id === targetId
            ? {
                ...b,
                title: formData.title,
                url: finalUrl,
                icon: formData.icon,
                type: formData.type,
              }
            : b,
        ),
      );
    } else {
      const nb: Bookmark = {
        id: Date.now().toString(),
        title: formData.title,
        url: formData.type === "link" ? finalUrl : undefined,
        icon: formData.icon,
        isCustom: true,
        type: formData.type,
        parentId: searchQuery ? null : currentFolderId, // If adding while searching, add to root
      };
      setBookmarks([...bookmarks, nb]);
    }
    setShowModal(false);
  };

  const removeBookmark = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("آیا از حذف این مورد مطمئن هستید؟")) {
      const idsToDelete = new Set([id]);
      const findChildren = (parentId: string) => {
        bookmarks.forEach((b) => {
          if (b.parentId === parentId) {
            idsToDelete.add(b.id);
            if (b.type === "folder") findChildren(b.id);
          }
        });
      };
      findChildren(id);
      setBookmarks(bookmarks.filter((b) => !idsToDelete.has(b.id)));
    }
  };

  const handleDragStart = (index: number) => {
    // Dragging disabled while searching
    if (searchQuery) return;
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (searchQuery || draggedIndex === null || draggedIndex === index) return;

    const visibleBookmarks = [...displayedBookmarks];
    const item = visibleBookmarks.splice(draggedIndex, 1)[0];
    visibleBookmarks.splice(index, 0, item);

    // We need to merge the reordered visible items back into the main bookmarks array
    // This logic assumes we are just reordering within the same folder
    const otherBookmarks = bookmarks.filter(
      (b) => b.parentId !== currentFolderId,
    );
    setBookmarks([...otherBookmarks, ...visibleBookmarks]);
    setDraggedIndex(index);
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

  const FaviconWithFallback = ({
    url,
    title,
  }: {
    url: string;
    title: string;
  }) => {
    const [faviconUrl, setFaviconUrl] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    // Get elegant initial for bookmark (first Persian or English letter)
    const getInitials = (t: string) => {
      const clean = t.trim();
      if (!clean) return "ن";
      return clean.charAt(0).toUpperCase();
    };

    const firstLetter = getInitials(title);

    useEffect(() => {
      let isMounted = true;
      try {
        const urlObj = new URL(url);
        const domain = urlObj.hostname.toLowerCase();
        
        // Skip problematic or local Iranian domains to prevent red browser console errors
        const isProblematic = 
          domain.endsWith('.ir') || 
          domain.includes('gov.ir') || 
          domain.includes('medu.ir') || 
          domain.includes('epolice.ir') || 
          domain.includes('divan-edalat.ir') || 
          domain.includes('post.ir') || 
          domain.includes('tinypng.com') ||
          domain.includes('sabteahval.ir');

        if (isProblematic) {
          if (isMounted) {
            setFailed(true);
          }
          return;
        }

        const directUrl = `https://${domain}/favicon.ico`;

        // Create a quiet image object to probe direct favicon availability
        const img = new Image();
        img.onload = () => {
          if (isMounted) {
            setFaviconUrl(directUrl);
          }
        };
        img.onerror = () => {
          if (!isMounted) return;
          // If direct favicon fails, try Google s2 API as a secondary direct fallback
          const googleUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
          const gImg = new Image();
          gImg.onload = () => {
            if (isMounted) {
              // Google s2 returns a 16x16 default grey globe icon when a site doesn't have a favicon.
              // If width <= 16, it is likely the default fallback, so we prefer our superior custom vector badge.
              if (gImg.width <= 16 && gImg.height <= 16) {
                setFailed(true);
              } else {
                setFaviconUrl(googleUrl);
              }
            }
          };
          gImg.onerror = () => {
            if (isMounted) {
              setFailed(true);
            }
          };
          gImg.src = googleUrl;
        };
        img.src = directUrl;
      } catch (err) {
        if (isMounted) {
          setFailed(true);
        }
      }

      return () => {
        isMounted = false;
      };
    }, [url]);

    // Beautiful theme-matching gradient style (using active system CSS variables)
    const themeGradientStyle = {
      background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-secondary, var(--primary)) 100%)'
    };

    if (faviconUrl && !failed) {
      return (
        <img
          src={faviconUrl}
          className="w-8 h-8 object-contain rounded-xl p-[2px] border border-white/10 bg-slate-900/40 transform hover:scale-105 transition-transform duration-300"
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      );
    }

    // Simpler, beautiful high-fidelity vector badge matching the active theme accent
    return (
      <div 
        className="relative w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black text-white shadow-lg shadow-primary/20 select-none shrink-0 transform hover:scale-105 transition-transform duration-300 overflow-hidden"
        style={themeGradientStyle}
      >
        {/* Soft diagonal sheen for modern touch */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25 pointer-events-none"></div>
        <span className="relative drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]">{firstLetter}</span>
      </div>
    );
  };

  const renderIcon = (b: Bookmark) => {
    if (b.type === "folder") {
      return (
        <Folder size={28} className="text-yellow-400 fill-yellow-400/20" />
      );
    }

    if (b.icon) {
      if (isEmoji(b.icon)) return <span className="text-2xl">{b.icon}</span>;
      if (b.icon.startsWith("data:image") || b.icon.startsWith("http")) {
        return (
          <img
            src={b.icon}
            alt={b.title}
            className="w-full h-full object-cover rounded-lg"
          />
        );
      }
    }

    return <FaviconWithFallback url={b.url!} title={b.title} />;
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
            className="hover:text-primary flex items-center gap-1"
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
          {displayedBookmarks.map((b, index) => (
            <div
              key={b.id}
              draggable={!searchQuery}
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={() => setDraggedIndex(null)}
              onClick={() => {
                if (b.type === "folder") {
                  enterFolder(b.id);
                } else {
                  recordClick(b.id);
                  window.open(b.url, "_blank");
                }
              }}
              className={`group relative flex flex-col items-center justify-center p-2.5 bg-surface hover:bg-card-hover rounded-2xl border border-border transition-all transform hover:-translate-y-0.5 shadow-theme-sm text-center cursor-pointer min-h-[78px] ${draggedIndex === index ? "opacity-30 scale-95" : "opacity-100"} ${menuOpenId === b.id ? "z-[60]" : "z-10 hover:z-20"}`}
            >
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

              <div className="w-9 h-9 mb-1.5 flex items-center justify-center">
                {renderIcon(b)}
              </div>
              <span
                className="text-[9.5px] md:text-[10px] font-bold truncate w-full px-1.5 leading-normal opacity-90 group-hover:opacity-100 text-text-primary transition-opacity"
                title={b.title}
              >
                {b.title}
              </span>
              {b.type === "folder" && (
                <span className="absolute bottom-1 right-1.5 text-[8px] text-text-muted opacity-50 flex items-center gap-0.5">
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
          ))}

          {/* Add Button */}
          <button
            onClick={openAdd}
            className="flex flex-col items-center justify-center p-2 border-2 border-dashed border-white/10 rounded-2xl hover:border-white/20 hover:bg-white/5 transition-all min-h-[78px] gap-1 group"
          >
            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Plus size={16} className="opacity-50 group-hover:opacity-100" />
            </div>
            <span className="text-[9px] opacity-50 font-bold group-hover:opacity-100 font-black">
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
    </div>
  );
};

export default BookmarkGrid;
