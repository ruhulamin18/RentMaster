export const GOOGLE_DRIVE_FOLDER_ID = '1OMOjUakNGYMF3bcnjYyYCGW4E37OAavE';
export const GOOGLE_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1OMOjUakNGYMF3bcnjYyYCGW4E37OAavE';
export const DEFAULT_DRIVE_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbzbkYuvO5JUq2_22s7xpkTYrnSO1TDkln1D-o5m9T6dKMwJT2HX2-bfyc1-vnewioD1HA/exec';

export interface DriveUploadResult {
  success: boolean;
  url?: string;
  fileId?: string;
  error?: string;
}

export const normalizeDriveFileUrls = (
  urls: unknown,
  legacyUrl?: unknown
): string[] => {
  const candidates = Array.isArray(urls)
    ? urls
    : typeof legacyUrl === 'string'
    ? [legacyUrl]
    : [];
  return [...new Set(
    candidates
      .filter((url): url is string => typeof url === 'string')
      .map((url) => url.trim())
      .filter(Boolean)
  )];
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('ফাইল পড়তে সমস্যা হয়েছে।'));
    reader.readAsDataURL(file);
  });
};

export const uploadFileToDrive = async (
  file: File,
  flatNo: string,
  tenantName: string,
  docType: 'photo' | 'nid' | 'other',
  scriptUrl?: string
): Promise<string> => {
  const cleanUrl = (scriptUrl || DEFAULT_DRIVE_SCRIPT_URL).trim();
  if (!cleanUrl) {
    throw new Error('প্রথমে সেটিংস পেজে Google Apps Script Web App URL সেট করুন।');
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error('ফাইলের সাইজ ১০ MB-এর বেশি হতে পারবে না।');
  }

  const base64 = await fileToBase64(file);
  const ext = file.name.split('.').pop() || 'jpg';
  const safeFlat = (flatNo || 'UNIT').replace(/[^a-zA-Z0-9_-]/g, '');
  const safeName = (tenantName || 'Resident').replace(/\s+/g, '_');
  const fileName = `${safeFlat}_${safeName}_${docType.toUpperCase()}_${Date.now()}.${ext}`;
  const subFolderName = flatNo?.trim()
    ? `${flatNo.trim()} - ${(tenantName || 'Resident').trim()}`
    : (tenantName || 'Resident').trim();

  const response = await fetch(cleanUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      folderId: GOOGLE_DRIVE_FOLDER_ID,
      subFolderName,
      fileName,
      mimeType: file.type || 'image/jpeg',
      base64,
    }),
  });

  if (!response.ok) {
    throw new Error('Google Drive-এ আপলোড ব্যর্থ হয়েছে।');
  }

  const data = (await response.json()) as DriveUploadResult;
  if (!data.success || !data.url) {
    throw new Error(data.error || 'Google Drive থেকে লিংক পাওয়া যায়নি।');
  }

  return data.url;
};

export const extractDriveFileId = (url: string): string | null => {
  if (!url) return null;
  const pathMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (pathMatch?.[1]) return pathMatch[1];
  const queryMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (queryMatch?.[1]) return queryMatch[1];
  return null;
};

export const getDriveImagePreviewUrl = (url: string): string => {
  const fileId = extractDriveFileId(url);
  if (fileId) {
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w400`;
  }
  return url;
};

export const deleteFileFromDrive = async (
  fileUrl: string,
  scriptUrl?: string
): Promise<void> => {
  const fileId = extractDriveFileId(fileUrl);
  if (!fileId) return;

  const cleanUrl = (scriptUrl || DEFAULT_DRIVE_SCRIPT_URL).trim();
  if (!cleanUrl) return;

  const response = await fetch(cleanUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'delete',
      fileId,
    }),
  });

  if (!response.ok) {
    throw new Error('Google Drive থেকে ফাইল ডিলিট করা যায়নি।');
  }

  const data = (await response.json()) as DriveUploadResult;
  if (!data.success) {
    throw new Error(data.error || 'Google Drive থেকে ফাইল ডিলিট ব্যর্থ হয়েছে।');
  }
};
