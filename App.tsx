import React, { useState, useEffect, useRef } from 'react';
import { Search, Settings, Monitor, LayoutDashboard, Users as UsersIcon, Scan, X, FileText, LogOut, LogIn, Clock, History, TrendingUp, Trash2, ArrowUpLeft, MessageSquareQuote, Sparkles, Shield, Clipboard, Download, Upload, Database, CheckCircle2, AlertTriangle, User as UserIcon, Cloud, CloudUpload, CloudDownload, Loader2 } from 'lucide-react';
import AnalogClock from './components/AnalogClock';
import AIChat from './components/AIChat';
import BookmarkGrid from './components/BookmarkGrid';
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
import type { AppSettings, User, InvoiceInitialData } from './types';
import { checkBackendStatus, getResilientApiUrl } from './utils/resilientApi';
import { googleSignIn, logoutGoogle } from './utils/firebaseAuth';
import { uploadBackupToGoogleDrive, restoreBackupFromGoogleDrive } from './utils/googleDrive';
import { syncToFirestore, syncFromFirestore } from './utils/firestoreSync';

const TRENDING_SEARCHES = [
  'سامانه ثنا', 'ایران خودرو', 'وام ازدواج', 'تامین اجتماعی', 
  'سهام عدالت', 'سنجش', 'پست پیشتاز', 'سامانه سجاد', 'تعویض پلاک'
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
  primary: string;         // Tailwind class for gradient or solid color
  text: string;            // Primary text accent class
  hoverBg: string;         // Hover background class
  activeBorder: string;    // Active border class
  activeBg: string;        // Active background class
  ring: string;            // Focus ring class
  hueRotate: string;       // CSS filter hue rotation for SVGs
  gradientAccent: string;  // from-to gradient classes
  glowColor: string;       // shadow/glow color
  buttonBg: string;        // solid bg for buttons
  badgeBg: string;         // badge background and text classes
}

