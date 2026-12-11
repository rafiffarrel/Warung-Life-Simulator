// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PROGRESSION, TUITION } from '../../config/game';
import { ITEM_LIST, type ItemId } from '../../content/items';
import { LANDLORD_SPOT } from '../../content/village';
import { interpolate } from '../../i18n';
import { id } from '../../i18n/id';
import {
  atCounter,
  bareState,
  serving,
  withDrawer,
  withStock,
} from '../../sim/__tests__/support/fixtures';
import { atTime } from '../../sim/__tests__/support/run';
import type { GameState } from '../../sim/state';
import { startCheckout } from '../../sim/systems/checkout';
import { tuitionFor } from '../../sim/systems/bills';
import { addToday } from '../../sim/systems/stats';
import { sinceNow } from '../../sim/systems/tasks';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { CounterView } from '../counter/CounterView';
import { groupDigits } from '../counter/Payments';
import { formatRupiah } from '../format';
import { usePauseForMenus } from '../hooks/usePauseForMenus';
import { TopBar } from '../hud/TopBar';
import { Phone } from '../phone/Phone';
import { DaySheet } from '../report/DaySheet';
import { CelenganSheet } from '../places/CelenganSheet';
import { LandlordSheet } from '../places/LandlordSheet';
import { LevelSheet } from '../progress/LevelSheet';
import { LevelUp, useLevelUp } from '../progress/LevelUp';
import { StoryScene } from '../story/StoryScene';
import { TalkSheet } from '../talk/TalkSheet';
import { preloadScreens } from '../lazyScreen';

const sim = (): GameState => useGameStore.getState().sim;

function useSim(state: GameState): void {
  useGameStore.setState({ sim: state, pauseReasons: [] });
}

const rich = (state: GameState, savings = 30_000_000): GameState => ({
  ...state,
  wallet: { ...state.wallet, savings },
});

const button = (name: string | RegExp): HTMLElement => screen.getByRole('button', { name });

// Code-split screens render at once in tests, as they do once preloaded in the game.
beforeAll(preloadScreens);

