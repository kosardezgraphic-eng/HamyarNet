/**
 * داده‌های سایت‌های پرکاربرد ایران برای صفحه شروع «همیار وب»
 * این فهرست پیش‌فرض است؛ کاربر می‌تواند از داخل کامپوننت PopularSites
 * سایت اضافه/حذف کند و تغییرات در localStorage ذخیره می‌شود.
 */

export interface PopularSite {
  id: string;
  title: string;
  url: string;
  category: string; // کلید دسته‌بندی
  hot?: boolean; // نمایش در ردیف «پیشنهادها»
  custom?: boolean; // ساخته کاربر
}

export interface SiteCategory {
  id: string;
  title: string;
  icon: string; // نام آیکون (lucide) — در کامپوننت نگاشت می‌شود
}

export const SITE_CATEGORIES: SiteCategory[] = [
  { id: 'google', title: 'گوگل و سرویس‌ها', icon: 'Globe' },
  { id: 'ai', title: 'هوش مصنوعی', icon: 'Sparkles' },
  { id: 'shop', title: 'خرید و فروشگاه', icon: 'ShoppingBag' },
  { id: 'news', title: 'اخبار و رسانه', icon: 'Newspaper' },
  { id: 'video', title: 'ویدیو و سرگرمی', icon: 'Clapperboard' },
  { id: 'social', title: 'شبکه‌های اجتماعی', icon: 'Users' },
  { id: 'services', title: 'خدمات و حمل‌ونقل', icon: 'Car' },
  { id: 'gov', title: 'خدمات دولتی', icon: 'Landmark' },
  { id: 'edu', title: 'آموزش و کاریابی', icon: 'GraduationCap' },
];

