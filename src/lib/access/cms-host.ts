import { CMS_ROOT, isSection } from './routes';

const CMS_SUBDOMAIN = 'cms.';

const MAIN_HOSTS: Record<string, string> = {
  'aapkatourism.com': 'aapkatourism.com',
  'www.aapkatourism.com': 'aapkatourism.com',
  localhost: 'localhost',
};

export const CMS_PUBLIC_HOME = '/dashboard';
export const CMS_PUBLIC_LOGIN = '/login';
export const CMS_HOST_SHARED_PATHS = ['/auth/updatepassword'];

export function isCmsHost(host: string): boolean {
  return host.startsWith(CMS_SUBDOMAIN);
}

export function cmsHostFor(host: string): string | null {
  const [name, port] = host.split(':');
  const base = MAIN_HOSTS[name];
  return base ? `${CMS_SUBDOMAIN}${base}${port ? `:${port}` : ''}` : null;
}

export function mainHostFor(host: string): string {
  return isCmsHost(host) ? host.slice(CMS_SUBDOMAIN.length) : host;
}

export function toCmsPublicPath(internal: string): string {
  if (!isSection(internal, CMS_ROOT)) return internal;
  return internal.slice(CMS_ROOT.length) || '/';
}

export function toCmsInternalPath(publicPath: string): string | null {
  if (publicPath === CMS_PUBLIC_LOGIN || isSection(publicPath, CMS_PUBLIC_HOME)) return `${CMS_ROOT}${publicPath}`;
  return null;
}

export function browserOnCmsHost(): boolean {
  return typeof window !== 'undefined' && isCmsHost(window.location.host);
}

export function cmsPublicHref(internal: string): string {
  if (typeof window === 'undefined' || !isSection(internal, CMS_ROOT)) return internal;
  if (isCmsHost(window.location.host)) return toCmsPublicPath(internal);
  const cmsHost = cmsHostFor(window.location.host);
  return cmsHost ? `${window.location.protocol}//${cmsHost}${toCmsPublicPath(internal)}` : internal;
}

export function cmsInternalPath(pathname: string): string {
  if (!browserOnCmsHost() || isSection(pathname, CMS_ROOT)) return pathname;
  return toCmsInternalPath(pathname) ?? pathname;
}

export function mainSiteHref(path: string): string {
  if (!browserOnCmsHost()) return path;
  return `${window.location.protocol}//${mainHostFor(window.location.host)}${path}`;
}
