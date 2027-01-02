import { auth } from './firebase';
import { isAdminUser } from '../utils/constants';

export const GOOGLE_DRIVE_FOLDER_ID = '1OMOjUakNGYMF3bcnjYyYCGW4E37OAavE';
export const GOOGLE_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1OMOjUakNGYMF3bcnjYyYCGW4E37OAavE';

const ENV_DRIVE_SCRIPT_URL = (import.meta.env.VITE_DRIVE_SCRIPT_URL || '').trim();
const ENV_DRIVE_PASSKEY = (import.meta.env.VITE_DRIVE_SCRIPT_PASSKEY || '').trim();

const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const ALLOWED_EXT_REGEX = /\.(jpe?g|png|webp|pdf)$/i;

export interface DriveDeleteOptions {
  confirmed?: boolean;
  requireAdmin?: boolean;
}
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

export const validateDriveUploadFile = (file: File): void => {
  const extAllowed = ALLOWED_EXT_REGEX.test(file.name || '');
  const mimeAllowed = !file.type || ALLOWED_MIME_TYPES.has(file.type.toLowerCase());

  if (!extAllowed || !mimeAllowed) {
    throw new Error('শুধু JPG, JPEG, PNG, WEBP ছবি অথবা PDF ফাইল আপলোড করা যাবে।');
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new Error('ফাইলের সাইজ ৫ MB-এর বেশি হতে পারবে না।');
  }
};

export const uploadFileToDrive = async (
  file: File,
  flatNo: string,
  tenantName: string,
  docType: 'photo' | 'nid' | 'other',
  scriptUrl?: string
): Promise<string> => {
  const cleanUrl = (scriptUrl || ENV_DRIVE_SCRIPT_URL || DEFAULT_DRIVE_SCRIPT_URL).trim();
  if (!cleanUrl) {
    throw new Error('প্রথমে সেটিংস পেজে অথবা .env ফাইলে VITE_DRIVE_SCRIPT_URL সেট করুন।');
  }

  validateDriveUploadFile(file);

  const base64 = await fileToBase64(file);
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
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
      action: 'upload',
      ...(ENV_DRIVE_PASSKEY ? { apiKey: ENV_DRIVE_PASSKEY } : {}),
      folderId: GOOGLE_DRIVE_FOLDER_ID,
      subFolderName,
      fileName,
      mimeType: file.type || (ext === 'pdf' ? 'application/pdf' : 'image/jpeg'),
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
  scriptUrl?: string,
  options: DriveDeleteOptions = {}
): Promise<void> => {
  if (options.confirmed === false) {
    throw new Error('ফাইল ডিলিট করার আগে নিশ্চিতকরণ (confirmation) প্রয়োজন।');
  }

  if (options.requireAdmin && !isAdminUser(auth.currentUser)) {
    throw new Error('শুধু অনুমোদিত Admin Google Drive থেকে ফাইল ডিলিট করতে পারবেন।');
  }

  const fileId = extractDriveFileId(fileUrl);
  if (!fileId) return;

  const cleanUrl = (scriptUrl || ENV_DRIVE_SCRIPT_URL || DEFAULT_DRIVE_SCRIPT_URL).trim();
  if (!cleanUrl) return;

  const response = await fetch(cleanUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'delete',
      ...(ENV_DRIVE_PASSKEY ? { apiKey: ENV_DRIVE_PASSKEY } : {}),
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
