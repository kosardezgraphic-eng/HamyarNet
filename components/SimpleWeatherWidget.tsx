import React, { useState, useEffect, useRef } from 'react';
import { Cloud, CloudRain, Sun, Wind, Droplets, MapPin, ChevronDown } from 'lucide-react';
import { toPersianDigits } from '../utils/jalali';
import { getResilientApiUrl, safeFetch } from '../utils/resilientApi';

const CITY_COORDS: Record<string, { lat: number; lon: number }> = {
  'آبادان': { lat: 30.33, lon: 48.30 },
  'اراک': { lat: 34.09, lon: 49.69 },
  'اردبیل': { lat: 38.25, lon: 48.30 },
  'ارومیه': { lat: 37.55, lon: 45.07 },
  'اصفهان': { lat: 32.65, lon: 51.67 },
  'اهواز': { lat: 31.32, lon: 48.67 },
  'ایلام': { lat: 33.64, lon: 46.42 },
  'بجنورد': { lat: 37.47, lon: 57.33 },
  'بندرعباس': { lat: 27.18, lon: 56.28 },
  'بوشهر': { lat: 28.92, lon: 50.83 },
  'بیرجند': { lat: 32.86, lon: 59.22 },
  'تبریز': { lat: 38.08, lon: 46.29 },
  'تهران': { lat: 35.69, lon: 51.39 },
  'خرم‌آباد': { lat: 33.47, lon: 48.35 },
  'دزفول': { lat: 32.38, lon: 48.40 },
  'رشت': { lat: 37.28, lon: 49.59 },
  'زاهدان': { lat: 29.49, lon: 60.85 },
  'زنجان': { lat: 36.67, lon: 48.48 },
  'ساری': { lat: 36.56, lon: 53.06 },
  'سمنان': { lat: 35.58, lon: 53.39 },
  'سنندج': { lat: 35.31, lon: 46.99 },
  'شهرکرد': { lat: 32.33, lon: 50.86 },
  'شیراز': { lat: 29.59, lon: 52.58 },
  'قزوین': { lat: 36.27, lon: 50.00 },
  'قشم': { lat: 26.96, lon: 56.27 },
  'قم': { lat: 34.64, lon: 50.88 },
  'کاشان': { lat: 33.99, lon: 51.44 },
  'کرج': { lat: 35.84, lon: 50.94 },
  'کرمان': { lat: 30.28, lon: 57.08 },
  'کرمانشاه': { lat: 34.31, lon: 47.07 },
  'کیش': { lat: 26.56, lon: 54.02 },
  'گرگان': { lat: 36.84, lon: 54.43 },
  'مشهد': { lat: 36.30, lon: 59.60 },
  'همدان': { lat: 34.80, lon: 48.51 },
  'یاسوج': { lat: 30.67, lon: 51.59 },
  'یزد': { lat: 31.89, lon: 54.37 },
};

const CITY_LIST = Object.keys(CITY_COORDS).sort((a, b) => a.localeCompare(b, 'fa'));

interface SimpleWeatherWidgetProps {
  embedded?: boolean;
  compactPill?: boolean;
}

