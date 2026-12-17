/**
 * ============================================================================
 * Universal Cloudflare Worker Proxy & Standalone AI Bridge for HamyarNet
 * Domain: https://gemini-iran-proxy.kosardezgraphic.workers.dev/
 * ============================================================================
 *
 * این اسکریپت کلادفلر ورکر امکان عبور از محدودیت‌ها را برای جمنای (Gemini)،
 * گوگل درایو و بک‌اند برنامه فراهم می‌کند و در صورت تنظیم متغیر GEMINI_API_KEY
 * در بخش Secrets کلادفلر، به‌صورت مستقل نیز پاسخگوی چت هوش مصنوعی است.
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": request.headers.get("Origin") || "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
      "Access-Control-Allow-Headers": request.headers.get("Access-Control-Request-Headers") || "*",
      "Access-Control-Allow-Credentials": "true",
    };

    // 1. مدیریت درخواست‌های پیش‌پرواز CORS (OPTIONS)
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          ...corsHeaders,
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    // 2. صفحه وضعیت برای بررسی زنده در مرورگر
    if (url.pathname === "/" || url.pathname === "") {
      return new Response(
        JSON.stringify(
          {
            status: "online",
            service: "HamyarNet Cloudflare AI Worker",
            version: "2.6.0",
            timestamp: new Date().toISOString(),
            directAiEnabled: Boolean(env && env.GEMINI_API_KEY),
            message:
              "ورکر کلادفلر فعال است و درخواست‌های هوش مصنوعی جمنای و بک‌اند را مسیریابی می‌کند.",
            supportedModes: [
              "Header-Based (x-target)",
              "Path-Appended (/https://target/path)",
              "Auto-Routing (/v1beta/* -> generativelanguage.googleapis.com)",
              "Standalone Worker AI (/cf-ai)",
            ],
          },
          null,
          2
        ),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            ...corsHeaders,
          },
        }
      );
    }

    // 3. اجرای مستقیم هوش مصنوعی روی ورکر در صورت تنظیم GEMINI_API_KEY در محیط Cloudflare
    if (
      request.method === "POST" &&
      (url.pathname === "/cf-ai" ||
        (url.pathname === "/api/chat" &&
          !request.headers.get("x-target") &&
          env &&
          env.GEMINI_API_KEY))
    ) {
      try {
        if (!env || !env.GEMINI_API_KEY) {
          return new Response(
            JSON.stringify({
              error: "متغیر GEMINI_API_KEY در تنظیمات ورکر کلادفلر تعریف نشده است.",
            }),
            {
              status: 500,
              headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
            }
          );
        }

        const body = await request.json();
        const contents = [];
        if (Array.isArray(body.history)) {
          for (const h of body.history.slice(-14)) {
            if (h && h.text) {
              contents.push({
                role: h.role === "user" ? "user" : "model",
                parts: [{ text: String(h.text) }],
              });
            }
          }
        }

        const userParts = [];
        if (body.file && typeof body.file === "string") {
          const commaIdx = body.file.indexOf(",");
          const base64Data = commaIdx !== -1 ? body.file.substring(commaIdx + 1) : body.file;
          const mimeType = body.fileType || "image/png";
          userParts.push({
            inlineData: {
              mimeType,
              data: base64Data,
            },
          });
        }
        if (body.message) {
          userParts.push({ text: String(body.message) });
        } else if (userParts.length === 0) {
          userParts.push({ text: "سلام" });
        }
        contents.push({ role: "user", parts: userParts });

        const geminiResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            env.GEMINI_API_KEY.trim()
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: "شما دستیار هوشمند فارسی «همیارنت» مبتنی بر جمنای هستید. به زبان فارسی روان، دقیق و کاربردی پاسخ دهید.",
                  },
                ],
              },
              contents,
            }),
          }
        );

        const geminiJson = await geminiResp.json();
        if (!geminiResp.ok) {
          return new Response(
            JSON.stringify({
              error: geminiJson?.error?.message || "خطا از سمت سرویس جمنای",
            }),
            {
              status: geminiResp.status,
              headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
            }
          );
        }

        const text =
          geminiJson?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || "")
            .join("")
            .trim() || "";

        return new Response(
          JSON.stringify({
            text,
            via: "cloudflare-worker-standalone",
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
          }
        );
      } catch (cfErr) {
        return new Response(
          JSON.stringify({ error: cfErr?.message || "Cloudflare AI error" }),
          {
            status: 500,
            headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
          }
        );
      }
    }

    // 3.5 تجمیع فیدهای واقعی خبرگزاری‌های ایرانی برای بخش اخبار همیارنت
    if (request.method === "GET" && url.pathname === "/api/iran-news") {
      const feedSources = [
        { key: "isna", name: "ایسنا", siteUrl: "https://www.isna.ir", feedUrl: "https://www.isna.ir/rss" },
        { key: "mehr", name: "خبرگزاری مهر", siteUrl: "https://www.mehrnews.com", feedUrl: "https://www.mehrnews.com/rss" },
        { key: "khabaronline", name: "خبرآنلاین", siteUrl: "https://www.khabaronline.ir", feedUrl: "https://www.khabaronline.ir/rss" },
        { key: "tabnak", name: "تابناک", siteUrl: "https://www.tabnak.ir", feedUrl: "https://www.tabnak.ir/fa/rss/allnews" },
        { key: "yjc", name: "باشگاه خبرنگاران جوان", siteUrl: "https://www.yjc.ir", feedUrl: "https://www.yjc.ir/fa/rss/allnews" },
        { key: "asriran", name: "عصر ایران", siteUrl: "https://www.asriran.com", feedUrl: "https://www.asriran.com/fa/rss/allnews" },
        { key: "tasnim", name: "خبرگزاری تسنیم", siteUrl: "https://www.tasnimnews.com", feedUrl: "https://www.tasnimnews.com/fa/rss" }
      ];
      const decodeXml = (value = "") => String(value)
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
        .replace(/\s+/g, " ").trim();
      const tagValue = (xml, tag) => {
        const re = new RegExp("<(?:[\\w.-]+:)?" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?" + tag + "\\s*>", "i");
        return (xml.match(re) || [,""])[1] || "";
      };
      const categoryOf = (text) => {
        const s = String(text || "");
        if (/فوتبال|ورزش|لیگ|تیم ملی|والیبال|بسکتبال|المپیک/.test(s)) return "ورزشی";
        if (/اقتصاد|بورس|ارز|دلار|طلا|بازار|بانک|تورم|قیمت/.test(s)) return "اقتصادی";
        if (/فناوری|هوش مصنوعی|اینترنت|موبایل|علمی|دانش‌بنیان/.test(s)) return "علم و فناوری";
        if (/حادثه|تصادف|زلزله|آتش.?سوزی|هواشناسی|استان|سیل/.test(s)) return "حوادث و استان‌ها";
        if (/فرهنگ|هنر|سینما|کتاب|موسیقی|قرآن/.test(s)) return "فرهنگی";
        if (/جهان|بین.?الملل|آمریکا|اروپا|اسرائیل|غزه|سازمان ملل/.test(s)) return "بین‌الملل";
        if (/اجتماع|سلامت|آموزش|دانشگاه|مدرسه|خانواده/.test(s)) return "اجتماعی";
        return "سیاسی";
      };
      const parseFeed = (xml, source) => {
        const entries = [...String(xml).matchAll(/<(item|entry)(?:\\s[^>]*)?>([\\s\\S]*?)<\\/\\1>/gi)];
        return entries.slice(0, 25).map((match) => {
          const item = match[2];
          const title = decodeXml(tagValue(item, "title"));
          const description = decodeXml(tagValue(item, "description") || tagValue(item, "summary") || tagValue(item, "content"));
          let link = decodeXml(tagValue(item, "link"));
          if (!link) {
            const href = item.match(/<link[^>]+href=["']([^"']+)["']/i);
            link = href ? href[1] : "";
          }
          if (link.startsWith("//")) link = "https:" + link;
          const pubDate = decodeXml(tagValue(item, "pubDate") || tagValue(item, "published") || tagValue(item, "updated") || tagValue(item, "date"));
          const enclosure = item.match(/<(?:enclosure|media:content|media:thumbnail)[^>]+(?:url|href)=["']([^"']+)["']/i);
          const imageInHtml = (tagValue(item, "description") || tagValue(item, "content:encoded") || "").match(/<img[^>]+src=["']([^"']+)["']/i);
          const imageUrl = enclosure?.[1] || imageInHtml?.[1] || undefined;
          const category = decodeXml(tagValue(item, "category"));
          if (!title || !/^https?:\/\//i.test(link)) return null;
          return {
            title, description: description.slice(0, 700), link,
            pubDate: pubDate && !Number.isNaN(Date.parse(pubDate)) ? new Date(pubDate).toISOString() : new Date().toISOString(),
            imageUrl, source: source.name, sourceKey: source.key,
            sourceUrl: source.siteUrl, category: category || categoryOf(title + " " + description)
          };
        }).filter(Boolean);
      };
      try {
        const cacheKey = new Request("https://hamyarnet-worker-cache.local/api/iran-news");
        const cache = caches.default;
        const force = url.searchParams.get("refresh") === "1";
        if (!force) {
          const cached = await cache.match(cacheKey);
          if (cached) return new Response(cached.body, { status: 200, headers: { ...Object.fromEntries(cached.headers), ...corsHeaders } });
        }
        const results = await Promise.all(feedSources.map(async (source) => {
          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 9000);
            const response = await fetch(source.feedUrl, {
              headers: { "User-Agent": "HamyarNet/1.0 RSS Reader", "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*" },
              signal: controller.signal
            });
            clearTimeout(timer);
            if (!response.ok) throw new Error("HTTP " + response.status);
            const xml = await response.text();
            return { source, articles: parseFeed(xml, source), ok: true };
          } catch (error) {
            return { source, articles: [], ok: false };
          }
        }));
        const articles = results.flatMap((result) => result.articles)
          .sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate))
          .filter((article, index, all) => all.findIndex((other) => other.link === article.link) === index)
          .slice(0, 100);
        const sources = feedSources.map((source) => ({
          key: source.key, name: source.name, siteUrl: source.siteUrl,
          count: articles.filter((article) => article.sourceKey === source.key).length
        }));
        const payload = JSON.stringify({
          articles, sources, updatedAt: new Date().toISOString(),
          failedSources: results.filter((result) => !result.ok).map((result) => result.source.key)
        });
        const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=45", ...corsHeaders };
        const output = new Response(payload, { status: 200, headers });
        if (articles.length) await cache.put(cacheKey, output.clone());
        return output;
      } catch (error) {
        return new Response(JSON.stringify({ articles: [], sources: [], updatedAt: new Date().toISOString(), error: error?.message || "RSS aggregation failed" }), {
          status: 502, headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
        });
      }
    }

    // 4. تعیین آدرس مبدأ (Target Origin)
    let target =
      request.headers.get("x-target") ||
      request.headers.get("Target-URL") ||
      request.headers.get("x-upstream");

    let targetPath = url.pathname;

    if (!target && (targetPath.startsWith("/http://") || targetPath.startsWith("/https://"))) {
      const match = targetPath.match(/^\/(https?:\/\/[^\/]+)(.*)$/);
      if (match) {
        target = match[1];
        targetPath = match[2] || "/";
      }
    } else if (!target && targetPath.match(/^\/[a-zA-Z0-9.-]+\.run\.app/)) {
      const match = targetPath.match(/^\/([a-zA-Z0-9.-]+\.run\.app)(.*)$/);
      if (match) {
        target = `https://${match[1]}`;
        targetPath = match[2] || "/";
      }
    }

    const defaultBackend =
      "https://ais-pre-lbkzv33gme7gqllfajei7a-26096892793.us-east1.run.app";

    if (!target) {
      if (
        targetPath.includes("/v1beta/") ||
        targetPath.includes("/v1/") ||
        targetPath.includes("models/") ||
        targetPath.includes("interactions")
      ) {
        target = "https://generativelanguage.googleapis.com";
      } else if (
        targetPath.includes("/drive/") ||
        targetPath.includes("/upload/drive") ||
        targetPath.includes("/files") ||
        targetPath.includes("googleapis.com")
      ) {
        target = "https://www.googleapis.com";
      } else if (targetPath.includes("/oauth2/") || targetPath.includes("/token")) {
        target = "https://oauth2.googleapis.com";
      } else {
        target = defaultBackend;
      }
    }

    target = target.replace(/\/$/, "");
    const targetUrl = new URL(target + targetPath + url.search);

    // 5. پاکسازی و تنظیم هدرها
    const cleanHeaders = new Headers(request.headers);
    cleanHeaders.set("Host", targetUrl.host);
    cleanHeaders.delete("cf-connecting-ip");
    cleanHeaders.delete("cf-ipcountry");
    cleanHeaders.delete("cf-ray");
    cleanHeaders.delete("cf-visitor");
    cleanHeaders.delete("origin");

    // 6. ارسال درخواست به سرور مقصد
    try {
      const targetRequest = new Request(targetUrl.toString(), {
        method: request.method,
        headers: cleanHeaders,
        body: ["GET", "HEAD"].includes(request.method) ? null : await request.blob(),
        redirect: "follow",
      });

      const response = await fetch(targetRequest);
      const responseHeaders = new Headers(response.headers);
      responseHeaders.set("Access-Control-Allow-Origin", request.headers.get("Origin") || "*");
      responseHeaders.set(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, PATCH, OPTIONS"
      );
      responseHeaders.set("Access-Control-Allow-Headers", "*");
      responseHeaders.set("Access-Control-Allow-Credentials", "true");
      responseHeaders.delete("content-security-policy");
      responseHeaders.delete("x-frame-options");

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });
    } catch (err) {
      return new Response(
        JSON.stringify({
          error: "HamyarNet Cloudflare Proxy Connection Error",
          message: err.message,
          destination: targetUrl.toString(),
        }),
        {
          status: 502,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            ...corsHeaders,
          },
        }
      );
    }
  },
};
