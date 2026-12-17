import React, { useEffect, useMemo, useState } from 'react';
import { getResilientApiUrl } from '../utils/resilientApi';

interface SiteFaviconProps {
  url?: string;
  title: string;
  customIcon?: string;
  className?: string;
  fallbackClassName?: string;
}

const isEmoji = (str: string) => /\p{Extended_Pictographic}/u.test(str) && str.length <= 8;

export const extractHostname = (rawUrl?: string): string => {
  if (!rawUrl) return '';
  try {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    return new URL(normalized).hostname.toLowerCase();
  } catch {
    return '';
  }
};

export const SiteFavicon: React.FC<SiteFaviconProps> = ({
  url,
  title,
  customIcon,
  className = 'w-9 h-9 rounded-xl object-contain',
  fallbackClassName = 'w-9 h-9 rounded-xl text-sm font-black text-white',
}) => {
  const hostname = useMemo(() => extractHostname(url), [url]);

  const candidates = useMemo(() => {
    if (!hostname) return [];
    const list: string[] = [];
    const isExtension =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'chrome-extension:' || window.location.protocol === 'file:');
    let isBlocked = false;
    try {
      isBlocked = localStorage.getItem('cafenet_backend_blocked') === 'true';
    } catch {}

    // 1. Use the backend favicon resolver only while the backend is known to be reachable.
    // getResilientApiUrl intentionally throws when the offline flag is set; never let
    // that escape useMemo and crash the SiteFavicon React component.
    if (!isBlocked) {
      try {
        list.push(getResilientApiUrl(`/api/favicon?domain=${encodeURIComponent(hostname)}`));
      } catch {
        // Continue with public favicon providers below.
      }
    }
    // 2. Direct standard site icon & Google/DuckDuckGo real site icon endpoints
    list.push(
      `https://${hostname}/apple-touch-icon.png`,
      `https://${hostname}/favicon.ico`,
      `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=128`,
      `https://icons.duckduckgo.com/ip3/${encodeURIComponent(hostname)}.ico`
    );
    return list;
  }, [hostname]);

  const [sourceIndex, setSourceIndex] = useState(0);
  const [exhausted, setExhausted] = useState(false);

  useEffect(() => {
    setSourceIndex(0);
    setExhausted(false);
  }, [hostname]);

  if (customIcon) {
    if (isEmoji(customIcon)) {
      return <span className="text-2xl leading-none select-none">{customIcon}</span>;
    }
    if (/^(data:image|https?:\/\/|\/|\.\/)/i.test(customIcon)) {
      return (
        <img
          src={customIcon}
          alt={title}
          referrerPolicy="no-referrer"
          className={className}
        />
      );
    }
  }

  const firstChar = (title || hostname || 'س').trim().charAt(0).toUpperCase();
  const activeSrc = candidates[sourceIndex];

  if (!hostname || exhausted || !activeSrc) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-indigo-500 to-violet-600 shadow-sm select-none shrink-0 ${fallbackClassName}`}
        aria-label={title}
      >
        <span>{firstChar}</span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={title}
      referrerPolicy="no-referrer"
      className={className}
      onLoad={(e) => {
        const img = e.currentTarget;
        // Skip blank/1x1 tracking pixels and move to next candidate
        if (img.naturalWidth > 0 && img.naturalWidth <= 2 && sourceIndex + 1 < candidates.length) {
          setSourceIndex((prev) => prev + 1);
        }
      }}
      onError={() => {
        if (sourceIndex + 1 < candidates.length) {
          setSourceIndex((prev) => prev + 1);
        } else {
          setExhausted(true);
        }
      }}
    />
  );
};

export default SiteFavicon;