const SimpleWeatherWidget: React.FC<SimpleWeatherWidgetProps> = ({ embedded = false, compactPill = false }) => {
  const [cityName, setCityName] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('selected_weather_city');
      if (saved && CITY_COORDS[saved]) {
        return saved;
      }
    }
    return 'تهران';
  });
  const [weatherData, setWeatherData] = useState({
    temp: 25,
    condition: 'sunny',
    humidity: 30,
    wind: 10,
    loading: false,
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (pillRef.current && !pillRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const fetchWeather = async (city: string) => {
    setWeatherData(prev => ({ ...prev, loading: true }));
    try {
      const coords = CITY_COORDS[city] || CITY_COORDS['تهران'];
      let data: any = null;

      let isBlocked = false;
      try {
        isBlocked = localStorage.getItem('cafenet_backend_blocked') === 'true';
      } catch {}

      if (!isBlocked) {
        try {
          const response = await safeFetch(
            getResilientApiUrl(`/api/weather-proxy?latitude=${coords.lat}&longitude=${coords.lon}`)
          );
          if (response && response.ok) {
            data = await response.json();
          }
        } catch {}
      }

      if (!data) {
        try {
          const directUrl = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
          const directResponse = await fetch(directUrl);
          if (directResponse.ok) {
            data = await directResponse.json();
          }
        } catch {}
      }

      if (!data) throw new Error('Fallback to local weather');

      const current = data.current;
      const code = current?.weather_code ?? 0;
      let condition = 'sunny';
      if ([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) {
        condition = 'rainy';
      } else if ([1, 2, 3, 45, 48].includes(code)) {
        condition = 'cloudy';
      }

      setWeatherData({
        temp: Math.round(current?.temperature_2m ?? 25),
        condition,
        humidity: current?.relative_humidity_2m ?? 30,
        wind: Math.round(current?.wind_speed_10m ?? 10),
        loading: false,
      });
    } catch {
      const defaultTemps: Record<string, { temp: number; condition: string; humidity: number; wind: number }> = {
        'تهران': { temp: 25, condition: 'sunny', humidity: 28, wind: 10 },
        'مشهد': { temp: 23, condition: 'sunny', humidity: 32, wind: 12 },
        'اصفهان': { temp: 27, condition: 'sunny', humidity: 20, wind: 8 },
        'تبریز': { temp: 19, condition: 'cloudy', humidity: 45, wind: 15 },
        'رشت': { temp: 18, condition: 'rainy', humidity: 82, wind: 11 },
        'شیراز': { temp: 28, condition: 'sunny', humidity: 21, wind: 7 },
      };
      const fallback = defaultTemps[city] || { temp: 25, condition: 'sunny', humidity: 30, wind: 10 };
      setWeatherData({ ...fallback, loading: false });
    }
  };

  useEffect(() => {
    fetchWeather(cityName);
  }, [cityName]);

  const selectCity = (name: string) => {
    setCityName(name);
    setDropdownOpen(false);
    try {
      localStorage.setItem('selected_weather_city', name);
    } catch {}
  };

  const conditionLabel =
    weatherData.condition === 'sunny'
      ? 'صاف'
      : weatherData.condition === 'cloudy'
      ? 'ابری'
      : 'بارانی';

  const renderConditionIcon = (size: number) => {
    switch (weatherData.condition) {
      case 'rainy':
        return <CloudRain className="text-sky-500 dark:text-sky-300" size={size} />;
      case 'cloudy':
        return <Cloud className="text-slate-500 dark:text-slate-300" size={size} />;
      default:
        return (
          <Sun
            className="text-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.45)]"
            fill="currentColor"
            size={size}
          />
        );
    }
  };

  if (compactPill) {
    return (
      <div className="relative inline-flex" ref={pillRef} dir="rtl">
        <button
          type="button"
          onClick={() => setDropdownOpen(prev => !prev)}
          className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-white/75 hover:bg-white/95 dark:bg-slate-900/70 dark:hover:bg-slate-900/90 backdrop-blur-xl border border-white/90 dark:border-white/15 shadow-[0_6px_22px_rgba(30,41,82,0.12)] transition-all text-slate-900 dark:text-white cursor-pointer"
          aria-expanded={dropdownOpen}
          title="تغییر شهر آب‌وهوا"
        >
          <span className="shrink-0">{renderConditionIcon(24)}</span>
          <span className="text-xs font-extrabold tracking-tight">{cityName}</span>
          <div className="flex flex-col items-end leading-tight text-right">
            <span className="text-[13px] font-black tabular-nums font-sans" dir="ltr">
              {toPersianDigits(weatherData.temp)}°C
            </span>
            <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
              {conditionLabel}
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
          <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-60 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/15 shadow-2xl p-2 z-[200] text-slate-900 dark:text-white">
            <div className="flex items-center justify-between px-2.5 py-1.5 mb-1.5 rounded-xl bg-slate-100/80 dark:bg-white/5 text-[11px] font-bold">
              <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <Droplets size={12} className="text-sky-500" />
                رطوبت {toPersianDigits(weatherData.humidity)}٪
              </span>
              <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <Wind size={12} className="text-cyan-500" />
                باد {toPersianDigits(weatherData.wind)} ک‌م/س
              </span>
            </div>
            <div className="max-h-52 overflow-y-auto custom-scrollbar grid grid-cols-2 gap-1">
              {CITY_LIST.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => selectCity(c)}
                  className={`text-right px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    c === cityName
                      ? 'bg-indigo-600 text-white'
                      : 'hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const widgetContent = (
    <div className="relative z-10 w-full text-right">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-1 bg-slate-100/80 dark:bg-white/10 px-2.5 py-1 rounded-xl max-w-[140px]">
          <MapPin size={13} className="text-indigo-500 dark:text-sky-300 shrink-0" />
          <select
            value={cityName}
            onChange={(e) => selectCity(e.target.value)}
            className="bg-transparent border-none outline-none text-xs font-bold cursor-pointer pr-1 py-0.5 w-full text-right text-slate-800 dark:text-white"
          >
            {CITY_LIST.map(c => (
              <option key={c} value={c} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className={weatherData.loading ? 'animate-pulse' : ''}>
          {renderConditionIcon(embedded ? 34 : 44)}
        </div>
      </div>

      <div className="flex items-end justify-between">
        <div className="text-right">
          <h3 className="font-black tracking-tight text-slate-900 dark:text-white text-3xl tabular-nums">
            {toPersianDigits(weatherData.temp)}°C
          </h3>
          <p className="text-xs font-medium mt-0.5 text-slate-600 dark:text-slate-300">
            {conditionLabel}
            {weatherData.loading && ' ...'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-bold">
          <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-white/10 px-2 py-1 rounded-lg text-slate-700 dark:text-slate-200">
            <Droplets size={11} className="text-sky-500" />
            <span>{toPersianDigits(weatherData.humidity)}٪</span>
          </div>
          <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-white/10 px-2 py-1 rounded-lg text-slate-700 dark:text-slate-200">
            <Wind size={11} className="text-cyan-500" />
            <span>{toPersianDigits(weatherData.wind)} ک‌م/س</span>
          </div>
        </div>
      </div>
    </div>
  );

  if (embedded) return widgetContent;

  return (
    <div className="rounded-3xl p-5 bg-white/80 dark:bg-slate-900/75 backdrop-blur-xl border border-white/85 dark:border-white/15 shadow-lg relative overflow-hidden">
      {widgetContent}
    </div>
  );
};

export default SimpleWeatherWidget;
