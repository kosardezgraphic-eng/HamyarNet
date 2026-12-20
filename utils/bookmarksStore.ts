import type { Bookmark } from '../types';

export const BOOKMARKS_STORAGE_KEY = 'bookmarks_v5';
export const LEGACY_HOME_BOOKMARKS_KEY = 'hamyarnet_personal_bookmarks_v1';
export const BOOKMARKS_CLICKS_KEY = 'bookmark_clicks_v2';
export const HOME_ORDER_KEY = 'hamyarnet_home_bookmarks_order_v1';
export const BOOKMARKS_UPDATED_EVENT = 'bookmarks_updated';

export const INITIAL_BOOKMARKS: Bookmark[] = [
  // --- Folders ---
  {
    id: 'f_gov',
    title: 'دولت و خدمات عمومی',
    isCustom: false,
    type: 'folder',
    parentId: null,
  },
  {
    id: 'f_jud',
    title: 'قوه قضاییه (ثنا و اسناد)',
    isCustom: false,
    type: 'folder',
    parentId: null,
  },
  {
    id: 'f_edu',
    title: 'آموزش و مدارس و دانشگاه',
    isCustom: false,
    type: 'folder',
    parentId: null,
  },
  {
    id: 'f_police',
    title: 'انتظامی، خودرو و نظام وظیفه',
    isCustom: false,
    type: 'folder',
    parentId: null,
  },
  {
    id: 'f_bank',
    title: 'مالیات، بانک و تجارت',
    isCustom: false,
    type: 'folder',
    parentId: null,
  },
  {
    id: 'f_health',
    title: 'تأمین اجتماعی، بیمه و سلامت',
    isCustom: false,
    type: 'folder',
    parentId: null,
  },
  {
    id: 'f_jobs',
    title: 'آزمون‌ها و استخدامی',
    isCustom: false,
    type: 'folder',
    parentId: null,
  },
  {
    id: 'f_tools',
    title: 'ابزارهای آنلاین و کاربردی',
    isCustom: false,
    type: 'folder',
    parentId: null,
  },

  // --- Gov Items ---
  { id: 'g1', title: 'پنجره ملی خدمات دولت هوشمند', url: 'https://my.gov.ir', isCustom: false, type: 'link', parentId: 'f_gov' },
  { id: 'g2', title: 'سازمان ثبت احوال کشور', url: 'https://www.sabteahval.ir', isCustom: false, type: 'link', parentId: 'f_gov' },
  { id: 'g3', title: 'سامانه رهگیری مرسولات پستی', url: 'https://tracking.post.ir', isCustom: false, type: 'link', parentId: 'f_gov' },
  { id: 'g4', title: 'سامانه سهام عدالت', url: 'https://sahamedalat.ir', isCustom: false, type: 'link', parentId: 'f_gov' },
  { id: 'g5', title: 'سامانه ملی املاک و اسکان', url: 'https://amlak.mrud.ir', isCustom: false, type: 'link', parentId: 'f_gov' },
  { id: 'g6', title: 'سامانه جامع خدمات حمایتی', url: 'https://hemayat.mcls.gov.ir', isCustom: false, type: 'link', parentId: 'f_gov' },
  { id: 'g7', title: 'پنجره واحد هوشمند کارت سوخت', url: 'https://mob.gov.ir', isCustom: false, type: 'link', parentId: 'f_gov' },
  { id: 'g8', title: 'تهران من (خدمات شهروندی)', url: 'https://my.tehran.ir', isCustom: false, type: 'link', parentId: 'f_gov' },

  // --- Judicial Items ---
  { id: 'j1', title: 'درگاه خدمات الکترونیک قضایی (عدل ایران)', url: 'https://adliran.ir', isCustom: false, type: 'link', parentId: 'f_jud' },
  { id: 'j2', title: 'سامانه ابلاغ الکترونیک قضایی', url: 'https://eblagh.adliran.ir', isCustom: false, type: 'link', parentId: 'f_jud' },
  { id: 'j3', title: 'سامانه نوبت‌دهی قضایی', url: 'https://nobat.adliran.ir', isCustom: false, type: 'link', parentId: 'f_jud' },
  { id: 'j4', title: 'ثبت نام و احراز هویت ثنا', url: 'https://sana.adliran.ir', isCustom: false, type: 'link', parentId: 'f_jud' },
  { id: 'j5', title: 'سامانه ثبت من (اسناد و املاک)', url: 'https://my.ssaa.ir', isCustom: false, type: 'link', parentId: 'f_jud' },
  { id: 'j6', title: 'گواهی عدم سوء پیشینه', url: 'https://adliran.ir/Home/SelectLink/2', isCustom: false, type: 'link', parentId: 'f_jud' },
  { id: 'j7', title: 'دیوان عدالت اداری (ساجد)', url: 'https://sajed.divan-edalat.ir', isCustom: false, type: 'link', parentId: 'f_jud' },

  // --- Education Items ---
  { id: 'e1', title: 'سازمان سنجش آموزش کشور', url: 'https://sanjesh.org', isCustom: false, type: 'link', parentId: 'f_edu' },
  { id: 'e2', title: 'مای مدیو (مدارس)', url: 'https://my.medu.ir', isCustom: false, type: 'link', parentId: 'f_edu' },
  { id: 'e3', title: 'تاییدیه تحصیلی آموزش و پرورش', url: 'https://emt.medu.ir', isCustom: false, type: 'link', parentId: 'f_edu' },
  { id: 'e4', title: 'سامانه سجاد (دانشجویان)', url: 'https://portal.saorg.ir', isCustom: false, type: 'link', parentId: 'f_edu' },
  { id: 'e5', title: 'مرکز پذیرش دانشگاه آزاد', url: 'https://azmoon.iau.ir', isCustom: false, type: 'link', parentId: 'f_edu' },
  { id: 'e6', title: 'آموزشیار دانشگاه آزاد', url: 'https://std.iau.ir', isCustom: false, type: 'link', parentId: 'f_edu' },
  { id: 'e7', title: 'گلستان پیام نور', url: 'https://reg.pnu.ac.ir', isCustom: false, type: 'link', parentId: 'f_edu' },
  { id: 'e8', title: 'هم‌آوا علمی کاربردی', url: 'https://edu.uast.ac.ir', isCustom: false, type: 'link', parentId: 'f_edu' },

  // --- Police Items ---
  { id: 'p1', title: 'سامانه سخا (نظام وظیفه)', url: 'https://sakha.epolice.ir', isCustom: false, type: 'link', parentId: 'f_police' },
  { id: 'p2', title: 'نوبت‌دهی تعویض پلاک', url: 'https://nobatdehi.epolice.ir', isCustom: false, type: 'link', parentId: 'f_police' },
  { id: 'p3', title: 'پلیس +۱۰', url: 'https://epolice.ir', isCustom: false, type: 'link', parentId: 'f_police' },
  { id: 'p4', title: 'خلافی خودرو (راهور ۱۲۰)', url: 'https://rahvar120.ir', isCustom: false, type: 'link', parentId: 'f_police' },
  { id: 'p5', title: 'خدمات گذرنامه', url: 'https://egozar.epolice.ir', isCustom: false, type: 'link', parentId: 'f_police' },
  { id: 'p6', title: 'رهگیری مدارک خودرو', url: 'https://postya.ir', isCustom: false, type: 'link', parentId: 'f_police' },
  { id: 'p7', title: 'نوبت‌دهی معاینه فنی', url: 'https://symfa.ir', isCustom: false, type: 'link', parentId: 'f_police' },

  // --- Bank & Tax Items ---
  { id: 'b1', title: 'درگاه ملی مالیات', url: 'https://my.tax.gov.ir', isCustom: false, type: 'link', parentId: 'f_bank' },
  { id: 'b2', title: 'شاپرک (کارتخوان)', url: 'https://shaparak.ir', isCustom: false, type: 'link', parentId: 'f_bank' },
  { id: 'b3', title: 'چک صیادی', url: 'https://sayad.shaparak.ir', isCustom: false, type: 'link', parentId: 'f_bank' },
  { id: 'b4', title: 'سامانه ارزش افزوده', url: 'https://evat.ir', isCustom: false, type: 'link', parentId: 'f_bank' },
  { id: 'b5', title: 'سامانه سجام (بورس)', url: 'https://sejam.ir', isCustom: false, type: 'link', parentId: 'f_bank' },
  { id: 'b6', title: 'سامانه جامع تجارت', url: 'https://ntsw.ir', isCustom: false, type: 'link', parentId: 'f_bank' },
  { id: 'b7', title: 'گمرک ایران', url: 'https://irica.ir', isCustom: false, type: 'link', parentId: 'f_bank' },

  // --- Health Items ---
  { id: 'h1', title: 'تامین اجتماعی غیرحضوری', url: 'https://eservices.tamin.ir', isCustom: false, type: 'link', parentId: 'f_health' },
  { id: 'h2', title: 'بیمه سلامت ایرانیان', url: 'https://bimehsalamatiranian.ir', isCustom: false, type: 'link', parentId: 'f_health' },
  { id: 'h3', title: 'نسخه الکترونیک سلامت', url: 'https://ihio.gov.ir', isCustom: false, type: 'link', parentId: 'f_health' },
  { id: 'h4', title: 'بیمه آتیه سازان حافظ', url: 'https://atyehsazan.ir', isCustom: false, type: 'link', parentId: 'f_health' },
  { id: 'h5', title: 'پورتال تامین اجتماعی', url: 'https://tamin.ir', isCustom: false, type: 'link', parentId: 'f_health' },
  { id: 'h6', title: 'پذیرش ۲۴ (نوبت پزشک)', url: 'https://www.paziresh24.com', isCustom: false, type: 'link', parentId: 'f_health' },

  // --- Job & Recruitment Items ---
  { id: 'j_b1', title: 'ای‌استخدام', url: 'https://e-estekhdam.com', isCustom: false, type: 'link', parentId: 'f_jobs' },
  { id: 'j_b2', title: 'ایران استخدام', url: 'https://iranestekhdam.ir', isCustom: false, type: 'link', parentId: 'f_jobs' },
  { id: 'j_b3', title: 'آزمون جهاد دانشگاهی', url: 'https://hrtc.ir', isCustom: false, type: 'link', parentId: 'f_jobs' },
  { id: 'j_b4', title: 'استخدام سنجش', url: 'https://sanjesh.org', isCustom: false, type: 'link', parentId: 'f_jobs' },
  { id: 'j_b5', title: 'آزمون استخدام بخش خصوصی', url: 'https://inre.ir', isCustom: false, type: 'link', parentId: 'f_jobs' },

  // --- Tools Items ---
  { id: 't1', title: 'ابزار PDF (iLovePDF)', url: 'https://ilovepdf.com', isCustom: false, type: 'link', parentId: 'f_tools' },
  { id: 't2', title: 'فشرده‌سازی عکس (TinyPNG)', url: 'https://tinypng.com', isCustom: false, type: 'link', parentId: 'f_tools' },
  { id: 't3', title: 'تایم آی‌آر (تقویم)', url: 'https://time.ir', isCustom: false, type: 'link', parentId: 'f_tools' },
  { id: 't4', title: 'مترجم گوگل', url: 'https://translate.google.com', isCustom: false, type: 'link', parentId: 'f_tools' },
  { id: 't5', title: 'سافت۹۸', url: 'https://soft98.ir', isCustom: false, type: 'link', parentId: 'f_tools' },
  { id: 't6', title: 'همتا (رجیستری گوشی)', url: 'https://hamta.ntsw.ir', isCustom: false, type: 'link', parentId: 'f_tools' },
  { id: 't7', title: 'اصلاح عکس بیفانکی', url: 'https://www.befunky.com/create/crop-image/', isCustom: false, type: 'link', parentId: 'f_tools' },
];

