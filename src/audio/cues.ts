/**
 * Which sound goes with what happens in the game. Pure functions, so the
 * mapping is tested without a browser; `useAudio` plays what they return.
 */
import { AUDIO } from '../config/game';
import type { Action } from '../sim/actions';
import type { SimEvent } from '../sim/events';
import type { GameState, Weather } from '../sim/state';
import type { SfxId } from './sfx';

/** Sim events that can make a sound. */
export const SOUND_EVENTS = [
  'toast',
  'delivery/arrived',
  'level/up',
  'upgrade/bought',
  'fishing/bite',
  'game/won',
] as const satisfies readonly SimEvent['type'][];

export function soundForEvent(event: SimEvent): SfxId | null {
  switch (event.type) {
    case 'toast':
      return event.key === 'toast.customerWaiting' ? 'bell' : null;
    case 'delivery/arrived':
      return 'honk';
    case 'level/up':
    case 'game/won':
      return 'levelUp';
    case 'upgrade/bought':
      return 'success';
    case 'fishing/bite':
      return 'splash';
    case 'day/ended':
    case 'weather/changed':
    case 'sale':
    case 'customer/rejected':
    case 'customer/atCounter':
    case 'dialogue':
    case 'npc/said':
      return null;
  }
}

const ACTION_SOUNDS: Readonly<Partial<Record<Action['type'], SfxId>>> = {
  'checkout/bagAdd': 'kresek',
  'checkout/bagRemove': 'kresek',
  'checkout/changeAdd': 'coin',
  'checkout/changeRemove': 'coin',
  'stock/unpack': 'kresek',
  'shop/toggleOpen': 'shutter',
  'market/order': 'tap',
  'money/exchange': 'coin',
  'jar/deposit': 'coin',
  'cat/pet': 'meow',
  'fishing/cast': 'splash',
  'reward/claim': 'success',
  'tuition/pay': 'success',
  'kiosk/buy': 'success',
  'sideJob/finish': 'success',
};

/** The till: a QRIS beep, the cash drawer, or a quiet tap for a sale on the slate. */
function saleSound(before: GameState, after: GameState): SfxId | null {
  const session = before.checkout;
  if (!session || after.stats.today.served <= before.stats.today.served) return null;
  if (session.onCredit) return 'tap';
  const customer = before.customers.find((c) => c.id === session.customerId);
  return customer?.qris ? 'qris' : 'drawer';
}

/** The sound for an action the sim accepted; a refused action changes nothing and stays quiet. */
export function soundForAction(action: Action, before: GameState, after: GameState): SfxId | null {
  if (before === after) return null;
  if (action.type === 'checkout/confirm' || action.type === 'checkout/digitalSend') {
    return saleSound(before, after);
  }
  return ACTION_SOUNDS[action.type] ?? null;
}

/** Longer clock jumps (sleeping, loading a save) skip the cues they pass over. */
const MAX_CUE_JUMP = 30;

const passed = (from: number, to: number, mark: number): boolean => from < mark && mark <= to;

/** The rooster at dawn and the masjid bedug at prayer times (D-12), as the clock passes them. */
export function clockCues(prevMinute: number, minute: number): SfxId[] {
  if (minute < prevMinute || minute - prevMinute > MAX_CUE_JUMP) return [];
  const cues: SfxId[] = [];
  if (passed(prevMinute, minute, AUDIO.roosterMinute)) cues.push('rooster');
  if (AUDIO.prayerMinutes.some((mark) => passed(prevMinute, minute, mark))) cues.push('bedug');
  return cues;
}

/** Rain loop volume for the weather. */
export const rainLevel = (weather: Weather): number => AUDIO.rain[weather];
