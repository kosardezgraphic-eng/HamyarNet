import { collection, doc, writeBatch, getDocs, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firestore';

export interface SyncResult {
  success: boolean;
  message: string;
  count?: number;
}

/**
 * Pushes local data stored in localStorage to the Firestore database
 */
export async function syncToFirestore(userId: string): Promise<SyncResult> {
  if (!userId) {
    return { success: false, message: 'شناسه کاربر معتبر نیست. لطفا ابتدا وارد شوید.' };
  }

  try {
    const batch = writeBatch(db);

    // 1. Sync Bookmarks
    const bookmarksStr = localStorage.getItem('bookmarks_v5');
    if (bookmarksStr) {
      const bookmarks = JSON.parse(bookmarksStr);
      if (Array.isArray(bookmarks)) {
        bookmarks.forEach((bm) => {
          if (bm.id) {
            const docRef = doc(db, 'bookmarks', bm.id);
            batch.set(docRef, {
              id: bm.id,
              ownerId: userId,
              title: bm.title || '',
              url: bm.url || '',
              icon: bm.icon || '',
              isCustom: !!bm.isCustom,
              type: bm.type || 'link',
              parentId: bm.parentId || null,
            });
          }
        });
      }
    }

    // 2. Sync Tasks
    const tasksStr = localStorage.getItem('tasks_v2');
    if (tasksStr) {
      const tasks = JSON.parse(tasksStr);
      if (Array.isArray(tasks)) {
        tasks.forEach((t) => {
          if (t.id) {
            const docRef = doc(db, 'tasks', t.id);
            batch.set(docRef, {
              id: t.id,
              ownerId: userId,
              type: t.type || 'simple',
              title: t.title || '',
              description: t.description || '',
              dueDate: t.dueDate || new Date().toISOString(),
              category: t.category || '',
              completed: !!t.completed,
              contactId: t.contactId || '',
              priority: t.priority !== undefined ? Number(t.priority) : 2,
              cost: t.cost || '0',
              isPaid: !!t.isPaid,
              remindAt: t.remindAt || '',
              hasAlarm: !!t.hasAlarm,
            });
          }
        });
      }
    }

    // 3. Sync Calendar Events
    const eventsStr = localStorage.getItem('user_events');
    if (eventsStr) {
      const events = JSON.parse(eventsStr);
      if (Array.isArray(events)) {
        events.forEach((ev) => {
          if (ev.id) {
            const docRef = doc(db, 'events', ev.id);
            batch.set(docRef, {
              id: ev.id,
              ownerId: userId,
              title: ev.title || '',
              startDate: ev.startDate || new Date().toISOString(),
              endDate: ev.endDate || new Date().toISOString(),
              color: ev.color || 'bg-blue-500',
              description: ev.description || '',
            });
          }
        });
      }
    }

    // 4. Sync Contacts
    const contactsStr = localStorage.getItem('contacts');
    if (contactsStr) {
      const contacts = JSON.parse(contactsStr);
      if (Array.isArray(contacts)) {
        contacts.forEach((c) => {
          if (c.id) {
            const docRef = doc(db, 'contacts', c.id);
            batch.set(docRef, {
              id: c.id,
              ownerId: userId,
              name: c.name || '',
              phone: c.phone || '',
              nationalCode: c.nationalCode || '',
              description: c.description || '',
              notes: c.notes || '',
            });
          }
        });
      }
    }

    // 5. Sync Notes
    const notesStr = localStorage.getItem('notes_db');
    if (notesStr) {
      const notes = JSON.parse(notesStr);
      if (Array.isArray(notes)) {
        notes.forEach((n) => {
          if (n.id) {
            const docRef = doc(db, 'notes', n.id);
            batch.set(docRef, {
              id: n.id,
              ownerId: userId,
              title: n.title || '',
              content: n.content || '',
              updatedAt: n.updatedAt || '',
              color: n.color || 'yellow',
              contactId: n.contactId || '',
            });
          }
        });
      }
    }

    // 6. Sync Forum Posts
    const forumStr = localStorage.getItem('forum_posts');
    if (forumStr) {
      const posts = JSON.parse(forumStr);
      if (Array.isArray(posts)) {
        posts.forEach((p) => {
          if (p.id) {
            const docRef = doc(db, 'forum_posts', p.id);
            batch.set(docRef, {
              id: p.id,
              author: p.author || 'ناشناس',
              title: p.title || '',
              content: p.content || '',
              likes: p.likes !== undefined ? Number(p.likes) : 0,
              date: p.date || '',
              views: p.views !== undefined ? Number(p.views) : 0,
            });
          }
        });
      }
    }

    await batch.commit();
    return { success: true, message: 'تمامی اطلاعات محلی شما با موفقیت در پایگاه داده ابری ذخیره گردید.' };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}/sync`);
  }
}

/**
 * Pulls cloud data from Firestore and restores it locally
 */
export async function syncFromFirestore(userId: string): Promise<SyncResult> {
  if (!userId) {
    return { success: false, message: 'شناسه کاربر معتبر نیست. لطفا ابتدا وارد شوید.' };
  }

  try {
    let restoreCount = 0;

    // 1. Fetch Bookmarks
    const bookmarksQuery = query(collection(db, 'bookmarks'), where('ownerId', '==', userId));
    const bookmarksSnap = await getDocs(bookmarksQuery);
    if (!bookmarksSnap.empty) {
      const bookmarks: any[] = [];
      bookmarksSnap.forEach((doc) => bookmarks.push(doc.data()));
      localStorage.setItem('bookmarks_v5', JSON.stringify(bookmarks));
      restoreCount++;
    }

    // 2. Fetch Tasks
    const tasksQuery = query(collection(db, 'tasks'), where('ownerId', '==', userId));
    const tasksSnap = await getDocs(tasksQuery);
    if (!tasksSnap.empty) {
      const tasks: any[] = [];
      tasksSnap.forEach((doc) => tasks.push(doc.data()));
      localStorage.setItem('tasks_v2', JSON.stringify(tasks));
      window.dispatchEvent(new Event('tasks_updated'));
      restoreCount++;
    }

    // 3. Fetch Calendar Events
    const eventsQuery = query(collection(db, 'events'), where('ownerId', '==', userId));
    const eventsSnap = await getDocs(eventsQuery);
    if (!eventsSnap.empty) {
      const events: any[] = [];
      eventsSnap.forEach((doc) => events.push(doc.data()));
      localStorage.setItem('user_events', JSON.stringify(events));
      window.dispatchEvent(new Event('events_updated'));
      restoreCount++;
    }

    // 4. Fetch Contacts
    const contactsQuery = query(collection(db, 'contacts'), where('ownerId', '==', userId));
    const contactsSnap = await getDocs(contactsQuery);
    if (!contactsSnap.empty) {
      const contacts: any[] = [];
      contactsSnap.forEach((doc) => contacts.push(doc.data()));
      localStorage.setItem('contacts', JSON.stringify(contacts));
      window.dispatchEvent(new Event('contacts_updated'));
      restoreCount++;
    }

    // 5. Fetch Notes
    const notesQuery = query(collection(db, 'notes'), where('ownerId', '==', userId));
    const notesSnap = await getDocs(notesQuery);
    if (!notesSnap.empty) {
      const notes: any[] = [];
      notesSnap.forEach((doc) => notes.push(doc.data()));
      localStorage.setItem('notes_db', JSON.stringify(notes));
      restoreCount++;
    }

    // 6. Fetch Forum Posts
    const forumSnap = await getDocs(collection(db, 'forum_posts'));
    if (!forumSnap.empty) {
      const posts: any[] = [];
      forumSnap.forEach((doc) => {
        const data = doc.data();
        posts.push({
          ...data,
          comments: data.comments || []
        });
      });
      localStorage.setItem('forum_posts', JSON.stringify(posts));
      restoreCount++;
    }

    return { 
      success: true, 
      message: 'بازیابی اطلاعات از پایگاه داده ابری با موفقیت به پایان رسید و سیستم همگام گردید.', 
      count: restoreCount 
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${userId}/restore`);
  }
}
