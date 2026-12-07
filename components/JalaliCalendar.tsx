
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  ChevronRight, ChevronLeft, LayoutGrid, Rows,
  Plus, X, Trash2, List, Star, 
  CheckCircle2, CalendarCheck, Edit2, Calendar as CalIcon, Search, History, ArrowLeft, ArrowRight
} from 'lucide-react';
import { toJalali, getMonthDaysCount, jalaliToGregorian, getEvents, getOccasionsInfo, toPersianDigits } from '../utils/jalali';
import { Task, UserEvent } from '../types';
import JalaliDatePicker from './JalaliDatePicker';

type ViewMode = 'grid' | 'linear';

const EVENT_COLORS = [
    { id: 'blue', bg: 'bg-blue-500', shadow: 'shadow-blue-500/40', label: 'آبی' },
    { id: 'green', bg: 'bg-emerald-500', shadow: 'shadow-emerald-500/40', label: 'سبز' },
    { id: 'red', bg: 'bg-rose-500', shadow: 'shadow-rose-500/40', label: 'قرمز' },
    { id: 'purple', bg: 'bg-purple-500', shadow: 'shadow-purple-500/40', label: 'بنفش' },
    { id: 'orange', bg: 'bg-orange-500', shadow: 'shadow-orange-500/40', label: 'نارنجی' },
];

