import { describe, expect, it } from 'vitest';
import { DELIVERY } from '../../../config/game';
import { ITEMS } from '../../../content/items';
import { COURIER_ROUTE } from '../../../content/village';
import type { SimEvent } from '../../events';
import { createInitialState, type GameState } from '../../state';
import { atTime } from '../../__tests__/support/run';
import { boxFor, flushCourier, updateDelivery } from '../delivery';
import { moveToward } from '../movement';
import { placeOrder } from '../market';

const DT = 0.1;

function ordered(): GameState {
  return placeOrder(atTime(createInitialState(3), 9), [{ itemId: 'kopi_sachet', qty: 2 }], 'ojek')
    .state;
}

/** Runs the delivery system until `done` holds, advancing the clock a minute per call at first. */
function runUntil(
  start: GameState,
  done: (s: GameState) => boolean,
): {
  state: GameState;
  events: SimEvent[];
  steps: number;
} {
  let state = start;
  const events: SimEvent[] = [];
  for (let steps = 0; steps < 10_000; steps += 1) {
    if (done(state)) return { state, events, steps };
    const result = updateDelivery(
      { ...state, clock: { ...state.clock, t: state.clock.t + 6 } },
      DT,
    );
    state = result.state;
    events.push(...result.events);
  }
  throw new Error('delivery never finished');
}

describe('moveToward', () => {
  it('moves by the given distance or lands on the target', () => {
    expect(moveToward({ x: 0, z: 0 }, { x: 10, z: 0 }, 3)).toEqual({
      pos: { x: 3, z: 0 },
      arrived: false,
    });
    const target = { x: 1, z: 1 };
    expect(moveToward({ x: 0, z: 0 }, target, 5)).toEqual({ pos: target, arrived: true });
  });
});

describe('courier', () => {
  it('waits until the order is due', () => {
    const state = ordered();
    expect(updateDelivery(state, DT).state.courier).toBeNull();
  });

  it('rides in, drops a box at the warung and rides off', () => {
    const state = ordered();
    const due = { ...state, clock: { ...state.clock, t: state.orders[0]?.eta ?? 0 } };
    const dispatched = updateDelivery(due, DT).state;
    expect(dispatched.courier).toMatchObject({ phase: 'arriving', pos: COURIER_ROUTE.from });

    const arrived = runUntil(dispatched, (s) => s.courier?.phase === 'dropping');
    const distance = COURIER_ROUTE.from.x - COURIER_ROUTE.stop.x;
    expect(arrived.steps).toBe(Math.ceil(distance / (DELIVERY.bikeSpeed * DT)));
    expect(arrived.state.courier?.pos).toEqual(COURIER_ROUTE.stop);

    const dropped = runUntil(arrived.state, (s) => s.boxes.length > 0);
    expect(dropped.state.orders).toEqual([]);
    expect(dropped.state.boxes).toEqual([
      {
        id: state.orders[0]?.id,
        lines: [
          {
            itemId: 'kopi_sachet',
            units: 2 * ITEMS.kopi_sachet.packSize,
            cost: state.orders[0]?.lineCosts[0],
          },
        ],
      },
    ]);
    expect(dropped.events).toContainEqual({
      type: 'delivery/arrived',
      orderId: state.orders[0]?.id,
    });
    expect(dropped.state.courier?.phase).toBe('leaving');

    const gone = runUntil(dropped.state, (s) => s.courier === null);
    expect(gone.state.boxes).toHaveLength(1);
  });

  it('delivers several due orders one after another', () => {
    const first = ordered();
    const both = placeOrder(first, [{ itemId: 'garam', qty: 1 }], 'ojek').state;
    const late = { ...both, clock: { ...both.clock, t: both.clock.t + 3_600 } };
    const done = runUntil(late, (s) => s.boxes.length === 2 && s.courier === null);
    expect(done.state.boxes.map((b) => b.id)).toEqual(both.orders.map((o) => o.id));
  });

  it('drops its boxes at once when the day ends mid-ride', () => {
    const state = ordered();
    const due = { ...state, clock: { ...state.clock, t: state.orders[0]?.eta ?? 0 } };
    const riding = updateDelivery(due, DT).state;
    const flushed = flushCourier(riding);
    expect(flushed.state.courier).toBeNull();
    expect(flushed.state.boxes).toHaveLength(1);
    expect(flushCourier(flushed.state).state).toBe(flushed.state);
    const leaving = {
      ...riding,
      courier: riding.courier && { ...riding.courier, phase: 'leaving' as const },
    };
    expect(flushCourier(leaving).state.boxes).toHaveLength(0);
  });

  it('builds boxes in units from pack orders', () => {
    const box = boxFor({
      id: 9,
      lines: [{ itemId: 'garam', qty: 3 }],
      lineCosts: [6_000],
      method: 'kurir',
      eta: 0,
      fee: 0,
    });
    expect(box.lines).toEqual([{ itemId: 'garam', units: 3 * ITEMS.garam.packSize, cost: 6_000 }]);
  });
});
