
import React, { useState, useEffect } from 'react';
import { StickyNote, Plus, Search, Trash2, ArrowRight, Save, User, UserPlus, X, Tag } from 'lucide-react';
import { Note, Contact } from '../types';

const COLORS = [
  { id: 'yellow', bg: 'bg-yellow-400', text: 'text-yellow-900', border: 'border-yellow-500/20' },
  { id: 'blue', bg: 'bg-blue-400', text: 'text-blue-900', border: 'border-blue-500/20' },
  { id: 'green', bg: 'bg-emerald-400', text: 'text-emerald-900', border: 'border-emerald-500/20' },
  { id: 'rose', bg: 'bg-rose-400', text: 'text-rose-900', border: 'border-rose-500/20' },
  { id: 'purple', bg: 'bg-purple-400', text: 'text-purple-900', border: 'border-purple-500/20' },
];

const INITIAL_NOTES: Note[] = [
  {
      id: 'n1',
      title: 'یادداشت خوش‌آمدگویی',
      content: 'یادداشت‌های سریع، فهرست خرید یا ایده‌های روزانه خود را اینجا بنویسید تا همیشه در دسترس باشند.',
      color: 'blue',
      updatedAt: '۰۸:۳۰'
  },
  {
      id: 'n2',
      title: 'کارهای مهم هفته',
      content: '۱. مرتب‌سازی بوکمارک‌های پرکاربرد\n۲. بررسی قرارهای تقویم\n۳. مطالعه کتاب جدید',
      color: 'yellow',
      updatedAt: '۰۹:۱۵'
  }
];

