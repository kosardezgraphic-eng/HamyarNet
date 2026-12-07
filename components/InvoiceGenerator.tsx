
import React, { useState, useEffect } from 'react';
import { X, Printer, Plus, Trash2, User, FileText, Download, Save, Eye, Edit, Image as ImageIcon, FileSpreadsheet, File as FilePdf, FolderOpen, History, Palette, LayoutTemplate, Check, Search } from 'lucide-react';
import { Contact, AppSettings, InvoiceInitialData } from '../types';
import { toJalali } from '../utils/jalali';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import ServiceCatalog, { DEFAULT_SERVICES } from './ServiceCatalog';

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}


interface SavedInvoice {
  id: string;
  timestamp: number;
  invoiceNo: string;
  date: string;
  customerName: string;
  customerPhone: string;
  items: InvoiceItem[];
  discount: number;
  note: string;
}

interface InvoiceGeneratorProps {
  onClose: () => void;
  settings: AppSettings;
  initialData?: InvoiceInitialData | null;
}

// Support utility to bypass html2canvas parsing errors on modern color syntax (oklch, oklab, color-mix) in Tailwind v4
interface StyleBackup {
  element: HTMLElement;
  originalText?: string;
  isLink: boolean;
  tempStyleElement?: HTMLStyleElement;
}

const replaceColors = (text: string): string => {
  let result = '';
  let i = 0;
  while (i < text.length) {
    if (text.startsWith('oklch(', i) || text.startsWith('oklab(', i)) {
      i += 6;
      let parenCount = 1;
      while (i < text.length && parenCount > 0) {
        if (text[i] === '(') parenCount++;
        else if (text[i] === ')') parenCount--;
        i++;
      }
      result += 'rgb(120,120,120)';
    } else if (text.startsWith('color-mix(', i)) {
      i += 10;
      let parenCount = 1;
      while (i < text.length && parenCount > 0) {
        if (text[i] === '(') parenCount++;
        else if (text[i] === ')') parenCount--;
        i++;
      }
      result += 'rgb(120,120,120)';
    } else {
      result += text[i];
      i++;
    }
  }
  return result;
};

const prepareStylesForCapture = (): StyleBackup[] => {
  const backups: StyleBackup[] = [];
  try {
    const styleElements = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'));
    for (const el of styleElements) {
      if (el.tagName.toLowerCase() === 'style') {
        const originalText = el.textContent || '';
        if (originalText.includes('oklch') || originalText.includes('oklab') || originalText.includes('color-mix')) {
          backups.push({ element: el as HTMLElement, originalText, isLink: false });
          el.textContent = replaceColors(originalText);
        }
      } else if (el.tagName.toLowerCase() === 'link') {
        const link = el as HTMLLinkElement;
        try {
          const sheet = link.sheet as CSSStyleSheet;
          if (sheet && sheet.cssRules) {
            let cssText = '';
            for (let i = 0; i < sheet.cssRules.length; i++) {
              cssText += sheet.cssRules[i].cssText + '\n';
            }
            if (cssText.includes('oklch') || cssText.includes('oklab') || cssText.includes('color-mix')) {
              const tempStyle = document.createElement('style');
              tempStyle.textContent = replaceColors(cssText);
              document.head.appendChild(tempStyle);
              link.disabled = true;
              backups.push({
                element: link,
                isLink: true,
                tempStyleElement: tempStyle
              });
            }
          }
        } catch (e) {
          console.warn('CORS restriction or issue reading rules for stylesheet:', link.href, e);
        }
      }
    }
  } catch (err) {
    console.error('Error in prepareStylesForCapture:', err);
  }
  return backups;
};

const restoreStylesAfterCapture = (backups: StyleBackup[]) => {
  for (const backup of backups) {
    try {
      if (backup.isLink) {
        if (backup.tempStyleElement && backup.tempStyleElement.parentNode) {
          backup.tempStyleElement.parentNode.removeChild(backup.tempStyleElement);
        }
        (backup.element as HTMLLinkElement).disabled = false;
      } else {
        backup.element.textContent = backup.originalText || '';
      }
    } catch (e) {
      console.warn('Error in restoreStylesAfterCapture:', e);
    }
  }
};

const THEMES = {
  blue: { 
    id: 'blue',
    primary: 'bg-blue-600', 
    secondary: 'bg-blue-50', 
    text: 'text-blue-600', 
    border: 'border-blue-200',
    borderDark: 'border-blue-600',
    hex: '#2563eb',
    label: 'آبی'
  },
  emerald: { 
    id: 'emerald',
    primary: 'bg-emerald-600', 
    secondary: 'bg-emerald-50', 
    text: 'text-emerald-600', 
    border: 'border-emerald-200', 
    borderDark: 'border-emerald-600',
    hex: '#059669',
    label: 'سبز'
  },
  rose: { 
    id: 'rose',
    primary: 'bg-rose-600', 
    secondary: 'bg-rose-50', 
    text: 'text-rose-600', 
    border: 'border-rose-200', 
    borderDark: 'border-rose-600',
    hex: '#e11d48',
    label: 'قرمز'
  },
  purple: { 
    id: 'purple',
    primary: 'bg-purple-600', 
    secondary: 'bg-purple-50', 
    text: 'text-purple-600', 
    border: 'border-purple-200', 
    borderDark: 'border-purple-600',
    hex: '#7c3aed',
    label: 'بنفش'
  },
  slate: { 
    id: 'slate',
    primary: 'bg-slate-800', 
    secondary: 'bg-slate-100', 
    text: 'text-slate-800', 
    border: 'border-slate-300', 
    borderDark: 'border-slate-800',
    hex: '#1e293b',
    label: 'رسمی'
  },
};

