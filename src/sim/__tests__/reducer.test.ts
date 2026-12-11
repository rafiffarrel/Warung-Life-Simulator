import { describe, expect, it } from 'vitest';
import type { Action } from '../actions';
import { applyAction } from '../reducer';
import { createInitialState } from '../state';
import { atCounter, serving, withStock } from './support/fixtures';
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
