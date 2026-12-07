import React, { useState, useEffect } from 'react';
import { 
  Sun, Moon, Monitor, Sliders, Image as ImageIcon, Type, Eye, RefreshCw, 
  Download, Upload, Save, Trash2, Check, Layout, Sparkles, Accessibility, 
  Activity, X, ChevronRight, Copy, Info, CheckSquare, Layers, Palette
} from 'lucide-react';
import { AppearanceState } from '../types';

interface AppearanceSettingsProps {
  onClose: () => void;
  appSettings: any;
  saveSettings: (settings: any) => void;
}

// 12 Professional Color Palettes
export const PALETTES = [
  { id: 'blue', name: 'آبی اقیانوسی', hex: '#3b82f6', hexSecondary: '#4f46e5', colorClass: 'bg-blue-500' },
  { id: 'purple', name: 'بنفش سلطنتی', hex: '#8b5cf6', hexSecondary: '#c026d3', colorClass: 'bg-purple-500' },
  { id: 'emerald', name: 'سبز زمردی', hex: '#10b981', hexSecondary: '#0d9488', colorClass: 'bg-emerald-500' },
  { id: 'green', name: 'سبز چمنی', hex: '#22c55e', hexSecondary: '#059669', colorClass: 'bg-green-500' },
  { id: 'orange', name: 'نارنجی خورشیدی', hex: '#f97316', hexSecondary: '#d97706', colorClass: 'bg-orange-500' },
  { id: 'red', name: 'قرمز آتشین', hex: '#ef4444', hexSecondary: '#e11d48', colorClass: 'bg-red-500' },
  { id: 'rose', name: 'صورتی گلگون', hex: '#f43f5e', hexSecondary: '#db2777', colorClass: 'bg-rose-500' },
  { id: 'indigo', name: 'نیلی تیره', hex: '#6366f1', hexSecondary: '#7c3aed', colorClass: 'bg-indigo-500' },
  { id: 'cyan', name: 'فیروزه‌ای روشن', hex: '#06b6d4', hexSecondary: '#2563eb', colorClass: 'bg-cyan-500' },
  { id: 'teal', name: 'سبز تیره دریایی', hex: '#14b8a6', hexSecondary: '#059669', colorClass: 'bg-teal-500' },
  { id: 'slate', name: 'سنگ لوح', hex: '#64748b', hexSecondary: '#334155', colorClass: 'bg-slate-500' },
  { id: 'gray', name: 'خاکستری مدرن', hex: '#6b7280', hexSecondary: '#374151', colorClass: 'bg-gray-500' }
];

