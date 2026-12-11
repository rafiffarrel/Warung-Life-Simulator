import { useEffect, useState, type JSX } from 'react';
import { UI } from '../../config/game';
import { t } from '../../i18n';
import type { SimEvent } from '../../sim/events';
import { simEvents } from '../../store/gameStore';

type ToastEvent = Extract<SimEvent, { type: 'toast' }>;

interface ShownToast {
  readonly id: number;
  readonly event: ToastEvent;
}

const TONE_CLASS: Record<ToastEvent['tone'], string> = {
  info: 'bg-cream text-ink',
  good: 'bg-paddy-light text-ink',
  warn: 'bg-terracotta-light text-ink',
};

/** Short messages from the sim, stacked top-centre, each fading after a few seconds. */
export function Toasts(): JSX.Element {
  const [toasts, setToasts] = useState<readonly ShownToast[]>([]);

  useEffect(() => {
    let nextId = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const off = simEvents.on('toast', (event) => {
      nextId += 1;
      const id = nextId;
      setToasts((list) => [...list, { id, event }].slice(-UI.maxToasts));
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
      {toasts.map(({ id, event }) => (
        <p
          key={id}
          className={`max-w-sm rounded-2xl px-4 py-2 text-center text-sm font-semibold shadow-lg ${TONE_CLASS[event.tone]}`}
        >
          {t(event.key)}
        </p>
      ))}
    </div>
  );
}
