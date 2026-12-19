import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import type { Note } from '../types';
import { toJalali, toPersianDigits } from '../utils/jalali';

interface NotesWidgetProps {
  compact?: boolean;
}

const STORAGE_KEY = 'notes_db';

const NOTE_PALETTES = [
  {
    id: 'amber',
    dot: 'bg-amber-400',
    card: 'bg-amber-50/95 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-400/25',
  },
  {
    id: 'sky',
    dot: 'bg-sky-400',
    card: 'bg-sky-50/95 dark:bg-sky-500/15 border-sky-200/80 dark:border-sky-400/25',
  },
  {
    id: 'emerald',
    dot: 'bg-emerald-400',
    card: 'bg-emerald-50/95 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/25',
  },
  {
    id: 'violet',
    dot: 'bg-violet-400',
    card: 'bg-violet-50/95 dark:bg-violet-500/15 border-violet-200/80 dark:border-violet-400/25',
  },
  {
    id: 'rose',
    dot: 'bg-rose-400',
    card: 'bg-rose-50/95 dark:bg-rose-500/15 border-rose-200/80 dark:border-rose-400/25',
  },
];

const DEFAULT_NOTES: Note[] = [
  {
    id: 'note_def_1',
    title: 'یادداشت خوش‌آمدگویی',
    content: 'ایده‌ها، یادآوری‌ها و نکات روزمره خود را سریع اینجا بنویسید تا همیشه دم‌دست باشند.',
    updatedAt: new Date().toISOString(),
    color: 'amber',
  },
];

const readNotes = (): Note[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_NOTES));
      return DEFAULT_NOTES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const NotesWidget: React.FC<NotesWidgetProps> = ({ compact = false }) => {
  const [notes, setNotes] = useState<Note[]>(readNotes);
  const [searchQuery, setSearchQuery] = useState('');
  const [showComposer, setShowComposer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState('amber');

  useEffect(() => {
    const sync = () => setNotes(readNotes());
    window.addEventListener('notes_updated', sync);
    return () => window.removeEventListener('notes_updated', sync);
  }, []);

  const persistNotes = (next: Note[]) => {
    setNotes(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('notes_updated'));
  };

  const openNew = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setColor('amber');
    setShowComposer(true);
  };

  const openEdit = (note: Note) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setColor(note.color || 'amber');
    setShowComposer(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim() || 'یادداشت بدون عنوان';
    const cleanContent = content.trim();
    if (!cleanContent && !title.trim()) return;

    const nowIso = new Date().toISOString();
    if (editingId) {
      persistNotes(
        notes.map((n) =>
          n.id === editingId
            ? { ...n, title: cleanTitle, content: cleanContent, color, updatedAt: nowIso }
            : n
        )
      );
    } else {
      const created: Note = {
        id: 'note_' + Date.now(),
        title: cleanTitle,
        content: cleanContent,
        color,
        updatedAt: nowIso,
      };
      persistNotes([created, ...notes]);
    }

    setShowComposer(false);
    setEditingId(null);
    setTitle('');
    setContent('');
  };

  const handleDelete = (id: string) => {
    persistNotes(notes.filter((n) => n.id !== id));
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
    );
  }, [notes, searchQuery]);

  const getPalette = (colorKey: string) =>
    NOTE_PALETTES.find((p) => p.id === colorKey) || NOTE_PALETTES[0];

  const formatJalaliTime = (iso: string) => {
    try {
      const j = toJalali(new Date(iso));
      return `${toPersianDigits(j.jd)} ${j.monthName}`;
    } catch {
      return '';
    }
  };

  return (
    <div
      dir="rtl"
      className={`flex flex-col font-[Vazirmatn] text-slate-900 dark:text-white ${
        compact ? 'gap-2.5 h-full' : 'gap-4 h-full'
      }`}
    >
      {/* Top Toolbar */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        {!compact ? (
          <div className="relative flex-1 max-w-sm">
            <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در یادداشت‌ها..."
              className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-100/90 dark:bg-white/10 border border-slate-200/80 dark:border-white/15 text-xs outline-none focus:border-indigo-500"
            />
          </div>
        ) : (
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            {toPersianDigits(notes.length)} یادداشت ذخیره شده
          </span>
        )}

        <button
          type="button"
          onClick={openNew}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow-sm cursor-pointer whitespace-nowrap"
        >
          <Plus size={14} />
          <span>یادداشت جدید</span>
        </button>
      </div>

      {/* Inline Composer / Editor */}
      {showComposer && (
        <form
          onSubmit={handleSave}
          className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-400/30 shadow-md space-y-2.5 shrink-0"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-indigo-600 dark:text-indigo-300">
              {editingId ? 'ویرایش یادداشت' : 'یادداشت جدید'}
            </span>
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="عنوان یادداشت..."
            autoFocus
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-xs font-extrabold outline-none focus:border-indigo-500"
          />

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="متن یادداشت خود را بنویسید..."
            rows={compact ? 2 : 4}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-xs leading-relaxed outline-none focus:border-indigo-500 resize-none"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {NOTE_PALETTES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setColor(p.id)}
                  className={`w-5 h-5 rounded-full ${p.dot} cursor-pointer transition-transform ${
                    color === p.id ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>

            <button
              type="submit"
              className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold cursor-pointer"
            >
              <Check size={13} />
              <span>ذخیره</span>
            </button>
          </div>
        </form>
      )}

      {/* Notes Grid / Stack */}
      <div
        className={`flex-1 overflow-y-auto custom-scrollbar pr-0.5 ${
          compact
            ? 'grid grid-cols-1 sm:grid-cols-2 gap-2 auto-rows-max max-h-[165px]'
            : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 auto-rows-max'
        }`}
      >
        {filteredNotes.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-8 text-center text-slate-400 dark:text-slate-500 gap-2">
            <StickyNote size={compact ? 24 : 32} className="opacity-60" />
            <p className="text-xs font-bold">یادداشتی یافت نشد.</p>
          </div>
        ) : (
          filteredNotes.map((note) => {
            const pal = getPalette(note.color);
            return (
              <div
                key={note.id}
                className={`group rounded-2xl border p-3 transition-all flex flex-col justify-between gap-2 ${pal.card}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs md:text-sm font-black leading-snug text-slate-900 dark:text-white line-clamp-1">
                    {note.title}
                  </h4>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(note)}
                      aria-label="ویرایش یادداشت"
                      className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/15 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      <Edit3 size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(note.id)}
                      aria-label="حذف یادداشت"
                      className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {note.content && (
                  <p
                    className={`text-[11px] md:text-xs leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line ${
                      compact ? 'line-clamp-2' : 'line-clamp-5'
                    }`}
                  >
                    {note.content}
                  </p>
                )}

                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatJalaliTime(note.updatedAt)}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default NotesWidget;
