export interface StudioPage {
  key: string;
  path: string;
  label: string;
  group: string;
}

export const DEFAULT_PAGE: StudioPage = { key: '/', path: '/', label: 'Home', group: 'Main pages' };

export const PAGE_GROUP_ORDER = ['Main pages', 'Forms & services', 'Policies', 'Packages', 'Marina cruises', 'Limited time deals'];

export const CANVAS_ZOOM = 0.8;

export type BreakpointId = 'desktop' | 'tablet' | 'mobile';

export interface Breakpoint {
  id: BreakpointId;
  label: string;
  short: string;
  width: number;
}

export const BREAKPOINTS: Breakpoint[] = [
  { id: 'desktop', label: 'Desktop · 1280px', short: 'Desktop', width: 1280 },
  { id: 'tablet', label: 'Tablet · 768px', short: 'Tablet', width: 768 },
  { id: 'mobile', label: 'Mobile · 375px', short: 'Mobile', width: 375 },
];
