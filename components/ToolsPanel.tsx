import React, { useState, useEffect } from 'react';
import { ListTodo, StickyNote, CalendarDays, CloudSun } from 'lucide-react';
import TaskManager from './TaskManager';
import NotesWidget from './NotesWidget';
import JalaliCalendar from './JalaliCalendar';
import SimpleWeatherWidget from './SimpleWeatherWidget';

const ToolsPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'tasks' | 'notes' | 'calendar' | 'weather'>('tasks');

  useEffect(() => {
    const handleSwitch = () => setActiveTab('tasks');
    window.addEventListener('switch_tab_to_tasks', handleSwitch);
    return () => window.removeEventListener('switch_tab_to_tasks', handleSwitch);
  }, []);

  const tabs = [
    { id: 'tasks' as const, label: 'کارهای من', icon: ListTodo },
    { id: 'notes' as const, label: 'یادداشت‌ها', icon: StickyNote },
    { id: 'calendar' as const, label: 'تقویم شمسی', icon: CalendarDays },
    { id: 'weather' as const, label: 'آب‌وهوا', icon: CloudSun },
  ];

  return (
    <div className="flex flex-col gap-4 h-full min-h-[520px]" dir="rtl">
      <div className="flex bg-slate-100/80 dark:bg-white/5 p-1.5 rounded-2xl border border-slate-200/80 dark:border-white/10 shrink-0 overflow-x-auto gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[90px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
        {activeTab === 'tasks' && <TaskManager />}
        {activeTab === 'notes' && <NotesWidget />}
        {activeTab === 'calendar' && <JalaliCalendar />}
        {activeTab === 'weather' && (
          <div className="max-w-lg mx-auto py-4">
            <SimpleWeatherWidget />
          </div>
        )}
      </div>
    </div>
  );
};

export default ToolsPanel;
