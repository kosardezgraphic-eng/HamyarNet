import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  Globe,
  History,
  MessageSquareText,
  Mic,
  Newspaper,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import SimpleWeatherWidget from './SimpleWeatherWidget';
import SiteFavicon from './SiteFavicon';
import { toJalali, toPersianDigits } from '../utils/jalali';
import { getResilientApiUrl, safeFetch } from '../utils/resilientApi';
import {
  FrequentSiteEntry,
  getFrequentSites,
  removeFrequentSite,
  trackSiteVisit,
} from '../utils/frequentSites';
import { GoogleGLogo, GoogleLensLogo } from './BrandIcons';

export interface PersonalQuickBookmark {
  id: string;
  title: string;
  url: string;
}

export interface FeaturedNewsItem {
  title: string;
  description: string;
  link: string;
  pubDate?: string;
}

const BOOKMARK_STORAGE_KEY = 'hamyarnet_personal_bookmarks_v1';
const SEARCH_HISTORY_KEY = 'search_history';

const DEFAULT_PERSONAL_BOOKMARKS: PersonalQuickBookmark[] = [
  { id: 'def-blog', title: 'ویرگول', url: 'https://virgool.io' },
  { id: 'def-panel', title: 'دولت من', url: 'https://my.gov.ir' },
  { id: 'def-shop', title: 'دیجی‌کالا', url: 'https://www.digikala.com' },
];

