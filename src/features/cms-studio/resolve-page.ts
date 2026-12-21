import { normalizePath, seoKeyForPath } from '@/features/seo/keys';
import type { SeoCatalogItem } from '@/features/seo/schema';
import type { StudioPage } from './studio-data';

function labelFromPath(path: string): string {
  if (path === '/') return 'Home';
  const last = path.split('/').filter(Boolean).pop() ?? path;
  let text = last;
  try {
    text = decodeURIComponent(last);
  } catch {
    text = last;
  }
  return text
    .replace(/-[0-9a-f]{5}$/i, '')
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function toStudioPage(item: Pick<SeoCatalogItem, 'key' | 'path' | 'label' | 'group'>): StudioPage {
  return { key: item.key, path: item.path, label: item.label, group: item.group };
}

export function resolveStudioPage(rawPath: string, items: SeoCatalogItem[]): StudioPage {
  const path = normalizePath(rawPath);
  const key = seoKeyForPath(path);
  const match = items.find((i) => i.path === path) ?? (key ? items.find((i) => i.key === key) : undefined);
  if (match) return { ...toStudioPage(match), path };
  return { key: key ?? '', path, label: labelFromPath(path), group: key ? 'Other pages' : 'No page SEO' };
}