export const PALETTE_CLASSES: Record<string, Record<'light' | 'dark', any>> = {
  blue: {
    light: {
      primary: 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 shadow-md shadow-blue-500/10',
      text: 'text-blue-600',
      hoverBg: 'hover:bg-blue-500/10',
      activeBorder: 'border-blue-500',
      activeBg: 'bg-blue-500/10',
      ring: 'focus:ring-blue-500/20',
      hueRotate: 'hue-rotate(0deg)',
      gradientAccent: 'from-blue-500 to-indigo-500',
      glowColor: 'rgba(59,130,246,0.2)',
      buttonBg: 'bg-blue-500 hover:bg-blue-600',
      badgeBg: 'bg-blue-500/10 text-blue-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/10',
      text: 'text-blue-400',
      hoverBg: 'hover:bg-blue-500/10',
      activeBorder: 'border-blue-500',
      activeBg: 'bg-blue-500/10',
      ring: 'focus:ring-blue-500/20',
      hueRotate: 'hue-rotate(0deg)',
      gradientAccent: 'from-blue-400 to-indigo-400',
      glowColor: 'rgba(59,130,246,0.3)',
      buttonBg: 'bg-blue-600 hover:bg-blue-700',
      badgeBg: 'bg-blue-500/10 text-blue-400'
    }
  },
  purple: {
    light: {
      primary: 'bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 shadow-md shadow-violet-500/10',
      text: 'text-violet-600',
      hoverBg: 'hover:bg-violet-500/10',
      activeBorder: 'border-violet-500',
      activeBg: 'bg-violet-500/10',
      ring: 'focus:ring-violet-500/20',
      hueRotate: 'hue-rotate(270deg)',
      gradientAccent: 'from-violet-500 to-purple-500',
      glowColor: 'rgba(139,92,246,0.2)',
      buttonBg: 'bg-violet-500 hover:bg-violet-600',
      badgeBg: 'bg-violet-500/10 text-violet-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 shadow-md shadow-violet-500/10',
      text: 'text-violet-400',
      hoverBg: 'hover:bg-violet-500/10',
      activeBorder: 'border-violet-500',
      activeBg: 'bg-violet-500/10',
      ring: 'focus:ring-violet-500/20',
      hueRotate: 'hue-rotate(270deg)',
      gradientAccent: 'from-violet-400 to-fuchsia-400',
      glowColor: 'rgba(139,92,246,0.3)',
      buttonBg: 'bg-violet-600 hover:bg-violet-700',
      badgeBg: 'bg-violet-500/10 text-violet-400'
    }
  },
  emerald: {
    light: {
      primary: 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md shadow-emerald-500/10',
      text: 'text-emerald-600',
      hoverBg: 'hover:bg-emerald-500/10',
      activeBorder: 'border-emerald-500',
      activeBg: 'bg-emerald-500/10',
      ring: 'focus:ring-emerald-500/20',
      hueRotate: 'hue-rotate(140deg)',
      gradientAccent: 'from-emerald-500 to-teal-500',
      glowColor: 'rgba(16,185,129,0.2)',
      buttonBg: 'bg-emerald-500 hover:bg-emerald-600',
      badgeBg: 'bg-emerald-500/10 text-emerald-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-emerald-600 to-teal-650 hover:from-emerald-700 hover:to-teal-750 shadow-md shadow-emerald-500/10',
      text: 'text-emerald-400',
      hoverBg: 'hover:bg-emerald-500/10',
      activeBorder: 'border-emerald-500',
      activeBg: 'bg-emerald-500/10',
      ring: 'focus:ring-emerald-500/20',
      hueRotate: 'hue-rotate(140deg)',
      gradientAccent: 'from-emerald-400 to-teal-400',
      glowColor: 'rgba(16,185,129,0.3)',
      buttonBg: 'bg-emerald-600 hover:bg-emerald-700',
      badgeBg: 'bg-emerald-500/10 text-emerald-400'
    }
  },
  green: {
    light: {
      primary: 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-md shadow-green-500/10',
      text: 'text-green-600',
      hoverBg: 'hover:bg-green-500/10',
      activeBorder: 'border-green-500',
      activeBg: 'bg-green-500/10',
      ring: 'focus:ring-green-500/20',
      hueRotate: 'hue-rotate(120deg)',
      gradientAccent: 'from-green-500 to-emerald-500',
      glowColor: 'rgba(34,197,94,0.2)',
      buttonBg: 'bg-green-500 hover:bg-green-600',
      badgeBg: 'bg-green-500/10 text-green-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-750 shadow-md shadow-green-500/10',
      text: 'text-green-400',
      hoverBg: 'hover:bg-green-500/10',
      activeBorder: 'border-green-500',
      activeBg: 'bg-green-500/10',
      ring: 'focus:ring-green-500/20',
      hueRotate: 'hue-rotate(120deg)',
      gradientAccent: 'from-green-400 to-emerald-400',
      glowColor: 'rgba(34,197,94,0.3)',
      buttonBg: 'bg-green-600 hover:bg-green-700',
      badgeBg: 'bg-green-500/10 text-green-400'
    }
  },
  orange: {
    light: {
      primary: 'bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 shadow-md shadow-orange-500/10',
      text: 'text-orange-600',
      hoverBg: 'hover:bg-orange-500/10',
      activeBorder: 'border-orange-500',
      activeBg: 'bg-orange-500/10',
      ring: 'focus:ring-orange-500/20',
      hueRotate: 'hue-rotate(30deg)',
      gradientAccent: 'from-orange-500 to-amber-500',
      glowColor: 'rgba(249,115,22,0.2)',
      buttonBg: 'bg-orange-500 hover:bg-orange-600',
      badgeBg: 'bg-orange-500/10 text-orange-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 shadow-md shadow-orange-500/10',
      text: 'text-orange-400',
      hoverBg: 'hover:bg-orange-500/10',
      activeBorder: 'border-orange-500',
      activeBg: 'bg-orange-500/10',
      ring: 'focus:ring-orange-500/20',
      hueRotate: 'hue-rotate(30deg)',
      gradientAccent: 'from-orange-400 to-amber-400',
      glowColor: 'rgba(249,115,22,0.3)',
      buttonBg: 'bg-orange-600 hover:bg-orange-700',
      badgeBg: 'bg-orange-500/10 text-orange-400'
    }
  },
  red: {
    light: {
      primary: 'bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 shadow-md shadow-red-500/10',
      text: 'text-red-600',
      hoverBg: 'hover:bg-red-500/10',
      activeBorder: 'border-red-500',
      activeBg: 'bg-red-500/10',
      ring: 'focus:ring-red-500/20',
      hueRotate: 'hue-rotate(350deg)',
      gradientAccent: 'from-red-500 to-rose-500',
      glowColor: 'rgba(239,68,68,0.2)',
      buttonBg: 'bg-red-500 hover:bg-red-600',
      badgeBg: 'bg-red-500/10 text-red-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-red-600 to-rose-650 hover:from-red-700 hover:to-rose-750 shadow-md shadow-red-500/10',
      text: 'text-red-400',
      hoverBg: 'hover:bg-red-500/10',
      activeBorder: 'border-red-500',
      activeBg: 'bg-red-500/10',
      ring: 'focus:ring-red-500/20',
      hueRotate: 'hue-rotate(350deg)',
      gradientAccent: 'from-red-400 to-rose-400',
      glowColor: 'rgba(239,68,68,0.3)',
      buttonBg: 'bg-red-600 hover:bg-red-700',
      badgeBg: 'bg-red-500/10 text-red-400'
    }
  },
  rose: {
    light: {
      primary: 'bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 shadow-md shadow-rose-500/10',
      text: 'text-rose-600',
      hoverBg: 'hover:bg-rose-500/10',
      activeBorder: 'border-rose-500',
      activeBg: 'bg-rose-500/10',
      ring: 'focus:ring-rose-500/20',
      hueRotate: 'hue-rotate(330deg)',
      gradientAccent: 'from-rose-500 to-pink-500',
      glowColor: 'rgba(244,63,94,0.2)',
      buttonBg: 'bg-rose-500 hover:bg-rose-600',
      badgeBg: 'bg-rose-500/10 text-rose-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 shadow-md shadow-rose-500/10',
      text: 'text-rose-400',
      hoverBg: 'hover:bg-rose-500/10',
      activeBorder: 'border-rose-500',
      activeBg: 'bg-rose-500/10',
      ring: 'focus:ring-rose-500/20',
      hueRotate: 'hue-rotate(330deg)',
      gradientAccent: 'from-rose-400 to-pink-400',
      glowColor: 'rgba(244,63,94,0.3)',
      buttonBg: 'bg-rose-600 hover:bg-rose-700',
      badgeBg: 'bg-rose-500/10 text-rose-400'
    }
  },
  indigo: {
    light: {
      primary: 'bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 shadow-md shadow-indigo-500/10',
      text: 'text-indigo-600',
      hoverBg: 'hover:bg-indigo-500/10',
      activeBorder: 'border-indigo-500',
      activeBg: 'bg-indigo-500/10',
      ring: 'focus:ring-indigo-500/20',
      hueRotate: 'hue-rotate(240deg)',
      gradientAccent: 'from-indigo-500 to-violet-500',
      glowColor: 'rgba(99,102,241,0.2)',
      buttonBg: 'bg-indigo-500 hover:bg-indigo-600',
      badgeBg: 'bg-indigo-500/10 text-indigo-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-indigo-600 to-violet-650 hover:from-indigo-700 hover:to-violet-700 shadow-md shadow-indigo-500/10',
      text: 'text-indigo-400',
      hoverBg: 'hover:bg-indigo-500/10',
      activeBorder: 'border-indigo-500',
      activeBg: 'bg-indigo-500/10',
      ring: 'focus:ring-indigo-500/20',
      hueRotate: 'hue-rotate(240deg)',
      gradientAccent: 'from-indigo-400 to-violet-400',
      glowColor: 'rgba(99,102,241,0.3)',
      buttonBg: 'bg-indigo-600 hover:bg-indigo-700',
      badgeBg: 'bg-indigo-500/10 text-indigo-400'
    }
  },
  cyan: {
    light: {
      primary: 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 shadow-md shadow-cyan-500/10',
      text: 'text-cyan-600',
      hoverBg: 'hover:bg-cyan-500/10',
      activeBorder: 'border-cyan-500',
      activeBg: 'bg-cyan-500/10',
      ring: 'focus:ring-cyan-500/20',
      hueRotate: 'hue-rotate(190deg)',
      gradientAccent: 'from-cyan-500 to-blue-500',
      glowColor: 'rgba(6,182,212,0.2)',
      buttonBg: 'bg-cyan-500 hover:bg-cyan-600',
      badgeBg: 'bg-cyan-500/10 text-cyan-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 shadow-md shadow-cyan-500/10',
      text: 'text-cyan-400',
      hoverBg: 'hover:bg-cyan-500/10',
      activeBorder: 'border-cyan-500',
      activeBg: 'bg-cyan-500/10',
      ring: 'focus:ring-cyan-500/20',
      hueRotate: 'hue-rotate(190deg)',
      gradientAccent: 'from-cyan-400 to-blue-400',
      glowColor: 'rgba(6,182,212,0.3)',
      buttonBg: 'bg-cyan-600 hover:bg-cyan-700',
      badgeBg: 'bg-cyan-500/10 text-cyan-400'
    }
  },
  teal: {
    light: {
      primary: 'bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 shadow-md shadow-teal-500/10',
      text: 'text-teal-600',
      hoverBg: 'hover:bg-teal-500/10',
      activeBorder: 'border-teal-500',
      activeBg: 'bg-teal-500/10',
      ring: 'focus:ring-teal-500/20',
      hueRotate: 'hue-rotate(160deg)',
      gradientAccent: 'from-teal-500 to-emerald-500',
      glowColor: 'rgba(20,184,166,0.2)',
      buttonBg: 'bg-teal-500 hover:bg-teal-600',
      badgeBg: 'bg-teal-500/10 text-teal-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-md shadow-teal-500/10',
      text: 'text-teal-400',
      hoverBg: 'hover:bg-teal-500/10',
      activeBorder: 'border-teal-500',
      activeBg: 'bg-teal-500/10',
      ring: 'focus:ring-teal-500/20',
      hueRotate: 'hue-rotate(160deg)',
      gradientAccent: 'from-teal-400 to-emerald-450',
      glowColor: 'rgba(20,184,166,0.3)',
      buttonBg: 'bg-teal-600 hover:bg-teal-700',
      badgeBg: 'bg-teal-500/10 text-teal-400'
    }
  },
  slate: {
    light: {
      primary: 'bg-gradient-to-r from-slate-500 to-slate-600 hover:from-slate-600 hover:to-slate-700 shadow-md shadow-slate-500/10',
      text: 'text-slate-600',
      hoverBg: 'hover:bg-slate-500/10',
      activeBorder: 'border-slate-500',
      activeBg: 'bg-slate-500/10',
      ring: 'focus:ring-slate-500/20',
      hueRotate: 'hue-rotate(200deg)',
      gradientAccent: 'from-slate-500 to-slate-600',
      glowColor: 'rgba(100,116,139,0.2)',
      buttonBg: 'bg-slate-500 hover:bg-slate-600',
      badgeBg: 'bg-slate-500/10 text-slate-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-slate-600 to-slate-800 hover:from-slate-700 hover:to-slate-900 shadow-md shadow-slate-500/10',
      text: 'text-slate-400',
      hoverBg: 'hover:bg-slate-500/10',
      activeBorder: 'border-slate-500',
      activeBg: 'bg-slate-500/10',
      ring: 'focus:ring-slate-500/20',
      hueRotate: 'hue-rotate(200deg)',
      gradientAccent: 'from-slate-400 to-slate-600',
      glowColor: 'rgba(100,116,139,0.3)',
      buttonBg: 'bg-slate-600 hover:bg-slate-700',
      badgeBg: 'bg-slate-500/10 text-slate-400'
    }
  },
  gray: {
    light: {
      primary: 'bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 shadow-md shadow-gray-500/10',
      text: 'text-gray-600',
      hoverBg: 'hover:bg-gray-500/10',
      activeBorder: 'border-gray-500',
      activeBg: 'bg-gray-500/10',
      ring: 'focus:ring-gray-500/20',
      hueRotate: 'hue-rotate(0deg)',
      gradientAccent: 'from-gray-500 to-gray-600',
      glowColor: 'rgba(107,114,128,0.2)',
      buttonBg: 'bg-gray-500 hover:bg-gray-600',
      badgeBg: 'bg-gray-500/10 text-gray-700'
    },
    dark: {
      primary: 'bg-gradient-to-r from-gray-600 to-gray-800 hover:from-gray-700 hover:to-gray-900 shadow-md shadow-gray-500/10',
      text: 'text-gray-400',
      hoverBg: 'hover:bg-gray-500/10',
      activeBorder: 'border-gray-500',
      activeBg: 'bg-gray-500/10',
      ring: 'focus:ring-gray-500/20',
      hueRotate: 'hue-rotate(0deg)',
      gradientAccent: 'from-gray-400 to-gray-600',
      glowColor: 'rgba(107,114,128,0.3)',
      buttonBg: 'bg-gray-600 hover:bg-gray-700',
      badgeBg: 'bg-gray-500/10 text-gray-400'
    }
  }
};

