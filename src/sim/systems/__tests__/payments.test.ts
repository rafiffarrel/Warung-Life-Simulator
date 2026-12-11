import { describe, expect, it } from 'vitest';
import { DIGITAL, QRIS } from '../../../config/game';
import { ITEMS } from '../../../content/items';
import {
  atCounter,
  bareState,
  serving,
  withDrawer,
  withStock,
} from '../../__tests__/support/fixtures';
import { applyAction } from '../../reducer';
import type { GameState, SaleLine } from '../../state';
import { digitalCost, qrisFee, startCheckout } from '../checkout';

const run = (state: GameState, ...actions: Parameters<typeof applyAction>[1][]): GameState =>
  actions.reduce((s, a) => applyAction(s, a).state, state);

const keys = (state: GameState, action: Parameters<typeof applyAction>[1]): string[] =>
  applyAction(state, action).events.flatMap((e) =>
    'key' in e && typeof e.key === 'string' ? [e.key] : [],
  );

const KOPI: readonly SaleLine[] = [{ itemId: 'kopi_sachet', qty: 2, price: 2_000 }];
const PULSA: readonly SaleLine[] = [{ itemId: 'pulsa_10k', qty: 1, price: 12_000 }];
const NUMBER = '081234567890';

/** A QRIS customer buying two kopi; nothing in hand, the money arrives in savings. */
function qrisScene(): GameState {
  const stocked = withDrawer(withStock(bareState(), { kopi_sachet: 10 }), { 1000: 5 });
  return startCheckout(serving(atCounter(stocked, KOPI, {}, { qris: true, tender: null })));
}

/** A customer asking for pulsa to `NUMBER`, paying with a 20k note. */
function pulsaScene(deposit: number = 50_000): GameState {
  const base = withDrawer(bareState(), { 1000: 10, 2000: 5, 5000: 2 });
  const state = { ...base, wallet: { ...base.wallet, digital: deposit } };
  return startCheckout(
    serving(
      atCounter(state, PULSA, { 20000: 1 }, { digital: { itemId: 'pulsa_10k', number: NUMBER } }),
    ),
  );
}

describe('QRIS', () => {
  it('needs no change and pays into savings, minus the bank’s cut', () => {
    const scene = qrisScene();
    expect(keys(scene, { type: 'checkout/changeAdd', denom: 1000 })).toEqual([
      'toast.qris.noChange',
    ]);
    const done = run(
      scene,
      { type: 'checkout/bagAdd', itemId: 'kopi_sachet', qty: 2 },
      { type: 'checkout/confirm' },
    );
    const fee = qrisFee(4_000);
    expect(fee).toBe(Math.round(4_000 * QRIS.mdr));
    expect(done.wallet.savings).toBe(scene.wallet.savings + 4_000 - fee);
    expect(done.wallet.drawer).toEqual(scene.wallet.drawer);
    expect(done.stats.today.revenue).toBe(4_000);
    expect(done.stats.today.fees).toBe(fee);
    expect(done.checkout).toBeNull();
  });
});

describe('pulsa and token', () => {
  it('are not picked from the shelf but sent with the keypad', () => {
    expect(keys(pulsaScene(), { type: 'checkout/bagAdd', itemId: 'pulsa_10k', qty: 1 })).toEqual([
      'toast.digital.useKeypad',
    ]);
  });

  it('typed wrong cost the customer’s patience; typed right they are sent', () => {
    const scene = pulsaScene();
    const patience = scene.customers[0]?.patience ?? 0;
    const wrong = applyAction(scene, { type: 'checkout/digitalSend', input: '081200000000' });
    expect(wrong.events).toEqual([expect.objectContaining({ key: 'toast.digital.wrong' })]);
    const max = scene.customers[0]?.patienceMax ?? 0;
    expect(wrong.state.customers[0]?.patience).toBeCloseTo(
      patience - DIGITAL.wrongNumberPatience * max,
    );
    const sent = applyAction(scene, { type: 'checkout/digitalSend', input: NUMBER });
    expect(sent.state.checkout?.bag.pulsa_10k).toBe(1);
    expect(sent.events).toEqual([expect.objectContaining({ key: 'toast.digital.sent' })]);
    expect(applyAction(sent.state, { type: 'checkout/digitalSend', input: NUMBER }).events).toEqual(
      [],
    );
  });

  it('need enough deposit', () => {
    expect(keys(pulsaScene(1_000), { type: 'checkout/digitalSend', input: NUMBER })).toEqual([
      'toast.digital.noBalance',
    ]);
  });

  it('come out of the deposit at the supplier price when the sale is done', () => {
    const done = run(
      pulsaScene(),
      { type: 'checkout/digitalSend', input: NUMBER },
      { type: 'checkout/changeAdd', denom: 5000 },
      { type: 'checkout/changeAdd', denom: 2000 },
      { type: 'checkout/changeAdd', denom: 1000 },
      { type: 'checkout/confirm' },
    );
    const cost = digitalCost('pulsa_10k');
    expect(cost).toBe(ITEMS.pulsa_10k.buyPrice);
    expect(done.wallet.digital).toBe(50_000 - cost);
    expect(done.stats.today.cogs).toBe(cost);
    expect(done.stats.today.revenue).toBe(12_000);
    expect(done.wallet.drawer[20000]).toBe(1);
  });

  it('do nothing for a customer who wants no pulsa', () => {
    const scene = qrisScene();
    expect(applyAction(scene, { type: 'checkout/digitalSend', input: NUMBER }).state).toBe(scene);
  });
});
