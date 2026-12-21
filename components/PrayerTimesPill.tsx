import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Moon, RefreshCw, Sunrise, Sun, Sunset } from 'lucide-react';
import { toPersianDigits } from '../utils/jalali';
import { getProxyUrl } from '../utils/resilientApi';
import {
  CITY_LIST,
  formatShortPrayerTime,
  getNextPrayer,
  getSavedCity,
  IRAN_CITIES,
  PRAYER_LABELS,
  readCachedPrayerTimes,
  saveSelectedCity,
  todayDateKey,
  WEATHER_CITY_UPDATED_EVENT,
  writeCachedPrayerTimes,
  type PrayerFieldKey,
  type PrayerTimesData,
} from '../utils/prayerTimes';

const renderPrayerIcon = (key: PrayerFieldKey | undefined, size: number) => {
  switch (key) {
    case 'sunrise':
      return <Sunrise size={size} className="text-amber-500 dark:text-amber-300" />;
    case 'noon':
      return <Sun size={size} className="text-amber-500 dark:text-amber-300" />;
    case 'sunset':
    case 'maghreb':
      return <Sunset size={size} className="text-orange-500 dark:text-orange-300" />;
    default:
      return <Moon size={size} className="text-indigo-500 dark:text-indigo-300" />;
  }
};

