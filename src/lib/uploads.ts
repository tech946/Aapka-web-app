import 'server-only';
import { randomUUID } from 'crypto';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { ApiError, badRequest } from '@/lib/api/errors';

const BUCKET = 'images';
const PUBLIC_PREFIX = `/storage/v1/object/public/${BUCKET}/`;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export const UPLOAD_FOLDERS = ['blogs', 'cms'] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export async function uploadImage(file: File, folder: UploadFolder): Promise<string> {
  const ext = EXTENSIONS[file.type];
  if (!ext) throw badRequest('Use a JPG, PNG, WebP or GIF image.');
  if (file.size > MAX_UPLOAD_BYTES) throw badRequest('Images must be 5 MB or smaller.');

  const path = `${folder}/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type, upsert: false });
  if (error) {
    console.error('[uploads]', error);
    throw new ApiError(500, 'Upload failed. Please try again.');
  }

  return supabaseAdmin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export function storagePathFromUrl(url: string, folder: UploadFolder): string | null {
  try {
    const parsed = new URL(url);
    const ownHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').host;
    if (parsed.host !== ownHost) return null;
    const at = parsed.pathname.indexOf(PUBLIC_PREFIX);
    if (at < 0) return null;
    const path = decodeURIComponent(parsed.pathname.slice(at + PUBLIC_PREFIX.length));
    return path.startsWith(`${folder}/`) && !path.includes('..') ? path : null;
  } catch {
    return null;
  }
}

export async function removeStoredImages(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabaseAdmin.storage.from(BUCKET).remove(paths);
  if (error) console.error('[uploads] remove failed', error);
}
