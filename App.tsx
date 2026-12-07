import React, { useState, useEffect, useRef } from 'react';
import { Search, Settings, Scan, X, FileText, LogOut, LogIn, Clock, History, TrendingUp, ArrowUpLeft, Sparkles, Clipboard, Download, Upload, Database, CheckCircle2, AlertTriangle, User as UserIcon, Cloud, CloudUpload, CloudDownload, Loader2, Coffee, Palette, ChevronDown, BarChart3, UserPlus, Shield, Users as UsersIcon, Mail, Phone, AlignRight, Eye, EyeOff } from 'lucide-react';
import AnalogClock from './components/AnalogClock';
import AIChat from './components/AIChat';
import PopularSites from './components/PopularSites';
import ToolsPanel from './components/ToolsPanel';
import JalaliCalendar from './components/JalaliCalendar';
import NewsWidget from './components/NewsWidget';
import CommunityForum from './components/CommunityForum';
import InvoiceGenerator from './components/InvoiceGenerator';
import MarketWeatherWidget from './components/MarketWeatherWidget';
import SimpleWeatherWidget from './components/SimpleWeatherWidget';
import LensModal from './components/LensModal';
import AuthModal from './components/AuthModal';
import UserManagement from './components/UserManagement';
import ServiceCatalog from './components/ServiceCatalog';
import VisitorRegistration from './components/VisitorRegistration';
import AdminAnalytics from './components/AdminAnalytics';
import { AppearanceSettings, applyAppearanceToDom, DEFAULT_APPEARANCE, PALETTE_CLASSES } from './components/AppearanceSettings';
import { toJalali, getOccasionsInfo } from './utils/jalali';
import type { AppSettings, User, InvoiceInitialData, UserProfile, WidgetVisibility } from './types';
import { googleSignIn } from './utils/firebaseAuth';
import { uploadBackupToGoogleDrive, restoreBackupFromGoogleDrive } from './utils/googleDrive';
import { syncToFirestore, syncFromFirestore } from './utils/firestoreSync';

const TRENDING_SEARCHES = [
  'دیجی‌کالا', 'ترب', 'ChatGPT', 'قیمت دلار امروز', 'قیمت طلا و سکه',
  'سنجش', 'ثبت نام کنکور', 'ای‌استخدام', 'فیلیمو', 'آپارات'
];

declare global {
  interface Window {
    [key: string]: any;
  }
}

export interface ColorPalette {
  id: string;
  name: string;
  mode: 'light' | 'dark';
  primary: string;
  text: string;
  hoverBg: string;
  activeBorder: string;
  activeBg: string;
  ring: string;
  hueRotate: string;
  gradientAccent: string;
  glowColor: string;
  buttonBg: string;
  badgeBg: string;
}

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'ocean',
    name: 'سرمه‌ای اقیانوس',
    mode: 'dark',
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
];

type CafePanel = 'market' | 'invoice' | 'catalog' | 'forum' | 'visitor' | 'users' | 'analytics' | null;

const CAFE_PANEL_TITLES: Record<Exclude<CafePanel, null>, string> = {
  market: 'بازارهای مالی و آب‌وهوا',
  invoice: 'فاکتورساز',
  catalog: 'نرخنامه خدمات',
  forum: 'انجمن گفت‌وگو',
  visitor: 'ثبت بازدیدکننده',
  users: 'مدیریت کاربران',
  analytics: 'آمار و نظارت زنده',
};

const DEFAULT_WIDGETS: WidgetVisibility = {
  clock: true,
  weather: true,
  news: true,
  calendar: true,
  tools: true,
};

const getGreeting = (hour: number) => {
  if (hour >= 5 && hour < 12) return 'صبح بخیر';
  if (hour >= 12 && hour < 17) return 'ظهر بخیر';
  if (hour >= 17 && hour < 20) return 'عصر بخیر';
  return 'شب بخیر';
};

