import { describe, expect, it } from 'vitest';
import { CUSTOMERS, DUST, REPUTATION, SERVICE, SOCIAL } from '../../../config/game';
import { addDenoms, denomTotal, emptyDenoms } from '../../money';
import { applyAction } from '../../reducer';
import type { GameState, SaleLine } from '../../state';
import {
  atCounter,
  bareState,
  serving,
  withDrawer,
  withStock,
} from '../../__tests__/support/fixtures';
import {
  askExact,
  bagAdd,
  bagRemove,
  changeAdd,
  changeRemove,
  checkService,
  confirmCheckout,
  startCheckout,
  starsFor,
  updateCheckout,
} from '../checkout';
import { unitsOf } from '../inventory';

const ORDER: readonly SaleLine[] = [
  { itemId: 'kopi_sachet', qty: 2, price: 2_000 },
  { itemId: 'garam', qty: 1, price: 3_000 },
];

/** Customer buying 2 kopi + 1 garam (Rp 7.000) with a 10k note, Pak Darmo at the counter. */
function counterScene(seed = 1): GameState {
  const stocked = withStock(bareState(seed), { kopi_sachet: 10, garam: 5 }, 1_000);
  const drawer = withDrawer(stocked, { 500: 4, 1000: 4, 2000: 2, 5000: 1 });
  return startCheckout(serving(atCounter(drawer, ORDER, { 10000: 1 })));
}

const run = (state: GameState, ...actions: Parameters<typeof applyAction>[1][]): GameState =>
  actions.reduce((s, a) => applyAction(s, a).state, state);

const perfect = (state: GameState): GameState =>
  run(
    state,
    { type: 'checkout/bagAdd', itemId: 'kopi_sachet', qty: 2 },
    { type: 'checkout/bagAdd', itemId: 'garam', qty: 1 },
    { type: 'checkout/changeAdd', denom: 2000 },
    { type: 'checkout/changeAdd', denom: 1000 },
  );

describe('opening a checkout', () => {
  it('starts when Pak Darmo is at the counter and a customer is waiting', () => {
    const scene = counterScene();
    expect(scene.checkout).toEqual({
      customerId: 1,
      bag: {},
      change: emptyDenoms(),
      elapsed: 0,
      askedExact: false,
      onCredit: false,
    });
  });

  it('waits while he is away and counts time only at the counter', () => {
    const away = atCounter(bareState(), ORDER, { 10000: 1 });
    expect(startCheckout(away).checkout).toBeNull();
    const scene = counterScene();
    expect(updateCheckout(scene, 0.1).state.checkout?.elapsed).toBeCloseTo(0.1);
    const left = { ...scene, player: { ...scene.player, activity: 'free' as const } };
    expect(updateCheckout(left, 0.1).state.checkout?.elapsed).toBe(0);
  });

  it('opens when he steps up to the counter', () => {
    const waiting = atCounter(withStock(bareState(), { garam: 2 }), ORDER, { 10000: 1 });
    expect(applyAction(waiting, { type: 'counter/enter' }).state.checkout?.customerId).toBe(1);
  });
});

describe('the kresek', () => {
  it('takes only what the shelf holds', () => {
    const scene = counterScene();
    const { state } = bagAdd(scene, 'garam', 9);
    expect(state.checkout?.bag).toEqual({ garam: 5 });
    expect(bagAdd(state, 'garam', 1).events).toEqual([
      { type: 'toast', key: 'toast.outOfStock', tone: 'info' },
    ]);
    expect(bagAdd(scene, 'garam', 0).state).toBe(scene);
    expect(bagAdd(bareState(), 'garam', 1).events[0]).toMatchObject({ key: 'toast.noCustomer' });
  });

  it('puts items back on the shelf without loss (D-11)', () => {
    const bagged = bagAdd(counterScene(), 'kopi_sachet', 3).state;
    expect(bagRemove(bagged, 'kopi_sachet', 1).state.checkout?.bag).toEqual({ kopi_sachet: 2 });
    expect(bagRemove(bagged, 'kopi_sachet', 5).state.checkout?.bag).toEqual({});
    expect(bagRemove(bagged, 'garam', 1).state).toBe(bagged);
    expect(unitsOf(bagged.shop.shelf, 'kopi_sachet')).toBe(10);
  });
});

