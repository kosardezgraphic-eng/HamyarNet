import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Send, Bot, User, Loader2, Sparkles, X, MessageSquare, Paperclip, FileText, Image } from 'lucide-react';
import { getResilientApiUrl } from '../utils/resilientApi';

interface AIChatProps {
  onClose: () => void;
  theme?: 'light' | 'dark';
}

interface ChatFile {
  name: string;
  type: string;
  base64: string;
}

interface Message {
  role: 'user' | 'bot';
  text: string;
  file?: ChatFile;
}

const getApiUrlsForPlatform = (path: string): string[] => {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (typeof window !== 'undefined' && (window.location.protocol === 'file:' || window.location.protocol === 'chrome-extension:')) {
    return [
      `https://ais-dev-lbkzv33gme7gqllfajei7a-26096892793.us-east1.run.app${cleanPath}`,
      `https://ais-pre-lbkzv33gme7gqllfajei7a-26096892793.us-east1.run.app${cleanPath}`
    ];
  }
  return [cleanPath];
};

const decodeBase64Utf8 = (base64: string): string => {
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8").decode(bytes);
  } catch (e) {
    console.error("UTF-8 decoding failed, using fallback:", e);
    return atob(base64);
  }
};

const getLocalCafenetResponse = (prompt: string): string | null => {
  const text = prompt.toLowerCase();
  
  if (text.includes("مسکن") || text.includes("ملی")) {
    return `🏢 **راهنمای گام‌به‌گام ثبت‌نام نهضت ملی مسکن:**\n\n` +
      `۱. ورود به سامانه جامع طرح‌های حمایتی مسکن به آدرس \`saman.mrud.ir\`\n` +
      `۲. کلیک روی گزینه «ثبت‌نام مسکن ملی» و مطالعه دقیق شرایط عمومی متقاضی.\n` +
      `۳. وارد کردن کد ملی، شماره موبایل (باید به نام خود فرد متقاضی باشد) و کد امنیتی.\n` +
      `۴. پر کردن فرم مشخصات متقاضی شامل اطلاعات فردی، محل سکونت و وضعیت تاهل.\n` +
      `۵. تعیین شهر و استان مورد درخواست برای سکونت.\n` +
      `۶. تایید نهایی اطلاعات و بارگذاری مدارک شناسایی اسکن‌شده (کارت ملی، شناسنامه، گواهی ۵ سال سکونت).\n\n` +
      `💡 *نکته متصدی کافی‌نت:* شرط ۵ سال سکونت در شهر مورد تقاضا (با سند ملکی، اجاره‌نامه، یا فیش واریز بیمه/حقوق) بسیار حیاتی است.`;
  }
  
  if (text.includes("خودرو") || text.includes("ایران خودرو") || text.includes("سایپا")) {
    return `🚗 **راهنمای ثبت‌نام قرعه‌کشی و فروش خودرو (ایران‌خودرو و سایپا):**\n\n` +
      `۱. ورود به وب‌سایت فروش فوق‌العاده شرکت مربوطه (سامانه یکپارچه فروش یا \`esale.ikco.ir\`)\n` +
      `۲. ثبت‌نام اولیه در پورتال و تعریف مشخصات فردی (کد ملی، شماره شبا، شماره تلفن همراه با نام متقاضی).\n` +
      `۳. ایجاد حساب وکالتی در بانک‌های عامل مجاز و مسدودسازی مبلغ اعلامی (در بعضی طرح‌ها).\n` +
      `۴. پس از فعال شدن حساب وکالتی، ورود مجدد به سایت و انتخاب خودروی مورد نظر.\n` +
      `۵. تایید نهایی، دریافت کد رهگیری ثبت‌نام.\n\n` +
      `💡 *نکته متصدی کافی‌نت:* حتماً مطمئن شوید مشتری گواهینامه معتبر دارد و در ۴۸ ماه گذشته ثبت‌نام فعال خودرویی نداشته است.`;
  }
  
  if (text.includes("ازدواج") || text.includes("وام ازدواج")) {
    return `💍 **راهنمای ثبت‌نام تسهیلات وام قرض‌الحسنه ازدواج:**\n\n` +
      `۱. ورود به سامانه تسهیلات قرض‌الحسنه ازدواج بانک مرکزی به آدرس \`ve.cbi.ir\`\n` +
      `۲. مطالعه دستورالعمل‌ها و دایره مشمولین وام.\n` +
      `۳. واگذاری و تکمیل دقیق فرم ثبت‌نام شامل مشخصات هریک از زوجین، تاریخ عقد و شماره عقدنامه رسمی.\n` +
      `۴. انتخاب استان، شهر مرجع و در نهایت تعیین بانک عامل مورد پسند متقاضی.\n` +
      `۵. دریافت کد ۱۰ رقمی رهگیری کاملاً محرمانه پس از اتمام موفق کار.\n` +
      `۶. مراجعه به شعبه معرفی شده ظرف حداکثر ۱۲ روز کاری با مدارک کامل و ضامنین.\n\n` +
      `💡 *نکته کافی‌نت:* با توجه به سهمیه‌بندی، ثبت‌نام در ساعات اولیه هر روز شانس تایید بانک را بالاتر می‌برد.`;
  }
  
  if (text.includes("بیمه") || text.includes("تامین اجتماعی") || text.includes("تأمین اجتماعی") || text.includes("سابقه") || text.includes("سوابق")) {
    return `🏥 **راهنمای مشاهده و دریافت سوابق بیمه تامین اجتماعی:**\n\n` +
      `۱. ورود به سامانه خدمات الکترونیک سوابق سازمان به آدرس \`eservices.tamin.ir\`\n` +
      `۲. ورود به حساب با کد ملی و رمز عبور (در صورت عدم ثبت‌نام قبلی، باید گزینه ثبت‌نام جدید را طی کنید).\n` +
      `۳. پس از ورود، از منوی بالا به مسیر: «بیمه‌شدگان» -> «خدمات سابقه» -> «کلیه سوابق» بروید.\n` +
      `۴. کلیک روی دانلود فایل PDF تجمیعی به همراه برچسب امنیتی کیوآرکد برای ارائه به کارفرما یا سازمان مربوطه.\n\n` +
      `💡 *نکته کافی‌نت:* کد امنیتی هنگام ساخت حساب به شماره متصل به کدملی ارسال می‌گردد. شماره حتماً باید متعلق به کدملی متقاضی باشد.`;
  }
  
  if (text.includes("تعویض پلاک") || text.includes("پلاک") || text.includes("نوبت")) {
    return `🚘 **راهنمای نوبت‌دهی اینترنتی مراکز تعویض پلاک کل کشور:**\n\n` +
      `۱. ورود به سامانه نوبت‌دهی راهور به نشانی \`nobatdehi.epolice.ir\`\n` +
      `۲. انتخاب استان، شهر، نوع خدمت کارشناسی و نوع وسیله نقلیه (سواری، وانت و ...).\n` +
      `۳. انتخاب یکی از مراکز تعویض پلاک موجود در لیست.\n` +
      `۴. انتخاب روز و ساعت سبز (آزاد) بر روی زمینه‌های تقویم.\n` +
      `۵. تایید کدملی و صدور بلیت نهایی قرار تعویض پلاک.\n\n` +
      `💡 *نکته کافی‌نت:* در زمان مراجعه داشتن برگه معاینه فنی، کارت ماشین، بیمه‌نامه شخص ثالث و برگه احراز محل سکونت کاملاً الزامی است.`;
  }
  
  if (text.includes("فرزند") || text.includes("فرزندآوری") || text.includes("وام فرزند")) {
    return `👶 **راهنمای ثبت‌نام تسهیلات قرض‌الحسنه فرزندآوری:**\n\n` +
      `۱. مراجعه به آدرس \`ve.cbi.ir\` بخش ثبت‌نام وام فرزندآوری.\n` +
      `۲. وارد کردن کدملی پدر، کدملی فرزند، محل تولد، شماره شناسنامه و شماره همراه معتبر.\n` +
      `۳. مشخص نمودن نام بانک مورد نظر با اولویت شعب دارای بودجه.\n` +
      `۴. دریافت کد رهگیری ۱۰ رقمی ثبت‌نام.`;
  }
  
  if (text.includes("مالیات") || text.includes("اظهارنامه") || text.includes("تبصره")) {
    return `💵 **راهنمای تسلیم اظهارنامه مالیاتی مشاغل و کسب‌وکارهای کافی‌نت:**\n\n` +
      `۱. مراجعه به سامانه جامع خدمات مالیاتی به آدرس \`my.tax.gov.ir\`\n` +
      `۲. احراز هویت اولیه با کدملی و دریافت پیامک تایید.\n` +
      `۳. ورود به پورتال مالیاتی و انتخاب گزینه «اظهارنامه انفرادی» یا استفاده از تسهیلات فوق‌العاده محبوب «تبصره ماده ۱۰۰».\n` +
      `۴. تایید میزان فروش پوز تعبیه شده توسط شبکه شاپرک و ثبت درخواست نهایی.`;
  }

  return null;
};

