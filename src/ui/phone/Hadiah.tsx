import { useState, type JSX } from 'react';
import { DAILY_REWARD } from '../../config/game';
import { rewardForDay } from '../../content/rewards';
import { t } from '../../i18n';
import { nextRewardDay } from '../../sim/systems/dailyReward';
import type { RewardsState } from '../../sim/state';
import { useGameStore } from '../../store/gameStore';
import { GiftIcon } from '../components/Icons';
import { formatRupiah, localDateString } from '../format';

/** Days already ticked off on the calendar, as it would show today. */
export function claimedDays(rewards: RewardsState, today: string): number {
  const next = nextRewardDay(rewards, today);
  return next === null ? rewards.streak : next - 1;
}

/** Today's real date; read once when the app opens. */
const useToday = (): string => useState(() => localDateString(new Date()))[0];

/** Whether today's check-in is still waiting (for the phone badge). */
export function useRewardWaiting(): boolean {
  const today = useToday();
  return useGameStore((s) => nextRewardDay(s.sim.rewards, today) !== null);
}

/** The daily check-in calendar: 30 days of small rewards and a sarung at the end. */
export function Hadiah(): JSX.Element {
  const today = useToday();
  const rewards = useGameStore((s) => s.sim.rewards);
  const cosmetics = useGameStore((s) => s.sim.player.cosmetics);
  const outfit = useGameStore((s) => s.sim.player.outfit);
  const dispatch = useGameStore((s) => s.dispatch);
  const next = nextRewardDay(rewards, today);
  const done = claimedDays(rewards, today);
  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto px-3 pb-4">
      <p className="text-sm text-ink-soft">{t('hadiah.intro')}</p>
      <p className="font-bold">{t('hadiah.streak', { n: done })}</p>
      <ol className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: DAILY_REWARD.trackDays }, (_, i) => {
          const n = i + 1;
          const reward = rewardForDay(n);
          const claimed = n <= done;
          const isNext = n === next;
          const big = reward.cosmetic !== null || reward.amount > DAILY_REWARD.daily;
          return (
            <li
              key={n}
              className={`flex flex-col items-center rounded-xl p-1 text-center text-[10px] font-bold leading-tight ${
                claimed
                  ? 'bg-paddy-light text-ink'
                  : isNext
                    ? 'border-2 border-terracotta bg-white'
                    : big
                      ? 'bg-sun/40'
                      : 'bg-white'
              }`}
            >
              <span>{t('hadiah.day', { n })}</span>
              {reward.cosmetic ? (
                <GiftIcon size={20} />
              ) : (
                <span className="tabular-nums">
                  {formatRupiah(reward.amount).replace('Rp ', '')}
                </span>
              )}
              {claimed && <span aria-label={t('hadiah.claimed')}>✓</span>}
            </li>
          );
        })}
      </ol>
      {next === null ? (
        <p className="rounded-xl bg-paddy-light p-2 text-center text-sm font-bold">
          {t('hadiah.claimed')}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => dispatch({ type: 'reward/claim', realDate: today })}
          className="min-h-12 rounded-2xl bg-terracotta text-lg font-extrabold text-cream shadow-md active:scale-95"
        >
          {t('hadiah.claim')} · {formatRupiah(rewardForDay(next).amount)}
        </button>
      )}
      <p className="text-xs text-ink-soft">{t('hadiah.missed')}</p>
      {cosmetics.map((id) => {
        const item = t(`hadiah.cosmetics.${id}`);
        const worn = outfit === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => dispatch({ type: 'player/outfit', outfit: worn ? null : id })}
            className="min-h-11 rounded-2xl bg-teal font-bold text-cream shadow-md"
          >
            {worn ? t('hadiah.takeOff', { item }) : t('hadiah.wear', { item })}
          </button>
        );
      })}
    </div>
  );
}
