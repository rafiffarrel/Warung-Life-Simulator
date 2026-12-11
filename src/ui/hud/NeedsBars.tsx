import type { JSX } from 'react';
import { NEEDS } from '../../config/game';
import { NEED_IDS, type NeedId } from '../../content/food';
import { t } from '../../i18n';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { BowlIcon } from '../components/Icons';

const BAR_TINT: Readonly<Record<NeedId, string>> = {
  energi: 'bg-[#e8a92a]',
  lapar: 'bg-terracotta',
  haus: 'bg-teal-light',
};

function NeedBar({ id }: { readonly id: NeedId }): JSX.Element {
  const value = useGameStore((s) => Math.round(s.sim.player.needs[id]));
  const low = value < NEEDS.low;
  const label = t(`hud.needs.${id}`);
  return (
    <div
      className="flex items-center gap-1.5"
      role="meter"
      aria-label={t('hud.needValue', { need: label, value })}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <span
        className={`w-12 text-[11px] font-bold min-[400px]:w-14 ${low ? 'text-terracotta-dark' : 'text-ink-soft'}`}
      >
        {label}
      </span>
      <span className="h-2 w-14 overflow-hidden rounded-full bg-cream-dark min-[400px]:w-20">
        <span
          className={`block h-full rounded-full ${low ? 'bg-terracotta-dark motion-safe:animate-pulse' : BAR_TINT[id]}`}
          style={{ width: `${value}%` }}
        />
      </span>
    </div>
  );
}

/** Energi, Kenyang and Segar under the money chip, with a button to eat from the shelf. */
export function NeedsBars(): JSX.Element {
  const openFood = useUiStore((s) => s.openFood);
  const free = useGameStore((s) => s.sim.player.activity !== 'resting');
  return (
    <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-cream/90 px-2.5 py-1.5 shadow-md">
      <div className="space-y-0.5">
        {NEED_IDS.map((id) => (
          <NeedBar key={id} id={id} />
        ))}
      </div>
      {free && (
        <button
          type="button"
          onClick={openFood}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm transition-transform active:scale-95"
          aria-label={t('hud.food')}
          title={t('hud.food')}
        >
          <BowlIcon />
        </button>
      )}
    </div>
  );
}
