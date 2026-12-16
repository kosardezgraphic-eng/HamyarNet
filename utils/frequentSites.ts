export interface FrequentSiteEntry {
  url: string;
  domain: string;
  title: string;
  visits: number;
  lastVisited: number;
}

const FREQUENT_SITES_KEY = 'hamyarnet_frequent_sites_v1';

const DEFAULT_FREQUENT_SITES: FrequentSiteEntry[] = [
  { url: 'https://www.digikala.com', domain: 'digikala.com', title: 'دیجی‌کالا', visits: 12, lastVisited: Date.now() - 1000 * 60 * 10 },
  { url: 'https://divar.ir', domain: 'divar.ir', title: 'دیوار', visits: 10, lastVisited: Date.now() - 1000 * 60 * 20 },
  { url: 'https://www.aparat.com', domain: 'aparat.com', title: 'آپارات', visits: 9, lastVisited: Date.now() - 1000 * 60 * 30 },
  { url: 'https://torob.com', domain: 'torob.com', title: 'ترب', visits: 8, lastVisited: Date.now() - 1000 * 60 * 40 },
  { url: 'https://snapp.ir', domain: 'snapp.ir', title: 'اسنپ', visits: 7, lastVisited: Date.now() - 1000 * 60 * 50 },
  { url: 'https://my.gov.ir', domain: 'my.gov.ir', title: 'دولت من', visits: 6, lastVisited: Date.now() - 1000 * 60 * 60 },
  { url: 'https://chatgpt.com', domain: 'chatgpt.com', title: 'ChatGPT', visits: 5, lastVisited: Date.now() - 1000 * 60 * 70 },
  { url: 'https://www.varzesh3.com', domain: 'varzesh3.com', title: 'ورزش سه', visits: 4, lastVisited: Date.now() - 1000 * 60 * 80 },
];

const extractDomain = (rawUrl: string): string => {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    return new URL(normalized).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return rawUrl.toLowerCase();
  }
};

export const getFrequentSites = (): FrequentSiteEntry[] => {
  try {
    const raw = localStorage.getItem(FREQUENT_SITES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return [...parsed].sort((a, b) => b.visits - a.visits || b.lastVisited - a.lastVisited);
      }
    }
  } catch {}
  return DEFAULT_FREQUENT_SITES;
};

export const trackSiteVisit = (title: string, rawUrl: string): FrequentSiteEntry[] => {
  if (!rawUrl || rawUrl.startsWith('#')) return getFrequentSites();
  const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  const domain = extractDomain(normalizedUrl);
  const cleanTitle = (title || domain).trim();

  const current = getFrequentSites();
  const idx = current.findIndex((item) => item.domain === domain);
  let next: FrequentSiteEntry[];

  if (idx >= 0) {
    next = current.map((item, i) =>
      i === idx
        ? {
            ...item,
            title: cleanTitle || item.title,
            url: normalizedUrl,
            visits: item.visits + 1,
            lastVisited: Date.now(),
          }
        : item
    );
  } else {
    next = [
      {
        url: normalizedUrl,
        domain,
        title: cleanTitle,
        visits: 1,
        lastVisited: Date.now(),
      },
      ...current,
    ];
  }

  const sorted = next.sort((a, b) => b.visits - a.visits || b.lastVisited - a.lastVisited).slice(0, 24);
  try {
    localStorage.setItem(FREQUENT_SITES_KEY, JSON.stringify(sorted));
    window.dispatchEvent(new CustomEvent('frequent_sites_updated'));
  } catch {}
  return sorted;
};

export const removeFrequentSite = (domain: string): FrequentSiteEntry[] => {
  const next = getFrequentSites().filter((item) => item.domain !== domain);
  try {
    localStorage.setItem(FREQUENT_SITES_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('frequent_sites_updated'));
  } catch {}
  return next;
};
