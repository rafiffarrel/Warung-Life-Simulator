import type { JSX, ReactNode } from 'react';
import { t } from '../../i18n';

/** A yes/no question over whatever is open, for anything that cannot be undone. */
export function Confirm({
  title,
  children,
  confirmLabel,
  danger = false,
  onConfirm,
  onCancel,
}: {
  readonly title: string;
  readonly children: ReactNode;
  readonly confirmLabel: string;
  readonly danger?: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  return (
    <div
      className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-ink/50 p-6"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-sm animate-pop-in space-y-3 rounded-3xl border-4 border-ink bg-cream p-5 shadow-2xl motion-reduce:animate-none"
      >
        <h2 className="text-lg font-black">{title}</h2>
        <div className="text-sm leading-relaxed text-ink-soft">{children}</div>
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 flex-1 rounded-xl bg-cream-dark px-3 font-bold"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-11 flex-1 rounded-xl px-3 font-extrabold text-cream shadow ${
              danger ? 'bg-terracotta-dark' : 'bg-paddy-dark'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
