'use client';

import { useEffect, useRef, useState } from 'react';
import { mainSiteHref } from '@/lib/access';
import { isCanvasNavMessage } from '@/lib/canvas-bridge';
import { useSeoCatalog } from '@/features/seo/hooks';
import { resolveStudioPage } from './resolve-page';
import { CanvasPageSkeleton } from './Skeletons';
import { useStudio } from './StudioProvider';
import { CANVAS_ZOOM } from './studio-data';

export function StudioCanvas() {
  const { page, canvasPath, selectPage, breakpoint, setCanvasScale } = useStudio();
  const { data: catalog } = useSeoCatalog();
  const canvasRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [available, setAvailable] = useState(0);
  const [loading, setLoading] = useState(true);

  const fit = available > 0 ? available / breakpoint.width : CANVAS_ZOOM;
  const scale = breakpoint.id === 'desktop' ? fit : Math.min(CANVAS_ZOOM, fit);

  useEffect(() => {
    setLoading(true);
  }, [canvasPath]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setCanvasScale(scale);
  }, [scale, setCanvasScale]);

  useEffect(() => {
    const siteOrigin = new URL(mainSiteHref('/'), window.location.href).origin;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== siteOrigin || event.source !== frameRef.current?.contentWindow) return;
      if (!isCanvasNavMessage(event.data)) return;
      const next = resolveStudioPage(event.data.path, catalog?.items ?? []);
      if (next.path !== page.path || next.key !== page.key) selectPage(next, { fromCanvas: true });
      setLoading(false);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [catalog, page.path, page.key, selectPage]);

  return (
    <div className='cms-studio__canvas' ref={canvasRef}>
      <div className='cms-studio__frame' style={{ width: `${Math.floor(breakpoint.width * scale)}px` }}>
        <iframe
          ref={frameRef}
          key={canvasPath}
          src={mainSiteHref(canvasPath)}
          title={`${page.label} preview`}
          onLoad={() => setLoading(false)}
          style={{ width: `${breakpoint.width}px`, height: `${100 / scale}%`, transform: `scale(${scale})` }}
        />
        {loading && (
          <div className='cms-studio__frame-loading' aria-label={`Loading ${page.label}`}>
            <CanvasPageSkeleton />
          </div>
        )}
      </div>
    </div>
  );
}
