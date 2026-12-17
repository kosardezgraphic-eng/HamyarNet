import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Loader2,
  Newspaper,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { DEFAULT_CLOUDFLARE_WORKER_URL } from '../utils/resilientApi';
import { toPersianDigits } from '../utils/jalali';
import SiteFavicon from './SiteFavicon';

export interface IranNewsArticle {
  title: string;
  description: string;
  link: string;
  pubDate: string;
  imageUrl?: string;
  source: string;
  sourceKey: string;
  sourceUrl?: string;
  category?: string;
}

export interface IranNewsSourceMeta {
  key: string;
  name: string;
  siteUrl: string;
  count: number;
}

const CACHE_KEY = 'hamyarnet_iran_news_v1';

const DEFAULT_SOURCES: IranNewsSourceMeta[] = [
  { key: 'isna', name: 'ایسنا', siteUrl: 'https://www.isna.ir', count: 0 },
  { key: 'mehr', name: 'خبرگزاری مهر', siteUrl: 'https://www.mehrnews.com', count: 0 },
  { key: 'khabaronline', name: 'خبرآنلاین', siteUrl: 'https://www.khabaronline.ir', count: 0 },
  { key: 'tabnak', name: 'تابناک', siteUrl: 'https://www.tabnak.ir', count: 0 },
  { key: 'yjc', name: 'باشگاه خبرنگاران جوان', siteUrl: 'https://www.yjc.ir', count: 0 },
  { key: 'asriran', name: 'عصر ایران', siteUrl: 'https://www.asriran.com', count: 0 },
  { key: 'tasnim', name: 'خبرگزاری تسنیم', siteUrl: 'https://www.tasnimnews.com', count: 0 },
];

const TOPICS = [
  'همه',
  'سیاسی',
  'اقتصادی',
  'اجتماعی',
  'علم و فناوری',
  'حوادث و استان‌ها',
  'ورزشی',
  'فرهنگی',
  'بین‌الملل',
];

