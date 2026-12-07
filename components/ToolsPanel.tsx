
import React, { useState, useEffect } from 'react';
import { ListTodo, Users, StickyNote } from 'lucide-react';
import TaskManager from './TaskManager';
import ContactList from './ContactList';
import NotesWidget from './NotesWidget';

const ToolsPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'tasks' | 'contacts' | 'notes'>('tasks');

  useEffect(() => {
    const handleSwitch = () => {
      setActiveTab('tasks');
    };
    window.addEventListener('switch_tab_to_tasks', handleSwitch);
    return () => {
      window.removeEventListener('switch_tab_to_tasks', handleSwitch);
    };
  }, []);

  return (
    <div className="flex flex-col gap-4 transition-all duration-300 h-[600px]">
      <div className="flex bg-white/5 p-1 rounded-xl backdrop-blur-md border border-white/10 shrink-0 overflow-x-auto">
        <button 
          onClick={() => setActiveTab('tasks')}
          className={`flex-1 min-w-[70px] flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'tasks' ? 'bg-blue-600 text-white shadow-lg' : 'text-white/50 hover:bg-white/5'}`}
        >
          <ListTodo size={14} />
          وظایف
        </button>
        <button 
          onClick={() => setActiveTab('contacts')}
          className={`flex-1 min-w-[70px] flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'contacts' ? 'bg-purple-600 text-white shadow-lg' : 'text-white/50 hover:bg-white/5'}`}
        >
          <Users size={14} />
          مخاطبین
        </button>
        <button 
          onClick={() => setActiveTab('notes')}
          className={`flex-1 min-w-[70px] flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${activeTab === 'notes' ? 'bg-yellow-600 text-white shadow-lg' : 'text-white/50 hover:bg-white/5'}`}
        >
          <StickyNote size={14} />
          یادداشت
        </button>
      </div>

      <div className="flex-1 overflow-hidden relative rounded-2xl">
        <div className={`absolute inset-0 transition-all duration-300 ${activeTab === 'tasks' ? 'opacity-100 z-10 translate-x-0' : 'opacity-0 z-0 pointer-events-none translate-x-4'}`}>
          <TaskManager />
        </div>
        <div className={`absolute inset-0 transition-all duration-300 ${activeTab === 'contacts' ? 'opacity-100 z-10 translate-x-0' : 'opacity-0 z-0 pointer-events-none translate-x-4'}`}>
          <ContactList />
        </div>
        <div className={`absolute inset-0 transition-all duration-300 ${activeTab === 'notes' ? 'opacity-100 z-10 translate-x-0' : 'opacity-0 z-0 pointer-events-none translate-x-4'}`}>
          <NotesWidget />
        </div>
      </div>
    </div>
  );
};

export default ToolsPanel;
