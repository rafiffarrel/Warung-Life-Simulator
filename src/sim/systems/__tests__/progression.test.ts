import { describe, expect, it } from 'vitest';
import { PROGRESSION, TUITION } from '../../../config/game';
import { ITEM_LIST } from '../../../content/items';
import { UPGRADES } from '../../../content/upgrades';
import { LANDLORD_SPOT } from '../../../content/village';
import { bareState, withStock } from '../../__tests__/support/fixtures';
import { atTime } from '../../__tests__/support/run';
import { emptyDenoms, walletTotal } from '../../money';
import type { GameState } from '../../state';
import {
  allSemestersPaid,
  atMaxLevel,
  buyKiosk,
  buyUpgrade,
  checkWin,
  levelReady,
  levelUp,
  nearLandlord,
  noteLevelReady,
  upgradePrice,
} from '../progression';
import { addToday } from '../stats';

const SHELF_IDS = ITEM_LIST.filter((i) => i.category !== 'digital' && i.unlockLevel === 1)
  .slice(0, 10)
  .map((i) => i.id);

/** Level 1 with every task done: 40 served, ten goods stocked, reputation 50. */
function ready(): GameState {
  const stocked = withStock(
    { ...atTime(bareState(), 10), reputation: 50 },
    Object.fromEntries(SHELF_IDS.map((id) => [id, 2])),
  );
  return addToday(stocked, { served: 40 });
}

const rich = (state: GameState, savings = 50_000_000): GameState => ({
  ...state,
  wallet: { ...state.wallet, savings },
});

const atLandlord = (state: GameState): GameState => ({
  ...state,
  player: { ...state.player, pos: LANDLORD_SPOT },
});

describe('levels', () => {
  it('is ready once every task of the level is done', () => {
    expect(levelReady(atTime(bareState(), 10))).toBe(false);
    expect(levelReady(ready())).toBe(true);
  });

  it('says so once per level', () => {
    const first = noteLevelReady(ready());
    expect(first.events).toEqual([expect.objectContaining({ key: 'toast.level.ready' })]);
    expect(first.state.progression.readyNoted).toBe(true);
    expect(noteLevelReady(first.state).events).toEqual([]);
    expect(noteLevelReady(atTime(bareState(), 10)).events).toEqual([]);
  });

  it('moves up only when ready, and the next tasks count from then', () => {
    expect(levelUp(atTime(bareState(), 10)).events).toEqual([
      expect.objectContaining({ key: 'toast.level.notReady' }),
    ]);
    const { state, events } = levelUp(noteLevelReady(ready()).state);
    expect(state.progression.level).toBe(2);
    expect(state.progression.readyNoted).toBe(false);
    expect(state.progression.since.base.served).toBe(40);
    expect(events).toEqual([{ type: 'level/up', level: 2 }]);
  });

  it('never offers a level above the top one', () => {
    const top = {
      ...ready(),
      progression: { ...ready().progression, level: PROGRESSION.maxLevel },
    };
    expect(atMaxLevel(top)).toBe(true);
    expect(levelReady(top)).toBe(false);
  });
});

describe('renovations', () => {
  it('applies a resident discount, rounded to Rp 500', () => {
    const state = atTime(bareState(), 10);
    expect(upgradePrice(state, 'kipas')).toBe(UPGRADES.kipas.cost);
    const discounted = {
      ...state,
      progression: { ...state.progression, discounts: { kipas: 15 } },
    };
    expect(upgradePrice(discounted, 'kipas')).toBe(
      Math.round((UPGRADES.kipas.cost * 0.85) / 500) * 500,
    );
  });

  it('refuses what is owned, locked or unaffordable', () => {
    const state = atTime(bareState(), 10);
    const owned = { ...state, progression: { ...state.progression, upgrades: ['rak_1' as const] } };
    expect(buyUpgrade(rich(owned), 'rak_1').events[0]).toMatchObject({
      key: 'toast.upgrade.owned',
    });
    expect(buyUpgrade(rich(state), 'kulkas').events[0]).toMatchObject({
      key: 'toast.upgrade.locked',
      vars: { level: UPGRADES.kulkas.level },
    });
    const broke = { ...state, wallet: { ...state.wallet, savings: 0, drawer: emptyDenoms() } };
    expect(buyUpgrade(broke, 'rak_1').events[0]).toMatchObject({ key: 'toast.broke' });
  });

  it('pays, installs, uses up the discount and books the investment', () => {
    const start = rich(atTime(bareState(), 10), 1_000_000);
    const discounted = {
      ...start,
      progression: { ...start.progression, discounts: { rak_1: 20 } },
    };
    const price = upgradePrice(discounted, 'rak_1');
    const { state, events } = buyUpgrade(discounted, 'rak_1');
    expect(state.progression.upgrades).toContain('rak_1');
    expect(state.progression.discounts.rak_1).toBeUndefined();
    expect(walletTotal(state.wallet)).toBe(walletTotal(discounted.wallet) - price);
    expect(state.stats.today.investment).toBe(price);
    expect(events).toEqual([
      { type: 'upgrade/bought', upgradeId: 'rak_1' },
      expect.objectContaining({ key: 'toast.upgrade.bought' }),
    ]);
  });
});

describe('the kiosk and winning', () => {
  const top = (state: GameState): GameState => ({
    ...state,
    progression: { ...state.progression, level: PROGRESSION.maxLevel },
  });

  it('is sold only at Haji Rohman’s door, at the top level, with rent paid and the money ready', () => {
    const state = rich(atTime(bareState(), 10));
    expect(nearLandlord(state)).toBe(false);
    expect(buyKiosk(top(state)).events[0]).toMatchObject({ key: 'toast.kiosk.far' });
    expect(buyKiosk(atLandlord(state)).events[0]).toMatchObject({ key: 'toast.kiosk.locked' });
    const owing = { ...state, bills: { ...state.bills, rentOwed: 50_000 } };
    expect(buyKiosk(atLandlord(top(owing))).events[0]).toMatchObject({
      key: 'toast.kiosk.rentFirst',
    });
    expect(buyKiosk(atLandlord(top(rich(state, 1_000)))).events[0]).toMatchObject({
      key: 'toast.broke',
    });
  });

  it('ends rent for good; with every semester paid the game is won', () => {
    const start = atLandlord(top(rich(atTime(bareState(), 10))));
    const bought = buyKiosk(start);
    expect(bought.state.progression.kioskOwned).toBe(true);
    expect(bought.state.stats.today.investment).toBe(PROGRESSION.kioskPrice);
    expect(bought.state.won).toBe(false);
    expect(buyKiosk(bought.state).events).toEqual([]);

    const graduated = {
      ...start,
      bills: { ...start.bills, semester: TUITION.semesters + 1 },
    };
    expect(allSemestersPaid(graduated)).toBe(true);
    const won = buyKiosk(graduated);
    expect(won.state.won).toBe(true);
    expect(won.events).toContainEqual({ type: 'game/won' });
    expect(checkWin(won.state).events).toEqual([]);
  });
});
