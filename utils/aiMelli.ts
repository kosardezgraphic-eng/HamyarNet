// AI Melli engine based on https://github.com/amirabolfazle/ai_melli
// Uses free, keyless Pollinations text & image endpoints (CORS-enabled).

export const AI_MELLI_TEXT_URL = 'https://text.pollinations.ai/';
export const AI_MELLI_IMAGE_BASE = 'https://image.pollinations.ai/prompt/';
export const AI_MELLI_TEXT_MODEL = 'openai-fast';

export interface MelliMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface MelliImageModel {
  id: string;
  label: string;
}

export const AI_MELLI_IMAGE_MODELS: MelliImageModel[] = [
  { id: 'flux', label: 'فلاکس (پیش‌فرض)' },
  { id: 'flux-realism', label: 'واقع‌گرایانه' },
  { id: 'flux-anime', label: 'انیمه' },
  { id: 'flux-3d', label: 'سه‌بعدی' },
  { id: 'turbo', label: 'سریع (Turbo)' },
];

export interface MelliImageSize {
  id: string;
  label: string;
  width: number;
  height: number;
}

export const AI_MELLI_IMAGE_SIZES: MelliImageSize[] = [
  { id: 'square', label: 'مربعی (۱:۱)', width: 1024, height: 1024 },
  { id: 'landscape', label: 'افقی (۱۶:۹)', width: 1280, height: 720 },
  { id: 'portrait', label: 'عمودی (۹:۱۶)', width: 720, height: 1280 },
];

export const AI_MELLI_SYSTEM_PROMPT =
  'شما دستیار هوشمند فارسی «همیارنت» مبتنی بر هوش مصنوعی ملی (AI Melli) هستید. وظیفه شما پاسخ دقیق، صبورانه، شفاف، خوش‌خوان و کاربردی به زبان فارسی روان و ساختاریافته است.';

export const parsePollinationsText = (raw: string): string => {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object') {
      const choiceText = parsed?.choices?.[0]?.message?.content;
      if (typeof choiceText === 'string' && choiceText.trim()) {
        return choiceText.trim();
      }
      if (typeof parsed?.content === 'string' && parsed.content.trim()) {
        return parsed.content.trim();
      }
      if (typeof parsed?.text === 'string' && parsed.text.trim()) {
        return parsed.text.trim();
      }
    }
  } catch {
    // Plain text response is expected from text.pollinations.ai
  }
  return trimmed;
};

export interface MelliRateLimitError extends Error {
  status?: number;
  retryAfter?: number;
}

export const callPollinationsText = async (
  messages: MelliMessage[],
  temperature = 0.7
): Promise<string> => {
  const res = await fetch(AI_MELLI_TEXT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages,
      model: AI_MELLI_TEXT_MODEL,
      temperature,
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (res.status === 402 || res.status === 429) {
    const retryAfter = Number(res.headers.get('Retry-After')) || 45;
    const err = new Error(
      `محدودیت نرخ سرویس رایگان فعال شده است. لطفاً حدود ${retryAfter} ثانیه دیگر دوباره تلاش کنید.`
    ) as MelliRateLimitError;
    err.status = res.status;
    err.retryAfter = retryAfter;
    throw err;
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    let message = `خطا در ارتباط با سرویس هوش مصنوعی ملی (کد ${res.status})`;
    if (/invalid model or alias/i.test(body)) {
      message =
        'سرویس رایگان متنی Pollinations هم‌اکنون در سمت سرور خود با اختلال موقت تنظیمات مدل روبه‌رو است. لطفاً کمی بعد دوباره تلاش کنید.';
    } else if (body) {
      try {
        const parsedErr = JSON.parse(body);
        const rawErr = parsedErr?.error?.message || parsedErr?.message;
        if (typeof rawErr === 'string' && rawErr.trim() && rawErr.length < 180) {
          message = `خطا در سرویس هوش مصنوعی ملی: ${rawErr.trim()}`;
        }
      } catch {
        if (body.length < 180) {
          message = `خطا در ارتباط با سرویس هوش مصنوعی ملی: ${body.trim()}`;
        }
      }
    }
    const err = new Error(message) as MelliRateLimitError;
    err.status = res.status;
    throw err;
  }

  const raw = await res.text();
  const text = parsePollinationsText(raw);
  if (!text) {
    throw new Error('پاسخی از سرویس هوش مصنوعی ملی دریافت نشد.');
  }
  return text;
};

export const enhanceMelliImagePrompt = async (
  prompt: string,
  negative?: string
): Promise<string> => {
  const sysPrompt =
    'You are a master AI image prompt engineer. The user gives you a prompt (may be in Persian or any language). 1) Translate to English if needed. 2) Add detailed style, lighting, composition, mood, and quality descriptors. 3) Return ONLY the improved English prompt. No explanations, no quotes, no markdown.';
  const userMsg = negative?.trim()
    ? `User prompt: ${prompt.trim()}. Also avoid: ${negative.trim()}`
    : `User prompt: ${prompt.trim()}`;

  const enhanced = await callPollinationsText(
    [
      { role: 'system', content: sysPrompt },
      { role: 'user', content: userMsg },
    ],
    0.7
  );
  return enhanced.replace(/^["'`]+|["'`]+$/g, '').trim().slice(0, 900);
};

export const buildMelliImageUrl = ({
  prompt,
  model = 'flux',
  width = 1024,
  height = 1024,
  seed,
  negative,
}: {
  prompt: string;
  model?: string;
  width?: number;
  height?: number;
  seed?: number;
  negative?: string;
}): string => {
  const safePrompt = encodeURIComponent(prompt.trim());
  const params = new URLSearchParams({
    width: String(width),
    height: String(height),
    model,
    nologo: 'true',
    nofeed: 'true',
    seed: String(seed ?? Math.floor(Math.random() * 999999) + 1),
  });
  if (negative && negative.trim()) {
    params.set('negative', negative.trim());
  }
  return `${AI_MELLI_IMAGE_BASE}${safePrompt}?${params.toString()}`;
};
