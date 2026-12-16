import React, { useState } from 'react';
import {
  Check,
  Clock,
  Download,
  Image as ImageIcon,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  Search,
  Sliders,
  Sparkles,
  Sun,
  Type,
  Upload,
} from 'lucide-react';
import type { AppSettings, AppearanceState } from '../types';

export const PALETTES = [
  { id: 'indigo', name: 'نیلی', hex: '#4f46e5', hexSecondary: '#7c3aed', colorClass: 'bg-indigo-600' },
  { id: 'blue', name: 'آبی', hex: '#2563eb', hexSecondary: '#4f46e5', colorClass: 'bg-blue-600' },
  { id: 'purple', name: 'بنفش', hex: '#7c3aed', hexSecondary: '#c026d3', colorClass: 'bg-violet-600' },
  { id: 'emerald', name: 'زمردی', hex: '#059669', hexSecondary: '#0d9488', colorClass: 'bg-emerald-600' },
  { id: 'cyan', name: 'فیروزه‌ای', hex: '#0891b2', hexSecondary: '#2563eb', colorClass: 'bg-cyan-600' },
  { id: 'orange', name: 'نارنجی', hex: '#ea580c', hexSecondary: '#d97706', colorClass: 'bg-orange-600' },
  { id: 'rose', name: 'رز', hex: '#e11d48', hexSecondary: '#db2777', colorClass: 'bg-rose-600' },
  { id: 'slate', name: 'خاکستری', hex: '#475569', hexSecondary: '#334155', colorClass: 'bg-slate-600' },
];

export const WALLPAPER_PRESETS = [
  {
    id: 'tehran_blossom',
    title: 'شکوفه‌های بهاری',
    url: '/assets/images/tehran_blossom_bg.jpg',
  },
  {
    id: 'alborz_sunset',
    title: 'غروب البرز',
    url: '/assets/images/bg_alborz_sunset.jpg',
  },
  {
    id: 'caspian_mist',
    title: 'جنگل مه‌آلود',
    url: '/assets/images/bg_caspian_mist.jpg',
  },
  {
    id: 'persian_sky',
    title: 'آسمان مینیمال',
    url: '/assets/images/bg_persian_minimal_sky.jpg',
  },
];

