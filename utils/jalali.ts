
export function toJalali(date: Date) {
  const g_y = date.getFullYear();
  const g_m = date.getMonth() + 1;
  const g_d = date.getDate();

  const g_days_in_month = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const j_days_in_month = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];

  let gy = g_y - 1600;
  let gm = g_m - 1;
  let gd = g_d - 1;

  let g_day_no = 365 * gy + Math.floor((gy + 3) / 4) - Math.floor((gy + 99) / 100) + Math.floor((gy + 399) / 400);

  for (let i = 0; i < gm; ++i) g_day_no += g_days_in_month[i];
  if (gm > 1 && ((gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0)) g_day_no++;
  g_day_no += gd;

  let j_day_no = g_day_no - 79;
  let j_np = Math.floor(j_day_no / 12053);
  j_day_no = j_day_no % 12053;

  let jy = 979 + 33 * j_np + 4 * Math.floor(j_day_no / 1461);
  j_day_no %= 1461;

  if (j_day_no >= 366) {
    jy += Math.floor((j_day_no - 1) / 365);
    j_day_no = (j_day_no - 1) % 365;
  }

  let i = 0;
  for (i = 0; i < 11 && j_day_no >= j_days_in_month[i]; ++i) j_day_no -= j_days_in_month[i];
  
  const jm = i + 1;
  const jd = j_day_no + 1;

  const monthNames = [
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
  ];

  const days = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه"];
  const dayName = days[date.getDay()];

  return {
    jy,
    jm,
    jd,
    monthName: monthNames[jm - 1],
    dayName,
    fullDate: `${dayName} ${jd} ${monthNames[jm - 1]} ${jy}`,
    dayOfWeek: date.getDay()
  };
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): Date {
  let sal_a, gy, gm, gd, days;
  jy += 1595;
  days = -355668 + (365 * jy) + (Math.floor(jy / 33) * 8) + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
  gy = 400 * Math.floor(days / 146097);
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
  gd = days + 1;
  sal_a = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0) ? 29 : 28), 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm];
  return new Date(gy, gm - 1, gd);
}

export const getEvents = (day: number, month: number) => {
    const events: Record<string, string[]> = {
        "1-1": ["عید نوروز"],
        "1-2": ["عید نوروز"],
        "1-3": ["عید نوروز"],
        "1-4": ["عید نوروز"],
        "1-12": ["روز جمهوری اسلامی ایران"],
        "1-13": ["روز طبیعت"],
        "11-22": ["پیروزی انقلاب اسلامی"],
        "12-29": ["روز ملی شدن صنعت نفت"]
    };
    return events[`${month}-${day}`] || [];
};

