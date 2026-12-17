import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  MessageSquarePlus,
  Paperclip,
  RefreshCw,
  RotateCcw,
  Send,
  Server,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  checkWorkerHealth,
  DEFAULT_CLOUDFLARE_WORKER_URL,
  getProxyUrl,
  getResilientApiUrl,
  getTargetBaseUrl,
  setProxyUrl,
  type WorkerHealthResult,
} from '../utils/resilientApi';
import SiteFavicon from './SiteFavicon';
import { trackSiteVisit } from '../utils/frequentSites';

interface ChatAttachment {
  name: string;
  type: string;
  base64: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  file?: ChatAttachment;
  error?: boolean;
  createdAt: number;
}

interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

interface AIChatProps {
  onBackHome?: () => void;
}

const CHATS_STORAGE_KEY = 'hamyarnet_gemini_chats_v1';

const QUICK_PROMPTS = [
  'یک متن رسمی و محترمانه برای ایمیل کاری بنویس',
  'مهم‌ترین نکات بهره‌وری و مدیریت زمان روزانه را خلاصه کن',
  'یک برنامه هفتگی منظم برای مطالعه و یادگیری زبان طراحی کن',
  'نکات مهم قراردادهای اجاره و خرید و فروش را فهرست کن',
];

const EXTERNAL_AI_LINKS = [
  { name: 'ChatGPT', url: 'https://chatgpt.com' },
  { name: 'Gemini', url: 'https://gemini.google.com' },
  { name: 'Copilot', url: 'https://copilot.microsoft.com' },
  { name: 'DeepSeek', url: 'https://chat.deepseek.com' },
];

