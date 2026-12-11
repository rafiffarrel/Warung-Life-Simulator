import { describe, expect, it } from 'vitest';
import { DELIVERY, ECONOMY } from '../../../config/game';
import { CATEGORIES, ITEMS } from '../../../content/items';
import { walletTotal } from '../../money';
import { applyAction } from '../../reducer';
import { createInitialState, type GameState } from '../../state';
import { SECONDS_PER_DAY, SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '../../time';
import { atTime } from '../../__tests__/support/run';
import {
  deliveryFee,
  etaFor,
  isStockable,
  normalizeLines,
  packPrice,
  placeOrder,
  quoteOrder,
  stockableItems,
  walkMarket,
  weekOf,
} from '../market';

const fresh = createInitialState(11);

describe('what can be stocked', () => {
  it('starts with the level-1 shelf goods only', () => {
    const ids = stockableItems(createInitialState(1)).map((i) => i.id);
    expect(ids).toContain('mi_instan_goreng');
    expect(ids).not.toContain('kecap_sachet');
    // Day 1 is 1 Agustus, so the little flags are in season; Lebaran goods are not.
    expect(ids).toContain('bendera_kecil');
    expect(ids).not.toContain('sirup_botol');
    expect(ids).not.toContain('pulsa_10k');
    const lv = (level: number): GameState => {
      const s = createInitialState(1);
      return { ...s, progression: { ...s.progression, level } };
    };
    expect(isStockable(ITEMS.kecap_sachet, lv(2))).toBe(true);
    expect(isStockable(ITEMS.pulsa_10k, lv(9))).toBe(false);
  });
});

describe('supplier prices', () => {
  it('prices a pack at buy price × pack size × the weekly multiplier, rounded to Rp 100', () => {
    const mi = ITEMS.mi_instan_goreng;
    expect(packPrice(fresh.market, 'mi_instan_goreng')).toBe(mi.buyPrice * mi.packSize);
    const pricier = {
      ...fresh.market,
      categoryMult: { ...fresh.market.categoryMult, sembako: 1.037 },
    };
    expect(packPrice(pricier, 'mi_instan_goreng') % ECONOMY.supplierRounding).toBe(0);
    expect(packPrice(pricier, 'mi_instan_goreng')).toBe(27_000);
  });

  it('walks each category weekly within bounds, reproducibly', () => {
    let market = fresh.market;
    for (let week = 1; week <= 60; week += 1) {
      market = walkMarket(market, fresh.seed, week);
      for (const c of CATEGORIES) {
        expect(market.categoryMult[c]).toBeGreaterThanOrEqual(ECONOMY.marketMin);
        expect(market.categoryMult[c]).toBeLessThanOrEqual(ECONOMY.marketMax);
      }
    }
    expect(walkMarket(fresh.market, 5, 3)).toEqual(walkMarket(fresh.market, 5, 3));
    expect(walkMarket(fresh.market, 5, 3)).not.toEqual(walkMarket(fresh.market, 5, 4));
    expect(walkMarket(fresh.market, 5, 3).week).toBe(3);
  });

  it('numbers weeks from day 1', () => {
    expect(weekOf(1)).toBe(0);
    expect(weekOf(7)).toBe(0);
    expect(weekOf(8)).toBe(1);
  });
});

describe('orders', () => {
  it('merges duplicate lines and rejects fractional quantities', () => {
    expect(
      normalizeLines([
        { itemId: 'garam', qty: 1 },
        { itemId: 'garam', qty: 2 },
        { itemId: 'lilin', qty: 0 },
      ]),
    ).toEqual([{ itemId: 'garam', qty: 3 }]);
    expect(normalizeLines([{ itemId: 'garam', qty: 1.5 }])).toBeNull();
    expect(normalizeLines([{ itemId: 'garam', qty: -1 }])).toBeNull();
  });

  it('charges ojek a flat fee and kurir a fee below the free threshold', () => {
    expect(deliveryFee('ojek', 500_000)).toBe(DELIVERY.ojekFee);
    expect(deliveryFee('kurir', DELIVERY.kurirFreeFrom - 100)).toBe(DELIVERY.kurirFee);
    expect(deliveryFee('kurir', DELIVERY.kurirFreeFrom)).toBe(0);
  });

  it('delivers ojek in half an hour and kurir at 07:00 the next day', () => {
    const noon = atTime(fresh, 12);
    expect(etaFor(noon, 'ojek')).toBe(noon.clock.t + DELIVERY.ojekMinutes * SECONDS_PER_MINUTE);
    expect(etaFor(noon, 'kurir')).toBe(SECONDS_PER_DAY + DELIVERY.kurirHour * SECONDS_PER_HOUR);
    expect(etaFor(atTime(fresh, 24, 30), 'kurir')).toBe(etaFor(noon, 'kurir'));
  });

  it('explains what blocks an order', () => {
    const problem = (lines: Parameters<typeof quoteOrder>[1], method: 'ojek' | 'kurir') =>
      quoteOrder(fresh, lines, method).problem;
    expect(problem([], 'kurir')).toBe('empty');
    expect(problem([{ itemId: 'garam', qty: 0.5 }], 'kurir')).toBe('invalid');
    expect(problem([{ itemId: 'kecap_sachet', qty: 1 }], 'kurir')).toBe('locked');
    expect(problem([{ itemId: 'garam', qty: DELIVERY.ojekMaxPacks + 1 }], 'ojek')).toBe(
      'ojekLimit',
    );
    expect(problem([{ itemId: 'beras_liter', qty: 100 }], 'kurir')).toBe('broke');
    expect(problem([{ itemId: 'garam', qty: 2 }], 'ojek')).toBeNull();
  });

  it('pays, books the delivery and notes fees and restock spend', () => {
    const lines = [{ itemId: 'gula_pasir' as const, qty: 2 }];
    const quote = quoteOrder(fresh, lines, 'kurir');
    const { state, events } = placeOrder(fresh, lines, 'kurir');
    expect(walletTotal(state.wallet)).toBe(walletTotal(fresh.wallet) - quote.total);
    expect(state.orders).toEqual([
      {
        id: fresh.nextId,
        lines,
        lineCosts: [quote.goods],
        method: 'kurir',
        eta: quote.eta,
        fee: quote.fee,
      },
    ]);
    expect(state.nextId).toBe(fresh.nextId + 1);
    expect(state.stats.today.fees).toBe(DELIVERY.kurirFee);
    expect(state.stats.today.restock).toBe(quote.goods);
    expect(events).toEqual([
      { type: 'toast', key: 'toast.orderKurir', tone: 'good', vars: { hour: DELIVERY.kurirHour } },
    ]);
  });

  it('leaves the state alone and explains a refused order', () => {
    const result = applyAction(fresh, {
      type: 'market/order',
      lines: [{ itemId: 'garam', qty: 9 }],
      method: 'ojek',
    });
    expect(result.state).toBe(fresh);
    expect(result.events).toEqual([
      { type: 'toast', key: 'toast.ojekLimit', tone: 'info', vars: { max: DELIVERY.ojekMaxPacks } },
    ]);
  });

  it('confirms an ojek order with its travel time', () => {
    const { events } = placeOrder(fresh, [{ itemId: 'garam', qty: 1 }], 'ojek');
    expect(events[0]).toMatchObject({ key: 'toast.orderOjek', vars: { minutes: 30 } });
  });
});
