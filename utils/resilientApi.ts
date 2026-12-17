/**
 * Resilient API Client & Offline-Safe Helper
 * Handles national internet blockages (Google Cloud Run returning 403 in Iran),
 * CORS limitations, and provides instant client-side failovers to keep the application
 * fully functional under any restricted network with clean browser logs.
 */

// Global state cache to prevent redundant/failing connection checks
let cachedIsBlocked: boolean | null = null;
let cachedUseProxy: boolean | null = null;
let cachedProxyFormat: 'origin-replacement' | 'path-appended' | null = null;
let activeCheckPromise: Promise<boolean> | null = null;

export const DEFAULT_CLOUDFLARE_WORKER_URL =
  'https://gemini-iran-proxy.kosardezgraphic.workers.dev/';

/**
 * Retrieves the Cloudflare Worker proxy URL from local override, env, or default worker URL
 */
export const getProxyUrl = (): string => {
  // The AI proxy endpoint is an internal application setting, not a user-editable option.
  let envProxy = '';
  try {
    envProxy = (import.meta as any).env?.VITE_GEMINI_PROXY_URL || '';
  } catch {}
  if (envProxy.trim()) return envProxy.trim();
  return DEFAULT_CLOUDFLARE_WORKER_URL;
};

export const setProxyUrl = (url: string): string => {
  const cleaned = url.trim();
  if (!cleaned) {
    localStorage.removeItem('GEMINI_PROXY_URL_LOCAL');
    return getProxyUrl();
  }
  const normalized = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  localStorage.setItem('GEMINI_PROXY_URL_LOCAL', normalized);
  return normalized;
};

export interface WorkerHealthResult {
  online: boolean;
  workerUrl: string;
  service?: string;
  version?: string;
  latencyMs?: number;
  error?: string;
}

export const checkWorkerHealth = async (customUrl?: string): Promise<WorkerHealthResult> => {
  const raw = (customUrl || getProxyUrl()).trim().replace(/\/$/, '');
  const started = Date.now();
  try {
    const res = await fetch(`${raw}/`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    const latencyMs = Date.now() - started;
    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      return {
        online: json?.status === 'online' || res.status === 200,
        workerUrl: raw,
        service: json?.service || 'Cloudflare Worker',
        version: json?.version || '',
        latencyMs,
      };
    }
    return { online: false, workerUrl: raw, latencyMs, error: `HTTP ${res.status}` };
  } catch (err: any) {
    return {
      online: false,
      workerUrl: raw,
      latencyMs: Date.now() - started,
      error: err?.message || 'خطا در اتصال به ورکر',
    };
  }
};

/**
 * Dynamically gets the Cloud Run target base URL
 */
export const getTargetBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    if (window.location.origin && window.location.origin.includes('.run.app')) {
      return window.location.origin;
    }
  }
  return "https://ais-pre-lbkzv33gme7gqllfajei7a-26096892793.us-east1.run.app";
};

// Route Gemini API calls through the internal Cloudflare AI bridge only.
// News RSS, Google Drive, and the application's regular backend requests stay direct.
if (typeof window !== 'undefined') {
  const originalFetch = window.fetch;
  try {
    Object.defineProperty(window, 'fetch', {
      value: async function (input: RequestInfo | URL, init?: RequestInit) {
        let urlStr = typeof input === 'string' ? input : (input as any).url || '';
        if (urlStr.includes('generativelanguage.googleapis.com')) {
          const proxyUrl = getProxyUrl().replace(/\\/$/, '');
          const urlObj = new URL(urlStr);
          const headers = new Headers(init?.headers || {});
          headers.set('x-target', urlObj.origin);
          headers.set('Target-URL', urlObj.origin);
          headers.set('x-upstream', urlObj.origin);
          const modifiedInit: RequestInit = { ...(init || {}), headers };
          return originalFetch.call(this, `${proxyUrl}${urlObj.pathname}${urlObj.search}`, modifiedInit);
        }
        return originalFetch.call(this, input, init);
      },
      writable: true,
      configurable: true
    });
  } catch (err) {
    console.warn('Could not install Gemini proxy interceptor:', err);
  }
}

/**
 * Checks if the backend Cloud Run URL is blocked (returning 403 Forbidden due to sanctions)
 * or completely offline. Uses a short timeout to prevent application boot delays.
 */
export const checkBackendStatus = async (): Promise<boolean> => {
  if (cachedIsBlocked !== null) return cachedIsBlocked;
  if (activeCheckPromise) return activeCheckPromise;

  activeCheckPromise = (async () => {
    const targetBase = getTargetBaseUrl();
    const healthUrl =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'file:' || window.location.protocol === 'chrome-extension:')
        ? `${targetBase}/api/health`
        : '/api/health';

    try {
      const response = await fetch(healthUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      const blocked = response.status !== 200;
      cachedIsBlocked = blocked;
      try {
        localStorage.setItem('cafenet_backend_blocked', String(blocked));
        localStorage.setItem('cafenet_use_proxy', 'false');
        localStorage.removeItem('cafenet_proxy_format');
      } catch {}
      return blocked;
    } catch {
      cachedIsBlocked = true;
      try {
        localStorage.setItem('cafenet_backend_blocked', 'true');
        localStorage.setItem('cafenet_use_proxy', 'false');
        localStorage.removeItem('cafenet_proxy_format');
      } catch {}
      return true;
    }
  })();

  try {
    const result = await activeCheckPromise;
    cachedIsBlocked = result;
    return result;
  } finally {
    activeCheckPromise = null;
  }
};

/**
 * Clears the blockage check and forces a re-probe on the next request.
 * Useful if the user switches their VPN/anti-filter on or off.
 */
export const resetBackendStatusCache = () => {
  cachedIsBlocked = null;
  cachedUseProxy = null;
  cachedProxyFormat = null;
  localStorage.removeItem('cafenet_backend_blocked');
  localStorage.removeItem('cafenet_use_proxy');
  localStorage.removeItem('cafenet_proxy_format');
};

/**
 * Returns a high-reliability API URL or throws a silent error if the backend is known to be blocked,
 * avoiding the browser triggering 403 failures on the console.
 */
export const getResilientApiUrl = (path: string): string => {
  const isBlocked = typeof localStorage !== 'undefined' &&
    localStorage.getItem('cafenet_backend_blocked') === 'true';
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (isBlocked) {
    throw new Error('CafenetAPI: Backend is currently offline/blocked. Directing to offline mock state.');
  }
  if (typeof window !== 'undefined' &&
      (window.location.protocol === 'file:' || window.location.protocol === 'chrome-extension:')) {
    return `${getTargetBaseUrl()}${cleanPath}`;
  }
  return cleanPath;
};

/**
 * Safe fetch wrapper that handles known backend blocking silently
 */
export const safeFetch = async (url: string, options?: RequestInit): Promise<Response> => {
  const isBlocked = localStorage.getItem('cafenet_backend_blocked') === 'true';
  
  if (url.includes('__BLOCKED_FALLBACK__') || isBlocked) {
    throw new Error('CafenetAPI: Backend is currently offline/blocked in this environment. Falling back to local offline-mode.');
  }

  try {
    const res = await fetch(url, options);
    if (res.status === 403) {
      resetBackendStatusCache();
      throw new Error('CafenetAPI: Server responded with status 403 (Blocked Geoloc/Sanction).');
    }
    return res;
  } catch (error) {
    throw error;
  }
};