export const SOLAR_OCCASIONS: Record<string, { title: string; isHoliday: boolean }[]> = {
    "1-1": [{ title: "عید نوروز", isHoliday: true }],
    "1-2": [{ title: "عید نوروز", isHoliday: true }],
    "1-3": [{ title: "عید نوروز", isHoliday: true }],
    "1-4": [{ title: "عید نوروز", isHoliday: true }],
    "1-12": [{ title: "روز جمهوری اسلامی ایران", isHoliday: true }],
    "1-13": [{ title: "روز طبیعت", isHoliday: true }],
    "1-18": [{ title: "روز سلامتی (روز جهانی بهداشت)", isHoliday: false }],
    "1-25": [{ title: "روز بزرگداشت عطار نیشابوری", isHoliday: false }],
    "1-29": [{ title: "روز ارتش جمهوری اسلامی ایران", isHoliday: false }],
    "2-1": [{ title: "روز بزرگداشت سعدی شیرازی", isHoliday: false }],
    "2-3": [{ title: "روز بزرگداشت شیخ بهایی / روز معمار", isHoliday: false }],
    "2-10": [{ title: "روز ملی خلیج فارس", isHoliday: false }],
    "2-12": [{ title: "روز معلم (شهادت استاد مطهری)", isHoliday: false }],
    "2-15": [{ title: "روز بزرگداشت شیراز", isHoliday: false }],
    "2-25": [{ title: "روز بزرگداشت حکیم فردوسی", isHoliday: false }],
    "2-28": [{ title: "روز بزرگداشت حکیم خیام", isHoliday: false }],
    "3-1": [{ title: "روز بزرگداشت ملاصدرا", isHoliday: false }],
    "3-3": [{ title: "فتح خرمشهر در عملیات بیت‌المقدس / روز مقاومت", isHoliday: false }],
    "3-14": [{ title: "رحلت جانگداز حضرت امام خمینی (ره)", isHoliday: true }],
    "3-15": [{ title: "قیام خونین ۱۵ خرداد", isHoliday: true }],
    "3-20": [{ title: "روز جهانی صنایع دستی", isHoliday: false }],
    "4-1": [{ title: "روز اصناف", isHoliday: false }],
    "4-10": [{ title: "روز صنعت و معدن", isHoliday: false }],
    "4-14": [{ title: "روز قلم", isHoliday: false }],
    "4-25": [{ title: "روز بهزیستی و تامین اجتماعی", isHoliday: false }],
    "5-8": [{ title: "روز بزرگداشت سهروردی (شیخ اشراق)", isHoliday: false }],
    "5-14": [{ title: "صدور فرمان مشروطیت", isHoliday: false }],
    "5-17": [{ title: "روز خبرنگار", isHoliday: false }],
    "5-28": [{ title: "سالروز کودتای ۲۸ مرداد", isHoliday: false }],
    "6-1": [{ title: "روز پزشک / بزرگداشت ابوعلی سینا", isHoliday: false }],
    "6-4": [{ title: "روز کارمند", isHoliday: false }],
    "6-5": [{ title: "روز بزرگداشت زکریای رازی / روز داروسازی", isHoliday: false }],
    "6-12": [{ title: "روز مبارزه با استعمار انگلیس", isHoliday: false }],
    "6-21": [{ title: "روز ملی سینما", isHoliday: false }],
    "6-27": [{ title: "روز شعر و ادب فارسی / بزرگداشت استاد شهریار", isHoliday: false }],
    "7-8": [{ title: "بزرگداشت مولوی (جلال‌الدین محمد بلخی)", isHoliday: false }],
    "7-13": [{ title: "روز نیروی انتظامی", isHoliday: false }],
    "7-14": [{ title: "روز دامپزشکی", isHoliday: false }],
    "7-16": [{ title: "روز ملی کودک", isHoliday: false }],
    "7-20": [{ title: "روز بزرگداشت حافظ شیرازی", isHoliday: false }],
    "7-24": [{ title: "روز ملی پارالمپیک", isHoliday: false }],
    "7-26": [{ title: "روز تربیت بدنی و ورزش", isHoliday: false }],
    "8-1": [{ title: "روز بزرگداشت ابوریحان بیرونی", isHoliday: false }],
    "8-7": [{ title: "روز بزرگداشت کوروش بزرگ", isHoliday: false }],
    "8-8": [{ title: "روز نوجوان / بسیج دانش‌آموزی", isHoliday: false }],
    "8-13": [{ title: "روز ملی مبارزه با استکبار جهانی / روز دانش‌آموز", isHoliday: false }],
    "8-24": [{ title: "روز کتاب و کتابخوانی / بزرگداشت علامه طباطبایی", isHoliday: false }],
    "9-5": [{ title: "روز تشکیل بسیج مستضعفین", isHoliday: false }],
    "9-7": [{ title: "روز نیروی دریایی", isHoliday: false }],
    "9-10": [{ title: "روز مجلس / شهادت سید حسن مدرس", isHoliday: false }],
    "9-16": [{ title: "روز دانشجو", isHoliday: false }],
    "9-25": [{ title: "روز پژوهش", isHoliday: false }],
    "9-30": [{ title: "شب یلدا", isHoliday: false }],
    "10-5": [{ title: "روز ملی ایمنی در برابر زلزله", isHoliday: false }],
    "10-9": [{ title: "روز میثاق امت با ولایت", isHoliday: false }],
    "10-19": [{ title: "سالروز قیام خونین مردم قم", isHoliday: false }],
    "10-20": [{ title: "سالروز شهادت امیرکبیر به فرمان ناصرالدین شاه", isHoliday: false }],
    "10-29": [{ title: "روز ملی هوای پاک", isHoliday: false }],
    "11-12": [{ title: "بازگشت امام خمینی (ره) به ایران / آغاز دهه فجر", isHoliday: false }],
    "11-19": [{ title: "روز نیروی هوایی", isHoliday: false }],
    "11-22": [{ title: "سالروز پیروزی انقلاب اسلامی ایران", isHoliday: true }],
    "11-29": [{ title: "سالروز قیام مردم تبریز", isHoliday: false }],
    "12-5": [{ title: "روز مهندس / بزرگداشت خواجه نصیرالدین طوسی", isHoliday: false }],
    "12-15": [{ title: "روز درختکاری / آغاز هفته منابع طبیعی", isHoliday: false }],
    "12-22": [{ title: "روز بزرگداشت شهدا", isHoliday: false }],
    "12-25": [{ title: "روز بزرگداشت پروین اعتصامی", isHoliday: false }],
    "12-29": [{ title: "سالروز ملی شدن صنعت نفت ایران", isHoliday: true }]
};

