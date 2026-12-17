import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Coins,
  Cpu,
  DollarSign,
  Landmark,
  Loader2,
  Minus,
  RefreshCw,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import { toPersianDigits } from '../utils/jalali';
import { getResilientApiUrl, safeFetch } from '../utils/resilientApi';

export interface MarketTickerItem {
  symbol: string;
  name_fa: string;
  name_en: string;
  category: string;
  market: string;
  currency: string;
  price: number;
  high?: number | null;
  low?: number | null;
  prev_close?: number | null;
  change?: number | null;
  change_pct?: number | null;
  timestamp_jalali?: string;
  stale?: boolean;
}

interface HistoryPoint {
  date_jalali?: string;
  t?: string;
  close: number;
  high?: number;
  low?: number;
}

type FilterCategory = 'all' | 'currency' | 'gold_coin' | 'crypto' | 'bourse_index' | 'commodity';


type AssetVisual = { glyph: string; tone: string; flagCode?: string };

const getAssetVisual = (item: MarketTickerItem): AssetVisual => {
  const identity = `${item.symbol || ''} ${item.name_fa || ''} ${item.name_en || ''}`.toLowerCase();
  const category = (item.category || '').toLowerCase();

  if (/btc|bitcoin|بیت.?کوین/.test(identity)) return { glyph: '₿', tone: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' };
  if (/eth|ethereum|اتریوم/.test(identity)) return { glyph: '◆', tone: 'bg-violet-500/15 text-violet-600 dark:text-violet-400' };
  if (/usdt|tether|تتر/.test(identity)) return { glyph: '₮', tone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' };
  if (/bnb|بایننس/.test(identity)) return { glyph: '⬡', tone: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400' };
  if (/sol|solana|سولانا/.test(identity)) return { glyph: '◎', tone: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400' };
  if (/xrp|ریپل/.test(identity)) return { glyph: '✕', tone: 'bg-slate-500/15 text-slate-600 dark:text-slate-300' };

  if (/coin|سکه|emami|بهار آزادی/.test(identity) || category === 'coin') return { glyph: '🪙', tone: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' };
  if (/gold|طلا|گرم/.test(identity) || category === 'gold' || category === 'precious_metal') return { glyph: '🥇', tone: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400' };
  if (/silver|نقره/.test(identity)) return { glyph: '🥈', tone: 'bg-slate-500/15 text-slate-600 dark:text-slate-300' };
  if (/oil|نفت|گاز/.test(identity) || category === 'energy') return { glyph: '🛢️', tone: 'bg-orange-500/15 text-orange-600 dark:text-orange-400' };
  if (/copper|مس/.test(identity)) return { glyph: '🟠', tone: 'bg-orange-500/15 text-orange-600 dark:text-orange-400' };

  if (/usd|dollar|دلار/.test(identity)) return { glyph: '', flagCode: 'us', tone: 'bg-slate-500/10' };
  if (/eur|euro|یورو/.test(identity)) return { glyph: '', flagCode: 'eu', tone: 'bg-blue-500/10' };
  if (/gbp|pound|پوند/.test(identity)) return { glyph: '', flagCode: 'gb', tone: 'bg-blue-500/10' };
  if (/aed|درهم/.test(identity)) return { glyph: '', flagCode: 'ae', tone: 'bg-emerald-500/10' };
  if (/try|لیر/.test(identity)) return { glyph: '', flagCode: 'tr', tone: 'bg-rose-500/10' };
  if (/cny|yuan|یوان/.test(identity)) return { glyph: '', flagCode: 'cn', tone: 'bg-red-500/10' };
  if (/jpy|yen|ین ژاپن/.test(identity)) return { glyph: '', flagCode: 'jp', tone: 'bg-rose-500/10' };
  if (/cad|دلار کانادا/.test(identity)) return { glyph: '', flagCode: 'ca', tone: 'bg-rose-500/10' };
  if (/aud|دلار استرالیا/.test(identity)) return { glyph: '', flagCode: 'au', tone: 'bg-blue-500/10' };
  if (/chf|فرانک سوئیس/.test(identity)) return { glyph: '', flagCode: 'ch', tone: 'bg-rose-500/10' };
  if (/irr|irt|ریال|تومان ایران/.test(identity)) return { glyph: '', flagCode: 'ir', tone: 'bg-emerald-500/10' };

  if (category === 'crypto') return { glyph: '₿', tone: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400' };
  if (category === 'index' || /index|شاخص|بورس/.test(identity)) return { glyph: '📈', tone: 'bg-sky-500/15 text-sky-600 dark:text-sky-400' };
  if (category === 'commodity') return { glyph: '⚒️', tone: 'bg-orange-500/15 text-orange-600 dark:text-orange-400' };
  if (category === 'currency') return { glyph: '💱', tone: 'bg-blue-500/15 text-blue-600 dark:text-blue-400' };
  return { glyph: '◈', tone: 'bg-slate-500/10 text-slate-600 dark:text-slate-300' };
};

const AssetIcon: React.FC<{ item: MarketTickerItem; size?: 'sm' | 'md' }> = ({ item, size = 'md' }) => {
  const visual = getAssetVisual(item);
  return (
    <span
      aria-label={item.name_fa || item.name_en}
      title={item.name_fa || item.name_en}
      className={`inline-flex shrink-0 items-center justify-center rounded-xl ${visual.tone} ${size === 'sm' ? 'w-8 h-8 text-base' : 'w-10 h-10 text-xl'}`}
    >
      {visual.flagCode ? (
        <img
          src={`https://flagcdn.com/w80/${visual.flagCode}.png`}
          srcSet={`https://flagcdn.com/w160/${visual.flagCode}.png 2x`}
          alt=""
          aria-hidden="true"
          className="w-6 h-4 object-cover rounded-[3px] shadow-sm"
          loading="lazy"
        />
      ) : visual.glyph}
    </span>
  );
};

const MARKET_CACHE_KEY = 'hamyarnet_iran_market_cache_v1';

const CATEGORY_TABS: { id: FilterCategory; label: string; Icon: React.FC<any> }[] = [
  { id: 'all', label: 'همه بازارها', Icon: BarChart3 },
  { id: 'currency', label: 'ارزهای آزاد', Icon: DollarSign },
  { id: 'gold_coin', label: 'طلا و سکه', Icon: Coins },
  { id: 'crypto', label: 'رمزارز', Icon: Cpu },
  { id: 'bourse_index', label: 'بورس و شاخص‌ها', Icon: Landmark },
  { id: 'commodity', label: 'فلزات و انرژی', Icon: TrendingUp },
];

const formatPriceNumber = (val?: number | null): string => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
  const num = Number(val);
  const formatted = num >= 100
    ? Math.round(num).toLocaleString('en-US')
    : num.toLocaleString('en-US', { maximumFractionDigits: 3 });
  return toPersianDigits(formatted);
};

const getUnitLabel = (currency?: string): string => {
  if (currency === 'IRT') return 'تومان';
  if (currency === 'IRR') return 'ریال';
  if (currency === 'USD') return 'دلار';
  if (currency === 'POINTS') return 'واحد';
  return currency || 'تومان';
};

export const MarketsPage: React.FC = () => {
  const [popular, setPopular] = useState<MarketTickerItem[]>([]);
  const [allItems, setAllItems] = useState<MarketTickerItem[]>([]);
  const [updatedJalali, setUpdatedJalali] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // History modal / drawer state
  const [selectedSymbol, setSelectedSymbol] = useState<MarketTickerItem | null>(null);
  const [historyPoints, setHistoryPoints] = useState<HistoryPoint[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  const [historyError, setHistoryError] = useState<string>('');

  const hydratePayload = (payload: any) => {
    const pop: MarketTickerItem[] = Array.isArray(payload?.popular) ? payload.popular : [];
    const cats = payload?.categories || {};
    const merged: MarketTickerItem[] = [];
    const seen = new Set<string>();

    // Keep popular items first, then flatten all categories cleanly
    pop.forEach((item) => {
      if (item?.symbol && !seen.has(item.symbol)) {
        seen.add(item.symbol);
        merged.push(item);
      }
    });
    Object.values(cats).forEach((arr: any) => {
      if (Array.isArray(arr)) {
        arr.forEach((item: MarketTickerItem) => {
          if (item?.symbol && !seen.has(item.symbol) && !item.stale) {
            seen.add(item.symbol);
            merged.push(item);
          }
        });
      }
    });

    setPopular(pop);
    setAllItems(merged);
    if (payload?.generated_at_jalali) {
      setUpdatedJalali(toPersianDigits(payload.generated_at_jalali));
    }
  };

  const fetchMarkets = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setErrorMsg('');

    try {
      const cached = localStorage.getItem(MARKET_CACHE_KEY);
      if (cached && !isManual) {
        hydratePayload(JSON.parse(cached));
        setLoading(false);
      }
    } catch {}

    let loaded = false;

    // 1. Try internal Express proxy first
    const isBlocked = typeof window !== 'undefined' && localStorage.getItem('cafenet_backend_blocked') === 'true';
    if (!isBlocked) {
      try {
        const res = await safeFetch(getResilientApiUrl('/api/iran-market'));
        if (res.ok) {
          const payload = await res.json();
          if (Array.isArray(payload?.popular) || payload?.categories) {
            hydratePayload(payload);
            localStorage.setItem(MARKET_CACHE_KEY, JSON.stringify(payload));
            loaded = true;
          }
        }
      } catch {}
    }

    // 2. Fallback directly to GitHub iran-market JSON endpoints (CORS-ready)
    if (!loaded) {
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
          hydratePayload(payload);
          localStorage.setItem(MARKET_CACHE_KEY, JSON.stringify(payload));
          loaded = true;
        }
      } catch {}
    }

    if (!loaded && allItems.length === 0) {
      setErrorMsg('امکان دریافت لحظه‌ای نرخ بازارها وجود ندارد. لطفاً اتصال اینترنت را بررسی و دوباره تلاش کنید.');
    }

    setLoading(false);
    setRefreshing(false);
  }, [allItems.length]);

  useEffect(() => {
    fetchMarkets(false);
  }, [fetchMarkets]);

  const openHistory = async (item: MarketTickerItem) => {
    setSelectedSymbol(item);
    setHistoryPoints([]);
    setHistoryError('');
    setHistoryLoading(true);

    let ok = false;
    try {
      const res = await safeFetch(getResilientApiUrl(`/api/iran-market/history/${encodeURIComponent(item.symbol)}`));
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.points) && json.points.length > 0) {
          setHistoryPoints(json.points);
          ok = true;
        }
      }
    } catch {}

    if (!ok) {
      try {
        const directRes = await fetch(
          `https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/history/${encodeURIComponent(
            item.symbol
          )}.json`
        );
        if (directRes.ok) {
          const directJson = await directRes.json();
          if (Array.isArray(directJson?.data) && directJson.data.length > 0) {
            setHistoryPoints(directJson.data.slice(-60));
            ok = true;
          }
        }
      } catch {}
    }

    if (!ok) {
      setHistoryError('سابقه نموداری برای این نماد در آرشیو ثبت نشده است.');
    }
    setHistoryLoading(false);
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      const cat = (item.category || '').toLowerCase();
      const textBlob = `${item.symbol} ${item.name_fa} ${item.name_en}`.toLowerCase();

      let catMatch = true;
      if (activeCategory === 'currency') {
        catMatch = cat === 'currency';
      } else if (activeCategory === 'gold_coin') {
        catMatch = cat === 'gold' || cat === 'coin' || cat === 'precious_metal';
      } else if (activeCategory === 'crypto') {
        catMatch = cat === 'crypto';
      } else if (activeCategory === 'bourse_index') {
        catMatch = cat === 'index' || /بورس|شاخص|index|sp500|nasdaq|dow/i.test(textBlob);
      } else if (activeCategory === 'commodity') {
        catMatch = cat === 'commodity' || cat === 'energy';
      }

      if (!catMatch) return false;
      if (!q) return true;
      return textBlob.includes(q);
    });
  }, [allItems, activeCategory, searchQuery]);

  const featuredHighlights = useMemo(() => {
    const prioritySymbols = ['USD_IRR_FREE', 'GOLD_18K_IRR', 'COIN_EMAMI_IRR', 'EUR_IRR_FREE'];
    const picks: MarketTickerItem[] = [];
    prioritySymbols.forEach((sym) => {
      const found = allItems.find((x) => x.symbol === sym) || popular.find((x) => x.symbol === sym);
      if (found) picks.push(found);
    });
    if (picks.length < 4) {
      popular.slice(0, 4).forEach((p) => {
        if (!picks.some((x) => x.symbol === p.symbol) && picks.length < 4) picks.push(p);
      });
    }
    return picks;
  }, [allItems, popular]);

  const renderChangeIndicator = (pct?: number | null) => {
    if (pct === null || pct === undefined || Number.isNaN(Number(pct))) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-400 tabular-nums">
          <Minus size={13} /> بدون تغییر
        </span>
      );
    }
    const num = Number(pct);
    if (num > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
          <ArrowUpRight size={14} /> +{toPersianDigits(num.toFixed(2))}٪
        </span>
      );
    }
    if (num < 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
          <ArrowDownRight size={14} /> {toPersianDigits(num.toFixed(2))}٪
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
        <Minus size={13} /> ۰٪
      </span>
    );
  };

  // Build SVG path for history sparkline
  const sparkline = useMemo(() => {
    if (historyPoints.length < 2) return null;
    const closes = historyPoints.map((p) => Number(p.close)).filter((n) => !Number.isNaN(n));
    if (closes.length < 2) return null;
    const min = Math.min(...closes);
    const max = Math.max(...closes);
    const range = max - min || 1;
    const width = 460;
    const height = 140;
    const padY = 12;

    const coords = closes.map((val, idx) => {
      const x = (idx / (closes.length - 1)) * width;
      const y = height - padY - ((val - min) / range) * (height - padY * 2);
      return { x, y };
    });

    const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
    const isUp = closes[closes.length - 1] >= closes[0];
    return { linePath, areaPath, min, max, isUp, width, height };
  }, [historyPoints]);

  return (
    <div className="w-full max-w-[1260px] mx-auto rounded-[28px] p-5 md:p-6 bg-white/80 dark:bg-slate-900/82 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-2xl flex flex-col gap-5" dir="rtl">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <TrendingUp size={22} />
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-black text-[#172144] dark:text-white">
              بازارهای مالی ایران و جهان
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
              <span>نرخ لحظه‌ای ارز، طلا، سکه، رمزارز و شاخص‌ها</span>
              {updatedJalali && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">بروزرسانی: {updatedJalali}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجوی نماد (دلار، طلا، بیت‌کوین...)"
              className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white/90 dark:bg-white/5 pr-9 pl-3 py-2 text-xs font-medium text-slate-800 dark:text-white outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={() => fetchMarkets(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>بروزرسانی</span>
          </button>
        </div>
      </div>

      {/* Key Indicators Strip */}
      {featuredHighlights.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {featuredHighlights.map((item) => (
            <button
              key={item.symbol}
              type="button"
              onClick={() => openHistory(item)}
              className="text-right p-4 rounded-2xl bg-white/90 hover:bg-white dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10 shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <AssetIcon item={item} size="sm" />
                  <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300 truncate">
                    {item.name_fa || item.name_en}
                  </span>
                </div>
                {renderChangeIndicator(item.change_pct)}
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xl font-black text-[#172144] dark:text-white tabular-nums">
                  {formatPriceNumber(item.price)}
                </span>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {getUnitLabel(item.currency)}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-400 flex items-center justify-between tabular-nums">
                <span>کف: {formatPriceNumber(item.low)}</span>
                <span>سقف: {formatPriceNumber(item.high)}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Segmented Category Filter */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-white/5 overflow-x-auto no-scrollbar">
        {CATEGORY_TABS.map((cat) => {
          const Icon = cat.Icon;
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                active
                  ? 'bg-white dark:bg-indigo-600 text-[#172144] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#172144] dark:hover:text-white'
              }`}
            >
              <Icon size={14} />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content Area: Loading / Error / Empty / Data Table */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
          <Loader2 size={30} className="animate-spin text-indigo-600 dark:text-indigo-400" />
          <p className="text-sm font-bold">در حال دریافت نرخ‌های زنده از بازار...</p>
        </div>
      ) : errorMsg && filteredItems.length === 0 ? (
        <div className="py-14 flex flex-col items-center justify-center gap-3 text-center">
          <p className="text-sm font-bold text-rose-600 dark:text-rose-400">{errorMsg}</p>
          <button
            type="button"
            onClick={() => fetchMarkets(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
          >
            تلاش مجدد
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-14 text-center text-sm font-bold text-slate-500 dark:text-slate-400">
          موردی با این فیلتر یا عبارت جست‌وجو یافت نشد.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-slate-950/30 max-h-[420px] overflow-y-auto">
          <table className="w-full text-right border-collapse">
            <thead className="sticky top-0 bg-slate-100/95 dark:bg-slate-900/95 backdrop-blur-md text-[11px] font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-white/10">
              <tr>
                <th className="py-3 px-4">عنوان و نماد</th>
                <th className="py-3 px-4">قیمت فعلی</th>
                <th className="py-3 px-4 hidden sm:table-cell">تغییر درصد</th>
                <th className="py-3 px-4 hidden md:table-cell">کمترین / بیشترین</th>
                <th className="py-3 px-4 text-left">نمودار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/5 text-xs">
              {filteredItems.slice(0, 80).map((item) => (
                <tr
                  key={item.symbol}
                  onClick={() => openHistory(item)}
                  className="hover:bg-indigo-50/60 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AssetIcon item={item} size="sm" />
                      <div className="min-w-0">
                        <div className="font-extrabold text-[#172144] dark:text-white truncate">
                          {item.name_fa || item.name_en}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {item.symbol}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-black text-[#172144] dark:text-white tabular-nums whitespace-nowrap">
                    {formatPriceNumber(item.price)}{' '}
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      {getUnitLabel(item.currency)}
                    </span>
                  </td>
                  <td className="py-3 px-4 hidden sm:table-cell whitespace-nowrap">
                    {renderChangeIndicator(item.change_pct)}
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {formatPriceNumber(item.low)} / {formatPriceNumber(item.high)}
                  </td>
                  <td className="py-3 px-4 text-left">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      <BarChart3 size={14} /> سابقه
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Symbol History Modal */}
      {selectedSymbol && (
        <div
          className="fixed inset-0 z-[900] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-md"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedSymbol(null);
          }}
        >
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 p-6 shadow-2xl space-y-4 text-right text-slate-900 dark:text-white relative">
            <button
              type="button"
              onClick={() => setSelectedSymbol(null)}
              className="absolute top-4 left-4 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
              aria-label="بستن"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 pl-8">
              <AssetIcon item={selectedSymbol} />
              <div className="min-w-0">
                <h3 className="text-base font-black">{selectedSymbol.name_fa || selectedSymbol.name_en}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  {selectedSymbol.symbol} · {selectedSymbol.timestamp_jalali ? toPersianDigits(selectedSymbol.timestamp_jalali) : 'به‌روز'}
                </p>
              </div>
            </div>

            <div className="flex items-baseline justify-between p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">قیمت فعلی</span>
                <span className="text-2xl font-black tabular-nums">
                  {formatPriceNumber(selectedSymbol.price)} {getUnitLabel(selectedSymbol.currency)}
                </span>
              </div>
              {renderChangeIndicator(selectedSymbol.change_pct)}
            </div>

            {historyLoading ? (
              <div className="h-40 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
                <Loader2 size={18} className="animate-spin text-indigo-600" /> در حال دریافت روند قیمت...
              </div>
            ) : historyError || !sparkline ? (
              <div className="h-32 flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-white/5 rounded-2xl">
                {historyError || 'داده تاریخی کافی برای رسم نمودار موجود نیست.'}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
                  <svg viewBox={`0 0 ${sparkline.width} ${sparkline.height}`} className="w-full h-36 overflow-visible">
                    <defs>
                      <linearGradient id="mktGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={sparkline.isUp ? '#10b981' : '#f43f5e'} stopOpacity="0.3" />
                        <stop offset="100%" stopColor={sparkline.isUp ? '#10b981' : '#f43f5e'} stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path d={sparkline.areaPath} fill="url(#mktGrad)" />
                    <path
                      d={sparkline.linePath}
                      fill="none"
                      stroke={sparkline.isUp ? '#10b981' : '#f43f5e'}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums px-1">
                  <span>کف دوره: {formatPriceNumber(sparkline.min)}</span>
                  <span>روند ۶۰ ثبت اخیر</span>
                  <span>سقف دوره: {formatPriceNumber(sparkline.max)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketsPage;
