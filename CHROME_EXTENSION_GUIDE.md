
# راهنمای تبدیل پروژه به افزونه گوگل کروم (Chrome Extension)

برای استفاده از این داشبورد به عنوان صفحه پیش‌فرض (New Tab) گوگل کروم، مراحل زیر را به دقت انجام دهید.

## مرحله ۱: آماده‌سازی محیط لوکال
از آنجا که افزونه‌های کروم باید بیلد شوند، شما باید این کدها را روی کامپیوتر خود اجرا کنید.
1. نرم‌افزار **Node.js** را نصب کنید.
2. یک ترمینال (CMD یا PowerShell) باز کنید.
3. یک پروژه جدید Vite با دستور زیر بسازید:
   ```bash
   npm create vite@latest netcafe-dashboard -- --template react-ts
   ```
4. وارد پوشه شوید:
   ```bash
   cd netcafe-dashboard
   ```

## مرحله ۲: نصب وابستگی‌ها
تمام کتابخانه‌های استفاده شده در پروژه را نصب کنید:
```bash
npm install lucide-react @google/genai html2canvas jspdf xlsx
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

## مرحله ۳: انتقال فایل‌ها
فایل‌های موجود در این پروژه را به صورت زیر در پروژه لوکال خود کپی کنید:
1. محتویات فایل `index.html` را در فایل `index.html` پروژه کپی کنید.
2. فایل `manifest.json` که در این پروژه ایجاد شده را در پوشه `public` کپی کنید.
3. تمام فایل‌های داخل پوشه `src` (مانند `App.tsx`, `index.tsx`, پوشه `components`, `utils`, `types.ts`) را به پوشه `src` پروژه لوکال منتقل کنید.

**نکته مهم:** در فایل `vite.config.ts` خود، تنظیمات بیلد را برای پشتیبانی از مسیرهای نسبی تغییر دهید (اختیاری اما توصیه می‌شود):
```ts
export default defineConfig({
  base: './',
  plugins: [react()],
})
```

## مرحله ۴: تنظیم Tailwind CSS
در فایل `tailwind.config.js` مطمئن شوید که مسیر فایل‌ها درست است:
```js
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Vazirmatn', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
```
و در فایل `src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

## مرحله ۵: خروجی گرفتن (Build)
دستور زیر را در ترمینال اجرا کنید تا فایل‌های نهایی ساخته شوند:
```bash
npm run build
```
پس از اتمام، یک پوشه به نام `dist` ایجاد می‌شود.

## مرحله ۶: نصب در گوگل کروم
1. مرورگر کروم را باز کنید و به آدرس `chrome://extensions` بروید.
2. گزینه **Developer mode** را در بالا سمت راست فعال کنید.
3. روی دکمه **Load unpacked** کلیک کنید.
4. پوشه `dist` که در مرحله ۵ ساخته شد را انتخاب کنید.

تکریک! حالا هر بار که تب جدید (New Tab) باز کنید، داشبورد NetCafé Pro نمایش داده می‌شود.

---
**نکات تکمیلی:**
- برای استفاده از هوش مصنوعی Gemini، باید کلید API خود را در فایل `.env` لوکال یا مستقیماً در کد قرار دهید (چون در افزونه کروم `process.env` به شیوه متفاوتی کار می‌کند، بهتر است از `VITE_API_KEY` استفاده کنید).
- اگر آیکون‌ها نمایش داده نشدند، مطمئن شوید پوشه `icons` و فایل‌های png داخل پوشه `public` وجود دارند (یا بخش icons را از manifest.json حذف کنید).
