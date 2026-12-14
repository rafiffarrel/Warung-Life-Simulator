import type { JSX } from 'react';
import { t } from '../../i18n';
import { walletTotal } from '../../sim/money';
import { calendarOf } from '../../sim/time';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { CoinIcon, PauseIcon, PhoneIcon, StarIcon } from '../components/Icons';
import { formatRupiah } from '../format';
import { useCountUp } from '../juice/useCountUp';
import { unreadCount } from '../phone/Phone';
import { Clock } from './Clock';
import { EventChips } from './EventBanner';
import { NeedsBars } from './NeedsBars';
import { TutorialCard } from './TutorialCard';

const ROLL_TINT = { up: 'text-teal-dark', down: 'text-terracotta-dark' } as const;

/** Money rolls to each new amount with a little bump, tinted by which way it went. */
function MoneyChip(): JSX.Element {
  const money = useGameStore((s) => walletTotal(s.sim.wallet));
  const { shown, rolling, id } = useCountUp(money);
  return (
    <p
      key={id}
      className={`flex items-center gap-1.5 rounded-2xl bg-cream/90 px-3 py-1 text-sm font-extrabold tabular-nums shadow-md ${
        id > 0 ? 'motion-safe:animate-bump' : ''
      } ${rolling ? ROLL_TINT[rolling] : 'text-ink'}`}
      aria-label={`${t('hud.money')}: ${formatRupiah(money)}`}
    >
      <CoinIcon />
      {formatRupiah(shown)}
    </p>
  );
}

function LevelChip(): JSX.Element {
  const level = useGameStore((s) => s.sim.progression.level);
  const ready = useGameStore((s) => s.sim.progression.readyNoted);
  const openSheet = useUiStore((s) => s.openSheet);
  // The button is a full 44 px tall for thumbs; the chip inside stays small for the HUD.
  return (
    <button
      type="button"
      onClick={() => openSheet('level')}
      className="group pointer-events-auto -my-1.5 flex min-h-11 items-center"
      aria-label={`${t('level.chipLabel', { level })}${ready ? ` ${t('level.ready')}` : ''}`}
    >
      <span className="relative min-h-8 whitespace-nowrap rounded-2xl border-2 border-cream bg-terracotta px-2.5 py-0.5 text-sm font-extrabold text-cream shadow-md transition-transform group-active:scale-95">
        {t('level.chip', { level })}
        {ready && (
          <span
            aria-hidden
            className="absolute -right-1 -top-1 h-3.5 w-3.5 animate-pulse rounded-full border-2 border-cream bg-sun"
          />
        )}
      </span>
    </button>
  );
}

function StatusChips(): JSX.Element {
  const reputation = useGameStore((s) => Math.round(s.sim.reputation));
  const open = useGameStore((s) => s.sim.shop.open);
  // Stacked on narrow phones so the right-hand column stays slim.
  return (
    <div className="flex flex-col items-end gap-2 min-[400px]:flex-row min-[400px]:items-center">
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
  const unread = useGameStore((s) => unreadCount(s.sim));
  const openPhone = useUiStore((s) => s.openPhone);
  const openPause = useUiStore((s) => s.openPause);
  const date = calendarOf(day);
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 flex select-none items-start justify-between gap-2 px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] max-[359px]:px-2">
      <div className="flex flex-col items-start gap-2">
        {/* On short screens (phones held sideways) the date and money share a row. */}
        <div className="flex flex-col items-start gap-2 [@media(max-height:420px)]:flex-row [@media(max-height:420px)]:items-center">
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
          <div className="flex items-center gap-2">
            <MoneyChip />
            <LevelChip />
          </div>
        </div>
        <NeedsBars />
        <TutorialCard />
      </div>
      <div className="flex flex-col items-end gap-2">
        <Clock />
        <StatusChips />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openPause}
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-cream bg-ink-soft shadow-md transition-transform active:scale-95"
            aria-label={t('pause.button')}
            title={t('pause.button')}
          >
            <PauseIcon />
          </button>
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
            {unread > 0 && (
              <span
                className="absolute -left-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-sun px-1 text-xs font-bold text-ink"
                aria-label={t('phone.badgeUnread', { n: unread })}
              >
                {unread}
              </span>
            )}
          </button>
        </div>
        <EventChips />
      </div>
    </header>
  );
}
