import { PERMISSIONS, hasAnyPermission, hasPermission, type Permission } from './permissions';

export type AccessArea = 'dashboard' | 'cms';

export const DASHBOARD_HOME = '/dashboard';
export const DASHBOARD_LOGIN = '/auth/login';
export const CMS_ROOT = '/cms';
export const CMS_HOME = '/cms/dashboard';
export const CMS_LOGIN = '/cms/login';
export const NO_DASHBOARD_ACCESS_PATH = '/';

export const LEGACY_CMS_PATHS = ['/dashboard/blogs', '/dashboard/seo', '/cms/dashboard/blogs', '/cms/dashboard/seo'];

export const AREA_HOME: Record<AccessArea, string> = { dashboard: DASHBOARD_HOME, cms: CMS_HOME };
export const AREA_LOGIN: Record<AccessArea, string> = { dashboard: DASHBOARD_LOGIN, cms: CMS_LOGIN };

const CMS_PERMISSIONS: Permission[] = [PERMISSIONS.BLOG_READ, PERMISSIONS.CMS_READ];

export function isSection(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isLegacyCmsPath(pathname: string): boolean {
  return LEGACY_CMS_PATHS.some((prefix) => isSection(pathname, prefix));
}

export function areaForPath(pathname: string): AccessArea | null {
  if (isSection(pathname, DASHBOARD_HOME)) return 'dashboard';
  if (isSection(pathname, CMS_ROOT) && pathname !== CMS_LOGIN) return 'cms';
  return null;
}

export function canUseArea(granted: readonly Permission[], area: AccessArea): boolean {
  if (area === 'dashboard') return hasPermission(granted, PERMISSIONS.ALL);
  return hasAnyPermission(granted, CMS_PERMISSIONS);
}

export function canAccessPath(granted: readonly Permission[], pathname: string): boolean {
  const area = areaForPath(pathname);
  return area ? canUseArea(granted, area) : true;
}

export function landingPathFor(granted: readonly Permission[], area: AccessArea = 'dashboard'): string {
  if (area === 'dashboard' && canUseArea(granted, 'dashboard')) return DASHBOARD_HOME;
  return canUseArea(granted, 'cms') ? CMS_HOME : NO_DASHBOARD_ACCESS_PATH;
}