export const DEFAULT_APPEARANCE: AppearanceState = {
  themeMode: 'dark',
  primaryColor: 'blue',
  bgType: 'abstract',
  bgSolidColor: '#0a0f1d',
  bgGradient: 'linear-gradient(135deg, #0f172a 0%, #020617 100%)',
  bgImageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
  bgOpacity: 85,
  bgBlur: 10,
  bgBrightness: 95,
  bgOverlayColor: '#000000',
  bgOverlayOpacity: 40,
  
  sidebarBg: '#0f172a',
  sidebarOpacity: 90,
  sidebarBlur: 16,
  sidebarWidth: 260,
  sidebarCollapsedWidth: 72,
  sidebarRounded: 'xl',
  sidebarFloating: true,
  sidebarGlass: true,
  sidebarBorder: true,
  
  navbarBg: '#0f172a',
  navbarOpacity: 90,
  navbarBlur: 16,
  navbarBorder: true,
  navbarShadow: 'md',
  navbarFloating: true,

  cardRadius: '2xl',
  cardShadow: 'lg',
  cardGlass: true,
  cardBorder: 'thin',
  cardElevation: 'medium',
  cardHoverAnim: 'lift',

  borderRadius: 'medium',
  density: 'comfortable',

  fontFamily: 'Vazirmatn',
  fontSize: 'medium',
  fontWeight: 'medium',

  animationsEnabled: true,
  animationSpeed: 'normal',
  reduceMotion: false,

  glassmorphism: true,
  shadowStyle: 'soft',
  neonAccent: false,
  frostedCards: true,

  highContrast: false,
  colorBlindMode: 'none',
  visibleFocusRing: true,
};

// CSS and Font injector
export const injectFont = (font: string) => {
  const fontId = `google-font-${font.toLowerCase().replace(/\s+/g, '-')}`;
  if (document.getElementById(fontId)) return;
  
  let href = '';
  if (font === 'Inter') {
    href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';
  } else if (font === 'Space Grotesk') {
    href = 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap';
  } else if (font === 'JetBrains Mono') {
    href = 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap';
  } else if (font === 'Vazirmatn') {
    href = 'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;700&display=swap';
  }
  
  if (href) {
    const link = document.createElement('link');
    link.id = fontId;
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }
};