export default function JalaliCalendar() {
  const today = new Date();
  const jToday = toJalali(today);
  
  const [currentMonth, setCurrentMonth] = useState(jToday.jm);
  const [currentYear, setCurrentYear] = useState(jToday.jy);
  const [selectedDay, setSelectedDay] = useState(jToday.jd);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  
  const [userEvents, setUserEvents] = useState<UserEvent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeDayRef = useRef<HTMLButtonElement>(null);

  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  
  const [newEvent, setNewEvent] = useState({
      title: '',
      startDate: new Date().toISOString(),
      endDate: new Date().toISOString(),
      color: 'bg-blue-500',
  });
  
  const [showStartPicker, setShowStartPicker] = useState(false);
  const startBtnRef = useRef<HTMLButtonElement>(null);
  const endBtnRef = useRef<HTMLButtonElement>(null);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [showAllEventsList, setShowAllEventsList] = useState(false);
  const [eventSearchQuery, setEventSearchQuery] = useState('');
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const monthNames = [
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
  ];

  const getHijriParts = (date: Date) => {
    try {
      const parts = new Intl.DateTimeFormat('fa-IR-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).formatToParts(date);

      const day = parts.find(p => p.type === 'day')?.value || '';
      const month = parts.find(p => p.type === 'month')?.value || '';
      const year = parts.find(p => p.type === 'year')?.value || '';
      return { day, month, year };
    } catch (e) {
      return { day: '', month: '', year: '' };
    }
  };

  const getHeaderOtherDates = () => {
    try {
      const daysCount = getMonthDaysCount(currentYear, currentMonth);
      const gStart = jalaliToGregorian(currentYear, currentMonth, 1);
      const gEnd = jalaliToGregorian(currentYear, currentMonth, daysCount);

      const gStartYear = gStart.getFullYear();
      const gEndYear = gEnd.getFullYear();
      const gMonthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const gStartMonth = gMonthNames[gStart.getMonth()];
      const gEndMonth = gMonthNames[gEnd.getMonth()];

      let miladiText = "";
      if (gStartYear === gEndYear) {
         if (gStartMonth === gEndMonth) {
            miladiText = `${gStartMonth} ${gStartYear}`;
         } else {
            miladiText = `${gStartMonth} - ${gEndMonth} ${gStartYear}`;
         }
      } else {
         miladiText = `${gStartMonth} ${gStartYear} - ${gEndMonth} ${gEndYear}`;
      }

      const getIslamicFormatted = (date: Date) => {
        try {
          const parts = new Intl.DateTimeFormat('fa-IR-u-ca-islamic-umalqura', {
            month: 'long',
            year: 'numeric'
          }).formatToParts(date);
          const month = parts.find(p => p.type === 'month')?.value || '';
          const year = parts.find(p => p.type === 'year')?.value || '';
          return { month, year };
        } catch {
          return { month: '', year: '' };
        }
      };

      const qStart = getIslamicFormatted(gStart);
      const qEnd = getIslamicFormatted(gEnd);

      let qamariText = "";
      if (qStart.year === qEnd.year) {
         if (qStart.month === qEnd.month) {
            qamariText = `${qStart.month} ${qStart.year}`;
         } else {
            qamariText = `${qStart.month} / ${qEnd.month} ${qStart.year}`;
         }
      } else {
         qamariText = `${qStart.month} ${qStart.year} - ${qEnd.month} ${qEnd.year}`;
      }

      return { miladiText, qamariText };
    } catch (e) {
      return { miladiText: "", qamariText: "" };
    }
  };

  useEffect(() => {
    const loadData = () => {
        const savedEvents = localStorage.getItem('user_events');
        if (savedEvents) setUserEvents(JSON.parse(savedEvents));
        
        const savedTasks = localStorage.getItem('tasks_v2');
        if (savedTasks) setTasks(JSON.parse(savedTasks));
    };
    loadData();
    window.addEventListener('events_updated', loadData);
    window.addEventListener('tasks_updated', loadData);
    return () => {
        window.removeEventListener('events_updated', loadData);
        window.removeEventListener('tasks_updated', loadData);
    };
  }, []);

  useEffect(() => {
    if (viewMode === 'linear' && activeDayRef.current && scrollContainerRef.current) {
        activeDayRef.current.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
            inline: 'center'
        });
    }
  }, [viewMode, selectedDay, currentMonth, currentYear]);

  const daysCount = getMonthDaysCount(currentYear, currentMonth);
  const firstDayDate = jalaliToGregorian(currentYear, currentMonth, 1);
  const firstDayOfWeek = (firstDayDate.getDay() + 1) % 7; 

  const nextMonth = () => {
    if (currentMonth === 12) { setCurrentMonth(1); setCurrentYear(currentYear + 1); }
    else { setCurrentMonth(currentMonth + 1); }
  };

  const prevMonth = () => {
    if (currentMonth === 1) { setCurrentMonth(12); setCurrentYear(currentYear - 1); }
    else { setCurrentMonth(currentMonth - 1); }
  };

  const goToToday = () => {
      setCurrentMonth(jToday.jm);
      setCurrentYear(jToday.jy);
      setSelectedDay(jToday.jd);
  };

  const getDayInfo = (day: number) => {
    const gDate = jalaliToGregorian(currentYear, currentMonth, day);
    const time = gDate.setHours(0,0,0,0);
    const dateStr = gDate.toLocaleDateString('en-CA');
    const occInfo = getOccasionsInfo(gDate, currentMonth, day);
    
    return {
        userEvents: userEvents.filter(ev => {
            const start = new Date(ev.startDate).setHours(0,0,0,0);
            const end = new Date(ev.endDate).setHours(23,59,59,999);
            return time >= start && time <= end;
        }),
        tasks: tasks.filter(t => t.dueDate.split('T')[0] === dateStr),
        staticEvents: occInfo.occasions,
        isHoliday: occInfo.isHoliday
    };
  };

  const filteredSortedEvents = useMemo(() => {
      const now = Date.now();
      const filtered = userEvents.filter(ev => 
        ev.title.toLowerCase().includes(eventSearchQuery.toLowerCase())
      );

      const active = filtered.filter(ev => new Date(ev.endDate).setHours(23,59,59,999) >= now)
        .sort((a,b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
      
      const finished = filtered.filter(ev => new Date(ev.endDate).setHours(23,59,59,999) < now)
        .sort((a,b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());

      return { active, finished };
  }, [userEvents, eventSearchQuery]);

  const handleSaveEvent = (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!newEvent.title.trim()) return;

      let updated: UserEvent[];
      if (editingEventId) {
          updated = userEvents.map(ev => ev.id === editingEventId 
              ? { ...ev, title: newEvent.title, color: newEvent.color, startDate: newEvent.startDate, endDate: newEvent.endDate } 
              : ev
          );
      } else {
          const newEv: UserEvent = {
              id: Date.now().toString(),
              title: newEvent.title,
              startDate: newEvent.startDate,
              endDate: newEvent.endDate,
              color: newEvent.color,
          };
          updated = [...userEvents, newEv];
      }

      setUserEvents(updated);
      localStorage.setItem('user_events', JSON.stringify(updated));
      window.dispatchEvent(new Event('events_updated'));
      setShowEventModal(false);
      setEditingEventId(null);
  };

  const deleteEvent = (id: string) => {
      if (confirm('آیا این رویداد حذف شود؟')) {
          const updated = userEvents.filter(e => e.id !== id);
          setUserEvents(updated);
          localStorage.setItem('user_events', JSON.stringify(updated));
          window.dispatchEvent(new Event('events_updated'));
      }
  };

  const formatJDate = (iso: string) => {
      try {
          const d = toJalali(new Date(iso));
          return `${toPersianDigits(d.jd)} ${d.monthName}`;
      } catch { return '-'; }
  };

  const openAddModal = () => {
    const selectedG = jalaliToGregorian(currentYear, currentMonth, selectedDay);
    setEditingEventId(null);
    setNewEvent({
        title: '',
        startDate: selectedG.toISOString(),
        endDate: selectedG.toISOString(),
        color: 'bg-blue-500'
    });
    setShowEventModal(true);
  };

  const openEditModal = (ev: UserEvent) => {
    setEditingEventId(ev.id);
    setNewEvent({
        title: ev.title,
        startDate: ev.startDate,
        endDate: ev.endDate,
        color: ev.color
    });
    setShowEventModal(true);
  };

  return (
    <div className="glass-container rounded-[2rem] overflow-visible flex flex-col font-[Vazirmatn] h-auto xl:h-full xl:max-h-[500px] relative z-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 p-3 sm:p-4 border-b border-white/10 bg-black/20 z-20 shrink-0 rounded-t-[2rem]">
          <div className="flex items-center gap-1 sm:gap-2 bg-black/30 backdrop-blur-md rounded-xl p-0.5 sm:p-1 border border-white/5 shadow-inner w-full sm:w-auto justify-between sm:justify-start">
              <button type="button" onClick={prevMonth} className="p-1 sm:p-1.5 hover:bg-white/10 rounded-lg transition-all active:scale-95 text-white/70 hover:text-white"><ChevronRight size={14} className="sm:w-4 sm:h-4" /></button>
              <div className="font-bold px-1 sm:px-2 min-w-[130px] sm:min-w-[190px] text-center select-none text-blue-300 flex flex-col justify-center items-center">
                  <div className="text-[10px] sm:text-xs leading-none">
                      {monthNames[currentMonth - 1]} <span>{toPersianDigits(currentYear)}</span>
                  </div>
                  <div className="text-[7px] sm:text-[8px] font-medium opacity-55 leading-none mt-1" dir="rtl">
                      {getHeaderOtherDates().miladiText} | {getHeaderOtherDates().qamariText}
                  </div>
              </div>
              <button type="button" onClick={nextMonth} className="p-1 sm:p-1.5 hover:bg-white/10 rounded-lg transition-all active:scale-95 text-white/70 hover:text-white"><ChevronLeft size={14} className="sm:w-4 sm:h-4" /></button>
              <div className="w-px h-3 sm:h-4 bg-white/10 mx-0.5 sm:mx-1"></div>
              <button type="button" onClick={goToToday} className="p-1 sm:p-1.5 hover:bg-blue-600/20 text-blue-300 rounded-lg transition-all active:scale-95" title="امروز"><CalendarCheck size={14} className="sm:w-4 sm:h-4" /></button>
          </div>
          
          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
              <div className="flex bg-black/30 p-1 rounded-xl border border-white/5">
                  <button type="button" onClick={() => { setViewMode('grid'); setShowAllEventsList(false); }} className={`p-1 sm:p-1.5 rounded-lg transition-all ${viewMode === 'grid' && !showAllEventsList ? 'bg-blue-600 text-white shadow-lg' : 'text-white/40'}`}><LayoutGrid size={12} className="sm:w-3.5 sm:h-3.5" /></button>
                  <button type="button" onClick={() => { setViewMode('linear'); setShowAllEventsList(false); }} className={`p-1 sm:p-1.5 rounded-lg transition-all ${viewMode === 'linear' && !showAllEventsList ? 'bg-blue-600 text-white shadow-lg' : 'text-white/40'}`}><Rows size={12} className="sm:w-3.5 sm:h-3.5" /></button>
              </div>
              <button type="button" onClick={() => setShowAllEventsList(!showAllEventsList)} className={`p-1 sm:p-1.5 rounded-lg transition-all ${showAllEventsList ? 'bg-purple-600 text-white shadow-lg' : 'bg-white/5 text-white/40'}`} title="لیست رویدادها"><List size={14} className="sm:w-4 sm:h-4" /></button>
          </div>
      </div>

      <div className={`flex-1 flex min-h-0 overflow-visible ${viewMode === 'linear' ? 'flex-col' : 'flex-col xl:flex-row'}`}>
        
        {/* Calendar Column */}
        <div className={`p-2 sm:p-4 border-white/5 ${viewMode === 'linear' ? 'w-full overflow-y-auto custom-scrollbar' : 'flex-1 xl:border-l overflow-visible'} ${showAllEventsList ? 'hidden' : 'block'}`}>
            {viewMode === 'grid' ? (
                <div className="animate-in fade-in duration-300 relative max-w-sm sm:max-w-md md:max-w-xl lg:max-w-none mx-auto w-full">
                    <div className="grid grid-cols-7 gap-0.5 sm:gap-1 text-center mb-1.5">
                        {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map(d => (
                            <div key={d} className="text-[8px] xs:text-[10px] sm:text-xs font-bold text-white/30">{d}</div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
                        {[...Array(firstDayOfWeek)].map((_, i) => <div key={`e-${i}`} className="aspect-square" />)}
                        {[...Array(daysCount)].map((_, i) => {
                            const day = i + 1;
                            const isToday = day === jToday.jd && currentMonth === jToday.jm && currentYear === jToday.jy;
                            const isSelected = day === selectedDay;
                            const info = getDayInfo(day);
                            const isHoliday = info.isHoliday;
                            
                            return (
                                <div 
                                    key={day} 
                                    className="relative"
                                    onMouseEnter={() => setHoveredDay(day)}
                                    onMouseLeave={() => setHoveredDay(null)}
                                >
                                    <button
                                        onClick={() => setSelectedDay(day)}
                                        className={`aspect-square w-full flex flex-col justify-between items-center py-1 sm:py-1.5 px-1 rounded-xl text-[10px] sm:text-xs transition-all border active:scale-95
                                        ${isSelected 
                                            ? 'bg-blue-600 text-white border-blue-400 shadow-xl z-20 scale-[1.03]' 
                                            : isToday ? 'bg-blue-500/20 border-blue-500/40 text-blue-100' : 'bg-slate-900/30 border-white/5 hover:bg-white/10 text-white/90'
                                        }`}
                                    >
                                        {/* Row with Hijri Qamari (left corner) and Gregorian (right corner) */}
                                        <div className="flex justify-between w-full px-0.5 sm:px-1 text-[7px] xs:text-[8px] sm:text-[9.5px] leading-none select-none">
                                            <span className={`${isSelected ? 'text-amber-100 font-extrabold' : 'text-amber-400/80 font-semibold'} tracking-tighter`}>
                                                {getHijriParts(jalaliToGregorian(currentYear, currentMonth, day)).day}
                                            </span>
                                            <span className={`font-sans ${isSelected ? 'text-sky-100 font-extrabold' : 'text-sky-400/70 font-semibold'} tracking-tighter`}>
                                                {jalaliToGregorian(currentYear, currentMonth, day).getDate()}
                                            </span>
                                        </div>

                                        {/* Center large Shamsi day with maximum separation */}
                                        <span className={`font-black text-xs xs:text-sm sm:text-base md:text-lg lg:text-xl leading-none block my-auto select-none ${isHoliday && !isSelected ? 'text-rose-400' : ''}`}>
                                            {toPersianDigits(day)}
                                        </span>

                                        {/* Row with indicators */}
                                        <div className="w-full flex justify-center gap-0.5 leading-none h-1 mb-0.5">
                                            {info.tasks.length > 0 && <div className={`w-0.5 h-0.5 xs:w-1 xs:h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-emerald-400'}`} />}
                                            {info.userEvents.length > 0 && <div className={`w-0.5 h-0.5 xs:w-1 xs:h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-blue-400'}`} />}
                                        </div>
                                    </button>

                                    {hoveredDay === day && (info.userEvents.length > 0 || info.tasks.length > 0 || info.staticEvents.length > 0) && (
                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-40 bg-slate-900/95 border border-white/20 rounded-xl p-2 z-[100] shadow-2xl animate-in zoom-in-95 pointer-events-none">
                                            <div className="space-y-1">
                                                {info.staticEvents.map((ev, idx) => (
                                                    <div key={idx} className="flex items-center gap-1.5 text-[9px] text-red-300 font-bold">
                                                        <Star size={8} className="fill-current"/> {ev}
                                                    </div>
                                                ))}
                                                {info.userEvents.map(ev => (
                                                    <div key={ev.id} className="flex items-center gap-1.5 text-[9px] text-blue-200">
                                                        <div className={`w-1.5 h-1.5 rounded-full ${ev.color}`}></div>
                                                        <span className="truncate">{ev.title}</span>
                                                    </div>
                                                ))}
                                                {info.tasks.map(t => (
                                                    <div key={t.id} className="flex items-center gap-1.5 text-[9px] text-emerald-300">
                                                        <CheckCircle2 size={8} />
                                                        <span className="truncate">{t.title}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div ref={scrollContainerRef} className="flex gap-2 overflow-x-auto pb-4 custom-scrollbar-hidden animate-in slide-in-from-right-2">
                    {[...Array(daysCount)].map((_, i) => {
                        const day = i + 1;
                        const gDate = jalaliToGregorian(currentYear, currentMonth, day);
                        const isTodayString = gDate.toDateString() === new Date().toDateString();
                        const isSelected = day === selectedDay;
                        const info = getDayInfo(day);
                        const jDate = toJalali(gDate);
                        
                        return (
                            <button 
                                key={i} 
                                ref={isSelected ? activeDayRef : null}
                                onClick={() => setSelectedDay(day)}
                                className={`w-14 h-14 sm:w-16 sm:h-16 aspect-square rounded-2xl flex flex-col items-center justify-between py-1.5 sm:py-2 px-1.5 border transition-all shrink-0 ${
                                    isSelected 
                                        ? 'bg-blue-600 border-blue-400 shadow-xl scale-105 z-10 text-white' 
                                        : isTodayString ? 'bg-blue-500/20 border-blue-500/40 text-blue-100' : 'bg-slate-900/30 border-white/5 hover:bg-slate-900 text-white/90'
                                }`}
                            >
                                {/* Row showing Qamari (left) and Gregorian (right) */}
                                <div className="flex justify-between w-full px-0.5 sm:px-1 text-[7px] xs:text-[8px] sm:text-[9.5px] leading-none select-none">
                                    <span className={`${isSelected ? 'text-amber-100 font-extrabold' : 'text-amber-400/80 font-semibold'} tracking-tighter`}>
                                        {getHijriParts(gDate).day}
                                    </span>
                                    <span className={`font-sans ${isSelected ? 'text-sky-100 font-extrabold' : 'text-sky-400/70 font-semibold'} tracking-tighter`}>
                                        {gDate.getDate()}
                                    </span>
                                </div>

                                {/* Main Jalali Day Number with spacing */}
                                <span className={`text-sm sm:text-base tracking-tight font-black leading-none my-auto ${isSelected ? 'text-white' : ''}`}>{toPersianDigits(day)}</span>

                                <span className="text-[7.5px] opacity-40 leading-none block font-mono">
                                    {jDate.dayName.charAt(0)}
                                </span>

                                <div className="flex gap-0.5 pb-0.5">
                                    {info.userEvents.length > 0 && <div className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-blue-400'}`} />}
                                    {info.tasks.length > 0 && <div className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-emerald-400'}`} />}
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>

        {/* Details Column */}
        <div className={`bg-black/10 flex flex-col gap-3 min-h-0 overflow-hidden animate-in rounded-b-[2rem] ${showAllEventsList ? 'xl:rounded-br-[2rem]' : 'xl:rounded-br-none'} xl:rounded-bl-[2rem] ${viewMode === 'linear' ? 'w-full flex-1 p-6' : 'w-full xl:w-80 p-4'} ${showAllEventsList ? 'xl:flex-1' : ''}`}>
            {showAllEventsList ? (
                <div className="space-y-4 flex flex-col h-full">
                    <div className="flex flex-col gap-3 shrink-0">
                        <h3 className="text-xs font-bold text-blue-400 flex items-center gap-2"><List size={14}/> مدیریت رویدادها</h3>
                        <div className="relative">
                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 opacity-30" size={12}/>
                            <input 
                                value={eventSearchQuery}
                                onChange={(e) => setEventSearchQuery(e.target.value)}
                                placeholder="جستجو در رویدادها..."
                                className="w-full bg-black/30 border border-white/5 rounded-xl py-2.5 pr-9 pl-4 text-[11px] focus:outline-none focus:border-purple-500 transition-all"
                            />
                        </div>
                    </div>

                    <div className="flex-1 space-y-6 overflow-y-auto custom-scrollbar">
                        <div className="space-y-2">
                            <h4 className="text-[10px] opacity-40 font-bold flex items-center gap-2"><CalIcon size={12}/> رویدادهای پیش رو</h4>
                            {filteredSortedEvents.active.length === 0 ? (
                                <p className="text-[10px] opacity-20 text-center py-4">رویداد فعالی نیست</p>
                            ) : (
                                filteredSortedEvents.active.map(ev => (
                                    <div key={ev.id} className="p-3 rounded-xl bg-white/5 border border-white/5 flex justify-between items-center group hover:bg-white/10 transition-colors">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className={`w-1 h-5 rounded-full ${ev.color}`}></div>
                                            <div className="truncate">
                                                <p className="text-[11px] font-bold truncate">{ev.title}</p>
                                                <p className="text-[9px] opacity-40">{formatJDate(ev.startDate)} تا {formatJDate(ev.endDate)}</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => openEditModal(ev)} className="p-1.5 text-blue-400 hover:bg-blue-500/10 rounded-lg"><Edit2 size={14}/></button>
                                            <button onClick={() => deleteEvent(ev.id)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg"><Trash2 size={14}/></button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="space-y-2 opacity-50 grayscale-[0.5]">
                            <h4 className="text-[10px] opacity-40 font-bold flex items-center gap-2"><History size={12}/> تاریخچه رویدادها</h4>
                            {filteredSortedEvents.finished.length === 0 ? (
                                <p className="text-[10px] opacity-20 text-center py-2 italic">موردی یافت نشد</p>
                            ) : (
                                filteredSortedEvents.finished.map(ev => (
                                    <div key={ev.id} className="p-3 rounded-xl bg-white/5 border border-white/5 flex justify-between items-center group hover:bg-white/10 transition-colors">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className={`w-1 h-5 rounded-full bg-slate-500`}></div>
                                            <div className="truncate">
                                                <p className="text-[11px] font-bold truncate opacity-60">{ev.title}</p>
                                                <p className="text-[9px] opacity-30">{formatJDate(ev.startDate)}</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => openEditModal(ev)} className="p-1.5 text-blue-400 hover:bg-blue-500/10 rounded-lg"><Edit2 size={14}/></button>
                                            <button onClick={() => deleteEvent(ev.id)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg"><Trash2 size={14}/></button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            ) : (() => {
                const selectedGDate = jalaliToGregorian(currentYear, currentMonth, selectedDay);
                const selectedHijri = getHijriParts(selectedGDate);
                const miladiMonthNames = [
                  "ژانویه", "فوریه", "مارس", "آوریل", "مه", "ژوئن", 
                  "ژوئیه", "اوت", "سپتامبر", "اکتبر", "نوامبر", "دسامبر"
                ];
                const miladiDay = selectedGDate.getDate();
                const miladiMonth = miladiMonthNames[selectedGDate.getMonth()];
                const miladiYear = selectedGDate.getFullYear();
                const miladiFormatted = `${miladiDay} ${miladiMonth} ${miladiYear}`;

                const qamariDay = selectedHijri.day;
                const qamariMonth = selectedHijri.month;
                const qamariYear = selectedHijri.year;
                const qamariFormatted = `${qamariDay} ${qamariMonth} ${qamariYear}`;

                return (
                    <div className="flex flex-col h-full min-h-0 overflow-hidden gap-3">
                        <div className="flex justify-between items-center bg-black/10 p-3 rounded-2xl border border-white/5 shadow-inner shrink-0">
                            <div className="flex flex-col">
                                <h4 className="text-xs font-black text-white flex flex-col gap-0.5 leading-tight">
                                    <span className="text-blue-300 font-black text-sm">{toPersianDigits(selectedDay)} {monthNames[currentMonth - 1]}</span>
                                    <span className="text-[10px] text-zinc-400 font-normal">
                                        {miladiFormatted} میلادی | {qamariFormatted} قمری
                                    </span>
                                </h4>
                                <p className="text-[9px] opacity-50 font-bold mt-1">{toJalali(selectedGDate).dayName}</p>
                            </div>
                            <button 
                                onClick={openAddModal} 
                                className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg transition-all active:scale-95 shrink-0"
                            >
                                <Plus size={18}/>
                            </button>
                        </div>

                        <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-0.5 pb-2">
                            {getDayInfo(selectedDay).staticEvents.map((ev, i) => (
                                <div key={i} className="text-[11px] bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2">
                                    <Star size={14} className="text-amber-400 fill-amber-400 shrink-0"/>
                                    <span className="text-amber-200 font-bold">{ev}</span>
                                </div>
                            ))}
                            
                            {getDayInfo(selectedDay).userEvents.map(ev => (
                                <div key={ev.id} className="p-3.5 rounded-xl bg-white/5 border border-white/5 flex justify-between items-center group hover:bg-white/10 transition-all animate-in fade-in slide-in-from-bottom-2">
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                        <div className={`w-2.5 h-2.5 rounded-full ${ev.color} shadow-sm`}></div>
                                        <div className="min-w-0">
                                            <p className="text-[11px] font-bold truncate">{ev.title}</p>
                                            <p className="text-[9px] opacity-40">{formatJDate(ev.startDate)} تا {formatJDate(ev.endDate)}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => openEditModal(ev)} className="p-1.5 text-blue-400 hover:bg-blue-500/10 rounded-lg"><Edit2 size={14}/></button>
                                        <button onClick={() => deleteEvent(ev.id)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg"><Trash2 size={14}/></button>
                                    </div>
                                </div>
                            ))}

                            {getDayInfo(selectedDay).tasks.map(t => {
                                const handleTaskClick = () => {
                                    window.dispatchEvent(new Event('switch_tab_to_tasks'));
                                    window.dispatchEvent(new CustomEvent('trigger_edit_task', { detail: t }));
                                };
                                return (
                                    <div 
                                        key={t.id} 
                                        onClick={handleTaskClick}
                                        title="برای ویرایش کلیک کنید"
                                        className="cursor-pointer hover:bg-emerald-500/20 hover:border-emerald-500/40 transition-all text-[11px] bg-emerald-500/10 border border-emerald-500/25 p-3 rounded-xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 group/taskitem w-full"
                                    >
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                            <CheckCircle2 size={14} className="text-emerald-400 shrink-0"/>
                                            <span className="text-emerald-200 truncate font-medium group-hover/taskitem:text-white transition-colors">{t.title}</span>
                                        </div>
                                        <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded opacity-0 group-hover/taskitem:opacity-100 transition-opacity whitespace-nowrap shrink-0">ویرایش</span>
                                    </div>
                                );
                            })}

                            {getDayInfo(selectedDay).staticEvents.length === 0 && 
                             getDayInfo(selectedDay).userEvents.length === 0 && 
                             getDayInfo(selectedDay).tasks.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-12 opacity-20">
                                    <CalendarCheck size={32} />
                                    <p className="text-[11px] font-bold mt-2">برنامه‌ای برای امروز نیست</p>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })()}
        </div>
      </div>

      {/* Improved Event Modal */}
      {showEventModal && createPortal(
          <div className="fixed inset-0 z-[1000] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 font-[Vazirmatn]">
              <form onSubmit={handleSaveEvent} className="w-full max-w-sm bg-[#1e293b]/95 backdrop-blur-2xl border border-white/10 p-7 rounded-[2.5rem] shadow-2xl space-y-6 animate-in zoom-in-95 text-white">
                  <div className="flex justify-between items-center">
                      <h3 className="font-black text-lg text-white">{editingEventId ? 'ویرایش رویداد' : 'ثبت رویداد جدید'}</h3>
                      <button type="button" onClick={() => setShowEventModal(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/70 hover:text-white"><X size={20}/></button>
                  </div>
                  
                  <div className="space-y-5">
                      <div>
                          <label className="text-[10px] opacity-40 block mb-2 font-bold mr-1 text-white/50">عنوان رویداد</label>
                          <input 
                            autoFocus
                            value={newEvent.title} 
                            onChange={e => setNewEvent({...newEvent, title: e.target.value})} 
                            placeholder="مثلا: پیگیری ثبت نام..." 
                            className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-3 text-sm focus:outline-none focus:border-blue-500 transition-all font-bold placeholder:opacity-20 text-white" 
                          />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                          <div className="relative">
                            <label className="text-[10px] opacity-40 block mb-2 font-bold mr-1 text-white/50">شروع</label>
                            <button 
                                type="button"
                                ref={startBtnRef} onClick={() => { setShowStartPicker(!showStartPicker); setShowEndPicker(false); }}
                                className={`w-full bg-black/40 border rounded-2xl px-4 py-3 text-xs flex justify-between items-center transition-all ${showStartPicker ? 'border-blue-500 text-blue-400' : 'border-white/10 text-blue-300'}`}
                            >
                                <span className="font-black">{formatJDate(newEvent.startDate)}</span>
                                <CalIcon size={14} className="opacity-40" />
                            </button>
                            {showStartPicker && (
                                    <JalaliDatePicker 
                                        value={newEvent.startDate} 
                                        onChange={(d) => setNewEvent({...newEvent, startDate: d})} 
                                        onClose={() => setShowStartPicker(false)} 
                                        anchorEl={startBtnRef.current}
                                    />
                                )}
                          </div>
                          <div className="relative">
                            <label className="text-[10px] opacity-40 block mb-2 font-bold mr-1 text-white/50">پایان</label>
                            <button 
                                type="button"
                                ref={endBtnRef} onClick={() => { setShowEndPicker(!showEndPicker); setShowStartPicker(false); }}
                                className={`w-full bg-black/40 border rounded-2xl px-4 py-3 text-xs flex justify-between items-center transition-all ${showEndPicker ? 'border-blue-500 text-blue-400' : 'border-white/10 text-blue-300'}`}
                            >
                                <span className="font-black">{formatJDate(newEvent.endDate)}</span>
                                <CalIcon size={14} className="opacity-40" />
                            </button>
                            {showEndPicker && (
                                    <JalaliDatePicker 
                                        value={newEvent.endDate} 
                                        onChange={(d) => setNewEvent({...newEvent, endDate: d})} 
                                        onClose={() => setShowEndPicker(false)} 
                                        anchorEl={endBtnRef.current}
                                    />
                                )}
                          </div>
                      </div>

                      <div>
                          <label className="text-[10px] opacity-40 block mb-3 font-bold mr-1 text-white/50">انتخاب تم رنگی</label>
                          <div className="flex justify-between items-center px-2">
                            {EVENT_COLORS.map(c => (
                                <button 
                                    key={c.id} 
                                    type="button"
                                    onClick={() => setNewEvent({...newEvent, color: c.bg})} 
                                    className={`w-9 h-9 rounded-full ${c.bg} transition-all relative ${newEvent.color === c.bg ? 'scale-110 shadow-lg' : 'opacity-40 hover:opacity-100 hover:scale-105'}`} 
                                    title={c.label}
                                >
                                    {newEvent.color === c.bg && <div className="absolute inset-0 flex items-center justify-center text-white"><CheckCircle2 size={16} /></div>}
                                </button>
                            ))}
                          </div>
                      </div>
                  </div>

                  <div className="flex gap-3 pt-4 text-white">
                    <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-500 py-3.5 rounded-2xl text-sm font-black shadow-xl shadow-blue-600/30 transition-all active:scale-95">ذخیره رویداد</button>
                    <button type="button" onClick={() => setShowEventModal(false)} className="px-6 bg-white/5 hover:bg-white/10 py-3.5 rounded-2xl text-sm font-bold transition-all text-white/80 hover:text-white">لغو</button>
                  </div>
              </form>
          </div>,
          document.body
      )}
    </div>
  );
};