export const LUNAR_OCCASIONS: Record<string, { title: string; isHoliday: boolean }[]> = {
    "1-9": [{ title: "تاسوعای حسینی", isHoliday: true }],
    "1-10": [{ title: "عاشورای حسینی", isHoliday: true }],
    "1-12": [{ title: "شهادت امام زین‌العابدین (ع)", isHoliday: false }],
    "1-25": [{ title: "شهادت امام سجاد (ع)", isHoliday: false }],
    "2-20": [{ title: "اربعین حسینی", isHoliday: true }],
    "2-28": [{ title: "رحلت پیامبر اکرم (ص) و شهادت امام حسن مجتبی (ع)", isHoliday: true }],
    "2-30": [{ title: "شهادت امام رضا (ع)", isHoliday: true }],
    "3-8": [{ title: "شهادت امام حسن عسکری (ع)", isHoliday: true }],
    "3-12": [{ title: "میلاد پیامبر اکرم (ص) به روایت اهل سنت", isHoliday: false }],
    "3-17": [{ title: "میلاد پیامبر اکرم (ص) و امام جعفر صادق (ع)", isHoliday: true }],
    "4-8": [{ title: "ولادت امام حسن عسکری (ع)", isHoliday: false }],
    "4-10": [{ title: "وفات حضرت معصومه (س)", isHoliday: false }],
    "5-5": [{ title: "ولادت حضرت زینب (س) و روز پرستار", isHoliday: false }],
    "5-13": [{ title: "شهادت حضرت فاطمه زهرا (س) (روایت ۷۵ روز)", isHoliday: false }],
    "6-3": [{ title: "شهادت حضرت فاطمه زهرا (س)", isHoliday: true }],
    "6-20": [{ title: "ولادت حضرت فاطمه زهرا (س) و روز زن", isHoliday: false }],
    "7-1": [{ title: "ولادت امام محمد باقر (ع)", isHoliday: false }],
    "7-3": [{ title: "شهادت امام علی النقی الهادی (ع)", isHoliday: false }],
    "7-10": [{ title: "ولادت امام محمد تقی جوادالائمه (ع)", isHoliday: false }],
    "7-13": [{ title: "ولادت امیرالمومنین علی بن ابی‌طالب (ع) و روز پدر", isHoliday: true }],
    "7-25": [{ title: "شهادت امام موسی کاظم (ع)", isHoliday: false }],
    "7-27": [{ title: "مبعث حضرت رسول اکرم (ص)", isHoliday: true }],
    "8-3": [{ title: "ولادت امام حسین (ع) و روز پاسدار", isHoliday: false }],
    "8-4": [{ title: "ولادت حضرت ابوالفضل العباس (ع) و روز جانباز", isHoliday: false }],
    "8-5": [{ title: "ولادت امام زین‌العابدین (ع)", isHoliday: false }],
    "8-15": [{ title: "ولادت حضرت قائم (عج) (نیمه شعبان)", isHoliday: true }],
    "9-15": [{ title: "ولادت امام حسن مجتبی (ع)", isHoliday: false }],
    "9-19": [{ title: "ضربت خوردن حضرت علی (ع)", isHoliday: false }],
    "9-21": [{ title: "شهادت امیرالمومنین علی (ع)", isHoliday: true }],
    "10-1": [{ title: "عید سعید فطر", isHoliday: true }],
    "10-2": [{ title: "تعطیل به مناسبت عید سعید فطر", isHoliday: true }],
    "10-25": [{ title: "شهادت امام جعفر صادق (ع)", isHoliday: true }],
    "11-1": [{ title: "ولادت حضرت معصومه (س) و روز دختر", isHoliday: false }],
    "11-11": [{ title: "ولادت امام رضا (ع)", isHoliday: false }],
    "11-30": [{ title: "شهادت امام محمد تقی (ع)", isHoliday: false }],
    "12-1": [{ title: "ازدواج حضرت علی (ع) و حضرت فاطمه (س)", isHoliday: false }],
    "12-7": [{ title: "شهادت امام محمد باقر (ع)", isHoliday: false }],
    "12-9": [{ title: "روز عرفه (روز نیایش)", isHoliday: false }],
    "12-10": [{ title: "عید سعید قربان", isHoliday: true }],
    "12-15": [{ title: "ولادت امام علی النقی الهادی (ع)", isHoliday: false }],
    "12-18": [{ title: "عید سعید غدیر خم", isHoliday: true }],
    "12-24": [{ title: "روز مباهله پیامبر اسلام (ص)", isHoliday: false }]
};

