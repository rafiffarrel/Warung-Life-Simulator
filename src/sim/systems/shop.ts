import { ECONOMY } from '../../config/game';
import { COUNTER_FACING, COUNTER_SPOT, type ExchangePlace } from '../../content/village';
import { refuse, toast, type SimResult } from '../events';
import { addDenoms, denomTotal, pay } from '../money';
import type { BoxLine, DeliveredBox, GameState } from '../state';
import { addBatch, expiryFor, roomFor } from './inventory';

export function toggleOpen(state: GameState): SimResult {
  const open = !state.shop.open;
  return {
    state: { ...state, shop: { ...state.shop, open } },
    events: [toast(open ? 'toast.shopOpened' : 'toast.shopClosed', 'info')],
  };
}

/** Steps behind the counter, facing the street. The clock slows while serving (D-05). */
export function enterCounter(state: GameState): SimResult {
  if (state.player.activity === 'counter') return { state, events: [] };
  return {
    state: {
      ...state,
      player: {
        ...state.player,
        activity: 'counter',
        pos: COUNTER_SPOT,
        facing: COUNTER_FACING,
        teleportSeq: state.player.teleportSeq + 1,
      },
    },
    events: [],
  };
}

export function leaveCounter(state: GameState): SimResult {
  if (state.player.activity !== 'counter') return { state, events: [] };
  return { state: { ...state, player: { ...state.player, activity: 'free' } }, events: [] };
}

/** Moves everything in the delivered boxes onto the shelf; whatever doesn't fit stays boxed. */
export function unpackBoxes(state: GameState): SimResult {
  if (state.boxes.length === 0) return refuse(state, 'toast.noBoxes');
  let shelf = state.shop.shelf;
  const boxes: DeliveredBox[] = [];
  for (const box of state.boxes) {
    const left: BoxLine[] = [];
    for (const line of box.lines) {
      const put = Math.min(line.units, roomFor(shelf, line.itemId));
      const cost = put === line.units ? line.cost : Math.round((line.cost * put) / line.units);
      shelf = addBatch(shelf, line.itemId, {
        qty: put,
        cost,
        expiresDay: expiryFor(line.itemId, state.clock.day),
      });
      if (put < line.units) left.push({ ...line, units: line.units - put, cost: line.cost - cost });
    }
    if (left.length > 0) boxes.push({ ...box, lines: left });
  }
  return {
    state: { ...state, shop: { ...state.shop, shelf }, boxes },
    events: [
      boxes.length === 0 ? toast('toast.unpacked', 'good') : toast('toast.shelfFull', 'warn'),
    ],
  };
}

/** "Tukar uang": once a day, swaps savings for a bundle of small notes (D-31). */
export function exchangeMoney(state: GameState, place: ExchangePlace): SimResult {
  if (state.wallet.exchangeUsedDay === state.clock.day) return refuse(state, 'toast.exchangeUsed');
  const bundle = ECONOMY.exchangeBundle;
  const paid = pay(state.wallet, denomTotal(bundle));
  if (!paid) return refuse(state, 'toast.exchangeBroke');
  return {
    state: {
      ...state,
      wallet: {
        savings: paid.savings,
        drawer: addDenoms(paid.drawer, bundle),
        exchangeUsedDay: state.clock.day,
      },
    },
    events: [
      toast(place === 'masjid' ? 'toast.exchangedMasjid' : 'toast.exchangedTetangga', 'good', {
        amount: denomTotal(bundle),
      }),
    ],
  };
}
