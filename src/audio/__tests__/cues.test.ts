import { describe, expect, it } from 'vitest';
import { AUDIO } from '../../config/game';
import { bareState, customer } from '../../sim/__tests__/support/fixtures';
import { emptyDenoms } from '../../sim/money';
import { toast } from '../../sim/events';
import type { GameState } from '../../sim/state';
import { clockCues, rainLevel, soundForAction, soundForEvent, SOUND_EVENTS } from '../cues';

/** Serving one customer at the counter. */
function serving(state: GameState, qris: boolean, onCredit = false): GameState {
  return {
    ...state,
    customers: [customer(7, { phase: 'atCounter', qris })],
    checkout: {
      customerId: 7,
      bag: {},
      change: emptyDenoms(),
      elapsed: 0,
      askedExact: false,
      onCredit,
    },
  };
}

const servedOne = (state: GameState): GameState => ({
  ...state,
  stats: { ...state.stats, today: { ...state.stats.today, served: state.stats.today.served + 1 } },
});

describe('sounds for sim events', () => {
  it('rings the shop bell only for a waiting customer', () => {
    expect(soundForEvent(toast('toast.customerWaiting', 'info'))).toBe('bell');
    expect(soundForEvent(toast('toast.broke', 'info'))).toBeNull();
  });

  it('gives each listened event its sound', () => {
    expect(soundForEvent({ type: 'delivery/arrived', orderId: 1 })).toBe('honk');
    expect(soundForEvent({ type: 'level/up', level: 2 })).toBe('levelUp');
    expect(soundForEvent({ type: 'game/won' })).toBe('levelUp');
    expect(soundForEvent({ type: 'upgrade/bought', upgradeId: 'kipas' })).toBe('success');
    expect(soundForEvent({ type: 'fishing/bite', fish: 'nila' })).toBe('splash');
    expect(soundForEvent({ type: 'weather/changed', weather: 'hujan' })).toBeNull();
    expect(SOUND_EVENTS).toContain('fishing/bite');
  });
});

describe('sounds for player actions', () => {
  const state = bareState();

  it('stays quiet when the sim refused the action', () => {
    expect(soundForAction({ type: 'cat/pet' }, state, state)).toBeNull();
  });

  it('rustles the kresek, clinks coins and meows', () => {
    const changed = { ...state };
    expect(
      soundForAction({ type: 'checkout/bagAdd', itemId: 'telur', qty: 1 }, state, changed),
    ).toBe('kresek');
    expect(soundForAction({ type: 'checkout/changeAdd', denom: 1000 }, state, changed)).toBe(
      'coin',
    );
    expect(soundForAction({ type: 'cat/pet' }, state, changed)).toBe('meow');
    expect(soundForAction({ type: 'player/wake' }, state, changed)).toBeNull();
  });

  it('opens the drawer for cash, beeps for QRIS and only taps for credit', () => {
    const cash = serving(state, false);
    expect(soundForAction({ type: 'checkout/confirm' }, cash, servedOne(cash))).toBe('drawer');
    const qris = serving(state, true);
    expect(soundForAction({ type: 'checkout/confirm' }, qris, servedOne(qris))).toBe('qris');
    const slate = serving(state, false, true);
    expect(soundForAction({ type: 'checkout/confirm' }, slate, servedOne(slate))).toBe('tap');
  });

  it('stays quiet when confirming did not finish a sale', () => {
    const cash = serving(state, false);
    expect(soundForAction({ type: 'checkout/confirm' }, cash, { ...cash })).toBeNull();
    expect(soundForAction({ type: 'checkout/confirm' }, state, servedOne(state))).toBeNull();
  });
});

describe('clock cues', () => {
  it('crows at dawn and beats the bedug at each prayer time', () => {
    expect(clockCues(AUDIO.roosterMinute - 1, AUDIO.roosterMinute)).toEqual(['rooster']);
    for (const minute of AUDIO.prayerMinutes) {
      expect(clockCues(minute - 1, minute)).toEqual(['bedug']);
      expect(clockCues(minute, minute + 1)).toEqual([]);
    }
  });

  it('skips cues when the clock jumps or wraps to a new day', () => {
    const dzuhur = 12 * 60;
    expect(clockCues(dzuhur - 120, dzuhur + 10)).toEqual([]);
    expect(clockCues(23 * 60, 5 * 60)).toEqual([]);
  });

  it('sets the rain loop from the weather', () => {
    expect(rainLevel('cerah')).toBe(0);
    expect(rainLevel('hujanDeras')).toBeGreaterThan(rainLevel('hujan'));
  });
});