const loadSessions = (): ChatSession[] => {
  try {
    const raw = localStorage.getItem(CHATS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return [
    {
      id: 'chat-' + Date.now(),
      title: 'گفت‌وگوی جدید',
      messages: [],
      updatedAt: Date.now(),
    },
  ];
};

const AIChat: React.FC<AIChatProps> = ({ onBackHome }) => {
  const [sessions, setSessions] = useState<ChatSession[]>(loadSessions);
  const [activeId, setActiveId] = useState<string>(() => sessions[0]?.id || '');
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const [fileError, setFileError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showWorkerConfig, setShowWorkerConfig] = useState(false);
  const [workerUrlInput, setWorkerUrlInput] = useState<string>(() => getProxyUrl());
  const [workerHealth, setWorkerHealth] = useState<WorkerHealthResult | null>(null);
  const [checkingWorker, setCheckingWorker] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeSession =
    sessions.find((s) => s.id === activeId) || sessions[0];

  useEffect(() => {
    try {
      // Persist conversations (without large inline base64 blobs to prevent localStorage quota overflow)
      const lightSessions = sessions.slice(0, 20).map((s) => ({
        ...s,
        messages: s.messages.map((m) => ({
          ...m,
          file: m.file ? { name: m.file.name, type: m.file.type, base64: '' } : undefined,
        })),
      }));
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(lightSessions));
    } catch {}
  }, [sessions]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeSession?.messages.length, loading]);

  const verifyWorkerConnection = async (customUrl?: string) => {
    setCheckingWorker(true);
    try {
      const targetUrl = (customUrl ?? workerUrlInput).trim() || DEFAULT_CLOUDFLARE_WORKER_URL;
      const directResult = await checkWorkerHealth(targetUrl);
      if (directResult.online) {
        setWorkerHealth(directResult);
        return directResult;
      }
      const serverRes = await fetch(
        `/api/worker-status?url=${encodeURIComponent(targetUrl)}`,
        { signal: AbortSignal.timeout(5000) }
      ).catch(() => null);
      if (serverRes && serverRes.ok) {
        const serverJson = await serverRes.json().catch(() => null);
        if (serverJson) {
          setWorkerHealth(serverJson);
          return serverJson as WorkerHealthResult;
        }
      }
      setWorkerHealth(directResult);
      return directResult;
    } finally {
      setCheckingWorker(false);
    }
  };

  useEffect(() => {
    verifyWorkerConnection(getProxyUrl()).catch(() => {});
  }, []);

  const handleSaveWorkerUrl = async () => {
    const saved = setProxyUrl(workerUrlInput);
    setWorkerUrlInput(saved);
    await verifyWorkerConnection(saved);
  };

  const handleResetWorkerUrl = async () => {
    const reset = setProxyUrl(DEFAULT_CLOUDFLARE_WORKER_URL);
    setWorkerUrlInput(reset);
    await verifyWorkerConnection(reset);
  };

  const handleNewChat = () => {
    const fresh: ChatSession = {
      id: 'chat-' + Date.now(),
      title: 'گفت‌وگوی جدید',
      messages: [],
      updatedAt: Date.now(),
    };
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setInput('');
    setAttachment(null);
    setFileError('');
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fallback: ChatSession = {
          id: 'chat-' + Date.now(),
          title: 'گفت‌وگوی جدید',
          messages: [],
          updatedAt: Date.now(),
        };
        setActiveId(fallback.id);
        return [fallback];
      }
      if (activeId === id) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFileError('');

    if (selected.size > 8 * 1024 * 1024) {
      setFileError('حجم فایل پیوست باید کمتر از ۸ مگابایت باشد.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachment({
          name: selected.name,
          type: selected.type || 'application/octet-stream',
          base64: reader.result,
        });
      }
    };
    reader.readAsDataURL(selected);
    e.target.value = '';
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    }).catch(() => {});
  };

  const sendPrompt = async (customText?: string) => {
    const textToSend = (customText ?? input).trim();
    const fileToSend = customText ? null : attachment;
    if (!textToSend && !fileToSend) return;
    if (loading || !activeSession) return;

    const targetSessionId = activeSession.id;
    const historySnapshot = activeSession.messages
      .filter((m) => !m.error && m.text.trim())
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text,
      }));

    const userMessage: ChatMessage = {
      id: 'msg-' + Date.now(),
      role: 'user',
      text: textToSend || (fileToSend ? `تحلیل فایل: ${fileToSend.name}` : ''),
      file: fileToSend || undefined,
      createdAt: Date.now(),
    };

    if (!customText) {
      setInput('');
      setAttachment(null);
      setFileError('');
    }

    setSessions((prev) =>
      prev.map((s) =>
        s.id === targetSessionId
          ? {
              ...s,
              title:
                s.messages.length === 0
                  ? (textToSend || fileToSend?.name || 'گفت‌وگوی جدید').slice(0, 34)
                  : s.title,
              messages: [...s.messages, userMessage],
              updatedAt: Date.now(),
            }
          : s
      )
    );

    setLoading(true);

    const activeWorkerUrl = getProxyUrl().replace(/\/$/, '');
    const payload = {
      message: textToSend,
      history: historySnapshot,
      file: fileToSend ? fileToSend.base64 : null,
      fileName: fileToSend ? fileToSend.name : null,
      fileType: fileToSend ? fileToSend.type : null,
      model: 'gemini',
      workerUrl: activeWorkerUrl,
    };

    try {
      let data: any = null;
      let serverAuthError = '';

      // 1) Primary path: app server /api/chat -> Cloudflare Worker -> Gemini
      try {
        let chatEndpoint = '/api/chat';
        try {
          chatEndpoint = getResilientApiUrl('/api/chat');
        } catch {
          chatEndpoint = `${activeWorkerUrl}/api/chat`;
        }

        const response = await fetch(chatEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const contentType = (response.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('application/json')) {
          const json = await response.json().catch(() => null);
          if (response.ok && json?.text) {
            data = json;
          } else if (json?.error) {
            serverAuthError = json.error;
          }
        }
      } catch {}

      // 2) Failover A: Proxy backend /api/chat directly through Cloudflare Worker (x-target)
      if (!data?.text && !serverAuthError && activeWorkerUrl) {
        try {
          const targetBase = getTargetBaseUrl();
          const workerBackendRes = await fetch(`${activeWorkerUrl}/api/chat`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-target': targetBase,
              'Target-URL': targetBase,
              'x-upstream': targetBase,
            },
            body: JSON.stringify(payload),
          });
          const ct = (workerBackendRes.headers.get('content-type') || '').toLowerCase();
          if (ct.includes('application/json')) {
            const json = await workerBackendRes.json().catch(() => null);
            if (workerBackendRes.ok && json?.text) {
              data = json;
            } else if (json?.error && !workerBackendRes.ok) {
              serverAuthError = json.error;
            }
          }
        } catch {}
      }

      // 3) Failover B: Standalone Worker AI endpoint (/cf-ai) when GEMINI_API_KEY is configured on Cloudflare
      if (!data?.text && activeWorkerUrl) {
        try {
          const cfRes = await fetch(`${activeWorkerUrl}/cf-ai`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const ct = (cfRes.headers.get('content-type') || '').toLowerCase();
          if (ct.includes('application/json')) {
            const cfJson = await cfRes.json().catch(() => null);
            if (cfRes.ok && cfJson?.text) {
              data = cfJson;
            }
          }
        } catch {}
      }

      if (!data?.text) {
        throw new Error(
          serverAuthError ||
            'پاسخی از جمنای از طریق ورکر کلادفلر دریافت نشد. اتصال ورکر را در بخش «تنظیمات ورکر» بررسی کنید.'
        );
      }

      const botMessage: ChatMessage = {
        id: 'bot-' + Date.now(),
        role: 'model',
        text: data.text,
        createdAt: Date.now(),
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? { ...s, messages: [...s.messages, botMessage], updatedAt: Date.now() }
            : s
        )
      );
    } catch (err: any) {
      const errMessage: ChatMessage = {
        id: 'err-' + Date.now(),
        role: 'model',
        text: err?.message || 'خطا در برقراری ارتباط با سرویس هوش مصنوعی جمنای.',
        error: true,
        createdAt: Date.now(),
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? { ...s, messages: [...s.messages, errMessage], updatedAt: Date.now() }
            : s
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-[1260px] mx-auto h-[calc(100dvh-165px)] min-h-[540px] rounded-[28px] bg-white/82 dark:bg-slate-900/85 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-2xl overflow-hidden flex flex-col md:flex-row"
    >
      {/* Sidebar: Conversation History & External AI Links */}
      <aside className="w-full md:w-[270px] shrink-0 border-b md:border-b-0 md:border-l border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/40 flex flex-col justify-between p-3.5 gap-3 max-h-[200px] md:max-h-none">
        <div className="flex flex-col gap-3 min-h-0 flex-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleNewChat}
              className="flex-1 py-2.5 px-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <MessageSquarePlus size={15} />
              <span>گفت‌وگوی جدید</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
            {sessions.map((sess) => {
              const isSelected = sess.id === activeSession?.id;
              return (
                <div
                  key={sess.id}
                  onClick={() => setActiveId(sess.id)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-white dark:bg-white/10 text-[#172144] dark:text-white font-extrabold shadow-sm border border-slate-200/80 dark:border-white/15'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/5 font-medium'
                  }`}
                >
                  <span className="truncate flex-1">{sess.title}</span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSession(sess.id, e)}
                    aria-label="حذف گفت‌وگو"
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* External AI Quick Directory with REAL Website Favicons */}
        <div className="hidden md:block pt-3 border-t border-slate-200/80 dark:border-white/10 space-y-2">
          <p className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 px-1">
            دسترسی سریع به سایر هوش مصنوعی‌ها
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {EXTERNAL_AI_LINKS.map((ai) => (
              <a
                key={ai.name}
                href={ai.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSiteVisit(ai.name, ai.url)}
                className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/90 hover:bg-white dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200/70 dark:border-white/10 text-[11px] font-bold text-slate-700 dark:text-slate-200 no-underline transition-colors"
              >
                <SiteFavicon
                  url={ai.url}
                  title={ai.name}
                  className="w-4 h-4 rounded object-contain shrink-0"
                  fallbackClassName="w-4 h-4 rounded text-[9px] font-black text-white shrink-0"
                />
                <span className="truncate flex-1">{ai.name}</span>
                <ExternalLink size={10} className="text-slate-400 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Gemini Conversation Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Top Bar */}
        <div className="px-4 md:px-6 py-3.5 border-b border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/images/hamyar_robot_mascot.jpg"
              alt="دستیار هوشمند جمنای"
              className="w-10 h-10 rounded-2xl object-cover shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-sm md:text-base font-black text-[#172144] dark:text-white flex items-center gap-2">
                <span>دستیار هوشمند همیارنت</span>
                <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                  Gemini
                </span>
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>گفت‌وگوی فارسی، ترجمه و تحلیل تصاویر و اسناد</span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      checkingWorker
                        ? 'bg-amber-400 animate-pulse'
                        : workerHealth?.online
                        ? 'bg-emerald-500'
                        : 'bg-rose-500'
                    }`}
                  />
                  <span
                    className={
                      checkingWorker
                        ? 'text-amber-600 dark:text-amber-300'
                        : workerHealth?.online
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }
                  >
                    {checkingWorker
                      ? 'در حال بررسی ورکر کلادفلر...'
                      : workerHealth?.online
                      ? `متصل به ورکر کلادفلر${
                          typeof workerHealth.latencyMs === 'number'
                            ? ` (${workerHealth.latencyMs}ms)`
                            : ''
                        }`
                      : 'خطا در اتصال ورکر کلادفلر'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowWorkerConfig((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                showWorkerConfig
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-white'
              }`}
            >
              <Server size={13} />
              <span>تنظیمات ورکر</span>
            </button>
            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-xs font-bold text-slate-700 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                بازگشت به خانه
              </button>
            )}
          </div>
        </div>

        {/* Inline Cloudflare Worker Settings & Health Check Drawer */}
        {showWorkerConfig && (
          <div className="px-4 md:px-6 py-3 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-slate-950/50 space-y-2 shrink-0">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <label className="text-[11px] font-extrabold text-slate-600 dark:text-slate-300 shrink-0">
                آدرس ورکر کلادفلر:
              </label>
              <input
                type="url"
                dir="ltr"
                value={workerUrlInput}
                onChange={(e) => setWorkerUrlInput(e.target.value)}
                placeholder={DEFAULT_CLOUDFLARE_WORKER_URL}
                className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-xs font-mono text-slate-800 dark:text-white outline-none focus:border-indigo-500"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleSaveWorkerUrl}
                  disabled={checkingWorker}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw size={12} className={checkingWorker ? 'animate-spin' : ''} />
                  <span>ذخیره و تست</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetWorkerUrl}
                  disabled={checkingWorker}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-200 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  title="بازنشانی به آدرس پیش‌فرض ورکر"
                >
                  <RotateCcw size={12} />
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
                  ? `ورکر فعال است (${workerHealth.service || 'Cloudflare Worker'}${
                      workerHealth.version ? ` v${workerHealth.version}` : ''
                    }) — زمان پاسخ: ${workerHealth.latencyMs ?? 0} میلی‌ثانیه`
                  : `عدم دسترسی به ورکر: ${workerHealth.error || 'خطای شبکه'}`}
              </p>
            )}
          </div>
        )}

        {/* Messages Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
          {!activeSession || activeSession.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-6 py-6">
              <div className="w-20 h-20 rounded-3xl overflow-hidden shadow-lg border-2 border-indigo-200 dark:border-indigo-500/30">
                <img
                  src="/assets/images/hamyar_robot_mascot.jpg"
                  alt="دستیار جمنای"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-black text-[#172144] dark:text-white">
                  چطور می‌توانم کمکتان کنم؟
                </h3>
                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  پرسش خود را بنویسید یا تصویر، فایل PDF و متن مورد نظر را پیوست کنید تا با جمنای تحلیل شود.
                </p>
              </div>
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-right">
                {QUICK_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendPrompt(prompt)}
                    className="p-3.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/90 dark:bg-white/5 dark:hover:bg-indigo-500/15 border border-slate-200/80 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer flex items-start gap-2"
                  >
                    <Sparkles size={14} className="text-indigo-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeSession.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`max-w-[88%] md:max-w-[78%] rounded-2xl p-4 shadow-sm space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-sm'
                      : msg.error
                      ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-500/30 rounded-bl-sm'
                      : 'bg-slate-50 dark:bg-white/5 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-white/10 rounded-bl-sm'
                  }`}
                >
                  {msg.file && (
                    <div
                      className={`p-2 rounded-xl border ${
                        msg.role === 'user'
                          ? 'bg-white/10 border-white/20'
                          : 'bg-white dark:bg-slate-900/50 border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {msg.file.base64 && msg.file.type.startsWith('image/') ? (
                        <img
                          src={msg.file.base64}
                          alt={msg.file.name}
                          referrerPolicy="no-referrer"
                          className="max-h-56 rounded-lg object-contain mx-auto"
                        />
                      ) : (
                        <div className="flex items-center gap-2 text-xs">
                          <FileText size={16} className="shrink-0" />
                          <span className="truncate font-mono" dir="ltr">
                            {msg.file.name}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-start gap-2.5">
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        msg.role === 'user'
                          ? 'bg-white/20 text-white'
                          : msg.error
                          ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                          : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <User size={13} />
                      ) : msg.error ? (
                        <AlertTriangle size={13} />
                      ) : (
                        <Bot size={13} />
                      )}
                    </div>
                    <p className="text-xs md:text-[13px] leading-relaxed whitespace-pre-wrap flex-1">
                      {msg.text}
                    </p>
                  </div>

                  {msg.role === 'model' && !msg.error && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.text)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check size={12} className="text-emerald-500" />
                            <span className="text-emerald-600 dark:text-emerald-400">کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} />
                            <span>کپی</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-end">
              <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-center gap-2.5 text-xs font-bold text-indigo-600 dark:text-indigo-300">
                <Loader2 size={15} className="animate-spin" />
                <span>جمنای در حال نوشتن پاسخ...</span>
              </div>
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="p-3.5 md:p-4 border-t border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-slate-950/30 space-y-2.5 shrink-0">
          {fileError && (
            <div className="text-xs font-bold text-rose-600 dark:text-rose-400 px-2">
              {fileError}
            </div>
          )}

          {attachment && (
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-400/25">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-300 shrink-0 overflow-hidden">
                  {attachment.type.startsWith('image/') ? (
                    <ImageIcon size={16} />
                  ) : (
                    <FileText size={16} />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 dark:text-white truncate" dir="ltr">
                    {attachment.name}
                  </p>
                  <p className="text-[10px] text-indigo-600 dark:text-indigo-300 font-bold">
                    آماده تحلیل تصویر / سند با جمنای
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="p-1.5 rounded-full hover:bg-indigo-200/60 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
                aria-label="حذف فایل"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-600 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
              title="پیوست تصویر، PDF یا سند متنی"
            >
              <Paperclip size={18} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,text/*,.txt,.csv,.json,.md,.xml,.html,.css,.js,.ts,.tsx"
              onChange={handleFileChange}
              className="hidden"
            />

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendPrompt();
                }
              }}
              disabled={loading}
              placeholder={
                attachment
                  ? 'پرسش خود درباره این تصویر یا سند را بنویسید...'
                  : 'پیام خود را برای جمنای بنویسید...'
              }
              className="flex-1 resize-none max-h-32 rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 px-4 py-3 text-xs md:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 outline-none focus:border-indigo-500"
            />

            <button
              type="button"
              onClick={() => sendPrompt()}
              disabled={loading || (!input.trim() && !attachment)}
              className="p-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white shadow-md shadow-indigo-600/25 transition-all cursor-pointer shrink-0"
              aria-label="ارسال پیام"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIChat;
