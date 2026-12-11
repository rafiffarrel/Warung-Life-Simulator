import { describe, expect, it } from 'vitest';
import { COUNTER_SPOT } from '../../content/village';
import type { Action } from '../actions';
import { applyAction } from '../reducer';
import { createInitialState, type GameState } from '../state';
import { writeDebt } from '../systems/debt';
import { atCounter, residentsAway, serving, withStock } from './support/fixtures';
import { atTime } from './support/run';

describe('applyAction', () => {
  it('routes player/sleep to the day-end system', () => {
    const late = atTime(createInitialState(5), 21);
    const { state } = applyAction(late, { type: 'player/sleep' });
    expect(state.clock.day).toBe(2);
  });

  it('leaves the state untouched for an invalid sleep', () => {
    const morning = createInitialState(5);
    expect(applyAction(morning, { type: 'player/sleep' }).state).toBe(morning);
  });

  it('routes every shop and counter action to its system', () => {
    const scene = withStock(
      atCounter(serving(createInitialState(5)), [{ itemId: 'garam', qty: 1, price: 3_000 }], {
        2000: 1,
        1000: 1,
      }),
      { garam: 4 },
    );
    const started = applyAction(scene, { type: 'counter/leave' }).state;
    const back = applyAction(started, { type: 'counter/enter' }).state;
    const script: readonly [Action, (s: typeof scene) => unknown, unknown][] = [
      [{ type: 'shop/toggleOpen' }, (s) => s.shop.open, true],
      [{ type: 'shop/setPrice', itemId: 'garam', price: 3_500 }, (s) => s.shop.prices.garam, 3_500],
      [{ type: 'checkout/bagAdd', itemId: 'garam', qty: 2 }, (s) => s.checkout?.bag.garam, 2],
      [{ type: 'checkout/bagRemove', itemId: 'garam', qty: 1 }, (s) => s.checkout?.bag.garam, 1],
      [{ type: 'checkout/changeAdd', denom: 500 }, (s) => s.checkout?.change[500], 1],
      [{ type: 'checkout/changeRemove', denom: 500 }, (s) => s.checkout?.change[500], 0],
      [{ type: 'checkout/askExact' }, (s) => s.checkout?.askedExact, true],
      [{ type: 'checkout/confirm' }, (s) => s.stats.today.served, 1],
      [{ type: 'counter/leave' }, (s) => s.player.activity, 'free'],
      [{ type: 'stock/unpack' }, (s) => s.boxes.length, 0],
      [
        { type: 'market/order', lines: [{ itemId: 'garam', qty: 1 }], method: 'kurir' },
        (s) => s.orders.length,
        1,
      ],
      [{ type: 'money/exchange', at: 'tetangga' }, (s) => s.wallet.exchangeUsedDay, 1],
    ];
    let state = back;
    for (const [action, read, expected] of script) {
      state = applyAction(state, action).state;
      expect(read(state), action.type).toEqual(expected);
    }
  });
});

describe('applyAction in the village', () => {
  /** Noon at the warung, Dede outside next to Pak Darmo with two debts on the slate. */
  const scene = (): GameState => {
    const base = withStock(atTime(createInitialState(5), 12), { roti: 3, kopi_sachet: 3 });
    const lines = [{ itemId: 'roti' as const, qty: 1 }];
    const owed = writeDebt(writeDebt(base, 'dede', lines, 5_000), 'dede', lines, 3_000);
    const dede = { ...owed.npcs.dede, indoors: false, shopping: false, pos: COUNTER_SPOT };
    return {
      ...owed,
      npcs: { ...owed.npcs, dede },
      cat: { ...owed.cat, pos: COUNTER_SPOT },
      player: { ...owed.player, pos: COUNTER_SPOT, needs: { energi: 50, lapar: 50, haus: 50 } },
    };
  };

  it('routes needs, cat, talk, gift and debt actions to their systems', () => {
    const start = scene();
    const debtId = start.debts[0]?.id ?? -1;
    const script: readonly [Action, (s: GameState) => unknown, unknown][] = [
      [{ type: 'player/eat', itemId: 'roti' }, (s) => s.stats.today.ownUse > 0, true],
      [{ type: 'player/buyMeal' }, (s) => s.stats.today.personal, 12_000],
      [{ type: 'cat/pet' }, (s) => s.cat.pettedDay, 1],
      [{ type: 'npc/talk', npcId: 'dede' }, (s) => s.npcs.dede.lastTalkDay, 1],
      [
        { type: 'npc/gift', npcId: 'dede', itemId: 'kopi_sachet' },
        (s) => s.npcs.dede.lastGiftDay,
        1,
      ],
      [{ type: 'debt/forgive', debtId }, (s) => s.npcs.dede.forgiven, 5_000],
      [{ type: 'debt/collect', npcId: 'dede', tone: 'halus' }, (s) => s.npcs.dede.lastAskDay, 1],
      [{ type: 'shop/sweep' }, (s) => s.shop.dust, 0],
      [{ type: 'player/rest' }, (s) => s.player.activity, 'resting'],
      [{ type: 'player/wake' }, (s) => s.player.activity, 'free'],
    ];
    let state = { ...start, shop: { ...start.shop, dust: 30 } };
    for (const [action, read, expected] of script) {
      state = applyAction(state, action).state;
      expect(read(state), action.type).toEqual(expected);
    }
  });

  it('routes a chosen reply and a credit answer', () => {
    const start = scene();
    const asked = {
      ...start,
      npcs: { ...start.npcs, dede: { ...start.npcs.dede, openNode: 'dede.ask' } },
    };
    const replied = applyAction(asked, { type: 'npc/choose', npcId: 'dede', choice: 0 });
    expect(replied.state.npcs.dede.openNode).toBeNull();
    expect(replied.events[0]).toMatchObject({ type: 'npc/said', npcId: 'dede' });

    const counter = atCounter(
      serving(residentsAway(start)),
      [{ itemId: 'roti', qty: 1, price: 5_000 }],
      {},
      {
        npcId: 'dede',
        wantsCredit: true,
        tender: null,
      },
    );
    const entered = applyAction(counter, { type: 'counter/enter' }).state;
    const credit = applyAction(entered, { type: 'checkout/credit', accept: true });
    expect(credit.state.checkout?.onCredit).toBe(true);
  });
});