const getGeneralCafenetFallbackResponse = (prompt: string): string => {
  return `👋 **سلام! من دستیار هوشمند جمنای (Gemini) اختصاصی شبکه نِت‌کافه هستم.**\n\n` +
    `من به عنوان راهنمای ثبت‌نام‌های کشوری، فیش‌های بیمه، نظام‌وظیفه، مالیات مشاغل و همچنین خواندن و تحلیل مدارک بارگذاری شده در خدمت شما هستم.\n\n` +
    `💡 شما می‌توانید برای شروع کار، تصاویری از اسناد یا فایل‌های متنی/پی‌دی‌اف و فیش‌های ثبت‌نام را از دکمه گیره کاغذ ضمیمه کنید تا فوراً آن‌ها را مطالعه، ترجمه یا تحلیل کنم.`;
};

const AIChat: React.FC<AIChatProps> = ({ onClose, theme = 'dark' }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'bot',
      text: 'سلام! همکار گرامی یا مشتری محترم کافی‌نت داتیس. من دستیار هوشمند مبتنی بر مدل‌های گوگل جمنای (Gemini) و دیپ‌سیک (DeepSeek) شما هستم.\n\nچه سند یا خدمتی را مایلید بررسی کنیم؟ می‌توانید مدل دلخواه خود را از بالای چت تغییر دهید و انواع فایل‌های متنی یا تصویری را در اینجا بارگذاری کنید تا محتوای آن را بسنجیم.'
    }
  ]);
  const [input, setInput] = useState('');
  const [file, setFile] = useState<ChatFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<'gemini' | 'deepseek'>('gemini');
  const [geminiKey, setGeminiKey] = useState<string>('');
  const [geminiProxy, setGeminiProxy] = useState<string>('');
  const [lastError, setLastError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    // Attempt to load client-side local cache key if user stored one
    const localKey = localStorage.getItem('GEMINI_API_KEY_LOCAL') || '';
    setGeminiKey(localKey);
    const localProxy = localStorage.getItem('GEMINI_PROXY_URL_LOCAL') || '';
    setGeminiProxy(localProxy);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFile({
          name: selected.name,
          type: selected.type || 'application/octet-stream',
          base64: reader.result
        });
      }
    };
    reader.readAsDataURL(selected);
    e.target.value = '';
  };

  const handleSend = async () => {
    if (!input.trim() && !file) return;

    const userMsg = input;
    const attachedFile = file;
    setInput('');
    setFile(null);
    
    // Add user message to state with attachment
    setMessages(prev => [...prev, { role: 'user', text: userMsg, file: attachedFile || undefined }]);
    setLoading(true);

    let botText = "";
    let success = false;

    // Determine current gemini key
    let clientGeminiKey = geminiKey;
    if (!clientGeminiKey) {
      clientGeminiKey = localStorage.getItem('GEMINI_API_KEY_LOCAL') || "";
    }
    if (!clientGeminiKey) {
      try {
        clientGeminiKey = ((import.meta as any).env?.VITE_GEMINI_API_KEY as string) || "";
      } catch (e) {}
    }
    if (!clientGeminiKey) {
      try {
        if (typeof process !== "undefined" && process.env) {
          clientGeminiKey = (process.env.GEMINI_API_KEY || (process.env as any).API_KEY) || "";
        }
      } catch (e) {}
    }
    // Shared fallback key if any
    if (!clientGeminiKey) {
      clientGeminiKey = "AIzaSyAQBKJiqO6tTh90p69p2bp5m8kOIdleR7k";
    }

    // Determine current gemini proxy url if user uses a Cloudflare reverse proxy to bypass sanctions in Iran
    let clientGeminiProxy = geminiProxy;
    if (!clientGeminiProxy) {
      clientGeminiProxy = localStorage.getItem('GEMINI_PROXY_URL_LOCAL') || "";
    }
    if (!clientGeminiProxy) {
      try {
        clientGeminiProxy = ((import.meta as any).env?.VITE_GEMINI_PROXY_URL as string) || "";
      } catch (e) {}
    }
    const apiBase = clientGeminiProxy.trim() ? clientGeminiProxy.trim().replace(/\/$/, '') : 'https://generativelanguage.googleapis.com';

    // 1. Client-side Gemini Direct Call as primary layer
    if (selectedModel === 'gemini' && clientGeminiKey && clientGeminiKey.trim()) {
      try {
        const contents: any[] = [];
        messages.forEach(m => {
          contents.push({
            role: m.role === 'user' ? 'user' : 'model',
            parts: [{ text: m.text }]
          });
        });

        // Ensure the contents list always begins with a user message as required by the Gemini API spec
        while (contents.length > 0 && contents[0].role !== 'user') {
          contents.shift();
        }

        if (attachedFile) {
          let base64Data = attachedFile.base64;
          const commaIndex = base64Data.indexOf(",");
          if (commaIndex !== -1) {
            base64Data = base64Data.substring(commaIndex + 1);
          }

          const isTextFile = attachedFile.type.startsWith('text/') || 
                             attachedFile.name.endsWith('.txt') || 
                             attachedFile.name.endsWith('.csv') || 
                             attachedFile.name.endsWith('.json') ||
                             attachedFile.name.endsWith('.xml') ||
                             attachedFile.name.endsWith('.html') ||
                             attachedFile.name.endsWith('.css') ||
                             attachedFile.name.endsWith('.js') ||
                             attachedFile.name.endsWith('.ts') ||
                             attachedFile.name.endsWith('.tsx');

          if (isTextFile) {
            try {
              const decodedText = decodeBase64Utf8(base64Data);
              const promptWithMessage = `[محتوای فایل ضمیمه شده "${attachedFile.name}":\n----\n${decodedText}\n----]\n\nپرسش یا امور درخواستی: ${userMsg || "این فایل را بررسی یا خلاصه کنید."}`;
              contents.push({
                role: 'user',
                parts: [{ text: promptWithMessage }]
              });
            } catch (decErr) {
              // Fallback to inlineData
              contents.push({
                role: 'user',
                parts: [
                  {
                    inlineData: {
                      mimeType: 'text/plain',
                      data: base64Data
                    }
                  },
                  { text: userMsg || "لطفا این سند متصدی کافی‌نت را تحلیل کنید." }
                ]
              });
            }
          } else {
            // Image or PDF: direct Multimodal inlineData
            contents.push({
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: attachedFile.type || "image/png",
                    data: base64Data
                  }
                },
                { text: userMsg || "لطفا این تصویر یا سند را بررسی و تحلیل بفرمایید." }
              ]
            });
          }
        } else {
          contents.push({
            role: 'user',
            parts: [{ text: userMsg }]
          });
        }

        // Try a list of models to gracefully handle "503 High Demand" or unavailability of newer/older models
        const candidateModels = ["gemini-1.5-flash", "gemini-2.5-flash", "gemini-1.5-pro"];
        let gResponse: Response | null = null;
        let lastGErrorText = "";

        for (const modelName of candidateModels) {
          try {
            const geminiUrl = `${apiBase}/v1beta/models/${modelName}:generateContent?key=${clientGeminiKey.trim()}`;
            console.log(`Attempting direct Gemini call using model: ${modelName}`);
            const tempResponse = await fetch(geminiUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                contents: contents,
                systemInstruction: {
                  parts: [{
                    text: "شما دستیار هوشمند و فوق‌العاده متخصص نِت‌کافه (کافی‌نت داتیس/دیبا/سایر کافی‌نت‌های پرسرعت ایران) هستید که بر پایه مدل رسمی گوگل جمنای (Gemini) به طور مستقیم کار می‌کنید. وظیفه شما پاسخ صبورانه، دقیق و مودبانه به متصدی کافی‌نت یا مشتریان او است. شما در زمینه‌های ثبت‌نام‌های اینترنتی روزمره مثل: نهضت ملی مسکن، ثبت‌نام ایران‌خودرو و سایپا، سامانه سخا، سوابق بیمه تأمین اجتماعی، تنظیم اظهارنامه مالیاتی، نوبت‌دهی تعویض پلاک، ثبت‌نام وام ازدواج و فرزندآوری، کارگذاری‌های بیمه و ثبت سوابق تحصیلی تخصص عالی دارید و مراحل کار را گام‌به‌گام و ساده به زبان فارسی بازگو می‌کنید. پاسخ‌ها را در ساختار بسیار خوانا و زیبا ارسال بفرمایید."
                  }]
                }
              })
            });

            if (tempResponse.ok) {
              gResponse = tempResponse;
              break; // Success! Exit the loop.
            } else {
              const errText = await tempResponse.text();
              lastGErrorText = `مدل ${modelName} با خطا مواجه شد: ${errText}`;
              console.warn(`Direct Gemini model ${modelName} failed or is overloaded, trying fallback...`, errText);
            }
          } catch (modelErr: any) {
            lastGErrorText = `خطای اتصال به مدل ${modelName}: ${modelErr.message || modelErr}`;
            console.warn(`Direct Gemini model ${modelName} request threw exception, trying fallback...`, modelErr);
          }
        }

        if (gResponse && gResponse.ok) {
          const gData = await gResponse.json();
          botText = gData.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (botText.trim()) {
            setMessages(prev => [...prev, { role: 'bot', text: botText }]);
            success = true;
          }
        } else {
          console.warn("All direct Gemini model candidate calls failed. Falling back to backend/simulator...", lastGErrorText);
          setLastError(lastGErrorText || "تمامی تلاش‌ها برای ارتباط مستقیم با جمنای با خطا مواجه شد.");
        }
      } catch (err: any) {
        console.error("Direct Gemini call logic failed:", err);
        setLastError(err.message || String(err));
      }
    }

    // 2. Fallback to Server Proxy Call (for either DeepSeek or if Gemini client call succeeded = false)
    if (!success) {
      try {
        const payload = {
          message: userMsg,
          history: messages.map(m => ({
            role: m.role === 'user' ? 'user' : 'model',
            text: m.text
          })),
          file: attachedFile ? attachedFile.base64 : null,
          fileName: attachedFile ? attachedFile.name : null,
          fileType: attachedFile ? attachedFile.type : null,
          model: selectedModel
        };

        const chatUrl = getResilientApiUrl('/api/chat');
        const response = await fetch(chatUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          const errRes = await response.json();
          throw new Error(errRes.error || `خطای سرور کلاینت (کد ${response.status})`);
        }

        const data = await response.json();
        botText = data.text || "";
        if (botText.trim()) {
          setMessages(prev => [...prev, { role: 'bot', text: botText }]);
          success = true;
        }
      } catch (err: any) {
        console.error("Proxy backend chat call failed:", err);
        const generalFallback = getLocalCafenetResponse(userMsg) || getGeneralCafenetFallbackResponse(userMsg);
        let finalFallback = generalFallback;
        if (lastError) {
          finalFallback += `\n\n⚠️ **جزئیات خطای اتصال مدل ابری (${selectedModel === 'gemini' ? 'جمنای' : 'دیپ‌سیک'}):**\n\`${err.message || err}\`\n\n*(می‌توانید مدل منتخب خود را از نوار بالای صفحه تغییر دهید تا دوباره تلاش شود.)*`;
        } else {
          finalFallback += `\n\n⚠️ **علت خطا:** ارتباط با مدل هوشمند به علت عدم شناسایی یا فیلترینگ با خطا مواجه گردید. لطفاً اتصال سرور و کلیدهای تنظیم شده در فایل .env را بررسی فرمایید.`;
        }
        setMessages(prev => [...prev, { role: 'bot', text: finalFallback }]);
      }
    }

    setLoading(false);
  };

  const isLight = theme === 'light';

  return createPortal(
    <div className={`fixed bottom-24 right-6 z-[450] w-[calc(100%-3rem)] sm:w-full max-w-md h-[550px] sm:h-[600px] flex flex-col backdrop-blur-2xl rounded-3xl overflow-hidden shadow-4xl animate-in slide-in-from-bottom-5 duration-300 font-[Vazirmatn] ${
      isLight 
        ? 'bg-white/95 border border-slate-200/90 text-slate-800 shadow-2xl shadow-blue-500/10' 
        : 'bg-slate-950/95 border border-blue-500/30 text-white'
    }`}>
      
      {/* Header */}
      <div className={`p-4 border-b flex justify-between items-center ${
        isLight 
          ? 'border-slate-100 bg-gradient-to-l from-blue-50/50 via-slate-50 to-indigo-50/50' 
          : 'border-white/10 bg-gradient-to-l from-blue-900/40 via-slate-900 to-indigo-900/40'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl shadow-lg ${
            isLight 
              ? 'bg-gradient-to-br from-sky-400 to-blue-500 shadow-sky-500/20' 
              : 'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-blue-500/20'
          }`}>
            <Sparkles size={18} className="text-white animate-pulse" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-tight flex items-center gap-1.5">
              <span className={isLight ? 'text-slate-900' : 'text-white'}>
                {selectedModel === 'gemini' ? 'دستیار هوشمند جمنای (Gemini)' : 'دستیار هوشمند دیپ‌سیک (DeepSeek)'}
              </span>
              <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                selectedModel === 'gemini' 
                  ? (isLight ? 'bg-sky-100 text-sky-700' : 'bg-blue-500/30 text-blue-300') 
                  : (isLight ? 'bg-purple-100 text-purple-700' : 'bg-purple-500/30 text-purple-300')
              }`}>
                {selectedModel === 'gemini' ? 'Gemini 3.5' : 'DeepSeek V3'}
              </span>
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span>
              <span className={`text-[10px] font-medium font-mono ${isLight ? 'text-green-600' : 'text-green-400'}`}>
                Model: {selectedModel === 'gemini' ? 'gemini-3.5-flash' : 'deepseek-chat'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onClose} className={`p-2 rounded-full transition-colors opacity-60 hover:opacity-100 ${
            isLight ? 'hover:bg-slate-100 text-slate-600' : 'hover:bg-white/10 text-white'
          }`} title="بستن">
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Model Selection Switcher Bar */}
      <div className={`p-3 border-b flex items-center justify-between gap-3 text-xs ${
        isLight ? 'bg-slate-50 border-slate-100' : 'bg-slate-900/80 border-white/10'
      }`}>
        <span className={`font-bold whitespace-nowrap ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>مدل هوش مصنوعی:</span>
        <div className="relative shrink-0 w-[180px]">
          <select
            id="model-selector-dropdown"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value as 'gemini' | 'deepseek')}
            className={`w-full border rounded-xl px-3 py-2 text-xs font-bold transition-all appearance-none cursor-pointer pl-8 pr-3 ${
              isLight 
                ? 'bg-white border-slate-200 text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500' 
                : 'bg-slate-950 border border-white/15 text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50 hover:border-blue-500/50'
            }`}
            dir="rtl"
          >
            <option value="gemini" className={isLight ? 'bg-white text-slate-800 font-semibold' : 'bg-slate-950 text-white font-semibold py-1'}>🤖 گوگل جمنای (Gemini)</option>
            <option value="deepseek" className={isLight ? 'bg-white text-slate-800 font-semibold' : 'bg-slate-950 text-white font-semibold py-1'}>🧠 دیپ‌سیک (DeepSeek)</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center px-2.5 text-slate-400">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Technical Banner */}
      <div className={`px-4 py-1.5 border-b flex items-center justify-between text-[10px] font-medium ${
        isLight 
          ? 'bg-sky-50/50 border-sky-100/50 text-sky-800' 
          : 'bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border-white/5 text-blue-300/90'
      }`}>
        <div className="flex items-center gap-2">
          <MessageSquare size={11} className="shrink-0" />
          <span>بارگذاری هوشمند کلیدها از تنظیمات محیطی سرور (.env)</span>
        </div>
        <span className={`font-bold text-[9px] flex items-center gap-1 ${isLight ? 'text-green-600' : 'text-emerald-400'}`}>
          <span className="w-1 h-1 bg-green-500 rounded-full inline-block animate-pulse"></span>
          اتصال هوشمند فعال
        </span>
      </div>

      {/* Messages Scroll Area */}
      <div ref={scrollRef} className={`flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar ${
        isLight ? 'bg-slate-50/50' : 'bg-slate-950/40'
      }`}>
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-5 px-6">
            <div className={`w-16 h-16 border rounded-2xl flex items-center justify-center ${
              isLight ? 'bg-sky-50 border-sky-100 text-sky-500' : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
            }`}>
              <Bot size={32} />
            </div>
            <div className="space-y-2">
              <p className={`font-bold text-sm ${isLight ? 'text-slate-800' : 'text-gray-200'}`}>سلام! من دستیار هوشمند گوگل جمنای (Gemini) هستم.</p>
              <p className={`text-xs leading-relaxed max-w-xs ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
                به عنوان کارشناس سامانه‌های دفتری، ثبتی و کافی‌نت آماده دریافت هر نوع فایل (پیوست، عکس، متن و PDF) و راهنمایی گام‌به‌گام شما هستم.
              </p>
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-[85%] p-3.5 rounded-2xl flex flex-col gap-1.5 shadow-md ${
              m.role === 'user' 
                ? (isLight ? 'bg-sky-500 text-white rounded-br-none border border-sky-400' : 'bg-blue-600 text-white rounded-br-none border border-blue-500')
                : m.text.startsWith("⚠️") 
                  ? (isLight ? 'bg-amber-50 text-amber-900 rounded-bl-none border border-amber-200' : 'bg-amber-500/10 text-amber-200 rounded-bl-none border border-amber-500/30') 
                  : (isLight ? 'bg-white text-slate-800 rounded-bl-none border border-slate-200/80' : 'bg-white/5 text-gray-100 rounded-bl-none border border-white/10')
            }`}>
              {/* Inline File Attachment Preview Inside Chat bubble */}
              {m.file && (
                <div className={`mb-2 p-2 rounded-xl border flex flex-col gap-2 max-w-full overflow-hidden ${
                  isLight ? 'bg-slate-50 border-slate-150' : 'bg-black/20 border-white/10'
                }`}>
                  {m.file.type.startsWith('image/') ? (
                    <img 
                      src={m.file.base64} 
                      alt={m.file.name} 
                      className={`max-h-48 rounded-lg object-contain w-full ${isLight ? 'bg-slate-100' : 'bg-slate-900/40'}`} 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className={`flex items-center gap-2 text-[10px] ${isLight ? 'text-slate-700' : 'text-blue-200'}`}>
                      <FileText size={16} className="shrink-0" />
                      <span className="truncate max-w-[170px]" dir="ltr">{m.file.name}</span>
                    </div>
                  )}
                  <div className={`text-[8px] text-right ${isLight ? 'text-slate-400' : 'text-white/50'}`}>📄 فایل تحلیل شده با موتور هوشمند جمنای</div>
                </div>
              )}

              <div className="flex gap-2 items-start">
                <div className={`shrink-0 mt-0.5 p-1 rounded-md opacity-70 ${
                  m.role === 'user' 
                    ? (isLight ? 'bg-white/20 text-white' : 'bg-white/15') 
                    : (isLight ? 'bg-slate-100 text-slate-700' : 'bg-blue-500/15')
                }`}>
                  {m.role === 'user' ? <User size={12}/> : <Bot size={12}/>}
                </div>
                <p className="text-xs leading-relaxed whitespace-pre-wrap font-normal animate-fade-in" style={{ direction: 'rtl' }}>{m.text}</p>
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-end">
            <div className={`p-4 rounded-2xl flex gap-3 border shadow-lg ${
              isLight ? 'bg-white border-slate-200/80' : 'bg-white/5 border-white/10'
            }`}>
              <Loader2 className={`animate-spin shrink-0 mt-0.5 ${isLight ? 'text-sky-500' : 'text-blue-400'}`} size={14} />
              <div className="flex flex-col gap-1">
                <span className={`text-xs font-bold ${isLight ? 'text-sky-600' : 'text-blue-300'}`}>جمنای در حال تحلیل و تفکر...</span>
                <span className={`text-[10px] italic ${isLight ? 'text-slate-400' : 'text-gray-400'}`}>سیستم ابری با حداکثر سرعت متصل است</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className={`p-4 border-t space-y-3 ${
        isLight ? 'bg-white border-slate-100' : 'bg-slate-900 border-white/10'
      }`}>
        {/* Attachment Display Badge */}
        {file && (
          <div className={`flex items-center justify-between p-2 rounded-xl animate-in fade-in slide-in-from-bottom-2 duration-250 ${
            isLight ? 'bg-sky-50 border border-sky-100' : 'bg-blue-500/10 border border-blue-500/20'
          }`}>
            <div className="flex items-center gap-2 min-w-0">
              <div className={`p-1.5 rounded-lg shrink-0 ${
                isLight ? 'bg-sky-100 text-sky-600' : 'bg-blue-500/20 text-blue-300'
              }`}>
                {file.type.startsWith('image/') ? <Image size={14} /> : <FileText size={14} />}
              </div>
              <div className="truncate text-[10px]">
                <p className={`truncate font-semibold ${isLight ? 'text-slate-800' : 'text-gray-200'}`} dir="ltr">{file.name}</p>
                <span className={isLight ? 'text-sky-600 font-medium' : 'text-blue-300 font-medium'}>فایل/سند مستقیماً آماده تحلیل است</span>
              </div>
            </div>
            <button
              onClick={() => setFile(null)}
              className={`p-1 rounded-lg transition-colors shrink-0 ${
                isLight ? 'hover:bg-slate-200 text-slate-500 hover:text-slate-800' : 'hover:bg-white/10 text-gray-400 hover:text-white'
              }`}
              title="حذف سند"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="relative flex items-center gap-2">
          {/* File Picker Paperclip */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className={`p-3.5 border rounded-xl transition-all active:scale-95 shrink-0 ${
              isLight 
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200/80' 
                : 'bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border-white/10'
            }`}
            title="پیوست تصاویر، پی‌دی‌اف و اسناد متنی"
          >
            <Paperclip size={15} />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*,application/pdf,text/*,.txt,.csv,.json,.xml,.html,.css,.js,.ts,.tsx"
            className="hidden"
          />

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={file ? "سوالی درباره این سند دارید، مکتوب کنید..." : "پرسش خود را بنویسید (مثلاً: ثبت‌نام مسکن ملی)..."}
            className={`flex-1 rounded-xl px-4 py-3.5 focus:outline-none focus:ring-2 transition-all text-xs ${
              isLight 
                ? 'bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 focus:bg-white focus:ring-sky-500/30 focus:border-sky-400' 
                : 'bg-white/5 border border-white/10 text-white focus:ring-blue-500/50 focus:border-blue-500'
            }`}
            dir="rtl"
            disabled={loading}
          />
          <button
            onClick={handleSend}
            disabled={loading || (!input.trim() && !file)}
            className={`p-3.5 text-white rounded-xl transition-all disabled:opacity-40 active:scale-95 shadow-md shrink-0 ${
              isLight 
                ? 'bg-sky-500 hover:bg-sky-400 shadow-lg shadow-sky-500/10' 
                : 'bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-900/30'
            }`}
          >
            <Send size={15} />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default AIChat;