const DEFAULT_ROOT_LINKS: Bookmark[] = [
  { id: 'def-blog', title: 'ویرگول', url: 'https://virgool.io', isCustom: true, type: 'link', parentId: null },
  { id: 'def-panel', title: 'دولت من', url: 'https://my.gov.ir', isCustom: true, type: 'link', parentId: null },
  { id: 'def-shop', title: 'دیجی‌کالا', url: 'https://www.digikala.com', isCustom: true, type: 'link', parentId: null },
];

const normalizeUrlKey = (url?: string): string => {
  if (!url) return '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    return `${parsed.hostname.replace(/^www\./i, '').toLowerCase()}${parsed.pathname.replace(/\/$/, '')}`;
  } catch {
    return url.trim().toLowerCase();
  }
};

export const emitBookmarksUpdated = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(BOOKMARKS_UPDATED_EVENT));
  }
};

export const loadUnifiedBookmarks = (): Bookmark[] => {
  if (typeof window === 'undefined') return [...DEFAULT_ROOT_LINKS, ...INITIAL_BOOKMARKS];

  let list: Bookmark[] = [];
  let hasStoredUnified = false;
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        list = parsed;
        hasStoredUnified = true;
      }
    }
  } catch {}

  if (!hasStoredUnified) {
    list = [...DEFAULT_ROOT_LINKS, ...INITIAL_BOOKMARKS];
  }

  // One-time seamless migration of any legacy Home bookmarks into unified bookmarks_v5
  try {
    const migratedFlag = localStorage.getItem('hamyarnet_bookmarks_migrated_v1');
    if (migratedFlag !== '1') {
      const legacyRaw = localStorage.getItem(LEGACY_HOME_BOOKMARKS_KEY);
      if (legacyRaw) {
        const legacyItems = JSON.parse(legacyRaw);
        if (Array.isArray(legacyItems) && legacyItems.length > 0) {
          const existingKeys = new Set(
            list
              .filter((b) => b.type === 'link' && b.parentId === null)
              .map((b) => normalizeUrlKey(b.url))
          );
          const toPrepend: Bookmark[] = [];
          for (const item of legacyItems) {
            if (!item?.title || !item?.url) continue;
            const key = normalizeUrlKey(item.url);
            if (existingKeys.has(key)) continue;
            existingKeys.add(key);
            toPrepend.push({
              id: item.id || `bm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              title: String(item.title).trim(),
              url: /^https?:\/\//i.test(item.url) ? item.url : `https://${item.url}`,
              isCustom: true,
              type: 'link',
              parentId: null,
            });
          }
          if (toPrepend.length > 0) {
            list = [...toPrepend, ...list];
          }
        }
      }
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(list));
      localStorage.setItem('hamyarnet_bookmarks_migrated_v1', '1');
    } else if (!hasStoredUnified) {
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(list));
    }
  } catch {}

  return list;
};

