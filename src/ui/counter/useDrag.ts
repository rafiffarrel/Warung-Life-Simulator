import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

/** Where an item can be dropped; matched against `data-drop` on the element under the finger. */
export type DropZone = 'kresek' | 'trash';

export interface DragGhost<T> {
  readonly payload: T;
  readonly x: number;
  readonly y: number;
}

const MOVE_THRESHOLD = 8;
const LONG_PRESS_MS = 450;

/** Finds the drop zone under a screen point, if any. */
export function dropZoneAt(x: number, y: number): DropZone | null {
  const el = document.elementFromPoint(x, y);
  const zone = el instanceof Element ? el.closest('[data-drop]')?.getAttribute('data-drop') : null;
  return zone === 'kresek' || zone === 'trash' ? zone : null;
}

export interface DragHandlers {
  readonly onPointerDown: (e: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (e: PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: (e: PointerEvent<HTMLElement>) => void;
  readonly onPointerCancel: () => void;
  readonly onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
}

/**
 * Hand-written pointer drag (plan §9): a quick tap, a long press, or a drag
 * with a ghost that drops on whatever `data-drop` zone it is released over.
 * Enter or Space on the focused element counts as a tap.
 */
export function useDrag<T>(callbacks: {
  readonly onTap: (payload: T) => void;
  readonly onLongPress?: (payload: T) => void;
  readonly onDrop: (payload: T, zone: DropZone | null) => void;
}): { ghost: DragGhost<T> | null; bind: (payload: T) => DragHandlers } {
  const [ghost, setGhost] = useState<DragGhost<T> | null>(null);
  const press = useRef<{
    payload: T;
    x: number;
    y: number;
    dragging: boolean;
    longPressed: boolean;
    timer: ReturnType<typeof setTimeout> | null;
  } | null>(null);

  const clear = (): void => {
    const p = press.current;
    if (p?.timer) clearTimeout(p.timer);
    press.current = null;
    setGhost(null);
  };

  const bind = (payload: T): DragHandlers => ({
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const timer = callbacks.onLongPress
        ? setTimeout(() => {
            const p = press.current;
            if (p && !p.dragging) {
              p.longPressed = true;
              callbacks.onLongPress?.(p.payload);
            }
          }, LONG_PRESS_MS)
        : null;
      press.current = {
        payload,
        x: e.clientX,
        y: e.clientY,
        dragging: false,
        longPressed: false,
        timer,
      };
    },
    onPointerMove: (e) => {
      const p = press.current;
      if (!p || p.longPressed) return;
      if (!p.dragging && Math.hypot(e.clientX - p.x, e.clientY - p.y) < MOVE_THRESHOLD) return;
      if (!p.dragging && p.timer) clearTimeout(p.timer);
      p.dragging = true;
      setGhost({ payload: p.payload, x: e.clientX, y: e.clientY });
    },
    onPointerUp: (e) => {
      const p = press.current;
      if (!p) return;
      if (p.dragging) callbacks.onDrop(p.payload, dropZoneAt(e.clientX, e.clientY));
      else if (!p.longPressed) callbacks.onTap(p.payload);
      clear();
    },
    onPointerCancel: clear,
    onKeyDown: (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      callbacks.onTap(payload);
    },
  });

  return { ghost, bind };
}
