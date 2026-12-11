/** The daily check-in's state as the phone shows it, kept apart from the lazily loaded Hadiah app. */
import { useState } from 'react';
import { nextRewardDay } from '../../sim/systems/dailyReward';
import type { RewardsState } from '../../sim/state';
import { useGameStore } from '../../store/gameStore';
import { localDateString } from '../format';

/** Days already ticked off on the calendar, as it would show today. */
export function claimedDays(rewards: RewardsState, today: string): number {
  const next = nextRewardDay(rewards, today);
  return next === null ? rewards.streak : next - 1;
}

/** Today's real date; read once when the app opens. */
export const useToday = (): string => useState(() => localDateString(new Date()))[0];

/** Whether today's check-in is still waiting (for the phone badge). */
export function useRewardWaiting(): boolean {
  const today = useToday();
  return useGameStore((s) => nextRewardDay(s.sim.rewards, today) !== null);
}
