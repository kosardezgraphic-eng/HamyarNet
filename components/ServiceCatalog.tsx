import React, { useState, useEffect } from 'react';
import { X, Search, Plus, Trash2, Edit, ExternalLink, RefreshCw, HelpCircle, Check, Info, FileText, PlusCircle, Link as LinkIcon, DollarSign, Bookmark, Download, Upload, Save, Grid, Table } from 'lucide-react';
import * as XLSX from 'xlsx';
import { ServiceCatalogItem } from '../types';
import { toPersianDigits } from '../utils/jalali';

interface ServiceCatalogProps {
  onClose: () => void;
  onSelectService?: (service: ServiceCatalogItem) => void; // For Invoice Builder integration
  isSelectMode?: boolean; // Toggles whether click on row acts as selector
}

export const DEFAULT_SERVICES: ServiceCatalogItem[] = [
  {
    id: 's_1001',
    code: '1001',
    name: 'چاپ A4 یکرو سیاه و سفید',
    price: 8000,
    description: 'تعداد بالای 100 صفحه نصف قیمت'
  },
  {
    id: 's_1002',
    code: '1002',
    name: 'چاپ A4 پشت و رو سیاه و سفید',
    price: 12000,
    description: 'تعداد بالای 100 صفحه نصف قیمت'
  },
  {
    id: 's_1003',
    code: '1003',
    name: 'چاپ A5 یکرو سیاه و سفید',
    price: 6000,
    description: 'تعداد بالای 100 صفحه نصف قیمت'
  },
  {
    id: 's_1004',
    code: '1004',
    name: 'چاپ A5 پشت و رو سیاه و سفید',
    price: 8000,
    description: 'تعداد بالای 100 صفحه نصف قیمت'
  },
  {
    id: 's_1005',
    code: '1005',
    name: 'چاپ A3 یکرو سیاه و سفید',
    price: 15000,
    description: 'تعداد بالای 100 صفحه نصف قیمت'
  },
  {
    id: 's_1006',
    code: '1006',
    name: 'چاپ A3 پشت و رو سیاه و سفید',
    price: 20000,
    description: 'تعداد بالای 100 صفحه نصف قیمت'
  },
  {
    id: 's_1007',
    code: '1007',
    name: 'چاپ A4 یکرو رنگی',
    price: 30000,
    description: 'تعداد بالای 100 صفحه نصف قیمت'
  },
  {
    id: 's_1008',
    code: '1008',
    name: 'چاپ A4 پشت و رو رنگی',
    price: 50000,
    description: 'تعداد بالای 50 صفحه 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1009',
    code: '1009',
    name: 'چاپ A5 یکرو رنگی',
    price: 15000,
    description: 'تعداد بالای 50 صفحه 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1010',
    code: '1010',
    name: 'چاپ A5 پشت و رو رنگی',
    price: 25000,
    description: 'تعداد بالای 50 صفحه 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1011',
    code: '1011',
    name: 'چاپ A3 یکرو رنگی',
    price: 60000,
    description: 'تعداد بالای 50 صفحه 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1012',
    code: '1012',
    name: 'چاپ A3 پشت و رو رنگی',
    price: 90000,
    description: 'تعداد بالای 50 صفحه 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1013',
    code: '1013',
    name: 'لمینت A3',
    price: 130000,
    description: 'تعداد بالای 5 صفحه 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1014',
    code: '1014',
    name: 'لمینت A4',
    price: 90000,
    description: 'تعداد بالای 5 تا 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1015',
    code: '1015',
    name: 'لمینت A5',
    price: 50000,
    description: 'تعداد بالای 5 تا 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1016',
    code: '1016',
    name: 'لمینت کارت',
    price: 30000,
    description: 'تعداد بالای 5 تا 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1017',
    code: '1017',
    name: 'چاپ گلاسه رنگی A4',
    price: 40000,
    description: 'تعداد بالای 50 صفحه 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1018',
    code: '1018',
    name: 'چاپ گلاسه رنگی A3',
    price: 130000,
    description: 'تعداد بالای 50 صفحه 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1019',
    code: '1019',
    name: 'چاپ لیبل A4',
    price: 50000,
    description: 'تعداد بالای 50 صفحه 20 درصد پایین تر از قیمت'
  },
  {
    id: 's_1020',
    code: '1020',
    name: 'فنری جزوه تا 90 برگ بدون طلق',
    price: 60000,
    description: ''
  },
  {
    id: 's_1021',
    code: '1021',
    name: 'فنری جزوه تا 200 برگ بدون طلق',
    price: 80000,
    description: ''
  },
  {
    id: 's_1022',
    code: '1022',
    name: 'فنری جزوه بیشتر از 200 برگ بدون طلق',
    price: 100000,
    description: ''
  },
  {
    id: 's_1023',
    code: '1023',
    name: 'رایت سی دی بدون هزینه CD',
    price: 50000,
    description: ''
  },
  {
    id: 's_1024',
    code: '1024',
    name: 'طراحی ساده',
    price: 100000,
    description: ''
  },
  {
    id: 's_1025',
    code: '1025',
    name: 'اسکن هر صفحه',
    price: 10000,
    description: ''
  },
  {
    id: 's_1026',
    code: '1026',
    name: 'چاپ ابلاغیه / فیش / حکم / کارت ورود به جلسه و... (یک برگه)',
    price: 40000,
    description: 'چاپ مدارک اداری و قضایی',
    link1Title: 'تامین اجتماعی',
    link1Url: 'https://eservices.tamin.ir/view/',
    link2Title: 'ثنا',
    link2Url: 'https://sana.adliran.ir/Sana/Index'
  },
  {
    id: 's_1027',
    code: '1027',
    name: 'ثبت / انتقال چک صیاد',
    price: 80000,
    description: 'قابل ثبت در نرم افزار آپ یا درگاه های بانکی صیاد',
    link1Title: 'صیاد بانک ملی',
    link1Url: 'https://sayad.bmi.ir/'
  },
  {
    id: 's_1028',
    code: '1028',
    name: 'تایید / رد چک صیاد',
    price: 50000,
    description: 'در نرم افزار آپ یا وبسایت رسمی هر بانک صیاد',
    link1Title: 'صیاد بانک ملی',
    link1Url: 'https://sayad.bmi.ir/'
  },
  {
    id: 's_1029',
    code: '1029',
    name: 'ثبت نام پرونده مالیاتی',
    price: 250000,
    description: 'ایجاد پرونده الکترونیک برای اشخاص حقیقی و حقوقی',
    link1Title: 'درگاه خدمات مالیاتی',
    link1Url: 'https://my.tax.gov.ir/Page/Dashboard'
  },
  {
    id: 's_1030',
    code: '1030',
    name: 'ثبت نام جواز کسب',
    price: 500000,
    description: 'دریافت پروانه کسب از درگاه ملی مجوزها',
    link1Title: 'درگاه ملی مجوزها',
    link1Url: 'https://mojavez.ir/'
  },
  {
    id: 's_1031',
    code: '1031',
    name: 'اجاره نامه خودنویس',
    price: 700000,
    description: 'تنظیم تفاهم‌نامه و سامانه خودنویس املاک',
    link1Title: 'سامانه خودنویس',
    link1Url: 'https://khodnevis.mrud.ir/'
  },
  {
    id: 's_1032',
    code: '1032',
    name: 'ثبت در سامانه املاک و اسکان',
    price: 100000,
    description: 'ثبت هویت مسکونی مالکان و مستاجران',
    link1Title: 'سامانه املاک',
    link1Url: 'https://amlak.mrud.ir/'
  },
  {
    id: 's_1033',
    code: '1033',
    name: 'گواهی کسر حقوق با پرینت',
    price: 80000,
    description: 'تامین اجتماعی یا صندوق بازنشستگی کشوری همراه با چاپ برگه',
    link1Title: 'تامین اجتماعی',
    link1Url: 'https://eservices.tamin.ir/view/',
    link2Title: 'صندوق بازنشستگی کشوری',
    link2Url: 'https://eservices.cspf.ir/govsso/sb-salary-deduction-letter'
  },
  {
    id: 's_1034',
    code: '1034',
    name: 'پرداخت خلافی خودرو',
    price: 120000,
    description: 'استعلام جرائم و پرداخت مستقیم راهور'
  },
  {
    id: 's_1035',
    code: '1035',
    name: 'پرداخت مالیات نقل و انتقال خودرو',
    price: 130000,
    description: 'تسویه مالیات نقل و انتقال خودرو در بستر الکترونیک',
    link1Title: 'مالیات خودرو',
    link1Url: 'https://etax.ir/app/'
  },
  {
    id: 's_1036',
    code: '1036',
    name: 'تعویض پلاک خودرو',
    price: 300000,
    description: 'نوبت دهی آنلاین تعویض پلاک کل کشور',
    link1Title: 'سامانه سخا',
    link1Url: 'https://sakha.epolice.ir/portal/login'
  },
  {
    id: 's_1037',
    code: '1037',
    name: 'تایپ نامه هر صفحه',
    price: 50000,
    description: 'تایپ فارسی استاندارد همراه با ویرایش ظاهری نامه'
  },
  {
    id: 's_1038',
    code: '1038',
    name: 'ثبت نام خودرو (قرعه کشی)',
    price: 180000,
    description: 'ثبت نام در پرتال ایران خودرو، سایپا یا خودروهای وارداتی'
  },
  {
    id: 's_1039',
    code: '1039',
    name: 'ثبت نام اعتبار سنجی مرآت',
    price: 180000,
    description: 'ثبت درخواست پرونده اعتبارسنجی سامانه مرآت بانک رسالت',
    link1Title: 'مرآت رسالت',
    link1Url: 'https://user.imerat.ir/'
  },
  {
    id: 's_1040',
    code: '1040',
    name: 'افتتاح حساب بانکی آنلاین',
    price: 200000,
    description: 'بانک‌های قرض‌الحسنه مهر، رسالت یا پیگیری شناسه‌ کاربری'
  },
  {
    id: 's_1041',
    code: '1041',
    name: 'ثبت نام سامانه ثنا',
    price: 150000,
    description: 'ثبت نام اولیه به همراه احراز هویت الکترونیکی مشتری',
    link1Title: 'ثنا عدلیران',
    link1Url: 'https://sana.adliran.ir/Sana/Index'
  },
  {
    id: 's_1042',
    code: '1042',
    name: 'بازیابی رمز ثنا',
    price: 30000,
    description: 'دریافت و تنظیم رمز ثنا به کمک سیمکارت مشتری',
    link1Title: 'ثنا عدلیران',
    link1Url: 'https://sana.adliran.ir/Sana/Index'
  },
  {
    id: 's_1043',
    code: '1043',
    name: 'ثبت عدم سوء پیشینه',
    price: 100000,
    description: 'درخواست آنلاین عدم سوء پیشینه قضایی',
    link1Title: 'درگاه عدل ایران',
    link1Url: 'https://adliran.ir/'
  },
  {
    id: 's_1044',
    code: '1044',
    name: 'استعلام و پرداختی خلافی',
    price: 100000,
    description: 'تهیه برگه پرینت خلافی و پرداخت الکترونیکی قبض'
  },
  {
    id: 's_1045',
    code: '1045',
    name: 'ثبت درخواست اماکن پلیس من',
    price: 100000,
    description: 'درخواست تاییدیه اماکن و نظارت از اپلیکیشن پلیس من',
    link1Title: 'پلیس من',
    link1Url: 'https://pwa.police-man.ir/'
  },
  {
    id: 's_1046',
    code: '1046',
    name: 'ثبت درخواست سامانه سامح',
    price: 170000,
    description: 'ثبت و صدور تاییدیه بهداشت محیط وزارت بهداشت',
    link1Title: 'سامانه سامح',
    link1Url: 'https://sameh.behdasht.gov.ir/'
  },
  {
    id: 's_1047',
    code: '1047',
    name: 'ثبت گذرنامه زیارتی',
    price: 150000,
    description: 'ثبت گذرنامه زیارتی یا خدمات روادید مذهبی',
    link1Title: 'پلیس من (گذرنامه)',
    link1Url: 'https://pwa.police-man.ir/'
  },
  {
    id: 's_1048',
    code: '1048',
    name: 'اظهارنامه مالیاتی ماده 100',
    price: 150000,
    description: 'تسلیم فرم خوداظهاری تبصره ماده ۱۰۰ قانون مالیاتی',
    link1Title: 'مالیات من',
    link1Url: 'https://my.tax.gov.ir/Page/Dashboard'
  },
  {
    id: 's_1049',
    code: '1049',
    name: 'احراز نشانی (سامانه پست)',
    price: 80000,
    description: 'ثبت کدرهگیری احراز سکونت اداره پست',
    link1Title: 'احراز نشانی پست',
    link1Url: 'https://ehraz.post.ir/'
  },
  {
    id: 's_1050',
    code: '1050',
    name: 'ثبت نام استخدامی دولتی',
    price: 200000,
    description: 'ثبت نام در آزمون های دستگاه های اجرایی و سازمان های دولتی'
  },
  {
    id: 's_1051',
    code: '1051',
    name: 'پرداخت اینترنتی عمومی (کتاب درسی، شهریه)',
    price: 80000,
    description: 'پرداخت آنلاین عوارض شهرداری، کتاب‌های درسی دانش‌آموزان و ...',
    link1Title: 'ثبت نام کتب درسی',
    link1Url: 'https://irtextbook.ir/Account/Login'
  },
  {
    id: 's_1052',
    code: '1052',
    name: 'در آوردن مقاله از اینترنت با صفحه آرایی (هر صفحه)',
    price: 5000,
    description: 'پژوهش و استخراج مقالات علمی، آرایه بندی در ورد'
  },
  {
    id: 's_1053',
    code: '1053',
    name: 'تایپ تک کلمه ای',
    price: 25000,
    description: 'ثبت واژگان یا عبارات تک کلمه‌ای فوری'
  },
  {
    id: 's_1054',
    code: '1054',
    name: 'ثبت نام کنکور و سنجش',
    price: 200000,
    description: 'ثبت مشخصات و اطلاعات تکمیلی آزمون سراسری کارشناسی یا ارشد'
  },
  {
    id: 's_1055',
    code: '1055',
    name: 'ثبت نام سامانه سجام بورس',
    price: 170000,
    description: 'ثبت هویت بازار سرمایه، به انضمام احراز هویت اولیه',
    link1Title: 'سامانه سجام',
    link1Url: 'https://www.sejam.ir/'
  },
  {
    id: 's_1056',
    code: '1056',
    name: 'استعلام خلافی، آزادراهی و طرح ترافیک',
    price: 150000,
    description: 'عوارض جاده ای و خودرویی آنلاین',
    link1Title: 'سایت استعلام',
    link1Url: 'https://serwis.ir/toll/services',
    link2Title: 'پرداخت آنی‌رو',
    link2Url: 'https://aaniro.ir/'
  },
  {
    id: 's_1057',
    code: '1057',
    name: 'ثبت نام و تمدید بیمه ورزشی',
    price: 80000,
    description: 'صدور کارت بیمه ورزشی سالانه فدراسیون پزشکی ورزشی',
    link1Title: 'سامانه بیمه ورزشی',
    link1Url: 'https://athlete.ifsm.ir/Login'
  },
  {
    id: 's_1058',
    code: '1058',
    name: 'ثبت نام وام ازدواج و فرزندآوری (نوبت)',
    price: 200000,
    description: 'ثبت درخواست دریافت وام‌های قرض‌الحسنه خانواده',
    link1Title: 'تسهیلات بانک مرکزی',
    link1Url: 'https://ve.cbi.ir/'
  }
];