export const DEFAULT_POPULAR_SITES: PopularSite[] = [
  // ---------- گوگل و سرویس‌ها ----------
  { id: 'g-search', title: 'جستجوی گوگل', url: 'https://www.google.com', category: 'google', hot: true },
  { id: 'g-gmail', title: 'جی‌میلی', url: 'https://mail.google.com', category: 'google', hot: true },
  { id: 'g-youtube', title: 'یوتیوب', url: 'https://www.youtube.com', category: 'google', hot: true },
  { id: 'g-maps', title: 'نقشه گوگل', url: 'https://maps.google.com', category: 'google' },
  { id: 'g-drive', title: 'گوگل درایو', url: 'https://drive.google.com', category: 'google' },
  { id: 'g-translate', title: 'مترجم گوگل', url: 'https://translate.google.com', category: 'google' },
  { id: 'g-photos', title: 'گوگل عکس', url: 'https://photos.google.com', category: 'google' },
  { id: 'g-play', title: 'گوگل پلی', url: 'https://play.google.com', category: 'google' },
  { id: 'g-news', title: 'گوگل نیوز', url: 'https://news.google.com', category: 'google' },
  { id: 'g-scholar', title: 'گوگل اسکالر', url: 'https://scholar.google.com', category: 'google' },
  { id: 'g-calendar', title: 'تقویم گوگل', url: 'https://calendar.google.com', category: 'google' },
  { id: 'g-docs', title: 'گوگل داکس', url: 'https://docs.google.com', category: 'google' },

  // ---------- هوش مصنوعی ----------
  { id: 'ai-chatgpt', title: 'ChatGPT', url: 'https://chatgpt.com', category: 'ai', hot: true },
  { id: 'ai-gemini', title: 'Gemini', url: 'https://gemini.google.com', category: 'ai', hot: true },
  { id: 'ai-gapgpt', title: 'گپ‌جی‌پی‌تی', url: 'https://gapgpt.com', category: 'ai', hot: true },
  { id: 'ai-claude', title: 'Claude', url: 'https://claude.ai', category: 'ai' },
  { id: 'ai-deepseek', title: 'DeepSeek', url: 'https://chat.deepseek.com', category: 'ai' },
  { id: 'ai-copilot', title: 'Copilot', url: 'https://copilot.microsoft.com', category: 'ai' },
  { id: 'ai-grok', title: 'Grok', url: 'https://grok.com', category: 'ai' },
  { id: 'ai-perplexity', title: 'Perplexity', url: 'https://www.perplexity.ai', category: 'ai' },
  { id: 'ai-leonardo', title: 'Leonardo AI', url: 'https://leonardo.ai', category: 'ai' },
  { id: 'ai-character', title: 'Character AI', url: 'https://character.ai', category: 'ai' },

  // ---------- خرید و فروشگاه ----------
  { id: 's-digikala', title: 'دیجی‌کالا', url: 'https://www.digikala.com', category: 'shop', hot: true },
  { id: 's-torob', title: 'ترب', url: 'https://torob.com', category: 'shop', hot: true },
  { id: 's-basalam', title: 'باسلام', url: 'https://basalam.com', category: 'shop' },
  { id: 's-emalls', title: 'ایمالز', url: 'https://emalls.ir', category: 'shop' },
  { id: 's-modiseh', title: 'مدیسه', url: 'https://www.modiseh.com', category: 'shop' },
  { id: 's-khanoumi', title: 'خانومی', url: 'https://www.khanoumi.com', category: 'shop' },
  { id: 's-technolife', title: 'تکنولایف', url: 'https://www.technolife.com', category: 'shop' },
  { id: 's-digistyle', title: 'دیجی‌استایل', url: 'https://www.digistyle.com', category: 'shop' },
  { id: 's-digipay', title: 'دیجی‌پی', url: 'https://www.mydigipay.com', category: 'shop' },
  { id: 's-snapp-shop', title: 'اسنپ‌شاپ', url: 'https://shop.snapp.ir', category: 'shop' },

  // ---------- اخبار و رسانه ----------
  { id: 'n-fars', title: 'خبرگزاری فارس', url: 'https://www.farsnews.ir', category: 'news', hot: true },
  { id: 'n-tasnim', title: 'خبرگزاری تسنیم', url: 'https://www.tasnimnews.com', category: 'news', hot: true },
  { id: 'n-mehr', title: 'خبرگزاری مهر', url: 'https://www.mehrnews.com', category: 'news' },
  { id: 'n-isna', title: 'ایسنا', url: 'https://www.isna.ir', category: 'news' },
  { id: 'n-irna', title: 'ایرنا', url: 'https://www.irna.ir', category: 'news' },
  { id: 'n-khabaronline', title: 'خبرآنلاین', url: 'https://www.khabaronline.ir', category: 'news' },
  { id: 'n-tabnak', title: 'تابناک', url: 'https://www.tabnak.ir', category: 'news' },
  { id: 'n-varzesh3', title: 'ورزش سه', url: 'https://www.varzesh3.com', category: 'news' },
  { id: 'n-donya', title: 'دنیای اقتصاد', url: 'https://donya-e-eqtesad.com', category: 'news' },
  { id: 'n-eghtesadonline', title: 'اقتصاد آنلاین', url: 'https://www.eghtesadonline.com', category: 'news' },
  { id: 'n-hamshahri', title: 'همشهری آنلاین', url: 'https://www.hamshahrionline.ir', category: 'news' },
  { id: 'n-jamejam', title: 'جام جم', url: 'https://jamejamonline.ir', category: 'news' },
  { id: 'n-fararu', title: 'فرارو', url: 'https://fararu.com', category: 'news' },
  { id: 'n-mashregh', title: 'مشرق', url: 'https://www.mashreghnews.ir', category: 'news' },

  // ---------- ویدیو و سرگرمی ----------
  { id: 'v-aparat', title: 'آپارات', url: 'https://www.aparat.com', category: 'video', hot: true },
  { id: 'v-filimo', title: 'فیلیمو', url: 'https://www.filimo.com', category: 'video', hot: true },
  { id: 'v-namava', title: 'نماوا', url: 'https://www.namava.ir', category: 'video' },
  { id: 'v-filmnet', title: 'فیلم‌نت', url: 'https://filmnet.ir', category: 'video' },
  { id: 'v-telewebion', title: 'تلوبیون', url: 'https://telewebion.com', category: 'video' },
  { id: 'v-anten', title: 'آنتن', url: 'https://www.anten.ir', category: 'video' },
  { id: 'v-rubika-video', title: 'روبیکا', url: 'https://rubika.ir', category: 'video' },

  // ---------- شبکه‌های اجتماعی ----------
  { id: 'so-instagram', title: 'اینستاگرام', url: 'https://www.instagram.com', category: 'social', hot: true },
  { id: 'so-telegram', title: 'تلگرام', url: 'https://web.telegram.org', category: 'social', hot: true },
  { id: 'so-whatsapp', title: 'واتس‌اپ', url: 'https://web.whatsapp.com', category: 'social' },
  { id: 'so-x', title: 'ایکس (توییتر)', url: 'https://x.com', category: 'social' },
  { id: 'so-linkedin', title: 'لینکدین', url: 'https://www.linkedin.com', category: 'social' },
  { id: 'so-eitaa', title: 'ایتا', url: 'https://web.eitaa.com', category: 'social' },
  { id: 'so-soroush', title: 'سروش پلاس', url: 'https://web.soroushplus.ir', category: 'social' },
  { id: 'so-bale', title: 'بله', url: 'https://web.bale.ai', category: 'social' },
  { id: 'so-rubika', title: 'روبیکا', url: 'https://rubika.ir', category: 'social' },

  // ---------- خدمات و حمل‌ونقل ----------
  { id: 'sv-snapp', title: 'اسنپ', url: 'https://snapp.ir', category: 'services', hot: true },
  { id: 'sv-tap30', title: 'تپسی', url: 'https://tap30.ir', category: 'services', hot: true },
  { id: 'sv-divar', title: 'دیوار', url: 'https://divar.ir', category: 'services' },
  { id: 'sv-sheypoor', title: 'شیپور', url: 'https://www.sheypoor.com', category: 'services' },
  { id: 'sv-bazaar', title: 'کافه‌بازار', url: 'https://cafebazaar.ir', category: 'services' },
  { id: 'sv-myket', title: 'مایکت', url: 'https://myket.ir', category: 'services' },
  { id: 'sv-724', title: '۷۲۴', url: 'https://724.ir', category: 'services' },
  { id: 'sv-hamkade', title: 'همکده', url: 'https://hamkade.com', category: 'services' },
  { id: 'sv-snappfood', title: 'اسنپ‌فود', url: 'https://food.snapp.ir', category: 'services' },

  // ---------- خدمات دولتی ----------
  { id: 'gv-my.gov', title: 'پنجره ملی دولت', url: 'https://my.gov.ir', category: 'gov', hot: true },
  { id: 'gv-sana', title: 'سامانه ثنا', url: 'https://sana.adliran.ir', category: 'gov' },
  { id: 'gv-tamin', title: 'تامین اجتماعی', url: 'https://eservices.tamin.ir', category: 'gov' },
  { id: 'gv-sanjesh', title: 'سازمان سنجش', url: 'https://sanjesh.org', category: 'gov' },
  { id: 'gv-post', title: 'رهگیری مرسولات پستی', url: 'https://tracking.post.ir', category: 'gov' },
  { id: 'gv-tax', title: 'درگاه مالیاتی', url: 'https://my.tax.gov.ir', category: 'gov' },
  { id: 'gv-sahamedalat', title: 'سامانه سهام عدالت', url: 'https://sahamedalat.ir', category: 'gov' },
  { id: 'gv-sakha', title: 'سامانه سخا', url: 'https://sakha.epolice.ir', category: 'gov' },
  { id: 'gv-bimehsalamat', title: 'بیمه سلامت', url: 'https://ihio.gov.ir', category: 'gov' },
  { id: 'gv-adliran', title: 'عدل ایران', url: 'https://adliran.ir', category: 'gov' },

  // ---------- آموزش و کاریابی ----------
  { id: 'e-maktab', title: 'مکتب‌خونه', url: 'https://maktabkhooneh.org', category: 'edu' },
  { id: 'e-faradars', title: 'فرادرس', url: 'https://faradars.org', category: 'edu' },
  { id: 'e-estekhdam', title: 'ای‌استخدام', url: 'https://e-estekhdam.com', category: 'edu' },
  { id: 'e-iranestekhdam', title: 'ایران استخدام', url: 'https://iranestekhdam.ir', category: 'edu' },
  { id: 'e-quera', title: 'کوئرا', url: 'https://quera.ir', category: 'edu' },
  { id: 'e-github', title: 'گیت‌هاب', url: 'https://github.com', category: 'edu' },
  { id: 'e-wiki', title: 'ویکی‌پدیای فارسی', url: 'https://fa.wikipedia.org', category: 'edu' },
  { id: 'e-stackoverflow', title: 'استک‌اور‌فلو', url: 'https://stackoverflow.com', category: 'edu' },
  { id: 'e-time', title: 'سایت تایم', url: 'https://time.ir', category: 'edu' },
];

/** ردیف «پیشنهادها» — سایت‌های داغ و پرکاربردتر */
export const HOT_SITE_IDS = DEFAULT_POPULAR_SITES.filter((s) => s.hot).map((s) => s.id);