describe('the change tray', () => {
  it('only offers notes that are in the drawer', () => {
    const scene = counterScene();
    const one = changeAdd(scene, 5000).state;
    expect(one.checkout?.change[5000]).toBe(1);
    expect(changeAdd(one, 5000).events[0]).toMatchObject({ key: 'toast.noNote' });
    expect(changeRemove(one, 5000).state.checkout?.change[5000]).toBe(0);
    expect(changeRemove(scene, 5000).state).toBe(scene);
    expect(changeAdd(bareState(), 500).events[0]).toMatchObject({ key: 'toast.noCustomer' });
  });
});

describe('minta uang pas (D-31)', () => {
  it('sometimes gets exact money, always costs patience, and can be asked once', () => {
    let lucky = 0;
    for (let seed = 1; seed <= 60; seed += 1) {
      const scene = counterScene(seed);
      const { state, events } = askExact(scene);
      const c = state.customers[0];
      expect(c?.patience).toBeCloseTo(60 - CUSTOMERS.exactPatienceCost * 60);
      expect(state.checkout?.askedExact).toBe(true);
      if (c?.tender && denomTotal(c.tender) === 7_000) {
        lucky += 1;
        expect(events[0]).toMatchObject({ key: 'toast.exact.yes' });
      } else {
        expect(events[0]).toMatchObject({ key: 'toast.exact.no' });
      }
      expect(askExact(state).state).toBe(state);
    }
    expect(lucky).toBeGreaterThan(20);
    expect(lucky).toBeLessThan(55);
  });

  it('does not bother a customer who already pays exact', () => {
    const stocked = withStock(bareState(), { garam: 5 });
    const exact = startCheckout(
      serving(
        atCounter(stocked, [{ itemId: 'garam', qty: 1, price: 3_000 }], { 2000: 1, 1000: 1 }),
      ),
    );
    const { state, events } = askExact(exact);
    expect(state.customers[0]?.patience).toBe(60);
    expect(events[0]).toMatchObject({ key: 'toast.exact.already' });
  });
});

describe('service rating', () => {
  it('gives five stars for the right goods and change in good time', () => {
    const check = checkService(
      perfect(counterScene()).checkout ?? (undefined as never),
      perfect(counterScene()).customers[0] ?? (undefined as never),
    );
    expect(check).toMatchObject({
      amount: 7_000,
      paid: 10_000,
      due: 3_000,
      given: 3_000,
      wrongLines: 0,
      slowStars: 0,
      shortChange: false,
      overChange: 0,
    });
    expect(starsFor(check)).toBe(5);
  });

  it('takes stars for slow service, wrong lines and short change, never below one', () => {
    const base = checkService(
      perfect(counterScene()).checkout ?? (undefined as never),
      perfect(counterScene()).customers[0] ?? (undefined as never),
    );
    const expected = SERVICE.expectedSec + SERVICE.expectedSecPerUnit * 3;
    expect(base.expectedSec).toBe(expected);
    expect(starsFor({ ...base, slowStars: 1 })).toBe(4);
    expect(starsFor({ ...base, slowStars: 2, wrongLines: 1 })).toBe(2);
    expect(starsFor({ ...base, wrongLines: 7 })).toBe(5 - SERVICE.maxWrongLinePenalty);
    expect(starsFor({ ...base, shortChange: true, slowStars: 2, wrongLines: 3 })).toBe(1);
  });
});

