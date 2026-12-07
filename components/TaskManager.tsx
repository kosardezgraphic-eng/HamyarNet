import React, { useState, useEffect, useRef } from "react";
import {
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Calendar,
  Search,
  X,
  Bell,
  Clock,
  ChevronDown,
  User,
  Wallet,
  Layers,
  FileText,
  ArrowUp,
  ArrowDown,
  Edit2,
  Check,
  MoreVertical,
} from "lucide-react";
import { Task, Contact, TaskItem } from "../types";
import { toJalali, toPersianDigits } from "../utils/jalali";
import JalaliDatePicker from "./JalaliDatePicker";

const INITIAL_TASKS: Task[] = [
  {
    id: "init-1",
    type: "project",
    title: "ثبت نام وام ازدواج (گروهی)",
    description: "صف انتظار بانک ملی",
    dueDate: new Date().toISOString(),
    category: "خدمات بانکی",
    items: [
      {
        id: "i1",
        contactId: "c2",
        name: "سارا جلالی",
        priority: 1,
        cost: "150000",
        completed: true,
        isPaid: true,
      },
      {
        id: "i2",
        contactId: "c1",
        name: "علی محمدی",
        priority: 2,
        cost: "150000",
        completed: false,
        isPaid: false,
      },
      {
        id: "i3",
        name: "مشتری تلفنی (رزرو)",
        priority: 3,
        cost: "150000",
        completed: false,
        isPaid: false,
      },
    ],
  },
  {
    id: "init-2",
    type: "simple",
    title: "تایپ پایان نامه فصل 4",
    description: "مهلت تا فردا صبح",
    dueDate: new Date(Date.now() + 86400000).toISOString(),
    category: "تایپ و تکثیر",
    contactId: "c4",
    cost: "450000",
    isPaid: false,
    completed: false,
    hasAlarm: true,
  },
  {
    id: "init-3",
    type: "project",
    title: "لیست بیمه دی ماه شرکت پارس",
    description: "",
    dueDate: new Date().toISOString(),
    category: "بیمه و مالیات",
    items: [
      {
        id: "i4",
        name: "دریافت اکسل کارکرد",
        priority: 1,
        cost: "0",
        completed: true,
        isPaid: true,
      },
      {
        id: "i5",
        name: "ثبت در سامانه تامین اجتماعی",
        priority: 2,
        cost: "300000",
        completed: false,
        isPaid: false,
      },
      {
        id: "i6",
        name: "صدور فیش حق بیمه",
        priority: 3,
        cost: "50000",
        completed: false,
        isPaid: false,
      },
    ],
  },
  {
    id: "init-4",
    type: "simple",
    title: "پرینت رنگی 50 برگ",
    description: "جزوه دانشگاهی",
    dueDate: new Date().toISOString(),
    category: "خدمات چاپ",
    contactId: "c3",
    cost: "200000",
    isPaid: true,
    completed: true,
  },
  {
    id: "init-5",
    type: "simple",
    title: "ثبت نام لاستیک کویر",
    description: "مدارک ارسال شده در ایتا",
    dueDate: new Date().toISOString(),
    category: "خودرو",
    contactId: "c5",
    cost: "100000",
    isPaid: false,
    completed: false,
  },
];

