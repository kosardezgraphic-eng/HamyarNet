
import React, { useState, useEffect } from 'react';
import { UserPlus, Search, Phone, User, Trash2, X, CreditCard, FileText, ChevronDown, ChevronUp, History, CheckCircle2, Clock, Wallet, Layers, Edit } from 'lucide-react';
import { Contact, Task } from '../types';

const INITIAL_CONTACTS: Contact[] = [
  {
    id: 'c1',
    name: 'علی محمدی',
    phone: '09123456789',
    nationalCode: '0012345678',
    description: 'رمز ثنا: Aa123456 - ثبت نام ایران خودرو انجام شده'
  },
  {
    id: 'c2',
    name: 'سارا جلالی',
    phone: '09351112233',
    nationalCode: '1234567890',
    description: 'متقاضی وام ازدواج - مدارک اسکن شده در پوشه دسکتاپ'
  },
  {
    id: 'c3',
    name: 'رضا احمدی',
    phone: '09191234567',
    nationalCode: '0023456789',
    description: 'پیگیر ثبت نام مسکن ملی - وضعیت: در انتظار تایید استعلام'
  },
  {
    id: 'c4',
    name: 'مریم کاظمی',
    phone: '09369876543',
    description: 'دانشجو - سفارشات تایپ و پاورپوینت زیاد دارد. تخفیف دانشجویی لحاظ شود.'
  },
  {
    id: 'c5',
    name: 'حسین رضایی',
    phone: '09129876543',
    nationalCode: '5566778899',
    description: 'راننده تاکسی - ثبت نام لاستیک کویر تایر'
  },
  {
    id: 'c6',
    name: 'شرکت پارس تکنیک',
    phone: '09120001122',
    description: 'مشتری شرکتی - فیش حقوقی و لیست بیمه ماهانه کارکنان - تسویه ماهانه'
  },
  {
    id: 'c7',
    name: 'محسن ابراهیمی',
    phone: '09381112244',
    nationalCode: '1230004567',
    description: 'متقاضی ثبت نام کنکور سراسری - کد سوابق تحصیلی دریافت شده'
  },
  {
    id: 'c8',
    name: 'فاطمه نوری',
    phone: '09159998877',
    description: 'اظهارنامه مالیاتی مغازه پوشاک - پرونده سال ۱۴۰۲ بسته شده'
  }
];

