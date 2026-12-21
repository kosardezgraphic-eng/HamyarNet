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
            version: "2.6.2",
            timestamp: new Date().toISOString(),
            directAiEnabled: Boolean(env && env.GEMINI_API_KEY),
            message:
              "ورکر کلادفلر فعال است و درخواست‌های هوش مصنوعی جمنای، اوقات شرعی و بک‌اند را مسیریابی می‌کند.",
            supportedModes: [
              "Header-Based (x-target)",
              "Path-Appended (/https://target/path)",
              "Auto-Routing (/v1beta/* -> generativelanguage.googleapis.com)",
              "Standalone Worker AI (/cf-ai)",
              "Aviny Prayer Times (/api/prayer-times?code=1)",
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

    // 2.5. دریافت امن اوقات شرعی از سرویس رسمی آوینی (فقط کد عددی شهر مجاز است)
    if (
      request.method === "GET" &&
      (url.pathname === "/api/prayer-times" || url.pathname === "/prayer-times")
    ) {
      const rawCode = String(url.searchParams.get("code") || "1").trim();
      if (!/^\d{1,5}$/.test(rawCode)) {
        return new Response(JSON.stringify({ error: "Invalid city code" }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
        });
      }
      try {
        const avinyResp = await fetch(`http://prayer.aviny.com/api/prayertimes/${rawCode}`, {
          headers: { "User-Agent": "HamyarNet-Worker" },
          cf: { cacheTtl: 1800, cacheEverything: true },
        });
        if (!avinyResp.ok) {
          throw new Error(`Aviny returned HTTP ${avinyResp.status}`);
        }
        const raw = await avinyResp.json();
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
        return new Response(JSON.stringify(payload), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=1800",
            ...corsHeaders,
          },
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: "خطا در دریافت اوقات شرعی از سرور آوینی" }),
          {
            status: 502,
            headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
          }
        );
      }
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
      const redactSecrets = (msg) =>
        String(msg || "")
          .replace(/AIza[A-Za-z0-9_-]{10,}/g, "[REDACTED]")
          .replace(/AQ\.[A-Za-z0-9._-]{10,}/g, "[REDACTED]")
          .replace(/([?&]key=)[^&\s]+/gi, "$1[REDACTED]");

      try {
        const cleanApiKey = String(env?.GEMINI_API_KEY || "")
          .trim()
          .replace(/^["']|["']$/g, "");

        if (!cleanApiKey) {
          return new Response(
            JSON.stringify({
              error:
                "متغیر GEMINI_API_KEY در بخش Settings > Variables and Secrets ورکر کلادفلر تعریف نشده است.",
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
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": cleanApiKey,
            },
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

        const geminiJson = await geminiResp.json().catch(() => ({}));
        if (!geminiResp.ok) {
          const safeErr = redactSecrets(
            geminiJson?.error?.message || "خطا از سمت سرویس جمنای"
          );
          const isAuthErr =
            geminiResp.status === 403 ||
            (geminiResp.status === 400 && /key/i.test(safeErr)) ||
            /leaked|API_KEY_INVALID|API key|PERMISSION_DENIED/i.test(safeErr);
          return new Response(
            JSON.stringify({
              error: isAuthErr
                ? "کلید GEMINI_API_KEY در ورکر کلادفلر نامعتبر یا مسدود شده است. لطفاً کلید معتبر را در Settings > Variables and Secrets کلادفلر بررسی کنید."
                : safeErr,
              details: safeErr,
              reason: geminiJson?.error?.details?.[0]?.reason || "",
              status: geminiResp.status,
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

        if (!text) {
          return new Response(
            JSON.stringify({ error: "پاسخ متنی از مدل جمنای دریافت نشد." }),
            {
              status: 502,
              headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
            }
          );
        }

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
          JSON.stringify({ error: redactSecrets(cfErr?.message || "Cloudflare AI error") }),
          {
            status: 500,
            headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
          }
        );
      }
    }

    // 4. Resolve and strictly limit proxy targets to AI services.
    let target =
      request.headers.get("x-target") ||
      request.headers.get("Target-URL") ||
      request.headers.get("x-upstream");

    let targetPath = url.pathname;
    const defaultBackend =
      "https://ais-pre-lbkzv33gme7gqllfajei7a-26096892793.us-east1.run.app";

    if (!target && (
      targetPath.includes("/v1beta/") ||
      targetPath.includes("/v1/") ||
      targetPath.includes("models/") ||
      targetPath.includes("interactions")
    )) {
      target = "https://generativelanguage.googleapis.com";
    }

    if (!target && targetPath.startsWith("/api/chat")) {
      target = defaultBackend;
    }

    if (!target) {
      return new Response(JSON.stringify({
        error: "This Worker is reserved for AI requests.",
        allowed: ["Gemini API", "HamyarNet AI chat"]
      }), {
        status: 403,
        headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
      });
    }

    target = target.replace(/\/$/, "");
    const targetUrl = new URL(target + targetPath + url.search);
    const isGeminiTarget = targetUrl.origin === "https://generativelanguage.googleapis.com";
    const isAiBackendTarget =
      targetUrl.origin === defaultBackend &&
      targetUrl.pathname.startsWith("/api/chat");

    if (!isGeminiTarget && !isAiBackendTarget) {
      return new Response(JSON.stringify({
        error: "Blocked: Cloudflare Worker only proxies Gemini and HamyarNet AI chat."
      }), {
        status: 403,
        headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
      });
    }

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
