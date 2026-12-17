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
  let localOverride = '';
  try {
    if (typeof window !== 'undefined') {
      localOverride = localStorage.getItem('GEMINI_PROXY_URL_LOCAL') || '';
    }
  } catch {}
  if (localOverride.trim()) return localOverride.trim();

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

// Global Fetch Interceptor for Header-Based Proxies
if (typeof window !== 'undefined') {
  const originalFetch = window.fetch;
  try {
    Object.defineProperty(window, 'fetch', {
      value: async function (input: RequestInfo | URL, init?: RequestInit) {
        let urlStr = typeof input === 'string' ? input : (input as any).url || '';
        const proxyUrl = getProxyUrl();
        const useProxy = localStorage.getItem('cafenet_use_proxy') === 'true';
        const proxyFormat = localStorage.getItem('cafenet_proxy_format') || 'origin-replacement';
        const targetBase = getTargetBaseUrl();
        
        // 1. Intercept Google APIs (Gemini & Google Drive) and route them through the proxy
        if (proxyUrl) {
          const isGeminiUrl = urlStr.includes('generativelanguage.googleapis.com');
          const isGoogleApiUrl = urlStr.includes('googleapis.com') && !urlStr.includes(proxyUrl);
          
          if (isGeminiUrl || isGoogleApiUrl) {
            const cleanProxyUrl = proxyUrl.replace(/\/$/, '');
            const urlObj = new URL(urlStr);
            const targetOrigin = urlObj.origin; // e.g., "https://generativelanguage.googleapis.com" or "https://www.googleapis.com"
            const cleanPath = urlObj.pathname + urlObj.search;
            
            urlStr = `${cleanProxyUrl}${cleanPath}`;
            input = urlStr;
            
            const modifiedInit: RequestInit = { ...(init || {}) };
            const headers = new Headers(modifiedInit.headers || {});
            
            // Inject routing target headers
            headers.set('x-target', targetOrigin);
            headers.set('Target-URL', targetOrigin);
            headers.set('x-upstream', targetOrigin);
            
            modifiedInit.headers = headers;
            return originalFetch.call(this, input, modifiedInit);
          }
        }
        
        // 2. Auto-rewrite relative /api requests if proxy is active and the URL is relative or run.app
        if (useProxy && proxyUrl) {
          const cleanProxyUrl = proxyUrl.replace(/\/$/, '');
          if (urlStr.startsWith('/api/') || (urlStr.includes('.run.app') && !urlStr.includes(proxyUrl))) {
            const cleanPath = urlStr.startsWith('http') ? new URL(urlStr).pathname + new URL(urlStr).search : urlStr;
            if (proxyFormat === 'origin-replacement') {
              urlStr = `${cleanProxyUrl}${cleanPath}`;
            } else {
              urlStr = `${cleanProxyUrl}/${targetBase.replace(/^\/+/, '')}${cleanPath}`;
            }
            input = urlStr;
          }
        }
        
        // 3. Inject routing headers for general requests targeting the proxy directly
        if (proxyUrl && urlStr.includes(proxyUrl)) {
          const modifiedInit: RequestInit = { ...(init || {}) };
          const headers = new Headers(modifiedInit.headers || {});
          
          // If no target is already specified, dynamically detect the target to prevent routing Gemini/Drive requests to our backend
          if (!headers.has('x-target') && !headers.has('Target-URL') && !headers.has('x-upstream')) {
            let detectedTarget = targetBase;
            
            if (urlStr.includes('/v1beta/') || urlStr.includes('/v1/') || urlStr.includes('models/')) {
              detectedTarget = 'https://generativelanguage.googleapis.com';
            } else if (urlStr.includes('/drive/') || urlStr.includes('/upload/') || urlStr.includes('files') || urlStr.includes('googleapis.com')) {
              detectedTarget = 'https://www.googleapis.com';
            }
            
            headers.set('x-target', detectedTarget);
            headers.set('Target-URL', detectedTarget);
            headers.set('x-upstream', detectedTarget);
          }
          
          modifiedInit.headers = headers;
          return originalFetch.call(this, input, modifiedInit);
        }
        
        return originalFetch.call(this, input, init);
      },
      writable: true,
      configurable: true
    });
  } catch (err) {
    console.warn("Could not override window.fetch:", err);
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

    // 1. Try Direct Connection first
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      let healthUrl = '/api/health';
      if (typeof window !== 'undefined' && (window.location.protocol === 'file:' || window.location.protocol === 'chrome-extension:')) {
        healthUrl = `${targetBase}/api/health`;
      }

      const response = await fetch(healthUrl, { 
        method: 'GET',
        signal: controller.signal 
      });
      
      clearTimeout(timeoutId);

      if (response.status === 200) {
        cachedIsBlocked = false;
        cachedUseProxy = false;
        localStorage.setItem('cafenet_backend_blocked', 'false');
        localStorage.setItem('cafenet_use_proxy', 'false');
        return false;
      }
    } catch (err) {
      console.log("Direct connection to Cafenet Backend is blocked (GFE sanction/offline). Trying Proxy...");
    }

    // 2. Direct call failed or timed out. Try to connect via Proxy if available!
    const proxyUrl = getProxyUrl();
    if (proxyUrl) {
      const cleanProxyUrl = proxyUrl.replace(/\/$/, '');

      // Format A: Origin-Replacement / Header-Based
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        
        const response = await fetch(`${cleanProxyUrl}/api/health`, {
          method: 'GET',
          signal: controller.signal,
          headers: {
            'x-target': targetBase,
            'Target-URL': targetBase,
            'x-upstream': targetBase
          }
        });
        
        clearTimeout(timeoutId);
        
        if (response.status === 200) {
          console.log("Successfully connected to Cafenet Backend through Gemini Proxy (Origin-Replacement Mode)!");
          cachedIsBlocked = false;
          cachedUseProxy = true;
          cachedProxyFormat = 'origin-replacement';
          localStorage.setItem('cafenet_backend_blocked', 'false');
          localStorage.setItem('cafenet_use_proxy', 'true');
          localStorage.setItem('cafenet_proxy_format', 'origin-replacement');
          return false;
        }
      } catch (proxyErr) {
        console.warn("Proxy (Origin-Replacement Mode) attempt failed:", proxyErr);
      }

      // Format B: Path-Appended
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        
        const proxiedHealthUrl = `${cleanProxyUrl}/${targetBase.replace(/^\/+/, '')}/api/health`;
        const response = await fetch(proxiedHealthUrl, {
          method: 'GET',
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (response.status === 200) {
          console.log("Successfully connected to Cafenet Backend through Gemini Proxy (Path-Appended Mode)!");
          cachedIsBlocked = false;
          cachedUseProxy = true;
          cachedProxyFormat = 'path-appended';
          localStorage.setItem('cafenet_backend_blocked', 'false');
          localStorage.setItem('cafenet_use_proxy', 'true');
          localStorage.setItem('cafenet_proxy_format', 'path-appended');
          return false;
        }
      } catch (proxyErr) {
        console.warn("Proxy (Path-Appended Mode) attempt failed:", proxyErr);
      }
    }

    // If both direct and proxy failed, mark as blocked/offline to trigger mock fallbacks
    cachedIsBlocked = true;
    cachedUseProxy = false;
    localStorage.setItem('cafenet_backend_blocked', 'true');
    localStorage.setItem('cafenet_use_proxy', 'false');
    return true;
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
  const useProxy = localStorage.getItem('cafenet_use_proxy') === 'true';
  const isBlocked = localStorage.getItem('cafenet_backend_blocked') === 'true';
  const proxyFormat = localStorage.getItem('cafenet_proxy_format') || 'origin-replacement';
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const targetBase = getTargetBaseUrl();

  if (useProxy) {
    const proxyUrl = getProxyUrl();
    const cleanProxyUrl = proxyUrl.replace(/\/$/, '');
    
    if (proxyFormat === 'origin-replacement') {
      return `${cleanProxyUrl}${cleanPath}`;
    } else {
      const fullTarget = `${targetBase}${cleanPath}`;
      return `${cleanProxyUrl}/${fullTarget.replace(/^\/+/, '')}`;
    }
  }

  if (isBlocked) {
    throw new Error('CafenetAPI: Backend is currently offline/blocked. Directing to offline mock state.');
  }

  if (typeof window !== 'undefined' && (window.location.protocol === 'file:' || window.location.protocol === 'chrome-extension:')) {
    return `${targetBase}${cleanPath}`;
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
