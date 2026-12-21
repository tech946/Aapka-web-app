export const CANVAS_NAV_MESSAGE = 'aapka-canvas:navigate';

export interface CanvasNavMessage {
  type: typeof CANVAS_NAV_MESSAGE;
  path: string;
}

export function isCanvasNavMessage(data: unknown): data is CanvasNavMessage {
  return (
    typeof data === 'object' &&
    data !== null &&
    (data as { type?: unknown }).type === CANVAS_NAV_MESSAGE &&
    typeof (data as { path?: unknown }).path === 'string'
  );
}