const InvoiceGenerator: React.FC<InvoiceGeneratorProps> = ({ onClose, settings, initialData }) => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [pageSize, setPageSize] = useState<'A4' | 'A5'>('A4');
  
  const [invoiceNo, setInvoiceNo] = useState(Math.floor(1000 + Math.random() * 9000).toString());
  const [date, setDate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([
    { id: '1', description: '', quantity: 1, unitPrice: 0 }
  ]);
  const [discount, setDiscount] = useState<number>(0);
  const [note, setNote] = useState('');
  const [activeTheme, setActiveTheme] = useState<keyof typeof THEMES>('blue');
  const [layout, setLayout] = useState<'modern' | 'classic'>('modern');
  const [previewMode, setPreviewMode] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showDesignMenu, setShowDesignMenu] = useState(false);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [savedInvoices, setSavedInvoices] = useState<SavedInvoice[]>([]);
  
  // Service Catalog Integrations State
  const [showCatalogPicker, setShowCatalogPicker] = useState(false);
  const [catalogOfServices, setCatalogOfServices] = useState<any[]>([]);

  const theme = THEMES[activeTheme];

  useEffect(() => {
    const savedContacts = localStorage.getItem('contacts');
    if (savedContacts) setContacts(JSON.parse(savedContacts));
    const savedDrafts = localStorage.getItem('saved_invoices');
    if (savedDrafts) setSavedInvoices(JSON.parse(savedDrafts));
    
    // Load Service Catalog
    const savedCatalog = localStorage.getItem('service_catalog_v1');
    if (savedCatalog) {
      try {
        setCatalogOfServices(JSON.parse(savedCatalog));
      } catch (e) {
        setCatalogOfServices(DEFAULT_SERVICES);
      }
    } else {
      setCatalogOfServices(DEFAULT_SERVICES);
    }

    const jDate = toJalali(new Date());
    setDate(jDate.fullDate);
  }, []);

  useEffect(() => {
    if (initialData) {
        if (initialData.customerName) setCustomerName(initialData.customerName);
        if (initialData.customerPhone) setCustomerPhone(initialData.customerPhone);
        if (initialData.items && initialData.items.length > 0) {
            const newItems = initialData.items.map((item, index) => ({
                id: Date.now().toString() + index,
                description: item.description,
                quantity: item.quantity,
                unitPrice: item.unitPrice
            }));
            setItems(newItems);
        }
    }
  }, [initialData]);

  const handleContactSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const contactId = e.target.value;
    if (!contactId) return;
    const contact = contacts.find(c => c.id === contactId);
    if (contact) {
      setCustomerName(contact.name);
      setCustomerPhone(contact.phone);
    }
  };

  const addItem = () => {
    setItems([...items, { id: Date.now().toString(), description: '', quantity: 1, unitPrice: 0 }]);
  };

  const removeItem = (id: string) => {
    if (items.length === 1) return;
    setItems(items.filter(i => i.id !== id));
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: any) => {
    setItems(items.map(i => i.id === id ? { ...i, [field]: value } : i));
  };

  const calculateSubtotal = () => {
    return items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  };

  const calculateTotal = () => {
    return calculateSubtotal() - discount;
  };

  const handleSaveDraft = () => {
    const newDraft: SavedInvoice = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      invoiceNo,
      date,
      customerName,
      customerPhone,
      items,
      discount,
      note
    };
    const updatedDrafts = [newDraft, ...savedInvoices];
    setSavedInvoices(updatedDrafts);
    localStorage.setItem('saved_invoices', JSON.stringify(updatedDrafts));
    alert('فاکتور با موفقیت ذخیره شد.');
  };

  const handleLoadDraft = (draft: SavedInvoice) => {
    setInvoiceNo(draft.invoiceNo);
    setDate(draft.date);
    setCustomerName(draft.customerName);
    setCustomerPhone(draft.customerPhone);
    setItems(draft.items);
    setDiscount(draft.discount);
    setNote(draft.note);
    setShowLoadModal(false);
  };

  const handleDeleteDraft = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('آیا از حذف این پیش‌نویس اطمینان دارید؟')) {
      const updated = savedInvoices.filter(inv => inv.id !== id);
      setSavedInvoices(updated);
      localStorage.setItem('saved_invoices', JSON.stringify(updated));
    }
  };

  const handlePrint = () => {
    const wasPreview = previewMode;
    setPreviewMode(true);
    
    // Give a brief moment for the React render frame to replace inputs with text
    setTimeout(() => {
      const element = document.getElementById('invoice-content');
      if (!element) return;
      
      const clone = element.cloneNode(true) as HTMLElement;
      clone.id = 'invoice-print-area';
      
      // Standardize input values if any edit elements still remain
      const originalInputs = element.querySelectorAll('input, select, textarea');
      const clonedInputs = clone.querySelectorAll('input, select, textarea');
      originalInputs.forEach((input, i) => {
        if (clonedInputs[i]) {
          (clonedInputs[i] as HTMLInputElement).value = (input as HTMLInputElement).value;
        }
      });
      
      // Append clone and activate the printing-invoice mode
      document.body.appendChild(clone);
      document.body.classList.add('printing-invoice');
      
      window.print();
      
      // Clean up the DOM element
      if (document.body.contains(clone)) {
        document.body.removeChild(clone);
      }
      document.body.classList.remove('printing-invoice');
      
      if (!wasPreview) {
        setPreviewMode(false);
      }
    }, 200);
  };

  const handleExportImage = async () => {
    const element = document.getElementById('invoice-content');
    if (!element) return;
    const wasPreview = previewMode;
    setPreviewMode(true);
    setTimeout(async () => {
        let backups: StyleBackup[] = [];
        try {
            backups = prepareStylesForCapture();
            const canvas = await html2canvas(element, { 
              scale: 2,
              useCORS: true,
              allowTaint: true,
              backgroundColor: '#ffffff',
              logging: false,
            });
            const data = canvas.toDataURL('image/jpeg', 1.0);
            const link = document.createElement('a');
            link.href = data;
            link.download = `Invoice-${invoiceNo}.jpg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            console.error(err);
            alert('خطا در تهیه عکس: ' + (err instanceof Error ? err.message : String(err)));
        } finally {
            restoreStylesAfterCapture(backups);
            if (!wasPreview) setPreviewMode(false);
        }
    }, 400);
  };

  const handleExportPDF = async () => {
    const element = document.getElementById('invoice-content');
    if (!element) return;
    const wasPreview = previewMode;
    setPreviewMode(true);
    setTimeout(async () => {
        let backups: StyleBackup[] = [];
        try {
            backups = prepareStylesForCapture();
            const canvas = await html2canvas(element, { 
              scale: 2,
              useCORS: true,
              allowTaint: true,
              backgroundColor: '#ffffff',
              logging: false,
            });
            const imgData = canvas.toDataURL('image/png');
            
            const isA5 = pageSize === 'A5';
            const pdfSize = isA5 ? 'a5' : 'a4';
            const pdf = new jsPDF('p', 'mm', pdfSize);
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            
            // Format to Blob for secure iframe-friendly sandbox downloads
            const blob = pdf.output('blob');
            const blobUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = `Invoice-${invoiceNo}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(blobUrl);
        } catch (err) {
            console.error(err);
            alert('خطا در تهیه PDF: ' + (err instanceof Error ? err.message : String(err)));
        } finally {
            restoreStylesAfterCapture(backups);
            if (!wasPreview) setPreviewMode(false);
        }
    }, 400);
  };

  const handleExportExcel = () => {
    const data: any[] = [];
    data.push(['فاکتور فروش', settings.storeName]);
    data.push(['شماره:', invoiceNo, 'تاریخ:', date]);
    data.push(['خریدار:', customerName, 'تلفن:', customerPhone]);
    data.push([]);
    data.push(['ردیف', 'شرح کالا / خدمات', 'تعداد', 'قیمت واحد', 'قیمت کل']);
    items.forEach((item, index) => {
        data.push([index + 1, item.description, item.quantity, item.unitPrice, item.quantity * item.unitPrice]);
    });
    data.push([]);
    data.push(['', '', '', 'جمع کل:', calculateSubtotal()]);
    data.push(['', '', '', 'تخفیف:', discount]);
    data.push(['', '', '', 'قابل پرداخت:', calculateTotal()]);
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Invoice");
    XLSX.writeFile(wb, `Invoice-${invoiceNo}.xlsx`);
  };

  return (
    <div className="absolute inset-0 z-[10] bg-transparent backdrop-blur-none flex flex-col px-0 pb-6 pt-0 overflow-hidden print:p-0 print:bg-white print:block">
      {/* Dynamic Printing Style Tag Injection */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* Reset printing structure and hide default scrolls */
          body, html {
            overflow: visible !important;
            height: auto !important;
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          /* Hide all general application elements except our cloned page container */
          body > *:not(#invoice-print-area) {
            display: none !important;
          }
          /* Style only the print area container and fit neatly to dimensions */
          #invoice-print-area {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            min-height: 0 !important;
            height: auto !important;
            margin: 0 !important;
            padding: 2mm 5mm !important;
            box-shadow: none !important;
            border: none !important;
            background: white !important;
            position: relative !important;
          }
          /* Ensure footer stays beautifully on page 1 in relative flow */
          #invoice-print-area .absolute.bottom-6 {
            position: relative !important;
            bottom: auto !important;
            left: auto !important;
            right: auto !important;
            margin-top: 8mm !important;
            color: #64748b !important;
            display: block !important;
            text-align: center !important;
            width: 100% !important;
            font-size: 8px !important;
          }
          /* Setup size selector for the printing page */
          @page {
            size: ${pageSize === 'A4' ? 'A4' : 'A5'} portrait;
            margin: 4mm;
          }
          /* Force standard document color metrics to guarantee perfect readability on contrast sheets */
          #invoice-print-area, #invoice-print-area * {
            color: #000005 !important;
            background-color: transparent !important;
            text-shadow: none !important;
            box-shadow: none !important;
          }
          /* Keep classical design lines legible */
          #invoice-print-area .border, #invoice-print-area .border-b, #invoice-print-area .border-2, #invoice-print-area td, #invoice-print-area th {
            border-color: #000000 !important;
          }
          tr, td, th {
            page-break-inside: avoid;
          }
          [data-html2canvas-ignore], .print\\:hidden, button, select, .no-print {
            display: none !important;
          }
          
          /* Print-specific layout optimization for single page fit */
          #invoice-print-area .pb-6 {
            padding-bottom: 2mm !important;
          }
          #invoice-print-area .mb-8 {
            margin-bottom: 3mm !important;
          }
          #invoice-print-area .p-4 {
            padding: 2.5mm !important;
          }
          #invoice-print-area .p-6 {
            padding: 3mm !important;
          }
          #invoice-print-area .pb-4 {
            padding-bottom: 1.5mm !important;
          }
          #invoice-print-area .mt-12, #invoice-print-area .mt-8 {
            margin-top: 3mm !important;
          }
          #invoice-print-area .mt-20, #invoice-print-area .mt-10 {
            margin-top: 5mm !important;
          }
          #invoice-print-area .gap-8, #invoice-print-area .gap-10 {
            gap: 2mm !important;
          }
          /* Table spacing optimization to fit key information on single page */
          #invoice-print-area th, #invoice-print-area td {
            padding-top: 4px !important;
            padding-bottom: 4px !important;
            line-height: 1.2 !important;
            font-size: 11px !important;
          }
          #invoice-print-area h1 {
            font-size: 16px !important;
            margin-bottom: 1mm !important;
          }
          #invoice-print-area h2, #invoice-print-area h3, #invoice-print-area h4 {
            font-size: 11px !important;
            margin-bottom: 1mm !important;
          }
          #invoice-print-area p {
            font-size: 10px !important;
            margin-top: 0 !important;
            margin-bottom: 0 !important;
          }
          #invoice-print-area span, #invoice-print-area div {
            font-size: 10px !important;
          }
          #invoice-print-area .text-xs {
            font-size: 9px !important;
          }
          #invoice-print-area .text-sm {
            font-size: 10.5px !important;
          }
          #invoice-print-area .text-lg {
            font-size: 11.5px !important;
          }
          #invoice-print-area .w-72 {
            width: 65mm !important;
          }
          #invoice-print-area .h-32 {
            height: 16mm !important;
          }
          #invoice-print-area .mb-3, #invoice-print-area .mb-4 {
            margin-bottom: 1.5mm !important;
          }
          #invoice-print-area .my-4 {
            margin-top: 1.5mm !important;
            margin-bottom: 1.5mm !important;
          }
        }
      `}} />

      <div className={`w-full mx-auto flex flex-col h-[88vh] md:rounded-[2.5rem] shadow-2xl overflow-hidden print:shadow-none print:w-full print:h-auto print:rounded-none transition-colors border ${settings.theme === 'dark' ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
        <div className={`p-2 md:p-4 flex flex-wrap justify-between items-center gap-2 print:hidden shrink-0 z-50 transition-colors border-b ${settings.theme === 'dark' ? 'bg-slate-950 border-white/5 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
            <h2 className="font-bold items-center gap-2 text-sm md:text-lg hidden sm:flex">
                <FileText size={20} className={theme.text} />
                <span>فاکتور فروش</span>
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                {/* Paper Size Selector Widget */}
                <div className={`flex p-1 rounded-xl items-center gap-1 border ${settings.theme === 'dark' ? 'bg-slate-900 border-white/10' : 'bg-slate-200 border-slate-300'}`}>
                  <button 
                    type="button"
                    onClick={() => setPageSize('A4')} 
                    className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all ${pageSize === 'A4' ? (settings.theme === 'dark' ? 'bg-white text-slate-900 shadow' : 'bg-white text-slate-900 shadow-sm') : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    M-A4
                  </button>
                  <button 
                    type="button"
                    onClick={() => setPageSize('A5')} 
                    className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all ${pageSize === 'A5' ? (settings.theme === 'dark' ? 'bg-white text-slate-900 shadow' : 'bg-white text-slate-900 shadow-sm') : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    M-A5
                  </button>
                </div>

                <button onClick={() => setShowLoadModal(true)} className={`p-2 md:px-3 md:py-2 rounded-lg transition-colors text-xs font-bold flex items-center gap-1 ${settings.theme === 'dark' ? 'bg-slate-800 hover:bg-slate-705 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'}`}><FolderOpen size={16} /><span className="hidden md:inline">لیست</span></button>
                <button onClick={handleSaveDraft} className="p-2 md:px-3 md:py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg transition-colors text-xs font-bold flex items-center gap-1"><Save size={16} /><span className="hidden md:inline">ذخیره</span></button>
                <div className="relative">
                    <button onClick={() => setShowExportMenu(!showExportMenu)} className="p-2 md:px-3 md:py-2 bg-orange-500 hover:bg-orange-400 text-white rounded-lg transition-colors text-xs font-bold flex items-center gap-1"><Download size={16} /><span className="hidden md:inline">خروجی</span></button>
                    {showExportMenu && (
                        <div className={`absolute right-0 top-full mt-2 w-40 border rounded-xl shadow-xl overflow-hidden z-[60] flex flex-col ${settings.theme === 'dark' ? 'bg-slate-900 border-white/10' : 'bg-white border-slate-200'}`}>
                            <button onClick={() => { handleExportImage(); setShowExportMenu(false); }} className={`px-4 py-3 text-right text-xs font-bold flex items-center gap-2 transition-colors ${settings.theme === 'dark' ? 'hover:bg-white/5 text-white' : 'hover:bg-slate-50 text-slate-700'}`}><ImageIcon size={14} className="text-purple-500"/> عکس (JPG)</button>
                            <button onClick={() => { handleExportPDF(); setShowExportMenu(false); }} className={`px-4 py-3 text-right text-xs font-bold flex items-center gap-2 transition-colors ${settings.theme === 'dark' ? 'hover:bg-white/5 text-white' : 'hover:bg-slate-50 text-slate-700'}`}><FilePdf size={14} className="text-red-500"/> سند (PDF)</button>
                            <button onClick={() => { handleExportExcel(); setShowExportMenu(false); }} className={`px-4 py-3 text-right text-xs font-bold flex items-center gap-2 transition-colors ${settings.theme === 'dark' ? 'hover:bg-white/5 text-white' : 'hover:bg-slate-50 text-slate-700'}`}><FileSpreadsheet size={14} className="text-green-500"/> اکسل (Excel)</button>
                        </div>
                    )}
                </div>
                <div className="relative">
                    <button onClick={() => setShowDesignMenu(!showDesignMenu)} className={`p-2 md:px-3 md:py-2 hover:opacity-80 text-white rounded-lg transition-colors text-xs font-bold flex items-center gap-1 ${theme.primary}`}><Palette size={16} /><span className="hidden md:inline">ظاهر</span></button>
                    {showDesignMenu && (
                        <div className={`absolute right-0 top-full mt-2 w-56 border rounded-xl shadow-xl p-3 z-[60] ${settings.theme === 'dark' ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
                            <p className="text-xs font-bold text-slate-500 mb-2">رنگ‌بندی:</p>
                            <div className="flex gap-2 mb-4">
                                {(Object.keys(THEMES) as Array<keyof typeof THEMES>).map((t) => (<button key={t} onClick={() => setActiveTheme(t)} className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${THEMES[t].primary} ${activeTheme === t ? 'border-black scale-110' : 'border-transparent'}`}/>))}
                            </div>
                            <p className="text-xs font-bold text-slate-500 mb-2">نوع قالب:</p>
                            <div className={`flex p-1 rounded-lg ${settings.theme === 'dark' ? 'bg-slate-950' : 'bg-slate-100'}`}>
                                <button onClick={() => setLayout('modern')} className={`flex-1 py-1 text-xs rounded-md transition-all flex justify-center items-center gap-1 ${layout === 'modern' ? 'bg-white shadow text-black' : 'text-slate-500'}`}><LayoutTemplate size={12}/> مدرن</button>
                                <button onClick={() => setLayout('classic')} className={`flex-1 py-1 text-xs rounded-md transition-all flex justify-center items-center gap-1 ${layout === 'classic' ? 'bg-white shadow text-black' : 'text-slate-500'}`}><FileText size={12}/> رسمی</button>
                            </div>
                        </div>
                    )}
                </div>
                <div className="w-px h-6 bg-slate-300 mx-1"></div>
                <button onClick={() => setPreviewMode(!previewMode)} className={`p-2 md:px-3 md:py-2 rounded-lg transition-colors text-xs font-bold flex items-center gap-1 ${previewMode ? 'bg-indigo-600 text-white' : (settings.theme === 'dark' ? 'bg-slate-800 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-600')}`}><Eye size={16} /><span className="hidden md:inline">{previewMode ? 'ویرایش' : 'پیش‌نمایش'}</span></button>
                <button onClick={handlePrint} className="p-2 md:px-3 md:py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors text-xs font-bold flex items-center gap-1"><Printer size={16} /><span className="hidden md:inline">چاپ</span></button>
                <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500"><X size={20} /></button>
            </div>
        </div>
        <div className={`flex-1 overflow-y-auto custom-scrollbar print:overflow-visible print:bg-white transition-colors ${settings.theme === 'dark' ? 'bg-slate-950' : 'bg-slate-100'}`}>
            <div 
              id="invoice-content" 
              className={`bg-white mx-auto my-0 md:my-6 relative transition-all shadow-xl border border-slate-200/60
                ${pageSize === 'A4' 
                  ? 'max-w-[800px] min-h-[1130px] p-6 md:p-12' 
                  : 'max-w-[580px] min-h-[820px] p-5 md:p-8'
                }
              `}
              style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
            >
                <div className={`flex justify-between items-start pb-6 mb-8 ${layout === 'classic' ? `border-2 p-6 ${theme.borderDark} rounded-lg` : `border-b-2 ${theme.borderDark}`}`}>
                    <div className="text-right">
                        <h1 className={`${pageSize === 'A4' ? 'text-xl md:text-2xl' : 'text-lg md:text-xl'} font-black mb-2 ${layout === 'classic' ? 'text-slate-900' : theme.text}`} style={{ color: layout === 'classic' ? '#0f172a' : theme.hex }}>{settings.storeName || 'نام کافی‌نت'}</h1>
                        <p className="text-xs md:text-sm text-slate-600 max-w-xs">{settings.storeAddress || 'آدرس وارد نشده است'}</p>
                        <p className="text-xs md:text-sm text-slate-600 mt-1 font-bold">تلفن: {settings.storePhone || '---'}</p>
                    </div>
                    <div className={`text-left p-3 md:p-4 min-w-[150px] md:min-w-[200px] ${layout === 'classic' ? 'bg-transparent' : theme.secondary + ' rounded-xl border ' + theme.border}`} style={layout === 'classic' ? { borderColor: '#1e293b', border: '2px solid' } : {}}>
                        <div className="flex justify-between items-center mb-2"><span className="text-[10px] md:text-xs text-slate-500 font-bold">شماره:</span>{previewMode ? <span className="font-mono font-bold text-slate-900">{invoiceNo}</span> : <input value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} className="text-right font-mono font-bold bg-transparent border-b border-slate-300 w-16 focus:outline-none" style={{ color: '#0f172a' }}/>}</div>
                        <div className="flex justify-between items-center"><span className="text-[10px] md:text-xs text-slate-500 font-bold">تاریخ:</span>{previewMode ? <span className="font-bold text-xs text-slate-900">{date}</span> : <input value={date} onChange={e => setDate(e.target.value)} className="text-right font-bold bg-transparent border-b border-slate-300 w-24 focus:outline-none text-xs" style={{ color: '#0f172a' }}/>}</div>
                    </div>
                </div>
                <div className={`mb-8 ${layout === 'classic' ? 'border-2 border-slate-800 p-4' : `${theme.secondary} rounded-xl p-4 border ${theme.border} print:border-slate-300`}`}>
                    {!previewMode && (
                        <div className="flex items-center gap-2 mb-4 print:hidden" data-html2canvas-ignore>
                            <User size={14} className="text-slate-400" />
                            <select 
                              onChange={handleContactSelect} 
                              className={`border rounded-lg px-2 py-1 text-[10px] focus:outline-none transition-colors ${settings.theme === 'dark' ? 'bg-slate-800 border-white/10 text-white' : 'bg-white border-slate-300 text-slate-800'}`}
                            >
                                <option value="" className={settings.theme === 'dark' ? 'bg-slate-800 text-white' : 'bg-white text-slate-800'}>انتخاب سریع مشتری...</option>
                                {contacts.map(c => <option key={c.id} value={c.id} className={settings.theme === 'dark' ? 'bg-slate-800 text-white' : 'bg-white text-slate-800'}>{c.name}</option>)}
                            </select>
                        </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
                        <div className="flex items-center gap-2"><span className="font-bold text-xs text-slate-605 shrink-0">نام خریدار:</span>{previewMode ? <span className="font-bold flex-1 border-b border-slate-300 border-dashed py-1 text-slate-900">{customerName || '---'}</span> : <input value={customerName} onChange={e => setCustomerName(e.target.value)} className="flex-1 bg-transparent border-b border-slate-300 py-1 focus:outline-none font-bold text-xs" style={{ color: '#0f172a' }} placeholder="نام مشتری"/>}</div>
                        <div className="flex items-center gap-2"><span className="font-bold text-xs text-slate-605 shrink-0">شماره تماس:</span>{previewMode ? <span className="font-mono text-left flex-1 border-b border-slate-300 border-dashed py-1 text-slate-900">{customerPhone || '---'}</span> : <input value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} className="flex-1 bg-transparent border-b border-slate-300 py-1 focus:outline-none font-mono text-xs text-left" style={{ color: '#0f172a' }} placeholder="09..."/>}</div>
                    </div>
                </div>
                <div className="mb-8 overflow-x-auto">
                    <table className={`w-full text-xs md:text-sm ${layout === 'classic' ? 'border-collapse border-2 border-slate-800' : ''}`}>
                        <thead>
                            <tr className={`${theme.primary} text-white`}>
                                <th className={`py-3 px-2 text-right w-10 ${layout === 'modern' ? 'rounded-r-lg' : 'border border-white/20'}`}>#</th>
                                <th className={`py-3 px-2 text-right ${layout === 'classic' ? 'border border-white/20' : ''}`}>شرح کالا یا خدمات</th>
                                <th className={`py-3 px-2 text-center w-16 md:w-20 ${layout === 'classic' ? 'border border-white/20' : ''}`}>تعداد</th>
                                <th className={`py-3 px-2 text-left w-24 md:w-32 ${layout === 'classic' ? 'border border-white/20' : ''}`}>قیمت واحد</th>
                                <th className={`py-3 px-2 text-left w-24 md:w-32 ${layout === 'modern' ? 'rounded-l-lg' : 'border border-white/20'}`}>قیمت کل</th>
                                <th className={`py-3 px-2 w-8 ${previewMode ? 'hidden' : 'print:hidden'}`} data-html2canvas-ignore></th>
                            </tr>
                        </thead>
                        <tbody className="text-slate-900">
                            {items.map((item, idx) => (
                                <tr key={item.id} className={`${layout === 'classic' ? 'border border-slate-800' : 'border-b border-slate-200'}`}>
                                    <td className="py-3 px-2 text-right font-mono text-slate-400 font-bold">{idx + 1}</td>
                                    <td className="py-3 px-2 relative font-[Vazirmatn]">
                                        {previewMode ? (
                                            <span className="font-medium text-slate-900">{item.description}</span>
                                        ) : (
                                            <div className="relative">
                                                <input 
                                                    value={item.description} 
                                                    onChange={e => updateItem(item.id, 'description', e.target.value)} 
                                                    className="w-full bg-transparent focus:outline-none text-slate-900 placeholder:text-slate-400 font-bold" 
                                                    style={{ color: '#0f172a' }}
                                                    placeholder="شرح کالا یا خدمات..."
                                                />
                                                {item.description.length >= 2 && (
                                                    <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 z-50 flex flex-col gap-1 w-64 text-right" data-html2canvas-ignore>
                                                        {catalogOfServices.filter(s => 
                                                            s.name.toLowerCase().includes(item.description.toLowerCase()) || 
                                                            s.code.includes(item.description)
                                                        ).slice(0, 3).map(s => (
                                                            <button 
                                                                key={s.id}
                                                                type="button"
                                                                onClick={() => {
                                                                    updateItem(item.id, 'description', s.name);
                                                                    updateItem(item.id, 'unitPrice', s.price);
                                                                }}
                                                                className="text-[10px] bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold px-2.5 py-1.5 rounded-lg transition-all text-right border border-slate-100 flex justify-between gap-4"
                                                                style={{ color: '#1e293b' }}
                                                            >
                                                                <span className="truncate">{s.name}</span>
                                                                <span className="font-mono text-emerald-600 shrink-0">{s.price.toLocaleString('fa-IR')} ت</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                    <td className="py-3 px-2">{previewMode ? <div className="text-center font-mono font-bold text-slate-900">{item.quantity}</div> : <input type="number" min="1" value={item.quantity} onChange={e => updateItem(item.id, 'quantity', parseInt(e.target.value) || 0)} className="w-full bg-transparent text-center focus:outline-none font-mono text-slate-900 font-bold" style={{ color: '#0f172a' }}/>}</td>
                                    <td className="py-3 px-2">{previewMode ? <div className="text-left font-mono font-bold text-slate-900">{item.unitPrice.toLocaleString('fa-IR')}</div> : <input type="number" value={item.unitPrice} onChange={e => updateItem(item.id, 'unitPrice', parseInt(e.target.value) || 0)} className="w-full bg-transparent text-left focus:outline-none font-mono text-slate-900 font-bold" style={{ color: '#0f172a' }}/>}</td>
                                    <td className="py-3 px-2 text-left font-mono font-black text-slate-900">{(item.quantity * item.unitPrice).toLocaleString('fa-IR')}</td>
                                    <td className={`py-3 px-1 text-center ${previewMode ? 'hidden' : 'print:hidden'}`} data-html2canvas-ignore><button onClick={() => removeItem(item.id)} className="text-red-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {!previewMode && (
                        <div className="mt-4 flex flex-wrap gap-2 print:hidden" data-html2canvas-ignore>
                            <button onClick={addItem} className={`flex items-center gap-1 font-bold text-[10px] md:text-xs hover:opacity-70 px-3 py-2 rounded-lg transition-colors border ${theme.text} ${theme.border}`}><Plus size={14} /> افزودن ردیف خدمات</button>
                            <button onClick={() => setShowCatalogPicker(true)} className="flex items-center gap-1 font-bold text-[10px] md:text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-2 rounded-lg transition-colors"><Search size={14} /> افزودن از نرخنامه خدمات</button>
                        </div>
                    )}
                </div>
                <div className={`flex flex-col md:flex-row justify-between items-start gap-8 ${pageSize === 'A4' ? 'mt-12' : 'mt-8'}`}>
                    <div className="flex-1 w-full">
                        <h4 className="font-bold text-xs mb-2 text-slate-705">توضیحات / یادداشت:</h4>
                        {previewMode ? <div className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">{note || '---'}</div> : <textarea value={note} onChange={e => setNote(e.target.value)} className="w-full h-32 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:border-blue-500 resize-none text-slate-900 placeholder:text-slate-400" style={{ color: '#0f172a' }} placeholder="توضیحات اضافی فاکتور..."/>}
                    </div>
                    <div className={`w-full md:w-72 p-6 shrink-0 ${layout === 'classic' ? 'border-2 border-slate-800' : `${theme.secondary} rounded-2xl border ${theme.border}`}`}>
                        <div className="flex justify-between items-center mb-3 text-sm"><span className="text-slate-505 font-bold">جمع کل:</span><span className="font-black font-mono text-slate-900">{calculateSubtotal().toLocaleString('fa-IR')}</span></div>
                        <div className="flex justify-between items-center mb-4 text-sm"><span className="text-slate-550 font-bold">تخفیف:</span>{previewMode ? <span className="font-mono text-red-600 font-black">{discount.toLocaleString('fa-IR')}</span> : <input type="number" value={discount} onChange={e => setDiscount(parseInt(e.target.value) || 0)} className="w-24 text-left bg-transparent border-b border-slate-300 focus:outline-none font-mono text-red-600 font-black" style={{ color: '#ef4444' }}/>}</div>
                        <div className="h-px bg-slate-300 my-4"></div>
                        <div className="flex justify-between items-center"><span className="font-black text-sm md:text-base text-slate-900">مبلغ قابل پرداخت:</span><div className="text-left"><span className={`font-black font-mono block text-slate-900 text-lg md:text-xl`}>{calculateTotal().toLocaleString('fa-IR')}</span><span className="text-[10px] text-slate-400 font-bold block">تومان</span></div></div>
                    </div>
                </div>
                <div className={`grid grid-cols-2 gap-10 text-center ${pageSize === 'A4' ? 'mt-20' : 'mt-10 md:mt-12'}`}>
                    <div><div className="h-px bg-slate-300 mb-4"></div><span className="text-[10px] text-slate-500 font-black uppercase">مهر و امضاء فروشنده</span></div>
                    <div><div className="h-px bg-slate-300 mb-4"></div><span className="text-[10px] text-slate-500 font-black uppercase">امضاء خریدار</span></div>
                </div>
                <div className="absolute bottom-6 left-0 right-0 text-center text-[9px] text-slate-300 font-bold pointer-events-none">این فاکتور توسط نرم‌افزار مدیریت کافی‌نت NetCafé Pro صادر شده است.</div>
            </div>
        </div>
        {showLoadModal && (
            <div className="fixed inset-0 z-[600] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 text-right">
                <div className={`w-full max-w-lg rounded-3xl shadow-2xl p-6 animate-in zoom-in-95 font-[Vazirmatn] transition-colors border ${settings.theme === 'dark' ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-201 text-slate-900'}`}>
                   <div className="flex justify-between items-center mb-6">
                       <h3 className="font-black text-xl flex items-center gap-2"><History size={24}/> لیست فاکتورهای ذخیره‌شده</h3>
                       <button onClick={() => setShowLoadModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X size={24} className="text-slate-400"/></button>
                   </div>
                   <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
                       {savedInvoices.length === 0 && <p className="text-center text-slate-400 py-12 font-bold">هنوز هیچ فاکتوری ذخیره نکرده‌اید.</p>}
                       {savedInvoices.map(inv => (
                           <div key={inv.id} className={`flex justify-between items-center p-4 border rounded-2xl transition-all cursor-pointer group ${settings.theme === 'dark' ? 'border-white/10 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'}`} onClick={() => handleLoadDraft(inv)}>
                               <div className="flex-1">
                                   <div className="flex justify-between mb-1">
                                       <span className="font-black">{inv.customerName || 'مشتری بدون نام'}</span>
                                       <span className="text-xs text-slate-400 font-bold">{new Date(inv.timestamp).toLocaleDateString('fa-IR')}</span>
                                   </div>
                                   <div className="text-xs text-slate-500 font-bold">شماره فاکتور: <span className="font-mono">{inv.invoiceNo}</span></div>
                                </div>
                               <button onClick={(e) => handleDeleteDraft(inv.id, e)} className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"><Trash2 size={18} /></button>
                           </div>
                       ))}
                   </div>
                </div>
            </div>
        )}
        {showCatalogPicker && (
            <ServiceCatalog 
                onClose={() => setShowCatalogPicker(false)} 
                isSelectMode={true} 
                onSelectService={(service) => {
                    // Match and add to the items
                    const newItem = {
                        id: Date.now().toString(),
                        description: service.name,
                        quantity: 1,
                        unitPrice: service.price
                    };
                    // Remove first item if it is empty, otherwise append
                    if (items.length === 1 && items[0].description === '' && items[0].unitPrice === 0) {
                        setItems([newItem]);
                    } else {
                        setItems([...items, newItem]);
                    }
                    setShowCatalogPicker(false);
                }}
            />
        )}
      </div>
    </div>
  );
};

export default InvoiceGenerator;