const PrayerTimesPill: React.FC = () => {
  const [cityName, setCityName] = useState<string>(getSavedCity);
  const [data, setData] = useState<PrayerTimesData | null>(() => {
    const code = IRAN_CITIES[getSavedCity()]?.avinyCode ?? 1;
    return readCachedPrayerTimes(code);
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  // Stay synced when the user selects a city inside the weather pill
  useEffect(() => {
    const handleCitySync = (e: Event) => {
      const nextCity = (e as CustomEvent<string>).detail || getSavedCity();
      if (nextCity && IRAN_CITIES[nextCity]) {
        setCityName(nextCity);
      }
    };
    window.addEventListener(WEATHER_CITY_UPDATED_EVENT, handleCitySync);
    window.addEventListener('storage', handleCitySync);
    return () => {
      window.removeEventListener(WEATHER_CITY_UPDATED_EVENT, handleCitySync);
      window.removeEventListener('storage', handleCitySync);
    };
  }, []);

  const fetchPrayerTimes = useCallback(async (city: string, force = false) => {
    const cityInfo = IRAN_CITIES[city] || IRAN_CITIES['تهران'];
    const code = cityInfo.avinyCode;

    if (!force) {
      const cached = readCachedPrayerTimes(code);
      if (cached) {
        setData(cached);
        setError('');
        return;
      }
    }

    setLoading(true);
    setError('');
    try {
      const isExtension =
        typeof window !== 'undefined' &&
        (window.location.protocol === 'chrome-extension:' ||
          window.location.protocol === 'file:');
      const isStaticSite =
        typeof window !== 'undefined' &&
        window.location.hostname.endsWith('.github.io');

      const workerBase = getProxyUrl().replace(/\/$/, '');
      const candidates: string[] = isExtension
        ? [
            `http://prayer.aviny.com/api/prayertimes/${encodeURIComponent(String(code))}`,
            `${workerBase}/api/prayer-times?code=${encodeURIComponent(String(code))}`,
          ]
        : isStaticSite
        ? [`${workerBase}/api/prayer-times?code=${encodeURIComponent(String(code))}`]
        : [
            `/api/prayer-times?code=${encodeURIComponent(String(code))}`,
            `${workerBase}/api/prayer-times?code=${encodeURIComponent(String(code))}`,
          ];

      let normalized: PrayerTimesData | null = null;
      for (const endpoint of candidates) {
        try {
          const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
          if (!res.ok) continue;
          const json = await res.json();
          const imsaak = String(json?.imsaak ?? json?.Imsaak ?? '');
          const noon = String(json?.noon ?? json?.Noon ?? '');
          if (!imsaak && !noon) continue;

          normalized = {
            cityCode: code,
            cityName: String(json?.cityName ?? json?.CityName ?? city),
            today: String(json?.today ?? json?.Today ?? ''),
            todayQamari: String(json?.todayQamari ?? json?.TodayQamari ?? ''),
            imsaak,
            sunrise: String(json?.sunrise ?? json?.Sunrise ?? ''),
            noon,
            sunset: String(json?.sunset ?? json?.Sunset ?? ''),
            maghreb: String(json?.maghreb ?? json?.Maghreb ?? ''),
            midnight: String(json?.midnight ?? json?.Midnight ?? ''),
            fetchedDateKey: todayDateKey(),
          };
          break;
        } catch {}
      }

      if (!normalized) {
        throw new Error('Could not load prayer times');
      }

      setData(normalized);
      writeCachedPrayerTimes(normalized);
    } catch {
      const stale = readCachedPrayerTimes(code);
      if (stale) {
        setData(stale);
      } else {
        setData(null);
        setError('دریافت اوقات شرعی در دسترس نیست');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrayerTimes(cityName);
  }, [cityName, fetchPrayerTimes]);

  const nextPrayer = useMemo(() => getNextPrayer(data, now), [data, now]);

  const handleSelectCity = (name: string) => {
    setCityName(name);
    saveSelectedCity(name);
  };

  return (
    <div className="relative inline-flex" ref={wrapRef} dir="rtl">
      <button
        type="button"
        onClick={() => setDropdownOpen((prev) => !prev)}
        className="inline-flex items-center gap-2.5 px-4 py-1.5 min-h-[46px] rounded-full bg-white/75 hover:bg-white/95 dark:bg-slate-900/70 dark:hover:bg-slate-900/90 backdrop-blur-xl border border-white/90 dark:border-white/15 shadow-[0_6px_22px_rgba(30,41,82,0.12)] transition-all text-slate-900 dark:text-white cursor-pointer"
        aria-expanded={dropdownOpen}
        title={`اوقات شرعی ${cityName}`}
      >
        <span className={`shrink-0 ${loading ? 'animate-pulse' : ''}`}>
          {renderPrayerIcon(nextPrayer?.key, 20)}
        </span>
        <div className="flex flex-col items-start leading-tight text-right">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
            {nextPrayer ? nextPrayer.label : 'اوقات شرعی'}
          </span>
          <span className="text-[13px] font-black tabular-nums">
            {nextPrayer
              ? toPersianDigits(nextPrayer.time)
              : loading
              ? '...'
              : '--:--'}
          </span>
        </div>
        <ChevronDown
          size={14}
          className={`text-slate-600 dark:text-slate-300 transition-transform duration-200 ${
            dropdownOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {dropdownOpen && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[290px] sm:w-[310px] rounded-2xl bg-white/96 dark:bg-slate-900/96 backdrop-blur-2xl border border-slate-200/80 dark:border-white/15 shadow-2xl p-3 z-[200] text-slate-900 dark:text-white text-right">
          <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-200/75 dark:border-white/10">
            <div className="min-w-0">
              <p className="text-xs font-black truncate">اوقات شرعی {cityName}</p>
              {data?.todayQamari && (
                <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  قمری: {toPersianDigits(data.todayQamari)}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => fetchPrayerTimes(cityName, true)}
              disabled={loading}
              aria-label="به‌روزرسانی اوقات شرعی"
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-600 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          {error && !data ? (
            <div className="py-5 text-center space-y-2">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{error}</p>
              <button
                type="button"
                onClick={() => fetchPrayerTimes(cityName, true)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold cursor-pointer"
              >
                تلاش مجدد
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {PRAYER_LABELS.map((item) => {
                const isNext = nextPrayer?.key === item.key;
                return (
                  <div
                    key={item.key}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-colors ${
                      isNext
                        ? 'bg-indigo-50/90 dark:bg-indigo-500/20 border-indigo-300/80 dark:border-indigo-400/40 text-indigo-900 dark:text-indigo-100'
                        : 'bg-slate-50/90 dark:bg-white/5 border-slate-200/70 dark:border-white/10 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-bold whitespace-nowrap">
                      {renderPrayerIcon(item.key, 13)}
                      <span>{item.label}</span>
                    </span>
                    <span className="text-xs font-black tabular-nums">
                      {data ? toPersianDigits(formatShortPrayerTime(data[item.key])) : '--:--'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-2.5 pt-2 border-t border-slate-200/75 dark:border-white/10 flex items-center justify-between gap-2">
            <label htmlFor="prayer-city-select" className="text-[10px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
              تغییر شهر:
            </label>
            <select
              id="prayer-city-select"
              value={cityName}
              onChange={(e) => handleSelectCity(e.target.value)}
              className="flex-1 bg-slate-100/90 dark:bg-white/10 border border-slate-200/80 dark:border-white/15 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-800 dark:text-white outline-none focus:border-indigo-500 cursor-pointer"
            >
              {CITY_LIST.map((c) => (
                <option key={c} value={c} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrayerTimesPill;