beforeEach(() => {
  useUiStore.setState({
    focus: null,
    overlay: 'none',
    phoneApp: 'home',
    report: null,
    levelUp: null,
    tracking: null,
    talk: null,
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('the phone', () => {
  it('has every app, with badges for boxes, unread messages and rent', () => {
    const start = bareState();
    useSim({
      ...start,
      bills: { ...start.bills, rentOwed: 50_000 },
      story: {
        ...start.story,
        messages: [
          { id: 's1a', from: 'raka', day: 1, tone: 'warm', read: false },
          { id: 's1b', from: 'raka', day: 2, tone: 'warm', read: false },
        ],
      },
    });
    useUiStore.getState().openPhone();
    render(<Phone />);
    for (const name of Object.values(id.phone.apps)) expect(button(new RegExp(name))).toBeTruthy();
    expect(screen.getByLabelText(interpolate(id.phone.badgeUnread, { n: 2 }))).toBeTruthy();
    fireEvent.click(button(new RegExp(id.phone.apps.pesan)));
    expect(screen.getByText(/Raka sudah isi formulir/)).toBeTruthy();
    expect(sim().story.messages.every((m) => m.read)).toBe(true);
  });

  it('buys a renovation from the Renovasi app', () => {
    useSim(rich(bareState()));
    useUiStore.getState().openPhone('renovasi');
    render(<Phone />);
    fireEvent.click(
      screen.getByLabelText(
        interpolate(id.renovasi.buyLabel, {
          upgrade: id.upgrades.names.rak_1,
          price: formatRupiah(150_000),
        }),
      ),
    );
    expect(sim().progression.upgrades).toContain('rak_1');
  });

  it('sends the UKT and repays the koperasi from Tagihan', () => {
    const start = atTime(rich(bareState(), 3_000_000), 10);
    useSim({ ...start, bills: { ...start.bills, coopLoan: 80_000 } });
    useUiStore.getState().openPhone('tagihan');
    render(<Phone />);
    fireEvent.click(button(id.tagihan.uktPay));
    expect(sim().bills.semester).toBe(2);
    fireEvent.click(button(interpolate(id.tagihan.coopRepay, { amount: formatRupiah(50_000) })));
    expect(sim().bills.coopLoan).toBe(30_000);
  });

  it('tops up the pulsa deposit and lists goods waiting for the kulkas', () => {
    const start = rich(bareState(), 500_000);
    useSim({ ...start, progression: { ...start.progression, level: PROGRESSION.maxLevel } });
    useUiStore.getState().openPhone('belanja');
    render(<Phone />);
    fireEvent.click(
      button(interpolate(id.belanja.digital.topUp, { amount: formatRupiah(50_000) })),
    );
    expect(sim().wallet.digital).toBe(50_000);
    expect(
      screen.getAllByText(
        interpolate(id.belanja.needsUpgrade, { upgrade: id.upgrades.names.kulkas }),
      ).length,
    ).toBeGreaterThan(0);
  });

  it('shows missions and marks a resident on the map', () => {
    const start = atTime(bareState(), 10);
    useSim({
      ...start,
      missions: {
        ...start.missions,
        active: { ujang_kopi: { step: 1, since: sinceNow(start) } },
      },
    });
    useUiStore.getState().openPhone('misi');
    render(<Phone />);
    fireEvent.click(screen.getByRole('tab', { name: id.misi.tabs.warga }));
    expect(screen.getByText(id.missions.title.ujang_kopi)).toBeTruthy();
    fireEvent.click(button(id.misi.showOnMap));
    expect(useUiStore.getState().tracking).toEqual({ kind: 'npc', npcId: 'mangUjang' });
    expect(useUiStore.getState().phoneApp).toBe('peta');
    expect(screen.getByText(new RegExp(id.npcs.names.mangUjang))).toBeTruthy();
    fireEvent.click(button(id.peta.clear));
    expect(useUiStore.getState().tracking).toBeNull();
    expect(screen.getByText(id.peta.noTarget)).toBeTruthy();
  });
});

describe('levels', () => {
  it('open from the level chip, and level up with a celebration once ready', () => {
    const shelf = Object.fromEntries(
      ITEM_LIST.filter((i) => i.category !== 'digital' && i.unlockLevel === 1)
        .slice(0, 10)
        .map((i) => [i.id, 2]),
    ) as Partial<Record<ItemId, number>>;
    const ready = addToday(withStock({ ...bareState(), reputation: 50 }, shelf), { served: 40 });
    useSim({ ...ready, progression: { ...ready.progression, readyNoted: true } });
    renderHook(() => useLevelUp());
    render(
      <>
        <TopBar />
        <LevelSheet />
        <LevelUp />
      </>,
    );
    fireEvent.click(
      screen.getByLabelText(`${interpolate(id.level.chipLabel, { level: 1 })} ${id.level.ready}`),
    );
    fireEvent.click(button(interpolate(id.level.levelUp, { level: 2 })));
    expect(sim().progression.level).toBe(2);
    expect(screen.getByText(interpolate(id.level.celebrate, { level: 2 }))).toBeTruthy();
    fireEvent.click(button(id.level.ok));
    expect(useUiStore.getState().levelUp).toBeNull();
  });
});

describe('places', () => {
  it('the celengan takes and returns money at home', () => {
    useSim(rich(bareState(), 200_000));
    useUiStore.getState().openSheet('jar');
    render(<CelenganSheet />);
    fireEvent.click(button(interpolate(id.celengan.deposit, { amount: formatRupiah(100_000) })));
    expect(sim().wallet.jar).toBe(100_000);
    expect(
      screen.getByText(
        interpolate(id.celengan.saved, { pct: Math.round((100_000 / tuitionFor(1)) * 100) }),
      ),
    ).toBeTruthy();
    fireEvent.click(button(interpolate(id.celengan.withdraw, { amount: formatRupiah(50_000) })));
    expect(sim().wallet.jar).toBe(50_000);
  });

  it('Haji Rohman takes the rent and, at the top level, sells the kiosk after a yes', () => {
    const start = rich(bareState());
    useSim({
      ...start,
      player: { ...start.player, pos: LANDLORD_SPOT },
      bills: { ...start.bills, rentOwed: 50_000 },
      progression: { ...start.progression, level: PROGRESSION.maxLevel },
    });
    useUiStore.getState().openSheet('landlord');
    render(<LandlordSheet />);
    const buy = button(
      interpolate(id.landlord.kioskBuy, { price: formatRupiah(PROGRESSION.kioskPrice) }),
    );
    expect(buy).toHaveProperty('disabled', true);
    fireEvent.click(button(interpolate(id.landlord.pay, { amount: formatRupiah(50_000) })));
    expect(sim().bills.rentOwed).toBe(0);
    fireEvent.click(buy);
    fireEvent.click(button(id.landlord.no));
    expect(sim().progression.kioskOwned).toBe(false);
    fireEvent.click(
      button(interpolate(id.landlord.kioskBuy, { price: formatRupiah(PROGRESSION.kioskPrice) })),
    );
    fireEvent.click(button(id.landlord.yes));
    expect(sim().progression.kioskOwned).toBe(true);
    expect(screen.getByText(id.landlord.kioskOwned)).toBeTruthy();
  });
});

describe('story', () => {
  it('plays a semester scene line by line and pauses the clock meanwhile', () => {
    const start = bareState();
    useSim({
      ...start,
      story: { ...start.story, pending: { beat: 'diterima', variant: 'normal' } },
    });
    renderHook(() => usePauseForMenus());
    expect(useGameStore.getState().pauseReasons).toContain('menu');
    render(<StoryScene />);
    expect(screen.getByText(id.story.beats.diterima.normal.l0)).toBeTruthy();
    for (let i = 0; i < 3; i += 1) fireEvent.click(button(id.story.continue));
    expect(screen.getByText(id.story.beats.diterima.normal.l3)).toBeTruthy();
    fireEvent.click(button(id.story.done));
    expect(sim().story).toMatchObject({ pending: null, seen: ['diterima'] });
    expect(useGameStore.getState().pauseReasons).not.toContain('menu');
  });

  it('shows the ending once, then free play goes on', () => {
    const start = bareState();
    useSim({ ...start, won: true, bills: { ...start.bills, semester: TUITION.semesters + 1 } });
    render(<StoryScene />);
    fireEvent.click(button(id.story.ending.freePlay));
    expect(sim().story.endingSeen).toBe(true);
    expect(screen.queryByText(id.story.ending.title)).toBeNull();
  });
});

describe('the counter', () => {
  const kopi = { itemId: 'kopi_sachet' as const, qty: 1, price: 2_000 };

  it('takes QRIS after the customer scans, without the change tray', () => {
    vi.useFakeTimers();
    const stocked = withDrawer(withStock(serving(bareState()), { kopi_sachet: 4 }), { 1000: 2 });
    useSim(startCheckout(atCounter(stocked, [kopi], {}, { qris: true, tender: null })));
    render(<CounterView />);
    expect(screen.queryByLabelText(id.counter.drawer)).toBeNull();
    expect(screen.getByText(id.counter.qris)).toBeTruthy();
    const tile = screen.getByText(id.items.kopi_sachet, { selector: 'span' }).closest('button');
    if (!tile) throw new Error('no shelf tile');
    fireEvent.pointerDown(tile, { pointerId: 1, clientX: 5, clientY: 5 });
    fireEvent.pointerUp(tile, { pointerId: 1, clientX: 5, clientY: 5 });
    fireEvent.click(button(id.counter.done));
    expect(screen.getByText(id.counter.qrisScan)).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByText(id.counter.qrisPaid)).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(sim().stats.today.served).toBe(1);
  });

  it('sends pulsa by typing the customer’s number', () => {
    const number = '081234567890';
    const base = withDrawer(serving(bareState()), { 1000: 5 });
    const state = { ...base, wallet: { ...base.wallet, digital: 50_000 } };
    useSim(
      startCheckout(
        atCounter(
          state,
          [{ itemId: 'pulsa_10k', qty: 1, price: 12_000 }],
          { 10000: 1, 2000: 1 },
          {
            digital: { itemId: 'pulsa_10k', number },
          },
        ),
      ),
    );
    render(<CounterView />);
    expect(screen.getByText(groupDigits(number))).toBeTruthy();
    const send = button(id.counter.digital.send);
    expect(send).toHaveProperty('disabled', true);
    fireEvent.click(button(interpolate(id.counter.digital.key, { n: 9 })));
    fireEvent.click(button(id.counter.digital.backspace));
    for (const digit of number)
      fireEvent.click(button(interpolate(id.counter.digital.key, { n: digit })));
    fireEvent.click(send);
    expect(sim().checkout?.bag.pulsa_10k).toBe(1);
    expect(screen.getByText(id.counter.digital.sent)).toBeTruthy();
  });
});

describe('a chat about a side-story', () => {
  it('hands over the goods it asks for', () => {
    const start = atTime(withStock(bareState(), { kopi_sachet: 10 }), 10);
    const npc = { ...start.npcs.mangUjang, indoors: false, shopping: false };
    useSim({
      ...start,
      npcs: { ...start.npcs, mangUjang: npc },
      player: { ...start.player, pos: npc.pos },
      missions: { ...start.missions, active: { ujang_kopi: { step: 1, since: sinceNow(start) } } },
    });
    useUiStore.getState().openTalk('mangUjang', 'none', 'talk.bye');
    render(<TalkSheet />);
    expect(
      screen.getByText(interpolate(id.talk.mission, { title: id.missions.title.ujang_kopi })),
    ).toBeTruthy();
    fireEvent.click(
      button(new RegExp(interpolate(id.misi.deliver, { qty: 6, item: id.items.kopi_sachet }))),
    );
    expect(sim().missions.done).toContain('ujang_kopi');
  });
});

describe('Buku Kas', () => {
  it('lists rent, UKT, the celengan, renovations and mission prizes', () => {
    const { today } = addToday(bareState(), {
      rent: 50_000,
      tuition: 1_000_000,
      jarIn: -20_000,
      investment: 150_000,
      rewards: 25_000,
    }).stats;
    render(<DaySheet stats={today} />);
    expect(screen.getByText(`−${formatRupiah(50_000)}`)).toBeTruthy();
    expect(screen.getByText(`+${formatRupiah(20_000)}`)).toBeTruthy();
    expect(screen.getByText(`+${formatRupiah(25_000)}`)).toBeTruthy();
    for (const label of [
      id.bukuKas.rent,
      id.bukuKas.tuition,
      id.bukuKas.jarIn,
      id.bukuKas.investment,
      id.bukuKas.rewards,
    ]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });
});