describe('confirm', () => {
  it('sells, takes the cash, gives change and rates the service', () => {
    const before = perfect(counterScene());
    const { state, events } = confirmCheckout(before);
    expect(events[0]).toEqual({ type: 'sale', customerId: 1, amount: 7_000, stars: 5 });
    expect(state.checkout).toBeNull();
    expect(state.customers[0]?.phase).toBe('leaving');
    expect(unitsOf(state.shop.shelf, 'kopi_sachet')).toBe(8);
    expect(unitsOf(state.shop.shelf, 'garam')).toBe(4);
    expect(denomTotal(state.wallet.drawer)).toBe(denomTotal(before.wallet.drawer) + 7_000);
    expect(state.stats.today).toMatchObject({
      revenue: 7_000,
      cogs: 3_000,
      served: 1,
      starsTotal: 5,
    });
    expect(state.stats.items.kopi_sachet).toEqual({ sold: 2, revenue: 4_000, cogs: 2_000 });
    expect(state.reputation).toBeCloseTo(before.reputation + (REPUTATION.perStar[4] ?? 0));
    expect(state.stats.customerLog.at(-1)).toMatchObject({
      outcome: 'served',
      amount: 7_000,
      stars: 5,
    });
  });

  it('charges only for ordered units that are in the kresek', () => {
    const partial = run(
      counterScene(),
      { type: 'checkout/bagAdd', itemId: 'kopi_sachet', qty: 1 },
      { type: 'checkout/bagAdd', itemId: 'lilin', qty: 1 },
      { type: 'checkout/changeAdd', denom: 5000 },
      { type: 'checkout/changeAdd', denom: 2000 },
      { type: 'checkout/changeAdd', denom: 1000 },
    );
    const { events } = confirmCheckout(partial);
    expect(events[0]).toMatchObject({ type: 'sale', amount: 2_000, stars: 3 });
  });

  it('punishes short change', () => {
    const short = run(
      counterScene(),
      { type: 'checkout/bagAdd', itemId: 'kopi_sachet', qty: 2 },
      { type: 'checkout/bagAdd', itemId: 'garam', qty: 1 },
      { type: 'checkout/changeAdd', denom: 2000 },
    );
    const { state, events } = confirmCheckout(short);
    expect(events[0]).toMatchObject({ stars: 3 });
    expect(events).toContainEqual({ type: 'toast', key: 'toast.change.short', tone: 'warn' });
    expect(state.reputation).toBeCloseTo(
      short.reputation + (REPUTATION.perStar[2] ?? 0) + REPUTATION.shortChange,
    );
  });

  it('loses over-change unless the customer is honest', () => {
    let honest = 0;
    for (let seed = 1; seed <= 60; seed += 1) {
      const over = run(perfect(counterScene(seed)), { type: 'checkout/changeAdd', denom: 500 });
      const { state, events } = confirmCheckout(over);
      if (state.stats.today.changeLost === 0) {
        honest += 1;
        expect(events).toContainEqual({
          type: 'toast',
          key: 'toast.change.returned',
          tone: 'good',
        });
        expect(denomTotal(state.wallet.drawer)).toBe(denomTotal(over.wallet.drawer) + 7_000);
      } else {
        expect(state.stats.today.changeLost).toBe(500);
        expect(denomTotal(state.wallet.drawer)).toBe(denomTotal(over.wallet.drawer) + 6_500);
      }
    }
    expect(honest).toBeGreaterThan(10);
    expect(honest).toBeLessThan(40);
  });

  it('refuses an empty kresek or a missing customer', () => {
    const scene = counterScene();
    expect(confirmCheckout(scene).events[0]).toMatchObject({ key: 'toast.bagEmpty' });
    expect(confirmCheckout(bareState()).events[0]).toMatchObject({ key: 'toast.noCustomer' });
  });

  it('clears a tray that the drawer can no longer cover', () => {
    const tray = perfect(counterScene());
    const emptied = { ...tray, wallet: { ...tray.wallet, drawer: emptyDenoms() } };
    const { state, events } = confirmCheckout(emptied);
    expect(state.checkout?.change).toEqual(emptyDenoms());
    expect(events[0]).toMatchObject({ key: 'toast.noNote' });
  });

  it('keeps the drawer whole: cash in minus change out', () => {
    const before = perfect(counterScene());
    const tray = before.checkout?.change ?? emptyDenoms();
    const after = confirmCheckout(before).state;
    expect(addDenoms(after.wallet.drawer, tray)).toEqual(
      addDenoms(before.wallet.drawer, before.customers[0]?.tender ?? emptyDenoms()),
    );
  });
});

/** Kang Asep at the counter with ORDER, asking to put it on the slate. */
function creditScene(seed = 1): GameState {
  const stocked = withStock(bareState(seed), { kopi_sachet: 10, garam: 5 }, 1_000);
  const drawer = withDrawer(stocked, { 1000: 4 });
  return startCheckout(
    serving(atCounter(drawer, ORDER, {}, { npcId: 'kangAsep', wantsCredit: true, tender: null })),
  );
}