export default function TaskManager() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem("tasks_v2");
    if (saved !== null) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Error parsing tasks_v2 on init", e);
        return INITIAL_TASKS;
      }
    }
    return INITIAL_TASKS;
  });
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const dateButtonRef = useRef<HTMLButtonElement>(null);

  // --- Dropdown States for Task & Subitem Options ---
  const [taskMenuOpenId, setTaskMenuOpenId] = useState<string | null>(null);
  const [subItemMenuOpenId, setSubItemMenuOpenId] = useState<string | null>(
    null,
  );
  const [deleteConfirmId, setDeleteConfirmId] = useState<{
    id: string;
    type: "task" | "subitem";
    subitemId?: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    const handleOutsideClick = () => {
      setTaskMenuOpenId(null);
      setSubItemMenuOpenId(null);
    };
    window.addEventListener("click", handleOutsideClick);
    return () => {
      window.removeEventListener("click", handleOutsideClick);
    };
  }, []);

  // --- Form States ---
  const [taskType, setTaskType] = useState<"simple" | "project">("simple");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [dueDate, setDueDate] = useState(new Date().toISOString());
  const [dueTime, setDueTime] = useState(
    new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  );
  const [hasAlarm, setHasAlarm] = useState(false);

  // Simple Task Specific
  const [simpleContactId, setSimpleContactId] = useState("");
  const [simpleCost, setSimpleCost] = useState("");
  const [simpleIsPaid, setSimpleIsPaid] = useState(false);

  // Project Specific Inputs
  const [projectItems, setProjectItems] = useState<TaskItem[]>([]);
  const [subItemContactId, setSubItemContactId] = useState("");
  const [subItemName, setSubItemName] = useState("");
  const [subItemCost, setSubItemCost] = useState("");
  const [subItemPriority, setSubItemPriority] = useState<number>(1);
  const [editingSubItemId, setEditingSubItemId] = useState<string | null>(null);

  // Load Data on Mount
  useEffect(() => {
    const loadData = () => {
      const savedTasks = localStorage.getItem("tasks_v2");
      if (savedTasks !== null) {
        try {
          const parsed = JSON.parse(savedTasks);
          setTasks(parsed);
        } catch (e) {
          console.error("Error parsing tasks", e);
        }
      } else {
        setTasks(INITIAL_TASKS);
      }

      const savedContacts = localStorage.getItem("contacts");
      if (savedContacts) setContacts(JSON.parse(savedContacts));
    };
    loadData();

    // We do NOT listen to 'tasks_updated' here to avoid infinite loops since this component is the writer.
    window.addEventListener("contacts_updated", loadData);
    return () => {
      window.removeEventListener("contacts_updated", loadData);
    };
  }, []);

  // Save Data on Change
  useEffect(() => {
    localStorage.setItem("tasks_v2", JSON.stringify(tasks));
    window.dispatchEvent(new Event("tasks_updated"));
  }, [tasks]);

  // Global listener for editing tasks externally (e.g. from Jalali Calendar)
  useEffect(() => {
    const handleTriggerEdit = (e: Event) => {
      const customEvent = e as CustomEvent;
      const targetTask = customEvent.detail;
      if (targetTask && targetTask.id) {
        const latestTask =
          tasks.find((t) => t.id === targetTask.id) || targetTask;
        handleEditTask(latestTask);
      }
    };
    window.addEventListener("trigger_edit_task", handleTriggerEdit);
    return () => {
      window.removeEventListener("trigger_edit_task", handleTriggerEdit);
    };
  }, [tasks]);

  // --- Auto Priority Logic ---
  useEffect(() => {
    if (taskType === "project" && !editingSubItemId) {
      const maxPriority =
        projectItems.length > 0
          ? Math.max(...projectItems.map((i) => i.priority))
          : 0;
      setSubItemPriority(maxPriority + 1);
    }
  }, [projectItems.length, taskType, editingSubItemId]);

  const resetForm = () => {
    setEditingTaskId(null);
    setTaskType("simple");
    setTitle("");
    setCategory("");
    setDueDate(new Date().toISOString());
    setDueTime(
      new Date().toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    );
    setHasAlarm(false);

    setSimpleContactId("");
    setSimpleCost("");
    setSimpleIsPaid(false);

    setProjectItems([]);
    setSubItemContactId("");
    setSubItemName("");
    setSubItemCost("");
    setSubItemPriority(1);
    setEditingSubItemId(null);
  };

  const handleEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setTaskType(task.type);
    setTitle(task.title);
    setCategory(task.category || "");
    setDueDate(task.dueDate);

    try {
      const dateObj = new Date(task.dueDate);
      const timePart = dateObj.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setDueTime(timePart);
    } catch (e) {
      setDueTime("12:00");
    }

    setHasAlarm(!!task.hasAlarm);

    if (task.type === "simple") {
      setSimpleContactId(task.contactId || "");
      setSimpleCost(task.cost || "");
      setSimpleIsPaid(!!task.isPaid);
    } else {
      setProjectItems(task.items || []);
    }
    setShowAdd(true);
  };

  const handleAddSubItem = () => {
    let nameToUse = subItemName;
    if (subItemContactId) {
      const c = contacts.find((x) => x.id === subItemContactId);
      if (c) nameToUse = c.name;
    }

    if (!nameToUse.trim()) return;

    if (editingSubItemId) {
      // Update existing item
      setProjectItems(
        projectItems
          .map((item) =>
            item.id === editingSubItemId
              ? {
                  ...item,
                  contactId: subItemContactId || undefined,
                  name: nameToUse,
                  priority: subItemPriority,
                  cost: subItemCost,
                }
              : item,
          )
          .sort((a, b) => a.priority - b.priority),
      );
      setEditingSubItemId(null);
    } else {
      // Add new item
      const newItem: TaskItem = {
        id: Date.now().toString() + Math.floor(Math.random() * 1000),
        contactId: subItemContactId || undefined,
        name: nameToUse,
        priority: subItemPriority,
        cost: subItemCost,
        completed: false,
        isPaid: false,
      };
      setProjectItems(
        [...projectItems, newItem].sort((a, b) => a.priority - b.priority),
      );
    }

    setSubItemName("");
    setSubItemContactId("");
    setSubItemCost("");
    // Priority auto-updates via useEffect when editingSubItemId becomes null
  };

  const startEditingSubItem = (item: TaskItem) => {
    setEditingSubItemId(item.id);
    setSubItemContactId(item.contactId || "");
    setSubItemName(item.contactId ? "" : item.name); // If contact selected, hide name input
    setSubItemPriority(item.priority);
    setSubItemCost(item.cost || "");
  };

  const cancelEditSubItem = () => {
    setEditingSubItemId(null);
    setSubItemName("");
    setSubItemContactId("");
    setSubItemCost("");
    // Auto priority will trigger
  };

  const handleRemoveSubItem = (id: string) => {
    if (editingSubItemId === id) cancelEditSubItem();
    setProjectItems(projectItems.filter((i) => i.id !== id));
  };

  const handleSaveTask = () => {
    if (!title.trim()) {
      alert("لطفا عنوان را وارد کنید");
      return;
    }

    let finalISO = dueDate;
    try {
      const baseDate = dueDate.split("T")[0];
      // Ensure dueTime is valid HH:mm
      const safeTime = dueTime.includes(":") ? dueTime : "12:00";
      finalISO = `${baseDate}T${safeTime}:00.000Z`;
    } catch (e) {
      console.error("Date parsing error", e);
    }

    // --- FIX: Check for pending project item input ---
    let finalProjectItems =
      taskType === "project" ? [...projectItems] : undefined;

    if (taskType === "project" && (subItemName.trim() || subItemContactId)) {
      let nameToUse = subItemName;
      if (subItemContactId) {
        const c = contacts.find((x) => x.id === subItemContactId);
        if (c) nameToUse = c.name;
      }

      if (nameToUse.trim()) {
        const pendingItem: TaskItem = {
          id: Date.now().toString() + "_auto",
          contactId: subItemContactId || undefined,
          name: nameToUse,
          priority: subItemPriority,
          cost: subItemCost,
          completed: false,
          isPaid: false,
        };

        if (editingSubItemId) {
          finalProjectItems = finalProjectItems?.map((i) =>
            i.id === editingSubItemId ? { ...i, ...pendingItem, id: i.id } : i,
          );
        } else {
          finalProjectItems = [...(finalProjectItems || []), pendingItem].sort(
            (a, b) => a.priority - b.priority,
          );
        }
      }
    }

    const newTask: Task = {
      id: editingTaskId || Date.now().toString(),
      type: taskType,
      title,
      description: "",
      dueDate: finalISO,
      category: category || "عمومی",
      hasAlarm,
      contactId:
        taskType === "simple" ? simpleContactId || undefined : undefined,
      cost: taskType === "simple" ? simpleCost : undefined,
      isPaid: taskType === "simple" ? simpleIsPaid : undefined,
      completed: taskType === "simple" ? false : undefined,
      items: taskType === "project" ? finalProjectItems || [] : undefined, // Ensure items is array if project
    };

    if (editingTaskId && taskType === "simple") {
      const existing = tasks.find((t) => t.id === editingTaskId);
      if (existing) newTask.completed = existing.completed;
    }

    if (editingTaskId) {
      setTasks(tasks.map((t) => (t.id === editingTaskId ? newTask : t)));
    } else {
      setTasks([newTask, ...tasks]);
    }

    setShowAdd(false);
    resetForm();
  };

  const toggleSimpleComplete = (id: string) => {
    setTasks(
      tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    );
  };

  const toggleProjectItemComplete = (taskId: string, itemId: string) => {
    setTasks(
      tasks.map((t) => {
        if (t.id !== taskId || !t.items) return t;
        const newItems = t.items.map((i) =>
          i.id === itemId ? { ...i, completed: !i.completed } : i,
        );
        return { ...t, items: newItems };
      }),
    );
  };

  const toggleProjectItemPaid = (taskId: string, itemId: string) => {
    setTasks(
      tasks.map((t) => {
        if (t.id !== taskId || !t.items) return t;
        const newItems = t.items.map((i) =>
          i.id === itemId ? { ...i, isPaid: !i.isPaid } : i,
        );
        return { ...t, items: newItems };
      }),
    );
  };

  const generateInvoice = (task: Task, specificItem?: TaskItem) => {
    let initialData: any = { items: [] };

    if (specificItem) {
      const contact = contacts.find((c) => c.id === specificItem.contactId);
      initialData.customerName = contact?.name || specificItem.name;
      initialData.customerPhone = contact?.phone || "";
      initialData.items.push({
        description: `${task.title} - ${specificItem.name}`,
        quantity: 1,
        unitPrice: parseInt(specificItem.cost || "0") || 0,
      });
    } else if (task.type === "simple") {
      const contact = contacts.find((c) => c.id === task.contactId);
      initialData.customerName = contact?.name || "";
      initialData.customerPhone = contact?.phone || "";
      initialData.items.push({
        description: task.title,
        quantity: 1,
        unitPrice: parseInt(task.cost || "0") || 0,
      });
    } else {
      initialData.customerName = "پروژه " + task.title;
      initialData.items = (task.items || []).map((i) => ({
        description: i.name,
        quantity: 1,
        unitPrice: parseInt(i.cost || "0") || 0,
      }));
    }

    const event = new CustomEvent("open_invoice_with_data", {
      detail: initialData,
    });
    window.dispatchEvent(event);
  };

  const formatJalaliDate = (iso: string) => {
    try {
      const d = new Date(iso);
      const j = toJalali(d);
      return `${j.jd} ${j.monthName}`;
    } catch {
      return "تاریخ نامعتبر";
    }
  };

  const getContactName = (id?: string) =>
    contacts.find((c) => c.id === id)?.name;

  const filteredTasks = tasks.filter((t) => {
    const matchTitle = t.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchCategory = t.category
      ?.toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchSimpleContact =
      t.contactId &&
      getContactName(t.contactId)
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase());
    const matchProjectItem = t.items?.some((i) =>
      i.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
    return (
      matchTitle || matchCategory || matchSimpleContact || matchProjectItem
    );
  });

  const selectedJalali = toJalali(new Date(dueDate));

  return (
    <div className="flex flex-col h-full glass-container rounded-3xl overflow-hidden font-[Vazirmatn]">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-slate-800/50 to-slate-900/50">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
            <CheckCircle2 size={18} />
          </div>
          <h3 className="font-bold text-sm">مدیریت وظایف</h3>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowAdd(true);
          }}
          className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all shadow-lg flex items-center gap-1 text-xs font-bold"
        >
          <Plus size={16} />
          ثبت جدید
        </button>
      </div>

      {/* Search */}
      <div className="p-3 bg-black/10">
        <div className="relative flex items-center">
          <Search size={14} className="absolute right-3 opacity-40" />
          <input
            placeholder="جستجو در عنوان، مشتری، دسته بندی..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pr-9 pl-3 text-[11px] focus:outline-none focus:border-blue-500/50 transition-all"
            autoComplete="off"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
        {filteredTasks.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-20 py-10">
            <Clock size={40} />
            <p className="text-xs mt-3 font-bold">موردی یافت نشد</p>
          </div>
        )}

        {filteredTasks.map((t) => {
          const isProject = t.type === "project";
          const progress =
            isProject && t.items
              ? Math.round(
                  (t.items.filter((i) => i.completed).length / t.items.length) *
                    100,
                ) || 0
              : 0;

          return (
            <div
              key={t.id}
              className={`bg-white/5 rounded-2xl border border-white/5 group hover:bg-white/10 transition-all ${
                taskMenuOpenId === t.id || (t.items && t.items.some((item) => subItemMenuOpenId === item.id))
                  ? "relative z-30"
                  : "relative z-10"
              }`}
            >
              {/* Task Header */}
              <div
                onClick={() => handleEditTask(t)}
                className="p-3 flex justify-between items-start gap-3 cursor-pointer hover:bg-white/5 rounded-t-2xl transition-colors select-none"
              >
                <div className="flex gap-3 flex-1 min-w-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      !isProject && toggleSimpleComplete(t.id);
                    }}
                    className={`no-glass w-10 h-10 shrink-0 flex items-center justify-center transition-all focus:outline-none outline-none focus:ring-0 ${t.completed ? "text-green-400" : isProject ? "text-purple-400" : "text-white/30 hover:text-white/60"}`}
                  >
                    {isProject ? (
                      <Layers size={18} />
                    ) : t.completed ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <Circle size={18} />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start relative gap-1.5">
                      <h4
                        className={`font-bold text-sm truncate ${t.completed ? "line-through opacity-50" : ""}`}
                      >
                        {t.title}
                      </h4>
                      <div
                        className="relative z-20"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setTaskMenuOpenId(
                              taskMenuOpenId === t.id ? null : t.id,
                            );
                          }}
                          className={`no-glass p-1.5 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all focus:outline-none outline-none focus:ring-0 ${taskMenuOpenId === t.id ? "opacity-100 bg-white/10" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100"}`}
                          title="گزینه‌ها"
                        >
                          <MoreVertical size={13} />
                        </button>
                        {taskMenuOpenId === t.id && (
                          <div
                            className="absolute left-0 mt-1 w-32 rounded-xl py-1 outline-none custom-dropdown z-[100] shadow-2xl bg-[#0b0f19] border border-white/15"
                          >
                            <div
                              role="button"
                              tabIndex={-1}
                              onClick={(e) => {
                                e.stopPropagation();
                                setTaskMenuOpenId(null);
                                handleEditTask(t);
                              }}
                              className="w-full text-right px-3 py-2 hover:bg-white/5 text-[11px] text-zinc-300 hover:text-white transition-colors flex items-center gap-2 font-bold justify-start cursor-pointer outline-none focus:outline-none select-none"
                            >
                              <Edit2 size={12} className="text-blue-400" />
                              <span>ویرایش</span>
                            </div>
                            <div
                              role="button"
                              tabIndex={-1}
                              onClick={(e) => {
                                e.stopPropagation();
                                setTaskMenuOpenId(null);
                                setDeleteConfirmId({
                                  id: t.id,
                                  type: "task",
                                  title: t.title,
                                });
                              }}
                              className="w-full text-right px-3 py-2 hover:bg-white/5 text-[11px] text-red-400 hover:text-red-300 transition-colors flex items-center gap-2 font-bold justify-start cursor-pointer outline-none focus:outline-none select-none"
                            >
                              <Trash2 size={12} className="text-red-400" />
                              <span>حذف</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-1 text-[10px] opacity-60">
                      <span className="flex items-center gap-1">
                        <Calendar size={10} /> {formatJalaliDate(t.dueDate)}
                      </span>
                      {t.category && (
                        <span className="bg-white/10 px-1.5 rounded">
                          {t.category}
                        </span>
                      )}
                      {t.type === "simple" && t.cost && (
                        <span className="text-yellow-400 font-mono">
                          {toPersianDigits(
                            Number(t.cost).toLocaleString("fa-IR"),
                          )}{" "}
                          ت
                        </span>
                      )}
                      {t.hasAlarm && (
                        <span className="text-blue-400">
                          <Bell size={10} />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Simple Task Actions */}
              {!isProject && (
                <div className="px-3 pb-3 flex flex-wrap justify-between items-center gap-2 border-t border-white/5 pt-2 mt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {t.contactId && (
                      <span className="text-[10px] bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded flex items-center gap-1">
                        <User size={10} /> {getContactName(t.contactId)}
                      </span>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setTasks(
                          tasks.map((x) =>
                            x.id === t.id ? { ...x, isPaid: !x.isPaid } : x,
                          ),
                        );
                      }}
                      className={`text-[10px] px-2 py-0.5 rounded cursor-pointer ${t.isPaid ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}
                    >
                      {t.isPaid ? "تسویه شده" : "پرداخت نشده"}
                    </button>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      generateInvoice(t);
                    }}
                    className="flex items-center gap-1 text-[10px] bg-white/10 hover:bg-white/20 px-2 py-1 rounded text-white/70 transition-colors"
                  >
                    <FileText size={10} /> فاکتور
                  </button>
                </div>
              )}

              {/* Project Items List */}
              {isProject && t.items && t.items.length > 0 && (
                <div className="bg-black/20 border-t border-white/5">
                  <div className="px-3 py-1 flex justify-between items-center text-[9px] opacity-40 font-bold">
                    <span>پیشرفت پروژه: {toPersianDigits(progress)}٪</span>
                    <span>{toPersianDigits(t.items.length)} آیتم</span>
                  </div>
                  {t.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between p-2 hover:bg-white/5 transition-colors border-t border-white/5 group/item ${editingSubItemId === item.id ? "bg-blue-500/10 border-blue-500/30" : ""} ${
                        subItemMenuOpenId === item.id ? "relative z-30" : "relative z-10"
                      }`}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <div className="text-[10px] font-mono opacity-30 w-4 text-center">
                          {toPersianDigits(item.priority)}
                        </div>
                        <button
                          onClick={() =>
                            toggleProjectItemComplete(t.id, item.id)
                          }
                          className={`no-glass focus:outline-none outline-none focus:ring-0 ${
                            item.completed ? "text-green-400" : "text-white/20"
                          }`}
                        >
                          <CheckCircle2 size={14} />
                        </button>
                        <span
                          className={`text-xs truncate ${item.completed ? "opacity-50" : ""}`}
                        >
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 relative">
                        {item.cost && (
                          <span className="text-[9px] font-mono text-yellow-500/80">
                            {toPersianDigits(
                              Number(item.cost).toLocaleString("fa-IR"),
                            )}{" "}
                            ت
                          </span>
                        )}
                        <button
                          onClick={() => toggleProjectItemPaid(t.id, item.id)}
                          className={`no-glass w-2 h-2 rounded-full outline-none focus:outline-none ${item.isPaid ? "bg-green-500" : "bg-red-500"}`}
                          title={item.isPaid ? "تسویه شده" : "بدهکار"}
                        />
                        <button
                          onClick={() => generateInvoice(t, item)}
                          className="no-glass opacity-0 group-hover/item:opacity-100 p-1 hover:bg-white/10 rounded transition-all text-white/50 focus:outline-none outline-none focus:ring-0"
                          title="صدور فاکتور"
                        >
                          <FileText size={12} />
                        </button>
                        <div
                          className="relative z-20"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSubItemMenuOpenId(
                                subItemMenuOpenId === item.id ? null : item.id,
                              );
                            }}
                            className={`no-glass p-1 text-white/40 hover:text-white hover:bg-white/10 rounded-full transition-all focus:outline-none outline-none focus:ring-0 ${subItemMenuOpenId === item.id ? "opacity-100 bg-white/10" : "opacity-100 sm:opacity-0 sm:group-hover/item:opacity-100"}`}
                            title="گزینه‌ها"
                          >
                            <MoreVertical size={12} />
                          </button>
                               {subItemMenuOpenId === item.id && (
                                 <div
                                   className="absolute left-0 mt-1 w-28 rounded-xl py-1 outline-none custom-dropdown z-[100] shadow-2xl bg-[#0b0f19] border border-white/15"
                                 >
                                   <div
                                     role="button"
                                     tabIndex={-1}
                                     onClick={(e) => {
                                       e.stopPropagation();
                                       setSubItemMenuOpenId(null);
                                       handleEditTask(t);
                                       startEditingSubItem(item);
                                     }}
                                     className="w-full text-right px-2.5 py-1.5 hover:bg-white/5 text-[10px] text-zinc-300 hover:text-white transition-colors flex items-center gap-1.5 font-bold justify-start cursor-pointer outline-none focus:outline-none select-none"
                                   >
                                     <Edit2 size={11} className="text-blue-400" />
                                     <span>ویرایش</span>
                                   </div>
                                   <div
                                     role="button"
                                     tabIndex={-1}
                                     onClick={(e) => {
                                       e.stopPropagation();
                                       setSubItemMenuOpenId(null);
                                       setDeleteConfirmId({
                                         id: t.id,
                                         type: "subitem",
                                         subitemId: item.id,
                                         title: item.name,
                                       });
                                     }}
                                     className="w-full text-right px-2.5 py-1.5 hover:bg-white/5 text-[10px] text-red-400 hover:text-red-300 transition-colors flex items-center gap-1.5 font-bold justify-start cursor-pointer outline-none focus:outline-none select-none"
                                   >
                                     <Trash2 size={11} className="text-red-400" />
                                     <span>حذف</span>
                                   </div>
                                 </div>
                               )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add/Edit Modal */}
      {showAdd && (
        <div className="absolute inset-0 z-[100] bg-slate-900 flex flex-col animate-in slide-in-from-bottom-5">
          <div className="p-4 border-b border-white/10 flex justify-between items-center bg-slate-800">
            <h3 className="text-base font-bold">
              {editingTaskId ? "ویرایش تسک" : "ثبت مورد جدید"}
            </h3>
            <button
              onClick={() => setShowAdd(false)}
              className="p-1 hover:bg-white/10 rounded-full"
            >
              <X />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5 pb-32">
            {/* Mode Switcher */}
            <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => setTaskType("simple")}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${taskType === "simple" ? "bg-blue-600 text-white shadow-lg" : "text-white/50 hover:bg-white/5"}`}
              >
                <CheckCircle2 size={14} /> تسک تکی
              </button>
              <button
                onClick={() => setTaskType("project")}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${taskType === "project" ? "bg-purple-600 text-white shadow-lg" : "text-white/50 hover:bg-white/5"}`}
              >
                <Layers size={14} /> پروژه گروهی
              </button>
            </div>

            {/* Common Fields */}
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold opacity-50 mb-1 block">
                  عنوان {taskType === "simple" ? "سفارش" : "دسته/پروژه"}
                </label>
                <input
                  name="taskTitle"
                  autoComplete="off"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-bold focus:border-blue-500/50 outline-none"
                  placeholder={
                    taskType === "simple"
                      ? "مثلا: فوتوکپی"
                      : "مثلا: ثبت نام خودرو"
                  }
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold opacity-50 mb-1 block">
                    دسته‌بندی
                  </label>
                  <input
                    name="taskCategory"
                    autoComplete="off"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-xs focus:border-blue-500/50 outline-none"
                    placeholder="عمومی"
                  />
                </div>
                <div className="relative">
                  <label className="text-[10px] font-bold opacity-50 mb-1 block">
                    تاریخ
                  </label>
                  <button
                    ref={dateButtonRef}
                    onClick={() => setShowDatePicker(!showDatePicker)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-xs flex justify-between items-center"
                  >
                    {selectedJalali.jd} {selectedJalali.monthName}{" "}
                    <Calendar size={12} />
                  </button>
                  {showDatePicker && (
                    <JalaliDatePicker
                      value={dueDate}
                      onChange={(d) => {
                        setDueDate(d);
                        setShowDatePicker(false);
                      }}
                      onClose={() => setShowDatePicker(false)}
                      anchorEl={dateButtonRef.current}
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold opacity-50 mb-1 block">
                    ساعت
                  </label>
                  <input
                    type="time"
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-xs focus:border-blue-500/50 outline-none text-center"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold opacity-50 mb-1 block">
                    یادآور
                  </label>
                  <button
                    onClick={() => setHasAlarm(!hasAlarm)}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-2 ${hasAlarm ? "bg-blue-600 border-blue-500 text-white" : "bg-white/5 border-white/10 text-white/40"}`}
                  >
                    <Bell size={14} />
                    {hasAlarm ? "فعال" : "غیرفعال"}
                  </button>
                </div>
              </div>
            </div>

            {/* Simple Task Fields */}
            {taskType === "simple" && (
              <div className="space-y-3 animate-in fade-in">
                <div>
                  <label className="text-[10px] font-bold opacity-50 mb-1 block">
                    مشتری
                  </label>
                  <select
                    value={simpleContactId}
                    onChange={(e) => setSimpleContactId(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-xs appearance-none focus:border-blue-500/50 outline-none"
                  >
                    <option value="" className="bg-slate-800">
                      بدون مشتری
                    </option>
                    {contacts.map((c) => (
                      <option key={c.id} value={c.id} className="bg-slate-800">
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="text-[10px] font-bold opacity-50 mb-1 block">
                      هزینه (تومان)
                    </label>
                    <input
                      type="number"
                      name="simpleCost"
                      autoComplete="off"
                      value={simpleCost}
                      onChange={(e) => setSimpleCost(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-left dir-ltr text-sm font-mono text-yellow-400 focus:outline-none focus:border-yellow-500/50"
                      placeholder="0"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <button
                      onClick={() => setSimpleIsPaid(!simpleIsPaid)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${simpleIsPaid ? "bg-green-600 text-white" : "bg-red-600/20 text-red-300"}`}
                    >
                      {simpleIsPaid ? "تسویه شده" : "پرداخت نشده"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Project Items Builder */}
            {taskType === "project" && (
              <div className="border-t border-white/10 pt-4 animate-in fade-in space-y-3">
                <h4 className="text-xs font-bold text-purple-300">
                  مدیریت مشتریان و اولویت‌ها
                </h4>

                {/* Add Item Form */}
                <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-3">
                  <div className="grid grid-cols-6 gap-2">
                    <div className="col-span-4">
                      <label className="text-[9px] opacity-50 block mb-1">
                        انتخاب مشتری
                      </label>
                      <select
                        value={subItemContactId}
                        onChange={(e) => setSubItemContactId(e.target.value)}
                        className="w-full bg-black/20 border border-white/10 rounded-lg px-2 py-2 text-xs focus:outline-none"
                      >
                        <option value="" className="bg-slate-800">
                          مشتری جدید / آزاد
                        </option>
                        {contacts.map((c) => (
                          <option
                            key={c.id}
                            value={c.id}
                            className="bg-slate-800"
                          >
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="text-[9px] opacity-50 block mb-1">
                        اولویت
                      </label>
                      <div className="flex items-center bg-black/20 rounded-lg border border-white/10">
                        <input
                          type="number"
                          value={subItemPriority}
                          onChange={(e) =>
                            setSubItemPriority(Number(e.target.value))
                          }
                          className="w-full bg-transparent px-2 py-2 text-center text-xs focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {!subItemContactId && (
                    <input
                      name="subItemName"
                      autoComplete="off"
                      value={subItemName}
                      onChange={(e) => setSubItemName(e.target.value)}
                      placeholder="نام شخص (اگر در لیست نیست)"
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-2 py-2 text-xs focus:outline-none"
                    />
                  )}

                  <div className="flex gap-2">
                    <input
                      type="number"
                      name="subItemCost"
                      autoComplete="off"
                      value={subItemCost}
                      onChange={(e) => setSubItemCost(e.target.value)}
                      placeholder="هزینه (تومان)"
                      className="flex-1 bg-black/20 border border-white/10 rounded-lg px-2 py-2 text-xs text-left dir-ltr focus:outline-none text-yellow-400"
                    />
                    {editingSubItemId && (
                      <button
                        onClick={cancelEditSubItem}
                        className="bg-red-500/20 hover:bg-red-500/30 text-red-300 px-3 rounded-lg text-xs font-bold transition-colors"
                      >
                        لغو
                      </button>
                    )}
                    <button
                      onClick={handleAddSubItem}
                      className={`${editingSubItemId ? "bg-blue-600 hover:bg-blue-500" : "bg-purple-600 hover:bg-purple-500"} px-4 rounded-lg text-white text-xs font-bold transition-colors`}
                    >
                      {editingSubItemId ? "ذخیره" : "افزودن"}
                    </button>
                  </div>
                </div>

                {/* List of Added Items */}
                <div className="space-y-1 max-h-40 overflow-y-auto custom-scrollbar">
                  {projectItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between p-2 rounded-lg border text-xs group transition-all ${editingSubItemId === item.id ? "bg-blue-500/20 border-blue-500/50" : "bg-white/5 border-white/5"}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="bg-white/10 px-1.5 rounded text-[10px] font-mono">
                          {item.priority}
                        </span>
                        <span>{item.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-yellow-500/70">
                          {item.cost ? Number(item.cost).toLocaleString() : "0"}
                        </span>
                        <button
                          onClick={() => startEditingSubItem(item)}
                          className="text-blue-400 hover:bg-blue-500/20 p-1 rounded transition-colors"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          onClick={() => handleRemoveSubItem(item.id)}
                          className="text-red-400 hover:bg-red-500/20 p-1 rounded transition-colors"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-white/10 bg-slate-900 z-[120] relative">
            <button
              onClick={handleSaveTask}
              className={`w-full py-3 rounded-xl font-black text-lg shadow-xl transition-all flex items-center justify-center gap-2 ${taskType === "simple" ? "bg-blue-600 hover:bg-blue-500" : "bg-purple-600 hover:bg-purple-500"}`}
            >
              <CheckCircle2 size={20} />
              ذخیره اطلاعات
            </button>
          </div>
        </div>
      )}

      {/* Custom premium Dialog for task/subitem deletion confirmation */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={() => setDeleteConfirmId(null)}>
          <div className="bg-[#0b0f19] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="bg-red-500/15 text-red-400 p-2.5 rounded-xl shrink-0">
                <Trash2 size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-white mb-1.5 leading-snug">حذف مورد</h3>
                <p className="text-xs text-white/70 leading-relaxed mb-4 text-justify">
                  آیا از حذف <span className="text-red-400 font-extrabold select-all">"{deleteConfirmId.title}"</span> اطمینان دارید؟ این عملیات غیرقابل بازگشت است.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 mt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white/70 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer select-none"
              >
                انصراف
              </button>
              <button
                onClick={() => {
                  if (deleteConfirmId.type === "task") {
                    setTasks(tasks.filter((x) => x.id !== deleteConfirmId.id));
                  } else if (deleteConfirmId.type === "subitem" && deleteConfirmId.subitemId) {
                    const updatedTasks = tasks.map((tk) => {
                      if (tk.id === deleteConfirmId.id && tk.items) {
                        return {
                          ...tk,
                          items: tk.items.filter((itm) => itm.id !== deleteConfirmId.subitemId),
                        };
                      }
                      return tk;
                    });
                    setTasks(updatedTasks);
                  }
                  setDeleteConfirmId(null);
                }}
                className="bg-red-600 hover:bg-red-500 px-4 py-2 rounded-xl text-xs font-bold text-white transition-colors cursor-pointer select-none shadow-lg shadow-red-600/20"
              >
                بله، حذف شود
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
