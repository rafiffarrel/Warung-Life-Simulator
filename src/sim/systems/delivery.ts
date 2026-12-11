import { DELIVERY } from '../../config/game';
import { ITEMS } from '../../content/items';
import { COURIER_ROUTE } from '../../content/village';
import { toast, type SimEvent, type SimResult } from '../events';
import type { CourierState, DeliveredBox, GameState, SupplierOrder, Vec2 } from '../state';

/** Moves `pos` up to `dist` metres toward `target`. */
export function moveToward(pos: Vec2, target: Vec2, dist: number): { pos: Vec2; arrived: boolean } {
  const dx = target.x - pos.x;
  const dz = target.z - pos.z;
  const gap = Math.hypot(dx, dz);
  if (gap <= dist) return { pos: target, arrived: true };
  return { pos: { x: pos.x + (dx / gap) * dist, z: pos.z + (dz / gap) * dist }, arrived: false };
}

export function boxFor(order: SupplierOrder): DeliveredBox {
  return {
    id: order.id,
    lines: order.lines.map((line, i) => ({
      itemId: line.itemId,
      units: line.qty * ITEMS[line.itemId].packSize,
      cost: order.lineCosts[i] ?? 0,
    })),
  };
}

/** Turns the courier's order into a box at the warung (D-29: even when the warung is closed). */
function dropBox(state: GameState, courier: CourierState): SimResult {
  const order = state.orders.find((o) => o.id === courier.orderId);
  if (!order) return { state, events: [] };
  const events: SimEvent[] = [
    { type: 'delivery/arrived', orderId: order.id },
    toast('toast.deliveryArrived', 'good'),
  ];
  return {
    state: {
      ...state,
      orders: state.orders.filter((o) => o.id !== order.id),
      boxes: [...state.boxes, boxFor(order)],
    },
    events,
  };
}

function nextDue(state: GameState): SupplierOrder | null {
  let best: SupplierOrder | null = null;
  for (const order of state.orders) {
    if (order.eta > state.clock.t) continue;
    if (!best || order.eta < best.eta) best = order;
  }
  return best;
}

/** Sends the courier out for due orders, rides it along the road and drops the boxes. */
export function updateDelivery(state: GameState, realDt: number): SimResult {
  const courier = state.courier;
  if (!courier) {
    const due = nextDue(state);
    if (!due) return { state, events: [] };
    const fresh: CourierState = {
      orderId: due.id,
      method: due.method,
      phase: 'arriving',
      pos: COURIER_ROUTE.from,
      timer: 0,
    };
    return { state: { ...state, courier: fresh }, events: [] };
  }

  const dist = DELIVERY.bikeSpeed * realDt;
  switch (courier.phase) {
    case 'arriving': {
      const step = moveToward(courier.pos, COURIER_ROUTE.stop, dist);
      const next: CourierState = step.arrived
        ? { ...courier, pos: step.pos, phase: 'dropping', timer: DELIVERY.dropSeconds }
        : { ...courier, pos: step.pos };
      return { state: { ...state, courier: next }, events: [] };
    }
    case 'dropping': {
      const timer = courier.timer - realDt;
      if (timer > 0) return { state: { ...state, courier: { ...courier, timer } }, events: [] };
      const leaving: CourierState = { ...courier, phase: 'leaving', timer: 0 };
      return dropBox({ ...state, courier: leaving }, courier);
    }
    case 'leaving': {
      const step = moveToward(courier.pos, COURIER_ROUTE.to, dist);
      return {
        state: { ...state, courier: step.arrived ? null : { ...courier, pos: step.pos } },
        events: [],
      };
    }
  }
}

/** At day end a courier still on its way drops the boxes at once and leaves. */
export function flushCourier(state: GameState): SimResult {
  const courier = state.courier;
  if (!courier) return { state, events: [] };
  const cleared = { ...state, courier: null };
  return courier.phase === 'leaving' ? { state: cleared, events: [] } : dropBox(cleared, courier);
}