export const applyAppearanceToDom = (settings: AppearanceState) => {
  const paletteMode = settings.themeMode === 'system' 
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : settings.themeMode;
  
  const pColor = settings.primaryColor || 'blue';
  
  // Update document body theme classes
  if (paletteMode === 'light') {
    document.body.classList.add('theme-light');
    document.body.classList.remove('theme-dark');
  } else {
    document.body.classList.add('theme-dark');
    document.body.classList.remove('theme-light');
  }

  const selectedPalette = PALETTES.find(p => p.id === pColor) || PALETTES[0];
  const primaryHex = selectedPalette.hex;
  const secondaryHex = selectedPalette.hexSecondary || '#1d4ed8';

  injectFont(settings.fontFamily);
  
  let fontStack = 'Vazirmatn, Tahoma, sans-serif';
  if (settings.fontFamily === 'Inter') fontStack = '"Inter", sans-serif';
  else if (settings.fontFamily === 'Space Grotesk') fontStack = '"Space Grotesk", sans-serif';
  else if (settings.fontFamily === 'JetBrains Mono') fontStack = '"JetBrains Mono", monospace';

  let paddingBase = '1rem';
  let gapBase = '1rem';
  if (settings.density === 'compact') {
    paddingBase = '0.5rem';
    gapBase = '0.5rem';
  } else if (settings.density === 'spacious') {
    paddingBase = '1.5rem';
    gapBase = '1.5rem';
  }

  let rBase = '12px';
  if (settings.borderRadius === 'sharp') rBase = '0px';
  else if (settings.borderRadius === 'small') rBase = '6px';
  else if (settings.borderRadius === 'large') rBase = '18px';
  else if (settings.borderRadius === 'xlarge') rBase = '28px';

  let speedBase = '0.3s';
  if (settings.animationSpeed === 'slow') speedBase = '0.6s';
  else if (settings.animationSpeed === 'fast') speedBase = '0.15s';
  if (!settings.animationsEnabled || settings.reduceMotion) speedBase = '0s';

  const isHighContrast = settings.highContrast;

  // Background configurations
  let bodyBgStyle = '';
  if (settings.bgType === 'solid') {
    bodyBgStyle = `background: ${settings.bgSolidColor} !important;`;
  } else if (settings.bgType === 'gradient') {
    bodyBgStyle = `background: ${settings.bgGradient} !important;`;
  } else if (settings.bgType === 'abstract') {
    bodyBgStyle = `background: ${paletteMode === 'light' 
      ? 'radial-gradient(circle at 50% 0%, #f8fafc 0%, #e2e8f0 100%)' 
      : 'radial-gradient(circle at 10% 20%, rgba(13, 20, 38, 0.95) 0%, rgba(1, 3, 10, 0.99) 90.1%)'} !important;`;
  } else if (settings.bgType === 'glass') {
    bodyBgStyle = `background: ${paletteMode === 'light' ? '#f0f4f8' : '#05070c'} !important;`;
  } else if (settings.bgType === 'pattern') {
    bodyBgStyle = `
      background-color: ${paletteMode === 'light' ? '#fafbfe' : '#080c14'} !important;
      background-image: radial-gradient(${paletteMode === 'light' ? '#e2e8f0' : '#1e293b'} 1px, transparent 1px) !important;
      background-size: 24px 24px !important;
    `;
  } else if (settings.bgType === 'blurred' || settings.bgType === 'image' || settings.bgType === 'custom') {
    const url = settings.bgType === 'blurred' 
      ? 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=1200&q=40'
      : settings.bgImageUrl;
    bodyBgStyle = `
      background-image: linear-gradient(to bottom, rgba(${settings.bgOverlayColor === '#ffffff' ? '255,255,255' : '0,0,0'}, ${settings.bgOverlayOpacity / 100}), rgba(${settings.bgOverlayColor === '#ffffff' ? '255,255,255' : '0,0,0'}, ${settings.bgOverlayOpacity / 100})), url("${url}") !important;
      background-size: cover !important;
      background-position: center !important;
      background-attachment: fixed !important;
      filter: brightness(${settings.bgBrightness}%) !important;
    `;
  }

  const bg = paletteMode === 'light' ? '#F4F7FB' : '#0F172A';
  const bgSec = paletteMode === 'light' ? '#EEF2F7' : '#090D16';
  const surface = paletteMode === 'light' ? '#FFFFFF' : '#162033';
  const surfaceSec = paletteMode === 'light' ? '#F1F5F9' : '#1E293B';
  const card = paletteMode === 'light' ? '#FFFFFF' : '#1E293B';
  const cardHover = paletteMode === 'light' ? '#F1F5F9' : 'rgba(255, 255, 255, 0.08)';
  const border = paletteMode === 'light' ? '#E5E7EB' : 'rgba(255, 255, 255, 0.08)';
  const borderSoft = paletteMode === 'light' ? '#EDF1F5' : 'rgba(255, 255, 255, 0.04)';
  const textPrimary = paletteMode === 'light' ? '#111827' : '#F8FAFC';
  const textSecondary = paletteMode === 'light' ? '#4B5563' : '#CBD5E1';
  const textMuted = paletteMode === 'light' ? '#6B7280' : '#94A3B8';
  const icon = paletteMode === 'light' ? '#475569' : '#94A3B8';
  
  const shadowSm = paletteMode === 'light' ? '0 1px 2px 0 rgba(15, 23, 42, 0.05)' : '0 1px 2px 0 rgba(0, 0, 0, 0.3)';
  const shadowMd = paletteMode === 'light' ? '0 4px 6px -1px rgba(15, 23, 42, 0.05), 0 2px 4px -1px rgba(15, 23, 42, 0.03)' : '0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -1px rgba(0, 0, 0, 0.2)';
  const shadowLg = paletteMode === 'light' ? '0 10px 15px -3px rgba(15, 23, 42, 0.04), 0 4px 6px -2px rgba(15, 23, 42, 0.02)' : '0 10px 15px -3px rgba(0, 0, 0, 0.5), 0 4px 6px -2px rgba(0, 0, 0, 0.3)';
  const overlay = paletteMode === 'light' ? 'rgba(15, 23, 42, 0.3)' : 'rgba(0, 0, 0, 0.7)';
  const glass = paletteMode === 'light' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(13, 20, 38, 0.55)';
  const glassBorder = paletteMode === 'light' ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';

  const css = `
    :root {
      --primary: ${primaryHex};
      --primary-secondary: ${secondaryHex};
      --primary-hover: ${primaryHex}dd;
      --primary-active: ${primaryHex};
      --primary-glow: ${primaryHex}2d;
      --font-family: ${fontStack};
      --radius: ${rBase};
      --transition-speed: ${speedBase};
      --padding-base: ${paddingBase};
      --gap-base: ${gapBase};
      
      --background: ${bg};
      --background-secondary: ${bgSec};
      --surface: ${surface};
      --surface-secondary: ${surfaceSec};
      --card: ${card};
      --card-hover: ${cardHover};
      --navbar: ${paletteMode === 'light' ? '#FFFFFF' : settings.navbarBg};
      --sidebar: ${paletteMode === 'light' ? '#FFFFFF' : settings.sidebarBg};
      --popover: ${surface};
      --modal: ${surface};
      --border: ${border};
      --border-soft: ${borderSoft};
      --text-primary: ${textPrimary};
      --text-secondary: ${textSecondary};
      --text-muted: ${textMuted};
      --icon: ${icon};
      --shadow-sm: ${shadowSm};
      --shadow-md: ${shadowMd};
      --shadow-lg: ${shadowLg};
      --overlay: ${overlay};
      --glass: ${glass};
      --glass-border: ${glassBorder};
      
      /* Sidebar personalization */
      --sidebar-width: ${settings.sidebarWidth}px;
      --sidebar-collapsed-width: ${settings.sidebarCollapsedWidth}px;
      --sidebar-bg: ${paletteMode === 'light' ? '#FFFFFF' : settings.sidebarBg};
      --sidebar-opacity: ${paletteMode === 'light' ? '1' : settings.sidebarOpacity / 100};
      --sidebar-blur: ${paletteMode === 'light' ? '0' : settings.sidebarBlur}px;
      
      /* Navbar personalization */
      --navbar-bg: ${paletteMode === 'light' ? '#FFFFFF' : settings.navbarBg};
      --navbar-opacity: ${paletteMode === 'light' ? '1' : settings.navbarOpacity / 100};
      --navbar-blur: ${paletteMode === 'light' ? '0' : settings.navbarBlur}px;
    }

    body {
      font-family: var(--font-family) !important;
      ${bodyBgStyle}
      ${!settings.animationsEnabled || settings.reduceMotion ? 'transition: none !important;' : ''}
    }

    /* Density selectors */
    .density-padding {
      padding: var(--padding-base) !important;
    }
    .density-gap {
      gap: var(--gap-base) !important;
    }

    /* Dynamic high contrast overrides */
    ${isHighContrast ? `
      .theme-dark {
        background-color: #000000 !important;
        color: #ffffff !important;
      }
      .theme-light {
        background-color: #ffffff !important;
        color: #000000 !important;
      }
      * {
        border-color: #ffffff !important;
      }
      .bg-white\\/5, .bg-slate-900\\/40, .bg-slate-900\\/50, .bg-slate-800\\/50 {
        background-color: #000000 !important;
        border: 2px solid #ffffff !important;
        box-shadow: none !important;
      }
    ` : ''}

    /* Accessibility Focus rings */
    ${settings.visibleFocusRing ? `
      *:focus-visible {
        outline: 2px solid var(--primary) !important;
        outline-offset: 2px !important;
      }
    ` : ''}

    /* Dynamic Card design */
    .card-custom {
      border-radius: ${
        settings.cardRadius === 'none' ? '0' :
        settings.cardRadius === 'sm' ? '4px' :
        settings.cardRadius === 'md' ? '8px' :
        settings.cardRadius === 'lg' ? '12px' :
        settings.cardRadius === 'xl' ? '16px' :
        settings.cardRadius === '2xl' ? '24px' : '32px'
      } !important;
      
      border: ${
        settings.cardBorder === 'none' ? 'none' :
        settings.cardBorder === 'thin' ? '1px solid var(--border)' :
        settings.cardBorder === 'medium' ? '2px solid var(--border)' :
        '4px solid var(--border)'
      } !important;

      box-shadow: ${
        settings.cardShadow === 'none' ? 'none' :
        settings.cardShadow === 'sm' ? 'var(--shadow-sm)' :
        settings.cardShadow === 'md' ? 'var(--shadow-md)' :
        settings.cardShadow === 'lg' ? 'var(--shadow-lg)' :
        settings.cardShadow === 'xl' ? 'var(--shadow-lg)' :
        'var(--shadow-lg)'
      } !important;

      ${settings.cardGlass && paletteMode === 'dark' ? `
        background-color: rgba(13, 20, 38, 0.55) !important;
        backdrop-filter: blur(24px) !important;
        -webkit-backdrop-filter: blur(24px) !important;
      ` : ''}

      ${settings.cardGlass && paletteMode === 'light' ? `
        background-color: rgba(255, 255, 255, 0.90) !important;
        backdrop-filter: blur(8px) !important;
        -webkit-backdrop-filter: blur(8px) !important;
      ` : ''}

      transition: transform var(--transition-speed) ease, box-shadow var(--transition-speed) ease, border-color var(--transition-speed) ease !important;
    }

    /* Card Hover Animations */
    ${settings.cardHoverAnim === 'scale' ? `
      .card-custom:hover {
        transform: scale(1.025) !important;
      }
    ` : ''}
    ${settings.cardHoverAnim === 'lift' ? `
      .card-custom:hover {
        transform: translateY(-8px) !important;
      }
    ` : ''}
    ${settings.cardHoverAnim === 'glow' ? `
      .card-custom:hover {
        box-shadow: 0 0 24px 6px var(--primary-glow) !important;
        border-color: var(--primary) !important;
      }
    ` : ''}

    /* Color blind modes simulation */
    ${settings.colorBlindMode === 'deuteranopia' ? `
      body {
        filter: saturate(0.85) hue-rotate(-10deg) !important;
      }
    ` : ''}
    ${settings.colorBlindMode === 'protanopia' ? `
      body {
        filter: saturate(0.8) hue-rotate(15deg) !important;
      }
    ` : ''}
    ${settings.colorBlindMode === 'tritanopia' ? `
      body {
        filter: saturate(0.9) hue-rotate(180deg) !important;
      }
    ` : ''}
  `;

  let styleEl = document.getElementById('custom-appearance-dynamic-style');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'custom-appearance-dynamic-style';
    document.head.appendChild(styleEl);
  }
  styleEl.innerHTML = css;
};

