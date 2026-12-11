import { PROGRESSION, TUITION } from '../../config/game';
import { levelDef } from '../../content/levels';
import { UPGRADES, type UpgradeId } from '../../content/upgrades';
import { LANDLORD_SPOT } from '../../content/village';
import { refuse, toast, type SimResult } from '../events';
import { pay, roundTo, type Rupiah } from '../money';
import type { GameState } from '../state';
import { owns } from './modifiers';
import { addToday } from './stats';
import { sinceNow, taskProgress, totals } from './tasks';

/** Upgrade prices after a side-story discount are rounded to this. */
const PRICE_ROUNDING = 500;
/** How close to Haji Rohman's door counts as being there, in metres. */
const LANDLORD_REACH = 2.6;

export const atMaxLevel = (state: GameState): boolean =>
  state.progression.level >= PROGRESSION.maxLevel;

/** True when every task of the current level is done (never at the top level). */
export function levelReady(state: GameState): boolean {
  if (atMaxLevel(state)) return false;
  const now = totals(state);
  const { since } = state.progression;
  return levelDef(state.progression.level).tasks.every(
    (task) => taskProgress(state, task, since, now).done,
  );
}

/** Tells the player once per level that they can move up. */
export function noteLevelReady(state: GameState): SimResult {
  if (state.progression.readyNoted || !levelReady(state)) return { state, events: [] };
  return {
    state: { ...state, progression: { ...state.progression, readyNoted: true } },
    events: [toast('toast.level.ready', 'good')],
  };
}

/** "Naik level": the next level's tasks count from now. */
export function levelUp(state: GameState): SimResult {
  if (!levelReady(state)) return refuse(state, 'toast.level.notReady');
  const level = state.progression.level + 1;
  return {
    state: {
      ...state,
      progression: { ...state.progression, level, since: sinceNow(state), readyNoted: false },
    },
    events: [{ type: 'level/up', level }],
  };
}

/** What an upgrade costs now, after any discount a resident gave. */
export function upgradePrice(state: GameState, id: UpgradeId): Rupiah {
  const pct = state.progression.discounts[id] ?? 0;
  return roundTo((UPGRADES[id].cost * (100 - pct)) / 100, PRICE_ROUNDING);
}

/** Buys and installs an upgrade from the Renovasi app (paid from savings, then the drawer). */
export function buyUpgrade(state: GameState, id: UpgradeId): SimResult {
  if (owns(state, id)) return refuse(state, 'toast.upgrade.owned');
  if (state.progression.level < UPGRADES[id].level) {
    return refuse(state, 'toast.upgrade.locked', { level: UPGRADES[id].level });
  }
  const price = upgradePrice(state, id);
  const paid = pay(state.wallet, price);
  if (!paid) return refuse(state, 'toast.broke');
  const discounts = { ...state.progression.discounts };
  delete discounts[id];
  const next = addToday(
    {
      ...state,
      wallet: { ...state.wallet, ...paid },
      progression: {
        ...state.progression,
        upgrades: [...state.progression.upgrades, id],
        discounts,
      },
    },
    { investment: price },
  );
  return {
    state: next,
    events: [
      { type: 'upgrade/bought', upgradeId: id },
      toast('toast.upgrade.bought', 'good', { upgradeId: id }),
    ],
  };
}

export function nearLandlord(state: GameState): boolean {
  const { pos } = state.player;
  return Math.hypot(pos.x - LANDLORD_SPOT.x, pos.z - LANDLORD_SPOT.z) <= LANDLORD_REACH;
}

export const allSemestersPaid = (state: GameState): boolean =>
  state.bills.semester > TUITION.semesters;

/** All eight semesters paid and the kiosk owned (D-24); the game carries on afterwards. */
export function checkWin(state: GameState): SimResult {
  if (state.won || !allSemestersPaid(state) || !state.progression.kioskOwned) {
    return { state, events: [] };
  }
  return { state: { ...state, won: true }, events: [{ type: 'game/won' }] };
}

/** Buys the warung building from Haji Rohman; no more rent after this. */
export function buyKiosk(state: GameState): SimResult {
  if (state.progression.kioskOwned) return { state, events: [] };
  if (!nearLandlord(state)) return refuse(state, 'toast.kiosk.far');
  if (!atMaxLevel(state)) return refuse(state, 'toast.kiosk.locked');
  if (state.bills.rentOwed > 0) return refuse(state, 'toast.kiosk.rentFirst');
  const paid = pay(state.wallet, PROGRESSION.kioskPrice);
  if (!paid) return refuse(state, 'toast.broke');
  const bought = addToday(
    {
      ...state,
      wallet: { ...state.wallet, ...paid },
      progression: { ...state.progression, kioskOwned: true },
      bills: { ...state.bills, rentLate: 0 },
    },
    { investment: PROGRESSION.kioskPrice },
  );
  const won = checkWin(bought);
  return { state: won.state, events: [toast('toast.kiosk.bought', 'good'), ...won.events] };
}
