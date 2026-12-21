'use client';

import { usePathname } from 'next/navigation';
import { cmsInternalPath } from '@/lib/access';

export function useAreaPathname(): string {
  return cmsInternalPath(usePathname() || '');
}
