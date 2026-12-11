import { useEffect, useState, type JSX } from 'react';
import { UI } from '../../config/game';
import { t } from '../../i18n';
import type { SimEvent } from '../../sim/events';
import { simEvents } from '../../store/gameStore';
import { formatToastVars } from '../format';

type ToastEvent = Extract<SimEvent, { type: 'toast' }>;

interface ShownToast {
  readonly id: number;
  readonly text: string;
  readonly tone: ToastEvent['tone'];
  /** How many times this same message arrived while it was showing. */
  readonly count: number;
}

const TONE_CLASS: Record<ToastEvent['tone'], string> = {
  info: 'bg-cream text-ink',
  good: 'bg-paddy-light text-ink',
  warn: 'bg-terracotta-light text-ink',
};

/**
 * Short messages from the sim, stacked top-centre, each fading after a few seconds.
 * A message that is already showing is moved to the bottom with a count instead of stacking.
 */
export function Toasts(): JSX.Element {
  const [toasts, setToasts] = useState<readonly ShownToast[]>([]);

  useEffect(() => {
    let nextId = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const off = simEvents.on('toast', (event) => {
      nextId += 1;
      const id = nextId;
      const text = t(event.key, formatToastVars(event.vars));
      setToasts((list) => {
        const same = list.find((toast) => toast.text === text);
        const rest = list.filter((toast) => toast !== same);
        const shown = { id, text, tone: event.tone, count: (same?.count ?? 0) + 1 };
        return [...rest, shown].slice(-UI.maxToasts);
      });
      const timer = setTimeout(() => {
        timers.delete(timer);
        setToasts((list) => list.filter((toast) => toast.id !== id));
      }, UI.toastMs);
      timers.add(timer);
    });
    return () => {
      off();
      for (const timer of timers) clearTimeout(timer);
    };
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-20 flex flex-col items-center gap-2 px-4"
      role="status"
      aria-live="polite"
    >
      {toasts.map(({ id, text, tone, count }) => (
        <p
          key={id}
          className={`max-w-sm rounded-2xl px-4 py-2 text-center text-sm font-semibold shadow-lg motion-safe:animate-toast-in ${TONE_CLASS[tone]}`}
        >
          {text}
          {count > 1 && <span className="ml-1.5 font-extrabold">×{count}</span>}
        </p>
      ))}
    </div>
  );
}
