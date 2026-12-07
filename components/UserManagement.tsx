import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { X, UserPlus, Trash2, Edit2, Shield, User as UserIcon, Check, ShieldAlert, KeyRound } from 'lucide-react';

interface UserManagementProps {
  onClose: () => void;
  currentUser: User;
}

const UserManagement: React.FC<UserManagementProps> = ({ onClose, currentUser }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    mobile: '',
    password: '',
    role: 'staff' as 'admin' | 'staff'
  });

  useEffect(() => {
    const savedUsers = localStorage.getItem('users_db');
    if (savedUsers) {
      setUsers(JSON.parse(savedUsers));
    }
  }, []);

  const saveUsers = (newUsers: User[]) => {
    setUsers(newUsers);
    localStorage.setItem('users_db', JSON.stringify(newUsers));
  };

  const handleAddUser = () => {
    if (!formData.fullName || !formData.mobile || !formData.password) {
        alert('لطفا تمام فیلدها را پر کنید');
        return;
    }
    
    // Check duplicate mobile
    if (users.some(u => u.mobile === formData.mobile && u.id !== editingId)) {
        alert('این شماره موبایل قبلا ثبت شده است');
        return;
    }

    if (editingId) {
        // Edit Mode
        const updatedUsers = users.map(u => u.id === editingId ? {
            ...u,
            fullName: formData.fullName,
            mobile: formData.mobile,
            password: formData.password, // Update password directly
            role: formData.role
        } : u);
        saveUsers(updatedUsers);
    } else {
        // Add Mode
        const newUser: User = {
            id: Date.now().toString(),
            fullName: formData.fullName,
            mobile: formData.mobile,
            password: formData.password,
            storeName: currentUser.storeName, // Inherit store name
            role: formData.role,
            isGoogleAuth: false
        };
        saveUsers([...users, newUser]);
    }

    resetForm();
  };

  const handleDelete = (id: string) => {
    if (id === currentUser.id) {
        alert('شما نمی‌توانید حساب خودتان را حذف کنید.');
        return;
    }
    if (confirm('آیا از حذف این کاربر اطمینان دارید؟')) {
        saveUsers(users.filter(u => u.id !== id));
    }
  };

  const startEdit = (user: User) => {
    setEditingId(user.id);
    setFormData({
        fullName: user.fullName,
        mobile: user.mobile,
        password: user.password || '',
        role: user.role || 'staff'
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({ fullName: '', mobile: '', password: '', role: 'staff' });
    setShowAddForm(false);
  };

  return (
    <div className="fixed inset-0 z-[600] bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-[#0f172a] w-full max-w-4xl h-[80vh] rounded-[2.5rem] border border-white/20 shadow-2xl flex flex-col overflow-hidden text-white relative">
        
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-white/10 bg-gradient-to-r from-blue-900/20 to-cyan-900/20">
             <div className="flex items-center gap-3">
                <div className="bg-blue-600 p-2.5 rounded-2xl shadow-lg">
                   <Shield className="text-white" size={24} />
                </div>
                <div>
                   <h2 className="text-xl font-bold">مدیریت کاربران</h2>
                   <p className="text-xs opacity-50 mt-1">تعریف و مدیریت دسترسی کارمندان</p>
                </div>
             </div>
             <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={24} />
             </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
            {/* Sidebar / List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold flex items-center gap-2"><UserIcon size={18}/> لیست کاربران ({users.length})</h3>
                    {!showAddForm && (
                        <button onClick={() => setShowAddForm(true)} className="flex items-center gap-1 text-xs bg-blue-600 hover:bg-blue-500 px-3 py-2 rounded-xl transition-colors font-bold">
                            <UserPlus size={14} /> افزودن کاربر
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {users.map(user => (
                        <div key={user.id} className={`p-4 rounded-2xl border transition-all ${user.id === currentUser.id ? 'bg-blue-600/10 border-blue-500/50' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}>
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${user.role === 'admin' ? 'bg-amber-500 text-black' : 'bg-slate-700 text-white'}`}>
                                        {user.fullName.charAt(0)}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-sm flex items-center gap-1">
                                            {user.fullName}
                                            {user.id === currentUser.id && <span className="text-[10px] bg-blue-500 px-1.5 rounded-md text-white">شما</span>}
                                        </h4>
                                        <p className="text-xs opacity-50 font-mono mt-0.5">{user.mobile}</p>
                                    </div>
                                </div>
                                <div className="flex gap-1">
                                    <button onClick={() => startEdit(user)} className="p-1.5 hover:bg-white/10 rounded-lg text-blue-400 transition-colors"><Edit2 size={16}/></button>
                                    {user.id !== currentUser.id && (
                                        <button onClick={() => handleDelete(user.id)} className="p-1.5 hover:bg-white/10 rounded-lg text-red-400 transition-colors"><Trash2 size={16}/></button>
                                    )}
                                </div>
                            </div>
                            <div className="mt-3 flex items-center gap-2">
                                <span className={`text-[10px] px-2 py-1 rounded-lg flex items-center gap-1 ${user.role === 'admin' ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-500/20 text-slate-300'}`}>
                                    {user.role === 'admin' ? <ShieldAlert size={12}/> : <UserIcon size={12}/>}
                                    {user.role === 'admin' ? 'مدیر سیستم' : 'کارمند'}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Form Section */}
            {showAddForm && (
                <div className="w-full md:w-1/3 bg-black/20 border-r border-white/10 p-6 flex flex-col animate-in slide-in-from-left-5">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="font-bold text-lg">{editingId ? 'ویرایش کاربر' : 'کاربر جدید'}</h3>
                        <button onClick={resetForm} className="p-1 hover:bg-white/10 rounded-full"><X size={18}/></button>
                    </div>

                    <div className="space-y-4 flex-1">
                        <div>
                            <label className="text-xs opacity-50 block mb-1.5">نام و نام خانوادگی</label>
                            <input 
                                value={formData.fullName} 
                                onChange={e => setFormData({...formData, fullName: e.target.value})}
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                                placeholder="مثلا: رضا احمدی"
                            />
                        </div>
                        <div>
                            <label className="text-xs opacity-50 block mb-1.5">شماره موبایل (نام کاربری)</label>
                            <input 
                                value={formData.mobile} 
                                onChange={e => setFormData({...formData, mobile: e.target.value})}
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 transition-colors font-mono text-left dir-ltr"
                                placeholder="09..."
                            />
                        </div>
                        <div>
                            <label className="text-xs opacity-50 block mb-1.5 flex items-center gap-1"><KeyRound size={12}/> رمز عبور</label>
                            <input 
                                value={formData.password} 
                                onChange={e => setFormData({...formData, password: e.target.value})}
                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 transition-colors font-mono text-left dir-ltr"
                                placeholder="رمز عبور..."
                            />
                        </div>
                        <div>
                            <label className="text-xs opacity-50 block mb-1.5">سطح دسترسی</label>
                            <div className="flex bg-white/5 p-1 rounded-xl">
                                <button 
                                    onClick={() => setFormData({...formData, role: 'staff'})}
                                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${formData.role === 'staff' ? 'bg-slate-600 text-white shadow-md' : 'text-white/40 hover:bg-white/5'}`}
                                >
                                    کارمند
                                </button>
                                <button 
                                    onClick={() => setFormData({...formData, role: 'admin'})}
                                    className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${formData.role === 'admin' ? 'bg-amber-600 text-white shadow-md' : 'text-white/40 hover:bg-white/5'}`}
                                >
                                    مدیر (Admin)
                                </button>
                            </div>
                        </div>
                    </div>

                    <button 
                        onClick={handleAddUser}
                        className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-xl font-bold mt-4 shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
                    >
                        <Check size={18} />
                        {editingId ? 'ذخیره تغییرات' : 'ایجاد حساب'}
                    </button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default UserManagement;