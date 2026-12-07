/**
 * ============================================================================
 * Universal Cloudflare Worker Proxy for NetCafé Pro Dashboard
 * Domain: https://gemini-iran-proxy.kosardezgraphic.workers.dev/
 * ============================================================================
 * 
 * این اسکریپت پیشرفته پروکسی کلادفلر (Cloudflare Worker) امکان دور زدن تحریم‌ها
 * و محدودیت‌های اینترنتی را برای هوش مصنوعی Gemini، گوگل درایو و Backend برنامه فراهم می‌کند.
 * 
 * نحوه استفاده در Cloudflare Dashboard:
 * 1. وارد پنل Cloudflare شده و به قسمت Workers & Pages بروید.
 * 2. روی ورکر خود (gemini-iran-proxy) کلیک کرده و گزینه "Edit Code" را بزنید.
 * 3. تمام کد قبلی را پاک کرده و کد زیر را جایگزین و "Save and Deploy" کنید.
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 1. مدیریت درخواست‌های پیش‌پرواز CORS (OPTIONS)
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": request.headers.get("Origin") || "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
          "Access-Control-Allow-Headers": request.headers.get("Access-Control-Request-Headers") || "*",
          "Access-Control-Allow-Credentials": "true",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    // 2. صفحه وضعیت برای بررسی زنده در مرورگر (وقتی مستقیم دامنه ورکر باز می‌شود)
    if (url.pathname === "/" || url.pathname === "") {
      return new Response(
        JSON.stringify({
          status: "online",
          service: "NetCafé Pro Universal Proxy Worker",
          version: "2.5.0",
          timestamp: new Date().toISOString(),
          message: "پروکسی کلادفلر با موفقیت فعال است و تمام درخواست‌های جمنای، گوگل درایو و بک‌اند را پاسخ می‌دهد.",
          supportedModes: ["Header-Based (x-target)", "Path-Appended (/https://target/path)", "Auto-Routing"]
        }, null, 2),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    }

    // 3. تعیین آدرس مبدأ (Target Origin)
    let target = request.headers.get("x-target") || 
                 request.headers.get("Target-URL") || 
                 request.headers.get("x-upstream");

    let targetPath = url.pathname;

    // اگر آدرس مقصد به صورت Path-Appended درون URL پاس داده شده باشد (مانند /https://ais-pre.../api/health)
    if (!target && (targetPath.startsWith("/http://") || targetPath.startsWith("/https://"))) {
      const match = targetPath.match(/^\/(https?:\/\/[^\/]+)(.*)$/);
      if (match) {
        target = match[1];
        targetPath = match[2] || "/";
      }
    } else if (!target && targetPath.match(/^\/[a-zA-Z0-9.-]+\.run\.app/)) {
      // اگر بدون http پاس داده شده باشد (مانند /ais-pre-lbkzv...run.app/api/health)
      const match = targetPath.match(/^\/([a-zA-Z0-9.-]+\.run\.app)(.*)$/);
      if (match) {
        target = `https://${match[1]}`;
        targetPath = match[2] || "/";
      }
    }

    // آدرس پیش‌فرض بک‌اند Cloud Run برنامه NetCafé Pro
    const defaultBackend = "https://ais-pre-lbkzv33gme7gqllfajei7a-26096892793.us-east1.run.app";

    // مسیردهی هوشمند بر اساس پث در صورت مشخص نبودن Target
    if (!target) {
      if (targetPath.includes("/v1beta/") || targetPath.includes("/v1/") || targetPath.includes("models/")) {
        target = "https://generativelanguage.googleapis.com";
      } else if (targetPath.includes("/drive/") || targetPath.includes("/upload/drive") || targetPath.includes("/files") || targetPath.includes("googleapis.com")) {
        target = "https://www.googleapis.com";
      } else if (targetPath.includes("/oauth2/") || targetPath.includes("/token")) {
        target = "https://oauth2.googleapis.com";
      } else {
        target = defaultBackend;
      }
    }

    // پاکسازی انتهای آدرس target
    target = target.replace(/\/$/, "");

    // 4. ساخت URL نهایی جهت ارسال درخواست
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

      // 7. تنظیم هدرهای پاسخ با CORS باز جهت جلوگیری از بلاک شدن در مرورگر
      const responseHeaders = new Headers(response.headers);
      responseHeaders.set("Access-Control-Allow-Origin", request.headers.get("Origin") || "*");
      responseHeaders.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
      responseHeaders.set("Access-Control-Allow-Headers", "*");
      responseHeaders.set("Access-Control-Allow-Credentials", "true");

      // حذف هدرهای امنیتی سخت‌گیرانه که مانع نمایش در آی‌فریم یا افزونه می‌شوند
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
          error: "Cafenet Cloudflare Proxy Connection Error", 
          message: err.message,
          destination: targetUrl.toString() 
        }), 
        {
          status: 502,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
          }
        }
      );
    }
  }
};
