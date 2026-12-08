import { supabase } from './supabase';

export const MARKETING_BUCKET = 'marketing-materials';

// Marketing assets run larger than blog images (brochures, decks, short
// video clips), so this cap is higher than the 20MB blog-media limit —
// still comfortably under Supabase Storage's own per-file limits, and
// uploads go straight from the browser to Storage, not through a function.
export const MARKETING_MAX_FILE_BYTES = 75 * 1024 * 1024; // 75MB

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/svg+xml',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip',
  'application/x-zip-compressed',
  'video/mp4',
  'text/plain',
];

function randomKey(name: string): string {
  const safe = name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/-+/g, '-').slice(-80);
  const rand = Math.random().toString(36).slice(2, 10);
  return `${Date.now()}-${rand}-${safe}`;
}

export function isAllowedMarketingFile(file: File): boolean {
  return ALLOWED_TYPES.includes(file.type);
}

export async function uploadMarketingFile(file: File): Promise<string> {
  if (!isAllowedMarketingFile(file)) {
    throw new Error("That file type isn't supported. Use images, PDFs, Office documents, ZIPs or MP4 videos.");
  }
  if (file.size > MARKETING_MAX_FILE_BYTES) {
    throw new Error(`"${file.name}" is too large — the limit is ${Math.round(MARKETING_MAX_FILE_BYTES / (1024 * 1024))}MB.`);
  }
  const key = randomKey(file.name);
  const { error } = await supabase.storage.from(MARKETING_BUCKET).upload(key, file, {
    cacheControl: '3600',
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return key;
}

export async function getMarketingDownloadUrl(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage.from(MARKETING_BUCKET).createSignedUrl(storagePath, 60);
  if (error || !data?.signedUrl) throw new Error(error?.message ?? 'Could not create a download link.');
  return data.signedUrl;
}

export async function removeMarketingFile(storagePath: string): Promise<void> {
  const { error } = await supabase.storage.from(MARKETING_BUCKET).remove([storagePath]);
  if (error) throw new Error(error.message);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
