const BACKUP_KEYS = [
  'bookmarks_v5',
  'bookmark_clicks_v2',
  'tasks_v2',
  'user_events',
  'forum_posts',
  'users_db',
  'service_catalog_v1',
  'saved_invoices',
  'contacts',
  'notes_db',
  'app-settings',
  'selected_weather_city',
  'search_history'
];

export interface GoogleDriveBackupFile {
  id: string;
  name: string;
  createdTime?: string;
  modifiedTime?: string;
}

export function getBackupPayload() {
  const backupData: Record<string, string | null> = {};
  BACKUP_KEYS.forEach(key => {
    backupData[key] = localStorage.getItem(key);
  });

  return {
    version: '2.11',
    exportedAt: new Date().toISOString(),
    appName: 'NetCafe Pro',
    data: backupData
  };
}

/**
 * Lists the files matching the name 'netcafe_pro_backup.json' in the user's Google Drive.
 */
export async function findBackupFile(accessToken: string): Promise<GoogleDriveBackupFile | null> {
  const query = encodeURIComponent("name = 'netcafe_pro_backup.json' and trashed = false");
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,createdTime,modifiedTime)`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!response.ok) {
    throw new Error('خطا در جستجوی فایل در گوگل درایو');
  }

  const result = await response.json();
  const files = result.files || [];
  return files.length > 0 ? files[0] : null;
}

/**
 * Uploads (or overwrites) the backup data to Google Drive.
 */
export async function uploadBackupToGoogleDrive(accessToken: string): Promise<string> {
  const backupPayload = getBackupPayload();
  const existingFile = await findBackupFile(accessToken);

  if (existingFile) {
    // File exists, overwrite it using PATCH with uploadType=media
    const updateUrl = `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=media`;
    const response = await fetch(updateUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(backupPayload)
    });

    if (!response.ok) {
      throw new Error('خطا در بروزرسانی فایل پشتیبان در گوگل درایو');
    }
    return existingFile.id;
  } else {
    // Step 1: Create file metadata
    const createUrl = 'https://www.googleapis.com/drive/v3/files';
    const createResponse = await fetch(createUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: 'netcafe_pro_backup.json',
        mimeType: 'application/json'
      })
    });

    if (!createResponse.ok) {
      throw new Error('خطا در ثبت مشخصات فایل پشتیبان در گوگل درایو');
    }

    const file = await createResponse.json();
    const fileId = file.id;

    // Step 2: Upload content
    const uploadUrl = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
    const uploadResponse = await fetch(uploadUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(backupPayload)
    });

    if (!uploadResponse.ok) {
      throw new Error('خطا در انتقال محتوای فایل پشتیبان به گوگل درایو');
    }

    return fileId;
  }
}

/**
 * Downloads and restores backup data from Google Drive.
 */
export async function restoreBackupFromGoogleDrive(accessToken: string): Promise<boolean> {
  const existingFile = await findBackupFile(accessToken);
  if (!existingFile) {
    throw new Error('هیچ فایل پشتیبانی با نام netcafe_pro_backup.json در درایو یافت نشد.');
  }

  // Fetch with alt=media to download file content directly
  const downloadUrl = `https://www.googleapis.com/drive/v3/files/${existingFile.id}?alt=media`;
  const response = await fetch(downloadUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!response.ok) {
    throw new Error('خطا در دانلود فایل پشتیبان از گوگل درایو');
  }

  const parsed = await response.json();
  if (!parsed || (parsed.appName !== 'NetCafe Pro' && !parsed.data)) {
    throw new Error('فرمت فایل پشتیبان در گوگل درایو نامعتبر است.');
  }

  const data = parsed.data || {};
  let keysImportedCount = 0;

  Object.keys(data).forEach(key => {
    if (data[key] !== null && data[key] !== undefined) {
      localStorage.setItem(key, data[key]);
      keysImportedCount++;
    }
  });

  if (keysImportedCount === 0) {
    throw new Error('فایل پشتیبان در درایو حاوی داده معتبری نبود.');
  }

  return true;
}
