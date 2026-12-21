export type UploadFolder = 'blogs' | 'cms';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 60_000;

export function checkImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) return 'Use a JPG, PNG, WebP or GIF image.';
  if (file.size > MAX_BYTES) return `This image is ${(file.size / 1024 / 1024).toFixed(1)} MB. Images must be 5 MB or smaller.`;
  return null;
}

export async function uploadImage(file: File, folder: UploadFolder): Promise<string> {
  const problem = checkImageFile(file);
  if (problem) throw new Error(problem);

  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch('/api/dashboard/uploads', {
      method: 'POST',
      credentials: 'include',
      body: form,
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok || !data.url) throw new Error(data.error || `Upload failed (${res.status}).`);
    return data.url;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('The upload took too long. Check your connection and try again.');
    }
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}

export function cleanupUploads(urls: string[]): void {
  if (urls.length === 0) return;
  fetch('/api/dashboard/uploads/cleanup', {
    method: 'POST',
    credentials: 'include',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ urls: urls.slice(0, 50) }),
  }).catch(() => undefined);
}

export function pickImageFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = ALLOWED_TYPES.join(',');
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.click();
  });
}
