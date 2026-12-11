import type { JSX } from 'react';
import { t } from '../../i18n';
import { useUiStore } from '../../store/uiStore';
import { INTERACTION_LABEL, interactableById } from '../../world/interactables';
import { interact } from '../interact';

/** Big round context button, shown only while Pak Darmo stands next to something usable. */
export function ActionButton(): JSX.Element | null {
  const focus = useUiStore((s) => s.focus);
  const target = focus ? interactableById(focus) : null;
  if (!target) return null;
  return (
    <button
      type="button"
      onClick={interact}
      className="pointer-events-auto absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-6 flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-cream bg-terracotta text-lg font-extrabold text-cream shadow-xl transition-transform active:scale-95"
    >
      <span>{t(INTERACTION_LABEL[target.kind])}</span>
      <span className="hidden text-xs font-semibold opacity-80 [@media(pointer:fine)]:inline">
        {t('controls.interactHint')}
      </span>
    </button>
  );
}
