import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus, X, Trash2, Pencil, Search, RotateCcw, ExternalLink,
  Globe, Sparkles, ShoppingBag, Newspaper, Clapperboard, Users,
  Car, Landmark, GraduationCap, LayoutGrid, Check
} from 'lucide-react';
import {
  DEFAULT_POPULAR_SITES, SITE_CATEGORIES, PopularSite
} from '../data/popularSites';

const STORAGE_KEY = 'popular_sites_v1';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  google: <Globe size={14} />,
  ai: <Sparkles size={14} />,
  shop: <ShoppingBag size={14} />,
  news: <Newspaper size={14} />,
  video: <Clapperboard size={14} />,
  social: <Users size={14} />,
  services: <Car size={14} />,
  gov: <Landmark size={14} />,
  edu: <GraduationCap size={14} />,
};

const CATEGORY_GRADIENTS: Record<string, string> = {
  google: 'from-blue-500 to-indigo-600',
  ai: 'from-violet-500 to-fuchsia-600',
  shop: 'from-orange-500 to-rose-500',
  news: 'from-sky-500 to-cyan-600',
  video: 'from-rose-500 to-red-600',
  social: 'from-emerald-500 to-teal-600',
  services: 'from-amber-500 to-orange-600',
  gov: 'from-slate-500 to-slate-700',
  edu: 'from-indigo-500 to-blue-600',
  custom: 'from-pink-500 to-purple-600',
};

interface SavedState {
  hiddenIds: string[];
  customSites: PopularSite[];
  overrides: Record<string, Partial<PopularSite>>;
}

const loadSaved = (): SavedState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        hiddenIds: parsed.hiddenIds || [],
        customSites: parsed.customSites || [],
        overrides: parsed.overrides || {},
      };
    }
  } catch (e) { /* ignore */ }
  return { hiddenIds: [], customSites: [], overrides: {} };
};

const getDomain = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const normalizeUrl = (url: string) => {
  const u = url.trim();
  if (!u) return '';
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
};