export const saveUnifiedBookmarks = (next: Bookmark[]): void => {
  try {
    localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  emitBookmarksUpdated();
};

const readHomeOrder = (): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HOME_ORDER_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

const saveHomeOrder = (ids: string[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(HOME_ORDER_KEY, JSON.stringify(ids));
  } catch {}
};

export const addQuickBookmark = (
  title: string,
  rawUrl: string,
  parentId: string | null = null
): Bookmark[] => {
  const cleanTitle = title.trim();
  let normalized = rawUrl.trim();
  if (!normalized || !cleanTitle) return loadUnifiedBookmarks();
  if (!/^https?:\/\//i.test(normalized)) normalized = `https://${normalized}`;

  const parsed = new URL(normalized);
  const current = loadUnifiedBookmarks();
  const created: Bookmark = {
    id: `bm_${Date.now()}`,
    title: cleanTitle,
    url: parsed.href,
    isCustom: true,
    type: 'link',
    parentId,
  };
  const next = [created, ...current];
  if (parentId === null) {
    const order = readHomeOrder();
    if (order.length > 0) {
      saveHomeOrder([created.id, ...order.filter((id) => id !== created.id)]);
    }
  }
  saveUnifiedBookmarks(next);
  return next;
};

export const addQuickFolder = (
  title: string,
  parentId: string | null = null
): Bookmark[] => {
  const cleanTitle = title.trim();
  if (!cleanTitle) return loadUnifiedBookmarks();
  const current = loadUnifiedBookmarks();
  const created: Bookmark = {
    id: `f_${Date.now()}`,
    title: cleanTitle,
    isCustom: true,
    type: 'folder',
    parentId,
  };
  const next = [created, ...current];
  if (parentId === null) {
    const order = readHomeOrder();
    if (order.length > 0) {
      saveHomeOrder([created.id, ...order.filter((id) => id !== created.id)]);
    }
  }
  saveUnifiedBookmarks(next);
  return next;
};

export const getFolderDirectCount = (allBookmarks: Bookmark[], folderId: string): number =>
  allBookmarks.filter((b) => b.parentId === folderId).length;

export const isDescendantFolder = (
  allBookmarks: Bookmark[],
  potentialParentId: string,
  nodeId: string
): boolean => {
  let cursor: string | null = potentialParentId;
  const visited = new Set<string>();
  while (cursor) {
    if (cursor === nodeId) return true;
    if (visited.has(cursor)) return false;
    visited.add(cursor);
    const parent = allBookmarks.find((b) => b.id === cursor);
    cursor = parent?.parentId ?? null;
  }
  return false;
};

export const updateQuickBookmark = (
  id: string,
  patch: { title: string; url?: string; icon?: string; parentId?: string | null }
): Bookmark[] => {
  const current = loadUnifiedBookmarks();
  const existing = current.find((b) => b.id === id);
  if (!existing) return current;

  const cleanTitle = patch.title.trim();
  if (!cleanTitle) return current;

  let nextUrl = existing.url;
  if (existing.type === 'link' && patch.url !== undefined) {
    let normalized = patch.url.trim();
    if (!normalized) return current;
    if (!/^https?:\/\//i.test(normalized)) normalized = `https://${normalized}`;
    nextUrl = new URL(normalized).href;
  }

  let nextParentId = existing.parentId;
  if (patch.parentId !== undefined) {
    const candidate = patch.parentId;
    if (candidate === null) {
      nextParentId = null;
    } else if (
      candidate !== id &&
      current.some((b) => b.id === candidate && b.type === 'folder') &&
      !(existing.type === 'folder' && isDescendantFolder(current, candidate, id))
    ) {
      nextParentId = candidate;
    }
  }

  const next = current.map((b) =>
    b.id === id
      ? {
          ...b,
          title: cleanTitle,
          url: existing.type === 'link' ? nextUrl : undefined,
          icon: patch.icon !== undefined ? patch.icon : b.icon,
          parentId: nextParentId,
        }
      : b
  );

  if (existing.parentId !== nextParentId) {
    const order = readHomeOrder();
    if (order.length > 0) {
      if (nextParentId === null) {
        saveHomeOrder([id, ...order.filter((itemId) => itemId !== id)]);
      } else {
        saveHomeOrder(order.filter((itemId) => itemId !== id));
      }
    }
  }

  saveUnifiedBookmarks(next);
  return next;
};

export const moveBookmarkToFolder = (
  itemId: string,
  targetFolderId: string | null
): Bookmark[] => {
  const current = loadUnifiedBookmarks();
  const item = current.find((b) => b.id === itemId);
  if (!item) return current;
  if (item.parentId === targetFolderId) return current;
  if (targetFolderId !== null) {
    if (itemId === targetFolderId) return current;
    const target = current.find((b) => b.id === targetFolderId && b.type === 'folder');
    if (!target) return current;
    if (item.type === 'folder' && isDescendantFolder(current, targetFolderId, itemId)) {
      return current;
    }
  }

  const updatedItem: Bookmark = { ...item, parentId: targetFolderId };
  const withoutItem = current.filter((b) => b.id !== itemId);
  const next = [updatedItem, ...withoutItem];

  const order = readHomeOrder();
  if (order.length > 0) {
    if (targetFolderId === null) {
      saveHomeOrder([itemId, ...order.filter((id) => id !== itemId)]);
    } else {
      saveHomeOrder(order.filter((id) => id !== itemId));
    }
  }

  saveUnifiedBookmarks(next);
  return next;
};

export const reorderBookmarksInFolder = (
  parentId: string | null,
  sourceId: string,
  targetId: string,
  placeAfter = false
): Bookmark[] => {
  const current = loadUnifiedBookmarks();
  if (sourceId === targetId) return current;

  const siblings = current.filter((b) => b.parentId === parentId);
  const sourceIdx = siblings.findIndex((b) => b.id === sourceId);
  const targetIdx = siblings.findIndex((b) => b.id === targetId);
  if (sourceIdx === -1 || targetIdx === -1) return current;

  const reordered = [...siblings];
  const [moved] = reordered.splice(sourceIdx, 1);
  let insertIdx = reordered.findIndex((b) => b.id === targetId);
  if (placeAfter) insertIdx += 1;
  reordered.splice(insertIdx, 0, moved);

  let siblingCursor = 0;
  const next = current.map((b) => {
    if (b.parentId === parentId) {
      return reordered[siblingCursor++];
    }
    return b;
  });

  saveUnifiedBookmarks(next);
  return next;
};

export const reorderHomeBookmarks = (
  visibleIds: string[],
  sourceId: string,
  targetId: string,
  placeAfter = false
): Bookmark[] => {
  const current = loadUnifiedBookmarks();
  if (sourceId === targetId) return current;

  const sourceIdx = visibleIds.indexOf(sourceId);
  const targetIdx = visibleIds.indexOf(targetId);
  if (sourceIdx === -1 || targetIdx === -1) return current;

  const reorderedIds = [...visibleIds];
  const [movedId] = reorderedIds.splice(sourceIdx, 1);
  let insertIdx = reorderedIds.indexOf(targetId);
  if (placeAfter) insertIdx += 1;
  reorderedIds.splice(insertIdx, 0, movedId);

  saveHomeOrder(reorderedIds);

  const sourceItem = current.find((b) => b.id === sourceId);
  const targetItem = current.find((b) => b.id === targetId);
  if (sourceItem && targetItem && sourceItem.parentId === null && targetItem.parentId === null) {
    return reorderBookmarksInFolder(null, sourceId, targetId, placeAfter);
  }

  emitBookmarksUpdated();
  return current;
};

export const removeBookmarkCascade = (id: string): Bookmark[] => {
  const current = loadUnifiedBookmarks();
  const idsToDelete = new Set<string>([id]);
  const findChildren = (parentId: string) => {
    current.forEach((b) => {
      if (b.parentId === parentId) {
        idsToDelete.add(b.id);
        if (b.type === 'folder') findChildren(b.id);
      }
    });
  };
  findChildren(id);
  const next = current.filter((b) => !idsToDelete.has(b.id));
  const order = readHomeOrder();
  if (order.length > 0) {
    saveHomeOrder(order.filter((itemId) => !idsToDelete.has(itemId)));
  }
  saveUnifiedBookmarks(next);
  return next;
};

export const recordBookmarkClick = (bookmarkId: string): void => {
  try {
    const raw = localStorage.getItem(BOOKMARKS_CLICKS_KEY);
    const prev = raw ? JSON.parse(raw) : [];
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const updated = [
      ...(Array.isArray(prev) ? prev : []),
      { bookmarkId, timestamp: Date.now() },
    ].filter((c: any) => c?.timestamp >= sevenDaysAgo);
    localStorage.setItem(BOOKMARKS_CLICKS_KEY, JSON.stringify(updated));
  } catch {}
};

/**
 * Returns up to `limit` items for the Home dashboard, strictly unified with `bookmarks_v5`:
 * 1. Explicit Home drag-reordered IDs (if any), excluding items moved inside custom root folders.
 * 2. Root-level custom folders and root-level links (preserving user order).
 * 3. Custom links inside non-root/system folders.
 * 4. Remaining slots filled with the most-clicked/default links from folders, avoiding duplicate URLs.
 */
export const getHomeBookmarks = (allBookmarks: Bookmark[], limit = 8): Bookmark[] => {
  const customRootFolderIds = new Set(
    allBookmarks
      .filter((b) => b.type === 'folder' && b.isCustom && b.parentId === null)
      .map((b) => b.id)
  );
  const isInsideCustomRootFolder = (b: Bookmark): boolean => {
    let cursor = b.parentId;
    const visited = new Set<string>();
    while (cursor) {
      if (customRootFolderIds.has(cursor)) return true;
      if (visited.has(cursor)) return false;
      visited.add(cursor);
      const parent = allBookmarks.find((item) => item.id === cursor);
      cursor = parent?.parentId ?? null;
    }
    return false;
  };

  const linkItems = allBookmarks.filter((b) => b.type === 'link' && Boolean(b.url));
  const picked: Bookmark[] = [];
  const seenUrls = new Set<string>();
  const seenIds = new Set<string>();

  const pushUnique = (b: Bookmark) => {
    if (picked.length >= limit) return;
    if (seenIds.has(b.id)) return;
    if (b.type === 'folder') {
      seenIds.add(b.id);
      picked.push(b);
      return;
    }
    if (isInsideCustomRootFolder(b)) return;
    const key = normalizeUrlKey(b.url);
    if (!key || seenUrls.has(key)) return;
    seenUrls.add(key);
    seenIds.add(b.id);
    picked.push(b);
  };

  // 0) Respect user's explicit Home drag-and-drop order first
  const savedOrder = readHomeOrder();
  savedOrder.forEach((id) => {
    const found = allBookmarks.find((b) => b.id === id);
    if (!found) return;
    if (found.type === 'folder' && (!found.isCustom || found.parentId !== null)) return;
    pushUnique(found);
  });

  // 1) Root-level custom folders and root-level links first (matching BookmarkGrid root)
  allBookmarks
    .filter(
      (b) =>
        b.parentId === null &&
        ((b.type === 'folder' && b.isCustom) || (b.type === 'link' && Boolean(b.url)))
    )
    .forEach(pushUnique);

  // 2) Custom links inside non-custom-root folders
  linkItems.filter((b) => b.isCustom && b.parentId !== null).forEach(pushUnique);

  // 3) Most clicked links in last 7 days
  if (picked.length < limit) {
    try {
      const raw = localStorage.getItem(BOOKMARKS_CLICKS_KEY);
      const clicks = raw ? JSON.parse(raw) : [];
      if (Array.isArray(clicks)) {
        const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const counts: Record<string, number> = {};
        clicks.forEach((c: any) => {
          if (c?.timestamp >= sevenDaysAgo && c?.bookmarkId) {
            counts[c.bookmarkId] = (counts[c.bookmarkId] || 0) + 1;
          }
        });
        Object.keys(counts)
          .sort((a, b) => counts[b] - counts[a])
          .map((id) => linkItems.find((b) => b.id === id))
          .filter((b): b is Bookmark => Boolean(b))
          .forEach(pushUnique);
      }
    } catch {}
  }

  // 4) Fill any remaining slots with curated site links
  linkItems.forEach(pushUnique);

  return picked;
};
