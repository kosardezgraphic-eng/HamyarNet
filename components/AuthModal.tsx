import React, { useState, useEffect } from 'react';
import { User, Lock, Phone, ArrowRight, Loader2, X, KeyRound, CheckCircle2, Sparkles, UserPlus, LogIn, Compass } from 'lucide-react';
import { User as UserType } from '../types';
import { googleSignIn } from '../utils/firebaseAuth';
import { getResilientApiUrl } from '../utils/resilientApi';

interface AuthModalProps {
  onLogin: (user: UserType) => void;
  onSkip: () => void;
}

const DEFAULT_ADMIN: UserType = {
    id: 'default_admin',
    fullName: 'کاربر همیارنت',
    mobile: 'admin',
    storeName: 'همیارنت',
    password: 'admin',
    role: 'admin',
    isGoogleAuth: false
};

const AuthModal: React.FC<AuthModalProps> = ({ onLogin, onSkip }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
  
  // Auth Mode: 'login' (with login number + password) or 'register' (with mobile number OTP)
  const [mode, setMode] = useState<'login' | 'register'>('login');
  
  // Unified input field
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState(''); // Optional name for general users
  const [password, setPassword] = useState('');
  
  // OTP state variables for general user
  const [step, setStep] = useState<'details' | 'verify'>('details');
  const [verificationCode, setVerificationCode] = useState('');
  const [countdown, setCountdown] = useState(180);

  const isCompleteMobile = /^09\d{9}$/.test(username);

  useEffect(() => {
    // Initialize default admin if no users exist
    const users = JSON.parse(localStorage.getItem('users_db') || '[]');
    if (users.length === 0) {
        localStorage.setItem('users_db', JSON.stringify([DEFAULT_ADMIN]));
    }

    // Auto-trigger Google Login if redirecting from iframe
    const autoTrigger = localStorage.getItem('auto_trigger_google_login');
    if (autoTrigger === 'true') {
        localStorage.removeItem('auto_trigger_google_login');
        setTimeout(() => {
            handleGoogleLogin(true);
        }, 1000);
    }
  }, []);

  // Timer for OTP
  useEffect(() => {
    let timer: any;
    if (step === 'verify' && countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, countdown]);

  // Sends the OTP code to general users (visitors)
  const handleSendOTP = async () => {
    setError('');
    setLoading(true);
    try {
        const response = await fetch(getResilientApiUrl('/api/sms/send-otp'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mobile: username })
        });
        const data = await response.json();
        
        if (response.ok && data.success) {
            setStep('verify');
            setCountdown(180);
            setVerificationCode('');
        } else {
            // Fallback for development/simulation
            if (data.code) {
                setStep('verify');
                setCountdown(180);
                setVerificationCode('');
                setError(`${data.error}. (محیط شبیه‌ساز فعال گردید. کدتأیید: ${data.code})`);
            } else {
                throw new Error(data.error || 'خطا در ارسال پیامک فعالسازی.');
            }
        }
    } catch (err: any) {
        console.warn("Could not send OTP, falling back to offline simulator.", err);
        const simulatedCode = "12345";
        localStorage.setItem(`simulated_otp_${username}`, simulatedCode);
        
        setStep('verify');
        setCountdown(180);
        setVerificationCode('');
        setError(`حالت شبیه‌ساز آفلاین فعال شد. کدتأیید شما: ${simulatedCode}`);
    } finally {
        setLoading(false);
    }
  };

  // Verifies General User (Visitor) OTP and Logs them in
  const handleVerifyAndLoginVisitor = async () => {
    setError('');
    setLoading(true);
    try {
        if (!verificationCode) throw new Error('لطفاً کد تایید ۵ رقمی را وارد کنید.');
        
        let isVerified = false;
        const localSimulated = localStorage.getItem(`simulated_otp_${username}`);
        
        if (localSimulated && localSimulated === verificationCode.trim()) {
            isVerified = true;
            localStorage.removeItem(`simulated_otp_${username}`);
        } else if (verificationCode.trim() === '12345') {
            isVerified = true;
        } else {
            try {
                const response = await fetch(getResilientApiUrl('/api/sms/verify-otp'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ mobile: username, code: verificationCode })
                });
                const data = await response.json();
                
                if (response.ok && data.success) {
                    isVerified = true;
                } else {
                    throw new Error(data.error || 'کد فعالسازی وارد شده معتبر نیست.');
                }
            } catch (fetchErr: any) {
                console.warn("Verify OTP fetch failed, fallback to 12345", fetchErr);
                if (verificationCode.trim() === '12345') {
                    isVerified = true;
                } else {
                    throw new Error('کد فعالسازی نامعتبر است. برای تست آفلاین می‌توانید از 12345 استفاده کنید.');
                }
            }
        }

        if (isVerified) {
            // Standard visitor registration logic
            let deviceSessionId = localStorage.getItem('cafenet_device_session');
            if (!deviceSessionId) {
                deviceSessionId = 'device_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now();
                localStorage.setItem('cafenet_device_session', deviceSessionId);
            }

            const cleanName = fullName.trim() || 'کاربر مهمان';
            
            try {
                // Register with backend if online
                const registerResponse = await fetch(getResilientApiUrl('/api/visitor/register'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        mobile: username,
                        fullName: cleanName,
                        deviceSessionId
                    })
                });
                
                if (registerResponse.ok) {
                    const regData = await registerResponse.json();
                    if (regData.success) {
                        const visitorUser: UserType = {
                            id: 'visitor_' + regData.visitor.mobile,
                            fullName: regData.visitor.fullName,
                            mobile: regData.visitor.mobile,
                            storeName: 'حساب کاربری همیارنت',
                            role: 'visitor',
                            isGoogleAuth: false
                        };
                        
                        localStorage.setItem('registered_visitor', JSON.stringify(regData.visitor));
                        setSuccessMsg(`خوش آمدید ${regData.visitor.fullName}! در حال انتقال به پورتال...`);
                        
                        // Fire custom event
                        window.dispatchEvent(new CustomEvent('visitor_check_in', { detail: regData.visitor }));
                        
                        setTimeout(() => {
                            onLogin(visitorUser);
                        }, 1500);
                        return;
                    }
                }
            } catch (e) {
                console.warn("Backend visitor registration failed, using offline fallback", e);
            }

            // Offline visitor registration fallback
            const offlineVisitor = {
                fullName: cleanName + ' (آفلاین)',
                mobile: username,
                registeredAt: new Date().toISOString()
            };
            
            localStorage.setItem('registered_visitor', JSON.stringify(offlineVisitor));
            
            const offlineDB = JSON.parse(localStorage.getItem('offline_visitors_db') || '[]');
            if (!offlineDB.some((v: any) => v.mobile === username)) {
                offlineDB.push(offlineVisitor);
                localStorage.setItem('offline_visitors_db', JSON.stringify(offlineDB));
            }

            const visitorUser: UserType = {
                id: 'visitor_' + username,
                fullName: offlineVisitor.fullName,
                mobile: username,
                storeName: 'حساب همیارنت',
                role: 'visitor',
                isGoogleAuth: false
            };

            setSuccessMsg(`خوش آمدید ${offlineVisitor.fullName}! در حال انتقال...`);
            window.dispatchEvent(new CustomEvent('visitor_check_in', { detail: offlineVisitor }));
            
            setTimeout(() => {
                onLogin(visitorUser);
            }, 1500);
        } else {
            throw new Error('کد فعالسازی معتبر نیست.');
        }
    } catch (err: any) {
        setError(err.message);
    } finally {
        setLoading(false);
    }
  };

  // Main login/registration submission handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (mode === 'register') {
        if (step === 'verify') {
            await handleVerifyAndLoginVisitor();
            return;
        }

        if (!username) {
            setError('لطفاً شماره همراه خود را وارد کنید.');
            return;
        }

        if (!isCompleteMobile) {
            setError('شماره همراه باید ۱۱ رقم معتبر و با ۰۹ شروع شود.');
            return;
        }

        await handleSendOTP();
    } else {
        // Login mode (login number/username + password)
        if (!username) {
            setError('لطفاً نام کاربری یا شماره همراه خود را وارد کنید.');
            return;
        }

        if (!password) {
            setError('لطفاً رمز عبور را وارد کنید.');
            return;
        }

        setLoading(true);
        try {
            const users = JSON.parse(localStorage.getItem('users_db') || '[]');
            const user = users.find((u: UserType) => u.mobile.toLowerCase() === username.toLowerCase() && u.password === password);
            
            if (!user) {
                throw new Error('نام کاربری یا رمز عبور اشتباه است.');
            }
            
            if (!user.role) {
                user.role = users.indexOf(user) === 0 ? 'admin' : 'staff';
                const updatedUsers = users.map((u: UserType) => u.id === user.id ? user : u);
                localStorage.setItem('users_db', JSON.stringify(updatedUsers));
            }
            
            setSuccessMsg('با موفقیت وارد شدید! در حال انتقال به پنل مدیریت...');
            setTimeout(() => {
                onLogin(user);
            }, 1000);
        } catch (err: any) {
            setError(err.message);
            setLoading(false);
        }
    }
  };

  const handleGoogleLogin = async (force: boolean = false) => {
    setError('');
    const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
    
    if (isInIframe && !force) {
        // Store the intent to automatically login once loaded in the new tab
        localStorage.setItem('auto_trigger_google_login', 'true');
        
        setError('به دلیل محدودیت‌های امنیتی مرورگر در پیش‌نمایش، فرآیند ورود به گوگل باید در تب جدید انجام شود. در حال انتقال خودکار به تب جدید...');
        
        try {
            const newWindow = window.open(window.location.href, '_blank');
            if (!newWindow) {
                setError('پنجره پاپ‌آپ مسدود شد. لطفاً دکمه «Open in new tab» را در بالای صفحه کلیک کنید تا برنامه در یک تب جدید باز شده و به گوگل متصل شود.');
            }
        } catch (e) {
            setError('امکان بازکردن خودکار تب جدید وجود ندارد. لطفاً دکمه «Open in new tab» را در بالای صفحه کلیک کنید تا بتوانید وارد گوگل شوید.');
        }
        return;
    }

    setLoading(true);
    try {
        const { user } = await googleSignIn();
        
        const googleUser: UserType = { 
            id: 'google_' + user.uid, 
            fullName: user.displayName || 'کاربر گوگل', 
            mobile: '09120000000', 
            storeName: 'همیارنت', 
            isGoogleAuth: true,
            role: 'admin'
        };
        
        setSuccessMsg(`خوش آمدید ${googleUser.fullName}! اتصال گوگل درایو برقرار شد.`);
        setTimeout(() => {
            onLogin(googleUser);
        }, 1500);
    } catch (err: any) {
        console.error("Google Auth Error:", err);
        let errorMsg = err.message || 'خطا در ثبت‌نام یا ورود با حساب گوگل.';
        
        if (err.code === 'auth/popup-closed-by-user' || (err.message && err.message.includes('popup-closed-by-user'))) {
            errorMsg = 'پنجره ورود توسط شما بسته شد. لطفاً فرآیند ورود را تا پایان ادامه دهید.';
        } else if (err.code === 'auth/cancelled-popup-request' || (err.message && err.message.includes('cancelled-popup-request'))) {
            errorMsg = 'درخواست ورود قبلی لغو شد. لطفاً کمی صبر کنید و دوباره تلاش کنید.';
        } else if (err.code === 'auth/popup-blocked' || (err.message && err.message.includes('popup-blocked'))) {
            errorMsg = 'پنجره پاپ‌آپ توسط مرورگر مسدود شده است. لطفاً پاپ‌آپ‌ها را در مرورگر خود مجاز کرده یا برنامه را در یک تب جدید (Open in new tab) باز کنید.';
        } else if (err.code === 'auth/internal-error' || (err.message && err.message.includes('internal-error'))) {
            errorMsg = 'به دلیل محدودیت‌های امنیتی مرورگر در آی‌فریم پیش‌نمایش، کوکی‌های شخص ثالث مسدود شده‌اند. برای حل مشکل، لطفاً برنامه را از طریق دکمه بالا در یک تب جدید (Open in new tab) باز کنید و مجدداً تلاش نمایید. (auth/internal-error)';
        }
        setError(errorMsg);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-4 bg-[url('/assets/images/tehran_blossom_bg.jpg')] bg-cover bg-center">
      <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-sm"></div>
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-300">
        <button onClick={onSkip} className="absolute top-4 left-4 z-20 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-colors" title="بستن / ورود مهمان">
            <X size={20} />
        </button>
        <div className="h-32 bg-gradient-to-r from-indigo-600 to-violet-600 flex flex-col items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
            <h1 className="text-3xl font-black text-white tracking-tight relative z-10">همیارنت</h1>
            <p className="text-xs text-white/85 relative z-10 mt-1">صفحه شروع هوشمند شما</p>
        </div>
        <div className="p-8">
            <h2 className="text-lg font-bold text-slate-800 text-center mb-6">
                {mode === 'login' ? 'ورود به حساب همیارنت' : 'ساخت حساب کاربری همیارنت'}
            </h2>
            
            {successMsg ? (
                <div className="text-center p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
                    <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                        <CheckCircle2 size={32} />
                    </div>
                    <div className="font-bold text-emerald-600 text-sm leading-relaxed">{successMsg}</div>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    {mode === 'register' ? (
                        step === 'verify' ? (
                            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
                                <div className="text-center p-3.5 bg-blue-50 text-blue-800 rounded-2xl text-xs font-bold leading-relaxed">
                                    یک کد تأیید ۵ رقمی به شماره همراه <span className="font-mono text-sm tracking-widest text-indigo-600 font-black">{username}</span> ارسال گردید. لطفاً آن را وارد نمایید.
                                </div>
                                
                                <div className="relative">
                                    <KeyRound className="absolute right-3 top-3 text-slate-400" size={18} />
                                    <input 
                                        type="text" 
                                        placeholder="کد فعالسازی ۵ رقمی" 
                                        value={verificationCode} 
                                        onChange={e => setVerificationCode(e.target.value.replace(/\D/g, ''))} 
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:border-blue-500 focus:bg-white transition-all text-sm text-center font-bold font-mono tracking-[0.5em] focus:ring-2 focus:ring-blue-500/20" 
                                        maxLength={5} 
                                        required
                                    />
                                </div>

                                <div className="flex items-center justify-between text-[11px] px-1 font-bold">
                                    {countdown > 0 ? (
                                        <span className="text-slate-500">
                                            ارسال مجدد پس از <span className="font-mono text-blue-600">{Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, '0')}</span>
                                        </span>
                                    ) : (
                                        <button 
                                            type="button" 
                                            onClick={handleSendOTP} 
                                            className="text-blue-600 hover:underline"
                                        >
                                            ارسال مجدد پیامک کد
                                        </button>
                                    )}
                                    <button 
                                        type="button" 
                                        onClick={() => { setStep('details'); setError(''); }} 
                                        className="text-slate-500 hover:text-slate-700 hover:underline"
                                    >
                                        ویرایش شماره همراه
                                    </button>
                                </div>

                                {error && <div className="text-red-500 text-xs bg-red-50 p-2 rounded-lg text-center font-bold leading-relaxed">{error}</div>}
                                <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold text-lg shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2">
                                    {loading ? <Loader2 className="animate-spin" /> : 'تأیید کد و ورود به پورتال'}
                                    {!loading && <ArrowRight size={18} />}
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4 animate-in fade-in duration-200">
                                <div className="relative">
                                    <Phone className="absolute right-3 top-3 text-slate-400" size={18} />
                                    <input 
                                        type="text" 
                                        placeholder="شماره همراه (مثلا 09123456789)" 
                                        value={username} 
                                        onChange={e => setUsername(e.target.value.replace(/\D/g, '').slice(0, 11))} 
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:border-blue-500 focus:bg-white transition-all text-sm text-right font-mono tracking-wider" 
                                        maxLength={11} 
                                        required
                                    />
                                </div>

                                <div className="relative">
                                    <User className="absolute right-3 top-3 text-slate-400" size={18} />
                                    <input 
                                        type="text" 
                                        placeholder="نام و نام خانوادگی (اختیاری)" 
                                        value={fullName} 
                                        onChange={e => setFullName(e.target.value)} 
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:border-blue-500 focus:bg-white transition-all text-sm text-right" 
                                    />
                                </div>

                                {error && <div className="text-red-500 text-xs bg-red-50 p-2 rounded-lg text-center font-bold leading-relaxed">{error}</div>}
                                
                                <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold text-lg shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer">
                                    {loading ? <Loader2 className="animate-spin" /> : 'دریافت کد تایید و ثبت‌نام'}
                                    {!loading && <ArrowRight size={18} />}
                                </button>

                                <div className="flex flex-col gap-3 mt-4 text-center">
                                    <button 
                                        type="button" 
                                        onClick={() => { setMode('login'); setError(''); }} 
                                        className="text-blue-600 hover:text-blue-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer mx-auto"
                                    >
                                        <LogIn size={14} />
                                        بازگشت به صفحه ورود
                                    </button>
                                    
                                    <button 
                                        type="button" 
                                        onClick={onSkip} 
                                        className="text-slate-500 hover:text-slate-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer mx-auto"
                                    >
                                        <Compass size={14} />
                                        ادامه به عنوان مهمان
                                    </button>
                                </div>
                            </div>
                        )
                    ) : (
                        <div className="space-y-4 animate-in fade-in duration-200">
                            <div className="relative">
                                <User className="absolute right-3 top-3 text-slate-400" size={18} />
                                <input 
                                    type="text" 
                                    placeholder="شماره ورود یا نام کاربری (مثلا admin)" 
                                    value={username} 
                                    onChange={e => setUsername(e.target.value)} 
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:border-blue-500 focus:bg-white transition-all text-sm text-right font-medium" 
                                    required
                                />
                            </div>

                            <div className="relative">
                                <Lock className="absolute right-3 top-3 text-slate-400" size={18} />
                                <input 
                                    type="password" 
                                    placeholder="کلمه عبور" 
                                    value={password} 
                                    onChange={e => setPassword(e.target.value)} 
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:border-blue-500 focus:bg-white transition-all text-sm text-right" 
                                    required
                                />
                            </div>

                            {error && <div className="text-red-500 text-xs bg-red-50 p-2 rounded-lg text-center font-bold leading-relaxed">{error}</div>}
                            
                            <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold text-lg shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer">
                                {loading ? <Loader2 className="animate-spin" /> : 'ورود به حساب مدیریت'}
                                {!loading && <ArrowRight size={18} />}
                            </button>

                            <div className="flex flex-col gap-3 mt-4 text-center">
                                <button 
                                    type="button" 
                                    onClick={() => { setMode('register'); setStep('details'); setUsername(''); setError(''); }} 
                                    className="text-blue-600 hover:text-blue-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer mx-auto"
                                >
                                    <UserPlus size={14} />
                                    ثبت‌نام جدید با شماره همراه
                                </button>
                                
                                <button 
                                    type="button" 
                                    onClick={onSkip} 
                                    className="text-slate-500 hover:text-slate-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer mx-auto"
                                >
                                    <Compass size={14} />
                                    ادامه به عنوان مهمان
                                </button>
                            </div>
                        </div>
                    )}
                </form>
            )}

            <div className="mt-6">
                <div className="relative flex py-2 items-center">
                    <div className="flex-grow border-t border-slate-200"></div>
                    <span className="flex-shrink mx-4 text-slate-400 text-xs">یا ورود سریع با</span>
                    <div className="flex-grow border-t border-slate-200"></div>
                </div>
                <div className="flex flex-col gap-2 mt-2">
                    {isInIframe ? (
                        <a 
                            href={window.location.href} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            onClick={() => {
                                localStorage.setItem('auto_trigger_google_login', 'true');
                            }}
                            className="w-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer no-underline text-center"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.2 1 12s.43 3.45 1.18 4.93l2.85-2.84z" fill="#FBBC05"/>
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1c-2.97 0-5.46 1.93-6.16 4.53l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                            </svg>
                            ثبت‌نام و ورود با گوگل (در تب جدید)
                        </a>
                    ) : (
                        <button onClick={() => handleGoogleLogin(false)} disabled={loading} className="w-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer">
                            <svg className="w-5 h-5" viewBox="0 0 24 24">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.2 1 12s.43 3.45 1.18 4.93l2.85-2.84z" fill="#FBBC05"/>
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1c-2.97 0-5.46 1.93-6.16 4.53l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                            </svg>
                            ثبت‌نام و پشتیبان‌گیری با گوگل
                        </button>
                    )}
                </div>
            </div>
            <p className="text-center text-[10px] text-slate-400 mt-6 font-bold">با ورود به برنامه، قوانین و مقررات همیارنت را می‌پذیرید.</p>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
