import React, { useMemo, useState } from 'react';
import { ArrowUpLeft, BookmarkPlus, Bot, ChartNoAxesCombined, ExternalLink, Globe2, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';

type PersonalBookmark = { id: string; title: string; url: string; };
const STORAGE_KEY = 'hamyarnet_personal_bookmarks_v1';
const popularSites = [
  { title: 'دیجی‌کالا', url: 'https://www.digikala.com', color: 'from-rose-500 to-pink-600', mark: 'D' },
  { title: 'ترب', url: 'https://torob.com', color: 'from-emerald-500 to-lime-500', mark: 'ت' },
  { title: 'دیوار', url: 'https://divar.ir', color: 'from-red-500 to-rose-600', mark: 'د' },
  { title: 'آپارات', url: 'https://www.aparat.com', color: 'from-pink-500 to-fuchsia-600', mark: '▶' },
  { title: 'اسنپ', url: 'https://snapp.ir', color: 'from-green-500 to-emerald-600', mark: 'S' },
  { title: 'تپسی', url: 'https://tapsi.ir', color: 'from-orange-500 to-amber-500', mark: 'T' },
  { title: 'بلد', url: 'https://balad.ir', color: 'from-sky-500 to-blue-600', mark: 'ب' },
  { title: 'خبرآنلاین', url: 'https://www.khabaronline.ir', color: 'from-blue-500 to-indigo-600', mark: 'خ' },
  { title: 'گوگل', url: 'https://www.google.com', color: 'from-blue-500 to-red-500', mark: 'G' },
  { title: 'یوتیوب', url: 'https://www.youtube.com', color: 'from-red-500 to-red-700', mark: '▶' },
  { title: 'جیمیل', url: 'https://mail.google.com', color: 'from-red-500 to-amber-500', mark: 'M' },
  { title: 'ویکی‌پدیا', url: 'https://fa.wikipedia.org', color: 'from-slate-500 to-slate-700', mark: 'W' },
];
const aiSites = [
  { title: 'ChatGPT', url: 'https://chatgpt.com', mark: '✳', color: 'text-emerald-500' },
  { title: 'Gemini', url: 'https://gemini.google.com', mark: '✦', color: 'text-blue-500' },
  { title: 'Copilot', url: 'https://copilot.microsoft.com', mark: '◈', color: 'text-sky-500' },
  { title: 'DeepSeek', url: 'https://chat.deepseek.com', mark: '◆', color: 'text-indigo-500' },
];

const readBookmarks = (): PersonalBookmark[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch { return []; }
};

interface Props {
  onOpenMarkets: () => void;
  onOpenAI: () => void;
}

const HomeDashboard: React.FC<Props> = ({ onOpenMarkets, onOpenAI }) => {
  const [bookmarks, setBookmarks] = useState<PersonalBookmark[]>(readBookmarks);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [filter, setFilter] = useState('');

  const filteredSites = useMemo(() => popularSites.filter(s => s.title.includes(filter.trim())), [filter]);
  const saveBookmarks = (next: PersonalBookmark[]) => {
    setBookmarks(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };
  const addBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    let normalized = url.trim();
    if (!/^https?:\/\//i.test(normalized)) normalized = 'https://' + normalized;
    try {
      const parsed = new URL(normalized);
      if (!title.trim()) return;
      saveBookmarks([...bookmarks, { id: crypto.randomUUID(), title: title.trim(), url: parsed.href }]);
      setTitle(''); setUrl(''); setShowAdd(false);
    } catch { /* Invalid URL remains in the form for correction. */ }
  };
  const favicon = (siteUrl: string) => 'https://www.google.com/s2/favicons?domain_url=' + encodeURIComponent(siteUrl) + '&sz=64';

  return (
    <section className="hn-home" dir="rtl">
      <div className="hn-home-heading">
        <div><span className="hn-eyebrow">صفحه شروع هوشمند</span><h2>همه چیز، یک‌جا</h2><p>سایت‌های محبوب، بوکمارک‌های شما و ابزارهای روزمره</p></div>
        <div className="hn-home-date">{new Date().toLocaleDateString('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      </div>

      <div className="hn-home-grid">
        <section className="hn-panel hn-popular">
          <div className="hn-panel-head"><div><Sparkles size={17}/><h3>سایت‌های پرطرفدار</h3></div><span>پیشنهاد همیارنت</span></div>
          <div className="hn-site-grid">
            {filteredSites.slice(0, 12).map(site => <a key={site.url} className="hn-site" href={site.url} target="_blank" rel="noreferrer" title={site.title}>
              <span className={`hn-site-mark bg-gradient-to-br ${site.color}`}>{site.mark}</span><b>{site.title}</b><ExternalLink size={11} className="hn-site-external"/>
            </a>)}
          </div>
        </section>

        <section className="hn-panel hn-personal">
          <div className="hn-panel-head"><div><BookmarkPlus size={17}/><h3>بوکمارک‌های من</h3></div><button className="hn-text-button" onClick={() => setShowAdd(true)}><Plus size={15}/> افزودن</button></div>
          {bookmarks.length ? <div className="hn-bookmark-grid">{bookmarks.slice(0, 8).map(item => <div className="hn-bookmark" key={item.id}>
            <a href={item.url} target="_blank" rel="noreferrer"><img src={favicon(item.url)} alt="" loading="lazy"/><b>{item.title}</b></a>
            <button aria-label="حذف بوکمارک" onClick={() => saveBookmarks(bookmarks.filter(b => b.id !== item.id))}><Trash2 size={12}/></button>
          </div>)}</div> : <div className="hn-empty-bookmarks"><Globe2 size={25}/><span>سایت‌های موردعلاقه‌تان را اینجا ذخیره کنید</span><button onClick={() => setShowAdd(true)}><Plus size={14}/> افزودن اولین بوکمارک</button></div>}
        </section>

        <button className="hn-market-card" onClick={onOpenMarkets}>
          <div className="hn-market-icon"><ChartNoAxesCombined size={22}/></div>
          <div className="hn-market-copy"><strong>بازارهای مالی</strong><span>رمزارزها، ارز، طلا و شاخص‌ها</span><small>مشاهده اطلاعات بازار <ArrowUpLeft size={13}/></small></div>
          <div className="hn-market-orbit">₿</div>
        </button>

        <section className="hn-panel hn-ai-panel">
          <div className="hn-panel-head"><div><Bot size={17}/><h3>دستیارهای هوش مصنوعی</h3></div><button className="hn-text-button" onClick={onOpenAI}>گفت‌وگو با همیارنت</button></div>
          <div className="hn-ai-grid">{aiSites.map(ai => <a key={ai.title} href={ai.url} target="_blank" rel="noreferrer"><span className={ai.color}>{ai.mark}</span><b>{ai.title}</b></a>)}</div>
        </section>
      </div>

      {showAdd && <div className="hn-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowAdd(false); }}>
        <form className="hn-add-modal" onSubmit={addBookmark}>
          <button type="button" className="hn-modal-close" onClick={() => setShowAdd(false)}><X size={18}/></button>
          <BookmarkPlus size={24}/><h3>افزودن بوکمارک شخصی</h3><p>آدرس و نام سایتی را که می‌خواهید همیشه در دسترس باشد وارد کنید.</p>
          <label>عنوان سایت<input value={title} onChange={e => setTitle(e.target.value)} placeholder="مثلاً پنل کاربری" required/></label>
          <label>آدرس سایت<input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://example.com" dir="ltr" required/></label>
          <button type="submit" className="hn-save-bookmark">ذخیره بوکمارک</button>
        </form>
      </div>}
    </section>
  );
};

export default HomeDashboard;
