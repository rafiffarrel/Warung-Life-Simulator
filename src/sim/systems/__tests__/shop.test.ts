import { describe, expect, it } from 'vitest';
import { ECONOMY, SHOP } from '../../../config/game';
import { ITEMS } from '../../../content/items';
import { COUNTER_FACING, COUNTER_SPOT } from '../../../content/village';
import { addDenoms, denomTotal, emptyDenoms, walletTotal } from '../../money';
import { applyAction } from '../../reducer';
import { createInitialState, type GameState } from '../../state';
import { bareState, withStock } from '../../__tests__/support/fixtures';
import { unitsOf } from '../inventory';
import { enterCounter, exchangeMoney, leaveCounter, toggleOpen, unpackBoxes } from '../shop';

const fresh = createInitialState(4);

const withBox = (state: GameState, units: number): GameState => ({
  ...state,
  boxes: [{ id: 99, lines: [{ itemId: 'kopi_sachet', units, cost: units * 1_200 }] }],
});

describe('opening hours', () => {
  it('toggles the warung open and closed with a toast', () => {
    const opened = toggleOpen(fresh);
    expect(opened.state.shop.open).toBe(true);
    expect(opened.events).toEqual([{ type: 'toast', key: 'toast.shopOpened', tone: 'info' }]);
    expect(toggleOpen(opened.state).state.shop.open).toBe(false);
  });
});

describe('counter', () => {
  it('puts Pak Darmo behind the counter facing the street', () => {
    const { state } = enterCounter(fresh);
    expect(state.player).toEqual({
      pos: COUNTER_SPOT,
      facing: COUNTER_FACING,
      teleportSeq: fresh.player.teleportSeq + 1,
      activity: 'counter',
    });
    expect(enterCounter(state).state).toBe(state);
  });

  it('lets him step away again', () => {
    const inside = enterCounter(fresh).state;
    expect(leaveCounter(inside).state.player.activity).toBe('free');
    expect(leaveCounter(fresh).state).toBe(fresh);
  });
});

describe('unpacking', () => {
  it('needs a box', () => {
    expect(unpackBoxes(fresh).events).toEqual([
      { type: 'toast', key: 'toast.noBoxes', tone: 'info' },
    ]);
  });

  it('moves everything onto the shelf when it fits', () => {
    const { state, events } = unpackBoxes(withBox(bareState(), 20));
    expect(state.boxes).toEqual([]);
    expect(state.shop.shelf.kopi_sachet).toEqual([{ qty: 20, cost: 24_000, expiresDay: null }]);
    expect(events).toEqual([{ type: 'toast', key: 'toast.unpacked', tone: 'good' }]);
  });

  it('leaves what does not fit in the box, with its share of the cost', () => {
    const packs = SHOP.shelfSlots / ITEMS.garam.shelfSlots - 2;
    const crowded = withStock(bareState(), { garam: packs * ITEMS.garam.packSize });
    const { state, events } = unpackBoxes(withBox(crowded, 30));
    expect(unitsOf(state.shop.shelf, 'kopi_sachet')).toBe(20);
    expect(state.boxes).toEqual([
      { id: 99, lines: [{ itemId: 'kopi_sachet', units: 10, cost: 12_000 }] },
    ]);
    expect(events).toEqual([{ type: 'toast', key: 'toast.shelfFull', tone: 'warn' }]);
  });

  it('dates perishables on the day they are shelved', () => {
    const box: GameState = {
      ...bareState(),
      boxes: [{ id: 5, lines: [{ itemId: 'roti', units: 6, cost: 15_000 }] }],
    };
    const { state } = unpackBoxes(box);
    expect(state.shop.shelf.roti?.[0]?.expiresDay).toBe(1 + (ITEMS.roti.perishableDays ?? 0));
  });
});

describe('tukar uang (D-31)', () => {
  it('swaps savings for small notes once a day', () => {
    const { state, events } = exchangeMoney(fresh, 'masjid');
    const bundle = denomTotal(ECONOMY.exchangeBundle);
    expect(state.wallet.savings).toBe(fresh.wallet.savings - bundle);
    expect(state.wallet.drawer).toEqual(addDenoms(fresh.wallet.drawer, ECONOMY.exchangeBundle));
    expect(walletTotal(state.wallet)).toBe(walletTotal(fresh.wallet));
    expect(events).toEqual([
      { type: 'toast', key: 'toast.exchangedMasjid', tone: 'good', vars: { amount: bundle } },
    ]);
    expect(exchangeMoney(state, 'tetangga').events[0]).toMatchObject({ key: 'toast.exchangeUsed' });
  });

  it('works at the neighbour too, and refuses when broke', () => {
    expect(exchangeMoney(fresh, 'tetangga').events[0]).toMatchObject({
      key: 'toast.exchangedTetangga',
    });
    const broke = { ...fresh, wallet: { ...fresh.wallet, savings: 0, drawer: emptyDenoms() } };
    expect(walletTotal(broke.wallet)).toBeLessThan(denomTotal(ECONOMY.exchangeBundle));
    expect(exchangeMoney(broke, 'masjid').events[0]).toMatchObject({ key: 'toast.exchangeBroke' });
  });

  it('is reachable through the reducer', () => {
    const { state } = applyAction(fresh, { type: 'money/exchange', at: 'masjid' });
    expect(state.wallet.exchangeUsedDay).toBe(1);
  });
});
