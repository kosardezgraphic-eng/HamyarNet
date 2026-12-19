import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  getLunarDate,
  getMonthDaysCount,
  getOccasionsInfo,
  jalaliToGregorian,
  toJalali,
  toPersianDigits,
} from '../utils/jalali';
import type { Task, UserEvent } from '../types';

interface CalendarOccasion {
  title: string;
  isHoliday: boolean;
}

interface CalendarHijriDate {
  day: number;
  month: number;
  year: number;
  monthName: string;
  estimate?: boolean;
}

interface CalendarDayInfo {
  occasions: CalendarOccasion[];
  isHoliday: boolean;
  hijri?: CalendarHijriDate;
}

interface CalendarMonthResponse {
  year: number;
  month: number;
  synced: boolean;
  source: string;
  eventsByDay: Record<number, CalendarDayInfo>;
}

interface PersianCalendarApiDay {
  day: number;
  is_current_month?: boolean;
  is_holiday?: boolean;
  hijri?: {
    day: number;
    month: number;
    year: number;
    month_name_fa?: string;
    estimate?: boolean;
  };
  events?: Array<{
    title_fa: string;
    is_holiday?: boolean;
  }>;
}

interface PersianCalendarApiResponse {
  year: number;
  month: number;
  calendar: PersianCalendarApiDay[][];
}

interface JalaliCalendarProps {
  compact?: boolean;
}

const MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

const HIJRI_MONTHS = [
  '',
  'محرم',
  'صفر',
  'ربیع‌الاول',
  'ربیع‌الثانی',
  'جمادی‌الاول',
  'جمادی‌الثانیه',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذی‌القعده',
  'ذی‌الحجه',
];

const WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
const WEEKDAYS_FULL = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];

