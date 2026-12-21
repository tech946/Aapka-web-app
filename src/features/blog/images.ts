import 'server-only';
import { removeStoredImages, storagePathFromUrl } from '@/lib/uploads';
import { isImageReferenced } from './repository';

const IMG_SRC = /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;

export function blogImageUrls(contentHtml: string, coverImageUrl: string | null | undefined): string[] {
  const urls = new Set<string>();
  for (const match of contentHtml.matchAll(IMG_SRC)) urls.add(match[1]);
  if (coverImageUrl) urls.add(coverImageUrl);
  return [...urls];
}

export async function deleteUnusedBlogImages(urls: string[]): Promise<number> {
  const candidates = [...new Set(urls)]
    .map((url) => ({ url, path: storagePathFromUrl(url, 'blogs') }))
    .filter((c): c is { url: string; path: string } => c.path !== null);

  const unused: string[] = [];
  for (const { url, path } of candidates) {
    const fileName = path.split('/').pop() ?? path;
    if (!(await isImageReferenced(url, fileName))) unused.push(path);
  }

  await removeStoredImages(unused);
  return unused.length;
}

export async function deleteRemovedBlogImages(before: string[], after: string[]): Promise<void> {
  const kept = new Set(after);
  const removed = before.filter((url) => !kept.has(url));
  if (removed.length === 0) return;
  try {
    await deleteUnusedBlogImages(removed);
  } catch (error) {
    console.error('[blog-images] cleanup failed', error);
  }
}
