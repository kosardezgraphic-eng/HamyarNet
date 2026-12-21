export interface CityInfo {
  lat: number;
  lon: number;
  avinyCode: number;
}

// Coordinates + official prayer.aviny.com city codes verified against /api/city
export const IRAN_CITIES: Record<string, CityInfo> = {
  'آبادان': { lat: 30.33, lon: 48.30, avinyCode: 391 },
  'اراک': { lat: 34.09, lon: 49.69, avinyCode: 4 },
  'اردبیل': { lat: 38.25, lon: 48.30, avinyCode: 26 },
  'ارومیه': { lat: 37.55, lon: 45.07, avinyCode: 3 },
  'اصفهان': { lat: 32.65, lon: 51.67, avinyCode: 2 },
  'اهواز': { lat: 31.32, lon: 48.67, avinyCode: 5 },
  'ایلام': { lat: 33.64, lon: 46.42, avinyCode: 29 },
  'بجنورد': { lat: 37.47, lon: 57.33, avinyCode: 15 },
  'بندرعباس': { lat: 27.18, lon: 56.28, avinyCode: 7 },
  'بوشهر': { lat: 28.92, lon: 50.83, avinyCode: 20 },
  'بیرجند': { lat: 32.86, lon: 59.22, avinyCode: 827 },
  'تبریز': { lat: 38.08, lon: 46.29, avinyCode: 6 },
  'تهران': { lat: 35.69, lon: 51.39, avinyCode: 1 },
  'خرم‌آباد': { lat: 33.47, lon: 48.35, avinyCode: 30 },
  'دزفول': { lat: 32.38, lon: 48.40, avinyCode: 342 },
  'رشت': { lat: 37.28, lon: 49.59, avinyCode: 16 },
  'زاهدان': { lat: 29.49, lon: 60.85, avinyCode: 12 },
  'زنجان': { lat: 36.67, lon: 48.48, avinyCode: 25 },
  'ساری': { lat: 36.56, lon: 53.06, avinyCode: 17 },
  'سمنان': { lat: 35.58, lon: 53.39, avinyCode: 27 },
  'سنندج': { lat: 35.31, lon: 46.99, avinyCode: 22 },
  'شهرکرد': { lat: 32.33, lon: 50.86, avinyCode: 31 },
  'شیراز': { lat: 29.59, lon: 52.58, avinyCode: 8 },
  'قزوین': { lat: 36.27, lon: 50.00, avinyCode: 10 },
  'قشم': { lat: 26.96, lon: 56.27, avinyCode: 939 },
  'قم': { lat: 34.64, lon: 50.88, avinyCode: 11 },
  'کاشان': { lat: 33.99, lon: 51.44, avinyCode: 310 },
  'کرج': { lat: 35.84, lon: 50.94, avinyCode: 9 },
  'کرمان': { lat: 30.28, lon: 57.08, avinyCode: 19 },
  'کرمانشاه': { lat: 34.31, lon: 47.07, avinyCode: 21 },
  'کیش': { lat: 26.56, lon: 54.02, avinyCode: 968 },
  'گرگان': { lat: 36.84, lon: 54.43, avinyCode: 18 },
  'مشهد': { lat: 36.30, lon: 59.60, avinyCode: 13 },
  'همدان': { lat: 34.80, lon: 48.51, avinyCode: 24 },
  'یاسوج': { lat: 30.67, lon: 51.59, avinyCode: 32 },
  'یزد': { lat: 31.89, lon: 54.37, avinyCode: 14 },
};

export const CITY_LIST = Object.keys(IRAN_CITIES).sort((a, b) => a.localeCompare(b, 'fa'));

export const SELECTED_CITY_STORAGE_KEY = 'selected_weather_city';
export const WEATHER_CITY_UPDATED_EVENT = 'selected_weather_city_updated';

export const getSavedCity = (): string => {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem(SELECTED_CITY_STORAGE_KEY);
      if (saved && IRAN_CITIES[saved]) return saved;
    } catch {}
  }
  return 'تهران';
};

export const saveSelectedCity = (cityName: string) => {
  if (!IRAN_CITIES[cityName]) return;
  try {
    localStorage.setItem(SELECTED_CITY_STORAGE_KEY, cityName);
    window.dispatchEvent(new CustomEvent(WEATHER_CITY_UPDATED_EVENT, { detail: cityName }));
  } catch {}
};

export interface PrayerTimesData {
  cityCode: number;
  cityName: string;
  today: string;
  todayQamari: string;
  imsaak: string;
  sunrise: string;
  noon: string;
  sunset: string;
  maghreb: string;
  midnight: string;
  fetchedDateKey: string;
}

export type PrayerFieldKey =
  | 'imsaak'
  | 'sunrise'
  | 'noon'
  | 'sunset'
  | 'maghreb'
  | 'midnight';

export const PRAYER_LABELS: { key: PrayerFieldKey; label: string }[] = [
  { key: 'imsaak', label: 'اذان صبح' },
  { key: 'sunrise', label: 'طلوع آفتاب' },
  { key: 'noon', label: 'اذان ظهر' },
  { key: 'sunset', label: 'غروب آفتاب' },
  { key: 'maghreb', label: 'اذان مغرب' },
  { key: 'midnight', label: 'نیمه‌شب شرعی' },
];

export const formatShortPrayerTime = (raw: string): string => {
  const match = String(raw || '').trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return '--:--';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
};

const parseMinutes = (raw: string): number | null => {
  const match = String(raw || '').trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
};

export const getNextPrayer = (
  data: PrayerTimesData | null,
  now: Date
): { key: PrayerFieldKey; label: string; time: string } | null => {
  if (!data) return null;

  // Compare against Iran Standard Time (UTC+03:30) so it's accurate regardless of device timezone
  const tehranMs = now.getTime() + 3.5 * 60 * 60 * 1000;
  const tehranDate = new Date(tehranMs);
  const nowMinutes = tehranDate.getUTCHours() * 60 + tehranDate.getUTCMinutes();

  for (const item of PRAYER_LABELS) {
    const minutes = parseMinutes(data[item.key]);
    if (minutes !== null && minutes > nowMinutes) {
      return {
        key: item.key,
        label: item.label,
        time: formatShortPrayerTime(data[item.key]),
      };
    }
  }

  return {
    key: 'imsaak',
    label: 'اذان صبح',
    time: formatShortPrayerTime(data.imsaak),
  };
};

const PRAYER_CACHE_KEY = 'aviny_prayer_cache_v1';

const getTodayKey = (): string => {
  const tehran = new Date(Date.now() + 3.5 * 60 * 60 * 1000);
  return `${tehran.getUTCFullYear()}-${String(tehran.getUTCMonth() + 1).padStart(
    2,
    '0'
  )}-${String(tehran.getUTCDate()).padStart(2, '0')}`;
};

export const readCachedPrayerTimes = (cityCode: number): PrayerTimesData | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PRAYER_CACHE_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, PrayerTimesData>;
    const entry = all?.[String(cityCode)];
    if (entry && entry.fetchedDateKey === getTodayKey() && entry.noon) {
      return entry;
    }
  } catch {}
  return null;
};

export const writeCachedPrayerTimes = (data: PrayerTimesData) => {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(PRAYER_CACHE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, PrayerTimesData>) : {};
    all[String(data.cityCode)] = { ...data, fetchedDateKey: getTodayKey() };
    localStorage.setItem(PRAYER_CACHE_KEY, JSON.stringify(all));
  } catch {}
};

export const todayDateKey = getTodayKey;
