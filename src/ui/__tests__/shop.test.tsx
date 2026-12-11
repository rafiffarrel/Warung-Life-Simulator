// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ITEMS } from '../../content/items';
import { id } from '../../i18n/id';
import {
  atCounter,
  bareState,
  serving,
  withDrawer,
  withStock,
} from '../../sim/__tests__/support/fixtures';
import type { SimEvent } from '../../sim/events';
import type { GameState } from '../../sim/state';
import { startCheckout } from '../../sim/systems/checkout';
import { maxPrice, minPrice } from '../../sim/systems/pricing';
import { buildReport } from '../../sim/systems/stats';
import { simEvents, useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { CounterView, noteLabel } from '../counter/CounterView';
import { formatRupiah, formatToastVars } from '../format';
import { useKeyboard } from '../hooks/useKeyboard';
import { SalePops } from '../hud/SalePops';
import { PriceEditor, steppedPrice } from '../prices/PriceEditor';
import { DayReport } from '../report/DayReport';

const KOPI = 'kopi_sachet';
const kopiName = id.items[KOPI];
const price = ITEMS[KOPI].refPrice;

/** At the counter with one customer who wants two kopi and pays with a Rp 10.000 note. */
function servingKopi(): GameState {
  const stocked = withDrawer(withStock(serving(bareState()), { [KOPI]: 6 }), {
    500: 2,
    1000: 5,
    2000: 5,
    5000: 2,
  });
  return startCheckout(atCounter(stocked, [{ itemId: KOPI, qty: 2, price }], { 10000: 1 }));
}

function useSim(sim: GameState): void {
  useGameStore.setState({ sim, pauseReasons: [] });
}

const bag = (): number => useGameStore.getState().sim.checkout?.bag[KOPI] ?? 0;
const tray = (): number => useGameStore.getState().sim.checkout?.change[2000] ?? 0;

function shelfTile(): HTMLElement {
  return screen.getByText(id.counter.shelf).parentElement?.querySelector('button') as HTMLElement;
}

function tap(el: HTMLElement): void {
  fireEvent.pointerDown(el, { pointerId: 1, clientX: 10, clientY: 10 });
  fireEvent.pointerUp(el, { pointerId: 1, clientX: 10, clientY: 10 });
}

beforeEach(() => {
  Element.prototype.setPointerCapture = vi.fn();
  useUiStore.setState({ focus: null, overlay: 'none', phoneApp: 'home', report: null });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('money text', () => {
  it('writes Rupiah the Indonesian way', () => {
    expect(formatRupiah(1_250_000)).toBe('Rp 1.250.000');
    expect(formatRupiah(-5_000)).toBe('-Rp 5.000');
    expect(formatRupiah(0)).toBe('Rp 0');
  });

  it('formats only the amount variable of a toast', () => {
    expect(formatToastVars({ amount: 2_000, n: 3 })).toEqual({ amount: 'Rp 2.000', n: 3 });
    expect(formatToastVars({ n: 3 })).toEqual({ n: 3 });
    expect(formatToastVars(undefined)).toBeUndefined();
  });

  it('labels notes briefly', () => {
    expect(noteLabel(500)).toBe('500');
    expect(noteLabel(2000)).toBe('2rb');
    expect(noteLabel(100000)).toBe('100rb');
  });
});

describe('PriceEditor', () => {
  it('steps prices by Rp 500 inside the allowed range', () => {
    expect(steppedPrice(KOPI, price, 1)).toBe(price + 500);
    expect(steppedPrice(KOPI, minPrice(), -1)).toBe(minPrice());
    expect(steppedPrice(KOPI, maxPrice(KOPI), 1)).toBe(maxPrice(KOPI));
  });

  it('stays hidden until the price list is opened', () => {
    useSim(bareState());
    render(<PriceEditor />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('raises a price and shows the band, the chance and the margin', () => {
    useSim(bareState());
    useUiStore.getState().openPrices();
    render(<PriceEditor />);
    const raise = screen.getByRole('button', { name: `Naikkan harga ${kopiName}` });
    const row = raise.closest('li') as HTMLElement;
    expect(within(row).getByText(id.prices.band.wajar)).toBeTruthy();

    fireEvent.click(raise);
    expect(useGameStore.getState().sim.shop.prices[KOPI]).toBe(price + 500);
    for (let i = 0; i < 6; i += 1) fireEvent.click(raise);
    expect(within(row).getByText(id.prices.band.kemahalan)).toBeTruthy();
    expect(within(row).getByText(/Peluang laku sekitar \d+%/)).toBeTruthy();
    expect(within(row).getByText(/^Untung Rp/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: id.common.close }));
    expect(useUiStore.getState().overlay).toBe('none');
  });

  it('warns when the price is below cost', () => {
    useSim(bareState());
    useUiStore.getState().openPrices();
    render(<PriceEditor />);
    const lower = screen.getByRole('button', { name: `Turunkan harga ${kopiName}` });
    for (let i = 0; i < 12; i += 1) fireEvent.click(lower);
    const row = lower.closest('li') as HTMLElement;
    expect(useGameStore.getState().sim.shop.prices[KOPI]).toBe(minPrice());
    expect(within(row).getByText(/^Rugi Rp/)).toBeTruthy();
    expect((lower as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('CounterView', () => {
  it('only shows while Pak Darmo is behind the counter', () => {
    useSim(bareState());
    const { container } = render(<CounterView />);
    expect(container.innerHTML).toBe('');
  });

  it('tells him to open up when the warung is closed', () => {
    useSim(serving(bareState()));
    render(<CounterView />);
    expect(screen.getByText(id.counter.closedHint)).toBeTruthy();
    expect(screen.getByText(id.counter.emptyShelf)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: id.counter.open }));
    expect(useGameStore.getState().sim.shop.open).toBe(true);
    expect(screen.getByText(id.counter.waiting)).toBeTruthy();
  });

  it('bags by tap and keyboard, gives change, and hands over the kresek', () => {
    useSim(servingKopi());
    const sales: SimEvent[] = [];
    const off = simEvents.on('sale', (e) => sales.push(e));
    render(<CounterView />);
    expect(screen.getByText(`${kopiName} ×2`)).toBeTruthy();
    expect(screen.getByRole('meter', { name: id.counter.patience })).toBeTruthy();

    tap(shelfTile());
    expect(bag()).toBe(1);
    fireEvent.keyDown(shelfTile(), { key: 'Enter' });
    expect(bag()).toBe(2);
    expect(screen.getByText('✓')).toBeTruthy();

    const two = screen.getByRole('button', { name: /^Rp 2\.000 \(/ });
    fireEvent.click(two);
    fireEvent.click(two);
    expect(tray()).toBe(2);
    fireEvent.click(screen.getAllByRole('button', { name: 'Rp 2.000 −' })[0] as HTMLElement);
    expect(tray()).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: 'Rp 2.000 −' }));
    let due = 10_000 - 2 * price;
    for (const note of [5000, 2000, 1000, 500]) {
      while (due >= note) {
        fireEvent.click(
          screen.getByRole('button', { name: new RegExp(`^${formatRupiah(note)} \\(`) }),
        );
        due -= note;
      }
    }
    fireEvent.click(screen.getByRole('button', { name: id.counter.done }));
    expect(sales).toEqual([expect.objectContaining({ amount: 2 * price, stars: 5 })]);
    expect(useGameStore.getState().sim.checkout).toBeNull();
    off();
  });

  it('drags from the shelf into the kresek and back out to the shelf', () => {
    useSim(servingKopi());
    render(<CounterView />);
    const kresek = screen.getByText(id.counter.kresekEmpty).parentElement as HTMLElement;
    document.elementFromPoint = vi.fn(() => kresek);

    const tile = shelfTile();
    fireEvent.pointerDown(tile, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(tile, { pointerId: 1, clientX: 12, clientY: 12 });
    expect(document.querySelector('[aria-hidden].fixed')).toBeNull();
    fireEvent.pointerMove(tile, { pointerId: 1, clientX: 80, clientY: 40 });
    expect(document.querySelector('[aria-hidden].fixed')).not.toBeNull();
    fireEvent.pointerUp(tile, { pointerId: 1, clientX: 80, clientY: 40 });
    expect(bag()).toBe(1);

    const inBag = screen
      .getByText(id.counter.kresek)
      .closest('[data-drop]')
      ?.querySelector('button');
    const trash = screen.getByText(id.counter.trash);
    document.elementFromPoint = vi.fn(() => trash);
    fireEvent.pointerDown(inBag as HTMLElement, { pointerId: 2, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(inBag as HTMLElement, { pointerId: 2, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(inBag as HTMLElement, { pointerId: 2, clientX: 50, clientY: 50 });
    expect(bag()).toBe(0);
  });

  it('removes one from the kresek on tap', () => {
    useSim(servingKopi());
    render(<CounterView />);
    tap(shelfTile());
    tap(shelfTile());
    const inBag = screen
      .getByText(id.counter.kresek)
      .closest('[data-drop]')
      ?.querySelector('button');
    tap(inBag as HTMLElement);
    expect(bag()).toBe(1);
  });

  it('opens a quantity picker on a long press', () => {
    vi.useFakeTimers();
    useSim(servingKopi());
    render(<CounterView />);
    const tile = shelfTile();
    fireEvent.pointerDown(tile, { pointerId: 1, clientX: 10, clientY: 10 });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    fireEvent.pointerUp(tile, { pointerId: 1, clientX: 10, clientY: 10 });
    expect(bag()).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Masukkan 5' }));
    expect(bag()).toBe(5);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks for exact money once, opens the price list and leaves', () => {
    useSim(servingKopi());
    render(<CounterView />);
    const ask = screen.getByRole('button', { name: id.counter.askExact });
    fireEvent.click(ask);
    expect(useGameStore.getState().sim.checkout?.askedExact).toBe(true);
    expect((ask as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: id.counter.prices }));
    expect(useUiStore.getState().overlay).toBe('prices');
    fireEvent.click(screen.getByRole('button', { name: id.counter.leave }));
    expect(useGameStore.getState().sim.player.activity).toBe('free');
  });
});

describe('keyboard shortcuts', () => {
  const press = (code: string, target: Window | Element = window): void => {
    fireEvent.keyDown(target, { code });
  };

  it('toggles the phone with P and closes menus with Escape', () => {
    useSim(bareState());
    renderHook(() => useKeyboard());
    press('KeyP');
    expect(useUiStore.getState().overlay).toBe('phone');
    press('KeyP');
    expect(useUiStore.getState().overlay).toBe('none');
    useUiStore.getState().openPrices();
    press('Escape');
    expect(useUiStore.getState().overlay).toBe('none');
  });

  it('confirms with Enter and leaves the counter with Escape', () => {
    useSim(servingKopi());
    const sales: SimEvent[] = [];
    const off = simEvents.on('sale', (e) => sales.push(e));
    renderHook(() => useKeyboard());
    useGameStore.getState().dispatch({ type: 'checkout/bagAdd', itemId: KOPI, qty: 2 });
    press('Enter');
    expect(sales).toHaveLength(1);
    press('Escape');
    expect(useGameStore.getState().sim.player.activity).toBe('free');
    off();
  });

  it('leaves Enter to a focused button and closes the report first', () => {
    useSim(servingKopi());
    renderHook(() => useKeyboard());
    const button = document.createElement('button');
    document.body.append(button);
    useGameStore.getState().dispatch({ type: 'checkout/bagAdd', itemId: KOPI, qty: 2 });
    press('Enter', button);
    expect(useGameStore.getState().sim.checkout).not.toBeNull();
    button.remove();

    useUiStore.getState().showReport({ report: buildReport(bareState()), cause: 'sleep' });
    press('KeyP');
    expect(useUiStore.getState().overlay).toBe('none');
    press('Escape');
    expect(useUiStore.getState().report).toBeNull();
    expect(useGameStore.getState().sim.player.activity).toBe('counter');
  });
});

describe('DayReport and SalePops', () => {
  it('shows the day sheet, the dozing note and closes on Lanjut', () => {
    const report = buildReport(bareState());
    useUiStore.getState().showReport({ report, cause: 'dozeOff' });
    render(<DayReport />);
    expect(screen.getByRole('dialog', { name: `Laporan Hari ke-${report.day}` })).toBeTruthy();
    expect(screen.getByText(id.report.dozed)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: id.report.continue }));
    expect(useUiStore.getState().report).toBeNull();
  });

  it('pops the takings of a sale and fades it away', () => {
    vi.useFakeTimers();
    render(<SalePops />);
    act(() => simEvents.emit({ type: 'sale', customerId: 1, amount: 7_500, stars: 4 }));
    expect(screen.getByText('+Rp 7.500')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(2_000);
    });
    expect(screen.queryByText('+Rp 7.500')).toBeNull();
  });
});