export const AppearanceSettings: React.FC<AppearanceSettingsProps> = ({ 
  onClose, appSettings, saveSettings 
}) => {
  const currentAppearance = appSettings.appearance || DEFAULT_APPEARANCE;
  const [activeTab, setActiveTab] = useState<'general' | 'layout' | 'advanced'>('general');
  const [customThemes, setCustomThemes] = useState<{ id: string; name: string; settings: AppearanceState }[]>([]);
  const [newThemeName, setNewThemeName] = useState('');

  // Apply changes in real-time
  const updateAppearanceState = (updatedFields: Partial<AppearanceState>) => {
    let extraUpdates = {};
    if (updatedFields.themeMode) {
      const mode = updatedFields.themeMode;
      const isNowLight = mode === 'light' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches);
      
      if (currentAppearance.bgType === 'gradient') {
        if (isNowLight) {
          extraUpdates = { bgGradient: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)', bgSolidColor: '#F4F7FB' };
        } else {
          extraUpdates = { bgGradient: 'linear-gradient(135deg, #2e0854 0%, #0c0214 100%)', bgSolidColor: '#0a0f1d' };
        }
      } else {
        if (mode === 'light') {
          if (currentAppearance.bgGradient?.includes('#0c0214') || currentAppearance.bgGradient?.includes('#000')) {
            extraUpdates = { bgGradient: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)', bgSolidColor: '#F4F7FB' };
          }
        } else if (mode === 'dark') {
          if (currentAppearance.bgGradient?.includes('#f1f5f9') || currentAppearance.bgGradient?.includes('#fff') || currentAppearance.bgGradient?.includes('#e0f2fe') || currentAppearance.bgGradient?.includes('#dcfce7') || currentAppearance.bgGradient?.includes('#fee2e2')) {
            extraUpdates = { bgGradient: 'linear-gradient(135deg, #2e0854 0%, #0c0214 100%)', bgSolidColor: '#0a0f1d' };
          }
        }
      }
    }
    const nextState = { ...currentAppearance, ...updatedFields, ...extraUpdates };
    saveSettings({ ...appSettings, appearance: nextState });
    applyAppearanceToDom(nextState);
  };

  // Load custom saved themes
  useEffect(() => {
    const saved = localStorage.getItem('user_saved_appearance_themes');
    if (saved) {
      try {
        setCustomThemes(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Save new theme
  const handleSaveCustomTheme = () => {
    if (!newThemeName.trim()) return;
    const newTheme = {
      id: `theme-${Date.now()}`,
      name: newThemeName.trim(),
      settings: { ...currentAppearance }
    };
    const updated = [...customThemes, newTheme];
    setCustomThemes(updated);
    localStorage.setItem('user_saved_appearance_themes', JSON.stringify(updated));
    setNewThemeName('');
  };

  // Delete theme
  const handleDeleteTheme = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customThemes.filter(t => t.id !== id);
    setCustomThemes(updated);
    localStorage.setItem('user_saved_appearance_themes', JSON.stringify(updated));
  };

  // Reset to default
  const handleResetToDefault = () => {
    updateAppearanceState(DEFAULT_APPEARANCE);
  };

  // Export current theme JSON to copy or download
  const handleExportTheme = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentAppearance, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "netcafe-custom-theme.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import theme JSON
  const handleImportTheme = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && typeof parsed === 'object') {
          updateAppearanceState(parsed);
        }
      } catch (err) {
        alert('فایل وارد شده معتبر نیست.');
      }
    };
    reader.readAsText(file);
  };

  const isLight = currentAppearance.themeMode === 'light' || (currentAppearance.themeMode === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches);
  const modalBg = isLight ? 'bg-white text-slate-900 border-slate-200' : 'bg-slate-950/95 text-white border-white/10';

  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/85 backdrop-blur-lg animate-in fade-in p-2 md:p-4 font-[Vazirmatn]">
      <div className={`${modalBg} w-full max-w-6xl h-[95vh] md:h-[85vh] rounded-3xl md:rounded-[2rem] border shadow-2xl flex flex-col md:flex-row overflow-hidden relative border-white/5`}>
        
        {/* RIGHT SIDE: Appearance Settings Controller */}
        <div className="flex-1 flex flex-col min-h-0 min-w-0 border-l border-white/5 overflow-hidden">
          {/* Header */}
          <div className="p-4 md:p-8 flex items-center justify-between border-b border-white/5 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 rounded-xl text-blue-500">
                <Sliders size={22} />
              </div>
              <div>
                <h2 className="text-xl font-bold">شخصی‌سازی ظاهر و تم سیستم</h2>
                <p className="text-xs opacity-60 mt-0.5">تمام جزییات بصری، پالت رنگ، منوها و افکت‌ها را شخصی‌سازی کنید</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2.5 hover:bg-white/10 rounded-full transition-all text-current">
              <X size={18} />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex overflow-x-auto border-b border-white/5 bg-white/5 p-2 gap-1 scrollbar-none">
            {[
              { id: 'general', label: 'رنگ و پس‌زمینه', icon: Palette },
              { id: 'layout', label: 'چیدمان و اجزا', icon: Layout },
              { id: 'advanced', label: 'تنظیمات پیشرفته', icon: Sliders }
            ].map(tab => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id 
                      ? 'bg-blue-600 text-white shadow-lg' 
                      : 'hover:bg-white/10 text-current/80'
                  }`}
                >
                  <TabIcon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 custom-scrollbar text-right" dir="rtl">
            

            
            {activeTab === 'general' && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-bold opacity-90 mb-3 flex items-center gap-2">
                      <Sun size={16} className="text-amber-500" /> حالت کلی تم برنامه
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'light', label: 'روشن', icon: Sun },
                        { id: 'dark', label: 'تاریک', icon: Moon },
                        { id: 'system', label: 'سیستم', icon: Monitor }
                      ].map(mode => {
                        const ModeIcon = mode.icon;
                        return (
                          <button
                            key={mode.id}
                            onClick={() => updateAppearanceState({ themeMode: mode.id as any })}
                            className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 font-bold text-[10px] transition-all cursor-pointer ${
                              currentAppearance.themeMode === mode.id
                                ? 'border-blue-500 bg-blue-500/10 text-blue-500 dark:text-blue-400'
                                : 'border-white/5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'
                            }`}
                          >
                            <ModeIcon size={16} />
                            <span>{mode.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold opacity-90 mb-3 flex items-center gap-2">
                      <Palette size={16} className="text-blue-500" /> تم رنگی (Accent)
                    </h3>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {PALETTES.map(p => (
                        <button
                          key={p.id}
                          onClick={() => updateAppearanceState({ primaryColor: p.id })}
                          className={`p-2 rounded-2xl border flex flex-col items-center justify-center gap-1 font-bold text-[9px] transition-all cursor-pointer ${
                            currentAppearance.primaryColor === p.id
                              ? 'border-blue-500 bg-blue-500/10 text-blue-500 dark:text-blue-400 scale-105 ring-2 ring-blue-500/20'
                              : 'border-white/5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'
                          }`}
                          title={p.name}
                        >
                          <span className={`w-5 h-5 rounded-full ${p.colorClass} shadow-sm border border-black/10 dark:border-white/10`} />
                          <span className="truncate w-full text-center">{p.name.split(' ')[0]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <hr className="border-black/5 dark:border-white/5" />

                <div>
                  <h3 className="text-sm font-bold opacity-90 mb-3 flex items-center gap-2">
                    <ImageIcon size={16} className="text-violet-500" /> نوع پس‌زمینه
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'abstract', label: 'پیش‌فرض' },
                      { id: 'solid', label: 'تک رنگ' },
                      { id: 'gradient', label: 'گرادیانت' },
                      { id: 'custom', label: 'عکس دلخواه' }
                    ].map(bg => (
                      <button
                        key={bg.id}
                        onClick={() => updateAppearanceState({ bgType: bg.id as any })}
                        className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          currentAppearance.bgType === bg.id
                            ? 'border-blue-500 bg-blue-500/10 text-blue-500 dark:text-blue-400'
                            : 'border-white/5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="text-xs font-bold">{bg.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conditional rendering for custom settings based on bgType */}
                {(currentAppearance.bgType === 'solid' || currentAppearance.bgType === 'gradient' || currentAppearance.bgType === 'custom') && (
                   <div className="p-4 bg-black/5 dark:bg-white/5 rounded-2xl border border-black/5 dark:border-white/5">
                    {currentAppearance.bgType === 'solid' && (
                      <div className="flex gap-4 items-center">
                        <label className="text-xs font-bold opacity-75">انتخاب رنگ پس‌زمینه تخت:</label>
                        <input 
                          type="color" 
                          value={currentAppearance.bgSolidColor}
                          onChange={(e) => updateAppearanceState({ bgSolidColor: e.target.value })}
                          className="w-10 h-8 rounded border border-black/10 dark:border-white/20 bg-transparent cursor-pointer"
                        />
                      </div>
                    )}
                    {currentAppearance.bgType === 'gradient' && (
                      <div className="grid grid-cols-2 gap-2">
                        {(isLight ? [
                          { label: 'سفید یخی', value: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)' },
                          { label: 'اقیانوس آرام', value: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)' },
                          { label: 'طبیعت زنده', value: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)' },
                          { label: 'غروب گرم', value: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)' }
                        ] : [
                          { label: 'سحابی بنفش', value: 'linear-gradient(135deg, #2e0854 0%, #0c0214 100%)' },
                          { label: 'غروب طلایی', value: 'linear-gradient(135deg, #1f1300 0%, #050300 100%)' },
                          { label: 'تاریکی عمیق', value: 'linear-gradient(135deg, #02111a 0%, #000407 100%)' },
                          { label: 'جنگل تاریک', value: 'linear-gradient(135deg, #031405 0%, #000401 100%)' }
                        ]).map(grad => (
                          <button
                            key={grad.label}
                            onClick={() => updateAppearanceState({ bgGradient: grad.value })}
                            className={`p-3 rounded-xl text-[10px] font-bold border transition-all cursor-pointer shadow-sm ${
                              currentAppearance.bgGradient === grad.value ? 'border-blue-500 scale-105 ring-2 ring-blue-500/30 z-10' : 'border-black/5 dark:border-white/10'
                            }`}
                            style={{ background: grad.value, color: isLight ? '#334155' : '#f8fafc' }}
                          >
                            {grad.label}
                          </button>
                        ))}
                      </div>
                    )}
                    {currentAppearance.bgType === 'custom' && (
                      <div className="space-y-3">
                        <label className="flex items-center justify-center gap-3 border border-dashed border-black/20 dark:border-white/20 rounded-xl py-4 bg-black/5 dark:bg-white/5 cursor-pointer hover:bg-black/10 dark:hover:bg-white/10 transition-all">
                          <Upload size={18} className="text-blue-500" />
                          <span className="text-xs font-bold">بارگذاری عکس دلخواه</span>
                          <input
                            type="file" accept="image/*" className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = () => typeof reader.result === 'string' && updateAppearanceState({ bgImageUrl: reader.result });
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                        <div>
                          <p className="text-[10px] font-bold opacity-60 mb-2">یا یکی از پس‌زمینه‌های آماده را انتخاب کنید:</p>
                          <div className="grid grid-cols-3 gap-2">
                            {[
                              { label: 'طبیعت ۱', url: 'backgrounds/scenic1.jpg' },
                              { label: 'طبیعت ۲', url: 'backgrounds/scenic2.jpg' },
                              { label: 'طبیعت ۳', url: 'backgrounds/scenic3.jpg' },
                              { label: 'طبیعت ۴', url: 'backgrounds/scenic4.jpg' },
                              { label: 'طبیعت ۵', url: 'backgrounds/scenic5.jpg' },
                              { label: 'طبیعت ۶', url: 'backgrounds/scenic6.jpg' },
                            ].map(preset => (
                              <button
                                key={preset.url}
                                onClick={() => updateAppearanceState({ bgImageUrl: preset.url })}
                                className={`relative h-16 rounded-xl overflow-hidden border-2 transition-all cursor-pointer group ${
                                  currentAppearance.bgImageUrl === preset.url ? 'border-blue-500 ring-2 ring-blue-500/30 scale-[1.03]' : 'border-black/10 dark:border-white/10 hover:border-blue-400/50'
                                }`}
                                title={preset.label}
                              >
                                <img src={preset.url} alt={preset.label} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" loading="lazy" />
                                <span className="absolute bottom-1 right-1.5 text-[9px] font-bold text-white drop-shadow-md">{preset.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'layout' && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Fonts */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold opacity-90 flex items-center gap-2">
                      <Type size={16} className="text-pink-500" /> فونت و متن
                    </h3>
                    <select
                      value={currentAppearance.fontFamily}
                      onChange={(e) => updateAppearanceState({ fontFamily: e.target.value as any })}
                      className="w-full bg-black/5 dark:bg-slate-900 border border-black/10 dark:border-white/10 rounded-xl p-2.5 text-xs font-bold"
                    >
                      <option value="Vazirmatn">فونت وزیرمتن</option>
                      <option value="Inter">فونت Inter</option>
                      <option value="Space Grotesk">فونت Space Grotesk</option>
                      <option value="JetBrains Mono">فونت JetBrains Mono</option>
                    </select>
                    
                    <select
                      value={currentAppearance.fontSize}
                      onChange={(e) => updateAppearanceState({ fontSize: e.target.value as any })}
                      className="w-full bg-black/5 dark:bg-slate-900 border border-black/10 dark:border-white/10 rounded-xl p-2.5 text-xs font-bold"
                    >
                      <option value="small">اندازه متن: کوچک</option>
                      <option value="medium">اندازه متن: متوسط</option>
                      <option value="large">اندازه متن: بزرگ</option>
                    </select>
                  </div>

                  {/* UI Elements */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold opacity-90 flex items-center gap-2">
                      <Layout size={16} className="text-emerald-500" /> شکل ظاهری اجزا
                    </h3>
                    
                    <select
                      value={currentAppearance.cardRadius}
                      onChange={(e) => updateAppearanceState({ cardRadius: e.target.value as any, sidebarRounded: e.target.value as any })}
                      className="w-full bg-black/5 dark:bg-slate-900 border border-black/10 dark:border-white/10 rounded-xl p-2.5 text-xs font-bold"
                    >
                      <option value="none">گوشه‌ها: تیز</option>
                      <option value="md">گوشه‌ها: ملایم</option>
                      <option value="xl">گوشه‌ها: گرد</option>
                    </select>

                     <button
                        onClick={() => updateAppearanceState({ cardGlass: !currentAppearance.cardGlass, sidebarGlass: !currentAppearance.cardGlass })}
                        className={`w-full p-2.5 rounded-xl text-xs font-bold border transition-all ${currentAppearance.cardGlass ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5'}`}
                      >
                        حالت شیشه‌ای (Glassmorphism)
                      </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'advanced' && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Effects */}
                  <div>
                    <h3 className="text-sm font-bold opacity-90 mb-3 flex items-center gap-2">
                      <Sparkles size={16} className="text-cyan-500" /> افکت‌ها
                    </h3>
                    <div className="grid grid-cols-1 gap-2">
                      {[
                        { key: 'animationsEnabled', label: 'انیمیشن‌های برنامه' },
                        { key: 'reduceMotion', label: 'کاهش حرکت‌ها' }
                      ].map(opt => (
                        <button
                          key={opt.key}
                          onClick={() => updateAppearanceState({ [opt.key]: !(currentAppearance as any)[opt.key] })}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-1 transition-all cursor-pointer ${
                            (currentAppearance as any)[opt.key]
                              ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                              : 'border-black/5 dark:border-white/5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'
                          }`}
                        >
                          <span className="text-xs font-bold">{opt.label}</span>
                          <div className={`w-8 h-4 rounded-full transition-colors ${(currentAppearance as any)[opt.key] ? 'bg-cyan-500' : 'bg-slate-300 dark:bg-slate-600'}`}></div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Save & Reset */}
                  <div>
                     <h3 className="text-sm font-bold opacity-90 mb-3 flex items-center gap-2">
                      <Sliders size={16} className="text-blue-500" /> مدیریت تنظیمات
                    </h3>
                    <div className="grid grid-cols-1 gap-2">
                      <button onClick={handleResetToDefault} className="p-3 bg-red-600/10 hover:bg-red-600/20 text-red-600 dark:text-red-400 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all border border-red-500/20">
                        <RefreshCw size={14} /> بازنشانی به پیش‌فرض
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* LEFT SIDE: Dynamic Interactive Live Dashboard Preview */}
        <div className="w-full md:w-[380px] bg-slate-900/40 p-4 md:p-8 flex flex-col justify-between overflow-y-auto border-t md:border-t-0 md:border-r border-white/5 select-none shrink-0 max-h-[40vh] md:max-h-none" dir="rtl">
          <div className="hidden md:block">
            <div className="flex items-center justify-between mb-6">
              <span className="text-xs font-bold opacity-60 flex items-center gap-1.5">
                <Eye size={12} />
                پیش‌نمایش آنلاین تغییرات
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>

            {/* Simulated Frame */}
            <div className="border border-white/10 rounded-[24px] overflow-hidden bg-slate-950 aspect-[4/3] p-3 flex gap-2 relative shadow-2xl">
              
              {/* Simulated Sidebar */}
              <div 
                className="w-16 rounded-xl p-1.5 flex flex-col gap-2 border border-white/5"
                style={{
                  backgroundColor: currentAppearance.sidebarBg,
                  borderRadius: 
                    currentAppearance.sidebarRounded === 'none' ? '0px' :
                    currentAppearance.sidebarRounded === 'sm' ? '4px' :
                    currentAppearance.sidebarRounded === 'md' ? '6px' : '10px'
                }}
              >
                <div className="w-5 h-5 rounded bg-blue-500 mx-auto" style={{ backgroundColor: PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hex }} />
                <div className="h-0.5 bg-white/10 my-1" />
                <div className="h-4 rounded bg-white/10 w-full" />
                <div className="h-4 rounded bg-blue-500/20 w-full border border-blue-500/10" style={{ borderColor: PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hex, backgroundColor: PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hex + '1d' }} />
                <div className="h-4 rounded bg-white/10 w-full mt-auto" />
              </div>

              {/* Simulated Main Dashboard Content */}
              <div className="flex-1 flex flex-col gap-2">
                
                {/* Simulated Navbar */}
                <div 
                  className="h-8 rounded-xl px-2 flex items-center justify-between border border-white/5"
                  style={{
                    backgroundColor: currentAppearance.navbarBg
                  }}
                >
                  <div className="w-12 h-3 rounded bg-white/10" />
                  <div className="w-4 h-4 rounded-full bg-blue-500" style={{ backgroundColor: PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hex }} />
                </div>

                {/* Simulated Grid of Cards */}
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2].map(id => (
                    <div 
                      key={id}
                      className="p-2 border bg-white/5 card-custom"
                      style={{
                        borderRadius: 
                          currentAppearance.cardRadius === 'none' ? '0px' :
                          currentAppearance.cardRadius === 'sm' ? '4px' :
                          currentAppearance.cardRadius === 'md' ? '8px' : '12px',
                        border: currentAppearance.cardBorder === 'none' ? 'none' : '1px solid rgba(255,255,255,0.08)'
                      }}
                    >
                      <div className="w-8 h-2 rounded bg-white/15 mb-1.5" />
                      <div className="w-12 h-3.5 rounded bg-blue-500/20" style={{ backgroundColor: PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hex + '1d' }} />
                    </div>
                  ))}
                </div>

                {/* Simulated Table/Graph Card */}
                <div 
                  className="p-2 border bg-white/5 flex-1 flex flex-col justify-between"
                  style={{
                    borderRadius: 
                      currentAppearance.cardRadius === 'none' ? '0px' :
                      currentAppearance.cardRadius === 'sm' ? '4px' :
                      currentAppearance.cardRadius === 'md' ? '8px' : '12px',
                    border: currentAppearance.cardBorder === 'none' ? 'none' : '1px solid rgba(255,255,255,0.08)'
                  }}
                >
                  <div className="flex justify-between items-center">
                    <div className="w-10 h-2 rounded bg-white/15" />
                    <div className="w-6 h-3 rounded bg-blue-500" style={{ backgroundColor: PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hex }} />
                  </div>
                  {/* Progress simulator */}
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-2">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: '70%', backgroundColor: PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hex }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats Summary */}
          <div className="space-y-3 md:pt-6 md:border-t border-white/5">
            <div className="hidden md:flex justify-between text-xs font-bold">
              <span className="opacity-60">تم شاخص فعلی:</span>
              <span className="text-blue-400" style={{ color: PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hex }}>
                {PALETTES.find(p => p.id === currentAppearance.primaryColor)?.name}
              </span>
            </div>
            <div className="hidden md:flex justify-between text-xs font-bold">
              <span className="opacity-60">پس‌زمینه منتخب:</span>
              <span className="opacity-90">{currentAppearance.bgType === 'abstract' ? 'انتزاعی مدرن' : currentAppearance.bgType === 'solid' ? 'تک رنگ' : 'تصویری سفارشی'}</span>
            </div>
            <div className="hidden md:flex justify-between text-xs font-bold">
              <span className="opacity-60">تراکم محتوا:</span>
              <span className="opacity-95">{currentAppearance.density === 'compact' ? 'فشرده' : currentAppearance.density === 'comfortable' ? 'استاندارد' : 'عریض'}</span>
            </div>

            <button 
              onClick={onClose} 
              className="w-full py-3 rounded-2xl font-bold text-sm text-white transition-all shadow-xl hover:scale-[1.02] cursor-pointer"
              style={{
                background: `linear-gradient(135deg, ${PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hex} 0%, ${PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hexSecondary || '#1d4ed8'} 100%)`,
                boxShadow: `0 8px 24px -6px ${PALETTES.find(p => p.id === currentAppearance.primaryColor)?.hex}55`
              }}
            >
              اعمال و تایید نهایی ظاهر سیستم
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
