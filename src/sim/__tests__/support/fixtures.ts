import type { ItemId } from '../../../content/items';
import { QUEUE_SPOTS } from '../../../content/village';
import { emptyDenoms, type DenomCounts } from '../../money';
import {
  createInitialState,
  type Customer,
  type GameState,
  type SaleLine,
  type StockBatch,
} from '../../state';

/** Day-1 state with an empty shelf, ready for a test to stock exactly what it needs. */
export function bareState(seed = 1): GameState {
  const state = createInitialState(seed);
  return { ...state, shop: { ...state.shop, shelf: {} } };
}

export function withStock(
  state: GameState,
  stock: Partial<Record<ItemId, number>>,
  costPerUnit = 1_000,
): GameState {
  const shelf: Partial<Record<ItemId, readonly StockBatch[]>> = { ...state.shop.shelf };
  for (const [id, qty] of Object.entries(stock) as [ItemId, number][]) {
    shelf[id] = [{ qty, cost: qty * costPerUnit, expiresDay: null }];
  }
  return { ...state, shop: { ...state.shop, shelf } };
}

export function withDrawer(state: GameState, drawer: Partial<DenomCounts>): GameState {
  return { ...state, wallet: { ...state.wallet, drawer: { ...emptyDenoms(), ...drawer } } };
}

export function serving(state: GameState): GameState {
  return { ...state, player: { ...state.player, activity: 'counter' } };
}

export function customer(id: number, overrides: Partial<Customer> = {}): Customer {
  const spot = QUEUE_SPOTS[0] ?? { x: 0, z: 0 };
  return {
    id,
    look: 7,
    npcId: null,
    home: spot,
    homeKey: 'test',
    phase: 'queueing',
    pos: spot,
    facing: 0,
    path: [spot],
    pathIdx: 1,
    slot: 0,
    wants: [],
    order: null,
    tender: null,
    vague: false,
    wantsCredit: false,
    qris: false,
    group: false,
    digital: null,
    patience: 60,
    patienceMax: 60,
    ...overrides,
  };
}

/** A customer already at the counter with a fixed order and cash in hand. */
export function atCounter(
  state: GameState,
  order: readonly SaleLine[],
  tender: Partial<DenomCounts>,
  overrides: Partial<Customer> = {},
): GameState {
  const c = customer(state.nextId, {
    phase: 'atCounter',
    order,
    wants: order.map(({ itemId, qty }) => ({ itemId, qty })),
    tender: { ...emptyDenoms(), ...tender },
    ...overrides,
  });
  return { ...state, nextId: state.nextId + 1, customers: [...state.customers, c] };
}

/** A state where every resident is at home indoors, so none of them drops by to shop. */
export function residentsAway(state: GameState): GameState {
  const npcs = Object.fromEntries(
    Object.entries(state.npcs).map(([id, npc]) => [id, { ...npc, indoors: true }]),
  ) as GameState['npcs'];
  return { ...state, npcs };
}
