import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  MessageSquarePlus,
  MessageSquareText,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  User,
  Wand2,
  X,
} from 'lucide-react';
import SiteFavicon from './SiteFavicon';
import { trackSiteVisit } from '../utils/frequentSites';
import {
  AI_MELLI_IMAGE_MODELS,
  AI_MELLI_IMAGE_SIZES,
  AI_MELLI_SYSTEM_PROMPT,
  buildMelliImageUrl,
  callPollinationsText,
  enhanceMelliImagePrompt,
  type MelliMessage,
} from '../utils/aiMelli';

interface ChatAttachment {
  name: string;
  type: string;
  textContent: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  fileName?: string;
  error?: boolean;
  createdAt: number;
}

interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

interface GeneratedImageItem {
  id: string;
  prompt: string;
  usedPrompt: string;
  url: string;
  model: string;
  sizeLabel: string;
  createdAt: number;
}

interface AIChatProps {
  onBackHome?: () => void;
}

const CHATS_STORAGE_KEY = 'hamyarnet_ai_melli_chats_v1';
const LEGACY_CHATS_KEY = 'hamyarnet_gemini_chats_v1';
const IMAGES_STORAGE_KEY = 'hamyarnet_ai_melli_images_v1';

const QUICK_PROMPTS = [
  'یک متن رسمی و محترمانه برای ایمیل کاری بنویس',
  'مهم‌ترین نکات بهره‌وری و مدیریت زمان روزانه را خلاصه کن',
  'یک برنامه هفتگی منظم برای مطالعه و یادگیری زبان طراحی کن',
  'نکات مهم قراردادهای اجاره و خرید و فروش را فهرست کن',
];

const QUICK_IMAGE_PROMPTS = [
  'باغ ایرانی در فصل بهار با حوض فیروزه‌ای و نور آفتاب ملایم',
  'یک فنجان قهوه گرم روی میز چوبی کنار پنجره بارانی',
  'تصویرسازی مدرن و مینیمال از یک کتابخانه دنج شبانه',
  'طراحی سه‌بعدی فانتزی از یک جزیره معلق با آبشار',
];

const EXTERNAL_AI_LINKS = [
  { name: 'ChatGPT', url: 'https://chatgpt.com' },
  { name: 'Gemini', url: 'https://gemini.google.com' },
  { name: 'Copilot', url: 'https://copilot.microsoft.com' },
  { name: 'DeepSeek', url: 'https://chat.deepseek.com' },
];

