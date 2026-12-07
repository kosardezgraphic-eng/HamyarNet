import fs from 'fs';

let content = fs.readFileSync('components/AppearanceSettings.tsx', 'utf-8');

const isLight = "paletteMode === 'light'"; // just to remember it's dynamic in the component. We can just write code that uses it.

const generalTabContent = `
            {activeTab === 'general' && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-bold opacity-90 mb-3 flex items-center gap-2">
                      <Sun size={16} className="text-amber-500" /> حالت کلی تم برنامه
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'light', label: 'روشن', icon: Sun },
                        { id: 'dark', label: 'تاریک', icon: Moon },
                        { id: 'system', label: 'سیستم', icon: Monitor }
                      ].map(mode => {
                        const ModeIcon = mode.icon;
                        return (
                          <button
                            key={mode.id}
                            onClick={() => updateAppearanceState({ themeMode: mode.id as any })}
                            className={\`p-3 rounded-2xl border flex flex-col items-center gap-1.5 font-bold text-[10px] transition-all cursor-pointer \${
                              currentAppearance.themeMode === mode.id
                                ? 'border-blue-500 bg-blue-500/10 text-blue-500 dark:text-blue-400'
                                : 'border-white/5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'
                            }\`}
                          >
                            <ModeIcon size={16} />
                            <span>{mode.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold opacity-90 mb-3 flex items-center gap-2">
                      <Palette size={16} className="text-blue-500" /> تم رنگی (Accent)
                    </h3>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {PALETTES.map(p => (
                        <button
                          key={p.id}
                          onClick={() => updateAppearanceState({ primaryColor: p.id })}
                          className={\`p-2 rounded-2xl border flex flex-col items-center justify-center gap-1 font-bold text-[9px] transition-all cursor-pointer \${
                            currentAppearance.primaryColor === p.id
                              ? 'border-blue-500 bg-blue-500/10 text-blue-500 dark:text-blue-400 scale-105 ring-2 ring-blue-500/20'
                              : 'border-white/5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'
                          }\`}
                          title={p.name}
                        >
                          <span className={\`w-5 h-5 rounded-full \${p.colorClass} shadow-sm border border-black/10 dark:border-white/10\`} />
                          <span className="truncate w-full text-center">{p.name.split(' ')[0]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <hr className="border-black/5 dark:border-white/5" />

                <div>
                  <h3 className="text-sm font-bold opacity-90 mb-3 flex items-center gap-2">
                    <ImageIcon size={16} className="text-violet-500" /> نوع پس‌زمینه
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'abstract', label: 'پیش‌فرض' },
                      { id: 'solid', label: 'تک رنگ' },
                      { id: 'gradient', label: 'گرادیانت' },
                      { id: 'custom', label: 'عکس دلخواه' }
                    ].map(bg => (
                      <button
                        key={bg.id}
                        onClick={() => updateAppearanceState({ bgType: bg.id as any })}
                        className={\`p-2.5 rounded-xl border flex items-center justify-center gap-2 transition-all cursor-pointer \${
                          currentAppearance.bgType === bg.id
                            ? 'border-blue-500 bg-blue-500/10 text-blue-500 dark:text-blue-400'
                            : 'border-white/5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'
                        }\`}
                      >
                        <span className="text-xs font-bold">{bg.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conditional rendering for custom settings based on bgType */}
                {(currentAppearance.bgType === 'solid' || currentAppearance.bgType === 'gradient' || currentAppearance.bgType === 'custom') && (
                   <div className="p-4 bg-black/5 dark:bg-white/5 rounded-2xl border border-black/5 dark:border-white/5">
                    {currentAppearance.bgType === 'solid' && (
                      <div className="flex gap-4 items-center">
                        <label className="text-xs font-bold opacity-75">انتخاب رنگ پس‌زمینه تخت:</label>
                        <input 
                          type="color" 
                          value={currentAppearance.bgSolidColor}
                          onChange={(e) => updateAppearanceState({ bgSolidColor: e.target.value })}
                          className="w-10 h-8 rounded border border-black/10 dark:border-white/20 bg-transparent cursor-pointer"
                        />
                      </div>
                    )}
                    {currentAppearance.bgType === 'gradient' && (
                      <div className="grid grid-cols-2 gap-2">
                        {(isLight ? [
                          { label: 'سفید یخی', value: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)' },
                          { label: 'طلوع آبی', value: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)' },
                          { label: 'نسیم بهاری', value: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)' },
                          { label: 'غروب پاستلی', value: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)' }
                        ] : [
                          { label: 'سحابی بنفش', value: 'linear-gradient(135deg, #2e0854 0%, #0c0214 100%)' },
                          { label: 'غروب طلایی', value: 'linear-gradient(135deg, #1f1300 0%, #050300 100%)' },
                          { label: 'تاریکی عمیق', value: 'linear-gradient(135deg, #02111a 0%, #000407 100%)' },
                          { label: 'جنگل تاریک', value: 'linear-gradient(135deg, #031405 0%, #000401 100%)' }
                        ]).map(grad => (
                          <button
                            key={grad.label}
                            onClick={() => updateAppearanceState({ bgGradient: grad.value })}
                            className={\`p-3 rounded-xl text-[10px] font-bold border transition-all cursor-pointer shadow-sm \${
                              currentAppearance.bgGradient === grad.value ? 'border-blue-500 scale-105 ring-2 ring-blue-500/30 z-10' : 'border-black/5 dark:border-white/10'
                            }\`}
                            style={{ background: grad.value, color: isLight ? '#334155' : '#f8fafc' }}
                          >
                            {grad.label}
                          </button>
                        ))}
                      </div>
                    )}
                    {currentAppearance.bgType === 'custom' && (
                      <label className="flex items-center justify-center gap-3 border border-dashed border-black/20 dark:border-white/20 rounded-xl py-4 bg-black/5 dark:bg-white/5 cursor-pointer hover:bg-black/10 dark:hover:bg-white/10 transition-all">
                        <Upload size={18} className="text-blue-500" />
                        <span className="text-xs font-bold">بارگذاری عکس دلخواه</span>
                        <input 
                          type="file" accept="image/*" className="hidden" 
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = () => typeof reader.result === 'string' && updateAppearanceState({ bgImageUrl: reader.result });
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>
            )}
`;

