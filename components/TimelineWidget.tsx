
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MoveHorizontal, ZoomIn, ZoomOut, Clock, Calendar as CalIcon, ChevronRight, ChevronLeft, Bell, BellRing, CheckCircle2 } from 'lucide-react';
import { toJalali } from '../utils/jalali';
import { Task, NewsItem, UserEvent } from '../types';

type ViewMode = 'month' | 'week' | 'day';

const TimelineWidget: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [userEvents, setUserEvents] = useState<UserEvent[]>([]);

  useEffect(() => {
    const loadData = () => {
      const savedTasks = localStorage.getItem('tasks_v2');
      if (savedTasks) setTasks(JSON.parse(savedTasks));
      
      const savedEvents = localStorage.getItem('user_events');
      if (savedEvents) setUserEvents(JSON.parse(savedEvents));

      // News are fetched dynamically in NewsWidget, but we show markers if available in memory
    };
    loadData();
    window.addEventListener('tasks_updated', loadData);
    window.addEventListener('events_updated', loadData);
    return () => {
        window.removeEventListener('tasks_updated', loadData);
        window.removeEventListener('events_updated', loadData);
    };
  }, []);

  const timelineDays = useMemo(() => {
    const days = [];
    let count = viewMode === 'month' ? 30 : viewMode === 'week' ? 7 : 1;
    let offset = viewMode === 'month' ? -15 : viewMode === 'week' ? -3 : 0;

    for (let i = 0; i < count; i++) {
      const d = new Date(currentDate);
      d.setDate(currentDate.getDate() + offset + i);
      days.push(d);
    }
    return days;
  }, [currentDate, viewMode]);

  const handleStart = (clientX: number) => {
    setIsDragging(true);
    setStartX(clientX);
  };

  const handleMove = (clientX: number) => {
    if (!isDragging) return;
    const walk = (clientX - startX);
    if (Math.abs(walk) > 50) {
        const direction = walk > 0 ? -1 : 1;
        const newDate = new Date(currentDate);
        newDate.setDate(currentDate.getDate() + direction);
        setCurrentDate(newDate);
        setStartX(clientX);
    }
  };

  const getDayMeta = (date: Date) => {
    const dStr = date.toLocaleDateString('en-CA');
    const time = date.getTime();
    
    const dayTasks = tasks.filter(t => t.dueDate.split('T')[0] === dStr);
    
    const userEventRanges = userEvents.filter(ev => {
        const start = new Date(ev.startDate).setHours(0,0,0,0);
        const end = new Date(ev.endDate).setHours(23,59,59,999);
        return time >= start && time <= end;
    });

    return { dayTasks, userEventRanges };
  };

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

  const getHeaderOtherDates = (date: Date) => {
    try {
      const gStart = new Date(date);
      gStart.setDate(1);
      const gEnd = new Date(date);
      gEnd.setMonth(gEnd.getMonth() + 1);
      gEnd.setDate(0);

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

      const getIslamicFormatted = (d: Date) => {
        try {
          const parts = new Intl.DateTimeFormat('fa-IR-u-ca-islamic-umalqura', {
            month: 'long',
            year: 'numeric'
          }).formatToParts(d);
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

  const currentJalali = toJalali(currentDate);

  return (
    <div className="flex flex-col h-full gap-4 select-none group/tl font-[Vazirmatn]">
      <div className="flex justify-between items-center bg-white/5 backdrop-blur-xl border border-white/10 p-3 rounded-2xl">
        <div className="flex items-center gap-3">
            <div className="bg-blue-600/20 p-2 rounded-lg text-blue-400">
                <Clock size={18} className="animate-pulse" />
            </div>
            <div>
                <h4 className="text-sm font-bold text-white">{currentJalali.monthName} {currentJalali.jy}</h4>
                <p className="text-[9px] text-blue-300 opacity-60 leading-none mt-1" dir="rtl">
                    {getHeaderOtherDates(currentDate).miladiText} | {getHeaderOtherDates(currentDate).qamariText}
                </p>
            </div>
        </div>
        <div className="flex gap-1 bg-black/20 p-1 rounded-xl">
            <button onClick={() => setViewMode('month')} className={`p-2 rounded-lg transition-all ${viewMode === 'month' ? 'bg-blue-600 text-white' : 'text-white/40 hover:text-white'}`}><ZoomOut size={14}/></button>
            <button onClick={() => setViewMode('week')} className={`p-2 rounded-lg transition-all ${viewMode === 'week' ? 'bg-blue-600 text-white' : 'text-white/40 hover:text-white'}`}><MoveHorizontal size={14}/></button>
            <button onClick={() => setViewMode('day')} className={`p-2 rounded-lg transition-all ${viewMode === 'day' ? 'bg-blue-600 text-white' : 'text-white/40 hover:text-white'}`}><ZoomIn size={14}/></button>
        </div>
      </div>

      <div 
        className="flex-1 bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col cursor-grab active:cursor-grabbing transition-all hover:bg-white/10"
        onMouseDown={(e) => handleStart(e.pageX)}
        onMouseMove={(e) => handleMove(e.pageX)}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
        onTouchStart={(e) => handleStart(e.touches[0].pageX)}
        onTouchMove={(e) => handleMove(e.touches[0].pageX)}
        onTouchEnd={() => setIsDragging(false)}
      >
        <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-white/10 -translate-y-1/2"></div>
        
        <div className="flex-1 flex items-center justify-around px-4 relative">
            {timelineDays.map((d, i) => {
                const jDate = toJalali(d);
                const isToday = d.toDateString() === new Date().toDateString();
                const { dayTasks, userEventRanges } = getDayMeta(d);

                return (
                    <div key={i} className="flex flex-col items-center relative z-10 w-full group/day">
                        {/* Day Number Row displaying Shamsi, Miladi, Qamari */}
                        <div className={`absolute -top-11 transition-all duration-500 flex flex-col items-center whitespace-nowrap ${isToday ? 'scale-110 font-black' : ''}`}>
                            <div className="flex gap-1.5 text-[8px] leading-none select-none opacity-50 mb-1">
                                <span className={`${isToday ? 'text-emerald-300' : 'text-emerald-400'} font-bold`} title="قمری">
                                    {getHijriParts(d).day}
                                </span>
                                <span className={`font-sans ${isToday ? 'text-amber-300' : 'text-amber-400'} font-medium`} title="میلادی">
                                    {d.getDate()}
                                </span>
                            </div>
                            <span className={`text-[11px] leading-none block font-bold ${isToday ? 'text-blue-400 font-black text-xs' : 'text-white/80'}`}>
                                {jDate.jd}
                            </span>
                            <span className="text-[7.5px] opacity-30 mt-0.5 leading-none block font-medium">
                                {jDate.dayName.charAt(0)}
                            </span>
                        </div>

                        {/* User Events Ranges */}
                        {userEventRanges.length > 0 && (
                            <div className="absolute top-1/2 -translate-y-8 w-full h-1.5 flex flex-col gap-0.5 items-center">
                                {userEventRanges.map((ev, idx) => (
                                    <div key={idx} className={`h-1 w-full rounded-full opacity-60 ${ev.color} group-hover/day:opacity-100 transition-opacity relative`}>
                                        <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[8px] px-2 py-1 rounded border border-white/10 opacity-0 group-hover/day:opacity-100 whitespace-nowrap pointer-events-none z-50">
                                            {ev.title}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Task Dot with Enhanced Tooltip */}
                        <div className={`relative w-1.5 h-1.5 rounded-full transition-all duration-300 group/taskdot
                            ${isToday ? 'bg-blue-500 scale-[2] shadow-[0_0_15px_#3b82f6]' : 'bg-white/20'}
                            ${dayTasks.length > 0 ? 'ring-4 ring-blue-500/20' : ''}
                        `}>
                             {dayTasks.length > 0 && (
                                <>
                                    <div className="absolute inset-0 bg-blue-400 rounded-full animate-ping opacity-40" />
                                    <div className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 bg-slate-900/95 backdrop-blur-md text-white text-[9px] p-2.5 rounded-xl border border-white/20 opacity-0 group-hover/taskdot:opacity-100 transition-all whitespace-nowrap z-50 shadow-2xl scale-90 group-hover/taskdot:scale-100 min-w-[120px]">
                                        <div className="font-bold text-blue-400 mb-1.5 flex items-center gap-1">
                                            <CalIcon size={10} /> {dayTasks.length} مورد کاری
                                        </div>
                                        <div className="space-y-1.5">
                                            {dayTasks.map(t => (
                                                <div 
                                                    key={t.id} 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        window.dispatchEvent(new Event('switch_tab_to_tasks'));
                                                        window.dispatchEvent(new CustomEvent('trigger_edit_task', { detail: t }));
                                                    }}
                                                    title="برای ویرایش کلیک کنید"
                                                    className="flex items-center justify-between gap-3 border-b border-white/5 pb-1 last:border-0 cursor-pointer hover:text-blue-400 transition-colors"
                                                >
                                                    <span className={`truncate max-w-[100px] ${t.completed ? 'opacity-50 line-through' : ''}`}>{t.title}</span>
                                                    {t.completed ? <CheckCircle2 size={10} className="text-green-400" /> : <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </>
                             )}
                        </div>

                        {/* Alarm Indicator */}
                        {dayTasks.some(t => t.hasAlarm) && (
                            <div className="absolute top-1/2 translate-y-4 text-blue-400">
                                <BellRing size={10} className="animate-bounce" />
                            </div>
                        )}
                    </div>
                );
            })}
        </div>

        <div className="absolute bottom-4 left-6 right-6 flex justify-between items-center pointer-events-none">
            <div className="flex gap-4">
                <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_5px_#3b82f6]"></div>
                    <span className="text-[8px] opacity-50 font-bold">سفارشات</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-1 rounded-full bg-purple-500/60"></div>
                    <span className="text-[8px] opacity-50 font-bold">رویدادها</span>
                </div>
            </div>
            <div className="text-[8px] opacity-20 font-bold flex items-center gap-1">
                <MoveHorizontal size={10} /> جابجایی با کشیدن (Drag)
            </div>
        </div>
      </div>
    </div>
  );
};

export default TimelineWidget;
