import type { JSX, ReactNode } from 'react';
import { t } from '../../i18n';
import { CloseIcon } from './Icons';

/** A dialog that fills a phone screen and floats as a card on wider screens. */
export function Sheet({
  title,
  onClose,
  onBack,
  children,
  wide = false,
}: {
  readonly title: string;
  readonly onClose: () => void;
  readonly onBack?: () => void;
  readonly children: ReactNode;
  readonly wide?: boolean;
}): JSX.Element {
  return (
    <div
      className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-ink/40 motion-safe:animate-fade-in sm:p-6"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex h-full w-full flex-col overflow-hidden bg-cream shadow-2xl motion-safe:animate-sheet-in sm:h-[min(48rem,100%)] sm:rounded-[1.75rem] sm:border-4 sm:border-ink ${
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md'
        }`}
      >
        <header className="flex items-center gap-2 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="h-11 rounded-full px-3 font-bold text-teal-dark"
            >
              ‹ {t('common.back')}
            </button>
          ) : (
            <span className="w-11" />
          )}
          <h2 className="flex-1 text-center text-lg font-extrabold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-cream-dark"
            aria-label={t('common.close')}
          >
            <CloseIcon />
          </button>
        </header>
        <div className="min-h-0 flex-1">{children}</div>
      </section>
    </div>
  );
}