const layoutTabContent = `
            {activeTab === 'layout' && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Fonts */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold opacity-90 flex items-center gap-2">
                      <Type size={16} className="text-pink-500" /> فونت و متن
                    </h3>
                    <select
                      value={currentAppearance.fontFamily}
                      onChange={(e) => updateAppearanceState({ fontFamily: e.target.value as any })}
                      className="w-full bg-black/5 dark:bg-slate-900 border border-black/10 dark:border-white/10 rounded-xl p-2.5 text-xs font-bold"
                    >
                      <option value="Vazirmatn">فونت وزیرمتن</option>
                      <option value="Inter">فونت Inter</option>
                      <option value="Space Grotesk">فونت Space Grotesk</option>
                      <option value="JetBrains Mono">فونت JetBrains Mono</option>
                    </select>
                    
                    <select
                      value={currentAppearance.fontSize}
                      onChange={(e) => updateAppearanceState({ fontSize: e.target.value as any })}
                      className="w-full bg-black/5 dark:bg-slate-900 border border-black/10 dark:border-white/10 rounded-xl p-2.5 text-xs font-bold"
                    >
                      <option value="small">اندازه متن: کوچک</option>
                      <option value="medium">اندازه متن: متوسط</option>
                      <option value="large">اندازه متن: بزرگ</option>
                    </select>
                  </div>

                  {/* UI Elements */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold opacity-90 flex items-center gap-2">
                      <Layout size={16} className="text-emerald-500" /> شکل ظاهری اجزا
                    </h3>
                    
                    <select
                      value={currentAppearance.cardRadius}
                      onChange={(e) => updateAppearanceState({ cardRadius: e.target.value as any, sidebarRounded: e.target.value as any })}
                      className="w-full bg-black/5 dark:bg-slate-900 border border-black/10 dark:border-white/10 rounded-xl p-2.5 text-xs font-bold"
                    >
                      <option value="none">گوشه‌ها: تیز</option>
                      <option value="md">گوشه‌ها: ملایم</option>
                      <option value="xl">گوشه‌ها: گرد</option>
                    </select>

                     <button
                        onClick={() => updateAppearanceState({ cardGlass: !currentAppearance.cardGlass, sidebarGlass: !currentAppearance.cardGlass })}
                        className={\`w-full p-2.5 rounded-xl text-xs font-bold border transition-all \${currentAppearance.cardGlass ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5'}\`}
                      >
                        حالت شیشه‌ای (Glassmorphism)
                      </button>
                  </div>
                </div>
              </div>
            )}
`;

const advancedTabContent = `
            {activeTab === 'advanced' && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Effects */}
                  <div>
                    <h3 className="text-sm font-bold opacity-90 mb-3 flex items-center gap-2">
                      <Sparkles size={16} className="text-cyan-500" /> افکت‌ها
                    </h3>
                    <div className="grid grid-cols-1 gap-2">
                      {[
                        { key: 'animationsEnabled', label: 'انیمیشن‌های برنامه' },
                        { key: 'reduceMotion', label: 'کاهش حرکت‌ها' }
                      ].map(opt => (
                        <button
                          key={opt.key}
                          onClick={() => updateAppearanceState({ [opt.key]: !(currentAppearance as any)[opt.key] })}
                          className={\`p-3 rounded-xl border flex items-center justify-between gap-1 transition-all cursor-pointer \${
                            (currentAppearance as any)[opt.key]
                              ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
                              : 'border-black/5 dark:border-white/5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10'
                          }\`}
                        >
                          <span className="text-xs font-bold">{opt.label}</span>
                          <div className={\`w-8 h-4 rounded-full transition-colors \${(currentAppearance as any)[opt.key] ? 'bg-cyan-500' : 'bg-slate-300 dark:bg-slate-600'}\`}></div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Save & Reset */}
                  <div>
                     <h3 className="text-sm font-bold opacity-90 mb-3 flex items-center gap-2">
                      <Sliders size={16} className="text-blue-500" /> مدیریت تنظیمات
                    </h3>
                    <div className="grid grid-cols-1 gap-2">
                      <button onClick={handleResetToDefault} className="p-3 bg-red-600/10 hover:bg-red-600/20 text-red-600 dark:text-red-400 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all border border-red-500/20">
                        <RefreshCw size={14} /> بازنشانی به پیش‌فرض
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
`;

const startIndex = content.indexOf("{activeTab === 'general' && (");
const endIndex = content.indexOf("</div>\\n\\n        {/* LEFT SIDE: Dynamic");
// we need to be careful with \n vs actual newline
const endRegex = /<\/div>\s*<\/div>\s*\{\/\* LEFT SIDE: Dynamic/m;
const match = content.match(endRegex);

if (startIndex === -1 || !match) {
  console.error("Could not find blocks");
  process.exit(1);
}

const before = content.substring(0, startIndex);
const after = content.substring(match.index);

const newContent = before + generalTabContent + layoutTabContent + advancedTabContent + "          " + after;

fs.writeFileSync('components/AppearanceSettings.tsx', newContent);
console.log("File updated successfully.");