const GRADIENT_PRESETS = [
  { label: 'سحر آبی-بنفش', value: 'linear-gradient(135deg, #a8c7ff 0%, #d7c8f4 45%, #ffd9d1 100%)' },
  { label: 'نسیم فیروزه‌ای', value: 'linear-gradient(135deg, #d1fae5 0%, #bfdbfe 50%, #e0e7ff 100%)' },
  { label: 'طلوع گرم', value: 'linear-gradient(135deg, #ffedd5 0%, #fecdd3 50%, #e9d5ff 100%)' },
  { label: 'شب نیلی', value: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #312e81 100%)' },
  { label: 'اقیانوس تاریک', value: 'linear-gradient(135deg, #090d16 0%, #0f2942 55%, #164e63 100%)' },
  { label: 'کهکشان ارغوانی', value: 'linear-gradient(135deg, #0f0720 0%, #2e1065 55%, #4c1d95 100%)' },
];

const SOLID_COLOR_PRESETS = ['#f1f5f9', '#eef2ff', '#ecfeff', '#0f172a', '#111827', '#1e1b4b'];

export const DEFAULT_APPEARANCE: AppearanceState = {
  themeMode: 'light',
  primaryColor: 'indigo',
  bgType: 'image',
  bgSolidColor: '#eef2ff',
  bgGradient: 'linear-gradient(135deg, #a8c7ff 0%, #d7c8f4 45%, #ffd9d1 100%)',
  bgImageUrl: '/assets/images/tehran_blossom_bg.jpg',
  bgOpacity: 100,
  bgBlur: 0,
  bgBrightness: 100,
  bgOverlayColor: '#ffffff',
  bgOverlayOpacity: 5,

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

export const injectFont = (font: string) => {
  const fontId = `google-font-${font.toLowerCase().replace(/\s+/g, '-')}`;
  if (document.getElementById(fontId)) return;

  const fontUrls: Record<string, string> = {
    Inter: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
    'Space Grotesk': 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap',
    'JetBrains Mono': 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap',
    Vazirmatn: 'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;700;900&display=swap',
  };

  const href = fontUrls[font];
  if (href) {
    const link = document.createElement('link');
    link.id = fontId;
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }
};

export const resolveThemeMode = (themeMode: AppearanceState['themeMode']): 'light' | 'dark' => {
  if (themeMode === 'system') {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return themeMode === 'dark' ? 'dark' : 'light';
};

export const applyAppearanceToDom = (settings: AppearanceState) => {
  const paletteMode = resolveThemeMode(settings.themeMode);
  const selectedPalette = PALETTES.find((p) => p.id === settings.primaryColor) || PALETTES[0];

  if (paletteMode === 'light') {
    document.body.classList.add('theme-light');
    document.body.classList.remove('theme-dark', 'dark');
  } else {
    document.body.classList.add('theme-dark', 'dark');
    document.body.classList.remove('theme-light');
  }

  injectFont(settings.fontFamily || 'Vazirmatn');

  let fontStack = 'Vazirmatn, Tahoma, sans-serif';
  if (settings.fontFamily === 'Inter') fontStack = '"Inter", Vazirmatn, sans-serif';
  else if (settings.fontFamily === 'Space Grotesk') fontStack = '"Space Grotesk", Vazirmatn, sans-serif';
  else if (settings.fontFamily === 'JetBrains Mono') fontStack = '"JetBrains Mono", Vazirmatn, monospace';

  const bgImageUrl = settings.bgImageUrl || '/assets/images/tehran_blossom_bg.jpg';
  const blurPx = Math.max(0, Number(settings.bgBlur || 0));
  const brightnessPct = Math.max(40, Math.min(130, Number(settings.bgBrightness ?? 100)));
  const overlayAlpha = Math.max(
    0,
    Math.min(
      0.85,
      paletteMode === 'dark'
        ? Math.max(0.35, Number(settings.bgOverlayOpacity ?? 35) / 100)
        : Number(settings.bgOverlayOpacity ?? 5) / 100
    )
  );
  const overlayRgb = paletteMode === 'dark' ? '10, 15, 30' : '255, 255, 255';

  let bgLayerStyle = '';
  if (settings.bgType === 'solid') {
    bgLayerStyle = `background: ${settings.bgSolidColor || '#eef2ff'};`;
  } else if (settings.bgType === 'gradient') {
    bgLayerStyle = `background: ${settings.bgGradient || DEFAULT_APPEARANCE.bgGradient};`;
  } else {
    bgLayerStyle = `
      background-image: url("${bgImageUrl.replace(/"/g, '\\"')}");
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
    `;
  }

  const css = `
    :root {
      --primary: ${selectedPalette.hex};
      --primary-secondary: ${selectedPalette.hexSecondary};
      --font-family: ${fontStack};
    }

    body {
      font-family: var(--font-family) !important;
      background-color: ${paletteMode === 'dark' ? '#090d16' : '#f1f5f9'} !important;
      position: relative;
      min-height: 100dvh;
    }

    body::before {
      content: "";
      position: fixed;
      inset: -24px;
      z-index: -2;
      pointer-events: none;
      ${bgLayerStyle}
      filter: blur(${blurPx}px) brightness(${brightnessPct}%);
      transform: scale(${blurPx > 0 ? '1.04' : '1'});
      transition: filter 0.25s ease, transform 0.25s ease;
    }

    body::after {
      content: "";
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
      background: rgba(${overlayRgb}, ${overlayAlpha});
      transition: background 0.25s ease;
    }
  `;

  let styleEl = document.getElementById('custom-appearance-dynamic-style');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'custom-appearance-dynamic-style';
    document.head.appendChild(styleEl);
  }
  styleEl.innerHTML = css;
};

interface AppearanceSettingsProps {
  appSettings: AppSettings;
  saveSettings: (settings: AppSettings) => void;
}

export const AppearanceSettings: React.FC<AppearanceSettingsProps> = ({
  appSettings,
  saveSettings,
}) => {
  const appearance: AppearanceState = {
    ...DEFAULT_APPEARANCE,
    ...(appSettings.appearance || {}),
  };

  const [customUrlInput, setCustomUrlInput] = useState(
    appearance.bgType === 'custom' ? appearance.bgImageUrl : ''
  );
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const previewMode = resolveThemeMode(appearance.themeMode);
  const activePalette = PALETTES.find((p) => p.id === appearance.primaryColor) || PALETTES[0];

  const updateAppearance = (patch: Partial<AppearanceState>) => {
    const nextAppearance: AppearanceState = { ...appearance, ...patch };
    const nextThemeMode = resolveThemeMode(nextAppearance.themeMode);
    saveSettings({
      ...appSettings,
      theme: nextThemeMode,
      backgroundUrl: nextAppearance.bgImageUrl,
      appearance: nextAppearance,
    });
    applyAppearanceToDom(nextAppearance);
  };

  const handleUploadWallpaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);

    if (file.size > 2.5 * 1024 * 1024) {
      setFeedback({
        type: 'err',
        msg: 'حجم تصویر انتخابی باید کمتر از ۲.۵ مگابایت باشد تا در مرورگر ذخیره شود.',
      });
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateAppearance({ bgType: 'custom', bgImageUrl: reader.result });
        setCustomUrlInput('');
        setFeedback({ type: 'ok', msg: 'تصویر پس‌زمینه سفارشی ذخیره و اعمال شد.' });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = customUrlInput.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) {
      setFeedback({ type: 'err', msg: 'لطفاً آدرس معتبر تصویر با https:// وارد کنید.' });
      return;
    }
    updateAppearance({ bgType: 'custom', bgImageUrl: url });
    setFeedback({ type: 'ok', msg: 'نشانی تصویر پس‌زمینه اعمال شد.' });
  };

  const handleExportTheme = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(appearance, null, 2));
    const anchor = document.createElement('a');
    anchor.setAttribute('href', dataStr);
    anchor.setAttribute('download', 'hamyarnet-theme.json');
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setFeedback({ type: 'ok', msg: 'فایل تنظیمات ظاهری دانلود شد.' });
  };

  const handleImportTheme = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        if (!parsed || typeof parsed !== 'object') throw new Error();
        updateAppearance(parsed);
        setFeedback({ type: 'ok', msg: 'تم انتخابی با موفقیت اعمال شد.' });
      } catch {
        setFeedback({ type: 'err', msg: 'فایل تم انتخاب شده معتبر نیست.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    updateAppearance(DEFAULT_APPEARANCE);
    setCustomUrlInput('');
    setFeedback({ type: 'ok', msg: 'تنظیمات ظاهری به حالت پیش‌فرض بازگشت.' });
  };

  const overlayAlpha = Math.max(
    0,
    Math.min(
      0.85,
      previewMode === 'dark'
        ? Math.max(0.35, Number(appearance.bgOverlayOpacity ?? 35) / 100)
        : Number(appearance.bgOverlayOpacity ?? 5) / 100
    )
  );

  return (
    <div className="space-y-6" dir="rtl">
      {/* Live Interactive Preview Banner */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-white/15 overflow-hidden shadow-sm">
        <div className="px-4 py-2.5 bg-slate-100/90 dark:bg-white/5 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between text-xs font-extrabold text-slate-700 dark:text-slate-200">
          <span className="flex items-center gap-2">
            <Sparkles size={15} style={{ color: activePalette.hex }} />
            <span>پیش‌نمایش زنده ظاهر داشبورد</span>
          </span>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {previewMode === 'dark' ? 'حالت تاریک' : 'حالت روشن'} · {activePalette.name}
          </span>
        </div>

        <div className="relative h-56 md:h-64 overflow-hidden flex flex-col items-center justify-between p-4 select-none">
          {/* Background preview layer */}
          <div
            className="absolute inset-0 transition-all duration-200"
            style={{
              ...(appearance.bgType === 'solid'
                ? { background: appearance.bgSolidColor }
                : appearance.bgType === 'gradient'
                ? { background: appearance.bgGradient }
                : {
                    backgroundImage: `url("${appearance.bgImageUrl || '/assets/images/tehran_blossom_bg.jpg'}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }),
              filter: `blur(${Math.min(12, appearance.bgBlur || 0)}px) brightness(${appearance.bgBrightness ?? 100}%)`,
              transform: (appearance.bgBlur || 0) > 0 ? 'scale(1.06)' : 'scale(1)',
            }}
          />
          <div
            className="absolute inset-0 transition-colors"
            style={{
              backgroundColor:
                previewMode === 'dark'
                  ? `rgba(10, 15, 30, ${overlayAlpha})`
                  : `rgba(255, 255, 255, ${overlayAlpha})`,
            }}
          />

          {/* Mini Dashboard Mock */}
          <div className="relative z-10 w-full flex flex-col items-center gap-2.5">
            <div
              className={`flex items-center gap-1.5 font-black text-lg ${
                previewMode === 'dark' ? 'text-white' : 'text-[#172144]'
              }`}
            >
              <span>۱۴:۳۰</span>
              <Clock size={16} />
            </div>

            <div
              className={`w-full max-w-sm h-9 rounded-full px-3.5 flex items-center justify-between text-[11px] border shadow-md backdrop-blur-xl ${
                previewMode === 'dark'
                  ? 'bg-slate-900/85 border-white/15 text-slate-300'
                  : 'bg-white/95 border-indigo-200 text-slate-500'
              }`}
            >
              <span>جستجو در گوگل یا وارد کردن آدرس...</span>
              <Search size={13} style={{ color: activePalette.hex }} />
            </div>
          </div>

          {/* Mini Cards Row */}
          <div className="relative z-10 w-full max-w-lg grid grid-cols-3 gap-2.5">
            {['سایت‌های من', 'بازارهای مالی', 'دستیار جمنای'].map((label, i) => (
              <div
                key={label}
                className={`rounded-2xl p-2.5 border backdrop-blur-xl shadow-sm flex flex-col gap-1.5 ${
                  previewMode === 'dark'
                    ? 'bg-slate-900/75 border-white/15 text-white'
                    : 'bg-white/80 border-white/90 text-[#172144]'
                }`}
              >
                <div
                  className="w-6 h-1.5 rounded-full"
                  style={{
                    backgroundColor: i === 2 ? activePalette.hex : activePalette.hexSecondary,
                  }}
                />
                <span className="text-[11px] font-extrabold truncate">{label}</span>
              </div>
            ))}
          </div>

          {/* Mini Bottom Pill Dock */}
          <div
            className={`relative z-10 px-4 py-1.5 rounded-full backdrop-blur-xl border text-[10px] font-extrabold flex items-center gap-4 shadow ${
              previewMode === 'dark'
                ? 'bg-slate-900/85 border-white/15 text-slate-300'
                : 'bg-white/85 border-white text-slate-600'
            }`}
          >
            <span style={{ color: activePalette.hex }}>خانه</span>
            <span>سایت‌ها</span>
            <span>بازارها</span>
            <span>هوش مصنوعی</span>
            <span>تنظیمات</span>
          </div>
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Column 1: Theme Mode, Accent Color, Font */}
        <div className="space-y-5">
          {/* Theme Mode */}
          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-3">
            <h3 className="text-sm font-black text-[#172144] dark:text-white flex items-center gap-2">
              <Sun size={16} className="text-amber-500" />
              <span>حالت کلی صفحه</span>
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'light', label: 'روشن', Icon: Sun },
                { id: 'dark', label: 'تاریک', Icon: Moon },
                { id: 'system', label: 'خودکار سیستم', Icon: Monitor },
              ].map((m) => {
                const active = appearance.themeMode === m.id;
                const Icon = m.Icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateAppearance({ themeMode: m.id as any })}
                    className={`py-2.5 px-2 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    <Icon size={16} />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Palette */}
          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-3">
            <h3 className="text-sm font-black text-[#172144] dark:text-white flex items-center gap-2">
              <Palette size={16} className="text-indigo-500" />
              <span>رنگ اصلی رابط کاربری</span>
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {PALETTES.map((p) => {
                const selected = appearance.primaryColor === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => updateAppearance({ primaryColor: p.id })}
                    className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                      selected
                        ? 'bg-white dark:bg-white/10 border-indigo-500 ring-2 ring-indigo-500/20 text-[#172144] dark:text-white'
                        : 'bg-white/70 dark:bg-white/5 border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full ${p.colorClass} flex items-center justify-center text-white shadow-sm`}
                    >
                      {selected && <Check size={12} />}
                    </span>
                    <span>{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders: Blur, Brightness, Overlay */}
          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-4">
            <h3 className="text-sm font-black text-[#172144] dark:text-white flex items-center gap-2">
              <Sliders size={16} className="text-violet-500" />
              <span>تنظیمات افکت و خوانایی پس‌زمینه</span>
            </h3>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between font-bold text-slate-700 dark:text-slate-200">
                  <span>تاری پس‌زمینه (Blur)</span>
                  <span className="tabular-nums font-mono">{appearance.bgBlur || 0}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={appearance.bgBlur || 0}
                  onChange={(e) => updateAppearance({ bgBlur: Number(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between font-bold text-slate-700 dark:text-slate-200">
                  <span>روشنایی پس‌زمینه</span>
                  <span className="tabular-nums font-mono">{appearance.bgBrightness ?? 100}%</span>
                </div>
                <input
                  type="range"
                  min={45}
                  max={130}
                  value={appearance.bgBrightness ?? 100}
                  onChange={(e) => updateAppearance({ bgBrightness: Number(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between font-bold text-slate-700 dark:text-slate-200">
                  <span>شدت لایه محافظ خوانایی</span>
                  <span className="tabular-nums font-mono">{appearance.bgOverlayOpacity ?? 5}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={appearance.bgOverlayOpacity ?? 5}
                  onChange={(e) => updateAppearance({ bgOverlayOpacity: Number(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Column 2: Background Source (Gallery, Gradient, Solid, Custom) + Font + Backup */}
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-4">
            <h3 className="text-sm font-black text-[#172144] dark:text-white flex items-center gap-2">
              <ImageIcon size={16} className="text-sky-500" />
              <span>تصویر و نوع پس‌زمینه</span>
            </h3>

            {/* Mode tabs */}
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-white/5">
              {[
                { id: 'image', label: 'گالری' },
                { id: 'gradient', label: 'گرادیانت' },
                { id: 'solid', label: 'تک‌رنگ' },
                { id: 'custom', label: 'سفارشی' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => updateAppearance({ bgType: tab.id as any })}
                  className={`py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    appearance.bgType === tab.id ||
                    (tab.id === 'image' &&
                      (appearance.bgType === 'blurred' || appearance.bgType === 'abstract'))
                      ? 'bg-white dark:bg-indigo-600 text-[#172144] dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Wallpaper Gallery */}
            {(appearance.bgType === 'image' ||
              appearance.bgType === 'blurred' ||
              appearance.bgType === 'abstract') && (
              <div className="grid grid-cols-2 gap-2.5">
                {WALLPAPER_PRESETS.map((wp) => {
                  const selected = appearance.bgImageUrl === wp.url;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => updateAppearance({ bgType: 'image', bgImageUrl: wp.url })}
                      className={`group relative h-24 rounded-2xl overflow-hidden border-2 transition-all cursor-pointer text-right ${
                        selected
                          ? 'border-indigo-600 ring-2 ring-indigo-500/30'
                          : 'border-white/80 dark:border-white/10 hover:border-indigo-400'
                      }`}
                    >
                      <img
                        src={wp.url}
                        alt={wp.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-slate-950/75 to-transparent flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-white">{wp.title}</span>
                        {selected && (
                          <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                            <Check size={12} />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Gradients */}
            {appearance.bgType === 'gradient' && (
              <div className="grid grid-cols-2 gap-2.5">
                {GRADIENT_PRESETS.map((g) => {
                  const selected = appearance.bgGradient === g.value;
                  return (
                    <button
                      key={g.label}
                      type="button"
                      onClick={() => updateAppearance({ bgType: 'gradient', bgGradient: g.value })}
                      className={`h-16 rounded-2xl p-2.5 border-2 flex items-end justify-between transition-all cursor-pointer ${
                        selected ? 'border-indigo-600 scale-[1.02]' : 'border-white/60 dark:border-white/10'
                      }`}
                      style={{ background: g.value }}
                    >
                      <span className="text-[11px] font-black px-2 py-0.5 rounded-lg bg-white/80 dark:bg-slate-950/60 text-slate-900 dark:text-white">
                        {g.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Solid Colors */}
            {appearance.bgType === 'solid' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  {SOLID_COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateAppearance({ bgType: 'solid', bgSolidColor: hex })}
                      className={`w-9 h-9 rounded-xl border-2 cursor-pointer transition-transform ${
                        appearance.bgSolidColor === hex
                          ? 'border-indigo-600 scale-110'
                          : 'border-slate-300 dark:border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={hex}
                    />
                  ))}
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 mr-auto cursor-pointer">
                    <span>انتخاب آزاد:</span>
                    <input
                      type="color"
                      value={appearance.bgSolidColor}
                      onChange={(e) =>
                        updateAppearance({ bgType: 'solid', bgSolidColor: e.target.value })
                      }
                      className="w-9 h-9 rounded-xl border border-slate-200 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Custom Image Upload or URL */}
            {appearance.bgType === 'custom' && (
              <div className="space-y-3">
                <label className="flex flex-col items-center justify-center gap-2 py-5 px-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-white/20 bg-white/70 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 cursor-pointer transition-colors">
                  <Upload size={20} className="text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    انتخاب تصویر از دستگاه (حداکثر ۲.۵ مگابایت)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadWallpaper}
                    className="hidden"
                  />
                </label>

                <form onSubmit={handleApplyUrl} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customUrlInput}
                    onChange={(e) => setCustomUrlInput(e.target.value)}
                    placeholder="یا آدرس اینترنتی تصویر (https://...)"
                    dir="ltr"
                    className="flex-1 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-indigo-500 text-left"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    اعمال
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Font + Export / Import / Reset */}
          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-4">
            <h3 className="text-sm font-black text-[#172144] dark:text-white flex items-center gap-2">
              <Type size={16} className="text-emerald-500" />
              <span>فونت و مدیریت پروفایل ظاهری</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['Vazirmatn', 'Inter', 'Space Grotesk', 'JetBrains Mono'] as const).map((font) => (
                <button
                  key={font}
                  type="button"
                  onClick={() => updateAppearance({ fontFamily: font })}
                  className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer truncate ${
                    appearance.fontFamily === font
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/10'
                  }`}
                >
                  {font === 'Vazirmatn' ? 'وزیرمتن' : font}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={handleExportTheme}
                className="py-2 px-2.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download size={13} /> خروجی تم
              </button>
              <label className="py-2 px-2.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                <Upload size={13} /> ورود تم
                <input type="file" accept=".json" onChange={handleImportTheme} className="hidden" />
              </label>
              <button
                type="button"
                onClick={handleReset}
                className="py-2 px-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw size={13} /> پیش‌فرض
              </button>
            </div>
          </div>

          {feedback && (
            <div
              className={`px-3.5 py-2.5 rounded-2xl text-xs font-bold border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300'
              }`}
            >
              {feedback.msg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppearanceSettings;
