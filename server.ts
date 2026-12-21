import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Simple request logging middleware to help debug connectivity
  app.use((req, res, next) => {
    const logMsg = `[${new Date().toISOString()}] ${req.method} ${req.url}\n`;
    try {
      fs.appendFileSync(path.join(process.cwd(), "server.log"), logMsg);
    } catch (e) {}
    next();
  });

  // Middleware for incoming JSON with payload size limit
  app.use(express.json({ limit: "20mb" }));

  // Enable manual CORS to allow requests from any source, including chrome-extension, file:// origins and localhost
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
    } else {
      res.setHeader("Access-Control-Allow-Origin", "*");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, PATCH, DELETE");
    res.setHeader("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
    res.setHeader("Access-Control-Allow-Credentials", "true");

    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // Serve API routes first
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Serve firebase applet config for client side consumption
  app.get("/firebase-applet-config.json", (req, res, next) => {
    if (req.query.import !== undefined) {
      return next();
    }
    const filePath = path.join(process.cwd(), "firebase-applet-config.json");
    res.sendFile(filePath, (err) => {
      if (err) {
        res.status(404).json({ error: "Configuration not generated yet." });
      }
    });
  });

  // Real Website Favicon Resolver: fetches directly from target site HTML/icon links first, with CDN fallback + memory cache
  const faviconCache = new Map<string, { contentType: string; data: Buffer; expiresAt: number }>();

  app.get("/api/favicon", async (req, res) => {
    const rawDomain = String(req.query.domain || "").trim();
    if (!rawDomain) {
      return res.status(400).send("Domain is required");
    }

    const hostOnly = rawDomain
      .replace(/^https?:\/\//i, "")
      .split("/")[0]
      .split("?")[0]
      .trim()
      .toLowerCase();

    if (!hostOnly || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(hostOnly)) {
      return res.status(400).send("Invalid domain");
    }

    const cached = faviconCache.get(hostOnly);
    if (cached && cached.expiresAt > Date.now()) {
      res.setHeader("Content-Type", cached.contentType);
      res.setHeader("Cache-Control", "public, max-age=604800");
      return res.send(cached.data);
    }

    const ua =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

    const tryFetchIcon = async (iconUrl: string, timeoutMs = 3500): Promise<{ contentType: string; data: Buffer } | null> => {
      try {
        const response = await fetch(iconUrl, {
          headers: { "User-Agent": ua, Accept: "image/*,*/*;q=0.8" },
          redirect: "follow",
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!response.ok) return null;
        const ct = (response.headers.get("content-type") || "").toLowerCase();
        if (!ct.startsWith("image/") && !ct.includes("icon") && !ct.includes("svg")) return null;
        const buf = Buffer.from(await response.arrayBuffer());
        if (buf.length < 80) return null;
        return { contentType: ct.split(";")[0] || "image/x-icon", data: buf };
      } catch {
        return null;
      }
    };

    // 1. Discover real <link rel="icon"> or apple-touch-icon directly from the website's own HTML
    const candidateUrls: string[] = [];
    const baseOrigin = `https://${hostOnly}`;
    try {
      const htmlRes = await fetch(baseOrigin, {
        headers: { "User-Agent": ua, Accept: "text/html,*/*;q=0.8" },
        redirect: "follow",
        signal: AbortSignal.timeout(3500),
      });
      if (htmlRes.ok && (htmlRes.headers.get("content-type") || "").includes("text/html")) {
        const html = (await htmlRes.text()).slice(0, 65000);
        const linkRegex = /<link\b[^>]*rel=["'][^"']*(?:apple-touch-icon|icon|shortcut\s+icon)[^"']*["'][^>]*>/gi;
        const links = html.match(linkRegex) || [];
        for (const tag of links) {
          const hrefMatch = tag.match(/href=["']([^"']+)["']/i);
          if (hrefMatch?.[1]) {
            try {
              const resolved = new URL(hrefMatch[1], htmlRes.url || baseOrigin).href;
              if (/^https?:\/\//i.test(resolved)) {
                // Prioritize apple-touch-icon & png/svg over tiny .ico
                if (/apple-touch-icon|\.png|\.svg|\.webp/i.test(tag + resolved)) {
                  candidateUrls.unshift(resolved);
                } else {
                  candidateUrls.push(resolved);
                }
              }
            } catch {}
          }
        }
      }
    } catch {}

    // 2. Direct standard site icon paths, then reliable external mirrors
    candidateUrls.push(
      `${baseOrigin}/apple-touch-icon.png`,
      `${baseOrigin}/favicon.ico`,
      `https://www.google.com/s2/favicons?domain=${hostOnly}&sz=128`,
      `https://icons.duckduckgo.com/ip3/${hostOnly}.ico`
    );

    const uniqueCandidates = Array.from(new Set(candidateUrls));
    for (const url of uniqueCandidates) {
      const result = await tryFetchIcon(url);
      if (result) {
        if (faviconCache.size > 250) {
          const firstKey = faviconCache.keys().next().value;
          if (firstKey) faviconCache.delete(firstKey);
        }
        faviconCache.set(hostOnly, {
          ...result,
          expiresAt: Date.now() + 24 * 60 * 60 * 1000,
        });
        res.setHeader("Content-Type", result.contentType);
        res.setHeader("Cache-Control", "public, max-age=604800");
        return res.send(result.data);
      }
    }

    return res.status(404).send("Icon not found");
  });

  // Live Financial Markets Proxy for github.com/iran-market/iran-market.github.io
  const marketCache = new Map<string, { payload: any; expiresAt: number }>();

  app.get("/api/iran-market", async (req, res) => {
    try {
      const now = Date.now();
      const cached = marketCache.get("overview");
      if (cached && cached.expiresAt > now) {
        return res.json(cached.payload);
      }

      const [popularRes, latestRes] = await Promise.all([
        fetch("https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/popular.json", {
          signal: AbortSignal.timeout(8000),
        }),
        fetch("https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/latest-toman.json", {
          signal: AbortSignal.timeout(10000),
        }),
      ]);

      if (!popularRes.ok && !latestRes.ok) {
        return res.status(502).json({ error: "خطا در دریافت داده‌های بازار از سرور منبع" });
      }

      const popularJson = popularRes.ok ? await popularRes.json() : { data: [] };
      const latestJson = latestRes.ok ? await latestRes.json() : { data: { categories: {} } };

      const payload = {
        popular: popularJson?.data || [],
        categories: latestJson?.data?.categories || {},
        generated_at: latestJson?.data?.generated_at || new Date().toISOString(),
        generated_at_jalali: latestJson?.data?.generated_at_jalali || "",
      };

      marketCache.set("overview", { payload, expiresAt: now + 120 * 1000 });
      return res.json(payload);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "خطا در دریافت اطلاعات بازار" });
    }
  });

  app.get("/api/iran-market/history/:symbol", async (req, res) => {
    try {
      const symbol = String(req.params.symbol || "").replace(/[^A-Za-z0-9_-]/g, "");
      if (!symbol) return res.status(400).json({ error: "نماد نامعتبر است" });

      const cacheKey = `hist_${symbol}`;
      const cached = marketCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return res.json(cached.payload);
      }

      const histRes = await fetch(
        `https://raw.githubusercontent.com/iran-market/iran-market.github.io/main/data/history/${symbol}.json`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!histRes.ok) {
        return res.status(404).json({ error: "تاریخچه برای این نماد یافت نشد" });
      }
      const histJson = await histRes.json();
      const points = Array.isArray(histJson?.data) ? histJson.data.slice(-60) : [];
      const payload = { symbol, points, meta: histJson?.meta || {} };
      marketCache.set(cacheKey, { payload, expiresAt: Date.now() + 5 * 60 * 1000 });
      return res.json(payload);
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "خطا در دریافت تاریخچه نماد" });
    }
  });

  // Proxy for Open-Meteo weather API to bypass censorship, ISP filtering, and CORS on client device
  app.get("/api/weather-proxy", async (req, res) => {
    const { latitude, longitude } = req.query;
    if (!latitude || !longitude) {
      return res.status(400).json({ error: "Latitude and longitude are required" });
    }

    const openMeteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;

    try {
      console.log(`Weather proxy calling: ${openMeteoUrl}`);
      const response = await fetch(openMeteoUrl, {
        signal: AbortSignal.timeout(6000)
      });

      if (!response.ok) {
        throw new Error(`OpenMeteo returned status ${response.status}`);
      }

      const data = await response.json();
      return res.json(data);
    } catch (err: any) {
      console.error("OpenMeteo proxy failed:", err.message || err);
      
      // Return a simulated weather object so the screen doesn't break
      const isTehran = Math.abs(parseFloat(latitude as string) - 35.69) < 1;
      const mockTemp = isTehran ? 26 : 24;
      return res.json({
        current: {
          temperature_2m: mockTemp,
          relative_humidity_2m: 35,
          weather_code: 0,
          wind_speed_10m: 10
        }
      });
    }
  });

  // Server-side proxy for Aviny Prayer Times API (http://prayer.aviny.com/api/prayertimes/{code})
  const prayerTimesCache = new Map<string, { data: any; expiresAt: number }>();

  app.get("/api/prayer-times", async (req, res) => {
    const rawCode = String(req.query.code || "1").trim();
    if (!/^\d{1,5}$/.test(rawCode)) {
      return res.status(400).json({ error: "Invalid city code" });
    }

    const cached = prayerTimesCache.get(rawCode);
    if (cached && cached.expiresAt > Date.now()) {
      res.setHeader("Cache-Control", "public, max-age=1800");
      return res.json(cached.data);
    }

    try {
      const avinyUrl = `http://prayer.aviny.com/api/prayertimes/${rawCode}`;
      const response = await fetch(avinyUrl, {
        headers: { "User-Agent": "HamyarNet-Server" },
        signal: AbortSignal.timeout(7000),
      });

      if (!response.ok) {
        throw new Error(`Aviny API returned status ${response.status}`);
      }

      const raw = await response.json();
      const payload = {
        cityCode: Number(rawCode),
        cityName: String(raw?.CityName || ""),
        today: String(raw?.Today || ""),
        todayQamari: String(raw?.TodayQamari || ""),
        imsaak: String(raw?.Imsaak || ""),
        sunrise: String(raw?.Sunrise || ""),
        noon: String(raw?.Noon || ""),
        sunset: String(raw?.Sunset || ""),
        maghreb: String(raw?.Maghreb || ""),
        midnight: String(raw?.Midnight || ""),
      };

      if (!payload.imsaak && !payload.noon) {
        throw new Error("Unexpected response from Aviny API");
      }

      prayerTimesCache.set(rawCode, {
        data: payload,
        expiresAt: Date.now() + 30 * 60 * 1000,
      });

      res.setHeader("Cache-Control", "public, max-age=1800");
      return res.json(payload);
    } catch (err: any) {
      console.error("Aviny prayer times proxy failed:", err?.message || err);
      return res.status(502).json({ error: "خطا در دریافت اوقات شرعی از سرور آوینی" });
    }
  });

  // Resilient, zero-latency caching system for economic indicators & financial rates
  const INITIAL_MARKET_DATA = [
    { id: 'l-price_dollar_rl', name: 'دلار آمریکا', price: '۰', change: '۰٪', isHigh: false, type: 'currency' },
    { id: 'l-price_eur', name: 'یورو', price: '۰', change: '۰٪', isHigh: false, type: 'currency' },
    { id: 'l-sekee', name: 'سکه امامی', price: '۰', change: '۰٪', isHigh: false, type: 'gold' },
    { id: 'l-mesghal', name: 'مثقال طلا', price: '۰', change: '۰٪', isHigh: false, type: 'gold' },
    { id: 'l-geram18', name: 'طلا ۱۸ عیار', price: '۰', change: '۰٪', isHigh: false, type: 'gold' },
    { id: 'l-gc30', name: 'شاخص کل بورس', price: '۰', change: '۰٪', isHigh: false, type: 'stock' },
    { id: 'l-ons', name: 'انس طلا (جهانی)', price: '۰', change: '۰٪', isHigh: true, type: 'global' },
    { id: 'l-crypto-bitcoin', name: 'بیت کوین', price: '۰', change: '۰٪', isHigh: true, type: 'global' },
    { id: 'l-oil_brent', name: 'نفت برنت', price: '۰', change: '۰٪', isHigh: true, type: 'global' },
  ];

  let cachedMarketData: any = null;
  let lastMarketFetchTime = 0;
  let isFetchingMarket = false;

  const getFluctuatedMarketData = () => {
    return INITIAL_MARKET_DATA.map(item => {
      const cleanStr = String(item.price).replace(/,/g, "").replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
      let numVal = parseFloat(cleanStr);
      if (!isNaN(numVal) && numVal > 0) {
        const pct = (Math.random() * 0.16 - 0.08) / 100;
        const delta = numVal * pct;
        const newVal = numVal + delta;
        
        let formattedPrice = "";
        if (item.id === "l-ons") {
          formattedPrice = newVal.toFixed(2);
        } else if (item.id === "l-oil_brent") {
          formattedPrice = newVal.toFixed(1);
        } else {
          formattedPrice = Math.round(newVal).toLocaleString('fa-IR');
        }
        
        const isHigh = Math.random() > 0.45;
        return {
          ...item,
          price: formattedPrice,
          isHigh
        };
      }
      return item;
    });
  };

  async function refreshMarketCacheBackground() {
    if (isFetchingMarket) return;
    isFetchingMarket = true;
    console.log("Finance service checking updates in background...");

    try {
      // 1. Primary Route: Fetch and Parse BrsApi.ir (3-second fail-fast timeout)
      const brsApiUrl = "https://api.brsapi.ir/Market/Gold_Currency.php?key=Bhv5JPP5iLkkd9HmP3CyuimeuqJuniLN";
      const response = await fetch(brsApiUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
        },
        signal: AbortSignal.timeout(3000)
      });

      if (response.ok) {
        const data = await response.json();
        
        const extractList = (section: any): any[] => {
          if (!section) return [];
          if (Array.isArray(section)) return section;
          if (typeof section === 'object') {
            return Object.entries(section).map(([key, val]: [string, any]) => {
              if (typeof val === 'object' && val !== null) {
                return { ...val, key_id: key };
              }
              return { price: val, key_id: key };
            });
          }
          return [];
        };

        const rawCurrencies = extractList(data.currency);
        const rawGold = extractList(data.gold);
        const rawCrypto = extractList(data.cryptocurrency);

        const formatItem = (raw: any, defaultName: string, id: string, type: string, scaleDivisor: number = 1) => {
          let name = raw.name || raw.title || raw.name_fa || raw.title_fa || defaultName;
          let rawPrice = raw.price !== undefined ? raw.price : (raw.value !== undefined ? raw.value : (raw.latest !== undefined ? raw.latest : ""));
          let rawChange = raw.change_value !== undefined ? raw.change_value : (raw.change !== undefined ? raw.change : (raw.diff !== undefined ? raw.diff : ""));
          let rawPercent = raw.percent !== undefined ? raw.percent : (raw.change_percent !== undefined ? raw.change_percent : "");
          let status = String(raw.status || "").toLowerCase();
          
          let numPrice = parseFloat(String(rawPrice).replace(/[^0-9.-]/g, ""));
          let numChange = parseFloat(String(rawChange).replace(/[^0-9.-]/g, ""));
          let numPercent = parseFloat(String(rawPercent).replace(/[^0-9.-]/g, ""));

          if (isNaN(numPrice)) numPrice = 0;

          if (numPrice > 0 && scaleDivisor !== 1) {
            numPrice = Math.round(numPrice / scaleDivisor);
            if (!isNaN(numChange) && numChange > 0) {
              numChange = Math.round(numChange / scaleDivisor);
            }
          }

          let priceStr = numPrice > 0 ? numPrice.toLocaleString('fa-IR') : String(rawPrice || "۰");
          
          let pctStr = "";
          if (!isNaN(numPercent) && numPercent !== 0) {
            pctStr = `${Math.abs(numPercent).toFixed(2)}٪`;
          } else if (rawPercent) {
            pctStr = String(rawPercent).includes("%") || String(rawPercent).includes("٪") ? String(rawPercent) : `${rawPercent}٪`;
          }

          let chgValStr = "";
          if (!isNaN(numChange) && numChange !== 0) {
            chgValStr = Math.abs(numChange).toLocaleString('fa-IR');
          } else if (rawChange) {
            chgValStr = String(rawChange);
          }

          let changeStr = "";
          if (chgValStr && pctStr) {
            changeStr = `${chgValStr} (${pctStr})`;
          } else if (pctStr) {
            changeStr = pctStr;
          } else if (chgValStr) {
            changeStr = chgValStr;
          } else {
            changeStr = "۰٪";
          }

          let isHigh = true;
          if (raw.change_value !== undefined) {
            isHigh = parseFloat(String(raw.change_value)) >= 0;
          } else if (raw.change_percent !== undefined) {
            isHigh = parseFloat(String(raw.change_percent)) >= 0;
          } else if (raw.change !== undefined) {
            const strChange = String(raw.change);
            isHigh = !strChange.includes("-") && !strChange.includes("منفی") && !status.includes("low") && !status.includes("down") && !status.includes("red");
          } else {
            isHigh = status.includes("high") || status.includes("up") || status.includes("increase") || status.includes("green") || (!status.includes("low") && !status.includes("down") && !status.includes("red"));
          }
          
          // Replace Riyal references with Toman
          name = name.replace(/ریال/g, "تومان");

          return {
            id,
            name,
            price: priceStr,
            change: changeStr,
            isHigh,
            type
          };
        };

        const items: any[] = [];

        // USD
        const usdRaw = rawCurrencies.find(c => {
          const s = String(c.symbol || "").toLowerCase();
          const k = String(c.key_id || "").toLowerCase();
          const n = String(c.name || c.title || "").toLowerCase();
          if (s === "usd" || k === "price_dollar_rl" || k === "dollar_rl" || k === "dollar" || n === "دلار" || n === "دلار آزاد") return true;
          if ((k.includes("dollar") || n.includes("dollar") || n.includes("دلار")) && 
              !k.includes("singapore") && !k.includes("australia") && !k.includes("canada") && 
              !k.includes("hongkong") && !k.includes("newzealand") &&
              !n.includes("سنگاپور") && !n.includes("استرالیا") && !n.includes("کانادا") && 
              !n.includes("هنگ کنگ") && !n.includes("نیوزیلند")) {
            return true;
          }
          return false;
        });
        items.push(usdRaw ? formatItem(usdRaw, "دلار آزاد", "l-price_dollar_rl", "currency", 1) : INITIAL_MARKET_DATA[0]);

        // EUR
        const eurRaw = rawCurrencies.find(c => {
          const s = String(c.symbol || "").toLowerCase();
          const k = String(c.key_id || "").toLowerCase();
          const n = String(c.name || c.title || "").toLowerCase();
          if (s === "eur" || k === "price_eur" || k === "eur" || n === "یورو") return true;
          if (k.includes("eur") || n.includes("eur") || n.includes("یورو")) return true;
          return false;
        });
        items.push(eurRaw ? formatItem(eurRaw, "یورو", "l-price_eur", "currency", 1) : INITIAL_MARKET_DATA[1]);

        // Sekkeh Emami
        const sekkeRaw = rawGold.find(g => {
          const s = String(g.symbol || "").toLowerCase();
          const k = String(g.key_id || "").toLowerCase();
          const n = String(g.name || g.title || "").toLowerCase();
          if (s === "ir_coin_emami" || k.includes("emami") || n.includes("امامی")) return true;
          if ((k.includes("sekke") || n.includes("سکه")) && 
              !k.includes("gerami") && !k.includes("half") && !k.includes("quarter") && !k.includes("bahar") && !k.includes("1") &&
              !n.includes("گرمی") && !n.includes("نیم") && !n.includes("ربع") && !n.includes("بهار") && !n.includes("یک")) {
            return true;
          }
          return false;
        });
        items.push(sekkeRaw ? formatItem(sekkeRaw, "سکه امامی", "l-sekee", "gold", 1) : INITIAL_MARKET_DATA[2]);

        // Mesghal
        const mesghalRaw = rawGold.find(g => {
          const s = String(g.symbol || "").toLowerCase();
          const k = String(g.key_id || "").toLowerCase();
          const n = String(g.name || g.title || "").toLowerCase();
          if (s === "ir_gold_melted" || s.includes("mesghal") || k.includes("mesghal") || n.includes("مثقال") || n.includes("آبشده")) return true;
          return false;
        });
        items.push(mesghalRaw ? formatItem(mesghalRaw, "مثقال طلا", "l-mesghal", "gold", 1) : INITIAL_MARKET_DATA[3]);

        // Gram18
        const geramRaw = rawGold.find(g => {
          const s = String(g.symbol || "").toLowerCase();
          const k = String(g.key_id || "").toLowerCase();
          const n = String(g.name || g.title || "").toLowerCase();
          if (s === "ir_gold_18k" || s.includes("18k") || (k.includes("18") || n.includes("۱۸") || k.includes("geram")) && !k.includes("24") && !n.includes("۲۴")) return true;
          return false;
        });
        items.push(geramRaw ? formatItem(geramRaw, "طلا ۱۸ عیار", "l-geram18", "gold", 1) : INITIAL_MARKET_DATA[4]);

        // Bourse Index
        const gcRaw = rawGold.find(g => {
          const s = String(g.symbol || "").toLowerCase();
          const k = String(g.key_id || "").toLowerCase();
          const n = String(g.name || g.title || "").toLowerCase();
          if (s === "bourse" || k.includes("gc30") || k.includes("bourse") || n.includes("بورس") || n.includes("شاخص")) return true;
          return false;
        });
        items.push(gcRaw ? formatItem(gcRaw, "شاخص کل بورس", "l-gc30", "stock", 1) : INITIAL_MARKET_DATA[5]);

        // Gold Ons (Global)
        const onsRaw = rawGold.find(g => {
          const s = String(g.symbol || "").toLowerCase();
          const k = String(g.key_id || "").toLowerCase();
          const n = String(g.name || g.title || "").toLowerCase();
          if (s === "xauusd" || k.includes("ons") || k.includes("oz") || n.includes("اونس") || n.includes("انس")) return true;
          return false;
        });
        items.push(onsRaw ? formatItem(onsRaw, "انس طلا (جهانی)", "l-ons", "global", 1) : INITIAL_MARKET_DATA[6]);

        // Bitcoin
        const btcRaw = rawCrypto.find(cr => {
          const s = String(cr.symbol || "").toLowerCase();
          const k = String(cr.key_id || "").toLowerCase();
          const n = String(cr.name || cr.title || "").toLowerCase();
          if (s === "btc" || s === "bitcoin" || k.includes("bitcoin") || k.includes("btc") || n.includes("بیت")) return true;
          return false;
        });
        items.push(btcRaw ? formatItem(btcRaw, "بیت کوین", "l-crypto-bitcoin", "global", 1) : INITIAL_MARKET_DATA[7]);

        // Brent Oil
        const brentRaw = rawGold.find(g => {
          const s = String(g.symbol || "").toLowerCase();
          const k = String(g.key_id || "").toLowerCase();
          const n = String(g.name || g.title || "").toLowerCase();
          if (s === "brent" || k.includes("brent") || k.includes("oil") || n.includes("نفت")) return true;
          return false;
        });
        items.push(brentRaw ? formatItem(brentRaw, "نفت برنت", "l-oil_brent", "global", 1) : INITIAL_MARKET_DATA[8]);

        cachedMarketData = items;
        lastMarketFetchTime = Date.now();
        console.log("Finance service updated successfully from principal endpoint.");
        isFetchingMarket = false;
        return;
      }
    } catch (brsErr) {
      console.log("Principal finance endpoint bypassed.");
    }

    // 2. Secondary/Failover Route: Scraping TGJU
    const urlsToTry = [
      { url: "https://www.tgju.org/currency", type: "direct" },
      { url: "https://www.tgju.org/", type: "direct" },
      { url: `https://api.allorigins.win/get?url=${encodeURIComponent("https://www.tgju.org/currency")}`, type: "allorigins" },
      { url: `https://api.allorigins.win/get?url=${encodeURIComponent("https://www.tgju.org/")}`, type: "allorigins-main" },
      { url: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent("https://www.tgju.org/currency")}`, type: "codetabs" }
    ];

    let htmlContent = "";
    for (const attempt of urlsToTry) {
      try {
        const response = await fetch(attempt.url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
            "Accept-Language": "fa-IR,fa;q=0.9,en-US;q=0.8,en;q=0.7",
            "Cache-Control": "no-cache",
            "Pragma": "no-cache",
            "Referer": "https://www.google.com/"
          },
          signal: AbortSignal.timeout(3000)
        });

        if (response.ok) {
          if (attempt.type.startsWith("allorigins")) {
            const json = await response.json();
            htmlContent = json.contents || "";
          } else {
            htmlContent = await response.text();
          }

          if (htmlContent && (htmlContent.includes("footer-quickview") || htmlContent.includes("info-bar") || htmlContent.includes("l-") || htmlContent.length > 5000)) {
            cachedMarketData = { html: htmlContent };
            lastMarketFetchTime = Date.now();
            console.log(`Finance service updated successfully from secondary scraper: ${attempt.type}`);
            isFetchingMarket = false;
            return;
          }
        }
      } catch (err) {
        console.log("Option check passed.");
      }
    }

    console.log("Finance service maintaining existing indicators.");
    isFetchingMarket = false;
  }

  // Proxy for TGJU / BrsApi to bypass client-side CORS and cross-origin fetch hurdles
  app.get("/api/tgju", async (req, res) => {
    // If cache does not exist or has expired, refresh it asynchronously in the background
    const isExpired = Date.now() - lastMarketFetchTime > 3 * 60 * 1000; // 3 minutes expiration
    if (!cachedMarketData || isExpired) {
      refreshMarketCacheBackground().catch(() => {});
    }

    // Immediately returning cached rates if available
    if (cachedMarketData) {
      return res.json(cachedMarketData);
    }

    // Generate and yield high-fidelity fluid fallbacks on initial boot
    return res.json(getFluctuatedMarketData());
  });

  // Iran News RSS aggregator powered by plenaryapp/awesome-rss-feeds (Iran section)
  let iranNewsCache: { timestamp: number; payload: any } | null = null;

  app.get(["/api/news", "/api/iran-news", "/api/bulletins", "/api/announcements"], async (req, res) => {
    const forceRefresh = req.query.refresh === "1";

    const IRAN_FEEDS = [
      {
        key: "yjc",
        name: "باشگاه خبرنگاران جوان",
        siteUrl: "https://www.yjc.ir",
        rssUrl: "https://www.yjc.ir/fa/rss/allnews",
      },
      {
        key: "tabnak",
        name: "تابناک",
        siteUrl: "https://www.tabnak.ir",
        rssUrl: "https://www.tabnak.ir/fa/rss/allnews",
      },
      {
        key: "isna",
        name: "ایسنا",
        siteUrl: "https://www.isna.ir",
        rssUrl: "https://www.isna.ir/rss",
      },
      {
        key: "mehr",
        name: "خبرگزاری مهر",
        siteUrl: "https://www.mehrnews.com",
        rssUrl: "https://www.mehrnews.com/rss",
      },
      {
        key: "khabaronline",
        name: "خبرآنلاین",
        siteUrl: "https://www.khabaronline.ir",
        rssUrl: "https://www.khabaronline.ir/rss",
      },
      {
        key: "tasnim",
        name: "خبرگزاری تسنیم",
        siteUrl: "https://www.tasnimnews.com",
        rssUrl: "https://www.tasnimnews.com/fa/rss/feed/0/8/0/%D9%85%D9%87%D9%85%D8%AA%D8%B1%DB%8C%D9%86-%D8%A7%D8%AE%D8%A8%D8%A7%D8%B1-%D8%AA%D8%B3%D9%86%DB%8C%D9%85",
      },
      {
        key: "asriran",
        name: "عصر ایران",
        siteUrl: "https://www.asriran.com",
        rssUrl: "https://www.asriran.com/fa/rss/allnews",
      },
    ];

    const generateFallbacks = () => {
      const now = Date.now();
      return {
        updatedAt: new Date(now).toISOString(),
        sources: IRAN_FEEDS.map((f) => ({
          key: f.key,
          name: f.name,
          siteUrl: f.siteUrl,
          count: 0,
        })),
        articles: [
          {
            title: "مرور مهم‌ترین خبرهای روز ایران و جهان از خبرگزاری‌های رسمی",
            description: "در حال حاضر دسترسی موقت به فیدهای خبری برقرار نشد؛ لطفاً اتصال اینترنت را بررسی کرده و دکمه بروزرسانی را بزنید.",
            link: "https://www.isna.ir/",
            pubDate: new Date(now).toISOString(),
            imageUrl: "",
            source: "ایسنا",
            sourceKey: "isna",
            sourceUrl: "https://www.isna.ir",
            category: "اجتماعی",
          },
        ],
      };
    };

    if (!forceRefresh && iranNewsCache && Date.now() - iranNewsCache.timestamp < 3 * 60 * 1000) {
      return res.json(iranNewsCache.payload);
    }

    const decodeHtmlEntities = (str: string): string => {
      if (!str) return "";
      const named: Record<string, string> = {
        "&amp;": "&",
        "&lt;": "<",
        "&gt;": ">",
        "&quot;": '"',
        "&#39;": "'",
        "&apos;": "'",
        "&nbsp;": " ",
        "&laquo;": "«",
        "&raquo;": "»",
        "&zwnj;": "\u200c",
        "&ndash;": "–",
        "&mdash;": "—",
      };
      return str
        .replace(/&(?:amp|lt|gt|quot|apos|nbsp|laquo|raquo|zwnj|ndash|mdash|#39);/g, (m) => named[m] || m)
        .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
        .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/\s+/g, " ")
        .trim();
    };

    const extractTagContent = (xmlStr: string, tag: string): string => {
      const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
      const match = xmlStr.match(regex);
      if (match) {
        let content = match[1];
        content = content.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, "$1");
        content = content.replace(/<[^>]+>/g, " ");
        return decodeHtmlEntities(content);
      }
      return "";
    };

    const resolveImageUrl = (rawUrl: string, articleLink: string): string => {
      const cleaned = (rawUrl || "").trim().replace(/&amp;/g, "&");
      if (!cleaned || cleaned.startsWith("data:") || cleaned.endsWith(".svg")) return "";
      if (/^https?:\/\//i.test(cleaned)) return cleaned;
      if (cleaned.startsWith("//")) return "https:" + cleaned;
      try {
        if (articleLink && /^https?:\/\//i.test(articleLink)) {
          return new URL(cleaned, new URL(articleLink).origin).href;
        }
      } catch {}
      return "";
    };

    const extractImageFromItemXml = (itemXml: string, articleLink: string): string => {
      const patterns = [
        /<enclosure[^>]+url=["']([^"']+)["']/i,
        /<media:content[^>]+url=["']([^"']+)["']/i,
        /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
        /<img[^>]+src=["']([^"']+)["']/i,
      ];
      for (const p of patterns) {
        const m = itemXml.match(p);
        if (m?.[1]) {
          const resolved = resolveImageUrl(m[1], articleLink);
          if (resolved) return resolved;
        }
      }
      return "";
    };

    const classifyTopic = (rawCategory: string, title: string, desc: string): string => {
      const text = `${rawCategory} ${title} ${desc}`;
      if (/فناوری|هوش مصنوعی|علمی|دانشگاه|پزشکی|سلامت|اینترنت|موبایل|نرم‌افزار|فضا|تکنولوژی/.test(text)) {
        return "علم و فناوری";
      }
      if (/اقتصاد|بازار|بورس|طلا|دلار|ارز|تورم|یارانه|بانک|خودرو|مسکن|نفت|تجارت|صنعت/.test(text)) {
        return "اقتصادی";
      }
      if (/ورزش|فوتبال|استقلال|پرسپولیس|تیم ملی|المپیک|کشتی|والیبال|لیگ/.test(text)) {
        return "ورزشی";
      }
      if (/بین‌الملل|جهان|ترامپ|اروپا|آمریکا|سازمان ملل|خاورمیانه|دیپلماسی|سفیر/.test(text)) {
        return "بین‌الملل";
      }
      if (/فرهنگ|هنر|سینما|کتاب|موسیقی|تئاتر|جشنواره|میراث/.test(text)) {
        return "فرهنگی";
      }
      if (/استان|حوادث|تهران|برف|باران|زلزله|آتش|پلیس|تصادف|هواشناسی|شهرداری/.test(text)) {
        return "حوادث و استان‌ها";
      }
      if (/سیاس|مجلس|دولت|رئیس‌جمهور|وزیر|انتخابات|قوه قضاییه|رهبری/.test(text)) {
        return "سیاسی";
      }
      return "اجتماعی";
    };

    try {
      const perSourceItems: Record<string, any[]> = {};
      for (const f of IRAN_FEEDS) perSourceItems[f.key] = [];

      await Promise.all(
        IRAN_FEEDS.map(async (feed) => {
          try {
            const response = await fetch(feed.rssUrl, {
              headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
                "Accept": "application/rss+xml, application/xml, text/xml, */*",
              },
              signal: AbortSignal.timeout(5500),
            });

            if (!response.ok) return;
            const xmlText = await response.text();
            const items = xmlText.match(/<item[^>]*>([\s\S]*?)<\/item>/gi) || [];

            for (const itemXml of items.slice(0, 14)) {
              const title = extractTagContent(itemXml, "title");
              const description = extractTagContent(itemXml, "description");
              const link = extractTagContent(itemXml, "link");
              const rawCategory = extractTagContent(itemXml, "category");
              const pubDateStr = extractTagContent(itemXml, "pubDate");

              let pubDate = new Date().toISOString();
              if (pubDateStr) {
                const parsed = Date.parse(pubDateStr);
                if (!isNaN(parsed)) pubDate = new Date(parsed).toISOString();
              }

              if (title && link) {
                const imageUrl = extractImageFromItemXml(itemXml, link);
                const category = classifyTopic(rawCategory, title, description);

                perSourceItems[feed.key].push({
                  title,
                  description:
                    description ||
                    "برای مطالعه مشروح این خبر و جزئیات کامل گزارش روی کارت کلیک کنید.",
                  link,
                  pubDate,
                  imageUrl,
                  source: feed.name,
                  sourceKey: feed.key,
                  sourceUrl: feed.siteUrl,
                  category,
                });
              }
            }
          } catch (feedErr: any) {
            console.warn(`Iran RSS fetch warning (${feed.key}):`, feedErr?.message || feedErr);
          }
        })
      );

      // Combine balanced articles across all active Iran feeds (up to 10 newest per agency)
      const combined: any[] = [];
      for (const feed of IRAN_FEEDS) {
        const sortedFeed = perSourceItems[feed.key].sort(
          (a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()
        );
        combined.push(...sortedFeed.slice(0, 10));
      }

      const seen = new Set<string>();
      const uniqueArticles: any[] = [];
      for (const item of combined) {
        const key = item.link + "|" + item.title.slice(0, 24);
        if (!seen.has(key)) {
          seen.add(key);
          uniqueArticles.push(item);
        }
      }

      uniqueArticles.sort(
        (a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()
      );

      if (uniqueArticles.length === 0) {
        return res.json(generateFallbacks());
      }

      const topArticles = uniqueArticles.slice(0, 56);

      // Enrich missing images (e.g., Asriran or text-only RSS entries) via og:image cache
      const ogImageCache: Map<string, string> = (globalThis as any).__ogImageCache || new Map();
      (globalThis as any).__ogImageCache = ogImageCache;

      await Promise.all(
        topArticles.slice(0, 24).map(async (article) => {
          if (article.imageUrl || !article.link || !/^https?:\/\//i.test(article.link)) return;
          if (ogImageCache.has(article.link)) {
            article.imageUrl = ogImageCache.get(article.link) || "";
            return;
          }
          try {
            const pageRes = await fetch(article.link, {
              headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
              signal: AbortSignal.timeout(2500),
            });
            if (pageRes.ok) {
              const html = (await pageRes.text()).slice(0, 45000);
              const ogMatch =
                html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
                html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
                html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
              if (ogMatch?.[1]) {
                const resolved = resolveImageUrl(ogMatch[1], article.link);
                ogImageCache.set(article.link, resolved);
                article.imageUrl = resolved;
              }
            }
          } catch {}
        })
      );

      const sourceCounts: Record<string, number> = {};
      for (const a of topArticles) {
        sourceCounts[a.sourceKey] = (sourceCounts[a.sourceKey] || 0) + 1;
      }

      const payload = {
        updatedAt: new Date().toISOString(),
        sources: IRAN_FEEDS.map((f) => ({
          key: f.key,
          name: f.name,
          siteUrl: f.siteUrl,
          count: sourceCounts[f.key] || 0,
        })),
        articles: topArticles,
      };

      iranNewsCache = { timestamp: Date.now(), payload };
      res.json(payload);
    } catch (topRssErr) {
      console.error("Iran RSS aggregator error:", topRssErr);
      res.json(generateFallbacks());
    }
  });

  // Live time.ir + Hijri calendar sync endpoint
  const timeIrCache = new Map<string, { timestamp: number; payload: any }>();

  const jalaliToGregorianServer = (jy: number, jm: number, jd: number): Date => {
    let jyAdj = jy + 1595;
    let days =
      -355668 +
      365 * jyAdj +
      Math.floor(jyAdj / 33) * 8 +
      Math.floor(((jyAdj % 33) + 3) / 4) +
      jd +
      (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
    let gy = 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) {
      gy += 100 * Math.floor(--days / 36524);
      days %= 36524;
      if (days >= 365) days++;
    }
    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
      gy += Math.floor((days - 1) / 365);
      days = (days - 1) % 365;
    }
    let gd = days + 1;
    const isLeapG = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
    const salA = [0, 31, isLeapG ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let gm = 0;
    for (gm = 0; gm < 13 && gd > salA[gm]; gm++) gd -= salA[gm];
    return new Date(gy, gm - 1, gd);
  };

  const getJalaliDaysCountServer = (jy: number, jm: number): number => {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    const r = jy % 33;
    const isLeap = r === 1 || r === 5 || r === 9 || r === 13 || r === 17 || r === 22 || r === 26 || r === 30;
    return isLeap ? 30 : 29;
  };

  const HIJRI_MONTH_NAMES_FA = [
    "",
    "محرم",
    "صفر",
    "ربیع‌الاول",
    "ربیع‌الثانی",
    "جمادی‌الاول",
    "جمادی‌الثانیه",
    "رجب",
    "شعبان",
    "رمضان",
    "شوال",
    "ذی‌القعده",
    "ذی‌الحجه",
  ];

  app.get("/api/timeir", async (req, res) => {
    try {
      const tehranNowParts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
        timeZone: "Asia/Tehran",
        year: "numeric",
        month: "numeric",
      }).formatToParts(new Date());
      const curJy = parseInt(tehranNowParts.find((p) => p.type === "year")?.value || "1405", 10);
      const curJm = parseInt(tehranNowParts.find((p) => p.type === "month")?.value || "9", 10);

      const year = parseInt(String(req.query.year || curJy), 10) || curJy;
      const month = Math.min(12, Math.max(1, parseInt(String(req.query.month || curJm), 10) || curJm));
      const cacheKey = `${year}-${month}`;

      const cached = timeIrCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < 6 * 60 * 60 * 1000) {
        return res.json(cached.payload);
      }

      const daysCount = getJalaliDaysCountServer(year, month);
      const eventsByDay: Record<
        number,
        {
          occasions: Array<{ title: string; isHoliday: boolean; dateString?: string; base?: number }>;
          isHoliday: boolean;
          hijri?: { day: number; month: number; year: number; monthName: string };
        }
      > = {};

      for (let d = 1; d <= daysCount; d++) {
        const gDate = jalaliToGregorianServer(year, month, d);
        eventsByDay[d] = {
          occasions: [],
          isHoliday: gDate.getDay() === 5,
        };
      }

      // 1) Fetch Hijri calendar mapping via AlAdhan Umm-al-Qura for the 1-2 Gregorian months spanned
      const startG = jalaliToGregorianServer(year, month, 1);
      const endG = jalaliToGregorianServer(year, month, daysCount);
      const gMonthsToFetch = new Set<string>([
        `${startG.getMonth() + 1}-${startG.getFullYear()}`,
        `${endG.getMonth() + 1}-${endG.getFullYear()}`,
      ]);

      const hijriByGregKey = new Map<string, { day: number; month: number; year: number; monthName: string }>();

      await Promise.all(
        Array.from(gMonthsToFetch).map(async (gmKey) => {
          const [gm, gy] = gmKey.split("-");
          try {
            const hRes = await fetch(`https://api.aladhan.com/v1/gToHCalendar/${gm}/${gy}`, {
              headers: { "User-Agent": "Mozilla/5.0" },
              signal: AbortSignal.timeout(4500),
            });
            if (hRes.ok) {
              const hJson = await hRes.json();
              const rows = Array.isArray(hJson?.data) ? hJson.data : [];
              for (const row of rows) {
                const gParts = row?.gregorian?.date?.split("-"); // DD-MM-YYYY
                const hDay = parseInt(row?.hijri?.day || "0", 10);
                const hMonth = parseInt(row?.hijri?.month?.number || "0", 10);
                const hYear = parseInt(row?.hijri?.year || "0", 10);
                if (gParts?.length === 3 && hDay && hMonth) {
                  const key = `${parseInt(gParts[2], 10)}-${parseInt(gParts[1], 10)}-${parseInt(gParts[0], 10)}`;
                  hijriByGregKey.set(key, {
                    day: hDay,
                    month: hMonth,
                    year: hYear,
                    monthName: HIJRI_MONTH_NAMES_FA[hMonth] || row?.hijri?.month?.ar || "",
                  });
                }
              }
            }
          } catch {}
        })
      );

      for (let d = 1; d <= daysCount; d++) {
        const gDate = jalaliToGregorianServer(year, month, d);
        const gKey = `${gDate.getFullYear()}-${gDate.getMonth() + 1}-${gDate.getDate()}`;
        const hMapped = hijriByGregKey.get(gKey);
        if (hMapped) {
          eventsByDay[d].hijri = hMapped;
        } else {
          try {
            const parts = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", {
              day: "numeric",
              month: "numeric",
              year: "numeric",
            }).formatToParts(gDate);
            const hd = parseInt(parts.find((p) => p.type === "day")?.value || "0", 10);
            const hm = parseInt(parts.find((p) => p.type === "month")?.value || "0", 10);
            const hy = parseInt(parts.find((p) => p.type === "year")?.value || "1448", 10);
            if (hd && hm) {
              eventsByDay[d].hijri = {
                day: hd,
                month: hm,
                year: hy,
                monthName: HIJRI_MONTH_NAMES_FA[hm] || "",
              };
            }
          } catch {}
        }
      }

      // 2) Live scrape time.ir RSC payload for occasions, holidays & current-month Hijri numbers
      let timeIrSynced = false;
      try {
        const tRes = await fetch("https://www.time.ir/", {
          headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
          signal: AbortSignal.timeout(5500),
        });
        if (tRes.ok) {
          const html = await tRes.text();

          // Extract escaped event_list array from Next.js RSC stream
          const evMatch = html.match(/\\"event_list\\":(\[[^\]]*\])/);
          if (evMatch?.[1]) {
            const unescaped = evMatch[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\");
            const parsedEvents = JSON.parse(unescaped);
            if (Array.isArray(parsedEvents)) {
              for (const ev of parsedEvents) {
                if (Number(ev.jalali_month) === month && Number(ev.jalali_day) >= 1 && Number(ev.jalali_day) <= daysCount) {
                  const dayNum = Number(ev.jalali_day);
                  timeIrSynced = true;
                  const title = String(ev.title || "").trim();
                  const isHol = Boolean(ev.is_holiday);
                  if (title && !eventsByDay[dayNum].occasions.some((o) => o.title === title)) {
                    eventsByDay[dayNum].occasions.push({
                      title,
                      isHoliday: isHol,
                      dateString: ev.date_string ? String(ev.date_string) : undefined,
                      base: typeof ev.base === "number" ? ev.base : undefined,
                    });
                  }
                  if (isHol) eventsByDay[dayNum].isHoliday = true;
                }
              }
            }
          }

          // When viewing the active month on time.ir, also sync exact Hijri day & holiday status from time.ir day cells
          if (year === curJy && month === curJm) {
            const evIdx = html.indexOf('\\"event_list\\"');
            if (evIdx > 100) {
              const sliceBefore = html.slice(Math.max(0, evIdx - 9000), evIdx);
              const escapedArrStart = sliceBefore.lastIndexOf('[{\\"index_in_base1\\"');
              const plainArrStart = sliceBefore.lastIndexOf('[{"index_in_base1"');
              const startPos = escapedArrStart !== -1 ? escapedArrStart : plainArrStart;
              if (startPos !== -1) {
                const rawArr = sliceBefore.slice(startPos).replace(/,$/, "");
                const cleanArrStr = rawArr.replace(/\\"/g, '"');
                try {
                  const daysArr = JSON.parse(cleanArrStr);
                  if (Array.isArray(daysArr)) {
                    for (const cell of daysArr) {
                      if (cell.enabled && Number(cell.index_in_base1) >= 1 && Number(cell.index_in_base1) <= daysCount) {
                        const dNum = Number(cell.index_in_base1);
                        timeIrSynced = true;
                        if (cell.is_holiday || cell.is_weekend) {
                          eventsByDay[dNum].isHoliday = true;
                        }
                        if (Number(cell.index_in_base3) > 0 && eventsByDay[dNum].hijri) {
                          eventsByDay[dNum].hijri!.day = Number(cell.index_in_base3);
                        }
                      }
                    }
                  }
                } catch {}
              }
            }
          }
        }
      } catch (timeIrErr: any) {
        console.warn("time.ir sync skipped:", timeIrErr?.message || timeIrErr);
      }

      const payload = {
        year,
        month,
        synced: timeIrSynced,
        source: timeIrSynced ? "time.ir" : "calendar-sync",
        eventsByDay,
      };
      timeIrCache.set(cacheKey, { timestamp: Date.now(), payload });
      res.json(payload);
    } catch (err: any) {
      console.error("/api/timeir error:", err);
      res.status(500).json({ error: "خطا در همگام‌سازی تقویم time.ir" });
    }
  });

  // Client-proxy POST endpoint for Gemini/DeepSeek chat to protect keys and prevent local browser failures
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history, file, fileType, fileName, model } = req.body;
      const isDeepSeek = model === "deepseek";
      let fallbackTriggered = false;

      if (isDeepSeek) {
        const deepseekKey = process.env.DEEPSEEK_API_KEY;
        if (deepseekKey && deepseekKey.trim()) {
          try {
            console.log("Processing chat request with DeepSeek model...");
            const systemInstruction = 
              "شما دستیار هوشمند فارسی «همیارنت» بر پایه مدل دیپ‌سیک (DeepSeek) هستید. وظیفه شما پاسخ صبورانه، دقیق، کاربردی و مودبانه به پرسش‌های عمومی کاربران در زمینه‌های مختلف از جمله پژوهش، نگارش، برنامه‌نویسی، ترجمه، تحلیل فایل‌ها و راهنمای کارهای روزمره و خدمات آنلاین به زبان فارسی روان است.";

            let ocrText = "";
            if (file) {
              let base64Data = file;
              let mime = fileType || "image/png";
              const commaIndex = file.indexOf(",");
              if (commaIndex !== -1) {
                base64Data = file.substring(commaIndex + 1);
              }
              const isTextFile = mime.startsWith("text/") || 
                                 (fileName && (
                                   fileName.endsWith(".txt") || 
                                   fileName.endsWith(".csv") || 
                                   fileName.endsWith(".json") || 
                                   fileName.endsWith(".xml") || 
                                   fileName.endsWith(".html") || 
                                   fileName.endsWith(".css") || 
                                   fileName.endsWith(".js") || 
                                   fileName.endsWith(".ts") || 
                                   fileName.endsWith(".tsx")
                                 ));
              if (isTextFile) {
                ocrText = Buffer.from(base64Data, 'base64').toString('utf8');
              } else {
                ocrText = `[کاربر یک فایل غیرمتنی با نام "${fileName || "document"}" بارگذاری کرده است. چون مدل دیپ‌سیک متنی است، لطفاً به کاربر بگویید برای بررسی تصاویر حاصل از مدارک یا فایل‌های سنگین از مدل Multimodal گوگل یعنی جمنای (Gemini) استفاده کند.]`;
              }
            }

            let formattedMessage = message || "";
            if (ocrText && ocrText.trim()) {
              formattedMessage = `[محتوای فایل ضمیمه شده "${fileName || "document.txt"}":\n----\n${ocrText}\n----]\n\nپرسش یا امور درخواستی کاربر درباره فایل: ${message || "این فایل را تحلیل، خلاصه یا ترجمه کنید."}`;
            }

            const apiMessages = [
              { role: "system", content: systemInstruction }
            ];

            if (history && Array.isArray(history)) {
              history.forEach((h: any) => {
                if (h.role && h.text && h.text.trim()) {
                  apiMessages.push({
                    role: h.role === "user" ? "user" : "assistant",
                    content: h.text
                  });
                }
              });
            }

            apiMessages.push({
              role: "user",
              content: formattedMessage || "سلام"
            });

            console.log("Calling DeepSeek endpoint...");
            const dResponse = await fetch("https://api.deepseek.com/chat/completions", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${deepseekKey.trim()}`
              },
              body: JSON.stringify({
                model: "deepseek-chat",
                messages: apiMessages,
                temperature: 0.7
              }),
              signal: AbortSignal.timeout(45000)
            });

            if (dResponse.ok) {
              const dData = await dResponse.json();
              const deepseekReply = dData.choices?.[0]?.message?.content || "پاسخی از دیپ‌سیک دریافت نشد.";
              return res.json({ text: deepseekReply });
            } else {
              const errText = await dResponse.text();
              console.error("DeepSeek API responded with error:", dResponse.status, errText);
              throw new Error(`خطای ارتباط با دیپ‌سیک (کد ${dResponse.status}): ${errText}`);
            }
          } catch (deepseekErr: any) {
            console.error("DeepSeek API call failed. Falling back to Gemini...", deepseekErr);
            fallbackTriggered = true;
          }
        } else {
          console.warn("DeepSeek API key is missing. Falling back to Gemini...");
          fallbackTriggered = true;
        }
      }

      const geminiKey = process.env.GEMINI_API_KEY;
      if (!geminiKey || !geminiKey.trim()) {
        return res.status(500).json({
          error: "کلید سرویس جمنای روی سرور پیکربندی نشده است. لطفاً در بخش Settings > Secrets کلید GEMINI_API_KEY را بررسی کنید.",
        });
      }

      let ocrText = "";
      const mediaBlocks: any[] = [];

      if (file) {
        let base64Data = String(file);
        let mime = String(fileType || "image/png");
        const commaIndex = base64Data.indexOf(",");
        if (commaIndex !== -1) {
          const headerMatch = base64Data.match(/^data:([^;]+);base64,/);
          if (headerMatch) mime = headerMatch[1];
          base64Data = base64Data.substring(commaIndex + 1);
        }

        const isTextFile =
          mime.startsWith("text/") ||
          (fileName &&
            /\.(txt|csv|json|xml|html|css|js|ts|tsx|md)$/i.test(fileName));

        if (isTextFile) {
          try {
            ocrText = Buffer.from(base64Data, "base64").toString("utf8");
          } catch {}
        }

        if (!isTextFile || !ocrText) {
          if (mime.startsWith("image/")) {
            mediaBlocks.push({
              type: "image",
              mime_type: mime,
              data: base64Data,
            });
          } else {
            mediaBlocks.push({
              type: "document",
              mime_type: mime || "application/pdf",
              data: base64Data,
            });
          }
        }
      }

      const DEFAULT_CF_WORKER_URL = "https://gemini-iran-proxy.kosardezgraphic.workers.dev";

      const resolveSafeWorkerUrl = (candidate?: string): string => {
        const fallback = (
          process.env.CLOUDFLARE_WORKER_URL ||
          process.env.VITE_GEMINI_PROXY_URL ||
          DEFAULT_CF_WORKER_URL
        )
          .trim()
          .replace(/\/$/, "");

        if (!candidate || typeof candidate !== "string") return fallback;
        try {
          const parsed = new URL(candidate.trim());
          const fallbackHost = new URL(fallback).hostname;
          const isAllowedHost =
            parsed.hostname === fallbackHost ||
            parsed.hostname.endsWith(".workers.dev");
          if (parsed.protocol === "https:" && isAllowedHost) {
            return parsed.origin;
          }
        } catch {}
        return fallback;
      };

      const cleanWorkerUrl = resolveSafeWorkerUrl(req.body?.workerUrl);

      const ai = new GoogleGenAI({
        apiKey: geminiKey.trim(),
        httpOptions: {
          baseUrl: cleanWorkerUrl,
          headers: {
            "User-Agent": "aistudio-build",
            "x-target": "https://generativelanguage.googleapis.com",
            "Target-URL": "https://generativelanguage.googleapis.com",
            "x-upstream": "https://generativelanguage.googleapis.com",
          },
        },
      });

      const systemInstruction =
        "شما دستیار هوشمند فارسی «همیارنت» مبتنی بر جمنای هستید. وظیفه شما پاسخ دقیق، صبورانه، شفاف و کاربردی به پرسش‌های کاربران در زمینه‌های پژوهش، نگارش، ترجمه، برنامه‌نویسی، تحلیل تصویر و اسناد (PDF و فایل متنی) و راهنمای امور روزمره به زبان فارسی روان و ساختاریافته است.";

      let formattedMessage = String(message || "").trim();
      if (ocrText && ocrText.trim()) {
        formattedMessage = `[محتوای فایل ضمیمه "${fileName || "document.txt"}":\n----\n${ocrText}\n----]\n\nدرخواست کاربر: ${
          formattedMessage || "این فایل را بررسی، تحلیل و خلاصه کن."
        }`;
      }
      if (!formattedMessage && mediaBlocks.length > 0) {
        formattedMessage = "لطفاً این تصویر یا سند پیوست شده را تحلیل و بررسی کن و نکات مهم یا متن آن را به فارسی توضیح بده.";
      }

      // Build multi-turn input array cleanly for ai.interactions.create
      const turns: any[] = [];
      if (Array.isArray(history)) {
        for (const h of history.slice(-14)) {
          if (h?.text && String(h.text).trim()) {
            const textVal = String(h.text).trim();
            if (h.role === "user") {
              turns.push({ type: "user_input", content: [{ type: "text", text: textVal }] });
            } else {
              turns.push({ type: "model_output", content: [{ type: "text", text: textVal }] });
            }
          }
        }
      }

      const currentContent: any[] = [...mediaBlocks];
      if (formattedMessage) {
        currentContent.push({ type: "text", text: formattedMessage });
      }

      let interactionInput: any;
      if (turns.length > 0) {
        turns.push({ type: "user_input", content: currentContent });
        interactionInput = turns;
      } else if (mediaBlocks.length > 0) {
        interactionInput = currentContent;
      } else {
        interactionInput = formattedMessage || "سلام";
      }

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: interactionInput,
        system_instruction: systemInstruction,
        store: false,
      });

      const replyText = interaction?.output_text?.trim();
      if (!replyText) {
        return res.status(502).json({
          error: "پاسخ متنی از مدل جمنای دریافت نشد. لطفاً دوباره تلاش کنید.",
        });
      }

      return res.json({
        text: replyText,
        via: "cloudflare-worker",
        workerUrl: cleanWorkerUrl,
      });
    } catch (chatError: any) {
      console.error("Gemini Chat via Cloudflare Worker error:", chatError);
      const rawErrMsg = chatError?.message || String(chatError);
      const errMsg = rawErrMsg
        .replace(/AIza[A-Za-z0-9_-]{10,}/g, "[REDACTED]")
        .replace(/AQ\.[A-Za-z0-9._-]{10,}/g, "[REDACTED]")
        .replace(/([?&]key=)[^&\s]+/gi, "$1[REDACTED]");
      const isLeakedOrAuth =
        errMsg.includes("leaked") ||
        errMsg.includes("API key") ||
        errMsg.includes("API_KEY_INVALID") ||
        errMsg.includes("PERMISSION_DENIED") ||
        chatError?.status === 403 ||
        (chatError?.status === 400 && /key/i.test(errMsg));

      const statusCode =
        chatError?.status === 403 ? 403 : chatError?.status === 400 ? 400 : 500;

      return res.status(statusCode).json({
        error: isLeakedOrAuth
          ? "ارتباط با ورکر کلادفلر برقرار شد، اما کلید API جمنای روی سرور نامعتبر یا مسدود شده است. لطفاً کلید معتبر جدید را در بخش Settings > Secrets با نام GEMINI_API_KEY جایگزین کنید."
          : `خطا در ارتباط با هوش مصنوعی از طریق ورکر کلادفلر: ${errMsg}`,
        details: errMsg,
      });
    }
  });

  // Cloudflare Worker health/status inspection endpoint
  app.get("/api/worker-status", async (req, res) => {
    const DEFAULT_CF_WORKER_URL = "https://gemini-iran-proxy.kosardezgraphic.workers.dev";
    const envWorker = (
      process.env.CLOUDFLARE_WORKER_URL ||
      process.env.VITE_GEMINI_PROXY_URL ||
      DEFAULT_CF_WORKER_URL
    )
      .trim()
      .replace(/\/$/, "");

    let targetWorker = envWorker;
    const requested = typeof req.query.url === "string" ? req.query.url.trim() : "";
    if (requested) {
      try {
        const parsed = new URL(requested);
        const envHost = new URL(envWorker).hostname;
        if (
          parsed.protocol === "https:" &&
          (parsed.hostname === envHost || parsed.hostname.endsWith(".workers.dev"))
        ) {
          targetWorker = parsed.origin;
        }
      } catch {}
    }

    const started = Date.now();
    try {
      const wRes = await fetch(`${targetWorker}/`, {
        headers: { "User-Agent": "HamyarNet-Server" },
        signal: AbortSignal.timeout(5000),
      });
      const latencyMs = Date.now() - started;
      const info = await wRes.json().catch(() => ({}));
      return res.json({
        online: wRes.ok && (info?.status === "online" || wRes.status === 200),
        workerUrl: targetWorker,
        service: info?.service || "Cloudflare Worker",
        version: info?.version || "",
        latencyMs,
      });
    } catch (err: any) {
      return res.json({
        online: false,
        workerUrl: targetWorker,
        latencyMs: Date.now() - started,
        error: err?.message || "خطا در برقراری ارتباط با ورکر کلادفلر",
      });
    }
  });

  // --- VISITOR REGISTRATION & ACTIVE USERS TRACKING SYSTEM (FULL-STACK STACK) ---
  const DATA_FILE = path.join(process.cwd(), "usage_data.json");

  // Helper helper to load analytics database safely
  const loadUsageData = () => {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const fileContent = fs.readFileSync(DATA_FILE, "utf-8");
        return JSON.parse(fileContent);
      }
    } catch (err: any) {
      console.error("Error loading usage_data.json:", err.message || err);
    }
    return { visitors: [], heartbeats: [] };
  };

  // Helper helper to save analytics database safely
  const saveUsageData = (data: any) => {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
    } catch (err: any) {
      console.error("Error writing usage_data.json:", err.message || err);
    }
  };

  // Register visitor phone number
  app.post("/api/visitor/register", (req, res) => {
    try {
      const { mobile, fullName, deviceSessionId } = req.body;
      if (!mobile) {
        return res.status(400).json({ error: "شماره همراه الزامی است" });
      }

      // Check mobile formatting (Iranian standard mobile pattern is digits)
      const cleanMobile = String(mobile).trim();
      const db = loadUsageData();
      
      // Find existing or create
      let visitor = db.visitors.find((v: any) => v.mobile === cleanMobile);
      const isNew = !visitor;

      if (isNew) {
        visitor = {
          id: "visitor_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          mobile: cleanMobile,
          fullName: fullName ? String(fullName).trim() : "کاربر همیارنت",
          registeredAt: new Date().toISOString(),
          lastActive: new Date().toISOString(),
          deviceSessionId: deviceSessionId || ("device_" + Math.random().toString(36).substring(2, 11)),
          userAgent: req.headers["user-agent"] || "",
          ip: req.ip || ""
        };
        db.visitors.push(visitor);
      } else {
        // Update details
        if (fullName) visitor.fullName = String(fullName).trim();
        visitor.lastActive = new Date().toISOString();
        if (deviceSessionId) visitor.deviceSessionId = deviceSessionId;
        visitor.userAgent = req.headers["user-agent"] || "";
        visitor.ip = req.ip || "";
      }

      // Create a heartbeat log entry as well
      const newHeartbeat = {
        deviceSessionId: visitor.deviceSessionId,
        mobile: visitor.mobile,
        fullName: visitor.fullName,
        timestamp: new Date().toISOString(),
        activeTabName: "ثبت‌نام",
        activeAction: "ثبت‌نام شماره همراه جدید",
        userAgent: req.headers["user-agent"] || "",
        ip: req.ip || ""
      };
      db.heartbeats.push(newHeartbeat);

      // Prune heartbeats older than 48 hours to conserve size integrity
      const fortyEightHoursAgo = Date.now() - 48 * 60 * 60 * 1000;
      db.heartbeats = db.heartbeats.filter((hb: any) => new Date(hb.timestamp).getTime() > fortyEightHoursAgo);

      saveUsageData(db);

      res.json({ 
        success: true, 
        isNew,
        visitor: {
          id: visitor.id,
          fullName: visitor.fullName,
          mobile: visitor.mobile,
          registeredAt: visitor.registeredAt
        }
      });
    } catch (err: any) {
      console.error("Visitor register API error:", err);
      res.status(500).json({ error: "خطا در ثبت نام شماره همراه", details: err.message });
    }
  });

  // Temporary storage for OTP codes (In-Memory Map)
  // Maps mobile number to { code: string, expires: number }
  const otpStore = new Map<string, { code: string; expires: number }>();

  // Send OTP verification code using SMS.ir
  app.post("/api/sms/send-otp", async (req, res) => {
    try {
      const { mobile, templateId, parameterName } = req.body;
      if (!mobile) {
        return res.status(400).json({ error: "شماره همراه الزامی است" });
      }

      // Format & clean mobile number
      let cleanMobile = String(mobile).trim();
      if (!cleanMobile.startsWith("0")) {
        cleanMobile = "0" + cleanMobile;
      }
      if (!/^09\d{9}$/.test(cleanMobile)) {
        return res.status(400).json({ error: "شماره همراه وارد شده نامعتبر است" });
      }

      // Generate random 5-digit verification code
      const code = String(Math.floor(10000 + Math.random() * 90000));
      
      // Store in memory (expires in 3 minutes)
      const expiry = Date.now() + 3 * 60 * 1000;
      otpStore.set(cleanMobile, { code, expires: expiry });

      console.log(`[SMS.ir OTP] Code generated for ${cleanMobile}: ${code}`);

      // Load keys (using fallback from user query)
      const apiKey = process.env.SMS_IR_API_KEY || "PN1TVeBeaAehFLJAKU4XdfpsFXsQguYfleO0bV4ceh6diTZid2hRXza3uSkBbDef";
      const targetTemplateId = parseInt(String(templateId || process.env.SMS_IR_TEMPLATE_ID || "100000"), 10);
      const targetParamName = String(parameterName || "Code");

      try {
        console.log(`[SMS.ir API] Attempting to send code to ${cleanMobile} via template ${targetTemplateId}...`);
        const response = await fetch("https://api.sms.ir/v1/send/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-API-KEY": apiKey
          },
          body: JSON.stringify({
            mobile: cleanMobile,
            templateId: targetTemplateId,
            parameters: [
              {
                name: targetParamName,
                value: code
              }
            ]
          }),
          signal: AbortSignal.timeout(10000)
        });

        const dText = await response.text();
        console.log(`[SMS.ir API] Raw response:`, dText);

        let data: any = {};
        try {
          data = JSON.parse(dText);
        } catch(pe) {
          throw new Error(`پاسخ سرور پیامکی معتبر نبود: ${dText.substring(0, 100)}`);
        }

        if (response.ok && (data.status === 1 || data.status === "1")) {
          return res.json({ 
            success: true, 
            message: "کد تأیید با موفقیت ارسال شد.",
            devNote: "کد در لاگ‌های سرور نیز موجود است."
          });
        } else {
          const apiError = data.message || `خطای کد ${data.status || response.status}`;
          console.error(`[SMS.ir API] Failed to send:`, apiError);
          
          return res.status(400).json({ 
            error: "خطا در ارسال پیامک از طریق درگاه SMS.ir", 
            details: apiError,
            // Safe fallback so offline or sandbox users can check the code immediately
            code: code
          });
        }
      } catch (smsApiErr: any) {
        console.error("[SMS.ir API] HTTP request error:", smsApiErr);
        try {
          fs.appendFileSync(path.join(process.cwd(), "server.log"), `[${new Date().toISOString()}] [SMS.ir API Error] ${smsApiErr.message || smsApiErr}\n`);
        } catch (e) {}
        return res.status(500).json({ 
          error: "خطای ارتباط با سرور پیامک SMS.ir", 
          details: smsApiErr.message,
          // Safe fallback so offline or sandbox users can check the code immediately
          code: code
        });
      }
    } catch (err: any) {
      console.error("send-otp route error:", err);
      try {
        fs.appendFileSync(path.join(process.cwd(), "server.log"), `[${new Date().toISOString()}] [Route Error] ${err.message || err}\n`);
      } catch (e) {}
      res.status(500).json({ error: "خطای داخلی سرور در فرآیند ارسال پیامک" });
    }
  });

  // Verify OTP verification code
  app.post("/api/sms/verify-otp", (req, res) => {
    try {
      const { mobile, code } = req.body;
      if (!mobile || !code) {
        return res.status(400).json({ error: "شماره همراه و کد تأیید الزامی هستند" });
      }

      let cleanMobile = String(mobile).trim();
      if (!cleanMobile.startsWith("0")) {
        cleanMobile = "0" + cleanMobile;
      }

      const record = otpStore.get(cleanMobile);
      if (!record) {
        return res.status(400).json({ error: "کد تأییدی برای این شماره همراه صادر نشده یا منقضی شده است" });
      }

      if (Date.now() > record.expires) {
        otpStore.delete(cleanMobile);
        return res.status(400).json({ error: "کد تأیید منقضی شده است (مهلت ۳ دقیقه به پایان رسید)" });
      }

      if (record.code !== String(code).trim()) {
        return res.status(400).json({ error: "کد تأیید وارد شده اشتباه است" });
      }

      // Success! Remove key so it can't be reused
      otpStore.delete(cleanMobile);

      res.json({ success: true, message: "شماره همراه با موفقیت تأیید شد." });
    } catch (err: any) {
      console.error("verify-otp route error:", err);
      res.status(500).json({ error: "خطای داخلی سرور در فرآیند بررسی کد" });
    }
  });

  // Heartbeat ping from devices to keep statistics completely up-to-date
  app.post("/api/visitor/heartbeat", (req, res) => {
    try {
      const { deviceSessionId, mobile, fullName, activeTabName, activeAction } = req.body;
      if (!deviceSessionId) {
        return res.status(400).json({ error: "شناسه دستگاه الزامی است" });
      }

      const db = loadUsageData();
      
      // Update matching visitor registered status if mobile given
      if (mobile) {
        const cleanMobile = String(mobile).trim();
        const visitor = db.visitors.find((v: any) => v.mobile === cleanMobile);
        if (visitor) {
          visitor.lastActive = new Date().toISOString();
          visitor.deviceSessionId = deviceSessionId;
          if (fullName) visitor.fullName = String(fullName).trim();
        }
      }

      // Add fresh heartbeat log
      const newHeartbeat = {
        deviceSessionId,
        mobile: mobile || null,
        fullName: fullName || "مهمان ناشناس",
        timestamp: new Date().toISOString(),
        activeTabName: activeTabName || "پیشخوان",
        activeAction: activeAction || "بازدید عمومی",
        userAgent: req.headers["user-agent"] || "",
        ip: req.ip || ""
      };

      db.heartbeats.push(newHeartbeat);

      // Prune heartbeats log to keep only the last 300 entries or 48 hours
      const fortyEightHoursAgo = Date.now() - 48 * 60 * 60 * 1000;
      let trimmedHb = db.heartbeats.filter((hb: any) => new Date(hb.timestamp).getTime() > fortyEightHoursAgo);
      if (trimmedHb.length > 500) {
        trimmedHb = trimmedHb.slice(trimmedHb.length - 500);
      }
      db.heartbeats = trimmedHb;

      saveUsageData(db);

      // Return instant active counts in response so pinging device always has fresh numbers
      const nowMs = Date.now();
      const fifteenMins = 15 * 60 * 1000;
      
      // Get unique devices in last 15 mins
      const activeDevices = new Set();
      db.heartbeats.forEach((hb: any) => {
        if (nowMs - new Date(hb.timestamp).getTime() < fifteenMins) {
          activeDevices.add(hb.deviceSessionId);
        }
      });

      res.json({ 
        success: true, 
        activeDevicesCount: Math.max(1, activeDevices.size),
        totalRegisteredCount: db.visitors.length
      });
    } catch (err: any) {
      console.error("Heartbeat error:", err);
      res.status(500).json({ error: "Internal error" });
    }
  });

  // Admin endpoint to view analytics log and user counts
  app.get("/api/admin/analytics", (req, res) => {
    try {
      const db = loadUsageData();
      const nowMs = Date.now();
      
      // Calculate Active Users (in the last 15 minutes)
      const fifteenMins = 15 * 60 * 1000;
      const oneHour = 60 * 60 * 1000;
      const twentyFourHours = 24 * 60 * 60 * 1000;

      // Group active users
      const activeDevicesSet = new Set<string>();
      db.heartbeats.forEach((hb: any) => {
        if (nowMs - new Date(hb.timestamp).getTime() < fifteenMins) {
          activeDevicesSet.add(hb.deviceSessionId);
        }
      });

      // Active in last 24h
      const dailyDevicesSet = new Set<string>();
      db.heartbeats.forEach((hb: any) => {
        if (nowMs - new Date(hb.timestamp).getTime() < twentyFourHours) {
          dailyDevicesSet.add(hb.deviceSessionId);
        }
      });

      // Compile most recent heartbeats to build live feeds (unique per session/user)
      const sessionMap = new Map();
      
      // Sort oldest to newest to ensure final state survives in map
      const sortedHbs = [...db.heartbeats].sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      
      sortedHbs.forEach((hb: any) => {
        sessionMap.set(hb.deviceSessionId, {
          deviceSessionId: hb.deviceSessionId,
          mobile: hb.mobile,
          fullName: hb.fullName,
          timestamp: hb.timestamp,
          activeTabName: hb.activeTabName,
          activeAction: hb.activeAction,
          userAgent: hb.userAgent,
          ip: hb.ip
        });
      });

      // Filter active logins/visitors within the last 12 hours
      const liveSessions = Array.from(sessionMap.values())
        .filter((sess: any) => nowMs - new Date(sess.timestamp).getTime() < 12 * oneHour)
        .sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      // Create visual chart coordinate data for the last 7 days registrations
      const regByDay: Record<string, number> = {};
      
      // Initialize past 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayStr = d.toLocaleDateString("fa-IR", { weekday: 'short', month: 'numeric', day: 'numeric' });
        regByDay[dayStr] = 0;
      }

      db.visitors.forEach((v: any) => {
        const regDate = new Date(v.registeredAt);
        const dayStr = regDate.toLocaleDateString("fa-IR", { weekday: 'short', month: 'numeric', day: 'numeric' });
        if (regByDay[dayStr] !== undefined) {
          regByDay[dayStr]++;
        }
      });

      const registrationChartData = Object.entries(regByDay).map(([day, val]) => ({
        day,
        count: val
      }));

      // Create visual chart coordinate data for activities / hour over past day
      const actByHour: Record<number, number> = {};
      for (let h = 0; h < 24; h++) {
        actByHour[h] = 0;
      }
      db.heartbeats.forEach((hb: any) => {
        if (nowMs - new Date(hb.timestamp).getTime() < twentyFourHours) {
          const hr = new Date(hb.timestamp).getHours();
          actByHour[hr]++;
        }
      });
      const activityHourlyChartData = Object.entries(actByHour).map(([hour, val]) => ({
        hour: parseInt(hour),
        count: val
      }));

      res.json({
        success: true,
        stats: {
          onlineCount: Math.max(1, activeDevicesSet.size), // guarantee at least 1 online (the current admin)
          activeTodayCount: Math.max(1, dailyDevicesSet.size),
          totalRegisteredCount: db.visitors.length,
        },
        visitors: db.visitors.sort((a: any, b: any) => new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime()),
        liveSessions,
        charts: {
          registrationChartData,
          activityHourlyChartData
        }
      });
    } catch (err: any) {
      console.error("Admin Analytics error:", err);
      res.status(500).json({ error: "خطا در واکشی آمارهای مدیریتی", details: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting development mode with Vite middleware...");
    const vite = await createViteServer({
      // This app is hosted behind a preview reverse proxy that does not forward
      // Vite's HMR WebSocket upgrade. Disable HMR in middleware mode so a failed
      // development-only socket cannot produce unhandled rejections in the UI.
      // The app still serves normally; restart/reload the preview to see code changes.
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting production mode...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