const App: React.FC = () => {
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
  const [appSettings, setAppSettings] = useState<AppSettings>({
    backgroundUrl: '',
    userName: '',
    clockStyle: 'classic',
    theme: 'ocean',
    bgOpacity: 100,
    bgBlur: 0,
    widgets: { ...DEFAULT_WIDGETS },
    cafeToolsEnabled: false,
  });

  const getCurrentPalette = () => {
    if (appSettings.appearance) {
      const mode = appSettings.appearance.themeMode === 'system'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : appSettings.appearance.themeMode;
      const color = appSettings.appearance.primaryColor || 'blue';
      const resolvedMode = (mode === 'light') ? 'light' : 'dark';
      const pData = PALETTE_CLASSES[color]?.[resolvedMode] || PALETTE_CLASSES.blue[resolvedMode];
      return {
        id: color,
        name: `پالت ${color}`,
        mode: resolvedMode,
        ...pData
      } as ColorPalette;
    }
    const t = appSettings.theme || 'ocean';
    const found = COLOR_PALETTES.find(p => p.id === t);
    return found || COLOR_PALETTES[0];
  };
  const palette = getCurrentPalette();

  useEffect(() => {
    if (appSettings.appearance) {
      applyAppearanceToDom(appSettings.appearance);
    } else {
      if (palette.mode === 'light') {
        document.body.classList.add('theme-light');
        document.body.classList.remove('theme-dark');
      } else {
        document.body.classList.add('theme-dark');
        document.body.classList.remove('theme-light');
      }
    }
    document.body.setAttribute('data-palette', palette.id);
  }, [palette.id, palette.mode, appSettings.appearance]);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [backupStatus, setBackupStatus] = useState<{ type: 'success' | 'error' | 'none', msg: string }>({ type: 'none', msg: '' });
  const [googleToken, setGoogleToken] = useState<string | null>(localStorage.getItem('google_access_token'));
  const [googleEmail, setGoogleEmail] = useState<string>(localStorage.getItem('google_user_email') || '');
  const [googleBackupLoading, setGoogleBackupLoading] = useState(false);
  const [firestoreSyncLoading, setFirestoreSyncLoading] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSearchOverlay, setShowSearchOverlay] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [now, setNow] = useState(new Date());
  const [showSettings, setShowSettings] = useState(false);
  const [showAppearance, setShowAppearance] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showLens, setShowLens] = useState(false);
  const [showCafeMenu, setShowCafeMenu] = useState(false);
  const [cafePanel, setCafePanel] = useState<CafePanel>(null);
  const [invoiceInitialData, setInvoiceInitialData] = useState<InvoiceInitialData | null>(null);
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('operator-profile');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          fullName: parsed.fullName || '',
          email: parsed.email || '',
          mobile: parsed.mobile || '',
          bio: parsed.bio || '',
          ...parsed,
        };
      }
    } catch (e) { /* ignore */ }
    return { fullName: '', email: '', mobile: '', bio: '' };
  });

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const cafeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const autoTriggerDrive = localStorage.getItem('auto_trigger_google_drive');
    if (autoTriggerDrive === 'true') {
      localStorage.removeItem('auto_trigger_google_drive');
      setShowSettings(true);
      setTimeout(() => {
        handleConnectGoogleDrive(true);
      }, 1000);
    }

    const interval = setInterval(() => setNow(new Date()), 1000);
    const savedUserSession = localStorage.getItem('user_session');
    if (savedUserSession) {
      try {
        const user = JSON.parse(savedUserSession);
        setCurrentUser(user);
      } catch (e) {
        console.error("Failed to parse user session", e);
      }
    }

    const savedSettings = localStorage.getItem('app-settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        if (parsed.bgOpacity === undefined) parsed.bgOpacity = 100;
        if (parsed.bgBlur === undefined) parsed.bgBlur = 0;
        if ((parsed.theme === 'light' || parsed.theme === 'dark' || !parsed.theme) && !parsed.appearance) {
          parsed.theme = 'ocean';
        }
        if (!parsed.widgets) parsed.widgets = { ...DEFAULT_WIDGETS };
        if (parsed.cafeToolsEnabled === undefined) parsed.cafeToolsEnabled = false;
        localStorage.setItem('app-settings', JSON.stringify(parsed));
        setAppSettings(parsed);
        if (parsed.appearance) {
          applyAppearanceToDom(parsed.appearance);
        } else {
          applyAppearanceToDom(DEFAULT_APPEARANCE);
        }
      } catch (e) {
        console.error("Failed to parse app settings", e);
      }
    } else {
      applyAppearanceToDom(DEFAULT_APPEARANCE);
    }

    const savedHistory = localStorage.getItem('search_history');
    if (savedHistory) {
      try {
        setSearchHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse search history", e);
      }
    }

    const handleOpenInvoice = (e: CustomEvent<InvoiceInitialData>) => {
      setInvoiceInitialData(e.detail);
      setCafePanel('invoice');
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSearchOverlay(false);
      }
      if (cafeMenuRef.current && !cafeMenuRef.current.contains(event.target as Node)) {
        setShowCafeMenu(false);
      }
    };

    window.addEventListener('open_invoice_with_data', handleOpenInvoice as EventListener);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      clearInterval(interval);
      window.removeEventListener('open_invoice_with_data', handleOpenInvoice as EventListener);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('user_session', JSON.stringify(user));
    const newSettings = { ...appSettings, userName: user.fullName };
    setAppSettings(newSettings);
    localStorage.setItem('app-settings', JSON.stringify(newSettings));
    setShowAuth(false);
  };

  const handleLogout = () => {
    if (confirm('آیا می‌خواهید از حساب کاربری خارج شوید؟')) {
      localStorage.removeItem('user_session');
      setCurrentUser(null);
      setShowSettings(false);
    }
  };

  const handleConnectGoogleDrive = async (force: boolean = false) => {
    const inIframe = typeof window !== 'undefined' && window.self !== window.top;

    if (inIframe && !force) {
      localStorage.setItem('auto_trigger_google_drive', 'true');
      setBackupStatus({
        type: 'error',
        msg: 'به دلیل محدودیت‌های امنیتی مرورگر در پیش‌نمایش، فرآیند اتصال به گوگل درایو باید در تب جدید انجام شود. در حال انتقال خودکار به تب جدید...'
      });
      try {
        const newWindow = window.open(window.location.href, '_blank');
        if (!newWindow) {
          setBackupStatus({
            type: 'error',
            msg: 'پاپ‌آپ باز کردن تب جدید مسدود شد. لطفاً برنامه را در یک تب جدید باز کنید و به گوگل درایو متصل شوید.'
          });
        }
      } catch (e) {
        setBackupStatus({
          type: 'error',
          msg: 'امکان بازکردن خودکار تب جدید وجود ندارد. لطفاً برنامه را در یک تب جدید باز کنید.'
        });
      }
      return;
    }

    try {
      const { user } = await googleSignIn();
      setGoogleToken(localStorage.getItem('google_access_token'));
      setGoogleEmail(localStorage.getItem('google_user_email') || user.email || '');
      setBackupStatus({
        type: 'success',
        msg: 'حساب گوگل درایو با موفقیت متصل شد! اکنون می‌توانید اطلاعات خود را مستقیماً در درایو پشتیبان‌گیری یا بازیابی نمایید.'
      });
    } catch (err: any) {
      console.error(err);
      let errorMsg = `خطا در اتصال به گوگل درایو: ${err.message || 'خطای شبکه'}`;
      if (err.code === 'auth/popup-closed-by-user' || (err.message && err.message.includes('popup-closed-by-user'))) {
        errorMsg = 'پنجره ورود توسط شما بسته شد. لطفاً فرآیند ورود را تا پایان ادامه دهید و پنجره را نبندید.';
      } else if (err.code === 'auth/popup-blocked' || (err.message && err.message.includes('popup-blocked'))) {
        errorMsg = 'پنجره پاپ‌آپ توسط مرورگر مسدود شده است. لطفاً پاپ‌آپ‌ها را در مرورگر خود مجاز کرده یا برنامه را در یک تب جدید باز کنید.';
      }
      setBackupStatus({ type: 'error', msg: errorMsg });
    }
  };

  const handleDisconnectGoogleDrive = () => {
    localStorage.removeItem('google_access_token');
    localStorage.removeItem('google_user_email');
    localStorage.removeItem('google_user_name');
    setGoogleToken(null);
    setGoogleEmail('');
    setBackupStatus({ type: 'success', msg: 'اتصال به گوگل درایو با موفقیت قطع گردید.' });
  };

  const handleUploadToGoogleDrive = async () => {
    const token = localStorage.getItem('google_access_token');
    if (!token) {
      setBackupStatus({ type: 'error', msg: 'توکن دسترسی گوگل یافت نشد. لطفاً ابتدا به حساب گوگل متصل شوید.' });
      return;
    }
    setGoogleBackupLoading(true);
    try {
      await uploadBackupToGoogleDrive(token);
      setBackupStatus({
        type: 'success',
        msg: 'پشتیبان‌گیری با موفقیت در گوگل درایو انجام شد!'
      });
    } catch (err: any) {
      console.error(err);
      setBackupStatus({ type: 'error', msg: `خطا در پشتیبان‌گیری در گوگل درایو: ${err.message}` });
    } finally {
      setGoogleBackupLoading(false);
    }
  };

  const handleRestoreFromGoogleDrive = async () => {
    const token = localStorage.getItem('google_access_token');
    if (!token) {
      setBackupStatus({ type: 'error', msg: 'توکن دسترسی گوگل یافت نشد. لطفاً ابتدا به حساب گوگل متصل شوید.' });
      return;
    }
    setGoogleBackupLoading(true);
    try {
      await restoreBackupFromGoogleDrive(token);
      setBackupStatus({
        type: 'success',
        msg: 'اطلاعات با موفقیت از گوگل درایو بازگردانی شدند! سیستم تا ۲ ثانیه دیگر به صورت خودکار راه‌اندازی مجدد می‌شود.'
      });
      setTimeout(() => { window.location.reload(); }, 2200);
    } catch (err: any) {
      console.error(err);
      setBackupStatus({ type: 'error', msg: `خطا در بازگردانی اطلاعات از گوگل درایو: ${err.message}` });
    } finally {
      setGoogleBackupLoading(false);
    }
  };

  const handleSyncToFirestore = async () => {
    if (!currentUser) {
      setBackupStatus({ type: 'error', msg: 'برای همگام‌سازی ابری فایراستور ابتدا باید وارد حساب کاربری خود شوید.' });
      return;
    }
    setFirestoreSyncLoading(true);
    try {
      const res = await syncToFirestore(currentUser.id);
      setBackupStatus({ type: res.success ? 'success' : 'error', msg: res.message });
    } catch (err: any) {
      console.error(err);
      setBackupStatus({ type: 'error', msg: `خطا در همگام‌سازی فایراستور: ${err.message}` });
    } finally {
      setFirestoreSyncLoading(false);
    }
  };

  const handleSyncFromFirestore = async () => {
    if (!currentUser) {
      setBackupStatus({ type: 'error', msg: 'برای بازیابی اطلاعات از فایراستور ابتدا باید وارد حساب کاربری خود شوید.' });
      return;
    }
    setFirestoreSyncLoading(true);
    try {
      const res = await syncFromFirestore(currentUser.id);
      setBackupStatus({ type: res.success ? 'success' : 'error', msg: res.message });
    } catch (err: any) {
      console.error(err);
      setBackupStatus({ type: 'error', msg: `خطا در بازیابی اطلاعات فایراستور: ${err.message}` });
    } finally {
      setFirestoreSyncLoading(false);
    }
  };

  const saveSettings = (newSettings: AppSettings) => {
    setAppSettings(newSettings);
    localStorage.setItem('app-settings', JSON.stringify(newSettings));
  };

  const toggleWidget = (key: keyof WidgetVisibility) => {
    const widgets = { ...(appSettings.widgets || DEFAULT_WIDGETS), [key]: !(appSettings.widgets || DEFAULT_WIDGETS)[key] };
    saveSettings({ ...appSettings, widgets });
  };

  const handleExportBackup = () => {
    try {
      const backupData: Record<string, string | null> = {};
      const BACKUP_KEYS = [
        'bookmarks_v5',
        'bookmark_clicks_v2',
        'tasks_v2',
        'user_events',
        'forum_posts',
        'users_db',
        'service_catalog_v1',
        'saved_invoices',
        'contacts',
        'notes_db',
        'app-settings',
        'selected_weather_city',
        'search_history',
        'popular_sites_v1',
        'operator-profile'
      ];

      BACKUP_KEYS.forEach(key => {
        backupData[key] = localStorage.getItem(key);
      });

      const container = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        appName: 'Hamyar Web',
        data: backupData
      };

      const jsonStr = JSON.stringify(container, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const d = new Date();
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      a.download = `hamyar_web_backup_${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setBackupStatus({
        type: 'success',
        msg: 'فایل پشتیبان با موفقیت دانلود شد. این فایل شامل میانبرها، وظایف، یادداشت‌ها، مخاطبین، تاریخچه جستجو و تنظیمات شماست.'
      });
    } catch (err) {
      console.error(err);
      setBackupStatus({ type: 'error', msg: 'خطا در ایجاد فایل پشتیبان. لطفا مجددا تلاش فرمایید.' });
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        if (!parsed || (parsed.appName !== 'Hamyar Web' && parsed.appName !== 'NetCafe Pro' && !parsed.data)) {
          throw new Error('فرمت فایل پشتیبان نامعتبر است.');
        }

        const data = parsed.data || {};
        const keysImported: string[] = [];

        Object.keys(data).forEach(key => {
          if (data[key] !== null && data[key] !== undefined) {
            localStorage.setItem(key, data[key]);
            keysImported.push(key);
          }
        });

        if (keysImported.length === 0) {
          throw new Error('فایل پشتیبان حاوی داده معتبری نبود.');
        }

        setBackupStatus({
          type: 'success',
          msg: 'پشتیبان با موفقیت بازگردانی شد! سیستم تا ۲ ثانیه دیگر به صورت خودکار بارگذاری مجدد می‌شود.'
        });

        setTimeout(() => { window.location.reload(); }, 2200);
      } catch (err: any) {
        console.error(err);
        setBackupStatus({
          type: 'error',
          msg: err.message || 'خطا در بازخوانی فایل پشتیبان. اطمینان حاصل کنید فایل معتبر است.'
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm.length > 1) fetchSuggestions(searchTerm);
      else { setSuggestions([]); }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchSuggestions = (query: string) => {
    const callbackName = 'google_suggest_cb_' + Date.now();
    window[callbackName] = (data: any) => {
      if (data && data[1]) { setSuggestions(data[1]); }
      delete window[callbackName];
      document.getElementById(callbackName)?.remove();
    };
    const script = document.createElement('script');
    script.id = callbackName;
    script.src = `https://suggestqueries.google.com/complete/search?client=chrome&q=${encodeURIComponent(query)}&callback=${callbackName}`;
    document.body.appendChild(script);
  };

  const jalali = toJalali(now);
  const occasionsInfo = getOccasionsInfo(now, jalali.jm, jalali.jd);
  const widgets = appSettings.widgets || DEFAULT_WIDGETS;
  const firstName = profile.fullName ? profile.fullName.trim().split(/\s+/)[0] : '';

  const addToHistory = (term: string) => {
    if (!term) return;
    const newHistory = [term, ...searchHistory.filter(h => h !== term)].slice(0, 10);
    setSearchHistory(newHistory);
    localStorage.setItem('search_history', JSON.stringify(newHistory));
  };

  const removeFromHistory = (term: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newHistory = searchHistory.filter(h => h !== term);
    setSearchHistory(newHistory);
    localStorage.setItem('search_history', JSON.stringify(newHistory));
  };

  const clearHistory = () => {
    setSearchHistory([]);
    localStorage.removeItem('search_history');
  };

  const handleSearch = (e?: React.FormEvent, term?: string) => {
    if (e) e.preventDefault();
    const query = term || searchTerm;
    if (!query) return;
    addToHistory(query);
    window.location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    setShowSearchOverlay(false);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setSearchTerm(suggestion);
    handleSearch(undefined, suggestion);
  };

  const openCafePanel = (panel: CafePanel) => {
    setShowCafeMenu(false);
    if ((panel === 'users' || panel === 'analytics') && !currentUser) {
      setShowAuth(true);
      return;
    }
    setCafePanel(panel);
  };

  const closeCafePanel = () => {
    setCafePanel(null);
    setInvoiceInitialData(null);
  };

  const saveProfile = () => {
    localStorage.setItem('operator-profile', JSON.stringify(profile));
    saveSettings({ ...appSettings, userName: profile.fullName });
    setShowProfile(false);
  };

  const cafeMenuItems: { id: CafePanel; label: string; icon: React.ReactNode }[] = [
    { id: 'market', label: 'بازارهای مالی و آب‌وهوا', icon: <TrendingUp size={15} /> },
    { id: 'invoice', label: 'فاکتورساز', icon: <FileText size={15} /> },
    { id: 'catalog', label: 'نرخنامه خدمات', icon: <Clipboard size={15} /> },
    { id: 'forum', label: 'انجمن گفت‌وگو', icon: <UsersIcon size={15} /> },
    { id: 'visitor', label: 'ثبت بازدیدکننده', icon: <UserPlus size={15} /> },
    { id: 'users', label: 'مدیریت کاربران', icon: <Shield size={15} /> },
    { id: 'analytics', label: 'آمار و نظارت زنده', icon: <BarChart3 size={15} /> },
  ];

  return (
    <div
      className={`min-h-screen relative flex flex-col p-3 md:p-6 font-[Vazirmatn] text-text-primary bg-transparent transition-colors duration-300 ${palette.mode === 'light' ? 'theme-light' : 'theme-dark'}`}
    >
      <div className="w-full max-w-[1400px] mx-auto flex-1 flex flex-col relative z-10">
        {/* Header */}
        <header className="flex flex-col xl:flex-row items-center justify-between gap-4 md:gap-6 mb-4 md:mb-6 z-50">
          <div className="flex items-center gap-3 w-full xl:w-auto">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
              <Sparkles className="text-white" size={22} />
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl md:text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-400 whitespace-nowrap">همیار وب</h1>
              <p className="text-[10px] md:text-xs opacity-60">صفحه شروع فارسی شما</p>
            </div>
          </div>

          {/* Search */}
          <div className="w-full max-w-2xl relative order-last xl:order-none" ref={searchContainerRef}>
            <form onSubmit={(e) => handleSearch(e)} className="relative z-50">
              <input
                ref={searchInputRef}
                type="text"
                placeholder="جستجو در گوگل..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => setShowSearchOverlay(true)}
                className="w-full bg-surface hover:bg-card-hover focus:bg-surface border border-border rounded-2xl px-5 py-3.5 pr-12 pl-12 text-base md:text-lg text-text-primary transition-all focus:outline-none focus:ring-4 focus:ring-primary/20 shadow-theme-md relative"
              />
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted/60 pointer-events-none" size={20} />
              <button type="button" onClick={() => setShowLens(true)} className="absolute left-4 top-1/2 -translate-y-1/2 p-2 hover:bg-card-hover rounded-full transition-all text-text-muted hover:text-primary z-30" title="جستجوی تصویری (Google Lens)"><Scan size={20} /></button>
            </form>

            {showSearchOverlay && (
              <div className="absolute top-full left-0 right-0 mt-2 border border-border rounded-2xl shadow-theme-lg overflow-hidden z-[100] animate-in fade-in slide-in-from-top-2 bg-surface">
                {searchTerm.length > 0 ? (
                  <ul className="py-2">
                    {suggestions.length > 0 ? suggestions.map((s, index) => (
                      <li key={index}>
                        <button className="w-full text-right px-6 py-3 hover:bg-card-hover flex items-center gap-3 transition-colors text-sm group" onClick={() => handleSuggestionClick(s)}>
                          <Search size={14} className="text-text-muted opacity-60 group-hover:text-primary" />
                          <span className="text-text-primary">{s}</span>
                        </button>
                      </li>
                    )) : (
                      <div className="p-4 text-center text-sm text-text-muted opacity-50">در حال دریافت پیشنهادات...</div>
                    )}
                  </ul>
                ) : (
                  <div className="p-4">
                    {searchHistory.length > 0 && (
                      <div className="mb-4">
                        <div className="flex justify-between items-center mb-2 px-2">
                          <span className="text-xs font-bold text-text-muted flex items-center gap-1"><History size={12} /> جستجوهای اخیر</span>
                          <button onClick={clearHistory} className="text-[10px] text-danger hover:opacity-80 transition-colors">پاکسازی</button>
                        </div>
                        <div className="space-y-1">
                          {searchHistory.map((h, i) => (
                            <div key={i} className="flex items-center justify-between group rounded-lg hover:bg-card-hover px-3 py-2 cursor-pointer transition-colors" onClick={() => handleSuggestionClick(h)}>
                              <div className="flex items-center gap-3">
                                <Clock size={14} className="text-text-muted opacity-50 group-hover:text-primary transition-colors" />
                                <span className="text-sm text-text-secondary group-hover:text-text-primary">{h}</span>
                              </div>
                              <button onClick={(e) => removeFromHistory(h, e)} className="text-text-muted hover:text-danger p-1 opacity-0 group-hover:opacity-100 transition-all"><X size={14} /></button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <span className="text-xs font-bold text-text-muted flex items-center gap-1 mb-3 px-2"><TrendingUp size={12} /> جستجوهای پرکاربرد</span>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {TRENDING_SEARCHES.map((tag, i) => (
                          <button key={i} onClick={() => handleSuggestionClick(tag)} className="flex items-center gap-2 bg-surface-secondary hover:bg-card-hover border border-border rounded-xl p-3 transition-all text-right group">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors shrink-0"><ArrowUpLeft size={14} /></div>
                            <span className="text-xs font-bold text-text-secondary group-hover:text-text-primary">{tag}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 md:gap-3 w-full xl:w-auto justify-end">
            {appSettings.cafeToolsEnabled && (
              <div className="relative" ref={cafeMenuRef}>
                <button
                  onClick={() => setShowCafeMenu((v) => !v)}
                  className="p-2.5 rounded-xl transition-all border bg-white/10 hover:bg-white/20 border-white/10 text-white flex items-center gap-1.5 font-bold text-xs"
                  title="ابزارهای تخصصی"
                >
                  <Coffee size={18} />
                  <span className="hidden md:inline">ابزارهای تخصصی</span>
                  <ChevronDown size={13} className={`transition-transform ${showCafeMenu ? 'rotate-180' : ''}`} />
                </button>
                {showCafeMenu && (
                  <div className="absolute top-full left-0 mt-2 w-64 bg-surface border border-border rounded-2xl shadow-theme-lg overflow-hidden z-[120] animate-in fade-in slide-in-from-top-2">
                    <p className="px-4 py-2.5 text-[10px] font-bold text-text-muted border-b border-border">ابزارهای تکمیلی</p>
                    {cafeMenuItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => openCafePanel(item.id)}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-text-secondary hover:bg-card-hover hover:text-text-primary transition-colors"
                      >
                        <span className="text-primary">{item.icon}</span>
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <button
              onClick={() => setShowAppearance(true)}
              className="p-2.5 rounded-xl transition-all border bg-white/10 hover:bg-white/20 border-white/10 text-white"
              title="شخصی‌سازی ظاهر"
            >
              <Palette size={18} />
            </button>
            <button
              onClick={() => setShowProfile(true)}
              className={`p-2.5 rounded-xl transition-all border ${palette.badgeBg} border-transparent hover:scale-105 flex items-center gap-1.5 font-bold text-xs`}
              title="پروفایل من"
            >
              <UserIcon size={18} />
              {firstName && <span className="hidden md:inline max-w-[90px] truncate">{firstName}</span>}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="p-2.5 rounded-xl transition-all border bg-white/10 hover:bg-white/20 border-white/10 text-white"
              title="تنظیمات"
            >
              <Settings size={18} />
            </button>
          </div>
        </header>

        {/* Hero */}
        <section className="glass-container rounded-[2rem] md:rounded-[2.5rem] p-5 md:p-7 mb-4 md:mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5 flex flex-col gap-2">
              <h2 className="text-2xl md:text-4xl font-black tracking-tight">
                {getGreeting(now.getHours())}{firstName ? `، ${firstName}` : ''}!
              </h2>
              <p className="text-sm md:text-base font-bold text-text-muted">{jalali.fullDate}</p>
              {occasionsInfo.occasions && occasionsInfo.occasions.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {occasionsInfo.occasions.map((occ, idx) => (
                    <span
                      key={idx}
                      className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 ${
                        occasionsInfo.isHoliday
                          ? 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                          : 'bg-amber-500/10 border-amber-500/20 text-amber-200'
                      }`}
                    >
                      <Sparkles size={11} className={occasionsInfo.isHoliday ? 'text-rose-400' : 'text-amber-400'} />
                      {occ}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-text-muted/70 mt-1">امروز مناسبت خاصی نیست — روز خوبی داشته باشید!</p>
              )}
              <p className="text-xs text-text-muted mt-2 leading-relaxed">
                به «همیار وب» خوش آمدید. سایت‌های پرکاربرد ایران را در بخش دسترسی سریع پیدا کنید، جستجو کنید و صفحه‌تان را به سلیقه خودتان شخصی‌سازی کنید.
              </p>
            </div>

            {widgets.clock && (
              <div className="lg:col-span-4 flex flex-col items-center gap-1">
                <AnalogClock variant={appSettings.clockStyle} theme={palette.mode} />
                <div className="text-center mt-1">
                  <span className="text-3xl md:text-4xl font-black tracking-tighter" dir="ltr">
                    {now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            )}

            {widgets.weather && (
              <div className="lg:col-span-3 w-full">
                <SimpleWeatherWidget embedded={true} />
              </div>
            )}
          </div>
        </section>

        {/* Quick access */}
        <section className="glass-container rounded-[2rem] md:rounded-[2.5rem] p-4 md:p-6 mb-4 md:mb-6">
          <PopularSites />
        </section>

        {/* Widgets */}
        {(widgets.news || widgets.calendar || widgets.tools) && (
          <section className="grid grid-cols-1 xl:grid-cols-3 gap-4 md:gap-6 mb-4 md:mb-6">
            {widgets.news && (
              <div className="h-[500px] w-full flex flex-col"><NewsWidget /></div>
            )}
            {widgets.calendar && (
              <div className="w-full h-auto xl:h-[500px] flex flex-col"><JalaliCalendar /></div>
            )}
            {widgets.tools && (
              <div className="w-full h-auto xl:h-[500px] flex flex-col"><ToolsPanel /></div>
            )}
          </section>
        )}

        <footer className="text-center py-4">
          <p className="text-[11px] text-text-muted/70 font-bold">همیار وب — صفحه شروع فارسی شما · دسترسی سریع، جستجوی هوشمند و ابزارهای شخصی</p>
        </footer>
      </div>

      {/* AI chat floating button */}
      <button
        onClick={() => setShowChat(true)}
        className="fixed bottom-6 right-6 z-[400] w-16 h-16 rounded-2xl shadow-2xl shadow-primary/40 flex items-center justify-center text-white hover:scale-110 active:scale-95 transition-all group"
        style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-secondary) 100%)' }}
        title="دستیار هوش مصنوعی"
      >
        <div className="absolute inset-0 bg-white/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
        <Sparkles className="animate-pulse" size={28} />
      </button>

      {showChat && <AIChat onClose={() => setShowChat(false)} theme={palette.mode} />}
      {showLens && <LensModal onClose={() => setShowLens(false)} theme={palette.mode} />}

      {/* Café tools overlay */}
      {cafePanel && (
        <div className="fixed inset-0 z-[550] bg-black/85 backdrop-blur-md overflow-y-auto p-3 md:p-6">
          <div className="max-w-[1400px] mx-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-white">
                <Coffee size={20} className="text-amber-400" />
                <h2 className="font-black text-lg">{CAFE_PANEL_TITLES[cafePanel]}</h2>
              </div>
              <button
                onClick={closeCafePanel}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/15 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all"
              >
                <X size={16} />
                بازگشت به صفحه اصلی
              </button>
            </div>
            {cafePanel === 'market' && <MarketWeatherWidget onClose={closeCafePanel} />}
            {cafePanel === 'invoice' && <InvoiceGenerator onClose={closeCafePanel} settings={appSettings} initialData={invoiceInitialData} />}
            {cafePanel === 'catalog' && <ServiceCatalog onClose={closeCafePanel} />}
            {cafePanel === 'forum' && <CommunityForum onClose={closeCafePanel} />}
            {cafePanel === 'visitor' && (
              <div className="max-w-xl mx-auto">
                <VisitorRegistration theme={palette.mode} onRegisterSuccess={() => { /* ثبت شد */ }} />
              </div>
            )}
            {cafePanel === 'users' && currentUser && <UserManagement onClose={closeCafePanel} currentUser={currentUser} />}
            {cafePanel === 'analytics' && currentUser?.role === 'admin' && <AdminAnalytics onClose={closeCafePanel} theme={palette.mode} />}
          </div>
        </div>
      )}

      {/* Profile modal */}
      {showProfile && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/85 backdrop-blur-md animate-in fade-in p-4">
          <div className="bg-slate-900 text-white border-white/20 shadow-4xl w-full max-w-lg p-6 md:p-8 rounded-[2rem] border max-h-[92vh] overflow-y-auto custom-scrollbar flex flex-col">
            <div className="flex justify-between items-center mb-6 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <UserIcon size={22} className="text-blue-500" />
                <h2 className="text-xl font-bold">پروفایل من</h2>
              </div>
              <button onClick={() => setShowProfile(false)} className="p-2 hover:bg-slate-500/10 rounded-full transition-all"><X size={18} /></button>
            </div>

            <div className="mb-6 border rounded-3xl p-5 relative overflow-hidden bg-gradient-to-br from-indigo-900 via-slate-950 to-blue-900 border-white/20">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none"></div>
              <div className="flex items-center gap-3 relative">
                <div className="w-14 h-14 rounded-full bg-blue-500/20 border border-blue-400/30 flex items-center justify-center font-black text-xl text-blue-300 shadow-md">
                  {profile.fullName ? profile.fullName.trim().charAt(0) : '👤'}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-indigo-200">
                    {profile.fullName || 'کاربر همیار وب'}
                  </h3>
                  <p className="text-[11px] text-white/60 mt-0.5">{profile.email || 'ایمیل شما اینجا نمایش داده می‌شود'}</p>
                </div>
              </div>
              {profile.bio && (
                <p className="text-[11px] text-blue-200/90 mt-4 pt-3 border-t border-white/10 leading-relaxed">{profile.bio}</p>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5 opacity-80">نام و نام خانوادگی</label>
                <input
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  placeholder="مثلاً: سارا محمدی"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm placeholder-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 opacity-80 flex items-center gap-1.5"><Mail size={12} /> ایمیل</label>
                <input
                  type="email"
                  value={profile.email || ''}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  placeholder="example@mail.com"
                  dir="ltr"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm text-left placeholder-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 opacity-80 flex items-center gap-1.5"><Phone size={12} /> شماره موبایل</label>
                <input
                  type="text"
                  value={profile.mobile || ''}
                  onChange={(e) => setProfile({ ...profile, mobile: e.target.value })}
                  placeholder="09121234567"
                  dir="ltr"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm text-left placeholder-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 opacity-80 flex items-center gap-1.5"><AlignRight size={12} /> درباره من</label>
                <textarea
                  value={profile.bio || ''}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  placeholder="چند خط درباره خودتان بنویسید..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 h-20 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm placeholder-slate-500"
                />
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex gap-3">
              <button
                onClick={saveProfile}
                className="flex-1 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-primary/20 hover:opacity-95 transition-all text-sm"
                style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-secondary) 100%)' }}
              >
                ذخیره تغییرات
              </button>
              <button
                onClick={() => setShowProfile(false)}
                className="py-3 px-6 rounded-xl font-bold text-sm bg-white/10 hover:bg-white/15 text-white/90 transition-all"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings modal */}
      {showSettings && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in p-4">
          <div className="bg-slate-900 text-white border-white/20 shadow-4xl w-full max-w-lg p-6 md:p-8 rounded-[2rem] border max-h-[90vh] overflow-y-auto custom-scrollbar flex flex-col">
            <div className="flex justify-between items-center mb-6 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Settings size={20} className="text-blue-500" />
                <h2 className="text-xl md:text-2xl font-bold">تنظیمات</h2>
              </div>
              <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-slate-500/10 rounded-full transition-all"><X size={18} /></button>
            </div>

            <div className="space-y-6 overflow-y-auto flex-1 pr-1 custom-scrollbar">
              {/* Appearance */}
              <div className="p-5 rounded-3xl bg-gradient-to-br from-blue-600/10 to-purple-600/10 border border-blue-500/20 flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <Sparkles size={18} className="text-blue-400" />
                  <h3 className="text-sm font-bold text-blue-400">شخصی‌سازی ظاهر</h3>
                </div>
                <p className="text-[11px] opacity-75 leading-relaxed">
                  تم روشن/تیره، ۱۲ پالت رنگی، پس‌زمینه، فونت، تراکم و انیمیشن‌ها را با پیش‌نمایش زنده تغییر دهید.
                </p>
                <button
                  type="button"
                  onClick={() => { setShowSettings(false); setShowAppearance(true); }}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-500/25 transition-all text-center cursor-pointer"
                >
                  باز کردن پنل شخصی‌سازی ظاهر
                </button>
              </div>

              {/* Widgets visibility */}
              <div className="p-5 rounded-3xl bg-white/5 border border-white/10 flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <Eye size={18} className="text-emerald-400" />
                  <h3 className="text-sm font-bold">نمایش ویجت‌های صفحه اصلی</h3>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { key: 'clock', label: 'ساعت' },
                    { key: 'weather', label: 'آب‌وهوا' },
                    { key: 'news', label: 'اخبار' },
                    { key: 'calendar', label: 'تقویم شمسی' },
                    { key: 'tools', label: 'وظایف و یادداشت‌ها' },
                  ] as { key: keyof WidgetVisibility; label: string }[]).map((w) => (
                    <button
                      key={w.key}
                      onClick={() => toggleWidget(w.key)}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                        widgets[w.key]
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : 'bg-white/5 border-white/10 text-white/50'
                      }`}
                    >
                      {w.label}
                      {widgets[w.key] ? <Eye size={14} /> : <EyeOff size={14} />}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => saveSettings({ ...appSettings, cafeToolsEnabled: !appSettings.cafeToolsEnabled })}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                    appSettings.cafeToolsEnabled
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      : 'bg-white/5 border-white/10 text-white/50'
                  }`}
                >
                  <span className="flex items-center gap-2"><Coffee size={14} /> نمایش ابزارهای تخصصی</span>
                  {appSettings.cafeToolsEnabled ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
              </div>

              {/* Backup */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Database size={18} className="text-violet-500" />
                  <span className="text-sm font-medium opacity-80">پشتیبان‌گیری و بازگردانی اطلاعات</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-400">
                  از میانبرها، وظایف، یادداشت‌ها، مخاطبین، تاریخچه جستجو و تنظیمات خود پشتیبان تهیه کنید:
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border font-bold text-xs md:text-sm transition-all border-white/10 bg-white/5 hover:bg-white/10"
                  >
                    <Download size={16} className="text-violet-500" />
                    تهیه فایل پشتیبان
                  </button>
                  <label
                    htmlFor="import-backup-file"
                    className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border font-bold text-xs md:text-sm transition-all cursor-pointer border-white/10 bg-white/5 hover:bg-white/10"
                  >
                    <Upload size={16} className="text-cyan-500" />
                    بازگردانی پشتیبان
                  </label>
                  <input type="file" id="import-backup-file" accept=".json" onChange={handleImportBackup} className="hidden" />
                </div>

                {/* Google Drive */}
                <div className="p-4 rounded-2xl border bg-white/5 border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Cloud size={18} className="text-blue-500" />
                      <span className="text-xs font-bold opacity-90">پشتیبان‌گیری ابری گوگل درایو</span>
                    </div>
                    {googleToken ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/10 text-emerald-500">● متصل</span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-500/10 text-slate-400">قطع اتصال</span>
                    )}
                  </div>
                  {googleToken ? (
                    <div className="space-y-3">
                      <div className="text-[11px] opacity-75 truncate leading-relaxed">
                        حساب متصل: <b className="font-mono text-blue-500">{googleEmail}</b>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleUploadToGoogleDrive}
                          disabled={googleBackupLoading}
                          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs transition-all cursor-pointer"
                        >
                          {googleBackupLoading ? <Loader2 size={14} className="animate-spin" /> : <CloudUpload size={14} />}
                          پشتیبان‌گیری ابری
                        </button>
                        <button
                          type="button"
                          onClick={handleRestoreFromGoogleDrive}
                          disabled={googleBackupLoading}
                          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-all cursor-pointer"
                        >
                          {googleBackupLoading ? <Loader2 size={14} className="animate-spin" /> : <CloudDownload size={14} />}
                          بازگردانی ابری
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleDisconnectGoogleDrive}
                        className="w-full text-center text-[10px] text-rose-500 hover:underline font-bold pt-1 block cursor-pointer"
                      >
                        قطع اتصال حساب گوگل
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[10px] opacity-70 leading-relaxed">
                        با اتصال حساب گوگل، پشتیبان داده‌های شما به صورت امن روی فضای Google Drive شخصی شما ذخیره می‌شود.
                      </p>
                      {isInIframe ? (
                        <a
                          href={window.location.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => { localStorage.setItem('auto_trigger_google_drive', 'true'); }}
                          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-sm transition-all cursor-pointer no-underline text-center"
                        >
                          اتصال به گوگل درایو شخصی (در تب جدید)
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConnectGoogleDrive(false)}
                          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-sm transition-all cursor-pointer"
                        >
                          اتصال به گوگل درایو شخصی
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Firestore */}
                <div className="p-4 rounded-2xl border bg-white/5 border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Database size={18} className="text-emerald-500" />
                      <span className="text-xs font-bold opacity-90">همگام‌سازی ابری فایراستور</span>
                    </div>
                    {currentUser ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/10 text-emerald-500">● فعال</span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/10 text-amber-500">نیاز به ورود</span>
                    )}
                  </div>
                  <p className="text-[10px] opacity-70 leading-relaxed">
                    ذخیره امن میانبرها، یادداشت‌ها و وظایف شما روی سرورهای ابری فایراستور گوگل.
                  </p>
                  {currentUser ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleSyncToFirestore}
                        disabled={firestoreSyncLoading}
                        className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs transition-all cursor-pointer"
                      >
                        {firestoreSyncLoading ? <Loader2 size={14} className="animate-spin" /> : <CloudUpload size={14} />}
                        پشتیبان‌گیری ابری
                      </button>
                      <button
                        type="button"
                        onClick={handleSyncFromFirestore}
                        disabled={firestoreSyncLoading}
                        className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all cursor-pointer"
                      >
                        {firestoreSyncLoading ? <Loader2 size={14} className="animate-spin" /> : <CloudDownload size={14} />}
                        بازیابی از ابر
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setShowSettings(false); setShowAuth(true); }}
                      className="w-full py-2.5 px-3 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 border border-blue-500/20 text-xs font-bold transition-all cursor-pointer text-center"
                    >
                      ورود به حساب کاربری جهت همگام‌سازی ابری
                    </button>
                  )}
                </div>

                {backupStatus.type !== 'none' && (
                  <div className={`p-3.5 rounded-xl border text-xs leading-relaxed animate-in fade-in slide-in-from-top-2 duration-200 flex items-start gap-2.5 ${
                    backupStatus.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                  }`}>
                    {backupStatus.type === 'success' ? (
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5 animate-pulse" />
                    ) : (
                      <AlertTriangle size={16} className="text-rose-500 shrink-0 mt-0.5" />
                    )}
                    <div>{backupStatus.msg}</div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-white/10">
                {currentUser ? (
                  <button onClick={handleLogout} className="w-full bg-red-500/20 text-red-300 hover:bg-red-500/30 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors text-sm">
                    <LogOut size={16} /> خروج از حساب
                  </button>
                ) : (
                  <button onClick={() => { setShowSettings(false); setShowAuth(true); }} className="w-full bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors text-sm">
                    <LogIn size={16} /> ورود به حساب کاربری
                  </button>
                )}
              </div>
            </div>

            <button onClick={() => setShowSettings(false)} className="w-full bg-sky-500 text-white py-3.5 rounded-xl font-bold text-base hover:bg-sky-400 transition-all shadow-xl shadow-sky-500/20 mt-6">تایید</button>
          </div>
        </div>
      )}

      {showAuth && <AuthModal onLogin={handleLogin} onSkip={() => setShowAuth(false)} />}
      {showAppearance && (
        <AppearanceSettings
          onClose={() => setShowAppearance(false)}
          appSettings={appSettings}
          saveSettings={(settings) => {
            setAppSettings(settings);
            localStorage.setItem('app-settings', JSON.stringify(settings));
          }}
        />
      )}
    </div>
  );
};

export default App;