const ServiceCatalog: React.FC<ServiceCatalogProps> = ({ onClose, onSelectService, isSelectMode = false }) => {
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedService, setSelectedService] = useState<ServiceCatalogItem | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [draftServices, setDraftServices] = useState<ServiceCatalogItem[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Form State for editing or adding
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ServiceCatalogItem | null>(null);
  
  // Input fields state
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [price, setPrice] = useState(0);
  const [description, setDescription] = useState('');
  const [link1Title, setLink1Title] = useState('');
  const [link1Url, setLink1Url] = useState('');
  const [link2Title, setLink2Title] = useState('');
  const [link2Url, setLink2Url] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('service_catalog_v1');
    if (saved) {
      try {
        setServices(JSON.parse(saved));
      } catch (err) {
        setServices(DEFAULT_SERVICES);
      }
    } else {
      setServices(DEFAULT_SERVICES);
      localStorage.setItem('service_catalog_v1', JSON.stringify(DEFAULT_SERVICES));
    }
  }, []);

  // Synchronize draftServices with the master services list
  useEffect(() => {
    if (viewMode === 'table') {
      setDraftServices(services);
      setHasUnsavedChanges(false);
    }
  }, [viewMode, services]);

  const saveToLocalStorage = (updatedServices: ServiceCatalogItem[]) => {
    setServices(updatedServices);
    localStorage.setItem('service_catalog_v1', JSON.stringify(updatedServices));
  };

  const handleExportExcel = () => {
    try {
      // Build rows matching exact ServiceCatalogItem structure with Persian column names
      const data = services.map(s => ({
        'کد خدمت': s.code,
        'نام خدمت': s.name,
        'قیمت (تومان)': s.price,
        'توضیحات': s.description || '',
        'عنوان لینک ۱': s.link1Title || '',
        'آدرس لینک ۱': s.link1Url || '',
        'عنوان لینک ۲': s.link2Title || '',
        'آدرس لینک ۲': s.link2Url || ''
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'نرخنامه خدمات کافینت');
      
      // Auto-fit column widths so it's perfectly readable in Microsoft Excel
      const maxLens = Object.keys(data[0] || {}).map(key => {
        let maxLen = key.length;
        data.forEach(row => {
          const valStr = String((row as any)[key] || '');
          if (valStr.length > maxLen) {
            maxLen = valStr.length;
          }
        });
        return { wch: Math.min(Math.max(maxLen + 3, 10), 55) };
      });
      worksheet['!cols'] = maxLens;

      // Direct write as real XLSX binary file
      XLSX.writeFile(workbook, `nerkhnameh_services_${Date.now()}.xlsx`);
    } catch (err) {
      console.error(err);
      alert('خطا در ایجاد خروجی فایل اکسل.');
    }
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json<any>(worksheet);

        if (jsonData.length === 0) {
          alert('فایل اکسل خالی است یا قالب معتبری ندارد.');
          return;
        }

        const parsedItems: ServiceCatalogItem[] = [];
        
        jsonData.forEach((row: any) => {
          // Normalize column keys mapping
          const codeKey = Object.keys(row).find(k => k.includes('کد') || k.toLowerCase() === 'code');
          const nameKey = Object.keys(row).find(k => k.includes('نام') || k.toLowerCase() === 'name');
          const priceKey = Object.keys(row).find(k => k.includes('قیمت') || k.toLowerCase() === 'price');
          const descKey = Object.keys(row).find(k => k.includes('توضیح') || k.toLowerCase() === 'desc' || k.toLowerCase() === 'description');
          const link1TitleKey = Object.keys(row).find(k => k.includes('لینک ۱') && k.includes('عنوان'));
          const link1UrlKey = Object.keys(row).find(k => k.includes('لینک ۱') && k.includes('آدرس'));
          const link2TitleKey = Object.keys(row).find(k => k.includes('لینک ۲') && k.includes('عنوان'));
          const link2UrlKey = Object.keys(row).find(k => k.includes('لینک ۲') && k.includes('آدرس'));

          const code = codeKey ? String(row[codeKey]).trim() : '';
          const name = nameKey ? String(row[nameKey]).trim() : '';
          
          let price = 0;
          if (priceKey) {
            // Strip any currency characters, commas, and spaces to get the pure number
            const rawVal = String(row[priceKey]).replace(/[^\d]/g, '');
            price = parseInt(rawVal) || 0;
          }

          const description = descKey ? String(row[descKey]).trim() : '';
          const link1Title = link1TitleKey ? String(row[link1TitleKey]).trim() : '';
          const link1Url = link1UrlKey ? String(row[link1UrlKey]).trim() : '';
          const link2Title = link2TitleKey ? String(row[link2TitleKey]).trim() : '';
          const link2Url = link2UrlKey ? String(row[link2UrlKey]).trim() : '';

          if (code && name) {
            parsedItems.push({
              id: 's_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7),
              code,
              name,
              price,
              description,
              link1Title,
              link1Url,
              link2Title,
              link2Url
            });
          }
        });

        if (parsedItems.length === 0) {
          alert('هیچ داده معتبری یافت نشد. توجه فرمایید که فایل اکسل شما باید حاوی ستون‌های "کد خدمت"، "نام خدمت" و "قیمت (تومان)" باشد.');
          return;
        }

        const updatedServices = [...services];
        let updatedCount = 0;
        let addedCount = 0;

        parsedItems.forEach(item => {
          const existingIndex = updatedServices.findIndex(s => s.code === item.code);
          if (existingIndex !== -1) {
            updatedServices[existingIndex] = {
              ...updatedServices[existingIndex],
              name: item.name,
              price: item.price,
              description: item.description,
              link1Title: item.link1Title || updatedServices[existingIndex].link1Title,
              link1Url: item.link1Url || updatedServices[existingIndex].link1Url,
              link2Title: item.link2Title || updatedServices[existingIndex].link2Title,
              link2Url: item.link2Url || updatedServices[existingIndex].link2Url,
            };
            updatedCount++;
          } else {
            updatedServices.push(item);
            addedCount++;
          }
        });

        saveToLocalStorage(updatedServices);
        if (viewMode === 'table') {
          setDraftServices(updatedServices);
          setHasUnsavedChanges(false);
        }
        alert(`بارگذاری فایل اکسل با موفقیت انجام شد:\n🔹 تعداد ${addedCount} خدمت جدید با موفقیت اضافه شد.\n🔹 تعداد ${updatedCount} خدمت موجود بروزرسانی شد.`);
      } catch (err) {
        console.error(err);
        alert('خطا در پردازش فایل اکسل. مطمئن شوید فرمت فایل معتبر است.');
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = ''; // Reset file input
  };

  const handleUpdateDraftField = (id: string, field: keyof ServiceCatalogItem, value: any) => {
    setDraftServices(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item));
    setHasUnsavedChanges(true);
  };

  const handleSaveDraftChanges = () => {
    // Validate drafts first
    for (const item of draftServices) {
      if (!item.name || item.price < 0) {
        alert(`خطا: نام خدمت نباید خالی باشد و قیمت برای "${item.name || 'بدون نام'}" باید معتبر باشد.`);
        return;
      }
    }
    saveToLocalStorage(draftServices);
    setHasUnsavedChanges(false);
    alert('تغییرات جدول با موفقیت روی سیستم ثبت و ذخیره شدند.');
  };

  const handleResetDefaults = () => {
    if (confirm('آیا از بازگرداندن نرخنامه خدمات به مقادیر پیش‌فرض اطمینان دارید؟ تمام تغییرات شما پاک خواهد شد.')) {
      saveToLocalStorage(DEFAULT_SERVICES);
      setSelectedService(null);
    }
  };

  const handleOpenAddForm = () => {
    setEditingItem(null);
    const nextCode = services.length > 0
      ? (Math.max(...services.map(s => parseInt(s.code) || 0)) + 1).toString()
      : '1001';
    setCode(nextCode);
    setName('');
    setPrice(0);
    setDescription('');
    setLink1Title('');
    setLink1Url('');
    setLink2Title('');
    setLink2Url('');
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (item: ServiceCatalogItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingItem(item);
    setCode(item.code);
    setName(item.name);
    setPrice(item.price);
    setDescription(item.description);
    setLink1Title(item.link1Title || '');
    setLink1Url(item.link1Url || '');
    setLink2Title(item.link2Title || '');
    setLink2Url(item.link2Url || '');
    setIsFormOpen(true);
  };

  const handleDeleteItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('آیا مطمئن هستید که می‌خواهید این خدمت را از نرخنامه حذف کنید؟')) {
      const filtered = services.filter(s => s.id !== id);
      saveToLocalStorage(filtered);
      if (selectedService?.id === id) {
        setSelectedService(null);
      }
    }
  };

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || price <= 0) {
      alert('لطفاً نام خدمت و قیمت معتبر وارد کنید.');
      return;
    }

    if (editingItem) {
      // Update existing
      const updated = services.map(s => s.id === editingItem.id ? {
        ...s,
        code,
        name,
        price,
        description,
        link1Title: link1Title || undefined,
        link1Url: link1Url || undefined,
        link2Title: link2Title || undefined,
        link2Url: link2Url || undefined
      } : s);
      saveToLocalStorage(updated);
      setSelectedService(updated.find(s => s.id === editingItem.id) || null);
    } else {
      // Add new
      const newItem: ServiceCatalogItem = {
        id: 's_' + Date.now().toString(),
        code,
        name,
        price,
        description,
        link1Title: link1Title || undefined,
        link1Url: link1Url || undefined,
        link2Title: link2Title || undefined,
        link2Url: link2Url || undefined
      };
      const updated = [newItem, ...services];
      saveToLocalStorage(updated);
      setSelectedService(newItem);
    }
    setIsFormOpen(false);
  };

  const filteredServices = services.filter(service => {
    const q = search.toLowerCase();
    return (
      service.name.toLowerCase().includes(q) ||
      service.code.toLowerCase().includes(q) ||
      service.description.toLowerCase().includes(q)
    );
  });

  const filteredDraftServices = draftServices.filter(service => {
    const q = search.toLowerCase();
    return (
      service.name.toLowerCase().includes(q) ||
      service.code.toLowerCase().includes(q) ||
      service.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className={`absolute inset-0 z-[10] bg-transparent backdrop-blur-none flex items-start justify-center px-0 pb-6 pt-0 text-white font-[Vazirmatn]`}>
      <div className="bg-[#0f172a] w-full h-[88vh] rounded-[2.5rem] border border-white/10 shadow-4xl overflow-hidden flex flex-col relative">
        
        {/* Header */}
        <div className="p-4 md:p-6 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-blue-900/10 to-indigo-900/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 p-2 md:p-3 rounded-2xl shadow-xl">
              <FileText className="text-white w-5 h-5 md:w-6 md:h-6" />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-black">نرخنامه خدمات کافی‌نت</h2>
              <p className="text-xs opacity-50 mt-1">نمایش، جستجو، مدیریت قیمت‌ها و راهنماهای دولتی</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {!isSelectMode && (
              <button 
                onClick={handleResetDefaults}
                className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl flex items-center gap-2 text-xs font-bold transition-all text-amber-400"
                title="بازنشانی قیمت‌های اولیه"
              >
                <RefreshCw size={14} />
                <span className="hidden sm:inline">پیش‌فرض‌ها</span>
              </button>
            )}
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-all">
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Search and Action Bar */}
        <div className="p-4 border-b border-white/5 bg-slate-950/40 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between shrink-0">
          
          {/* Right Side: View Switcer and Search bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center flex-1">
            {/* Segmented Control */}
            <div className="bg-slate-950/60 p-1 rounded-xl border border-white/5 flex gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                  viewMode === 'cards'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Grid size={14} />
                <span>نمای کارت‌ها</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                  viewMode === 'table'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Table size={14} />
                <span>ویرایش سریع و اکسل</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40" size={16} />
              <input 
                type="text"
                placeholder={viewMode === 'table' ? "جستجو در جدول..." : "جستجو در کد، نام یا توضیحات خدمات..."}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-white/5 border border-white/10 hover:bg-white/10 focus:bg-white/15 focus:border-blue-500/50 rounded-xl py-2 px-4 pr-10 focus:outline-none transition-all text-xs font-bold placeholder:text-white/30"
              />
            </div>
          </div>

          {/* Left Side: Dynamic action buttons (Excel import, Excel export, Table Save, New item) */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Excel download / upload buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportExcel}
                className="py-2 px-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all"
                title="خروجی فایل اکسل (xlsx)"
              >
                <Download size={13} />
                <span>خروجی اکسل</span>
              </button>
              
              <label className="py-2 px-3 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer" title="بارگذاری فایل اکسل (xlsx, xls, csv)">
                <Upload size={13} />
                <span>بارگذاری اکسل</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleImportExcel}
                  className="hidden"
                />
              </label>
            </div>

            {/* Save Bulk Draft changes (only shown in table view with modifications) */}
            {viewMode === 'table' && (
              <button 
                type="button"
                onClick={handleSaveDraftChanges}
                disabled={!hasUnsavedChanges}
                className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all relative ${
                  hasUnsavedChanges 
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 animate-pulse' 
                    : 'bg-white/5 text-white/30 cursor-not-allowed border border-white/5'
                }`}
              >
                <Save size={13} />
                <span>ذخیره تغییرات جدول</span>
                {hasUnsavedChanges && (
                  <span className="absolute -top-1 -left-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                )}
              </button>
            )}

            {/* Add New service Button */}
            <button 
              onClick={handleOpenAddForm}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-blue-600/10 shrink-0"
            >
              <Plus size={13} />
              افزودن تعرفه جدید
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          
          {/* Card View Mode */}
          {viewMode === 'cards' ? (
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              {filteredServices.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <HelpCircle className="text-white/20 mb-3" size={48} />
                  <p className="font-bold text-sm text-white/50">خدمتی پیدا نشد.</p>
                  <p className="text-xs text-white/30 mt-1">املا یا کلمه‌ی دیگری را جستجو کنید یا تعرفه جدید اضافه نمایید.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-8">
                  {filteredServices.map(item => (
                    <div 
                      key={item.id}
                      onClick={() => {
                        if (isSelectMode && onSelectService) {
                          onSelectService(item);
                        } else {
                          setSelectedService(selectedService?.id === item.id ? null : item);
                        }
                      }}
                      className={`p-4 rounded-2xl border transition-all text-right cursor-pointer relative group flex flex-col justify-between h-full ${
                        selectedService?.id === item.id 
                          ? 'bg-blue-600/20 border-blue-500 shadow-xl shadow-blue-600/5' 
                          : 'bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/10'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <span className="text-[10px] bg-white/10 font-mono text-blue-300 font-bold px-2 py-0.5 rounded-md shrink-0">
                            {toPersianDigits(item.code)}#
                          </span>
                          
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                            <button 
                              onClick={(e) => handleOpenEditForm(item, e)} 
                              className="p-1 px-1.5 bg-white/5 hover:bg-yellow-500/20 hover:text-yellow-400 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1"
                            >
                              <Edit size={10} /> ویرایش
                            </button>
                            <button 
                              onClick={(e) => handleDeleteItem(item.id, e)} 
                              className="p-1 px-1.5 bg-white/5 hover:bg-red-500/20 hover:text-red-400 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1"
                            >
                              <Trash2 size={10} /> حذف
                            </button>
                          </div>
                        </div>

                        <h3 className="font-bold text-[13px] md:text-sm text-white/90 leading-relaxed mb-3 group-hover:text-blue-300 transition-colors">
                          {item.name}
                        </h3>
                      </div>

                      <div className="flex justify-between items-center border-t border-white/5 pt-3 mt-auto">
                        <div className="text-left">
                          <span className="font-black font-mono text-base text-emerald-400">
                            {toPersianDigits(item.price.toLocaleString('fa-IR'))}
                          </span>
                          <span className="text-[10px] text-white/40 font-medium mr-1">تومان</span>
                        </div>

                        {isSelectMode ? (
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-black px-2 py-1 rounded-lg">
                            انتخاب برای فاکتور
                          </span>
                        ) : (
                          (item.description || item.link1Url || item.link2Url) && (
                            <span className="text-[10px] text-blue-400 flex items-center gap-1">
                              <Info size={12} />
                              بیشتر
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Table View Mode - High Fidelity Spreadsheet-like list with inline edits */
            <div className="flex-1 overflow-auto p-4 custom-scrollbar">
              {filteredDraftServices.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <HelpCircle className="text-white/20 mb-3" size={48} />
                  <p className="font-bold text-sm text-white/50">خدمتی پیدا نشد.</p>
                  <p className="text-xs text-white/30 mt-1">با فیلتر جستجو همخوانی ندارد.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-md">
                  <table className="w-full text-right border-collapse text-xs md:text-sm">
                    <thead>
                      <tr className="bg-slate-950/60 border-b border-white/10 text-white/60 font-black text-[11px]">
                        <th className="p-3 w-24 text-center">کد خدمت</th>
                        <th className="p-3 w-1/3">نام خدمت</th>
                        <th className="p-3 w-1/4">قیمت (تومان)</th>
                        <th className="p-3">توضیحات و شرایط تعرفه</th>
                        <th className="p-3 w-20 text-center">عملیات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredDraftServices.map((item) => (
                        <tr key={item.id} className="hover:bg-white/5 transition-colors">
                          {/* Code input */}
                          <td className="p-2 text-center">
                            <input
                              type="text"
                              value={item.code}
                              onChange={(e) => handleUpdateDraftField(item.id, 'code', e.target.value)}
                              className="w-full bg-slate-950/40 border border-white/10 rounded-lg px-2 py-1.5 text-center font-mono font-bold focus:outline-none focus:border-blue-500/50 text-xs text-blue-300"
                            />
                          </td>
                          
                          {/* Name input */}
                          <td className="p-2">
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => handleUpdateDraftField(item.id, 'name', e.target.value)}
                              className="w-full bg-slate-950/40 border border-white/10 rounded-lg px-3 py-1.5 font-bold focus:outline-none focus:border-blue-500/50 text-xs text-white/90"
                            />
                          </td>
                          
                          {/* Price input */}
                          <td className="p-2">
                            <div className="relative">
                              <input
                                type="number"
                                value={item.price || ''}
                                onChange={(e) => handleUpdateDraftField(item.id, 'price', parseInt(e.target.value) || 0)}
                                className="w-full bg-slate-950/40 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 font-mono font-black focus:outline-none focus:border-blue-500/50 text-xs text-emerald-400"
                              />
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] text-white/30 font-bold pointer-events-none">تومان</span>
                            </div>
                          </td>
                          
                          {/* Description input */}
                          <td className="p-2">
                            <input
                              type="text"
                              value={item.description}
                              onChange={(e) => handleUpdateDraftField(item.id, 'description', e.target.value)}
                              placeholder="توضیح یا تبصره خدمت..."
                              className="w-full bg-slate-950/40 border border-white/10 rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500/50 text-xs text-white/60"
                            />
                          </td>
                          
                          {/* Delete item */}
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`آیا از حذف "${item.name}" مطمئن هستید؟`)) {
                                  setDraftServices(prev => prev.filter(s => s.id !== item.id));
                                  setHasUnsavedChanges(true);
                                }
                              }}
                              className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                              title="حذف خدمت"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Details / Explanation Drawer on the side */}
          {selectedService && !isFormOpen && (
            <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-r border-white/15 bg-slate-950/40 p-4 shrink-0 flex flex-col justify-between animate-in slide-in-from-bottom-4 lg:slide-in-from-left-4 duration-300">
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-white/5">
                  <span className="text-xs text-white/40 font-bold">جزئیات تعرفه</span>
                  <button 
                    onClick={() => setSelectedService(null)}
                    className="p-1 hover:bg-white/10 rounded-md transition-all text-white/50"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div>
                  <h4 className="text-[10px] opacity-40 font-bold mb-1">کد خدمت:</h4>
                  <p className="font-mono text-sm font-black text-blue-300">#{toPersianDigits(selectedService.code)}</p>
                </div>

                <div>
                  <h4 className="text-[10px] opacity-40 font-bold mb-1">نام سرویس:</h4>
                  <p className="text-xs font-bold leading-relaxed">{selectedService.name}</p>
                </div>

                <div>
                  <h4 className="text-[10px] opacity-40 font-bold mb-1">مبلغ مصوب:</h4>
                  <p className="font-black text-lg text-emerald-400 font-mono">
                    {toPersianDigits(selectedService.price.toLocaleString('fa-IR'))} <span className="text-xs font-medium text-white/40">تومان</span>
                  </p>
                </div>

                {/* Explanations & Guidelines */}
                <div>
                  <h4 className="text-[10px] opacity-40 font-bold mb-1 flex items-center gap-1">
                    <Info size={12} className="text-blue-400" />
                    توضیحات و نکات راهنما:
                  </h4>
                  <div className="bg-white/5 border border-white/5 rounded-xl p-3 text-xs leading-relaxed text-white/80">
                    {selectedService.description ? selectedService.description : 'توضیحات اضافی برای این تعرفه ثبت نشده است.'}
                  </div>
                </div>

                {/* Guide Links */}
                {(selectedService.link1Url || selectedService.link2Url) && (
                  <div className="space-y-2">
                    <h4 className="text-[10px] opacity-40 font-bold mb-1 flex items-center gap-1">
                      <LinkIcon size={12} className="text-indigo-400" />
                      لینک‌ها و سامانه‌های راهنما:
                    </h4>
                    
                    {selectedService.link1Url && (
                      <a 
                        href={selectedService.link1Url}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full flex justify-between items-center p-2.5 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 hover:border-indigo-500/50 rounded-xl text-[11px] font-black transition-all text-white/90"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <LinkIcon size={12} className="text-indigo-400 shrink-0" />
                          {selectedService.link1Title || 'پیوند کمکی'}
                        </span>
                        <ExternalLink size={12} className="opacity-50 shrink-0" />
                      </a>
                    )}

                    {selectedService.link2Url && (
                      <a 
                        href={selectedService.link2Url}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full flex justify-between items-center p-2.5 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 hover:border-indigo-500/50 rounded-xl text-[11px] font-black transition-all text-white/90"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <LinkIcon size={12} className="text-indigo-400 shrink-0" />
                          {selectedService.link2Title || 'پیوند کمکی'}
                        </span>
                        <ExternalLink size={12} className="opacity-50 shrink-0" />
                      </a>
                    )}
                  </div>
                )}
              </div>

              {onSelectService && (
                <button 
                  onClick={() => onSelectService(selectedService)}
                  className="w-full mt-4 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-600/20"
                >
                  <Check size={14} />
                  افزودن مستقیم به فاکتور
                </button>
              )}
            </div>
          )}
        </div>

        {/* Dynamic Form Modal (Overlay inside the page context) */}
        {isFormOpen && (
          <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <form 
              onSubmit={handleSaveService}
              className="bg-[#1e293b] w-full max-w-lg rounded-2xl border border-white/20 p-6 shadow-2xl animate-in zoom-in-95 text-right font-[Vazirmatn]"
            >
              <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-3">
                <h3 className="font-black text-base flex items-center gap-2 text-blue-400">
                  <Bookmark size={18} />
                  {editingItem ? 'ویرایش تعرفه خدمت' : 'افزودن خدمت جدید به نرخنامه'}
                </h3>
                <button 
                  type="button" 
                  onClick={() => setIsFormOpen(false)} 
                  className="p-1.5 hover:bg-white/10 rounded-full transition-all text-white/50"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-1">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-1">
                    <label className="block text-[11px] text-white/50 font-bold mb-1.5">کد خدمت:</label>
                    <input 
                      type="text" 
                      value={code} 
                      onChange={e => setCode(e.target.value)}
                      placeholder="مانند 1001"
                      className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500 text-xs font-mono font-bold text-center"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] text-white/50 font-bold mb-1.5">نام خدمت / تعرفه:</label>
                    <input 
                      type="text" 
                      value={name} 
                      onChange={e => setName(e.target.value)}
                      placeholder="مثال: پرینت سیاه سفید"
                      className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500 text-xs font-bold"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-white/50 font-bold mb-1.5">قیمت (تومان):</label>
                  <div className="relative">
                    <input 
                      type="number" 
                      value={price || ''} 
                      onChange={e => setPrice(parseInt(e.target.value) || 0)}
                      placeholder="قیمت به تومان"
                      className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500 text-xs font-mono font-bold"
                      required
                    />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-white/40 font-bold pointer-events-none">تومان</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-white/50 font-bold mb-1.5">توضیحات و شرایط تعرفه:</label>
                  <textarea 
                    value={description} 
                    onChange={e => setDescription(e.target.value)}
                    placeholder="مانند: تعداد بیشتر از ۱۰۰ صفحه، نصف قیمت یا موارد تخفیف"
                    className="w-full h-20 bg-slate-900 border border-white/10 rounded-xl p-3 focus:outline-none focus:border-blue-500 text-xs resize-none"
                  />
                </div>

                {/* Helper Link 1 */}
                <div className="border-t border-white/5 pt-3 space-y-2">
                  <h4 className="text-[10px] font-black text-indigo-400">لینک راهنمای ۱ (سامانه دولتی / تاییدیه):</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <input 
                        type="text" 
                        value={link1Title} 
                        onChange={e => setLink1Title(e.target.value)}
                        placeholder="عنوان سایت (مثال: تامین اجتماعی)"
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 text-xs"
                      />
                    </div>
                    <div>
                      <input 
                        type="url" 
                        value={link1Url} 
                        onChange={e => setLink1Url(e.target.value)}
                        placeholder="آدرس اینترنتی (https://...)"
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-left dir-ltr focus:outline-none focus:border-indigo-500 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Helper Link 2 */}
                <div className="border-t border-white/5 pt-3 space-y-2">
                  <h4 className="text-[10px] font-black text-indigo-400">لینک راهنمای ۲:</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <input 
                        type="text" 
                        value={link2Title} 
                        onChange={e => setLink2Title(e.target.value)}
                        placeholder="عنوان سایت دوم (مثال: سامانه ثنا)"
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 text-xs"
                      />
                    </div>
                    <div>
                      <input 
                        type="url" 
                        value={link2Url} 
                        onChange={e => setLink2Url(e.target.value)}
                        placeholder="آدرس اینترنتی دوم"
                        className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-left dir-ltr focus:outline-none focus:border-indigo-500 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-2.5 mt-6 pt-3 border-t border-white/10">
                <button 
                  type="submit"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 font-black text-xs rounded-xl text-white transition-all shadow-lg"
                >
                  ذخیره اطلاعات تعرفه
                </button>
                <button 
                  type="button" 
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-xs rounded-xl transition-all"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        )}

      </div>
    </div>
  );
};

export default ServiceCatalog;