const NotesWidget: React.FC = () => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [view, setView] = useState<'list' | 'editor'>('list');
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Editor State
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editColor, setEditColor] = useState(COLORS[0].id);
  const [editContactId, setEditContactId] = useState<string>('');

  useEffect(() => {
    // Load notes
    const saved = localStorage.getItem('notes_db');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.length === 0) setNotes(INITIAL_NOTES);
      else setNotes(parsed);
    } else {
      setNotes(INITIAL_NOTES);
    }

    // Load contacts for tagging
    const savedContacts = localStorage.getItem('contacts');
    if (savedContacts) setContacts(JSON.parse(savedContacts));

    // Listen for contact updates
    const handleContactUpdate = () => {
        const updated = localStorage.getItem('contacts');
        if (updated) setContacts(JSON.parse(updated));
    };
    window.addEventListener('contacts_updated', handleContactUpdate);
    return () => window.removeEventListener('contacts_updated', handleContactUpdate);
  }, []);

  useEffect(() => {
    localStorage.setItem('notes_db', JSON.stringify(notes));
  }, [notes]);

  const handleAddNew = () => {
    setActiveNote(null);
    setEditTitle('');
    setEditContent('');
    setEditColor('yellow');
    setEditContactId('');
    setView('editor');
  };

  const handleEdit = (note: Note) => {
    setActiveNote(note);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditColor(note.color);
    setEditContactId(note.contactId || '');
    setView('editor');
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('آیا از حذف این یادداشت اطمینان دارید؟')) {
      setNotes(notes.filter(n => n.id !== id));
      if (activeNote?.id === id) setView('list');
    }
  };

  const handleSave = () => {
    if (!editContent.trim()) {
       setView('list');
       return;
    }

    const title = editTitle.trim() || 'بدون عنوان';
    const timestamp = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });

    if (activeNote) {
      setNotes(notes.map(n => n.id === activeNote.id ? {
        ...n,
        title,
        content: editContent,
        color: editColor,
        contactId: editContactId || undefined,
        updatedAt: timestamp
      } : n));
    } else {
      const newNote: Note = {
        id: Date.now().toString(),
        title,
        content: editContent,
        color: editColor,
        contactId: editContactId || undefined,
        updatedAt: timestamp
      };
      setNotes([newNote, ...notes]);
    }
    setView('list');
  };

  const getContactName = (id?: string) => contacts.find(c => c.id === id)?.name;

  const filteredNotes = notes.filter(n => {
    const contactMatch = getContactName(n.contactId)?.toLowerCase().includes(searchQuery.toLowerCase());
    return n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
           n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
           contactMatch;
  });

  const getColorClass = (colorId: string) => COLORS.find(c => c.id === colorId) || COLORS[0];

  return (
    <div className="flex flex-col h-full glass-container rounded-2xl overflow-hidden relative font-[Vazirmatn]">
      
      {/* Header */}
      <div className="p-3 border-b border-slate-200/80 dark:border-white/10 bg-amber-500/10 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2 text-amber-800 dark:text-yellow-200">
           <StickyNote size={18} />
           <span className="text-sm font-bold">یادداشت‌ها</span>
        </div>
        {view === 'list' && (
           <button 
             onClick={handleAddNew}
             className="p-1.5 bg-yellow-500 hover:bg-yellow-400 text-yellow-950 rounded-lg transition-colors shadow-lg shadow-yellow-500/20"
           >
             <Plus size={16} />
           </button>
        )}
      </div>

      {/* LIST VIEW */}
      {view === 'list' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Search */}
          <div className="p-3 pb-0">
            <div className="relative">
               <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30" />
               <input 
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
                 placeholder="جستجو در متن یا نام مشتری..."
                 className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pr-9 pl-3 text-xs focus:outline-none focus:border-yellow-500/50 transition-colors"
               />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
             {filteredNotes.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-40 opacity-40 text-center gap-2">
                 <StickyNote size={32} />
                 <p className="text-xs">یادداشتی یافت نشد</p>
                 <button onClick={handleAddNew} className="text-xs text-yellow-400 hover:underline">ایجاد یادداشت جدید</button>
               </div>
             ) : (
               filteredNotes.map(note => {
                 const theme = getColorClass(note.color);
                 const contactName = getContactName(note.contactId);
                 return (
                   <div 
                     key={note.id}
                     onClick={() => handleEdit(note)}
                     className={`group relative p-3 rounded-xl cursor-pointer transition-all hover:scale-[1.02] border border-transparent ${theme.bg} ${theme.text}`}
                   >
                     <div className="flex justify-between items-start mb-1">
                        <h4 className="font-bold text-sm line-clamp-1">{note.title}</h4>
                        <span className="text-[10px] opacity-60 shrink-0 font-mono">{note.updatedAt}</span>
                     </div>
                     <p className="text-xs opacity-80 line-clamp-2 leading-relaxed h-8 whitespace-pre-wrap mb-2">
                       {note.content}
                     </p>

                     {/* Tagged Customer Badge */}
                     {contactName && (
                        <div className="flex items-center gap-1.5 bg-black/10 w-fit px-2 py-0.5 rounded-full text-[9px] font-bold">
                            <Tag size={10} />
                            {contactName}
                        </div>
                     )}
                     
                     <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                        <button onClick={(e) => handleDelete(note.id, e)} className="p-1.5 bg-black/10 hover:bg-red-500 hover:text-white rounded-lg transition-colors">
                           <Trash2 size={12} />
                        </button>
                     </div>
                   </div>
                 );
               })
             )}
          </div>
        </div>
      )}

      {/* EDITOR VIEW */}
      {view === 'editor' && (
        <div className="flex-1 flex flex-col bg-slate-900/50 relative animate-in slide-in-from-left-5">
           <div className="p-3 border-b border-white/10 flex items-center justify-between gap-2 overflow-x-auto bg-black/20">
              <div className="flex gap-2">
                {COLORS.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setEditColor(c.id)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${c.bg} ${editColor === c.id ? 'border-white scale-110 shadow-lg' : 'border-transparent opacity-60 hover:opacity-100'}`}
                  />
                ))}
              </div>
              
              {/* Customer Tagger Dropdown */}
              <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
                <User size={14} className="text-white/40" />
                <select 
                    value={editContactId} 
                    onChange={e => setEditContactId(e.target.value)}
                    className="bg-transparent text-[10px] font-bold focus:outline-none appearance-none cursor-pointer"
                >
                    <option value="" className="bg-slate-800">تگ مشتری...</option>
                    {contacts.map(c => <option key={c.id} value={c.id} className="bg-slate-800">{c.name}</option>)}
                </select>
              </div>
           </div>
           
           <div className="p-4 pb-0">
             <input 
               value={editTitle}
               onChange={(e) => setEditTitle(e.target.value)}
               placeholder="عنوان یادداشت..."
               className="w-full bg-transparent text-lg font-bold placeholder-white/30 focus:outline-none border-b border-white/5 pb-2"
               autoFocus={!activeNote}
             />
           </div>
           
           <textarea 
             value={editContent}
             onChange={(e) => setEditContent(e.target.value)}
             placeholder="متن خود را اینجا بنویسید..."
             className="flex-1 w-full bg-transparent p-4 text-sm leading-relaxed resize-none focus:outline-none custom-scrollbar"
           />

           <div className="p-3 border-t border-white/10 flex gap-2">
              <button 
                onClick={handleSave}
                className="flex-1 bg-green-600 hover:bg-green-500 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-green-600/20"
              >
                <Save size={16} />
                ذخیره نهایی
              </button>
              <button 
                onClick={() => setView('list')}
                className="px-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
              >
                <ArrowRight size={18} />
              </button>
           </div>
        </div>
      )}
    </div>
  );
};

export default NotesWidget;
