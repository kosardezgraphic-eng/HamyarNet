import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Database,
  Download,
  Globe,
  Home,
  LayoutGrid,
  Loader2,
  LogIn,
  LogOut,
  Moon,
  Newspaper,
  Palette,
  RefreshCw,
  RotateCcw,
  Server,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import HomeDashboard from './components/HomeDashboard';
import BookmarkGrid from './components/BookmarkGrid';
import MarketsPage from './components/MarketsPage';
import ToolsPanel from './components/ToolsPanel';
import NewsWidget from './components/NewsWidget';
import AIChat from './components/AIChat';
import LensModal from './components/LensModal';
import AuthModal from './components/AuthModal';
import {
  AppearanceSettings,
  applyAppearanceToDom,
  DEFAULT_APPEARANCE,
  resolveThemeMode,
} from './components/AppearanceSettings';
import { HamyarWingLogo } from './components/BrandIcons';
import type { AppSettings, User } from './types';
import {
  checkBackendStatus,
  checkWorkerHealth,
  DEFAULT_CLOUDFLARE_WORKER_URL,
  getProxyUrl,
  setProxyUrl,
  type WorkerHealthResult,
} from './utils/resilientApi';
import { googleSignIn } from './utils/firebaseAuth';
import { uploadBackupToGoogleDrive, restoreBackupFromGoogleDrive } from './utils/googleDrive';
import { syncToFirestore, syncFromFirestore } from './utils/firestoreSync';