const SiteFavicon: React.FC<{ site: PopularSite; size?: number }> = ({ site, size = 40 }) => {
  const [failed, setFailed] = useState(false);
  const domain = getDomain(site.url);
  const gradient = CATEGORY_GRADIENTS[site.category] || CATEGORY_GRADIENTS.custom;

  if (failed) {
    return (
      <div
        className={`rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-black shrink-0 shadow-md`}
        style={{ width: size, height: size, fontSize: size * 0.42 }}
      >
        {site.title.trim().charAt(0) || '?'}
      </div>
    );
  }
  return (
    <div
      className="rounded-2xl bg-white/90 flex items-center justify-center shrink-0 shadow-md overflow-hidden"
      style={{ width: size, height: size }}
    >
      <img
        src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`}
        alt={site.title}
        className="w-[70%] h-[70%] object-contain"
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </div>
  );
};

const PopularSites: React.FC = () => {
  const [saved, setSaved] = useState<SavedState>(() => loadSaved());
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSite, setEditingSite] = useState<PopularSite | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formCategory, setFormCategory] = useState('google');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (e) { /* ignore */ }
  }, [saved]);

  const allSites = useMemo<PopularSite[]>(() => {
    const merged = DEFAULT_POPULAR_SITES
      .filter((s) => !saved.hiddenIds.includes(s.id))
      .map((s) => ({ ...s, ...(saved.overrides[s.id] || {}) }));
    return [...merged, ...saved.customSites];
  }, [saved]);

  const hotSites = useMemo(
    () => allSites.filter((s) => s.hot),
    [allSites]
  );

  const visibleSites = useMemo(() => {
    let list = allSites;
    if (activeCategory !== 'all') {
      list = list.filter((s) => s.category === activeCategory);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.url.toLowerCase().includes(q) ||
          getDomain(s.url).toLowerCase().includes(q)
      );
    }
    return list;
  }, [allSites, activeCategory, query]);

  const openSite = (site: PopularSite) => {
    if (editMode) return;
    window.open(site.url, '_blank', 'noopener,noreferrer');
  };

  const hideSite = (id: string) => {
    setSaved((prev) => ({ ...prev, hiddenIds: [...prev.hiddenIds, id] }));
  };

  const deleteCustom = (id: string) => {
    setSaved((prev) => ({
      ...prev,
      customSites: prev.customSites.filter((s) => s.id !== id),
    }));
  };

  const resetAll = () => {
    if (confirm('همه تغییرات میانبرها پاک و فهرست پیش‌فرض بازیابی شود؟')) {
      setSaved({ hiddenIds: [], customSites: [], overrides: {} });
    }
  };

  const openAdd = () => {
    setEditingSite(null);
    setFormTitle('');
    setFormUrl('');
    setFormCategory(activeCategory !== 'all' ? activeCategory : 'google');
    setFormError('');
    setShowAddModal(true);
  };

  const openEdit = (site: PopularSite) => {
    setEditingSite(site);
    setFormTitle(site.title);
    setFormUrl(site.url);
    setFormCategory(site.category);
    setFormError('');
    setShowAddModal(true);
  };

  const saveForm = () => {
    const title = formTitle.trim();
    const url = normalizeUrl(formUrl);
    if (!title) { setFormError('نام سایت را وارد کنید.'); return; }
    if (!url) { setFormError('آدرس سایت را وارد کنید.'); return; }

    if (editingSite?.custom) {
      setSaved((prev) => ({
        ...prev,
        customSites: prev.customSites.map((s) =>
          s.id === editingSite.id ? { ...s, title, url, category: formCategory } : s
        ),
      }));
    } else if (editingSite) {
      setSaved((prev) => ({
        ...prev,
        overrides: {
          ...prev.overrides,
          [editingSite.id]: { title, url, category: formCategory },
        },
      }));
    } else {
      const newSite: PopularSite = {
        id: `custom_${Date.now()}`,
        title,
        url,
        category: formCategory,
        custom: true,
      };
      setSaved((prev) => ({ ...prev, customSites: [...prev.customSites, newSite] }));
    }
    setShowAddModal(false);
  };

  const showHotRow = activeCategory === 'all' && !query.trim() && hotSites.length > 0;

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
            <LayoutGrid size={18} />
          </div>
          <div>
            <h2 className="font-black text-base md:text-lg leading-tight">دسترسی سریع</h2>
            <p className="text-[11px] text-text-muted">سایت‌های پرکاربرد ایران، همیشه در دسترس</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجو در میانبرها..."
              className="bg-surface border border-border rounded-xl pr-9 pl-3 py-2 text-xs w-44 md:w-56 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
            />
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.03] active:scale-95"
          >
            <Plus size={15} />
            <span className="hidden sm:inline">افزودن سایت</span>
          </button>
          <button
            onClick={() => setEditMode((v) => !v)}
            className={`flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl border transition-all ${
              editMode
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                : 'bg-surface border-border text-text-secondary hover:bg-card-hover'
            }`}
          >
            <Pencil size={14} />
            <span className="hidden sm:inline">{editMode ? 'پایان ویرایش' : 'ویرایش'}</span>
          </button>
        </div>
      </div>

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar" style={{ scrollbarWidth: 'none' }}>
        <button
          onClick={() => setActiveCategory('all')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
            activeCategory === 'all'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-lg shadow-blue-500/25'
              : 'bg-surface border-border text-text-secondary hover:bg-card-hover'
          }`}
        >
          <LayoutGrid size={14} />
          همه
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeCategory === 'all' ? 'bg-white/20' : 'bg-surface-secondary'}`}>
            {allSites.length}
          </span>
        </button>
        {SITE_CATEGORIES.map((cat) => {
          const count = allSites.filter((s) => s.category === cat.id).length;
          if (count === 0) return null;
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-lg shadow-blue-500/25'
                  : 'bg-surface border-border text-text-secondary hover:bg-card-hover'
              }`}
            >
              {CATEGORY_ICONS[cat.id]}
              {cat.title}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20' : 'bg-surface-secondary'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Hot picks */}
      {showHotRow && (
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={15} className="text-amber-400" />
            <span className="text-xs font-black">پیشنهادهای داغ</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {hotSites.map((site) => (
              <button
                key={site.id}
                onClick={() => openSite(site)}
                className="group relative flex flex-col items-center gap-2 p-3.5 rounded-2xl bg-surface border border-border hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-1 transition-all duration-300 text-center"
              >
                <SiteFavicon site={site} size={44} />
                <span className="text-[11px] font-bold leading-tight line-clamp-1 w-full">{site.title}</span>
                <span className="text-[9px] text-text-muted line-clamp-1 w-full" dir="ltr">{getDomain(site.url)}</span>
                {editMode && (
                  <span
                    onClick={(e) => { e.stopPropagation(); site.custom ? deleteCustom(site.id) : hideSite(site.id); }}
                    className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg hover:scale-110 transition-transform z-10"
                    title={site.custom ? 'حذف' : 'پنهان کردن'}
                  >
                    <X size={13} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main grid */}
      {visibleSites.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 gap-3 text-text-muted">
          <Search size={32} className="opacity-40" />
          <p className="text-sm font-bold">سایتی یافت نشد</p>
          <p className="text-xs">عبارت دیگری جستجو کنید یا سایت جدیدی اضافه کنید.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
          {visibleSites.map((site) => (
            <div
              key={site.id}
              onClick={() => openSite(site)}
              className={`group relative flex flex-col items-center gap-2 p-3.5 rounded-2xl bg-surface border border-border transition-all duration-300 text-center ${
                editMode ? 'cursor-default' : 'cursor-pointer hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-1'
              }`}
            >
              <SiteFavicon site={site} size={40} />
              <span className="text-[11px] font-bold leading-tight line-clamp-2 w-full min-h-[28px] flex items-center justify-center">{site.title}</span>
              <span className="text-[9px] text-text-muted line-clamp-1 w-full" dir="ltr">{getDomain(site.url)}</span>

              {editMode && (
                <div className="absolute top-1.5 left-1.5 flex gap-1 z-10">
                  <button
                    onClick={(e) => { e.stopPropagation(); openEdit(site); }}
                    className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                    title="ویرایش"
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); site.custom ? deleteCustom(site.id) : hideSite(site.id); }}
                    className="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                    title={site.custom ? 'حذف' : 'پنهان کردن'}
                  >
                    {site.custom ? <Trash2 size={12} /> : <X size={12} />}
                  </button>
                </div>
              )}
              {!editMode && (
                <ExternalLink size={12} className="absolute top-2.5 left-2.5 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Edit mode footer */}
      {editMode && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25">
          <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
            حالت ویرایش فعال است — برای حذف یا ویرایش روی دکمه‌های روی هر کارت کلیک کنید. سایت‌های پیش‌فرض فقط پنهان می‌شوند و با بازنشانی برمی‌گردند.
          </p>
          <button
            onClick={resetAll}
            className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 hover:bg-rose-500/20 transition-all"
          >
            <RotateCcw size={13} />
            بازنشانی به پیش‌فرض
          </button>
        </div>
      )}

      {/* Add/Edit modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/70 backdrop-blur-md p-4" onClick={() => setShowAddModal(false)}>
          <div
            className="w-full max-w-md bg-surface border border-border rounded-3xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-black text-base">{editingSite ? 'ویرایش سایت' : 'افزودن سایت جدید'}</h3>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-card-hover rounded-full transition-all">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-secondary">نام سایت</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="مثلاً: دیجی‌کالا"
                  className="w-full bg-surface-secondary border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-secondary">آدرس سایت</label>
                <input
                  type="text"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="مثلاً: digikala.com"
                  dir="ltr"
                  className="w-full bg-surface-secondary border border-border rounded-xl px-4 py-2.5 text-sm text-left focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 text-text-secondary">دسته‌بندی</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full bg-surface-secondary border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  {SITE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                  <option value="custom">سایر</option>
                </select>
              </div>
              {formError && (
                <p className="text-xs font-bold text-rose-500 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">{formError}</p>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={saveForm}
                  className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-2.5 rounded-xl text-sm shadow-lg shadow-blue-500/25 transition-all"
                >
                  <Check size={16} />
                  {editingSite ? 'ذخیره تغییرات' : 'افزودن'}
                </button>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-2.5 rounded-xl font-bold text-sm bg-surface-secondary border border-border hover:bg-card-hover transition-all"
                >
                  انصراف
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PopularSites;
