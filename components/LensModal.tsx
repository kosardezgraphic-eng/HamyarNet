
import React, { useState, useRef } from 'react';
import { X, Upload, Search, Scan, Loader2, Image as ImageIcon } from 'lucide-react';

interface LensModalProps {
  onClose: () => void;
  theme?: 'light' | 'dark';
}

const LensModal: React.FC<LensModalProps> = ({ onClose, theme = 'dark' }) => {
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
       const file = e.dataTransfer.files[0];
       if (fileInputRef.current) {
           fileInputRef.current.files = e.dataTransfer.files;
           submitToLens();
       }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      submitToLens();
    }
  };

  const submitToLens = () => {
    setLoading(true);
    setTimeout(() => {
        if (formRef.current) {
            formRef.current.submit();
            setLoading(false);
            onClose();
        }
    }, 500);
  };

  const isLight = theme === 'light';

  return (
    <div className={`fixed inset-0 z-[1000] backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300 ${
      isLight ? 'bg-black/30' : 'bg-slate-900/80'
    }`}>
      <div className={`w-full max-w-lg rounded-[2.5rem] border shadow-4xl overflow-hidden relative animate-in zoom-in-95 ${
        isLight 
          ? 'bg-white border-slate-200 text-slate-800 shadow-2xl' 
          : 'bg-[#0f172a] border-white/20 text-white shadow-4xl'
      }`}>
        
        {/* Header */}
        <div className={`p-6 border-b flex justify-between items-center ${
          isLight 
            ? 'border-slate-100 bg-gradient-to-r from-purple-50 via-slate-50 to-indigo-50' 
            : 'border-white/10 bg-gradient-to-r from-purple-900/20 to-indigo-900/20'
        }`}>
            <div className="flex items-center gap-3">
                <div className="bg-purple-600 p-2.5 rounded-2xl shadow-lg shadow-purple-500/20">
                    <Scan className="text-white" size={24} />
                </div>
                <div>
                    <h2 className="text-xl font-bold">جستجوی تصویری گوگل</h2>
                    <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'opacity-50'}`}>تصویر خود را برای تحلیل و جستجو آپلود کنید</p>
                </div>
            </div>
            <button onClick={onClose} className={`p-2 rounded-full transition-colors ${
              isLight ? 'hover:bg-slate-100 text-slate-600' : 'hover:bg-white/10 text-white'
            }`}>
                <X size={24} />
            </button>
        </div>

        {/* Content */}
        <div className="p-8">
            <div 
                className={`relative h-64 border-2 border-dashed rounded-[2rem] transition-all flex flex-col items-center justify-center cursor-pointer overflow-hidden ${
                  dragActive 
                    ? 'border-purple-500 bg-purple-500/10' 
                    : isLight 
                      ? 'border-slate-200 hover:border-purple-400 hover:bg-purple-50/20' 
                      : 'border-white/10 hover:border-white/30 hover:bg-white/5'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => !loading && fileInputRef.current?.click()}
            >
                {loading ? (
                    <div className="flex flex-col items-center gap-4">
                        <Loader2 className="animate-spin text-purple-500" size={48} />
                        <p className={`font-bold text-sm animate-pulse ${isLight ? 'text-purple-600' : 'text-purple-400'}`}>در حال آماده‌سازی برای گوگل لنز...</p>
                    </div>
                ) : (
                    <>
                        <div className={`p-5 rounded-full mb-4 group-hover:scale-110 transition-transform ${
                          isLight ? 'bg-purple-50 text-purple-600' : 'bg-white/5 text-purple-400'
                        }`}>
                            <Upload size={40} />
                        </div>
                        <p className="text-lg font-bold mb-1">عکس را اینجا بکشید</p>
                        <p className={`text-xs ${isLight ? 'text-slate-400' : 'opacity-40'}`}>یا برای انتخاب فایل کلیک کنید</p>
                    </>
                )}

                <form 
                    ref={formRef} 
                    action="https://google.com/searchbyimage/upload" 
                    method="POST" 
                    encType="multipart/form-data" 
                    target="_blank"
                    className="hidden"
                >
                    <input 
                        type="file" 
                        name="encoded_image" 
                        ref={fileInputRef} 
                        accept="image/*"
                        onChange={handleFileSelect}
                    />
                </form>
            </div>
            
            <div className={`mt-8 flex items-center gap-4 p-4 rounded-2xl border ${
              isLight ? 'bg-blue-50/40 border-blue-100/50' : 'bg-white/5 border-white/5'
            }`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  isLight ? 'bg-blue-100 text-blue-600' : 'bg-blue-500/10 text-blue-400'
                }`}>
                    <Search size={20} />
                </div>
                <p className={`text-[10px] leading-relaxed ${isLight ? 'text-slate-600' : 'opacity-60'}`}>
                    با استفاده از تکنولوژی گوگل لنز، می‌توانید محصولات مشابه را پیدا کنید، متون داخل عکس را ترجمه کنید و یا اطلاعات بیشتری در مورد اشیاء بدست آورید.
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default LensModal;
