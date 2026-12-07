
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, ChevronLeft, Calendar as CalIcon, ChevronDown, Check } from 'lucide-react';
import { toJalali, getMonthDaysCount, jalaliToGregorian, toPersianDigits } from '../utils/jalali';

interface JalaliDatePickerProps {
  value: string; // ISO string
  onChange: (isoDate: string) => void;
  onClose: () => void;
  anchorEl?: HTMLElement | null; // Optional anchor element for portal positioning
}

const JalaliDatePicker: React.FC<JalaliDatePickerProps> = ({ value, onChange, onClose, anchorEl }) => {
  const initialDate = value ? new Date(value) : new Date();
  const jInitial = toJalali(initialDate);
  
  const [month, setMonth] = useState(jInitial.jm);
  const [year, setYear] = useState(jInitial.jy);
  const [showYearSelector, setShowYearSelector] = useState(false);
  
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const monthNames = [
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
  ];

  const daysCount = getMonthDaysCount(year, month);
  const firstDayDate = jalaliToGregorian(year, month, 1);
  const firstDayOfWeek = (firstDayDate.getDay() + 1) % 7;

  const handleDaySelect = (day: number) => {
    const gDate = jalaliToGregorian(year, month, day);
    const timePart = value ? value.split('T')[1] : "12:00:00.000Z";
    const isoString = gDate.toISOString().split('T')[0] + 'T' + timePart;
    onChange(isoString);
    onClose();
  };

  const years = Array.from({ length: 10 }, (_, i) => jInitial.jy - 2 + i);

  // Position calculation and viewport safety
  useEffect(() => {
    if (!anchorEl) return;

    const updatePosition = () => {
      const rect = anchorEl.getBoundingClientRect();
      const pickerWidth = 288; // w-72 is 288px
      const pickerHeight = 350; // Estimate height

      let top = rect.bottom + 8;
      let left = rect.left;

      // Fit horizontally on screen
      if (left + pickerWidth > window.innerWidth) {
        left = rect.right - pickerWidth;
      }
      if (left < 8) {
        left = 8;
      }

      // Check if it overflows the bottom of viewport and flip to top if needed
      if (rect.bottom + pickerHeight > window.innerHeight && rect.top - pickerHeight > 0) {
        top = rect.top - pickerHeight - 8;
      }

      // Safeguard top boundaries
      if (top < 8) {
        top = 8;
      }

      setCoords({ top, left });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true); // capture scrolls to keep pinned

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [anchorEl]);

  // Click outside detection
  useEffect(() => {
    if (!anchorEl) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node) &&
        !anchorEl.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [anchorEl, onClose]);

  const datePickerContent = (
    <div 
      ref={containerRef}
      style={anchorEl ? {
        position: 'fixed',
        top: coords ? `${coords.top}px` : '-9999px',
        left: coords ? `${coords.left}px` : '-9999px',
        opacity: coords ? 1 : 0,
        zIndex: 99999,
      } : undefined}
      className="bg-[#1e293b]/95 backdrop-blur-2xl border border-white/20 rounded-[2rem] p-5 shadow-2xl w-72 animate-in zoom-in-95 duration-200 font-[Vazirmatn] text-white"
    >
      {/* Header */}
      <div className="flex justify-between items-center mb-5">
        <button 
          type="button"
          onClick={() => month === 1 ? (setMonth(12), setYear(year - 1)) : setMonth(month - 1)} 
          className="p-2 hover:bg-white/10 rounded-xl transition-colors text-white/70 hover:text-white"
        >
          <ChevronRight size={20}/>
        </button>
        
        <div className="flex flex-col items-center">
            <button 
                type="button"
                onClick={() => setShowYearSelector(!showYearSelector)}
                className="text-sm font-black text-blue-400 flex items-center gap-1 hover:text-blue-300 transition-colors"
            >
                {monthNames[month - 1]} {toPersianDigits(year)}
                <ChevronDown size={14} className={`transition-transform ${showYearSelector ? 'rotate-180' : ''}`} />
            </button>
        </div>

        <button 
          type="button"
          onClick={() => month === 12 ? (setMonth(1), setYear(year + 1)) : setMonth(month + 1)} 
          className="p-2 hover:bg-white/10 rounded-xl transition-colors text-white/70 hover:text-white"
        >
          <ChevronLeft size={20}/>
        </button>
      </div>

      {showYearSelector ? (
          <div className="grid grid-cols-3 gap-2 py-4 animate-in fade-in slide-in-from-top-2">
              {years.map(y => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => { setYear(y); setShowYearSelector(false); }}
                    className={`py-2 rounded-xl text-xs font-bold transition-all ${year === y ? 'bg-blue-600 text-white' : 'hover:bg-white/5 text-white/50'}`}
                  >
                      {toPersianDigits(y)}
                  </button>
              ))}
          </div>
      ) : (
          <>
            <div className="grid grid-cols-7 gap-1 mb-3">
                {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map(d => (
                <div key={d} className="text-[10px] opacity-30 text-center font-bold pb-1">{d}</div>
                ))}
            </div>
            
            <div className="grid grid-cols-7 gap-1.5">
                {[...Array(firstDayOfWeek)].map((_, i) => <div key={`empty-${i}`} className="h-8 w-8" />)}
                {[...Array(daysCount)].map((_, i) => {
                const day = i + 1;
                const isSelected = jInitial.jd === day && jInitial.jm === month && jInitial.jy === year;
                const isToday = toJalali(new Date()).jd === day && toJalali(new Date()).jm === month && toJalali(new Date()).jy === year;
                
                return (
                    <button
                        key={day}
                        type="button"
                        onClick={() => handleDaySelect(day)}
                        className={`h-8 w-8 rounded-xl text-xs font-bold transition-all flex items-center justify-center relative
                            ${isSelected 
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-110 z-10' 
                                : isToday 
                                    ? 'border border-blue-500/50 text-blue-400 bg-blue-500/5' 
                                    : 'hover:bg-white/10 text-white/70'
                            }
                        `}
                    >
                    {toPersianDigits(day)}
                    {isToday && !isSelected && <div className="absolute bottom-1 w-1 h-1 bg-blue-500 rounded-full"></div>}
                    </button>
                );
                })}
            </div>
          </>
      )}

      {/* Footer */}
      <div className="mt-5 pt-4 border-t border-white/10 flex justify-between items-center">
          <button 
            type="button"
            onClick={() => {
                const today = toJalali(new Date());
                setMonth(today.jm);
                setYear(today.jy);
            }}
            className="text-[10px] font-bold text-blue-400 hover:text-blue-300 transition-colors"
          >
              برو به امروز
          </button>
          <button 
            type="button"
            onClick={onClose}
            className="text-[10px] font-bold text-white/30 hover:text-white/60 transition-colors"
          >
              انصراف
          </button>
      </div>
    </div>
  );

  return anchorEl ? createPortal(datePickerContent, document.body) : datePickerContent;
};

export default JalaliDatePicker;
