'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { cmsHostFor } from '@/lib/access/cms-host';
import { CANVAS_NAV_MESSAGE, type CanvasNavMessage } from '@/lib/canvas-bridge';

function editorOrigin(): string {
  const cmsHost = cmsHostFor(window.location.host);
  return cmsHost ? `${window.location.protocol}//${cmsHost}` : window.location.origin;
}

export function CanvasNavigationBridge() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || window.parent === window) return;
    const message: CanvasNavMessage = { type: CANVAS_NAV_MESSAGE, path: pathname };
    window.parent.postMessage(message, editorOrigin());
  }, [pathname]);

  return null;
}