const readBookmarks = (): PersonalQuickBookmark[] => {
  try {
    const saved = localStorage.getItem(BOOKMARK_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_PERSONAL_BOOKMARKS;
};

interface HomeDashboardProps {
  onOpenSites: () => void;
  onOpenAIHub: () => void;
  onOpenAIChat: () => void;
  onOpenNewsModal: () => void;
  onOpenLens: () => void;
}

const POPULAR_SITES = [
  { id: 'news', title: 'خبرها', url: 'https://www.khabaronline.ir', isNewsAction: true },
  { id: 'balad', title: 'بلد', url: 'https://balad.ir' },
  { id: 'tapsi', title: 'تپسی', url: 'https://tapsi.ir' },
  { id: 'snapp', title: 'اسنپ', url: 'https://snapp.ir' },
  { id: 'aparat', title: 'آپارات', url: 'https://www.aparat.com' },
  { id: 'divar', title: 'دیوار', url: 'https://divar.ir' },
  { id: 'torob', title: 'ترب', url: 'https://torob.com' },
  { id: 'digikala', title: 'دیجی‌کالا', url: 'https://www.digikala.com' },
];

const AI_ASSISTANTS = [
  { title: 'ChatGPT', url: 'https://chatgpt.com' },
  { title: 'Gemini', url: 'https://gemini.google.com' },
  { title: 'Copilot', url: 'https://copilot.microsoft.com' },
  { title: 'DeepSeek', url: 'https://chat.deepseek.com' },
];

const FALLBACK_NEWS_ITEMS: FeaturedNewsItem[] = [
  {
    title: 'تهران در آستانه تابستان؛ افزایش دما در روزهای آینده',
    description:
      'بر اساس آخرین نقشه‌های هواشناسی، دمای پایتخت و شهرهای مرکزی در روزهای پیش‌رو روند افزایشی خواهد داشت.',
    link: 'https://www.khabaronline.ir/',
  },
  {
    title: 'گزارش لحظه‌ای بازار ارز، طلا و شاخص کل بورس در معاملات امروز',
    description:
      'نوسانات بازار طلا و ارز همراه با تازه‌ترین تغییرات شاخص کل بورس تهران را در بخش بازارها پیگیری کنید.',
    link: 'https://www.tgju.org/',
  },
  {
    title: 'توسعه خدمات غیرحضوری پنجره ملی خدمات دولت هوشمند',
    description:
      'امکان استعلام سوابق بیمه‌ای، اسناد و دریافت گواهی‌های الکترونیکی به‌صورت یکپارچه و آنلاین فراهم شده است.',
    link: 'https://my.gov.ir/',
  },
  {
    title: 'به‌روزرسانی ابزارهای هوش مصنوعی برای خلاصه‌سازی و تحلیل اسناد فارسی',
    description:
      'با نسخه جدید دستیار جمنای در همیارنت می‌توانید تصاویر و فایل‌های متنی و PDF خود را سریع تحلیل کنید.',
    link: 'https://gemini.google.com/',
  },
];

const HomeDashboard: React.FC<HomeDashboardProps> = ({
  onOpenSites,
  onOpenAIHub,
  onOpenAIChat,
  onOpenNewsModal,
  onOpenLens,
}) => {
  const [now, setNow] = useState(new Date());
  const [bookmarks, setBookmarks] = useState<PersonalQuickBookmark[]>(readBookmarks);
  const [showAdd, setShowAdd] = useState(false);
  const [bmTitle, setBmTitle] = useState('');
  const [bmUrl, setBmUrl] = useState('');

  // 5-second auto-advancing news slideshow
  const [newsList, setNewsList] = useState<FeaturedNewsItem[]>(FALLBACK_NEWS_ITEMS);
  const [newsIndex, setNewsIndex] = useState(0);
  const [isNewsPaused, setIsNewsPaused] = useState(false);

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
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const syncFrequent = () => setFrequentSites(getFrequentSites());
    window.addEventListener('frequent_sites_updated', syncFrequent);
    return () => window.removeEventListener('frequent_sites_updated', syncFrequent);
  }, []);

  // Load featured news quietly without breaking UI offline
  useEffect(() => {
    let active = true;
    const loadTopNews = async () => {
      try {
        const cached = localStorage.getItem('cafenet_cached_announcements_v2');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0 && active) {
            setNewsList(parsed.slice(0, 8));
          }
        }
      } catch {}

      try {
        const isBlocked = localStorage.getItem('cafenet_backend_blocked') === 'true';
        if (!isBlocked) {
          const res = await safeFetch(getResilientApiUrl('/api/announcements'));
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0 && active) {
              setNewsList(data.slice(0, 8));
              localStorage.setItem('cafenet_cached_announcements_v2', JSON.stringify(data));
            }
          }
        }
      } catch {}
    };
    loadTopNews();
    return () => {
      active = false;
    };
  }, []);

  // Auto-advance featured news every 5 seconds unless hovered
  useEffect(() => {
    if (isNewsPaused || newsList.length <= 1) return;
    const interval = window.setInterval(() => {
      setNewsIndex((prev) => (prev + 1) % newsList.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [isNewsPaused, newsList.length]);

  useEffect(() => {
    if (newsIndex >= newsList.length) {
      setNewsIndex(0);
    }
  }, [newsList.length, newsIndex]);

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

  const jalali = toJalali(now);
  const formattedJalaliDate = `${jalali.dayOfWeek} ${toPersianDigits(jalali.jd)} ${jalali.monthName} ${toPersianDigits(jalali.jy)}`;
  const hours = toPersianDigits(String(now.getHours()).padStart(2, '0'));
  const minutes = toPersianDigits(String(now.getMinutes()).padStart(2, '0'));

  const saveBookmarks = (next: PersonalQuickBookmark[]) => {
    setBookmarks(next);
    localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
  };

  const handleAddBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    let normalized = bmUrl.trim();
    if (!normalized || !bmTitle.trim()) return;
    if (!/^https?:\/\//i.test(normalized)) normalized = 'https://' + normalized;
    try {
      const parsed = new URL(normalized);
      saveBookmarks([
        { id: 'bm-' + Date.now(), title: bmTitle.trim(), url: parsed.href },
        ...bookmarks,
      ]);
      setBmTitle('');
      setBmUrl('');
      setShowAdd(false);
    } catch {}
  };

  const handleDeleteBookmark = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = bookmarks.filter((b) => b.id !== id);
    saveBookmarks(next);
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

  const currentNews = newsList[newsIndex] || FALLBACK_NEWS_ITEMS[0];
  const hasDropdownContent =
    searchTerm.trim().length === 0
      ? frequentSites.length > 0 || searchHistory.length > 0
      : matchingFrequentSites.length > 0 || suggestions.length > 0;

  return (
    <div className="w-full max-w-[1260px] mx-auto flex flex-col items-center justify-between gap-3.5 md:gap-4" dir="rtl">
      {/* Centered Hero Stack: Date + Clock + Weather Pill + Glowing Search Bar */}
      <div className="w-full flex flex-col items-center text-center gap-2 -mt-1 md:-mt-4">
        <p className="text-xs md:text-[13px] font-bold text-[#1e2952] dark:text-slate-200 tracking-tight drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] dark:drop-shadow-none">
          {formattedJalaliDate}
        </p>

        <div className="flex items-center justify-center gap-2.5 text-[#172144] dark:text-white select-none">
          <span className="text-4xl md:text-[42px] font-black leading-none tracking-tight tabular-nums">
            {hours}:{minutes}
          </span>
          <Clock size={26} strokeWidth={2.2} className="text-[#1f2c5c] dark:text-indigo-300 mt-0.5" />
        </div>

        <div className="mt-0.5">
          <SimpleWeatherWidget compactPill />
        </div>

        {/* Google Search Pill Bar */}
        <div className="w-full max-w-[740px] mt-1.5 relative z-40" ref={searchWrapRef}>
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
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setSearchTerm(item);
                              executeSearch(item);
                            }}
                            className="w-full px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 text-right cursor-pointer"
                          >
                            <Clock size={12} className="text-slate-400 shrink-0" />
                            <span className="truncate">{item}</span>
                          </button>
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

      {/* Bento Grid: Row 1 (Popular Sites 8 cols + My Bookmarks 4 cols) */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Card 1: Popular Sites with REAL website favicons */}
        <section className="lg:col-span-8 rounded-[26px] p-4 md:p-5 bg-white/70 dark:bg-slate-900/72 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-[0_14px_38px_rgba(31,41,82,0.12)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="flex items-center gap-2 text-sm md:text-[15px] font-black text-[#172144] dark:text-white">
              <Flame size={18} className="text-orange-500 fill-orange-500/80" />
              <span>سایت‌های پرطرفدار</span>
            </h2>
            <button
              type="button"
              onClick={onOpenSites}
              className="flex items-center gap-1 text-xs font-bold text-[#2b3b6e] dark:text-indigo-300 hover:text-indigo-600 dark:hover:text-white transition-colors cursor-pointer"
            >
              <span>مشاهده همه</span>
              <ChevronLeft size={15} />
            </button>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
            {POPULAR_SITES.map((site) => {
              if (site.isNewsAction) {
                return (
                  <button
                    key={site.id}
                    type="button"
                    onClick={() => {
                      setFrequentSites(trackSiteVisit(site.title, site.url));
                      onOpenNewsModal();
                    }}
                    className="group flex flex-col items-center justify-center gap-2 py-3 px-1.5 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white/90 dark:border-white/10 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform overflow-hidden">
                      <SiteFavicon
                        url={site.url}
                        title={site.title}
                        className="w-8 h-8 rounded-lg object-contain"
                        fallbackClassName="w-8 h-8 rounded-lg text-xs font-black text-white"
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
                  className="group flex flex-col items-center justify-center gap-2 py-3 px-1.5 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white/90 dark:border-white/10 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all no-underline"
                >
                  <div className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform overflow-hidden">
                    <SiteFavicon
                      url={site.url}
                      title={site.title}
                      className="w-8 h-8 rounded-lg object-contain"
                      fallbackClassName="w-8 h-8 rounded-lg text-xs font-black text-white"
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full">
                    {site.title}
                  </span>
                </a>
              );
            })}
          </div>
        </section>

        {/* Card 2: My Bookmarks with REAL website favicons */}
        <section className="lg:col-span-4 rounded-[26px] p-4 md:p-5 bg-white/70 dark:bg-slate-900/72 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-[0_14px_38px_rgba(31,41,82,0.12)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="flex items-center gap-2 text-sm md:text-[15px] font-black text-[#172144] dark:text-white">
              <Star size={18} className="text-amber-400 fill-amber-400" />
              <span>بوکمارک‌های من</span>
            </h2>
            {bookmarks.length > 3 && (
              <button
                type="button"
                onClick={onOpenSites}
                className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
              >
                مدیریت ({toPersianDigits(bookmarks.length)})
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2.5 flex-1">
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl border-2 border-dashed border-slate-400/55 dark:border-white/25 bg-white/40 hover:bg-white/75 dark:bg-white/5 dark:hover:bg-white/10 text-[#1e2952] dark:text-slate-200 transition-all cursor-pointer min-h-[86px]"
            >
              <Plus size={20} strokeWidth={2.2} />
              <span className="text-[11px] font-bold">افزودن</span>
            </button>

            {bookmarks.slice(0, 3).map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setFrequentSites(trackSiteVisit(item.title, item.url))}
                className="group relative flex flex-col items-center justify-center gap-2 py-3 px-1.5 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white/90 dark:border-white/10 shadow-sm hover:-translate-y-0.5 transition-all no-underline min-h-[86px]"
                title={item.title}
              >
                <button
                  type="button"
                  onClick={(e) => handleDeleteBookmark(item.id, e)}
                  aria-label="حذف بوکمارک"
                  className="absolute top-1.5 left-1.5 p-1 rounded-full bg-rose-500/10 text-rose-500 opacity-0 group-hover:opacity-100 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                >
                  <Trash2 size={11} />
                </button>
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1 overflow-hidden">
                  <SiteFavicon
                    url={item.url}
                    title={item.title}
                    className="w-8 h-8 rounded-lg object-contain"
                    fallbackClassName="w-8 h-8 rounded-lg text-xs font-black text-white"
                  />
                </div>
                <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full">
                  {item.title}
                </span>
              </a>
            ))}
          </div>
        </section>
      </div>

      {/* Bento Grid: Row 2 (Featured News 5s Slider 4 cols + AI Hero Promo 4 cols + AI Assistants 4 cols) */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Right Card: Featured News (5-second auto slideshow keeping exact card geometry) */}
        <section
          onMouseEnter={() => setIsNewsPaused(true)}
          onMouseLeave={() => setIsNewsPaused(false)}
          className="lg:col-span-4 rounded-[26px] p-4 md:p-5 bg-white/70 dark:bg-slate-900/72 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-[0_14px_38px_rgba(31,41,82,0.12)] flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="flex items-center gap-2 text-sm md:text-[15px] font-black text-[#172144] dark:text-white">
              <Newspaper size={18} className="text-blue-600 dark:text-sky-400" />
              <span>اخبار منتخب</span>
            </h2>
            <div className="flex items-center gap-2">
              {newsList.length > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setNewsIndex((prev) => (prev - 1 + newsList.length) % newsList.length)
                    }
                    aria-label="خبر قبلی"
                    className="p-1 rounded-full hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer transition-colors"
                  >
                    <ChevronRight size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewsIndex((prev) => (prev + 1) % newsList.length)}
                    aria-label="خبر بعدی"
                    className="p-1 rounded-full hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 cursor-pointer transition-colors"
                  >
                    <ChevronLeft size={14} />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={onOpenNewsModal}
                className="text-xs font-extrabold text-blue-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                مشاهده همه
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onOpenNewsModal}
              className="flex-1 text-right text-xs md:text-[13px] font-extrabold leading-relaxed text-[#172144] dark:text-slate-100 hover:text-blue-700 dark:hover:text-sky-300 transition-colors line-clamp-3 cursor-pointer"
            >
              {currentNews.title}
            </button>

            <button
              type="button"
              onClick={onOpenNewsModal}
              className="w-[148px] h-[88px] shrink-0 rounded-2xl overflow-hidden border border-white/80 dark:border-white/15 shadow-sm group cursor-pointer"
              title="خواندن خبر"
            >
              <img
                src="/assets/images/tehran_news_thumb.jpg"
                alt={currentNews.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </button>
          </div>

          {newsList.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 mt-2.5">
              {newsList.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setNewsIndex(idx)}
                  aria-label={`اسلاید ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === newsIndex
                      ? 'w-5 bg-blue-600 dark:bg-sky-400'
                      : 'w-1.5 bg-slate-300/90 dark:bg-white/25 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          )}
        </section>

        {/* Center Card: HamyarNet AI Hero Promo */}
        <section className="lg:col-span-4 rounded-[26px] p-4 md:p-5 bg-gradient-to-br from-[#c4ceff]/90 via-[#d8cbff]/88 to-[#e6d8ff]/90 dark:from-indigo-950/85 dark:via-purple-950/80 dark:to-slate-900/90 backdrop-blur-2xl border border-white/85 dark:border-indigo-400/25 shadow-[0_14px_38px_rgba(79,70,229,0.18)] flex items-center justify-between gap-3 overflow-hidden relative">
          <div className="flex flex-col items-start justify-center gap-3 z-10 pr-1">
            <h2 className="text-[15px] md:text-[17px] font-black leading-snug text-[#172144] dark:text-white">
              با همیارنت،
              <br />
              هوشمندتر جست‌وجو کن!
            </h2>
            <button
              type="button"
              onClick={onOpenAIChat}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-extrabold shadow-lg shadow-indigo-600/30 hover:scale-[1.03] active:scale-95 transition-all cursor-pointer"
            >
              <MessageSquareText size={15} />
              <span>شروع گفت‌وگو</span>
            </button>
          </div>

          <div className="w-[116px] h-[116px] md:w-[126px] md:h-[126px] shrink-0 rounded-2xl overflow-hidden relative flex items-center justify-center -ml-1">
            <img
              src="/assets/images/hamyar_robot_mascot.jpg"
              alt="دستیار هوشمند همیارنت"
              className="w-full h-full object-cover rounded-2xl shadow-md"
            />
          </div>
        </section>

        {/* Left Card: AI Assistants with REAL website logos */}
        <section className="lg:col-span-4 rounded-[26px] p-4 md:p-5 bg-white/70 dark:bg-slate-900/72 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-[0_14px_38px_rgba(31,41,82,0.12)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="flex items-center gap-2 text-sm md:text-[15px] font-black text-[#172144] dark:text-white">
              <Sparkles size={18} className="text-violet-600 dark:text-violet-400" />
              <span>دستیارای هوش مصنوعی</span>
            </h2>
            <button
              type="button"
              onClick={onOpenAIHub}
              className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              <span>مشاهده همه</span>
              <ChevronLeft size={15} />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {AI_ASSISTANTS.map((ai) => (
              <a
                key={ai.title}
                href={ai.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setFrequentSites(trackSiteVisit(ai.title, ai.url))}
                className="group flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-2xl bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 border border-white/90 dark:border-white/10 shadow-sm hover:-translate-y-0.5 transition-all no-underline"
              >
                <div className="w-11 h-11 rounded-full bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform overflow-hidden">
                  <SiteFavicon
                    url={ai.url}
                    title={ai.title}
                    className="w-8 h-8 rounded-lg object-contain"
                    fallbackClassName="w-8 h-8 rounded-lg text-xs font-black text-white"
                  />
                </div>
                <span className="text-[11px] font-bold text-[#1e2952] dark:text-slate-100 truncate max-w-full">
                  {ai.title}
                </span>
              </a>
            ))}
          </div>
        </section>
      </div>

      {/* Quick Add Bookmark Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-[900] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-md"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAdd(false);
          }}
        >
          <form
            onSubmit={handleAddBookmark}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 p-6 shadow-2xl space-y-4 text-right text-slate-900 dark:text-white relative"
          >
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="absolute top-4 left-4 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300">
                <BookmarkPlus size={20} />
              </div>
              <div>
                <h3 className="text-base font-black">افزودن بوکمارک شخصی</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  سایت دلخواه خود را برای دسترسی سریع اضافه کنید.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                عنوان سایت
              </label>
              <input
                type="text"
                value={bmTitle}
                onChange={(e) => setBmTitle(e.target.value)}
                placeholder="مثلاً: ایمیل من"
                className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                required
                autoFocus
              />
            </div>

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

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black shadow-lg shadow-indigo-600/25 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <span>ذخیره بوکمارک</span>
              <ExternalLink size={14} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default HomeDashboard;
