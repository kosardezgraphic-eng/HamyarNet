import React, { useState, useEffect } from 'react';
import { ClockStyle } from '../types';
import { toPersianDigits } from '../utils/jalali';

interface AnalogClockProps {
  variant?: ClockStyle;
  theme?: 'light' | 'dark';
}

const AnalogClock: React.FC<AnalogClockProps> = ({ variant = 'classic', theme = 'dark' }) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = time.getSeconds();
  const minutes = time.getMinutes();
  const hours = time.getHours();

  // Angles
  const sAngle = seconds * 6;
  const mAngle = minutes * 6 + seconds * 0.1;
  const hAngle = (hours % 12) * 30 + minutes * 0.5;

  const isLight = theme === 'light';

  // --- RENDERERS ---

  if (variant === 'digital') {
    const hStr = hours.toString().padStart(2, '0');
    const mStr = minutes.toString().padStart(2, '0');
    const digitColorClass = isLight ? 'text-slate-900 drop-shadow-[0_0_15px_rgba(15,23,42,0.15)]' : 'text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.4)]';
    const colonColorClass = isLight ? 'text-blue-600' : 'text-blue-400';

    return (
      <div className="w-full flex items-center justify-center select-none z-10 py-4 transition-transform hover:scale-105 duration-500 ease-out">
        <div className="relative flex items-center justify-center gap-1 dir-ltr">
            <div className="flex items-center gap-1 sm:gap-2">
                <span className={`text-5xl sm:text-6xl lg:text-7xl font-black ${digitColorClass} tracking-tight tabular-nums font-[Vazirmatn] leading-none`}>
                    {toPersianDigits(hStr)}
                </span>
                <span className={`text-3xl sm:text-4xl lg:text-5xl font-black ${colonColorClass} pb-1 animate-pulse font-[Vazirmatn]`}>:</span>
                <span className={`text-5xl sm:text-6xl lg:text-7xl font-black ${digitColorClass} tracking-tight tabular-nums font-[Vazirmatn] leading-none`}>
                    {toPersianDigits(mStr)}
                </span>
            </div>
        </div>
      </div>
    );
  }

  if (variant === 'minimal') {
    const handsHourBg = isLight ? 'bg-slate-800' : 'bg-gray-800';
    const handsMinBg = isLight ? 'bg-slate-500' : 'bg-gray-500';
    const dialBorderColor = isLight ? 'border-slate-200 bg-white/95' : 'border-gray-100 bg-white';
    const tickBg = isLight ? 'bg-slate-300' : 'bg-gray-300';

    return (
      <div className="relative w-40 h-40 sm:w-48 sm:h-48 lg:w-56 lg:h-56 aspect-square flex items-center justify-center select-none z-10 transition-transform hover:scale-105 duration-500 ease-out">
        <div className={`absolute inset-0 rounded-full shadow-2xl border-4 ${dialBorderColor}`}>
             <div className="w-full h-full rounded-full relative overflow-hidden">
                {[...Array(12)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute top-0 left-1/2 w-1 h-full pointer-events-none"
                        style={{ transform: `translateX(-50%) rotate(${i * 30}deg)` }}
                    >
                        <div className={`mx-auto w-0.5 h-2.5 ${tickBg} mt-1 rounded-full`} />
                     </div>
                ))}
                
                <div 
                    className={`absolute left-1/2 top-1/2 z-20 ${handsHourBg} rounded-full`}
                    style={{ width: '4px', height: '28%', transformOrigin: 'bottom center', transform: `translate(-50%, -100%) rotate(${hAngle}deg)` }}
                 />
                <div 
                    className={`absolute left-1/2 top-1/2 z-30 ${handsMinBg} rounded-full`}
                    style={{ width: '3px', height: '38%', transformOrigin: 'bottom center', transform: `translate(-50%, -100%) rotate(${mAngle}deg)` }}
                 />
                <div 
                    className="absolute left-1/2 top-1/2 z-40 bg-orange-500"
                    style={{ width: '1.5px', height: '42%', transformOrigin: 'bottom center', transform: `translate(-50%, -100%) rotate(${sAngle}deg)` }}
                 />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-white border border-orange-500 rounded-full z-50"></div>
             </div>
        </div>
      </div>
    );
  }

  if (variant === 'neon') {
    return (
      <div className="relative w-40 h-40 sm:w-48 sm:h-48 lg:w-56 lg:h-56 aspect-square flex items-center justify-center select-none z-10 transition-transform hover:scale-105 duration-500 ease-out">
        <div className="absolute inset-0 rounded-full bg-black shadow-[0_0_30px_rgba(6,182,212,0.3)] border-2 border-cyan-500/40">
             <div className="w-full h-full rounded-full relative overflow-hidden">
                {[12, 3, 6, 9].map((num) => {
                    const angle = num * 30;
                    const radius = 35;
                    const x = 50 + Math.sin(angle * (Math.PI / 180)) * radius;
                    const y = 50 - Math.cos(angle * (Math.PI / 180)) * radius;
                    return (
                        <div 
                            key={num}
                            className="absolute text-xl font-bold text-cyan-400 transform -translate-x-1/2 -translate-y-1/2 z-10 font-[Vazirmatn] drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                            style={{ left: `${x}%`, top: `${y}%` }}
                        >
                            {toPersianDigits(num)}
                        </div>
                    );
                })}
                
                <div className="absolute left-1/2 top-1/2 z-20 bg-cyan-600 shadow-[0_0_8px_cyan]" style={{ width: '4px', height: '28%', transformOrigin: 'bottom center', transform: `translate(-50%, -100%) rotate(${hAngle}deg)`, borderRadius: '4px' }} />
                <div className="absolute left-1/2 top-1/2 z-30 bg-cyan-400 shadow-[0_0_8px_cyan]" style={{ width: '3px', height: '38%', transformOrigin: 'bottom center', transform: `translate(-50%, -100%) rotate(${mAngle}deg)`, borderRadius: '4px' }} />
                <div className="absolute left-1/2 top-1/2 z-40 bg-pink-500 shadow-[0_0_8px_magenta]" style={{ width: '1.5px', height: '45%', transformOrigin: 'bottom center', transform: `translate(-50%, -100%) rotate(${sAngle}deg)` }} />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-black border border-cyan-400 rounded-full z-50"></div>
             </div>
        </div>
      </div>
    );
  }

  // DEFAULT: CLASSIC
  const outerRingBg = isLight 
      ? 'from-slate-200 via-slate-50 to-slate-400 p-[2px] shadow-lg' 
      : 'from-slate-800 via-slate-950 to-slate-900 shadow-2xl p-1.5 sm:p-2.5';
  const faceBorderBg = isLight 
      ? 'from-slate-100 to-slate-350' 
      : 'from-slate-700 to-slate-900';
  const dialFaceBg = isLight
      ? 'bg-[#ffffff] shadow-[inset_0_0_15px_rgba(15,23,42,0.06)]'
      : 'bg-slate-950 shadow-[inset_0_0_15px_rgba(0,0,0,0.8)] border border-slate-900';
  const clockNumColor = isLight ? 'text-slate-900 font-extrabold' : 'text-slate-100 font-bold';
  const hourHandBg = isLight ? '#0f172a' : '#f1f5f9';
  const minHandBg = isLight ? '#334155' : '#94a3b8';

  return (
    <div className="relative w-40 h-40 sm:w-48 sm:h-48 lg:w-56 lg:h-56 aspect-square flex items-center justify-center select-none z-10 transition-transform hover:scale-105 duration-500 ease-out">
      <div className={`absolute inset-0 rounded-full bg-gradient-to-br ${outerRingBg}`}>
        <div className={`w-full h-full rounded-full bg-gradient-to-br ${faceBorderBg} p-[1px]`}>
             <div className={`w-full h-full rounded-full ${dialFaceBg} relative overflow-hidden`}>
                {[...Array(60)].map((_, i) => {
                    const isMajor = i % 5 === 0;
                    const tickBgClass = isMajor 
                        ? (isLight ? 'bg-slate-900 w-0.5 h-3' : 'bg-slate-400 w-0.5 h-3') 
                        : (isLight ? 'bg-slate-300 w-[0.5px] h-1.5' : 'bg-slate-700 w-[0.5px] h-1.5');
                    return (
                    <div
                        key={i}
                        className="absolute top-0 left-1/2 w-full h-full pointer-events-none"
                        style={{ transform: `translateX(-50%) rotate(${i * 6}deg)` }}
                    >
                        <div 
                        className={`mx-auto ${tickBgClass}`} 
                        style={{ marginTop: '1px' }}
                        />
                    </div>
                    );
                })}

                {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num) => {
                    const angle = num * 30;
                    const radius = 33;
                    const x = 50 + Math.sin(angle * (Math.PI / 180)) * radius;
                    const y = 50 - Math.cos(angle * (Math.PI / 180)) * radius;
                    const numColor = isLight ? '#0f172a' : '#ffffff';
                    return (
                        <div 
                            key={num}
                            className="absolute text-xs sm:text-base font-extrabold transform -translate-x-1/2 -translate-y-1/2 z-10 font-[Vazirmatn]"
                            style={{ left: `${x}%`, top: `${y}%`, color: numColor }}
                        >
                            {toPersianDigits(num)}
                        </div>
                    );
                })}

                <div 
                    className="absolute left-1/2 top-1/2 z-20"
                    style={{ width: '5px', height: '28%', transformOrigin: 'bottom center', transform: `translate(-50%, -100%) rotate(${hAngle}deg)`, background: hourHandBg, borderRadius: '4px' }}
                />
                <div 
                    className="absolute left-1/2 top-1/2 z-30"
                    style={{ width: '3.5px', height: '38%', transformOrigin: 'bottom center', transform: `translate(-50%, -100%) rotate(${mAngle}deg)`, background: minHandBg, borderRadius: '3px' }}
                />
                <div 
                    className="absolute left-1/2 top-1/2 z-40"
                    style={{ width: '1.2px', height: '45%', transformOrigin: 'bottom center', transform: `translate(-50%, -100%) rotate(${sAngle}deg)`, background: '#dc2626' }}
                />
                <div className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border z-50 ${isLight ? 'bg-slate-900 border-slate-300' : 'bg-slate-100 border-slate-800'}`}></div>
             </div>
        </div>
      </div>
    </div>
  );
};

export default AnalogClock;