const EVENT_COLORS = [
  { id: 'indigo-500', label: 'بنفش', dot: 'bg-indigo-500', badge: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25' },
  { id: 'emerald-500', label: 'سبز', dot: 'bg-emerald-500', badge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25' },
  { id: 'rose-500', label: 'قرمز', dot: 'bg-rose-500', badge: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25' },
  { id: 'amber-500', label: 'طلایی', dot: 'bg-amber-500', badge: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25' },
  { id: 'sky-500', label: 'آبی', dot: 'bg-sky-500', badge: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25' },
];

const PERSIAN_CALENDAR_CACHE_KEY = 'hamyarnet_persian_calendar_cache_v1';

const isSameGregorianDay = (d1: Date, d2: Date) =>
  d1.getFullYear() === d2.getFullYear() &&
  d1.getMonth() === d2.getMonth() &&
  d1.getDate() === d2.getDate();

const getDayOffsetFromSaturday = (gDate: Date) => (gDate.getDay() + 1) % 7;

const readEventsStorage = (): UserEvent[] => {
  try {
    const raw = localStorage.getItem('user_events');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const readTasksStorage = (): Task[] => {
  try {
    const raw = localStorage.getItem('tasks_v2');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const JalaliCalendar: React.FC<JalaliCalendarProps> = ({ compact = false }) => {
  const todayGreg = useMemo(() => new Date(), []);
  const todayJalali = useMemo(() => toJalali(todayGreg), [todayGreg]);

  const [currentYear, setCurrentYear] = useState<number>(todayJalali.jy);
  const [currentMonth, setCurrentMonth] = useState<number>(todayJalali.jm);
  const [selectedDay, setSelectedDay] = useState<number>(todayJalali.jd);

  const [calendarData, setCalendarData] = useState<CalendarMonthResponse | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);

  const [events, setEvents] = useState<UserEvent[]>(readEventsStorage);
  const [tasks, setTasks] = useState<Task[]>(readTasksStorage);

  // Add / Edit personal event state
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventColor, setEventColor] = useState('indigo-500');

  useEffect(() => {
    const syncLocal = () => {
      setEvents(readEventsStorage());
      setTasks(readTasksStorage());
    };
    window.addEventListener('events_updated', syncLocal);
    window.addEventListener('tasks_updated', syncLocal);
    return () => {
      window.removeEventListener('events_updated', syncLocal);
      window.removeEventListener('tasks_updated', syncLocal);
    };
  }, []);

  const fetchPersianCalendarMonth = async (year: number, month: number, forceRefresh = false) => {
    const cacheKey = `${year}-${month}`;
    if (!forceRefresh) {
      try {
        const rawCache = localStorage.getItem(PERSIAN_CALENDAR_CACHE_KEY);
        const cacheMap = rawCache ? JSON.parse(rawCache) : {};
        const entry = cacheMap[cacheKey];
        if (entry && Date.now() - entry.ts < 6 * 60 * 60 * 1000 && entry.data) {
          setCalendarData(entry.data);
        }
      } catch {}
    }

    setSyncLoading(true);
    try {
      const url = `https://www.persian-calendar.com/api/calendar?year=${year}&month=${month}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Calendar API returned ${res.status}`);

      const apiData: PersianCalendarApiResponse = await res.json();
      const eventsByDay: Record<number, CalendarDayInfo> = {};
      for (const week of apiData.calendar || []) {
        for (const item of week || []) {
          if (!item.is_current_month) continue;
          const hijri = item.hijri;
          eventsByDay[item.day] = {
            occasions: (item.events || []).map((event) => ({
              title: event.title_fa,
              isHoliday: Boolean(event.is_holiday),
            })),
            isHoliday: Boolean(item.is_holiday),
            hijri: hijri ? {
              day: hijri.day,
              month: hijri.month,
              year: hijri.year,
              monthName: hijri.month_name_fa || HIJRI_MONTHS[hijri.month] || '',
              estimate: hijri.estimate,
            } : undefined,
          };
        }
      }

      const data: CalendarMonthResponse = {
        year: apiData.year,
        month: apiData.month,
        synced: true,
        source: 'Persian-Calendar.com',
        eventsByDay,
      };
      setCalendarData(data);
      try {
        const rawCache = localStorage.getItem(PERSIAN_CALENDAR_CACHE_KEY);
        const cacheMap = rawCache ? JSON.parse(rawCache) : {};
        cacheMap[cacheKey] = { ts: Date.now(), data };
        localStorage.setItem(PERSIAN_CALENDAR_CACHE_KEY, JSON.stringify(cacheMap));
      } catch {}
    } catch {
      // Keep cached data and local calendar calculations available when offline.
    } finally {
      setSyncLoading(false);
    }
  };

  useEffect(() => {
    fetchPersianCalendarMonth(currentYear, currentMonth);
  }, [currentYear, currentMonth]);

  const daysCount = useMemo(
    () => getMonthDaysCount(currentYear, currentMonth),
    [currentYear, currentMonth]
  );

  const firstDayOffset = useMemo(() => {
    const firstG = jalaliToGregorian(currentYear, currentMonth, 1);
    return getDayOffsetFromSaturday(firstG);
  }, [currentYear, currentMonth]);

  useEffect(() => {
    if (selectedDay > daysCount) setSelectedDay(daysCount);
  }, [daysCount, selectedDay]);

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
    setSelectedDay(1);
    setShowEventForm(false);
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
    setSelectedDay(1);
    setShowEventForm(false);
  };

  const handleGoToday = () => {
    setCurrentYear(todayJalali.jy);
    setCurrentMonth(todayJalali.jm);
    setSelectedDay(todayJalali.jd);
    setShowEventForm(false);
  };

  const getDayMetadata = (day: number) => {
    const gDate = jalaliToGregorian(currentYear, currentMonth, day);
    const localOcc = getOccasionsInfo(gDate, currentMonth, day);
    const syncedDay =
      calendarData && calendarData.year === currentYear && calendarData.month === currentMonth
        ? calendarData.eventsByDay?.[day]
        : undefined;

    // Merge official Persian Calendar occasions with local fallback occasions.
    const combinedOccasions: CalendarOccasion[] = [];
    if (syncedDay?.occasions?.length) {
      for (const o of syncedDay.occasions) {
        if (!combinedOccasions.some((x) => x.title === o.title)) {
          combinedOccasions.push(o);
        }
      }
    }
    for (const title of localOcc.occasions) {
      if (!combinedOccasions.some((x) => x.title === title)) {
        combinedOccasions.push({ title, isHoliday: localOcc.isHoliday });
      }
    }

    const isHoliday = Boolean(syncedDay?.isHoliday || localOcc.isHoliday || gDate.getDay() === 5);

    // Hijri calculation (synced first, fallback Intl umalqura)
    let hijri: CalendarHijriDate | undefined = syncedDay?.hijri;
    if (!hijri) {
      const h = getLunarDate(gDate);
      let hy = 1448;
      try {
        const yPart = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
          year: 'numeric',
        })
          .formatToParts(gDate)
          .find((p) => p.type === 'year')?.value;
        if (yPart) hy = parseInt(yPart, 10);
      } catch {}
      if (h.day && h.month) {
        hijri = {
          day: h.day,
          month: h.month,
          year: hy,
          monthName: HIJRI_MONTHS[h.month] || '',
        };
      }
    }

    const dayEvents = events.filter((ev) => {
      const start = new Date(ev.startDate);
      const end = new Date(ev.endDate || ev.startDate);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      const check = new Date(gDate);
      check.setHours(12, 0, 0, 0);
      return check >= start && check <= end;
    });

    const dayTasks = tasks.filter((t) => {
      if (!t.dueDate) return false;
      const td = new Date(t.dueDate);
      return isSameGregorianDay(td, gDate);
    });

    const isToday =
      currentYear === todayJalali.jy &&
      currentMonth === todayJalali.jm &&
      day === todayJalali.jd;

    return {
      gDate,
      hijri,
      occasions: combinedOccasions,
      isHoliday,
      dayEvents,
      dayTasks,
      isToday,
    };
  };

  const selectedMeta = useMemo(
    () => getDayMetadata(selectedDay),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedDay, currentYear, currentMonth, calendarData, events, tasks]
  );

  const selectedJalaliInfo = useMemo(
    () => toJalali(selectedMeta.gDate),
    [selectedMeta.gDate]
  );

  const saveEventsList = (next: UserEvent[]) => {
    setEvents(next);
    localStorage.setItem('user_events', JSON.stringify(next));
    window.dispatchEvent(new Event('events_updated'));
  };

  const openNewEventForm = () => {
    setEditingEventId(null);
    setEventTitle('');
    setEventDescription('');
    setEventColor('indigo-500');
    setShowEventForm(true);
  };

  const openEditEventForm = (ev: UserEvent) => {
    setEditingEventId(ev.id);
    setEventTitle(ev.title);
    setEventDescription(ev.description || '');
    setEventColor(ev.color || 'indigo-500');
    setShowEventForm(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = eventTitle.trim();
    if (!cleanTitle) return;

    const targetIso = jalaliToGregorian(currentYear, currentMonth, selectedDay).toISOString();

    if (editingEventId) {
      const updated = events.map((ev) =>
        ev.id === editingEventId
          ? {
              ...ev,
              title: cleanTitle,
              description: eventDescription.trim(),
              color: eventColor,
            }
          : ev
      );
      saveEventsList(updated);
    } else {
      const created: UserEvent = {
        id: 'ev_' + Date.now(),
        title: cleanTitle,
        description: eventDescription.trim(),
        startDate: targetIso,
        endDate: targetIso,
        color: eventColor,
      };
      saveEventsList([created, ...events]);
    }

    setShowEventForm(false);
    setEditingEventId(null);
    setEventTitle('');
    setEventDescription('');
  };

  const handleDeleteEvent = (id: string) => {
    saveEventsList(events.filter((ev) => ev.id !== id));
  };

  const getColorStyle = (colorKey: string) =>
    EVENT_COLORS.find((c) => c.id === colorKey) || EVENT_COLORS[0];

  const isSyncedLive =
    Boolean(calendarData?.synced) &&
    calendarData?.year === currentYear &&
    calendarData?.month === currentMonth;

  const gregorianFormatted = selectedMeta.gDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const hijriFormatted = selectedMeta.hijri
    ? `${toPersianDigits(selectedMeta.hijri.day)} ${selectedMeta.hijri.monthName} ${toPersianDigits(
        selectedMeta.hijri.year
      )}`
    : '';

  return (
    <div
      dir="rtl"
      className={`w-full font-[Vazirmatn] text-slate-900 dark:text-white ${
        compact
          ? 'grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch'
          : 'grid grid-cols-1 lg:grid-cols-12 gap-5 h-full'
      }`}
    >
      {/* Left/Top Column: Circular Calendar Grid */}
      <div
        className={`flex flex-col ${
          compact
            ? 'sm:col-span-7 gap-1.5 justify-center'
            : 'lg:col-span-7 p-4 md:p-5 rounded-3xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 gap-3.5'
        }`}
      >
        {/* Month Header & Persian Calendar Sync Pill */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="ماه قبل"
              className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <ChevronRight size={15} />
            </button>
            <h3 className={`${compact ? 'text-xs md:text-sm' : 'text-sm md:text-base'} font-black px-1 whitespace-nowrap`}>
              {MONTH_NAMES[currentMonth - 1]} {toPersianDigits(currentYear)}
            </h3>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="ماه بعد"
              className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <ChevronLeft size={15} />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fetchPersianCalendarMonth(currentYear, currentMonth, true)}
              title="همگام‌سازی مجدد با تقویم ایرانی"
              className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                isSyncedLive
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              <RefreshCw size={10} className={syncLoading ? 'animate-spin' : ''} />
              <span>{isSyncedLive ? 'تقویم ایرانی' : 'تقویم'}</span>
            </button>
            {!compact && (
              <a
                href="https://www.persian-calendar.com/"
                target="_blank"
                rel="noreferrer"
                title="منبع مناسبت‌ها و تاریخ قمری"
                className="text-[9px] text-slate-400 hover:text-indigo-500 whitespace-nowrap shrink-0"
              >
                منبع
              </a>
            )}

            <button
              type="button"
              onClick={handleGoToday}
              className="px-2.5 py-1 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-extrabold shadow-sm cursor-pointer whitespace-nowrap"
            >
              امروز
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {(compact ? WEEKDAYS_SHORT : WEEKDAYS_FULL).map((w, idx) => (
            <div
              key={w}
              className={`text-[10px] font-extrabold py-0.5 ${
                idx === 6 ? 'text-rose-500 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        {/* Circular Day Cells Grid */}
        <div className={`grid grid-cols-7 ${compact ? 'gap-y-1 gap-x-0.5' : 'gap-2'} place-items-center`}>
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`empty-${i}`} className={`w-full aspect-square ${compact ? 'max-w-[29px]' : 'max-w-[46px]'}`} />
          ))}

          {Array.from({ length: daysCount }, (_, i) => i + 1).map((day) => {
            const meta = getDayMetadata(day);
            const isSelected = selectedDay === day;
            const hasOccasion = meta.occasions.length > 0;
            const hasPersonal = meta.dayEvents.length > 0 || meta.dayTasks.length > 0;

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                title={
                  meta.occasions.length > 0
                    ? meta.occasions.map((o) => o.title).join(' | ')
                    : `${toPersianDigits(day)} ${MONTH_NAMES[currentMonth - 1]}`
                }
                className={`relative w-full aspect-square ${
                  compact ? 'max-w-[29px]' : 'max-w-[52px]'
                } rounded-full flex flex-col items-center justify-center transition-all cursor-pointer select-none ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 ring-2 ring-indigo-300 dark:ring-indigo-400/50 scale-105'
                    : meta.isToday
                    ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-2 ring-sky-500 font-black'
                    : meta.isHoliday
                    ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400'
                    : 'hover:bg-indigo-500/10 dark:hover:bg-white/10 text-slate-800 dark:text-slate-100'
                }`}
              >
                <span
                  className={`${
                    compact ? 'text-[10.5px]' : 'text-xs md:text-sm'
                  } font-extrabold leading-none tabular-nums`}
                >
                  {toPersianDigits(day)}
                </span>

                {!compact && meta.hijri && (
                  <span
                    className={`text-[9px] leading-none mt-0.5 tabular-nums ${
                      isSelected ? 'text-indigo-100' : 'text-slate-400 dark:text-slate-400'
                    }`}
                  >
                    {toPersianDigits(meta.hijri.day)}
                  </span>
                )}

                {/* Tiny circular status indicators */}
                {(hasOccasion || hasPersonal) && (
                  <div className="flex items-center gap-0.5 mt-0.5">
                    {hasOccasion && (
                      <span
                        className={`w-1 h-1 rounded-full ${
                          isSelected
                            ? 'bg-white'
                            : meta.isHoliday
                            ? 'bg-rose-500'
                            : 'bg-amber-500'
                        }`}
                      />
                    )}
                    {hasPersonal && (
                      <span
                        className={`w-1 h-1 rounded-full ${
                          isSelected ? 'bg-emerald-200' : 'bg-emerald-500'
                        }`}
                      />
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right/Bottom Column: Selected Day Inspector + Occasions + Add Personal Event */}
      <div
        className={`flex flex-col min-w-0 ${
          compact
            ? 'sm:col-span-5 rounded-2xl bg-slate-100/80 dark:bg-white/5 border border-slate-200/75 dark:border-white/10 p-2.5 gap-2'
            : 'lg:col-span-5 p-4 md:p-5 rounded-3xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 gap-3.5 overflow-y-auto custom-scrollbar'
        }`}
      >
        {/* Selected Day Header (Shamsi + Hijri + Gregorian) */}
        <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-slate-200/80 dark:border-white/10">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <CalendarDays size={compact ? 13 : 16} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className={`${compact ? 'text-[11px]' : 'text-sm md:text-base'} font-black truncate`}>
                {selectedJalaliInfo.dayName} {toPersianDigits(selectedDay)} {MONTH_NAMES[currentMonth - 1]}
                {!compact ? ` ${toPersianDigits(currentYear)}` : ''}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-[10px] md:text-[11px] text-slate-500 dark:text-slate-400">
              {hijriFormatted && (
                <span className="font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                  {hijriFormatted}
                </span>
              )}
              {selectedMeta.isHoliday && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-extrabold text-rose-600 dark:text-rose-400">تعطیل</span>
                </>
              )}
              {!compact && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono" dir="ltr">
                    {gregorianFormatted}
                  </span>
                </>
              )}
            </div>
            {compact && (
              <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-0.5 text-right" dir="ltr">
                {gregorianFormatted}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openNewEventForm}
            className={`flex items-center gap-1 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold shadow-sm cursor-pointer shrink-0 whitespace-nowrap ${
              compact ? 'px-2.5 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
            }`}
          >
            <Plus size={12} />
            <span>{compact ? 'رویداد' : 'ثبت رویداد'}</span>
          </button>
        </div>

        {/* Inline Event Creation / Edit Form */}
        {showEventForm && (
          <form
            onSubmit={handleSaveEvent}
            className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-400/30 shadow-sm space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-indigo-600 dark:text-indigo-300">
                {editingEventId ? 'ویرایش رویداد شخصی' : `رویداد جدید برای ${toPersianDigits(selectedDay)} ${MONTH_NAMES[currentMonth - 1]}`}
              </span>
              <button
                type="button"
                onClick={() => setShowEventForm(false)}
                className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
            <input
              type="text"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="عنوان رویداد یا یادآوری..."
              required
              autoFocus
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-xs font-bold outline-none focus:border-indigo-500"
            />
            {!compact && (
              <textarea
                value={eventDescription}
                onChange={(e) => setEventDescription(e.target.value)}
                placeholder="توضیحات (اختیاری)..."
                rows={2}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-xs outline-none focus:border-indigo-500 resize-none"
              />
            )}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {EVENT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setEventColor(c.id)}
                    title={c.label}
                    className={`w-5 h-5 rounded-full ${c.dot} cursor-pointer transition-transform ${
                      eventColor === c.id ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold cursor-pointer"
              >
                ذخیره
              </button>
            </div>
          </form>
        )}

        {/* Day Details Scrollable Area */}
        <div className={`space-y-1.5 overflow-y-auto custom-scrollbar ${compact ? 'flex-1 max-h-[138px]' : 'flex-1'}`}>
          {/* Synced Persian Calendar occasions */}
          {selectedMeta.occasions.length > 0 && (
            <div className="space-y-1">
              {selectedMeta.occasions.map((occ, idx) => (
                <div
                  key={idx}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
                    occ.isHoliday
                      ? 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300'
                      : 'bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <Sparkles size={12} className="shrink-0" />
                  <span className="leading-snug">{occ.title}</span>
                </div>
              ))}
            </div>
          )}

          {/* Personal User Events */}
          {selectedMeta.dayEvents.map((ev) => {
            const style = getColorStyle(ev.color);
            return (
              <div
                key={ev.id}
                className={`flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-[11px] ${style.badge}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold truncate">{ev.title}</p>
                  {ev.description && !compact && (
                    <p className="text-[10px] opacity-80 mt-0.5 line-clamp-2">{ev.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditEventForm(ev)}
                    aria-label="ویرایش رویداد"
                    className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Edit3 size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(ev.id)}
                    aria-label="حذف رویداد"
                    className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 cursor-pointer"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Tasks Due This Day */}
          {selectedMeta.dayTasks.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/90 dark:bg-white/10 border border-slate-200/80 dark:border-white/10 text-[11px]"
            >
              <CheckCircle2
                size={13}
                className={t.completed ? 'text-emerald-500 shrink-0' : 'text-indigo-500 shrink-0'}
              />
              <span className={`font-bold truncate ${t.completed ? 'line-through opacity-60' : ''}`}>
                کار: {t.title}
              </span>
            </div>
          ))}

          {/* Empty State */}
          {selectedMeta.occasions.length === 0 &&
            selectedMeta.dayEvents.length === 0 &&
            selectedMeta.dayTasks.length === 0 && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 py-1 text-center">
                مناسبت یا رویدادی برای این روز ثبت نشده است.
              </p>
            )}
        </div>
      </div>
    </div>
  );
};

export default JalaliCalendar;
