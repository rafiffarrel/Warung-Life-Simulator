import type { JSX } from 'react';
import { t } from '../../i18n';
import { walletTotal } from '../../sim/money';
import { calendarOf } from '../../sim/time';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { CoinIcon, PhoneIcon, StarIcon } from '../components/Icons';
import { formatRupiah } from '../format';
import { Clock } from './Clock';
import { NeedsBars } from './NeedsBars';

function MoneyChip(): JSX.Element {
  const money = useGameStore((s) => walletTotal(s.sim.wallet));
  return (
    <p
      className="flex items-center gap-1.5 rounded-2xl bg-cream/90 px-3 py-1 text-sm font-extrabold tabular-nums text-ink shadow-md"
      aria-label={`${t('hud.money')}: ${formatRupiah(money)}`}
    >
      <CoinIcon />
      {formatRupiah(money)}
    </p>
  );
}

function StatusChips(): JSX.Element {
  const reputation = useGameStore((s) => Math.round(s.sim.reputation));
  const open = useGameStore((s) => s.sim.shop.open);
  return (
    <div className="flex items-center gap-2">
      <p
        className="flex items-center gap-1 rounded-2xl bg-cream/90 px-2.5 py-1 text-sm font-extrabold tabular-nums shadow-md"
        aria-label={t('hud.reputation', { value: reputation })}
      >
        <StarIcon />
        {reputation}
      </p>
      <p
        className={`rounded-2xl px-2.5 py-1 text-sm font-extrabold shadow-md ${
          open ? 'bg-paddy text-cream' : 'bg-ink-soft text-cream'
        }`}
      >
        {open ? t('hud.shopOpen') : t('hud.shopClosed')}
      </p>
    </div>
  );
}

/** HUD strip along the top: date and money on the left, clock, reputation and phone on the right. */
export function TopBar(): JSX.Element {
  const day = useGameStore((s) => s.sim.clock.day);
  const boxes = useGameStore((s) => s.sim.boxes.length);
  const openPhone = useUiStore((s) => s.openPhone);
  const date = calendarOf(day);
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex flex-col items-start gap-2">
        <div className="rounded-2xl bg-cream/90 px-3 py-1.5 shadow-md">
          <p className="text-sm font-extrabold text-terracotta-dark">{t('hud.day', { day })}</p>
          <p className="text-sm text-ink-soft">
            {t('hud.date', {
              weekday: t(`calendar.weekday.${date.weekday}`),
              dayOfMonth: date.dayOfMonth,
              month: t(`calendar.month.${date.month}`),
            })}
          </p>
        </div>
        <MoneyChip />
        <NeedsBars />
      </div>
      <div className="flex flex-col items-end gap-2">
        <Clock />
        <StatusChips />
        <button
          type="button"
          onClick={() => openPhone()}
          className="pointer-events-auto relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-cream bg-teal shadow-lg transition-transform active:scale-95"
          aria-label={t('hud.phone')}
          title={t('hud.phone')}
        >
          <PhoneIcon />
          {boxes > 0 && (
            <span
              className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-terracotta px-1 text-xs font-bold text-cream"
              aria-label={t('phone.badgeBoxes')}
            >
              {boxes}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