export const COLOR_PALETTES: ColorPalette[] = [
  // --- Dark Palettes ---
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

const App: React.FC = () => {
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
  const [unsplashBlocked, setUnsplashBlocked] = useState(false);
  const [appSettings, setAppSettings] = useState<AppSettings>({
    backgroundUrl: '',
    userName: '',
    storeName: '',
    storePhone: '',
    storeAddress: '',
    clockStyle: 'classic',
    theme: 'ocean',
    bgOpacity: 100,
    bgBlur: 0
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

  // Sync theme with document.body to support styling of portal-rendered components (modals, chats, etc.)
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
  const [operatorProfile, setOperatorProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('operator-profile');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      fullName: 'کاربر داتیس',
      nationalCode: '---',
      mobile: '---',
      specialty: 'ثبت‌نام مسکن ملی، سوابق بیمه تأمین اجتماعی، تنظیم اظهارنامه مالیاتی، تعویض پلاک، کارپردازی بیمه',
      jobTitle: 'کارشناس ارشد ثبت‌نام و متصدی کافی‌نت',
      storeName: 'کافی‌نت داتیس',
      storePhone: '۰۶۱۴۲۲۱۲۳۴۵',
      storeAddress: 'اصفهان، خیابان شریف، مجتمع دیجیتال',
      licenseNumber: 'ص/۹۸/۱۲۳۴۵'
    };
  });
  const [showForum, setShowForum] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [showMarket, setShowMarket] = useState(false);
  const [showLens, setShowLens] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showUserManagement, setShowUserManagement] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showCatalog, setShowCatalog] = useState(false);
  const [invoiceInitialData, setInvoiceInitialData] = useState<InvoiceInitialData | null>(null);

  const [activeTab, setActiveTab] = useState<number>(0);

  const handleTabChange = (index: number) => {
    setActiveTab(index);
    if (index === 1) setShowMarket(true);
    if (index === 2) setShowInvoice(true);
    if (index === 3) setShowCatalog(true);
    if (index === 4) setShowForum(true);

    if (index !== 1) {
      setTimeout(() => {
        setActiveTab(current => {
          if (current !== 1) setShowMarket(false);
          return current;
        });
      }, 900);
    }
    if (index !== 2) {
      setTimeout(() => {
        setActiveTab(current => {
          if (current !== 2) {
            setShowInvoice(false);
            setInvoiceInitialData(null);
          }
          return current;
        });
      }, 900);
    }
    if (index !== 3) {
      setTimeout(() => {
        setActiveTab(current => {
          if (current !== 3) setShowCatalog(false);
          return current;
        });
      }, 900);
    }
    if (index !== 4) {
      setTimeout(() => {
        setActiveTab(current => {
          if (current !== 4) setShowForum(false);
          return current;
        });
      }, 900);
    }
  };

  const [swipeInProgress, setSwipeInProgress] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState<'l-to-r' | 'r-to-l'>('r-to-l');

  const triggerPageSwipe = (action: () => void, dir: 'l-to-r' | 'r-to-l' = 'r-to-l') => {
    if (swipeInProgress) {
      action();
      return;
    }
    setSwipeDirection(dir);
    setSwipeInProgress(true);
    setTimeout(() => {
      action();
    }, 420);
    setTimeout(() => {
      setSwipeInProgress(false);
    }, 950);
  };

  const handleCloseWithSwipe = (closeFn: () => void) => {
    triggerPageSwipe(closeFn, 'l-to-r');
  };


  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Proactively assess if Cloud Run backend is blocked or unreachable in the user's network
    checkBackendStatus().then(isBlocked => {
      if (isBlocked) {
        console.log("Cafenet Resiliency Warning: Cloud Run is blocked or unreachable. Seamless offline-safe simulator fallbacks enabled.");
      }
    });

    // Auto-trigger Google Drive connection if redirected from iframe
    const autoTriggerDrive = localStorage.getItem('auto_trigger_google_drive');
    if (autoTriggerDrive === 'true') {
      localStorage.removeItem('auto_trigger_google_drive');
      setShowSettings(true);
      setTimeout(() => {
        handleConnectGoogleDrive(true);
      }, 1000);
    }

    const interval = setInterval(() => setNow(new Date()), 60000);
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
            let url = parsed.backgroundUrl || '';
            if (parsed.bgOpacity === undefined) parsed.bgOpacity = 100;
            if (parsed.bgBlur === undefined) parsed.bgBlur = 0;
            if ((parsed.theme === 'light' || parsed.theme === 'dark' || !parsed.theme) && !parsed.appearance) {
                parsed.theme = 'ocean';
            }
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

    const savedProfile = localStorage.getItem('operator-profile');
    if (savedProfile) {
        try {
            setOperatorProfile(JSON.parse(savedProfile));
        } catch (e) {
            console.error("Failed to parse operator profile", e);
        }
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
        handleTabChange(2);
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSearchOverlay(false);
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

  // Live heartbeats to feed the admin usage dashboard dynamically
  useEffect(() => {
    let deviceSessionId = localStorage.getItem('cafenet_device_session');
    if (!deviceSessionId) {
      deviceSessionId = 'device_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now();
      localStorage.setItem('cafenet_device_session', deviceSessionId);
    }

    const tabNames = ["پیشخوان", "بازارهای مالی", "فاکتور ساز", "نرخنامه خدمات", "انجمن گفت‌وگو"];
    const currentTabName = tabNames[activeTab] || "پیشخوان";

    const sendHeartbeat = async () => {
      try {
        let mobile = null;
        let fullName = null;
        const stored = localStorage.getItem('registered_visitor');
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            mobile = parsed.mobile;
            fullName = parsed.fullName;
          } catch (e) {}
        } else if (currentUser) {
          mobile = currentUser.mobile;
          fullName = currentUser.fullName;
        }

        await fetch(getResilientApiUrl('/api/visitor/heartbeat'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deviceSessionId,
            mobile,
            fullName: fullName || "کاربر مهمان",
            activeTabName: currentTabName,
            activeAction: `در حال کار با بخش ${currentTabName}`
          })
        });
      } catch (e) {
        // Silently capture any network blocking / offline state
      }
    };

    sendHeartbeat();
    const heartbeatTimer = setInterval(sendHeartbeat, 30000);
    return () => clearInterval(heartbeatTimer);
  }, [activeTab, currentUser]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('user_session', JSON.stringify(user));
    const newSettings = { ...appSettings, userName: user.fullName, storeName: user.storeName, storePhone: user.mobile };
    setAppSettings(newSettings);
    localStorage.setItem('app-settings', JSON.stringify(newSettings));
    setShowAuth(false);
  };

  const handleLogout = () => {
    if (confirm('آیا می‌خواهید از حساب کاربری خارج شوید؟')) {
        localStorage.removeItem('user_session');
        setCurrentUser(null);
        setShowAuth(true); 
        setShowSettings(false);
    }
  };

  const handleSkipAuth = () => setShowAuth(false);

  const handleConnectGoogleDrive = async (force: boolean = false) => {
    const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
    
    if (isInIframe && !force) {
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
            msg: 'پاپ‌آپ باز کردن تب جدید مسدود شد. لطفاً دکمه «Open in new tab» را در بالای صفحه کلیک کنید تا برنامه در یک تب جدید باز شده و به گوگل درایو متصل شود.'
          });
        }
      } catch (e) {
        setBackupStatus({
          type: 'error',
          msg: 'امکان بازکردن خودکار تب جدید وجود ندارد. لطفاً دکمه «Open in new tab» بالای صفحه را کلیک کنید.'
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
        msg: `حساب گوگل درایو با موفقیت متصل شد! اکنون می‌توانید اطلاعات خود را مستقیماً در درایو پشتیبان‌گیری یا بازیابی نمایید.`
      });
    } catch (err: any) {
      console.error(err);
      let errorMsg = `خطا در اتصال به گوگل درایو: ${err.message || 'خطای شبکه'}`;
      
      if (err.code === 'auth/popup-closed-by-user' || (err.message && err.message.includes('popup-closed-by-user'))) {
        errorMsg = 'پنجره ورود توسط شما بسته شد. لطفاً فرآیند ورود را تا پایان ادامه دهید و پنجره را نبندید.';
      } else if (err.code === 'auth/cancelled-popup-request' || (err.message && err.message.includes('cancelled-popup-request'))) {
        errorMsg = 'درخواست ورود قبلی لغو شد زیرا روی دکمه ورود مجدداً کلیک کردید. لطفاً چند لحظه صبر کنید تا پنجره ورود کاملاً باز شود.';
      } else if (err.code === 'auth/popup-blocked' || (err.message && err.message.includes('popup-blocked'))) {
        errorMsg = 'پنجره پاپ‌آپ توسط مرورگر مسدود شده است. لطفاً پاپ‌آپ‌ها را در مرورگر خود مجاز کرده یا برنامه را از طریق دکمه بالا در یک تب جدید (Open in new tab) باز کنید.';
      } else {
        errorMsg = `به دلیل محدودیت‌های مرورگر در آی‌فریم پیش‌نمایش، ممکن است کوکی‌های شخص ثالث مسدود شده باشند. برای حل مشکل، لطفاً برنامه را از طریق دکمه بالا در یک تب جدید (Open in new tab) باز کنید و مجدداً تلاش نمایید. (${err.code || err.message})`;
      }

      setBackupStatus({
        type: 'error',
        msg: errorMsg
      });
    }
  };

  const handleDisconnectGoogleDrive = () => {
    localStorage.removeItem('google_access_token');
    localStorage.removeItem('google_user_email');
    localStorage.removeItem('google_user_name');
    setGoogleToken(null);
    setGoogleEmail('');
    setBackupStatus({
      type: 'success',
      msg: 'اتصال به گوگل درایو با موفقیت قطع گردید.'
    });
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
        msg: 'پشتیبان‌گیری با موفقیت در گوگل درایو انجام شد! فایل netcafe_pro_backup.json در درایو شما ذخیره گردید.'
      });
    } catch (err: any) {
      console.error(err);
      setBackupStatus({
        type: 'error',
        msg: `خطا در پشتیبان‌گیری در گوگل درایو: ${err.message}`
      });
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
        msg: 'اطلاعات با موفقیت از گوگل درایو بازگردانی شدند! سیستم برای اعمال نهایی اطلاعات تا ۲ ثانیه دیگر به صورت خودکار راه‌اندازی مجدد می‌شود.'
      });
      setTimeout(() => {
        window.location.reload();
      }, 2200);
    } catch (err: any) {
      console.error(err);
      setBackupStatus({
        type: 'error',
        msg: `خطا در بازگردانی اطلاعات از گوگل درایو: ${err.message}`
      });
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
      if (res.success) {
        setBackupStatus({ type: 'success', msg: res.message });
      } else {
        setBackupStatus({ type: 'error', msg: res.message });
      }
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
      if (res.success) {
        setBackupStatus({ type: 'success', msg: res.message });
      } else {
        setBackupStatus({ type: 'error', msg: res.message });
      }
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
        'search_history'
      ];
      
      BACKUP_KEYS.forEach(key => {
        backupData[key] = localStorage.getItem(key);
      });

      const container = {
        version: '2.11',
        exportedAt: new Date().toISOString(),
        appName: 'NetCafe Pro',
        data: backupData
      };

      const jsonStr = JSON.stringify(container, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const d = new Date();
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      a.download = `netcafe_pro_backup_${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setBackupStatus({
        type: 'success',
        msg: 'فایل پشتیبان با موفقیت دانلود شد. این فایل شامل تمامی اطلاعات ثبت‌شده شامل مشتریان، تسک‌ها، بوکمارک‌ها، یادداشت‌ها، نرخنامه، فاکتورها، رویدادها و تنظیمات می‌باشد.'
      });
    } catch (err) {
      console.error(err);
      setBackupStatus({
        type: 'error',
        msg: 'خطا در ایجاد فایل پشتیبان. لطفا مجددا تلاش فرمایید.'
      });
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

        if (!parsed || (parsed.appName !== 'NetCafe Pro' && !parsed.data)) {
          throw new Error('فرمت فایل پشتیبان نامعتبر است یا این فایل متعلق به NetCafe Pro نیست.');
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
          msg: 'پشتیبان با موفقیت بازگردانی شد! سیستم برای بارگذاری و اعمال نهایی اطلاعات تا ۲ ثانیه دیگر به صورت خودکار بارگذاری مجدد می‌شود.'
        });

        setTimeout(() => {
          window.location.reload();
        }, 2200);

      } catch (err: any) {
        console.error(err);
        setBackupStatus({
          type: 'error',
          msg: err.message || 'خطا در بازخوانی فایل پشتیبان. اطمینان حاصل کنید فایل فرستاده شده معتبر است.'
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

  const handleCloseInvoice = () => {
    handleTabChange(0);
  };

  return (
    <div 
      className={`min-h-screen relative flex flex-col p-3 md:p-6 font-[Vazirmatn] text-text-primary bg-transparent transition-colors duration-300 ${palette.mode === 'light' ? 'theme-light' : 'theme-dark'}`}
    >
      <div className="w-full max-w-[1400px] mx-auto flex-1 flex flex-col relative z-10">
        <header className="flex flex-col xl:flex-row items-center justify-between gap-4 md:gap-6 mb-4 md:mb-5 z-50">
          <div className="flex items-center gap-3 w-full xl:w-auto">
             <div className="bg-white/10 p-2.5 rounded-2xl backdrop-blur-md border border-white/20 shadow-xl">
                <Monitor className="text-blue-400 w-6 h-6 md:w-8 md:h-8" />
             </div>
             <div className="flex flex-col">
                <h1 className="text-xl md:text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-400 whitespace-nowrap">NetCafé Pro</h1>
                <p className="text-[10px] md:text-xs opacity-60 flex items-center gap-1">
                  {currentUser ? (
                      <>
                          <span className="text-blue-300 font-bold">{currentUser.storeName}</span>
                          <span className="opacity-50">|</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded ${currentUser.role === 'admin' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-500/20 text-slate-300'}`}>
                              {currentUser.role === 'admin' ? 'مدیر سیستم' : 'کاربر عادی'}
                          </span>
                      </>
                  ) : 'مدیریت حرفه‌ای کافی‌نت'}
                </p>
             </div>
          </div>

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
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted/60 group-focus-within:text-primary transition-colors pointer-events-none" size={20} />
              <button type="button" onClick={() => setShowLens(true)} className="absolute left-4 top-1/2 -translate-y-1/2 p-2 hover:bg-card-hover rounded-full transition-all text-text-muted hover:text-primary z-30" title="Google Lens"><Scan size={20} /></button>
            </form>

            {showSearchOverlay && (
              <div className="absolute top-full left-0 right-0 mt-2 border border-border rounded-2xl shadow-theme-lg overflow-hidden z-[100] animate-in fade-in slide-in-from-top-2 custom-dropdown">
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
                          <span className="text-xs font-bold text-text-muted flex items-center gap-1"><History size={12}/> جستجوهای اخیر</span>
                          <button onClick={clearHistory} className="text-[10px] text-danger hover:opacity-80 transition-colors">پاکسازی</button>
                        </div>
                        <div className="space-y-1">
                          {searchHistory.map((h, i) => (
                            <div key={i} className="flex items-center justify-between group rounded-lg hover:bg-card-hover px-3 py-2 cursor-pointer transition-colors" onClick={() => handleSuggestionClick(h)}>
                              <div className="flex items-center gap-3">
                                <Clock size={14} className="text-text-muted opacity-50 group-hover:text-primary transition-colors" />
                                <span className="text-sm text-text-secondary group-hover:text-text-primary">{h}</span>
                              </div>
                              <button onClick={(e) => removeFromHistory(h, e)} className="text-text-muted hover:text-danger p-1 opacity-0 group-hover:opacity-100 transition-all"><X size={14}/></button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <span className="text-xs font-bold text-text-muted flex items-center gap-1 mb-3 px-2"><TrendingUp size={12}/> پیشنهادات پرکاربرد</span>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {TRENDING_SEARCHES.map((tag, i) => (
                          <button key={i} onClick={() => handleSuggestionClick(tag)} className="flex items-center gap-2 bg-surface-secondary hover:bg-card-hover border border-border rounded-xl p-3 transition-all text-right group">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors"><ArrowUpLeft size={14} /></div>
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

          <div className="flex items-center gap-2 md:gap-3 w-full xl:w-auto justify-end">
            {!currentUser && (
                <button 
                  onClick={() => setShowAuth(true)} 
                  className={`p-2.5 rounded-xl transition-all flex items-center gap-2 font-bold text-xs border ${palette.badgeBg} border-transparent hover:scale-105`}
                >
                  <LogIn size={18} />
                  <span className="hidden md:inline">ورود</span>
                </button>
            )}
            {/* Modern Sliding Segmented Control */}
            <div className="segmented-tabs-bar relative flex items-center p-1 backdrop-blur-xl border border-white/10 rounded-[1.25rem] select-none shadow-xl bg-black/25 text-white" style={{ width: '420px', maxWidth: '100%', height: '44px' }} dir="rtl">
              {/* Sliding Indicator Backplate */}
              <div 
                className={`absolute top-1 bottom-1 bg-gradient-to-r ${palette.gradientAccent} rounded-xl transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] shadow-md z-0`}
                style={{
                  width: 'calc(20% - 4px)',
                  right: `calc(${activeTab} * 20% + 2px)`,
                  boxShadow: `0 4px 12px ${palette.glowColor}`
                }}
              />

              {/* Tab 0: Dashboard */}
              <button 
                onClick={() => handleTabChange(0)}
                className={`relative z-10 w-1/5 h-full flex items-center justify-center gap-1.5 font-bold text-[11px] rounded-xl transition-all duration-300 ${
                  activeTab === 0 
                    ? 'text-white font-bold' 
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="پیشخوان"
              >
                <LayoutDashboard size={14} />
                <span className="hidden md:inline">پیشخوان</span>
              </button>

              {/* Tab 1: Markets */}
              <button 
                onClick={() => handleTabChange(1)}
                className={`relative z-10 w-1/5 h-full flex items-center justify-center gap-1.5 font-bold text-[11px] rounded-xl transition-all duration-300 ${
                  activeTab === 1 
                    ? 'text-white font-bold' 
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="بازارهای مالی"
              >
                <TrendingUp size={14} />
                <span className="hidden md:inline">بازارها</span>
              </button>

              {/* Tab 2: Invoice */}
              <button 
                onClick={() => handleTabChange(2)}
                className={`relative z-10 w-1/5 h-full flex items-center justify-center gap-1.5 font-bold text-[11px] rounded-xl transition-all duration-300 ${
                  activeTab === 2 
                    ? 'text-white font-bold' 
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="فاکتور"
              >
                <FileText size={14} />
                <span className="hidden md:inline">فاکتور</span>
              </button>

              {/* Tab 3: Catalog */}
              <button 
                onClick={() => handleTabChange(3)}
                className={`relative z-10 w-1/5 h-full flex items-center justify-center gap-1.5 font-bold text-[11px] rounded-xl transition-all duration-300 ${
                  activeTab === 3 
                    ? 'text-white font-bold' 
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="نرخنامه خدمات"
              >
                <Clipboard size={14} />
                <span className="hidden md:inline">نرخنامه</span>
              </button>

              {/* Tab 4: Forum */}
              <button 
                onClick={() => handleTabChange(4)}
                className={`relative z-10 w-1/5 h-full flex items-center justify-center gap-1.5 font-bold text-[11px] rounded-xl transition-all duration-300 ${
                  activeTab === 4 
                    ? 'text-white font-bold' 
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="انجمن"
              >
                <UsersIcon size={14} />
                <span className="hidden md:inline">انجمن</span>
              </button>
            </div>
            {currentUser?.role === 'admin' && (
              <>
                <button 
                  onClick={() => setShowAnalytics(true)} 
                  className="p-2.5 rounded-xl transition-all border flex items-center gap-1.5 font-bold text-xs bg-green-500/10 hover:bg-green-500/25 border-green-500/30 text-green-400"
                  title="آمار و مانیتورینگ زنده"
                >
                  <TrendingUp size={16}/>
                  <span className="hidden lg:inline text-[10px]">نظارت و آمار زنده</span>
                </button>
                <button 
                  onClick={() => setShowUserManagement(true)} 
                  className="p-2.5 rounded-xl transition-all border bg-white/10 hover:bg-white/20 border-white/10 text-white"
                  title="مدیریت کاربران"
                >
                  <Shield size={18}/>
                </button>
              </>
            )}
            <button 
              onClick={() => setShowProfile(true)} 
              className={`p-2.5 rounded-xl transition-all border ${palette.badgeBg} border-transparent hover:scale-105`}
              title="مشخصات من (متصدی کافی‌نت)"
            >
              <UserIcon size={18}/>
            </button>
            <button 
              onClick={() => setShowSettings(!showSettings)} 
              className="p-2.5 rounded-xl transition-all border bg-white/10 hover:bg-white/20 border-white/10 text-white"
            >
              <Settings size={18}/>
            </button>
          </div>
        </header>

        {/* Infinite Space Workspace Sliding viewport */}
        <div className="flex-1 w-full overflow-hidden relative min-h-[80vh] flex flex-col">
          <div 
            className="flex flex-row transition-transform duration-[850ms] ease-[cubic-bezier(0.16,1,0.3,1)] w-[500%] flex-1"
            style={{ 
              transform: `translateX(${activeTab * 20}%)`,
            }}
          >
            {/* Workspace Index 0: Main Front Desk (Dashboard) */}
            <div className="w-1/5 shrink-0 px-4 md:px-6 flex flex-col justify-between" style={{ minHeight: '100%' }}>
              <main className="flex-1 grid grid-cols-12 gap-4 md:gap-6 relative z-10 h-full">
                <section className="col-span-12 xl:col-span-3 flex flex-col gap-4 md:gap-6">
                  <div className="glass-container p-6 rounded-[2rem] md:rounded-[2.5rem] flex flex-col items-center gap-4 shrink-0 justify-between">
                    {/* Clock and Time Info */}
                    <div className="flex flex-col items-center w-full">
                      <AnalogClock variant={appSettings.clockStyle} theme={palette.mode} />
                      <div className="text-center mt-3">
                         <h2 className="text-2xl md:text-3xl font-black mb-0.5 tracking-tighter text-text-primary">
                           {now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
                         </h2>
                         <p className="text-xs font-bold text-text-muted">{jalali.fullDate}</p>
                      </div>

                      {/* Day's Occasions */}
                      {occasionsInfo.occasions && occasionsInfo.occasions.length > 0 ? (
                        <div className="w-full mt-3 space-y-1 bg-black/10 p-2.5 rounded-2xl border border-white/5 shadow-inner">
                          <p className="text-[9px] text-zinc-400 font-bold mb-1.5 text-center">مناسبت‌های امروز</p>
                          {occasionsInfo.occasions.map((occ, idx) => (
                            <div 
                              key={idx} 
                              className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border flex items-center justify-center gap-1.5 text-center leading-normal ${
                                occasionsInfo.isHoliday
                                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                                  : 'bg-amber-500/10 border-amber-500/20 text-amber-200'
                              }`}
                            >
                              <Sparkles size={11} className={occasionsInfo.isHoliday ? 'text-rose-400 shrink-0' : 'text-amber-400 shrink-0'} />
                              <span>{occ}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-[10px] opacity-40 mt-3 font-normal text-slate-400">مناسبت خاصی برای امروز نیست</div>
                      )}
                    </div>

                    {/* Seamless Divider Line */}
                    <div className="w-full border-t border-white/10 my-4"></div>

                    {/* Integrated Weather display powered by Open-Meteo */}
                    <div className="w-full">
                      <SimpleWeatherWidget embedded={true} />
                    </div>
                  </div>
                  <div className="h-[500px] w-full flex flex-col"><NewsWidget /></div>
                </section>

                <section className="col-span-12 xl:col-span-6 flex flex-col gap-4 md:gap-6">
                  <div className="flex flex-col gap-3">
                     {/* Visitor quick mobile registration portal */}


                     <div className="glass-container p-3 md:p-4 rounded-3xl"><BookmarkGrid /></div>
                  </div>
                  <div className="w-full h-auto xl:h-[500px] flex flex-col"><JalaliCalendar /></div>
                </section>

                <section className="col-span-12 xl:col-span-3 flex flex-col gap-4 md:gap-6 h-auto xl:sticky xl:top-6">
                  <ToolsPanel />
                </section>
              </main>
            </div>

            {/* Workspace Index 1: Markets */}
            <div className="w-1/5 shrink-0 px-4 md:px-6 flex items-start justify-center relative pt-0">
              {(showMarket || activeTab === 1) ? (
                <MarketWeatherWidget onClose={() => handleTabChange(0)} />
              ) : (
                <div className="w-full h-[88vh] rounded-[2.5rem] border shadow-2xl flex flex-col items-center justify-center relative font-bold animate-pulse bg-[#0f172a] border-white/10 text-white/50">
                  در حال آماده‌سازی بازارهای مالی...
                </div>
              )}
            </div>

            {/* Workspace Index 2: Invoice Generator */}
            <div className="w-1/5 shrink-0 px-4 md:px-6 flex items-start justify-center relative pt-0">
              {(showInvoice || activeTab === 2) ? (
                <InvoiceGenerator onClose={handleCloseInvoice} settings={appSettings} initialData={invoiceInitialData} />
              ) : (
                <div className="w-full h-[88vh] rounded-[2.5rem] border shadow-theme-lg flex flex-col items-center justify-center relative font-bold animate-pulse bg-surface border-border text-text-muted">
                  در حال آماده‌سازی فاکتور ساز...
                </div>
              )}
            </div>

            {/* Workspace Index 3: Service Catalog */}
            <div className="w-1/5 shrink-0 px-4 md:px-6 flex items-start justify-center relative pt-0">
              {(showCatalog || activeTab === 3) ? (
                <ServiceCatalog onClose={() => handleTabChange(0)} />
              ) : (
                <div className="w-full h-[88vh] rounded-[2.5rem] border shadow-theme-lg flex flex-col items-center justify-center relative font-bold animate-pulse bg-surface border-border text-text-muted">
                  در حال آماده‌سازی نرخنامه خدمات...
                </div>
              )}
            </div>

            {/* Workspace Index 4: Community Forum */}
            <div className="w-1/5 shrink-0 px-4 md:px-6 flex items-start justify-center relative pt-0">
              {(showForum || activeTab === 4) ? (
                <CommunityForum onClose={() => handleTabChange(0)} />
              ) : (
                <div className="w-full h-[88vh] rounded-[2.5rem] border shadow-theme-lg flex flex-col items-center justify-center relative font-bold animate-pulse bg-surface border-border text-text-muted">
                  در حال آماده‌سازی انجمن گفت‌وگو...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <button 
        onClick={() => setShowChat(true)}
        className="fixed bottom-6 right-6 z-[400] w-16 h-16 rounded-2xl shadow-2xl shadow-primary/40 flex items-center justify-center text-white hover:scale-110 active:scale-95 transition-all group"
        style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-secondary) 100%)' }}
      >
          <div className="absolute inset-0 bg-white/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <Sparkles className="animate-pulse" size={28} />
      </button>

      {showChat && <AIChat onClose={() => setShowChat(false)} theme={palette.mode} />}
      {showLens && <LensModal onClose={() => setShowLens(false)} theme={palette.mode} />}
       {showUserManagement && currentUser && <UserManagement onClose={() => setShowUserManagement(false)} currentUser={currentUser} />}
       {showAnalytics && currentUser?.role === 'admin' && <AdminAnalytics onClose={() => setShowAnalytics(false)} theme={palette.mode} />}
       
      {showProfile && (() => {
        const isThemeLight = palette.mode === 'light';
        const modalBgClass = isThemeLight ? 'bg-slate-50 text-slate-800 border-slate-200/90 shadow-2xl' : 'bg-slate-900 text-white border-white/20 shadow-4xl';
        const textMutedClass = isThemeLight ? 'text-slate-500' : 'text-slate-400';
        const labelClass = isThemeLight ? 'text-slate-700 font-bold' : 'text-white/80 font-bold';
        const inputCommonClass = isThemeLight ? 'bg-slate-100 border-slate-200 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-500' : 'bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-blue-500';
        const borderSeparation = isThemeLight ? 'border-slate-200' : 'border-white/10';

        const handleSaveProfile = () => {
          localStorage.setItem('operator-profile', JSON.stringify(operatorProfile));
          // Proactively update app settings to stay synchronous
          const updatedSettings = {
            ...appSettings,
            storeName: operatorProfile.storeName,
            storePhone: operatorProfile.storePhone,
            storeAddress: operatorProfile.storeAddress,
            userName: operatorProfile.fullName
          };
          saveSettings(updatedSettings);
          setShowProfile(false);
        };

        return (
          <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/85 backdrop-blur-md animate-in fade-in p-4">
            <div className={`${modalBgClass} w-full max-w-2xl p-6 md:p-8 rounded-[2rem] border max-h-[92vh] overflow-y-auto custom-scrollbar flex flex-col`}>
              
              {/* Header */}
              <div className={`flex justify-between items-center mb-6 pb-2 border-b ${borderSeparation}`}>
                <div className="flex items-center gap-2">
                  <UserIcon size={22} className="text-blue-500" />
                  <h2 className="text-xl md:text-2xl font-bold">مشخصات فردی و شغلی متصدی</h2>
                </div>
                <button onClick={() => setShowProfile(false)} className="p-2 hover:bg-slate-500/10 rounded-full transition-all text-current"><X size={18} /></button>
              </div>

              {/* Dynamic Interactive Identity Card Badge */}
              <div className={`mb-6 border rounded-3xl p-5 shadow-inner relative overflow-hidden dir-rtl min-h-[160px] flex flex-col justify-between ${
                isThemeLight 
                  ? 'bg-gradient-to-br from-blue-50 via-slate-100 to-indigo-50 border-slate-200/80 text-slate-800' 
                  : 'bg-gradient-to-br from-indigo-900 via-slate-950 to-blue-900 border-white/20 text-white'
              }`}>
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
                
                <div className="flex justify-between items-start">
                  <div className="flex gap-3 items-center">
                    <div className={`w-12 h-12 rounded-full border flex items-center justify-center font-bold shadow-md text-lg ${
                      isThemeLight 
                        ? 'bg-blue-100 border-blue-200 text-blue-600' 
                        : 'bg-blue-500/20 border-blue-400/30 text-blue-400'
                    }`}>
                      {operatorProfile.fullName ? operatorProfile.fullName.charAt(0) : "👤"}
                    </div>
                    <div>
                      <h3 className={`font-extrabold text-base ${
                        isThemeLight 
                          ? 'text-slate-900' 
                          : 'text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-indigo-200'
                      }`}>{operatorProfile.fullName || "متصدی کافی‌نت"}</h3>
                      <p className="text-[11px] opacity-65 flex items-center gap-1">
                        <span className={isThemeLight ? 'text-blue-600 font-bold' : 'text-blue-400'}>💼 {operatorProfile.jobTitle || "کارشناس خدمات الکترونیکی"}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-left">
                    <span className={`text-[9px] font-mono tracking-widest uppercase px-2 py-0.5 rounded ${
                      isThemeLight 
                        ? 'bg-slate-200 text-slate-600 border border-slate-300/50' 
                        : 'bg-white/10 text-white/50'
                    }`}>{operatorProfile.licenseNumber || "کد شناسه تجاری"}</span>
                    <p className={`text-[10px] font-bold mt-1 ${isThemeLight ? 'text-amber-700' : 'text-amber-400'}`}>{operatorProfile.storeName || "محیط کار نت‌کافه"}</p>
                  </div>
                </div>

                <div className={`pt-4 mt-4 border-t grid grid-cols-2 gap-3 text-[11px] ${
                  isThemeLight ? 'border-slate-200' : 'border-white/10'
                }`}>
                  <div>
                    <span className={`opacity-60 block text-[9px] mb-0.5 ${isThemeLight ? 'text-slate-500' : 'text-slate-400'}`}>کد ملی متصدی:</span>
                    <span className={`font-mono font-bold ${isThemeLight ? 'text-slate-800' : 'text-white/90'}`}>{operatorProfile.nationalCode || "---"}</span>
                  </div>
                  <div>
                    <span className={`opacity-60 block text-[9px] mb-0.5 ${isThemeLight ? 'text-slate-500' : 'text-slate-400'}`}>شماره همراه تماس:</span>
                    <span className={`font-mono font-bold ${isThemeLight ? 'text-slate-800' : 'text-white/90'}`}>{operatorProfile.mobile || "---"}</span>
                  </div>
                  <div className="col-span-2">
                    <span className={`opacity-60 block text-[9px] mb-0.5 ${isThemeLight ? 'text-slate-500' : 'text-slate-400'}`}>تخصص‌ها و مهارت‌ها:</span>
                    <span className={`text-[10px] font-semibold line-clamp-1 ${isThemeLight ? 'text-blue-600' : 'text-blue-200'}`}>{operatorProfile.specialty || "بدون تخصص ثبت‌شده"}</span>
                  </div>
                </div>
              </div>

              {/* Form Scroll Container */}
              <div className="space-y-6 overflow-y-auto flex-1 pr-1 custom-scrollbar">
                
                {/* section A: Personal profile details */}
                <div>
                  <h3 className="text-sm font-bold border-r-4 border-blue-500 pr-2 mb-4">👤 اطلاعات فردی متصدی پرونده:</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1.5 opacity-80">نام و نام خانوادگی:</label>
                      <input 
                        type="text"
                        value={operatorProfile.fullName}
                        onChange={(e) => setOperatorProfile({...operatorProfile, fullName: e.target.value})}
                        placeholder="مثال: کوثر دزفولی"
                        className={`w-full border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs ${inputCommonClass}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5 opacity-80">شماره ملی (رمز پرونده):</label>
                      <input 
                        type="text"
                        value={operatorProfile.nationalCode}
                        onChange={(e) => setOperatorProfile({...operatorProfile, nationalCode: e.target.value})}
                        placeholder="مثال: ۲۰۰۱۲۳۴۵۶۷"
                        className={`w-full border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-left dir-ltr ${inputCommonClass}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5 opacity-80">شماره همراه:</label>
                      <input 
                        type="text"
                        value={operatorProfile.mobile}
                        onChange={(e) => setOperatorProfile({...operatorProfile, mobile: e.target.value})}
                        placeholder="مثال: ۰۹۱۶۱۲۳۴۵۶۷"
                        className={`w-full border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-left dir-ltr ${inputCommonClass}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5 opacity-80">عنوان شغلی / سمت:</label>
                      <input 
                        type="text"
                        value={operatorProfile.jobTitle}
                        onChange={(e) => setOperatorProfile({...operatorProfile, jobTitle: e.target.value})}
                        placeholder="مثال: کارشناس فنی پرتال دولت"
                        className={`w-full border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs ${inputCommonClass}`}
                      />
                    </div>
                    <div className="col-span-1 md:col-span-2">
                      <label className="block text-xs font-bold mb-1.5 opacity-80">تخصص‌های اصلی متصدی:</label>
                      <textarea 
                        value={operatorProfile.specialty}
                        onChange={(e) => setOperatorProfile({...operatorProfile, specialty: e.target.value})}
                        placeholder="تخصص‌های خود را وارد کنید (جهت نمایش روی کارت هویت دیجیتال کافی‌نت)..."
                        className={`w-full border rounded-xl px-4 py-2.5 h-16 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs ${inputCommonClass}`}
                      />
                    </div>
                  </div>
                </div>

                {/* section B: Professional business profile details */}
                <div className="pt-4 border-t border-dashed border-slate-500/20">
                  <h3 className="text-sm font-bold border-r-4 border-indigo-500 pr-2 mb-4">💼 اطلاعات شغلی و محل کسب:</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1.5 opacity-80">نام کافی‌نت / مرکز خدمات:</label>
                      <input 
                        type="text"
                        value={operatorProfile.storeName}
                        onChange={(e) => setOperatorProfile({...operatorProfile, storeName: e.target.value})}
                        placeholder="مثال: کافی‌نت داتیس"
                        className={`w-full border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs ${inputCommonClass}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5 opacity-80">تلفن ثابت محل کار:</label>
                      <input 
                        type="text"
                        value={operatorProfile.storePhone}
                        onChange={(e) => setOperatorProfile({...operatorProfile, storePhone: e.target.value})}
                        placeholder="مثال: ۰۶۱۴۲۲۱۲۳۴۵"
                        className={`w-full border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-left dir-ltr ${inputCommonClass}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5 opacity-80">شماره صنف / مجوز پروانه کسب:</label>
                      <input 
                        type="text"
                        value={operatorProfile.licenseNumber}
                        onChange={(e) => setOperatorProfile({...operatorProfile, licenseNumber: e.target.value})}
                        placeholder="مثال: ص/۹۸/۱۲۳۴۵"
                        className={`w-full border rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs text-left dir-ltr ${inputCommonClass}`}
                      />
                    </div>
                    <div className="col-span-1 md:col-span-2">
                      <label className="block text-xs font-bold mb-1.5 opacity-80">آدرس دقیق محل کار و کافی‌نت:</label>
                      <textarea 
                        value={operatorProfile.storeAddress}
                        onChange={(e) => setOperatorProfile({...operatorProfile, storeAddress: e.target.value})}
                        placeholder="آدرس کافی‌نت را بنویسید..."
                        className={`w-full border rounded-xl px-4 py-2.5 h-16 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs ${inputCommonClass}`}
                      />
                    </div>
                  </div>
                </div>

              </div>

              {/* Action Buttons */}
              <div className={`mt-6 pt-4 border-t ${borderSeparation} flex gap-3`}>
                <button 
                  onClick={handleSaveProfile}
                  className="flex-1 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-primary/20 hover:opacity-95 transition-all text-sm text-center"
                  style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-secondary) 100%)' }}
                >
                  ثبت و ذخیره تغییرات
                </button>
                <button 
                  onClick={() => setShowProfile(false)}
                  className={`py-3 px-6 rounded-xl font-bold text-sm transition-all ${isThemeLight ? 'bg-slate-200 text-slate-800' : 'bg-white/10 hover:bg-white/15 text-white/90'}`}
                >
                  انصراف
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {showSettings && (() => {
        const isThemeLight = false;
        const modalBgClass = 'bg-slate-900 text-white border-white/20 shadow-4xl';
        const textMutedClass = 'text-slate-400';
        const labelClass = 'text-white/80 font-bold';
        const inputCommonClass = 'bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-blue-500';
        const borderSeparation = 'border-white/10';

        return (
          <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in p-4">
            <div className={`${modalBgClass} w-full max-w-lg p-6 md:p-8 rounded-[2rem] border max-h-[90vh] overflow-y-auto custom-scrollbar flex flex-col`}>
              <div className={`flex justify-between items-center mb-6 pb-2 border-b ${borderSeparation}`}>
                <div className="flex items-center gap-2">
                  <Settings size={20} className="text-blue-500" />
                  <h2 className="text-xl md:text-2xl font-bold">تنظیمات پنل</h2>
                </div>
                <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-slate-500/10 rounded-full transition-all text-current"><X size={18} /></button>
              </div>
              
              <div className="space-y-6 overflow-y-auto flex-1 pr-1 custom-scrollbar">
                {/* Visual Customizer Launch Button */}
                <div className="p-5 rounded-3xl bg-gradient-to-br from-blue-600/10 to-purple-600/10 border border-blue-500/20 flex flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <Sparkles size={18} className="text-blue-400" />
                    <h3 className="text-sm font-bold text-blue-400">تنظیمات پیشرفته ظاهر و تم (Appearance)</h3>
                  </div>
                  <p className="text-[11px] opacity-75 leading-relaxed">
                    شخصی‌سازی کامل تم‌ها، پالت رنگی (۱۲ رنگ)، سایدبار، کارت‌ها، فونت‌ها، تراکم، انیمیشن‌ها و دسترسی‌پذیری با پیش‌نمایش زنده.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSettings(false);
                      setShowAppearance(true);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-500/25 transition-all text-center cursor-pointer"
                  >
                    باز کردن پنل شخصی‌سازی ظاهر سیستم
                  </button>
                </div>

                {/* Backup and Restore System */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Database size={18} className="text-violet-500" />
                    <span className="text-sm font-medium opacity-80">پشتیبان‌گیری و بازگردانی اطلاعات</span>
                  </div>
                  
                  <p className={`text-xs leading-relaxed ${textMutedClass}`}>
                    می‌توانید از تمامی داده‌های ثبت‌شده در سیستم (بوکمارک‌ها، تسک‌ها، رویدادها، یادداشت‌ها، فاکتورها، نرخنامه خدمات، مشتریان و تنظیمات) پشتیبان تهیه کرده یا آن‌ها را بازگردانی کنید:
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleExportBackup}
                      className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border font-bold text-xs md:text-sm transition-all focus:outline-none ${isThemeLight ? 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-800' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
                    >
                      <Download size={16} className="text-violet-500" />
                      تهیه فایل پشتیبان
                    </button>

                    <label
                      htmlFor="import-backup-file"
                      className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border font-bold text-xs md:text-sm transition-all focus:outline-none cursor-pointer ${isThemeLight ? 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-800' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
                    >
                      <Upload size={16} className="text-cyan-500" />
                      بازگردانی پشتیبان
                    </label>
                    <input
                      type="file"
                      id="import-backup-file"
                      accept=".json"
                      onChange={handleImportBackup}
                      className="hidden"
                    />
                  </div>

                  {/* Google Drive Cloud Backup Section */}
                  <div className={`p-4 rounded-2xl border ${isThemeLight ? 'bg-slate-50 border-slate-200/60' : 'bg-white/5 border-white/10'} space-y-3`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Cloud size={18} className="text-blue-500" />
                        <span className="text-xs font-bold opacity-90">پشتیبان‌گیری ابری گوگل درایو</span>
                      </div>
                      {googleToken ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/10 text-emerald-500">
                          ● متصل
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-500/10 text-slate-400">
                          قطع اتصال
                        </span>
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
                            {googleBackupLoading ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <CloudUpload size={14} />
                            )}
                            پشتیبان‌گیری ابری
                          </button>

                          <button
                            type="button"
                            onClick={handleRestoreFromGoogleDrive}
                            disabled={googleBackupLoading}
                            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-all cursor-pointer"
                          >
                            {googleBackupLoading ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <CloudDownload size={14} />
                            )}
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
                          با اتصال حساب گوگل، پشتیبان داده‌های شما به صورت امن روی فضای Google Drive شخصی شما ذخیره و همگام‌سازی می‌شود.
                        </p>
                        {isInIframe ? (
                          <a
                            href={window.location.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              localStorage.setItem('auto_trigger_google_drive', 'true');
                            }}
                            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-sm transition-all cursor-pointer no-underline text-center"
                          >
                            <svg className="w-4 h-4" viewBox="0 0 24 24">
                              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.2 1 12s.43 3.45 1.18 4.93l2.85-2.84z" fill="#FBBC05"/>
                              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1c-2.97 0-5.46 1.93-6.16 4.53l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                            </svg>
                            اتصال به گوگل درایو شخصی (در تب جدید)
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleConnectGoogleDrive(false)}
                            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-sm transition-all cursor-pointer"
                          >
                            <svg className="w-4 h-4" viewBox="0 0 24 24">
                              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.2 1 12s.43 3.45 1.18 4.93l2.85-2.84z" fill="#FBBC05"/>
                              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1c-2.97 0-5.46 1.93-6.16 4.53l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                            </svg>
                            اتصال به گوگل درایو شخصی
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Firestore Real-time Cloud Sync Section */}
                  <div className={`p-4 rounded-2xl border ${isThemeLight ? 'bg-slate-50 border-slate-200/60' : 'bg-white/5 border-white/10'} space-y-3`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Database size={18} className="text-emerald-500" />
                        <span className="text-xs font-bold opacity-90">همگام‌سازی ابری فایراستور (Firestore)</span>
                      </div>
                      {currentUser ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/10 text-emerald-500">
                          ● فعال
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/10 text-amber-500">
                          نیاز به ورود
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] opacity-70 leading-relaxed">
                      ذخیره امن و یکپارچه بوکمارک‌ها، یادداشت‌ها، تسک‌ها، رویدادها و اطلاعات مشتریان شما روی سرورهای ابری فایراستور گوگل.
                    </p>

                    {currentUser ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleSyncToFirestore}
                          disabled={firestoreSyncLoading}
                          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs transition-all cursor-pointer"
                        >
                          {firestoreSyncLoading ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <CloudUpload size={14} />
                          )}
                          پشتیبان‌گیری ابری
                        </button>

                        <button
                          type="button"
                          onClick={handleSyncFromFirestore}
                          disabled={firestoreSyncLoading}
                          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all cursor-pointer"
                        >
                          {firestoreSyncLoading ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <CloudDownload size={14} />
                          )}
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
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-300'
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

                <div className={`pt-4 border-t ${borderSeparation}`}>
                  {currentUser ? (
                    <button onClick={handleLogout} className="w-full bg-red-500/20 text-red-600 dark:text-red-300 hover:bg-red-500/30 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors text-sm">
                      <LogOut size={16} /> خروج از سیستم
                    </button>
                  ) : (
                    <button onClick={() => { setShowSettings(false); setShowAuth(true); }} className="w-full bg-blue-500/20 text-blue-600 dark:text-blue-300 hover:bg-blue-500/30 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors text-sm">
                      <LogIn size={16} /> ورود به کاربری
                    </button>
                  )}
                </div>
              </div>
              
              <button onClick={() => setShowSettings(false)} className="w-full bg-sky-500 text-white py-3.5 rounded-xl font-bold text-base hover:bg-sky-400 transition-all shadow-xl shadow-sky-500/20 mt-6">تایید</button>
            </div>
          </div>
        );
      })()}
      {showAuth && <AuthModal onLogin={handleLogin} onSkip={handleSkipAuth} />}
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

      {/* Screen swipe transition curtains */}
      {swipeInProgress && (
        <div className="fixed inset-0 z-[600] pointer-events-none overflow-hidden">
          <div 
            className={`absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] ${
              swipeDirection === 'r-to-l' ? 'animate-swipe-rtl-1' : 'animate-swipe-ltr-1'
            }`}
          />
          <div 
            className={`absolute inset-0 bg-gradient-to-r from-blue-600/95 via-cyan-500/85 to-teal-500/95 shadow-2xl ${
              swipeDirection === 'r-to-l' ? 'animate-swipe-rtl-2' : 'animate-swipe-ltr-2'
            }`}
          />
          <div 
            className={`absolute inset-0 bg-[#0f172a] border-x border-white/5 flex items-center justify-center ${
              swipeDirection === 'r-to-l' ? 'animate-swipe-rtl-3' : 'animate-swipe-ltr-3'
            }`}
          >
            <div className="flex flex-col items-center gap-4 select-none">
              <div className="relative">
                <div className="absolute inset-0 bg-blue-500/30 rounded-full blur-2xl animate-pulse"></div>
                <Monitor size={48} className="text-blue-400 relative z-10 animate-bounce" />
              </div>
              <span className="text-lg font-black tracking-widest text-cyan-400 drop-shadow-md animate-pulse">NetCafé Pro</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;