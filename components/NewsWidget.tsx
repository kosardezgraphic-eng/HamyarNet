import React, { useEffect, useState } from "react";
import { Newspaper, ExternalLink, RefreshCw, Loader2, Sparkles, Globe2, TrendingUp, Cpu, Landmark } from "lucide-react";
import { getResilientApiUrl, safeFetch } from "../utils/resilientApi";

interface NewsItem {
  title: string;
  description: string;
  link: string;
  pubDate: string;
}

const FALLBACK_NEWS: NewsItem[] = [
  {
    title: "تهران در آستانه تابستان؛ افزایش دما در روزهای آینده",
    description: "بر اساس آخرین نقشه‌های پیش‌بینی هواشناسی، دمای پایتخت و شهرهای مرکزی در روزهای آینده چند درجه افزایش خواهد یافت.",
    link: "https://www.khabaronline.ir/",
    pubDate: new Date().toISOString()
  },
  {
    title: "توسعه ابزارهای هوش مصنوعی فارسی در سرویس‌های وب روزمره",
    description: "نسل جدید دستیارهای هوشمند مرورگر با قابلیت خلاصه‌سازی اخبار، جست‌وجوی هوشمند و ترجمه فوری در دسترس کاربران قرار گرفت.",
    link: "https://www.isna.ir/",
    pubDate: new Date(Date.now() - 3600 * 1000 * 3).toISOString()
  },
  {
    title: "گزارش فناوری: مرورگرهای سبک و شخصی‌سازی صفحه شروع کاربران",
    description: "کاربران اینترنت بیش از پیش به صفحات شروع سریع و خلوت برای دسترسی متمرکز به ابزارها و وب‌سایت‌های پرکاربرد علاقه نشان می‌دهند.",
    link: "https://www.irna.ir/",
    pubDate: new Date(Date.now() - 3600 * 1000 * 8).toISOString()
  }
];

export default function NewsWidget() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("همه");

  useEffect(() => {
    loadNews();
  }, []);

  async function loadNews(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    let fetchedData: NewsItem[] = [];

    try {
      const cached = localStorage.getItem("cafenet_cached_announcements_v2");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          fetchedData = parsed;
          setNews(fetchedData);
          if (!isRefresh) setLoading(false);
        }
      }
    } catch {}

    let isBlocked = false;
    try {
      isBlocked = localStorage.getItem('cafenet_backend_blocked') === 'true';
    } catch {}

    if (!isBlocked) {
      try {
        const response = await safeFetch(getResilientApiUrl("/api/announcements"));
        if (response.ok) {
          const freshData = await response.json();
          if (Array.isArray(freshData) && freshData.length > 0) {
            fetchedData = freshData;
            try {
              localStorage.setItem("cafenet_cached_announcements_v2", JSON.stringify(freshData));
            } catch {}
          }
        }
      } catch {}
    }

    if (!fetchedData || fetchedData.length === 0) {
      fetchedData = FALLBACK_NEWS;
    }

    setNews(fetchedData);
    setLoading(false);
    setRefreshing(false);
  }

  const getCategoryIcon = (title: string) => {
    if (title.includes("فناوری") || title.includes("هوش مصنوعی") || title.includes("اینترنت")) {
      return <Cpu size={13} className="text-indigo-500" />;
    }
    if (title.includes("اقتصاد") || title.includes("بازار") || title.includes("قیمت")) {
      return <TrendingUp size={13} className="text-emerald-500" />;
    }
    if (title.includes("تهران") || title.includes("ایران") || title.includes("دما")) {
      return <Globe2 size={13} className="text-sky-500" />;
    }
    return <Landmark size={13} className="text-blue-500" />;
  };

  const quickCategories = ["همه", "تهران", "فناوری", "اقتصاد", "مسکن", "یارانه"];

  const filteredNews =
    activeCategory === "همه"
      ? news
      : news.filter(
          (item) =>
            item.title?.includes(activeCategory) ||
            item.description?.includes(activeCategory)
        );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-700 dark:text-slate-200" dir="rtl">
        <Loader2 size={30} className="animate-spin text-indigo-600 dark:text-indigo-400" />
        <p className="text-sm font-bold">در حال دریافت آخرین اخبار...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 h-full font-[Vazirmatn] text-slate-900 dark:text-white" dir="rtl">
      <div className="flex justify-between items-center border-b border-slate-200 dark:border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-sky-400">
            <Newspaper size={20} />
          </div>
          <div>
            <h3 className="font-black text-base">اخبار منتخب</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">تازه‌ترین خبرهای روز از خبرگزاری‌های رسمی</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadNews(true)}
          disabled={refreshing}
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-white transition-all cursor-pointer disabled:opacity-40"
          title="بروزرسانی اخبار"
        >
          <RefreshCw size={15} className={refreshing ? "animate-spin text-indigo-500" : ""} />
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar shrink-0">
        {quickCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeCategory === cat
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                : "bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-1">
        {filteredNews.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500 dark:text-slate-400">
            <Sparkles size={24} className="text-amber-500 mb-2" />
            <p className="text-sm font-bold">خبری در این دسته‌بندی یافت نشد.</p>
          </div>
        ) : (
          filteredNews.map((item, idx) => (
            <a
              key={idx}
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="group block p-3.5 rounded-2xl bg-slate-50/90 hover:bg-white dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10 transition-all no-underline"
            >
              <div className="flex justify-between items-center text-[11px] mb-1.5 text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5 font-bold">
                  {getCategoryIcon(item.title)}
                  <span>خبرگزاری</span>
                </span>
                {item.pubDate && (
                  <span className="tabular-nums">
                    {new Date(item.pubDate).toLocaleString("fa-IR", {
                      hour: "2-digit",
                      minute: "2-digit",
                      day: "2-digit",
                      month: "2-digit",
                    })}
                  </span>
                )}
              </div>

              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-extrabold leading-relaxed text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                  {item.title}
                </h4>
                <ExternalLink size={14} className="shrink-0 mt-1 text-slate-400 group-hover:text-indigo-500 transition-colors" />
              </div>

              {item.description && (
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2">
                  {item.description}
                </p>
              )}
            </a>
          ))
        )}
      </div>
    </div>
  );
}