const App: React.FC = () => {
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  const [appSettings, setAppSettings] = useState<AppSettings>(() => {
    try {
      const migrated = localStorage.getItem('hamyarnet_public_v2');
      const saved = localStorage.getItem('app-settings');
      if (saved && migrated === '1') {
        const parsed = JSON.parse(saved);
        return {
          ...parsed,
          appearance: {
            ...DEFAULT_APPEARANCE,
            ...(parsed.appearance || {}),
          },
        };
      }
      if (saved && migrated !== '1') {
        localStorage.setItem('hamyarnet_public_v2', '1');
        const parsed = JSON.parse(saved);
        const fresh: AppSettings = {
          backgroundUrl: '/assets/images/tehran_blossom_bg.jpg',
          userName: parsed.userName || '',
          theme: 'light',
          appearance: DEFAULT_APPEARANCE,
        };
        localStorage.setItem('app-settings', JSON.stringify(fresh));
        return fresh;
      }
      localStorage.setItem('hamyarnet_public_v2', '1');
    } catch {}
    return {
      backgroundUrl: '/assets/images/tehran_blossom_bg.jpg',
      userName: '',
      theme: 'light',
      appearance: DEFAULT_APPEARANCE,
    };
  });

  const appearance = appSettings.appearance || DEFAULT_APPEARANCE;
  const resolvedMode = resolveThemeMode(appearance.themeMode);

  // 0: خانه | 1: سایت‌ها | 2: بازارها | 3: اخبار | 4: هوش مصنوعی | 5: ابزارها | 6: تنظیمات
  const [activeTab, setActiveTab] = useState<number>(0);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showLens, setShowLens] = useState(false);

  // Backup & Cloud Sync State
  const [backupStatus, setBackupStatus] = useState<{ type: 'success' | 'error' | 'none'; msg: string }>({
    type: 'none',
    msg: '',
  });
  const [googleToken, setGoogleToken] = useState<string | null>(() =>
    typeof window !== 'undefined' ? localStorage.getItem('google_access_token') : null
  );
  const [googleEmail, setGoogleEmail] = useState<string>(() =>
    typeof window !== 'undefined' ? localStorage.getItem('google_user_email') || '' : ''
  );
  const [googleBackupLoading, setGoogleBackupLoading] = useState(false);
  const [firestoreSyncLoading, setFirestoreSyncLoading] = useState(false);

  // Cloudflare Worker AI Bridge State
  const [workerUrlInput, setWorkerUrlInput] = useState<string>(() => getProxyUrl());
  const [workerHealth, setWorkerHealth] = useState<WorkerHealthResult | null>(null);
  const [workerTestLoading, setWorkerTestLoading] = useState(false);

  useEffect(() => {
    applyAppearanceToDom(appearance);
  }, [appearance]);

  useEffect(() => {
    checkBackendStatus().catch(() => {});
    checkWorkerHealth(getProxyUrl())
      .then((res) => setWorkerHealth(res))
      .catch(() => {});

    try {
      const savedUser = localStorage.getItem('user_session');
      if (savedUser) setCurrentUser(JSON.parse(savedUser));
    } catch {}

    const autoTriggerDrive = localStorage.getItem('auto_trigger_google_drive');
    if (autoTriggerDrive === 'true') {
      localStorage.removeItem('auto_trigger_google_drive');
      setActiveTab(6);
      setTimeout(() => handleConnectGoogleDrive(true), 800);
    }
  }, []);

  const handleSaveAndTestWorker = async (overrideUrl?: string) => {
    setWorkerTestLoading(true);
    try {
      const savedUrl = setProxyUrl(overrideUrl ?? workerUrlInput);
      setWorkerUrlInput(savedUrl);

      let result: WorkerHealthResult | null = null;
      try {
        const res = await fetch(`/api/worker-status?url=${encodeURIComponent(savedUrl)}`, {
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          result = await res.json();
        }
      } catch {}

      if (!result || !result.online) {
        result = await checkWorkerHealth(savedUrl);
      }
      setWorkerHealth(result);
    } finally {
      setWorkerTestLoading(false);
    }
  };

  const saveSettings = (nextSettings: AppSettings) => {
    setAppSettings(nextSettings);
    localStorage.setItem('app-settings', JSON.stringify(nextSettings));
  };

  const toggleLightDark = () => {
    const nextMode: 'light' | 'dark' = resolvedMode === 'light' ? 'dark' : 'light';
    saveSettings({
      ...appSettings,
      theme: nextMode,
      appearance: {
        ...appearance,
        themeMode: nextMode,
      },
    });
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('user_session', JSON.stringify(user));
    saveSettings({ ...appSettings, userName: user.fullName });
    setShowAuth(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('user_session');
    setCurrentUser(null);
    setShowProfileModal(false);
  };

  const handleConnectGoogleDrive = async (force = false) => {
    if (isInIframe && !force) {
      localStorage.setItem('auto_trigger_google_drive', 'true');
      setBackupStatus({
        type: 'error',
        msg: 'برای اتصال امن به گوگل درایو، لطفاً صفحه را در تب جدید باز کنید.',
      });
      return;
    }
    try {
      const { user } = await googleSignIn();
      setGoogleToken(localStorage.getItem('google_access_token'));
      setGoogleEmail(localStorage.getItem('google_user_email') || user.email || '');
      setBackupStatus({ type: 'success', msg: 'حساب گوگل درایو با موفقیت متصل شد.' });
    } catch (err: any) {
      setBackupStatus({ type: 'error', msg: `خطا در اتصال به گوگل درایو: ${err.message || 'خطای شبکه'}` });
    }
  };

  const handleDisconnectGoogleDrive = () => {
    localStorage.removeItem('google_access_token');
    localStorage.removeItem('google_user_email');
    localStorage.removeItem('google_user_name');
    setGoogleToken(null);
    setGoogleEmail('');
    setBackupStatus({ type: 'success', msg: 'اتصال به گوگل درایو قطع شد.' });
  };

  const handleUploadToGoogleDrive = async () => {
    const token = localStorage.getItem('google_access_token');
    if (!token) {
      setBackupStatus({ type: 'error', msg: 'لطفاً ابتدا به حساب گوگل متصل شوید.' });
      return;
    }
    setGoogleBackupLoading(true);
    try {
      await uploadBackupToGoogleDrive(token);
      setBackupStatus({ type: 'success', msg: 'نسخه پشتیبان با موفقیت در گوگل درایو ذخیره شد.' });
    } catch (err: any) {
      setBackupStatus({ type: 'error', msg: `خطا در پشتیبان‌گیری ابری: ${err.message}` });
    } finally {
      setGoogleBackupLoading(false);
    }
  };

  const handleRestoreFromGoogleDrive = async () => {
    const token = localStorage.getItem('google_access_token');
    if (!token) {
      setBackupStatus({ type: 'error', msg: 'لطفاً ابتدا به حساب گوگل متصل شوید.' });
      return;
    }
    setGoogleBackupLoading(true);
    try {
      await restoreBackupFromGoogleDrive(token);
      setBackupStatus({ type: 'success', msg: 'اطلاعات با موفقیت بازیابی شد. صفحه در حال بارگذاری مجدد است...' });
      setTimeout(() => window.location.reload(), 1800);
    } catch (err: any) {
      setBackupStatus({ type: 'error', msg: `خطا در بازیابی ابری: ${err.message}` });
    } finally {
      setGoogleBackupLoading(false);
    }
  };

  const handleSyncToFirestore = async () => {
    if (!currentUser) {
      setBackupStatus({ type: 'error', msg: 'ابتدا وارد حساب کاربری خود شوید.' });
      return;
    }
    setFirestoreSyncLoading(true);
    try {
      const res = await syncToFirestore(currentUser.id);
      setBackupStatus({ type: res.success ? 'success' : 'error', msg: res.message });
    } catch (err: any) {
      setBackupStatus({ type: 'error', msg: `خطا در همگام‌سازی ابری: ${err.message}` });
    } finally {
      setFirestoreSyncLoading(false);
    }
  };

  const handleSyncFromFirestore = async () => {
    if (!currentUser) {
      setBackupStatus({ type: 'error', msg: 'ابتدا وارد حساب کاربری خود شوید.' });
      return;
    }
    setFirestoreSyncLoading(true);
    try {
      const res = await syncFromFirestore(currentUser.id);
      setBackupStatus({ type: res.success ? 'success' : 'error', msg: res.message });
    } catch (err: any) {
      setBackupStatus({ type: 'error', msg: `خطا در بازیابی ابری: ${err.message}` });
    } finally {
      setFirestoreSyncLoading(false);
    }
  };

  const handleExportBackup = () => {
    try {
      const BACKUP_KEYS = [
        'hamyarnet_personal_bookmarks_v1',
        'hamyarnet_frequent_sites_v1',
        'hamyarnet_gemini_chats_v1',
        'bookmarks_v5',
        'bookmark_clicks_v2',
        'tasks_v2',
        'user_events',
        'notes_db',
        'app-settings',
        'selected_weather_city',
        'search_history',
      ];
      const backupData: Record<string, string | null> = {};
      BACKUP_KEYS.forEach((k) => {
        backupData[k] = localStorage.getItem(k);
      });

      const container = {
        version: '3.1',
        exportedAt: new Date().toISOString(),
        appName: 'HamyarNet',
        data: backupData,
      };
      const blob = new Blob([JSON.stringify(container, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const d = new Date();
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      a.href = url;
      a.download = `hamyarnet_backup_${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupStatus({ type: 'success', msg: 'فایل پشتیبان با موفقیت دانلود شد.' });
    } catch {
      setBackupStatus({ type: 'error', msg: 'خطا در تهیه فایل پشتیبان.' });
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        const data = parsed?.data;
        if (!data || typeof data !== 'object') throw new Error('فرمت فایل پشتیبان نامعتبر است.');
        Object.entries(data).forEach(([k, v]) => {
          if (typeof v === 'string') localStorage.setItem(k, v);
        });
        setBackupStatus({ type: 'success', msg: 'پشتیبان بازیابی شد! صفحه در حال بارگذاری مجدد است...' });
        setTimeout(() => window.location.reload(), 1500);
      } catch (err: any) {
        setBackupStatus({ type: 'error', msg: err.message || 'فایل پشتیبان معتبر نیست.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const dockItems = [
    { id: 0, label: 'خانه', icon: Home },
    { id: 1, label: 'سایت‌ها', icon: Globe },
    { id: 2, label: 'بازارها', icon: TrendingUp },
    { id: 3, label: 'اخبار', icon: Newspaper },
    { id: 4, label: 'هوش مصنوعی', icon: Sparkles },
    { id: 5, label: 'ابزارها', icon: LayoutGrid },
    { id: 6, label: 'تنظیمات', icon: Settings },
  ];

  return (
    <div
      dir="rtl"
      className={`min-h-dvh w-full relative flex flex-col font-[Vazirmatn] transition-colors duration-300 ${
        resolvedMode === 'dark' ? 'theme-dark dark text-white' : 'theme-light text-[#172144]'
      }`}
    >
      {/* Top Corner Header */}
      <header className="w-full max-w-[1440px] mx-auto px-4 md:px-7 pt-3 md:pt-4 flex items-center justify-between relative z-30 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab(0)}
          className="flex items-center gap-2.5 text-right cursor-pointer group"
        >
          <HamyarWingLogo className="w-10 h-10 md:w-11 md:h-11 drop-shadow-sm group-hover:scale-105 transition-transform" />
          <div className="flex flex-col">
            <h1 className="text-xl md:text-2xl font-black leading-tight text-[#172144] dark:text-white tracking-tight">
              همیارنت
            </h1>
            <p className="text-[10px] md:text-[11px] font-bold text-[#2b3b6e] dark:text-slate-300">
              صفحه شروع هوشمند شما
            </p>
          </div>
        </button>

        {/* Left: 4 Circular Glass Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLightDark}
            className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-white/75 hover:bg-white dark:bg-slate-900/75 dark:hover:bg-slate-800 backdrop-blur-xl border border-white/90 dark:border-white/15 shadow-sm flex items-center justify-center text-[#1e2952] dark:text-amber-300 hover:-translate-y-0.5 transition-all cursor-pointer"
            title={resolvedMode === 'light' ? 'حالت تاریک' : 'حالت روشن'}
          >
            {resolvedMode === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab(6)}
            className={`w-9 h-9 md:w-10 md:h-10 rounded-full backdrop-blur-xl border shadow-sm flex items-center justify-center hover:-translate-y-0.5 transition-all cursor-pointer ${
              activeTab === 6
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-white/75 hover:bg-white dark:bg-slate-900/75 dark:hover:bg-slate-800 border-white/90 dark:border-white/15 text-[#1e2952] dark:text-slate-100'
            }`}
            title="شخصی‌سازی ظاهر و پس‌زمینه"
          >
            <Palette size={17} />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab(6)}
            className={`w-9 h-9 md:w-10 md:h-10 rounded-full backdrop-blur-xl border shadow-sm flex items-center justify-center hover:-translate-y-0.5 transition-all cursor-pointer ${
              activeTab === 6
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-white/75 hover:bg-white dark:bg-slate-900/75 dark:hover:bg-slate-800 border-white/90 dark:border-white/15 text-[#1e2952] dark:text-slate-100'
            }`}
            title="تنظیمات"
          >
            <Settings size={17} />
          </button>

          <button
            type="button"
            onClick={() => (currentUser ? setShowProfileModal(true) : setShowAuth(true))}
            className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-white/75 hover:bg-white dark:bg-slate-900/75 dark:hover:bg-slate-800 backdrop-blur-xl border border-white/90 dark:border-white/15 shadow-sm flex items-center justify-center text-[#1e2952] dark:text-slate-100 hover:-translate-y-0.5 transition-all cursor-pointer relative"
            title={currentUser ? currentUser.fullName : 'حساب کاربری'}
          >
            <UserIcon size={17} />
            {currentUser && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
            )}
          </button>
        </div>
      </header>

      {/* Active Workspace View */}
      <main className="flex-1 w-full px-4 md:px-7 pt-2 pb-24 flex flex-col justify-center relative z-20">
        {activeTab === 0 && (
          <HomeDashboard
            onOpenSites={() => setActiveTab(1)}
            onOpenAIHub={() => setActiveTab(4)}
            onOpenAIChat={() => setActiveTab(4)}
            onOpenNewsTab={() => setActiveTab(3)}
            onOpenLens={() => setShowLens(true)}
          />
        )}

        {activeTab === 1 && (
          <div className="w-full max-w-[1260px] mx-auto h-[calc(100dvh-175px)] min-h-[480px] rounded-[28px] p-5 md:p-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Globe size={20} />
                </div>
                <div>
                  <h2 className="text-base md:text-lg font-black text-slate-900 dark:text-white">
                    سایت‌ها و بوکمارک‌های من
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    دسته‌بندی وب‌سایت‌های پرکاربرد و مدیریت لینک‌های شخصی
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab(0)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-xs font-bold text-slate-700 dark:text-white cursor-pointer"
              >
                بازگشت به خانه
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <BookmarkGrid />
            </div>
          </div>
        )}

        {activeTab === 2 && <MarketsPage />}

        {activeTab === 3 && (
          <div className="w-full max-w-[1260px] mx-auto h-[calc(100dvh-175px)] min-h-[500px] rounded-[28px] p-5 md:p-6 bg-white/82 dark:bg-slate-900/82 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-sky-400">
                  <Newspaper size={20} />
                </div>
                <div>
                  <h2 className="text-base md:text-lg font-black text-slate-900 dark:text-white">
                    اخبار ایران
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    پوشش لحظه‌ای از خبرگزاری‌های رسمی ایران (ایسنا، مهر، خبرآنلاین، تابناک، باشگاه خبرنگاران، تسنیم و عصر ایران)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab(0)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-xs font-bold text-slate-700 dark:text-white cursor-pointer"
              >
                بازگشت به خانه
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <NewsWidget />
            </div>
          </div>
        )}

        {activeTab === 4 && <AIChat onBackHome={() => setActiveTab(0)} />}

        {activeTab === 5 && (
          <div className="w-full max-w-[1160px] mx-auto h-[calc(100dvh-175px)] min-h-[500px] rounded-[28px] p-5 md:p-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <LayoutGrid size={20} />
                </div>
                <div>
                  <h2 className="text-base md:text-lg font-black text-slate-900 dark:text-white">
                    ابزارهای کاربردی
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    تقویم شمسی هماهنگ با time.ir، مدیریت کارها و یادداشت‌های شخصی
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab(0)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-xs font-bold text-slate-700 dark:text-white cursor-pointer"
              >
                بازگشت به خانه
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <ToolsPanel />
            </div>
          </div>
        )}

        {activeTab === 6 && (
          <div className="w-full max-w-[1160px] mx-auto rounded-[28px] p-5 md:p-7 bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Settings size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white">
                    شخصی‌سازی و تنظیمات همیارنت
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    تغییر تصویر پس‌زمینه، تم رنگی، پیش‌نمایش زنده و پشتیبان‌گیری اطلاعات
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab(0)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-xs font-bold text-slate-700 dark:text-white cursor-pointer"
              >
                بازگشت به خانه
              </button>
            </div>

            {/* Integrated Full-Page Personalization Studio with Live Preview */}
            <AppearanceSettings appSettings={appSettings} saveSettings={saveSettings} />

            {/* Cloudflare Worker AI Connection Card */}
            <div className="pt-4 border-t border-slate-200/80 dark:border-white/10">
              <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <Server size={17} className="text-indigo-600 dark:text-indigo-400" />
                      <span>اتصال هوش مصنوعی با ورکر کلادفلر (Cloudflare Worker)</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      تمام درخواست‌های دستیار هوشمند جمنای از طریق نشانی ورکر زیر مسیریابی می‌شوند.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        workerTestLoading
                          ? 'bg-amber-400 animate-pulse'
                          : workerHealth?.online
                          ? 'bg-emerald-500'
                          : 'bg-rose-500'
                      }`}
                    />
                    <span
                      className={
                        workerTestLoading
                          ? 'text-amber-600 dark:text-amber-300'
                          : workerHealth?.online
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {workerTestLoading
                        ? 'در حال آزمایش...'
                        : workerHealth?.online
                        ? `متصل${typeof workerHealth.latencyMs === 'number' ? ` (${workerHealth.latencyMs}ms)` : ''}`
                        : 'آفلاین'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="url"
                    dir="ltr"
                    value={workerUrlInput}
                    onChange={(e) => setWorkerUrlInput(e.target.value)}
                    placeholder={DEFAULT_CLOUDFLARE_WORKER_URL}
                    className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-white/15 text-xs font-mono text-slate-800 dark:text-white outline-none focus:border-indigo-500"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSaveAndTestWorker()}
                      disabled={workerTestLoading}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw size={14} className={workerTestLoading ? 'animate-spin' : ''} />
                      <span>تست اتصال ورکر</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveAndTestWorker(DEFAULT_CLOUDFLARE_WORKER_URL)}
                      disabled={workerTestLoading}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw size={13} />
                      <span>پیش‌فرض</span>
                    </button>
                  </div>
                </div>

                {workerHealth && (
                  <p
                    className={`text-[11px] font-bold ${
                      workerHealth.online
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {workerHealth.online
                      ? `اتصال به ${workerHealth.service || 'Cloudflare Worker'}${
                          workerHealth.version ? ` (نسخه ${workerHealth.version})` : ''
                        } با موفقیت تأیید شد.`
                      : `خطا در تست اتصال: ${workerHealth.error || 'ورکر در دسترس نیست'}`}
                  </p>
                )}
              </div>
            </div>

            {/* Backup & Account Sync Section */}
            <div className="pt-4 border-t border-slate-200/80 dark:border-white/10 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Local Backup */}
              <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Database size={17} className="text-violet-600 dark:text-violet-400" />
                  <span>پشتیبان‌گیری محلی</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  بوکمارک‌ها، یادداشت‌ها، گفت‌وگوها و تنظیمات را در فایل ذخیره یا بازیابی کنید.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download size={14} className="text-violet-500" /> دریافت
                  </button>
                  <label className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload size={14} className="text-sky-500" /> بازیابی
                    <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Google Drive Sync */}
              <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Cloud size={17} className="text-sky-600 dark:text-sky-400" />
                    <span>گوگل درایو</span>
                  </h3>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      googleToken
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {googleToken ? 'متصل' : 'غیرفعال'}
                  </span>
                </div>

                {googleToken ? (
                  <div className="space-y-2">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">حساب: {googleEmail}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleUploadToGoogleDrive}
                        disabled={googleBackupLoading}
                        className="py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {googleBackupLoading ? <Loader2 size={13} className="animate-spin" /> : <CloudUpload size={13} />}
                        ذخیره ابری
                      </button>
                      <button
                        type="button"
                        onClick={handleRestoreFromGoogleDrive}
                        disabled={googleBackupLoading}
                        className="py-2 px-3 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {googleBackupLoading ? <Loader2 size={13} className="animate-spin" /> : <CloudDownload size={13} />}
                        بازیابی
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleDisconnectGoogleDrive}
                      className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                    >
                      قطع اتصال گوگل درایو
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleConnectGoogleDrive(false)}
                    className="w-full py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10 text-xs font-bold cursor-pointer"
                  >
                    اتصال به گوگل درایو
                  </button>
                )}
              </div>

              {/* Account & Firestore Cloud Sync */}
              <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <UserIcon size={17} className="text-emerald-600 dark:text-emerald-400" />
                  <span>حساب کاربری و همگام‌سازی</span>
                </h3>
                {currentUser ? (
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      کاربر فعال: {currentUser.fullName}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleSyncToFirestore}
                        disabled={firestoreSyncLoading}
                        className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {firestoreSyncLoading ? <Loader2 size={13} className="animate-spin" /> : <CloudUpload size={13} />}
                        همگام‌سازی
                      </button>
                      <button
                        type="button"
                        onClick={handleSyncFromFirestore}
                        disabled={firestoreSyncLoading}
                        className="py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {firestoreSyncLoading ? <Loader2 size={13} className="animate-spin" /> : <CloudDownload size={13} />}
                        دریافت از ابر
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogOut size={14} /> خروج از حساب
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowAuth(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn size={15} /> ورود یا ساخت حساب کاربری
                  </button>
                )}
              </div>
            </div>

            {backupStatus.type !== 'none' && (
              <div
                className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                  backupStatus.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300'
                }`}
              >
                {backupStatus.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                <span>{backupStatus.msg}</span>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Bottom 7-Tab Pill Dock */}
      <nav
        aria-label="منوی اصلی"
        className="fixed bottom-3.5 md:bottom-4 left-1/2 -translate-x-1/2 z-[400] w-[min(820px,calc(100vw-20px))] rounded-full bg-white/82 dark:bg-slate-900/85 backdrop-blur-2xl border border-white/90 dark:border-white/15 shadow-[0_12px_38px_rgba(30,41,82,0.18)] px-2 md:px-4 py-1.5"
      >
        <div className="grid grid-cols-7 items-center divide-x divide-x-reverse divide-slate-400/25 dark:divide-white/10">
          {dockItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-blue-600 dark:text-sky-400'
                    : 'text-[#313e66] dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white'
                }`}
              >
                <Icon size={17} strokeWidth={isActive ? 2.4 : 2} />
                <span className={`text-[10px] md:text-[11px] truncate max-w-full ${isActive ? 'font-black' : 'font-bold'}`}>
                  {item.label}
                </span>
                {isActive && (
                  <span className="absolute -bottom-1.5 w-8 md:w-11 h-[3px] rounded-full bg-blue-600 dark:bg-sky-400" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Profile Modal */}
      {showProfileModal && currentUser && (
        <div
          className="fixed inset-0 z-[800] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-md"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowProfileModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 p-6 shadow-2xl space-y-5 relative text-right text-slate-900 dark:text-white">
            <button
              type="button"
              onClick={() => setShowProfileModal(false)}
              className="absolute top-4 left-4 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black text-lg flex items-center justify-center">
                {currentUser.fullName?.charAt(0) || 'ک'}
              </div>
              <div>
                <h3 className="text-base font-black">{currentUser.fullName}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{currentUser.mobile}</p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowProfileModal(false);
                  setActiveTab(6);
                }}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold cursor-pointer"
              >
                همگام‌سازی و تنظیمات
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="py-2.5 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-extrabold cursor-pointer"
              >
                خروج
              </button>
            </div>
          </div>
        </div>
      )}

      {showLens && <LensModal onClose={() => setShowLens(false)} theme={resolvedMode} />}
      {showAuth && <AuthModal onLogin={handleLogin} onSkip={() => setShowAuth(false)} />}
    </div>
  );
};

export default App;