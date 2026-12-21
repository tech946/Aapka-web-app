'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { BREAKPOINTS, CANVAS_ZOOM, DEFAULT_PAGE, type Breakpoint, type StudioPage } from './studio-data';

export type SidebarView = 'pages' | 'page';
export type SidebarTab = 'pages' | 'blogs';

export const NEW_POST = 'new';

interface SelectOptions {
  fromCanvas?: boolean;
}

interface StudioState {
  page: StudioPage;
  canvasPath: string;
  selectPage: (page: StudioPage, options?: SelectOptions) => void;
  sidebar: SidebarView;
  showPagesList: () => void;
  postId: string | null;
  openPost: (id: string) => void;
  closePost: () => void;
  breakpoint: Breakpoint;
  setBreakpoint: (breakpoint: Breakpoint) => void;
  canvasScale: number;
  setCanvasScale: (scale: number) => void;
  sidebarTab: SidebarTab;
  setSidebarTab: (tab: SidebarTab) => void;
}

const StudioContext = createContext<StudioState | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<StudioPage>(DEFAULT_PAGE);
  const [canvasPath, setCanvasPath] = useState(DEFAULT_PAGE.path);
  const [sidebar, setSidebar] = useState<SidebarView>('page');
  const [postId, setPostId] = useState<string | null>(null);
  const [breakpoint, setBreakpoint] = useState<Breakpoint>(BREAKPOINTS[0]);
  const [canvasScale, setCanvasScale] = useState(CANVAS_ZOOM);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('pages');

  const selectPage = useCallback((next: StudioPage, options?: SelectOptions) => {
    setPage(next);
    if (!options?.fromCanvas) setCanvasPath(next.path);
    setSidebar('page');
    setPostId(null);
  }, []);

  const showPagesList = useCallback(() => setSidebar('pages'), []);

  const openPost = useCallback((id: string) => setPostId(id), []);

  const closePost = useCallback(() => setPostId(null), []);

  const value = useMemo(
    () => ({
      page,
      canvasPath,
      selectPage,
      sidebar,
      showPagesList,
      postId,
      openPost,
      closePost,
      breakpoint,
      setBreakpoint,
      canvasScale,
      setCanvasScale,
      sidebarTab,
      setSidebarTab,
    }),
    [page, canvasPath, selectPage, sidebar, showPagesList, postId, openPost, closePost, breakpoint, canvasScale, sidebarTab]
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioState {
  const state = useContext(StudioContext);
  if (!state) throw new Error('useStudio must be used inside StudioProvider');
  return state;
}