const ContactList: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  
  // Form State
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newNationalCode, setNewNationalCode] = useState('');
  const [newDescription, setNewDescription] = useState('');

  // UI State
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('contacts');
    if (saved) {
        setContacts(JSON.parse(saved));
    } else {
        setContacts(INITIAL_CONTACTS);
    }
    
    // Load tasks for history
    const loadTasks = () => {
        const savedTasks = localStorage.getItem('tasks_v2');
        if (savedTasks) setTasks(JSON.parse(savedTasks));
    };
    loadTasks();
    
    // Listen for task updates
    window.addEventListener('tasks_updated', loadTasks);
    return () => window.removeEventListener('tasks_updated', loadTasks);
  }, []);

  useEffect(() => {
    localStorage.setItem('contacts', JSON.stringify(contacts));
    window.dispatchEvent(new Event('contacts_updated'));
  }, [contacts]);

  const openAddModal = () => {
    setEditingContactId(null);
    setNewName('');
    setNewPhone('');
    setNewNationalCode('');
    setNewDescription('');
    setShowAdd(true);
  };

  const openEditModal = (c: Contact, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingContactId(c.id);
    setNewName(c.name);
    setNewPhone(c.phone);
    setNewNationalCode(c.nationalCode || '');
    setNewDescription(c.description || '');
    setShowAdd(true);
  };

  const handleSaveContact = () => {
    if (!newName || !newPhone) return;
    
    if (editingContactId) {
        setContacts(contacts.map(c => c.id === editingContactId ? {
            ...c,
            name: newName,
            phone: newPhone,
            nationalCode: newNationalCode,
            description: newDescription
        } : c));
    } else {
        const nc: Contact = {
            id: Date.now().toString(),
            name: newName,
            phone: newPhone,
            nationalCode: newNationalCode,
            description: newDescription,
        };
        setContacts([nc, ...contacts]);
    }
    
    setNewName('');
    setNewPhone('');
    setNewNationalCode('');
    setNewDescription('');
    setEditingContactId(null);
    setShowAdd(false);
  };

  const deleteContact = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if(confirm('آیا از حذف این مشتری اطمینان دارید؟')) {
      setContacts(contacts.filter(c => c.id !== id));
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const getClientHistory = (contactId: string) => {
    const history: any[] = [];
    
    tasks.forEach(t => {
        if (t.type === 'simple' && t.contactId === contactId) {
            history.push({
                id: t.id,
                title: t.title,
                date: t.dueDate,
                type: 'simple',
                cost: t.cost,
                isPaid: t.isPaid,
                completed: t.completed
            });
        } else if (t.type === 'project' && t.items) {
            const item = t.items.find(i => i.contactId === contactId);
            if (item) {
                history.push({
                    id: t.id + item.id,
                    title: `${t.title} (${item.name})`, // Show project title
                    date: t.dueDate,
                    type: 'project',
                    cost: item.cost,
                    isPaid: item.isPaid,
                    completed: item.completed
                });
            }
        }
    });

    return history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const filtered = contacts.filter(c => {
    return c.name.includes(search) || 
           c.phone.includes(search) || 
           (c.nationalCode && c.nationalCode.includes(search));
  });

  return (
    <div className="flex flex-col h-full glass-container rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-white/10 flex justify-between items-center bg-purple-500/10">
        <div className="flex items-center gap-2">
           <User className="text-purple-400 w-5 h-5" />
           <h3 className="font-bold">دفترچه مشتریان</h3>
        </div>
        <button
          onClick={openAddModal}
          className="p-1.5 bg-purple-600 hover:bg-purple-500 rounded-lg transition-colors shadow-lg shadow-purple-500/20"
        >
          <UserPlus size={18} />
        </button>
      </div>

      <div className="p-3">
        <div className="relative flex items-center">
          <Search size={16} className="absolute right-3 opacity-40" />
          <input
            placeholder="جستجوی نام، شماره یا کد ملی..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-white/10 border border-white/20 rounded-xl py-2 pr-10 pl-4 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500/50 transition-all"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center opacity-40 mt-10 gap-2">
              <User size={24} />
              <p className="text-xs">مشتری یافت نشد</p>
          </div>
        )}
        {filtered.map(c => {
          const history = getClientHistory(c.id);
          return (
          <div 
            key={c.id} 
            onClick={() => toggleExpand(c.id)}
            className={`group bg-white/5 rounded-xl border border-transparent hover:border-purple-500/30 transition-all cursor-pointer overflow-hidden relative ${expandedId === c.id ? 'bg-white/10' : ''}`}
          >
            <div className="p-3 flex items-start justify-between">
                <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-8 h-8 shrink-0 rounded-full bg-purple-600/20 flex items-center justify-center text-purple-300 font-bold border border-purple-500/20">
                        {c.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                            <p className="text-sm font-medium truncate">{c.name}</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <p className="text-[10px] opacity-50 flex items-center gap-1">
                                <Phone size={10} /> {c.phone}
                            </p>
                            {c.nationalCode && (
                                <p className="text-[10px] opacity-50 flex items-center gap-1 text-blue-300/80">
                                    <CreditCard size={10} /> {c.nationalCode}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button onClick={(e) => openEditModal(c, e)} className="p-1.5 text-white/20 hover:text-blue-400 hover:bg-white/5 rounded-lg transition-all"><Edit size={14} /></button>
                    <button onClick={(e) => deleteContact(e, c.id)} className="p-1.5 text-white/20 hover:text-red-400 hover:bg-white/5 rounded-lg transition-all"><Trash2 size={14} /></button>
                    {expandedId === c.id ? <ChevronUp size={14} className="opacity-30" /> : <ChevronDown size={14} className="opacity-30" />}
                </div>
            </div>
            
            {/* Expanded Details */}
            {expandedId === c.id && (
                <div className="px-3 pb-3 pt-0 animate-in slide-in-from-top-2 cursor-default" onClick={e => e.stopPropagation()}>
                    <div className="h-px w-full bg-white/5 mb-3"></div>
                    <div className="space-y-2 text-xs opacity-70 mb-4">
                         {c.nationalCode && (
                             <div className="flex items-center gap-2 bg-black/20 p-2 rounded-lg">
                                 <CreditCard size={14} className="text-purple-400"/>
                                 <span>کد ملی:</span>
                                 <span className="font-mono tracking-wider select-all">{c.nationalCode}</span>
                             </div>
                         )}
                         {c.description && (
                             <div className="flex gap-2 bg-black/20 p-2 rounded-lg">
                                 <FileText size={14} className="text-yellow-400 shrink-0 mt-0.5"/>
                                 <p className="leading-relaxed">{c.description}</p>
                             </div>
                         )}
                    </div>

                    {/* History Section */}
                    <div className="border-t border-white/10 pt-3">
                        <div className="flex items-center gap-2 mb-2 text-blue-300">
                            <History size={14} />
                            <span className="font-bold">سوابق خدمات و سفارشات ({history.length})</span>
                        </div>
                        {history.length === 0 ? (
                            <p className="text-[10px] opacity-40 italic">هنوز خدمتی برای این مشتری ثبت نشده است.</p>
                        ) : (
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                                {history.map(h => (
                                    <div key={h.id} className="bg-white/5 p-2 rounded-lg border border-white/5">
                                        <div className="flex justify-between items-center mb-1">
                                            <div className="flex items-center gap-1.5">
                                                {h.type === 'project' ? <Layers size={12} className="text-purple-400"/> : <CheckCircle2 size={12} className="text-blue-400"/>}
                                                <span className="font-bold truncate max-w-[120px]">{h.title}</span>
                                            </div>
                                            <span className="text-[9px] opacity-40 flex items-center gap-1">
                                                <Clock size={10} /> {new Date(h.date).toLocaleDateString('fa-IR')}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center text-[10px]">
                                            <div className="flex gap-2">
                                                <span className={`px-1.5 rounded ${h.completed ? 'bg-green-500/20 text-green-300' : 'bg-yellow-500/20 text-yellow-300'}`}>
                                                    {h.completed ? 'انجام شده' : 'در دست اقدام'}
                                                </span>
                                                <span className={`px-1.5 rounded ${h.isPaid ? 'bg-blue-500/20 text-blue-300' : 'bg-red-500/20 text-red-300'}`}>
                                                    {h.isPaid ? 'تسویه' : 'بدهکار'}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1 font-mono opacity-60">
                                                <Wallet size={10} />
                                                {h.cost ? Number(h.cost).toLocaleString('fa-IR') : '0'} تومان
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
          </div>
        )})}
      </div>

      {showAdd && (
        <div className="absolute inset-0 z-50 bg-slate-900/95 flex flex-col p-6 animate-in zoom-in-95 overflow-y-auto">
           <div className="flex justify-between items-center mb-6 shrink-0">
              <h3 className="text-lg font-bold">{editingContactId ? 'ویرایش اطلاعات مشتری' : 'افزودن مشتری جدید'}</h3>
              <button onClick={() => setShowAdd(false)} className="p-1 hover:bg-white/10 rounded-full"><X /></button>
           </div>
           <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-xs opacity-50 mb-1 block pr-1">نام و نام خانوادگی <span className="text-red-400">*</span></label>
                    <input value={newName} onChange={e => setNewName(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 focus:outline-none focus:border-purple-500 transition-colors" placeholder="مثلا: علی محمدی"/>
                  </div>
                  <div className="col-span-1">
                    <label className="text-xs opacity-50 mb-1 block pr-1">شماره همراه <span className="text-red-400">*</span></label>
                    <input value={newPhone} onChange={e => setNewPhone(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 focus:outline-none focus:border-purple-500 transition-colors font-mono text-left dir-ltr" placeholder="0912..."/>
                  </div>
                  <div className="col-span-1">
                    <label className="text-xs opacity-50 mb-1 block pr-1">کد ملی</label>
                    <input value={newNationalCode} onChange={e => setNewNationalCode(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 focus:outline-none focus:border-purple-500 transition-colors font-mono text-left dir-ltr" placeholder="1234567890" maxLength={10}/>
                  </div>
              </div>

              <div>
                  <label className="text-xs opacity-50 mb-1 block pr-1">توضیحات تکمیلی</label>
                  <textarea value={newDescription} onChange={e => setNewDescription(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 focus:outline-none focus:border-purple-500 transition-colors resize-none h-20 text-xs" placeholder="نکاتی مثل رمز عبور ثنا، وضعیت بیمه و..."/>
              </div>
              <button onClick={handleSaveContact} disabled={!newName || !newPhone} className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed py-3 rounded-xl font-bold mt-2 transition-all shadow-lg shadow-purple-600/20">
                {editingContactId ? 'بروزرسانی اطلاعات' : 'ذخیره اطلاعات'}
              </button>
           </div>
        </div>
      )}
    </div>
  );
};

export default ContactList;
