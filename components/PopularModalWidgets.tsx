import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  Loader2,
  Minus,
  Newspaper,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { toPersianDigits } from '../utils/jalali';
import { getResilientApiUrl, safeFetch } from '../utils/resilientApi';
import type { MarketTickerItem } from './MarketsPage';
import type { IranNewsArticle } from './NewsWidget';

const MARKET_CACHE_KEY = 'hamyarnet_iran_market_cache_v1';
const NEWS_CACHE_KEY = 'hamyarnet_iran_news_v2';

const QUICK_RSS_FEEDS = [
  { key: 'isna', name: 'ایسنا', siteUrl: 'https://www.isna.ir', feedUrl: 'https://www.isna.ir/rss' },
  { key: 'khabaronline', name: 'خبرآنلاین', siteUrl: 'https://www.khabaronline.ir', feedUrl: 'https://www.khabaronline.ir/rss' },
  { key: 'mehr', name: 'مهر', siteUrl: 'https://www.mehrnews.com', feedUrl: 'https://www.mehrnews.com/rss' },
  { key: 'tabnak', name: 'تابناک', siteUrl: 'https://www.tabnak.ir', feedUrl: 'https://www.tabnak.ir/fa/rss/allnews' },
];

const getTickerVisual = (item: MarketTickerItem): { glyph: string; flagCode?: string; tone: string } => {
  const id = `${item.symbol || ''} ${item.name_fa || ''} ${item.name_en || ''}`.toLowerCase();
  if (/btc|bitcoin|بیت.?کوین/.test(id)) return { glyph: '₿', tone: 'bg-amber-500/15 text-amber-600 dark:text-amber-300' };
  if (/eth|ethereum|اتریوم/.test(id)) return { glyph: '◆', tone: 'bg-violet-500/15 text-violet-600 dark:text-violet-300' };
  if (/usdt|tether|تتر/.test(id)) return { glyph: '₮', tone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' };
  if (/coin|سکه|emami/.test(id)) return { glyph: 'س', tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' };
  if (/gold|طلا|گرم/.test(id)) return { glyph: 'ط', tone: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-300' };
  if (/usd|dollar|دلار/.test(id)) return { glyph: '', flagCode: 'us', tone: 'bg-slate-500/10' };
  if (/eur|euro|یورو/.test(id)) return { glyph: '', flagCode: 'eu', tone: 'bg-blue-500/10' };
  if (/gbp|pound|پوند/.test(id)) return { glyph: '', flagCode: 'gb', tone: 'bg-blue-500/10' };
  if (/aed|درهم/.test(id)) return { glyph: '', flagCode: 'ae', tone: 'bg-emerald-500/10' };
  if (/try|لیر/.test(id)) return { glyph: '', flagCode: 'tr', tone: 'bg-rose-500/10' };
  return { glyph: '◈', tone: 'bg-slate-500/10 text-slate-600 dark:text-slate-300' };
};

const formatPrice = (val?: number | null): string => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
  const num = Number(val);
  const formatted = num >= 100
    ? Math.round(num).toLocaleString('en-US')
    : num.toLocaleString('en-US', { maximumFractionDigits: 3 });
  return toPersianDigits(formatted);
};

const getUnit = (currency?: string): string => {
  if (currency === 'IRT') return 'تومان';
  if (currency === 'IRR') return 'ریال';
  if (currency === 'USD') return 'دلار';
  if (currency === 'POINTS') return 'واحد';
  return currency || 'تومان';
};

const formatRelTime = (isoDate: string): string => {
  try {
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins >= 0 && mins < 2) return 'هم‌اکنون';
    if (mins >= 2 && mins < 60) return `${toPersianDigits(mins)} دقیقه پیش`;
    const hours = Math.floor(mins / 60);
    if (hours >= 1 && hours < 24) return `${toPersianDigits(hours)} ساعت پیش`;
    return new Date(isoDate).toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
};

const cleanText = (value: string): string => {
  const doc = new DOMParser().parseFromString(value || '', 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
};

const extractImage = (node: Element, rawDesc: string): string | undefined => {
  const candidates = [
    node.getElementsByTagName('media:content')[0]?.getAttribute('url'),
    node.getElementsByTagName('media:thumbnail')[0]?.getAttribute('url'),
    node.getElementsByTagName('enclosure')[0]?.getAttribute('url'),
  ];
  for (const c of candidates) {
    if (c && /^https?:\/\//i.test(c.trim())) return c.trim();
  }
  const html = new DOMParser().parseFromString(rawDesc || '', 'text/html');
  const src = html.querySelector('img')?.getAttribute('src');
  if (src && /^https?:\/\//i.test(src)) return src;
  return undefined;
};

const parseQuickRss = (xmlText: string, source: typeof QUICK_RSS_FEEDS[number]): IranNewsArticle[] => {
  const xml = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (xml.querySelector('parsererror')) return [];
  const nodes = Array.from(xml.getElementsByTagName('item')).slice(0, 6);
  return nodes
    .map((node) => {
      const title = cleanText(node.getElementsByTagName('title')[0]?.textContent || '');
      const rawDesc = node.getElementsByTagName('description')[0]?.textContent || '';
      const rawLink = node.getElementsByTagName('link')[0]?.textContent || '';
      let link = '';
      try { link = new URL(rawLink.trim(), source.siteUrl).href; } catch {}
      const rawDate = node.getElementsByTagName('pubDate')[0]?.textContent || '';
      const parsed = rawDate ? new Date(rawDate) : new Date();
      return {
        title,
        description: cleanText(rawDesc).slice(0, 180),
        link,
        pubDate: Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString(),
        imageUrl: extractImage(node, rawDesc),
        source: source.name,
        sourceKey: source.key,
        sourceUrl: source.siteUrl,
      };
    })
    .filter((a) => a.title && a.link);
};

const MiniNewsThumb: React.FC<{ article: IranNewsArticle }> = ({ article }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [article.imageUrl]);

  if (article.imageUrl && !failed) {
    return (
      <img
        src={article.imageUrl}
        alt={article.title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-200 dark:bg-slate-800"
      />
    );
  }
  return (
    <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
      <Newspaper size={18} />
    </div>
  );
};

interface PopularModalWidgetsProps {
  onOpenMarketsTab?: () => void;
  onOpenNewsTab: () => void;
  onCloseModal: () => void;
}

const PopularModalWidgets: React.FC<PopularModalWidgetsProps> = ({
  onOpenMarketsTab,
  onOpenNewsTab,
  onCloseModal,
}) => {
  const [tickers, setTickers] = useState<MarketTickerItem[]>([]);
  const [marketLoading, setMarketLoading] = useState(true);
  const [marketRefreshing, setMarketRefreshing] = useState(false);
  const [marketError, setMarketError] = useState('');

  const [articles, setArticles] = useState<IranNewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsRefreshing, setNewsRefreshing] = useState(false);
  const [newsError, setNewsError] = useState('');

  const extractTopTickers = (payload: any): MarketTickerItem[] => {
    const pop: MarketTickerItem[] = Array.isArray(payload?.popular) ? payload.popular : [];
    const seen = new Set<string>();
    const list: MarketTickerItem[] = [];
    const pushItem = (item: MarketTickerItem) => {
      if (list.length >= 4 || !item?.symbol || seen.has(item.symbol)) return;
      seen.add(item.symbol);
      list.push(item);
    };
    pop.forEach(pushItem);
    if (list.length < 4 && payload?.categories) {
      Object.values(payload.categories).forEach((arr: any) => {
        if (Array.isArray(arr)) arr.forEach(pushItem);
      });
    }
    return list;
  };

  const loadMarkets = useCallback(async (isManual = false) => {
    if (isManual) setMarketRefreshing(true);
    setMarketError('');
    let hasData = false;

    try {
      const cached = localStorage.getItem(MARKET_CACHE_KEY);
      if (cached) {
        const list = extractTopTickers(JSON.parse(cached));
        if (list.length > 0) {
          setTickers(list);
          setMarketLoading(false);
          hasData = true;
        }
      }
    } catch {}

    let fetched = false;
    const isBlocked =
      typeof window !== 'undefined' && localStorage.getItem('cafenet_backend_blocked') === 'true';

    if (!isBlocked) {
      try {
        const res = await safeFetch(getResilientApiUrl('/api/iran-market'));
        if (res.ok) {
          const payload = await res.json();
          const list = extractTopTickers(payload);
          if (list.length > 0) {
            setTickers(list);
            try { localStorage.setItem(MARKET_CACHE_KEY, JSON.stringify(payload)); } catch {}
            fetched = true;
            hasData = true;
          }
        }
      } catch {}
    }

    if (!fetched) {
      try {
        const [popRes, latRes] = await Promise.all([
          fetch('https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/popular.json'),
          fetch('https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/latest-toman.json'),
        ]);
        if (popRes.ok || latRes.ok) {
          const popJson = popRes.ok ? await popRes.json() : { data: [] };
          const latJson = latRes.ok ? await latRes.json() : { data: {} };
          const payload = {
            popular: popJson?.data || [],
            categories: latJson?.data?.categories || {},
            generated_at: latJson?.data?.generated_at || new Date().toISOString(),
            generated_at_jalali: latJson?.data?.generated_at_jalali || '',
          };
          const list = extractTopTickers(payload);
          if (list.length > 0) {
            setTickers(list);
            try { localStorage.setItem(MARKET_CACHE_KEY, JSON.stringify(payload)); } catch {}
            hasData = true;
          }
        }
      } catch {}
    }

    if (!hasData) {
      setMarketError('دریافت لحظه‌ای نرخ‌ها انجام نشد.');
    }
    setMarketLoading(false);
    setMarketRefreshing(false);
  }, []);

  const loadNews = useCallback(async (isManual = false) => {
    if (isManual) setNewsRefreshing(true);
    setNewsError('');
    let hasData = false;

    try {
      const cached = localStorage.getItem(NEWS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed?.articles) && parsed.articles.length > 0) {
          setArticles(parsed.articles.slice(0, 3));
          setNewsLoading(false);
          hasData = true;
        }
      }
    } catch {}

    if (isManual || !hasData) {
      try {
        const results = await Promise.allSettled(
          QUICK_RSS_FEEDS.map(async (src) => {
            const res = await fetch(src.feedUrl, {
              method: 'GET',
              headers: { Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8' },
              cache: isManual ? 'no-store' : 'default',
              credentials: 'omit',
              signal: AbortSignal.timeout(9000),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return parseQuickRss(await res.text(), src);
          })
        );
        const merged = results
          .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
          .sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
        const unique = Array.from(new Map(merged.map((a) => [a.link, a])).values()).slice(0, 3);
        if (unique.length > 0) {
          setArticles(unique);
          hasData = true;
        }
      } catch {}
    }

    if (!hasData) {
      setNewsError('در حال حاضر خبری دریافت نشد.');
    }
    setNewsLoading(false);
    setNewsRefreshing(false);
  }, []);

  useEffect(() => {
    loadMarkets(false);
    loadNews(false);
  }, [loadMarkets, loadNews]);

  return (
    <div className="pt-4 border-t border-slate-200/80 dark:border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Markets Snapshot Widget */}
      <div className="flex flex-col gap-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-xs font-black text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0">
            <TrendingUp size={15} className="text-emerald-600 dark:text-emerald-400" />
            <span>بازارها</span>
          </h4>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => loadMarkets(true)}
              aria-label="بروزرسانی بازارها"
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <RefreshCw size={12} className={marketRefreshing ? 'animate-spin' : ''} />
            </button>
            {onOpenMarketsTab && (
              <button
                type="button"
                onClick={() => {
                  onCloseModal();
                  onOpenMarketsTab();
                }}
                className="flex items-center gap-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>مشاهده همه</span>
                <ChevronLeft size={13} />
              </button>
            )}
          </div>
        </div>

        {marketLoading && tickers.length === 0 ? (
          <div className="grid grid-cols-2 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[62px] rounded-xl bg-slate-100/90 dark:bg-white/5 animate-pulse"
              />
            ))}
          </div>
        ) : tickers.length === 0 ? (
          <div className="py-5 rounded-xl bg-slate-50/90 dark:bg-white/5 text-center text-[11px] font-bold text-slate-400">
            {marketError || 'نرخی موجود نیست.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {tickers.map((item) => {
              const visual = getTickerVisual(item);
              const pct = typeof item.change_pct === 'number' ? item.change_pct : null;
              const isUp = pct !== null && pct > 0;
              const isDown = pct !== null && pct < 0;
              return (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => {
                    if (onOpenMarketsTab) {
                      onCloseModal();
                      onOpenMarketsTab();
                    }
                  }}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50/95 hover:bg-indigo-50/60 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200/75 dark:border-white/10 text-right transition-colors min-w-0 cursor-pointer"
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${visual.tone}`}
                  >
                    {visual.flagCode ? (
                      <img
                        src={`https://flagcdn.com/w80/${visual.flagCode}.png`}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="w-5 h-3.5 object-cover rounded-[2px]"
                      />
                    ) : (
                      visual.glyph
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate">
                        {item.name_fa || item.symbol}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 mt-0.5 tabular-nums">
                      <span className="text-[11px] font-black text-slate-900 dark:text-white truncate">
                        {formatPrice(item.price)}
                        <span className="text-[9px] font-bold text-slate-400 mr-0.5">
                          {getUnit(item.currency)}
                        </span>
                      </span>
                      {pct !== null && (
                        <span
                          className={`inline-flex items-center text-[10px] font-bold shrink-0 ${
                            isUp
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : isDown
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-400'
                          }`}
                          dir="ltr"
                        >
                          {isUp ? (
                            <ArrowUpRight size={10} />
                          ) : isDown ? (
                            <ArrowDownRight size={10} />
                          ) : (
                            <Minus size={10} />
                          )}
                          {toPersianDigits(Math.abs(pct).toFixed(1))}%
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Latest News Snapshot Widget */}
      <div className="flex flex-col gap-2.5 min-w-0 md:pr-4 md:border-r md:border-slate-200/80 dark:md:border-white/10">
        <div className="flex items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-xs font-black text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0">
            <Newspaper size={15} className="text-sky-600 dark:text-sky-400" />
            <span>آخرین اخبار</span>
          </h4>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => loadNews(true)}
              aria-label="بروزرسانی اخبار"
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <RefreshCw size={12} className={newsRefreshing ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={() => {
                onCloseModal();
                onOpenNewsTab();
              }}
              className="flex items-center gap-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>مشاهده همه</span>
              <ChevronLeft size={13} />
            </button>
          </div>
        </div>

        {newsLoading && articles.length === 0 ? (
          <div className="flex items-center justify-center py-6 gap-2 text-xs text-slate-400">
            <Loader2 size={15} className="animate-spin" />
            <span>در حال دریافت خبرها...</span>
          </div>
        ) : articles.length === 0 ? (
          <div className="py-5 px-3 rounded-xl bg-slate-50/90 dark:bg-white/5 text-center space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {newsError || 'خبری دریافت نشد.'}
            </p>
            <button
              type="button"
              onClick={() => {
                onCloseModal();
                onOpenNewsTab();
              }}
              className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              رفتن به تب اخبار
            </button>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-slate-200/70 dark:divide-white/10">
            {articles.map((article) => (
              <a
                key={article.link}
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 py-2 first:pt-0 last:pb-0 group no-underline min-w-0"
              >
                <MiniNewsThumb article={article} />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 leading-snug line-clamp-2 transition-colors">
                    {article.title}
                  </p>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    <span className="truncate">{article.source}</span>
                    {article.pubDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0 tabular-nums">{formatRelTime(article.pubDate)}</span>
                      </>
                    )}
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PopularModalWidgets;
