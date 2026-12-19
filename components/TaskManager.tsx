import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Flag,
  ListTodo,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Task } from '../types';
import { toJalali, toPersianDigits } from '../utils/jalali';

interface TaskManagerProps {
  compact?: boolean;
}

const STORAGE_KEY = 'tasks_v2';

const DEFAULT_GENERAL_TASKS: Task[] = [
  {
    id: 'task_def_1',
    type: 'simple',
    title: 'مرور برنامه روزانه و اولویت‌ها',
    description: '',
    dueDate: new Date().toISOString(),
    completed: false,
    priority: 1,
  },
  {
    id: 'task_def_2',
    type: 'simple',
    title: 'بررسی قبض‌ها و کارهای مالی هفته',
    description: '',
    dueDate: new Date().toISOString(),
    completed: false,
    priority: 0,
  },
];

const readTasks = (): Task[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_GENERAL_TASKS));
      return DEFAULT_GENERAL_TASKS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const TaskManager: React.FC<TaskManagerProps> = ({ compact = false }) => {
  const [tasks, setTasks] = useState<Task[]>(readTasks);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<number>(0);
  const [newDueDate, setNewDueDate] = useState<string>(() =>
    new Date().toISOString().split('T')[0]
  );
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const sync = () => setTasks(readTasks());
    window.addEventListener('tasks_updated', sync);
    return () => window.removeEventListener('tasks_updated', sync);
  }, []);

  const persistTasks = (next: Task[]) => {
    setTasks(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('tasks_updated'));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean) return;

    const dueIso = newDueDate ? new Date(newDueDate + 'T12:00:00').toISOString() : new Date().toISOString();
    const item: Task = {
      id: 'task_' + Date.now(),
      type: 'simple',
      title: clean,
      description: '',
      dueDate: dueIso,
      completed: false,
      priority: newPriority,
    };

    persistTasks([item, ...tasks]);
    setNewTitle('');
    setNewPriority(0);
  };

  const toggleTask = (id: string) => {
    const updated = tasks.map((t) =>
      t.id === id ? { ...t, completed: !t.completed } : t
    );
    persistTasks(updated);
  };

  const deleteTask = (id: string) => {
    persistTasks(tasks.filter((t) => t.id !== id));
  };

  const clearCompleted = () => {
    persistTasks(tasks.filter((t) => !t.completed));
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'active' && t.completed) return false;
      if (filter === 'done' && !t.completed) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        if (!t.title.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [tasks, filter, searchQuery]);

  const pendingCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );

  const formatShortJalali = (iso?: string) => {
    if (!iso) return '';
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
      {/* Quick Add Form */}
      <form onSubmit={handleAddTask} className="flex flex-col gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="افزودن کار جدید..."
            className={`flex-1 min-w-0 rounded-2xl bg-slate-100/90 dark:bg-white/10 border border-slate-200/80 dark:border-white/15 px-3.5 ${
              compact ? 'py-2 text-xs' : 'py-2.5 text-sm'
            } font-medium outline-none focus:border-indigo-500 placeholder:text-slate-400`}
          />
          <button
            type="button"
            onClick={() => setNewPriority((p) => (p === 1 ? 0 : 1))}
            title={newPriority === 1 ? 'اولویت فوری فعال است' : 'علامت‌گذاری به عنوان فوری'}
            className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
              newPriority === 1
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-300'
                : 'bg-slate-100 dark:bg-white/10 border-slate-200/80 dark:border-white/15 text-slate-500 dark:text-slate-300 hover:text-rose-500'
            }`}
          >
            <Flag size={compact ? 14 : 16} />
          </button>
          <button
            type="submit"
            className={`flex items-center justify-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold shadow-sm transition-all cursor-pointer shrink-0 ${
              compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-xs'
            }`}
          >
            <Plus size={15} />
            {!compact && <span>افزودن</span>}
          </button>
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Calendar size={14} className="text-indigo-500" />
              <span>تاریخ انجام:</span>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-xs outline-none"
              />
            </div>

            <div className="relative flex-1 max-w-xs">
              <Search size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو در کارها..."
                className="w-full pr-8 pl-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/10 border border-slate-200/75 dark:border-white/15 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        )}
      </form>

      {/* Filter Pills & Pending Counter */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-white/5 p-1 rounded-xl border border-slate-200/70 dark:border-white/10">
          {[
            { id: 'all' as const, label: 'همه' },
            { id: 'active' as const, label: 'در حال انجام' },
            { id: 'done' as const, label: 'انجام شده' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[10px] md:text-[11px] font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[10px] md:text-[11px] font-bold text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">{toPersianDigits(pendingCount)} کار باقی‌مانده</span>
          {tasks.some((t) => t.completed) && (
            <button
              type="button"
              onClick={clearCompleted}
              className="text-rose-500 hover:underline cursor-pointer whitespace-nowrap"
            >
              پاک کردن انجام‌شده‌ها
            </button>
          )}
        </div>
      </div>

      {/* Tasks List */}
      <div
        className={`flex-1 overflow-y-auto custom-scrollbar space-y-1.5 pr-0.5 ${
          compact ? 'max-h-[145px]' : ''
        }`}
      >
        {filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400 dark:text-slate-500 gap-2">
            <ListTodo size={compact ? 24 : 32} className="opacity-60" />
            <p className="text-xs font-bold">هیچ کاری در این بخش نیست.</p>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div
              key={task.id}
              className={`group flex items-center justify-between gap-2.5 rounded-2xl border transition-all ${
                compact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'
              } ${
                task.completed
                  ? 'bg-slate-50/60 dark:bg-white/[0.03] border-slate-200/50 dark:border-white/5 opacity-70'
                  : 'bg-white/85 dark:bg-white/10 border-slate-200/80 dark:border-white/15 hover:border-indigo-300 dark:hover:border-indigo-400/40'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleTask(task.id)}
                className="flex items-center gap-2.5 flex-1 min-w-0 text-right cursor-pointer"
              >
                {task.completed ? (
                  <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                ) : (
                  <Circle
                    size={18}
                    className={`shrink-0 ${
                      task.priority === 1
                        ? 'text-rose-500'
                        : 'text-slate-400 group-hover:text-indigo-500'
                    }`}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={`${compact ? 'text-xs' : 'text-xs md:text-sm'} font-bold truncate ${
                      task.completed ? 'line-through text-slate-400' : ''
                    }`}
                  >
                    {task.title}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                {task.priority === 1 && !task.completed && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[9px] font-black">
                    فوری
                  </span>
                )}
                {task.dueDate && (
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-400 tabular-nums hidden sm:inline">
                    {formatShortJalali(task.dueDate)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => deleteTask(task.id)}
                  aria-label="حذف کار"
                  className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TaskManager;