describe('credit at the counter', () => {
  it('waits for an answer before handing over the kresek', () => {
    const scene = run(creditScene(), { type: 'checkout/bagAdd', itemId: 'garam', qty: 1 });
    expect(confirmCheckout(scene).events).toEqual([
      { type: 'toast', key: 'toast.credit.answer', tone: 'info' },
    ]);
    expect(changeAdd(scene, 1000).events[0]).toMatchObject({ key: 'toast.credit.noChange' });
    expect(askExact(scene).state).toBe(scene);
  });

  it('writes the sale in the Buku Utang when accepted', () => {
    const accepted = applyAction(creditScene(), { type: 'checkout/credit', accept: true });
    expect(accepted.state.checkout?.onCredit).toBe(true);
    expect(accepted.events[0]).toMatchObject({ key: 'toast.credit.accepted' });
    const bagged = run(
      accepted.state,
      { type: 'checkout/bagAdd', itemId: 'kopi_sachet', qty: 2 },
      { type: 'checkout/bagAdd', itemId: 'garam', qty: 1 },
    );
    const { state, events } = confirmCheckout(bagged);
    expect(state.wallet.drawer).toEqual(bagged.wallet.drawer);
    expect(state.stats.today).toMatchObject({ revenue: 7_000, creditSales: 7_000, served: 1 });
    expect(state.debts).toHaveLength(1);
    expect(state.debts[0]).toMatchObject({ npcId: 'kangAsep', amount: 7_000, remaining: 7_000 });
    expect(state.debts[0]?.promisedDay).toBeGreaterThan(1);
    expect(state.stats.customerLog.at(-1)).toMatchObject({ npcId: 'kangAsep', onCredit: true });
    expect(events).toContainEqual({
      type: 'toast',
      key: 'toast.credit.written',
      tone: 'info',
      vars: { npc: 'kangAsep', amount: 7_000 },
    });
    expect(applyAction(state, { type: 'checkout/credit', accept: true }).state).toBe(state);
  });

  it('costs goodwill when refused: some find the cash, others walk away', () => {
    let paid = 0;
    let left = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const scene = creditScene(seed);
      const { state, events } = applyAction(scene, { type: 'checkout/credit', accept: false });
      expect(state.npcs.kangAsep.affinity).toBe(
        Math.max(0, scene.npcs.kangAsep.affinity + SOCIAL.refuseCredit),
      );
      const c = state.customers[0];
      if (c?.phase === 'leaving') {
        left += 1;
        expect(state.reputation).toBe(scene.reputation);
        expect(events).toContainEqual({ type: 'toast', key: 'toast.left.credit', tone: 'warn' });
      } else {
        paid += 1;
        expect(c?.wantsCredit).toBe(false);
        expect(denomTotal(c?.tender ?? emptyDenoms())).toBeGreaterThanOrEqual(7_000);
      }
    }
    expect(paid).toBeGreaterThan(5);
    expect(left).toBeGreaterThan(5);
  });
});

describe('residents and a dusty warung at the counter', () => {
  it('warms a resident up after good service', () => {
    const scene = counterScene();
    const named: GameState = {
      ...scene,
      customers: scene.customers.map((c) => ({ ...c, npcId: 'buEuis' as const })),
    };
    const { state } = confirmCheckout(perfect(named));
    expect(state.npcs.buEuis.affinity).toBe(named.npcs.buEuis.affinity + SOCIAL.servedWell);
  });

  it('loses a star when the shelves are dusty, and every sale adds a little dust', () => {
    const scene = counterScene();
    const dusty = { ...scene, shop: { ...scene.shop, dust: DUST.dirty } };
    const sale = confirmCheckout(perfect(dusty)).events.find((e) => e.type === 'sale');
    expect(sale).toMatchObject({ stars: 5 - DUST.dirtyStars });
    expect(confirmCheckout(perfect(scene)).state.shop.dust).toBe(DUST.perSale);
    expect(
      starsFor(
        checkService(perfect(scene).checkout ?? never(), scene.customers[0] ?? never()),
        true,
      ),
    ).toBe(4);
  });
});

function never(): never {
  throw new Error('missing fixture');
}