export const GREGORIAN_OCCASIONS: Record<string, { title: string; isHoliday: boolean }[]> = {
    "12-25": [{ title: "کریسمس (میلاد عیسی مسیح)", isHoliday: false }],
    "1-1": [{ title: "آغاز سال نو میلادی", isHoliday: false }]
};

export function getLunarDate(date: Date) {
  try {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
    }).formatToParts(date);
    const day = parseInt(parts.find(p => p.type === 'day')?.value || '0', 10);
    const month = parseInt(parts.find(p => p.type === 'month')?.value || '0', 10);
    return { day, month };
  } catch (e) {
    return { day: 0, month: 0 };
  }
}

export function getOccasionsInfo(date: Date, shamsiMonth: number, shamsiDay: number) {
  const occasions: string[] = [];
  let isHoliday = date.getDay() === 5; // Friday is weekly holiday

  // 1. Solar
  const solarKey = `${shamsiMonth}-${shamsiDay}`;
  const solarMatch = SOLAR_OCCASIONS[solarKey];
  if (solarMatch) {
    solarMatch.forEach(occ => {
      occasions.push(occ.title);
      if (occ.isHoliday) isHoliday = true;
    });
  }

  // 2. Lunar
  const lunar = getLunarDate(date);
  if (lunar.day && lunar.month) {
    const lunarKey = `${lunar.month}-${lunar.day}`;
    const lunarMatch = LUNAR_OCCASIONS[lunarKey];
    if (lunarMatch) {
      lunarMatch.forEach(occ => {
        occasions.push(occ.title);
        if (occ.isHoliday) isHoliday = true;
      });
    }
  }

  // 3. Gregorian
  const gMonth = date.getMonth() + 1;
  const gDay = date.getDate();
  const gregKey = `${gMonth}-${gDay}`;
  const gregMatch = GREGORIAN_OCCASIONS[gregKey];
  if (gregMatch) {
    gregMatch.forEach(occ => {
      occasions.push(occ.title);
      if (occ.isHoliday) isHoliday = true;
    });
  }

  return { occasions, isHoliday };
}

export function getMonthDaysCount(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  // Leap year check for Esfand
  const isLeap = (jy: number) => {
    const r = jy % 33;
    return r === 1 || r === 5 || r === 9 || r === 13 || r === 17 || r === 22 || r === 26 || r === 30;
  };
  return isLeap(jy) ? 30 : 29;
}

export function toPersianDigits(val: string | number | undefined | null): string {
  if (val === undefined || val === null) return '';
  const pDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(val).replace(/[0-9]/g, (w) => pDigits[+w]);
}