const loadSessions = (): ChatSession[] => {
  try {
    const raw =
      localStorage.getItem(CHATS_STORAGE_KEY) || localStorage.getItem(LEGACY_CHATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((s: any) => ({
          id: String(s.id || 'chat-' + Date.now()),
          title: String(s.title || 'گفت‌وگوی جدید'),
          updatedAt: Number(s.updatedAt || Date.now()),
          messages: Array.isArray(s.messages)
            ? s.messages.map((m: any) => ({
                id: String(m.id || 'm-' + Math.random()),
                role: m.role === 'user' ? 'user' : 'model',
                text: String(m.text || ''),
                fileName: m.fileName || m.file?.name || undefined,
                error: Boolean(m.error),
                createdAt: Number(m.createdAt || Date.now()),
              }))
            : [],
        }));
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

const loadImages = (): GeneratedImageItem[] => {
  try {
    const raw = localStorage.getItem(IMAGES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.slice(0, 12);
    }
  } catch {}
  return [];
};

const AIChat: React.FC<AIChatProps> = ({ onBackHome }) => {
  const [mode, setMode] = useState<'chat' | 'image'>('chat');

  // Chat state
  const [sessions, setSessions] = useState<ChatSession[]>(loadSessions);
  const [activeId, setActiveId] = useState<string>(() => sessions[0]?.id || '');
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const [fileError, setFileError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Image generator state
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgNegative, setImgNegative] = useState('');
  const [imgModel, setImgModel] = useState<string>(AI_MELLI_IMAGE_MODELS[0].id);
  const [imgSizeId, setImgSizeId] = useState<string>(AI_MELLI_IMAGE_SIZES[0].id);
  const [smartEnhance, setSmartEnhance] = useState(true);
  const [imgGenerating, setImgGenerating] = useState(false);
  const [imgStatus, setImgStatus] = useState('');
  const [imgError, setImgError] = useState('');
  const [images, setImages] = useState<GeneratedImageItem[]>(loadImages);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeSession = sessions.find((s) => s.id === activeId) || sessions[0];

  useEffect(() => {
    try {
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(sessions.slice(0, 20)));
    } catch {}
  }, [sessions]);

  useEffect(() => {
    try {
      localStorage.setItem(IMAGES_STORAGE_KEY, JSON.stringify(images.slice(0, 12)));
    } catch {}
  }, [images]);

  useEffect(() => {
    if (mode === 'chat' && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [mode, activeSession?.messages.length, loading]);

  const handleNewChat = () => {
    const fresh: ChatSession = {
      id: 'chat-' + Date.now(),
      title: 'گفت‌وگوی جدید',
      messages: [],
      updatedAt: Date.now(),
    };
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setMode('chat');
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

    const isTextFile =
      selected.type.startsWith('text/') ||
      /\.(txt|csv|json|xml|html|css|js|ts|tsx|md)$/i.test(selected.name);

    if (!isTextFile) {
      setFileError('نسخه هوش مصنوعی ملی فقط فایل‌های متنی (txt, md, json, csv و...) را پشتیبانی می‌کند.');
      e.target.value = '';
      return;
    }

    if (selected.size > 512 * 1024) {
      setFileError('حجم فایل متنی باید کمتر از ۵۱۲ کیلوبایت باشد.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachment({
          name: selected.name,
          type: selected.type || 'text/plain',
          textContent: reader.result.slice(0, 12000),
        });
      }
    };
    reader.readAsText(selected, 'utf-8');
    e.target.value = '';
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1800);
      })
      .catch(() => {});
  };

  const sendPrompt = async (customText?: string) => {
    const textToSend = (customText ?? input).trim();
    const fileToSend = customText ? null : attachment;
    if (!textToSend && !fileToSend) return;
    if (loading || !activeSession) return;

    const targetSessionId = activeSession.id;
    const historySnapshot: MelliMessage[] = activeSession.messages
      .filter((m) => !m.error && m.text.trim())
      .slice(-12)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));

    const userMessage: ChatMessage = {
      id: 'msg-' + Date.now(),
      role: 'user',
      text: textToSend || (fileToSend ? `تحلیل فایل: ${fileToSend.name}` : ''),
      fileName: fileToSend?.name,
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

    const formattedUserPrompt = fileToSend
      ? `[محتوای فایل ضمیمه "${fileToSend.name}":\n----\n${fileToSend.textContent}\n----]\n\nدرخواست کاربر: ${
          textToSend || 'این فایل را بررسی، تحلیل و خلاصه کن.'
        }`
      : textToSend;

    const messagesPayload: MelliMessage[] = [
      { role: 'system', content: AI_MELLI_SYSTEM_PROMPT },
      ...historySnapshot,
      { role: 'user', content: formattedUserPrompt },
    ];

    try {
      let replyText = '';
      let lastError: Error | null = null;

      // 1) Direct call to AI Melli text endpoint (CORS-enabled, works keyless in Chrome Extension & Windows)
      try {
        replyText = await callPollinationsText(messagesPayload, 0.7);
      } catch (err: any) {
        lastError = err;
        // Stop retrying immediately on explicit rate limit or upstream bad-request
        if (err?.status === 400 || err?.status === 402 || err?.status === 429) {
          throw err;
        }
      }

      // 2) Fallback to app backend /api/chat when hosted on Node server
      if (!replyText) {
        const isStaticOrExt =
          typeof window !== 'undefined' &&
          (window.location.protocol === 'file:' ||
            window.location.protocol === 'chrome-extension:' ||
            window.location.hostname.endsWith('.github.io'));

        if (!isStaticOrExt) {
          try {
            const resp = await fetch('/api/chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                message: formattedUserPrompt,
                history: activeSession.messages
                  .filter((m) => !m.error && m.text.trim())
                  .slice(-12)
                  .map((m) => ({
                    role: m.role === 'user' ? 'user' : 'model',
                    text: m.text,
                  })),
              }),
              signal: AbortSignal.timeout(45000),
            });
            const json = await resp.json().catch(() => null);
            if (resp.ok && json?.text) {
              replyText = String(json.text).trim();
            } else if (json?.error) {
              lastError = new Error(json.error);
            }
          } catch {}
        }
      }

      if (!replyText) {
        throw lastError || new Error('پاسخی از سرویس هوش مصنوعی ملی دریافت نشد.');
      }

      const botMessage: ChatMessage = {
        id: 'bot-' + Date.now(),
        role: 'model',
        text: replyText,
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
        text: err?.message || 'خطا در برقراری ارتباط با هوش مصنوعی ملی.',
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

  const handleGenerateImage = async (customPrompt?: string) => {
    const rawPrompt = (customPrompt ?? imgPrompt).trim();
    if (!rawPrompt || imgGenerating) return;
    if (customPrompt) setImgPrompt(customPrompt);

    setImgGenerating(true);
    setImgError('');
    setImgStatus(smartEnhance ? 'در حال بهینه‌سازی هوشمند پرامپت...' : 'در حال ساخت تصویر...');

    let finalPrompt = rawPrompt;
    try {
      if (smartEnhance) {
        try {
          finalPrompt = await enhanceMelliImagePrompt(rawPrompt, imgNegative);
        } catch {
          // If prompt enhancement hits a rate limit, continue gracefully with the original prompt
          finalPrompt = rawPrompt;
        }
      }

      setImgStatus('در حال دریافت تصویر از هوش مصنوعی ملی...');
      const sizeObj =
        AI_MELLI_IMAGE_SIZES.find((s) => s.id === imgSizeId) || AI_MELLI_IMAGE_SIZES[0];
      const modelObj =
        AI_MELLI_IMAGE_MODELS.find((m) => m.id === imgModel) || AI_MELLI_IMAGE_MODELS[0];

      const url = buildMelliImageUrl({
        prompt: finalPrompt,
        model: modelObj.id,
        width: sizeObj.width,
        height: sizeObj.height,
        negative: imgNegative,
      });

      // Preload image to confirm it finishes generating before adding to gallery
      await new Promise<void>((resolve, reject) => {
        const img = new window.Image();
        const timeout = window.setTimeout(() => {
          img.src = '';
          reject(new Error('زمان ساخت تصویر به پایان رسید. دوباره تلاش کنید.'));
        }, 60000);
        img.onload = () => {
          window.clearTimeout(timeout);
          resolve();
        };
        img.onerror = () => {
          window.clearTimeout(timeout);
          reject(new Error('خطا در ساخت یا دریافت تصویر. لطفاً دوباره امتحان کنید.'));
        };
        img.src = url;
      });

      const entry: GeneratedImageItem = {
        id: 'img-' + Date.now(),
        prompt: rawPrompt,
        usedPrompt: finalPrompt,
        url,
        model: modelObj.label,
        sizeLabel: sizeObj.label,
        createdAt: Date.now(),
      };
      setImages((prev) => [entry, ...prev].slice(0, 12));
      setImgStatus('');
    } catch (err: any) {
      setImgError(err?.message || 'خطا در تولید تصویر با هوش مصنوعی ملی.');
      setImgStatus('');
    } finally {
      setImgGenerating(false);
    }
  };

  const handleDownloadImage = async (item: GeneratedImageItem) => {
    try {
      const resp = await fetch(item.url);
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `ai-melli-${item.id}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    } catch {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-[1260px] mx-auto h-[calc(100dvh-165px)] min-h-[540px] rounded-[28px] bg-white/82 dark:bg-slate-900/85 backdrop-blur-2xl border border-white/85 dark:border-white/15 shadow-2xl overflow-hidden flex flex-col md:flex-row"
    >
      {/* Sidebar: Conversations & External AI Links */}
      <aside className="w-full md:w-[260px] shrink-0 border-b md:border-b-0 md:border-l border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/40 flex flex-col justify-between p-3.5 gap-3 max-h-[190px] md:max-h-none">
        <div className="flex flex-col gap-3 min-h-0 flex-1">
          <button
            type="button"
            onClick={handleNewChat}
            className="w-full py-2.5 px-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <MessageSquarePlus size={15} />
            <span>گفت‌وگوی جدید</span>
          </button>

          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 pr-0.5">
            {sessions.map((sess) => {
              const isSelected = mode === 'chat' && sess.id === activeSession?.id;
              return (
                <div
                  key={sess.id}
                  onClick={() => {
                    setActiveId(sess.id);
                    setMode('chat');
                  }}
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

      {/* Main AI Melli Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Top Bar with Chat / Image Mode Switch */}
        <div className="px-4 md:px-6 py-3 border-b border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/images/hamyar_robot_mascot.jpg"
              alt="هوش مصنوعی ملی همیارنت"
              className="w-10 h-10 rounded-2xl object-cover shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-sm md:text-base font-black text-[#172144] dark:text-white flex items-center gap-2">
                <span>هوش مصنوعی ملی</span>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  AI Melli
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                رایگان و بدون نیاز به کلید API — گفت‌وگو و تولید تصویر هوشمند
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
              <button
                type="button"
                onClick={() => setMode('chat')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                  mode === 'chat'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10'
                }`}
              >
                <MessageSquareText size={13} />
                <span>گفت‌وگو</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('image')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                  mode === 'image'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10'
                }`}
              >
                <ImageIcon size={13} />
                <span>تولید تصویر</span>
              </button>
            </div>

            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-xs font-bold text-slate-700 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                بازگشت
              </button>
            )}
          </div>
        </div>

        {mode === 'chat' ? (
          <>
            {/* Chat Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-6 space-y-4">
              {!activeSession || activeSession.messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-6 py-6">
                  <div className="w-20 h-20 rounded-3xl overflow-hidden shadow-lg border-2 border-indigo-200 dark:border-indigo-500/30">
                    <img
                      src="/assets/images/hamyar_robot_mascot.jpg"
                      alt="دستیار هوشمند ملی"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-black text-[#172144] dark:text-white">
                      چطور می‌توانم کمکتان کنم؟
                    </h3>
                    <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      مستقیم و بدون نیاز به کلید API با هوش مصنوعی ملی گفت‌وگو کنید، فایل متنی پیوست کنید یا از تب «تولید تصویر» عکس بسازید.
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
                      {msg.fileName && (
                        <div
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs ${
                            msg.role === 'user'
                              ? 'bg-white/10 border-white/20'
                              : 'bg-white dark:bg-slate-900/50 border-slate-200 dark:border-white/10'
                          }`}
                        >
                          <FileText size={14} className="shrink-0" />
                          <span className="truncate font-mono" dir="ltr">
                            {msg.fileName}
                          </span>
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
                    <span>هوش مصنوعی ملی در حال نوشتن پاسخ...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Chat Composer */}
            <div className="p-3.5 md:p-4 border-t border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-slate-950/30 space-y-2.5 shrink-0">
              {fileError && (
                <div className="text-xs font-bold text-rose-600 dark:text-rose-400 px-2">
                  {fileError}
                </div>
              )}

              {attachment && (
                <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-400/25">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-300 shrink-0">
                      <FileText size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-white truncate" dir="ltr">
                        {attachment.name}
                      </p>
                      <p className="text-[10px] text-indigo-600 dark:text-indigo-300 font-bold">
                        آماده تحلیل با هوش مصنوعی ملی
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
                  title="پیوست فایل متنی"
                >
                  <Paperclip size={18} />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="text/*,.txt,.csv,.json,.md,.xml,.html,.css,.js,.ts,.tsx"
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
                      ? 'پرسش خود درباره این فایل متنی را بنویسید...'
                      : 'پیام خود را برای هوش مصنوعی ملی بنویسید...'
                  }
                  className="flex-1 min-h-[46px] max-h-32 resize-none rounded-2xl bg-slate-100/90 dark:bg-white/10 border border-slate-200/80 dark:border-white/15 px-4 py-3 text-xs md:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-indigo-500"
                />

                <button
                  type="button"
                  onClick={() => sendPrompt()}
                  disabled={loading || (!input.trim() && !attachment)}
                  className="p-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 disabled:cursor-not-allowed text-white shadow-md shadow-indigo-600/20 transition-colors cursor-pointer shrink-0"
                  aria-label="ارسال پیام"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
              </div>
            </div>
          </>
        ) : (
          /* Image Generation Workspace (AI Melli / Pollinations Flux) */
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-6 space-y-5">
            <div className="rounded-3xl bg-slate-50/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 p-4 space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  توصیف تصویر (فارسی یا انگلیسی)
                </label>
                <textarea
                  rows={2}
                  value={imgPrompt}
                  onChange={(e) => setImgPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      handleGenerateImage();
                    }
                  }}
                  placeholder="مثلاً: باغ ایرانی در فصل بهار با حوض فیروزه‌ای و نور آفتاب ملایم..."
                  className="w-full resize-none rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/15 px-4 py-2.5 text-xs md:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    مدل تصویرسازی
                  </label>
                  <select
                    value={imgModel}
                    onChange={(e) => setImgModel(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/15 px-3 py-2 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    {AI_MELLI_IMAGE_MODELS.map((m) => (
                      <option key={m.id} value={m.id} className="bg-white dark:bg-slate-900">
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    ابعاد تصویر
                  </label>
                  <select
                    value={imgSizeId}
                    onChange={(e) => setImgSizeId(e.target.value)}
                    className="w-full rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/15 px-3 py-2 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    {AI_MELLI_IMAGE_SIZES.map((s) => (
                      <option key={s.id} value={s.id} className="bg-white dark:bg-slate-900">
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    موارد ناخواسته (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={imgNegative}
                    onChange={(e) => setImgNegative(e.target.value)}
                    placeholder="مثلاً: blurry, text, watermark"
                    className="w-full rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/15 px-3 py-2 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={smartEnhance}
                    onChange={(e) => setSmartEnhance(e.target.checked)}
                    className="rounded accent-indigo-600 w-4 h-4 cursor-pointer"
                  />
                  <Wand2 size={14} className="text-indigo-500" />
                  <span>بهینه‌سازی هوشمند پرامپت (ترجمه فارسی به انگلیسی)</span>
                </label>

                <button
                  type="button"
                  onClick={() => handleGenerateImage()}
                  disabled={imgGenerating || !imgPrompt.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-extrabold shadow-md shadow-indigo-600/20 transition-colors cursor-pointer"
                >
                  {imgGenerating ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>{imgStatus || 'در حال تولید...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} />
                      <span>ساخت تصویر</span>
                    </>
                  )}
                </button>
              </div>

              {imgError && (
                <div className="text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 rounded-xl px-3 py-2">
                  {imgError}
                </div>
              )}
            </div>

            {images.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
                  پیشنهادهای سریع برای شروع:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {QUICK_IMAGE_PROMPTS.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleGenerateImage(sample)}
                      disabled={imgGenerating}
                      className="p-3.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/90 dark:bg-white/5 dark:hover:bg-indigo-500/15 border border-slate-200/80 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 text-right flex items-start gap-2 transition-colors cursor-pointer"
                    >
                      <ImageIcon size={15} className="text-indigo-500 shrink-0 mt-0.5" />
                      <span>{sample}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {images.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl overflow-hidden bg-white dark:bg-white/5 border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col"
                  >
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block aspect-square bg-slate-100 dark:bg-slate-800 overflow-hidden"
                    >
                      <img
                        src={item.url}
                        alt={item.prompt}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                      />
                    </a>
                    <div className="p-3 flex flex-col gap-2">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 line-clamp-2">
                        {item.prompt}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                        <span className="truncate">
                          {item.model} · {item.sizeLabel}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDownloadImage(item)}
                            className="p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 cursor-pointer"
                            title="دانلود تصویر"
                          >
                            <Download size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setImages((prev) => prev.filter((x) => x.id !== item.id))
                            }
                            className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/20 text-rose-500 cursor-pointer"
                            title="حذف"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AIChat;