const formatRelativePersianTime = (isoDate: string): string => {
  try {
    const date = new Date(isoDate);
    const diffMs = Date.now() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins >= 0 && mins < 2) return 'هم‌اکنون';
    if (mins >= 2 && mins < 60) return `${toPersianDigits(mins)} دقیقه پیش`;
    const hours = Math.floor(mins / 60);
    if (hours >= 1 && hours < 24) return `${toPersianDigits(hours)} ساعت پیش`;
    return date.toLocaleString('fa-IR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
};

const ArticleImage: React.FC<{
  item: IranNewsArticle;
  className?: string;
  compactFallback?: boolean;
}> = ({ item, className = 'h-44 sm:h-48', compactFallback = false }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [item.imageUrl]);

  if (item.imageUrl && !imgError) {
    return (
      <div className={`relative w-full overflow-hidden bg-slate-200/70 dark:bg-slate-800/80 shrink-0 ${className}`}>
        <img
          src={item.imageUrl}
          alt={item.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent pointer-events-none" />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br from-slate-100 via-indigo-50/70 to-sky-100/70 dark:from-slate-800/90 dark:via-slate-800 dark:to-indigo-950/60 flex flex-col items-center justify-center gap-2 shrink-0 ${
        compactFallback ? 'h-36 sm:h-40' : className
      }`}
    >
      <div className="w-11 h-11 rounded-2xl bg-white/95 dark:bg-slate-900/90 shadow-sm flex items-center justify-center p-2">
        <SiteFavicon
          url={item.sourceUrl || item.link}
          title={item.source}
          className="w-7 h-7 rounded-md object-contain"
          fallbackClassName="w-7 h-7 rounded-md text-xs font-black text-white"
        />
      </div>
      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
        {item.source}
      </span>
    </div>
  );
};

export default function NewsWidget() {
  const [articles, setArticles] = useState<IranNewsArticle[]>([]);
  const [sources, setSources] = useState<IranNewsSourceMeta[]>(DEFAULT_SOURCES);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('همه');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [updatedAt, setUpdatedAt] = useState<string>('');
  const [feedError, setFeedError] = useState<string>('');

  const loadIranNews = async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);

    if (!forceRefresh) {
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          const cachedArticles = Array.isArray(parsed) ? parsed : parsed?.articles;
          if (Array.isArray(cachedArticles) && cachedArticles.length > 0) {
            setArticles(cachedArticles);
            if (Array.isArray(parsed?.sources)) setSources(parsed.sources);
            if (parsed?.updatedAt) setUpdatedAt(parsed.updatedAt);
            setLoading(false);
          }
        }
      } catch {}
    }

    try {
      const endpoint = `${DEFAULT_CLOUDFLARE_WORKER_URL.replace(/\\/$/, '')}/api/iran-news${forceRefresh ? '?refresh=1' : ''}`;
      const response = await fetch(endpoint, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`RSS HTTP ${response.status}`);
      {
        const data = await response.json();
        const nextArticles: IranNewsArticle[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.articles)
          ? data.articles
          : [];

        if (nextArticles.length > 0) {
          setFeedError('');
          setArticles(nextArticles);
          if (Array.isArray(data?.sources)) setSources(data.sources);
          if (data?.updatedAt) setUpdatedAt(data.updatedAt);
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(data));
          } catch {}
        } else {
          setFeedError('در حال حاضر از فیدهای خبری پاسخی دریافت نشد. اتصال ورکر و دسترسی به RSS خبرگزاری‌ها را بررسی کنید.');
        }
      }
    } catch (error) {
      setFeedError('دریافت فیدهای خبری ناموفق بود. اتصال اینترنت یا انتشار نسخه جدید Cloudflare Worker را بررسی کنید.');
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadIranNews(false);
    const timer = window.setInterval(() => loadIranNews(false), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((item) => {
      if (selectedSource !== 'all' && item.sourceKey !== selectedSource) return false;
      if (selectedTopic !== 'همه' && item.category !== selectedTopic) return false;
      if (q) {
        const matchTitle = item.title?.toLowerCase().includes(q);
        const matchDesc = item.description?.toLowerCase().includes(q);
        const matchSource = item.source?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchSource) return false;
      }
      return true;
    });
  }, [articles, selectedSource, selectedTopic, searchQuery]);

  const showSpotlight =
    selectedSource === 'all' &&
    selectedTopic === 'همه' &&
    !searchQuery.trim() &&
    filteredArticles.length > 1;

  const spotlightArticle = showSpotlight ? filteredArticles[0] : null;
  const gridArticles = showSpotlight ? filteredArticles.slice(1) : filteredArticles;

  const activeSources = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of articles) {
      counts[a.sourceKey] = (counts[a.sourceKey] || 0) + 1;
    }
    return sources.map((s) => ({
      ...s,
      count: counts[s.key] ?? s.count ?? 0,
    }));
  }, [articles, sources]);

  if (loading) {
    return (
      <div
        className="flex flex-col items-center justify-center py-20 gap-3 text-slate-700 dark:text-slate-200"
        dir="rtl"
      >
        <Loader2 size={30} className="animate-spin text-indigo-600 dark:text-indigo-400" />
        <p className="text-sm font-bold">در حال دریافت تازه‌ترین اخبار ایران از خبرگزاری‌ها...</p>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-3.5 h-full font-[Vazirmatn] text-slate-900 dark:text-white"
      dir="rtl"
    >
      {/* Top Toolbar: Search + Last Updated + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو در تیتر و متن اخبار ایران..."
            className="w-full pr-10 pl-8 py-2 rounded-xl bg-slate-100/90 dark:bg-white/10 border border-slate-200/80 dark:border-white/15 text-xs font-medium outline-none focus:border-indigo-500 placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="پاک کردن جستجو"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {updatedAt && (
            <span className="hidden sm:inline text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              بروزرسانی: {formatRelativePersianTime(updatedAt)}
            </span>
          )}
          <button
            type="button"
            onClick={() => loadIranNews(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow-sm transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>بروزرسانی خبرها</span>
          </button>
        </div>
      </div>

      {/* Interactive News Agencies Filter Row (awesome-rss-feeds Iran list) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar shrink-0">
        <button
          type="button"
          onClick={() => setSelectedSource('all')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedSource === 'all'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
              : 'bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200'
          }`}
        >
          <span>همه خبرگزاری‌ها</span>
          <span className="opacity-75 tabular-nums">({toPersianDigits(articles.length)})</span>
        </button>

        {activeSources.map((src) => {
          const isActive = selectedSource === src.key;
          return (
            <button
              key={src.key}
              type="button"
              onClick={() => setSelectedSource(src.key)}
              disabled={src.count === 0 && !isActive}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200'
              }`}
            >
              <SiteFavicon
                url={src.siteUrl}
                title={src.name}
                className="w-4 h-4 rounded-sm object-contain shrink-0"
                fallbackClassName="w-4 h-4 rounded-sm text-[9px] font-black text-white shrink-0"
              />
              <span>{src.name}</span>
              {src.count > 0 && (
                <span className={`tabular-nums ${isActive ? 'text-indigo-100' : 'text-slate-400'}`}>
                  {toPersianDigits(src.count)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Interactive Topic Filter Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar shrink-0 border-b border-slate-200/70 dark:border-white/10">
        {TOPICS.map((topic) => {
          const active = selectedTopic === topic;
          return (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopic(topic)}
              className={`px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                active
                  ? 'border-indigo-600 text-indigo-600 dark:border-sky-400 dark:text-sky-400 font-black'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {topic}
            </button>
          );
        })}
      </div>

      {/* Scrollable Articles Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-5 pb-2">
        {filteredArticles.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500 dark:text-slate-400 gap-2.5">
            <Newspaper size={32} className="opacity-50" />
            <p className="text-sm font-bold">{feedError || 'خبری با این فیلتر پیدا نشد.'}</p>
            <button
              type="button"
              onClick={() => {
                setSelectedSource('all');
                setSelectedTopic('همه');
                setSearchQuery('');
              }}
              className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              نمایش همه اخبار ایران
            </button>
          </div>
        ) : (
          <>
            {/* Featured Lead Story */}
            {spotlightArticle && (
              <a
                href={spotlightArticle.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group grid grid-cols-1 lg:grid-cols-12 rounded-[24px] bg-white/90 hover:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.1] border border-slate-200/80 dark:border-white/10 shadow-sm hover:shadow-xl transition-all no-underline overflow-hidden"
              >
                <div className="lg:col-span-5">
                  <ArticleImage item={spotlightArticle} className="h-52 lg:h-full min-h-[210px]" />
                </div>
                <div className="lg:col-span-7 p-5 md:p-6 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-700 dark:text-slate-200">
                        <SiteFavicon
                          url={spotlightArticle.sourceUrl || spotlightArticle.link}
                          title={spotlightArticle.source}
                          className="w-4 h-4 rounded-sm object-contain"
                          fallbackClassName="w-4 h-4 rounded-sm text-[9px]"
                        />
                        {spotlightArticle.source}
                      </span>
                      {spotlightArticle.category && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{spotlightArticle.category}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatRelativePersianTime(spotlightArticle.pubDate)}
                      </span>
                    </div>

                    <h3 className="text-base md:text-xl font-black leading-relaxed text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-sky-300 transition-colors text-balance">
                      {spotlightArticle.title}
                    </h3>

                    {spotlightArticle.description && (
                      <p className="text-xs md:text-sm leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
                        {spotlightArticle.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1.5 text-xs font-extrabold text-indigo-600 dark:text-sky-400 pt-1">
                    <span>مطالعه کامل در {spotlightArticle.source}</span>
                    <ExternalLink size={14} />
                  </div>
                </div>
              </a>
            )}

            {/* Editorial Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {gridArticles.map((item, idx) => (
                <a
                  key={item.link + '-' + idx}
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col rounded-[22px] bg-white/90 hover:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.11] border border-slate-200/80 dark:border-white/10 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all no-underline overflow-hidden"
                >
                  <ArticleImage item={item} className="h-44 sm:h-48" compactFallback />

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      {/* Unboxed clean typographic metadata (no pill clutter) */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-700 dark:text-slate-200">
                          <SiteFavicon
                            url={item.sourceUrl || item.link}
                            title={item.source}
                            className="w-3.5 h-3.5 rounded-sm object-contain"
                            fallbackClassName="w-3.5 h-3.5 rounded-sm text-[8px]"
                          />
                          {item.source}
                        </span>
                        {item.category && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.category}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatRelativePersianTime(item.pubDate)}
                        </span>
                      </div>

                      <h4 className="text-sm font-black leading-relaxed text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-sky-300 transition-colors line-clamp-2">
                        {item.title}
                      </h4>

                      {item.description && (
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-1 text-[11px] font-extrabold text-indigo-600 dark:text-sky-400 pt-1">
                      <span>مشاهده کامل خبر</span>
                      <ExternalLink size={13} />
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
