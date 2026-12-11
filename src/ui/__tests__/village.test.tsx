// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { JSX } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DUST } from '../../config/game';
import { COUNTER_SPOT, HOME_SPAWN } from '../../content/village';
import { id } from '../../i18n/id';
import {
  atCounter,
  bareState,
  residentsAway,
  serving,
  withStock,
} from '../../sim/__tests__/support/fixtures';
import { atTime } from '../../sim/__tests__/support/run';
import type { GameState } from '../../sim/state';
import { writeDebt } from '../../sim/systems/debt';
import { startCheckout } from '../../sim/systems/checkout';
import { buildReport } from '../../sim/systems/stats';
import { useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { CounterView } from '../counter/CounterView';
import { FoodSheet } from '../food/FoodSheet';
import { useTalk } from '../hooks/useTalk';
import { NeedsBars } from '../hud/NeedsBars';
import { RestOverlay } from '../hud/RestOverlay';
import { BukuUtang } from '../phone/BukuUtang';
import { DayReport, reflection } from '../report/DayReport';
import { TalkSheet } from '../talk/TalkSheet';

const sim = (): GameState => useGameStore.getState().sim;

function useSim(state: GameState): void {
  useGameStore.setState({ sim: state, pauseReasons: [] });
}

const withNeeds = (state: GameState, needs: Partial<GameState['player']['needs']>): GameState => ({
  ...state,
  player: { ...state.player, needs: { ...state.player.needs, ...needs } },
});

/** Noon, Dede outside right next to Pak Darmo at the warung, owing Rp 5.000. */
function chatScene(): GameState {
  const base = withStock(atTime(bareState(), 12), { kopi_sachet: 2 });
  const owed = writeDebt(base, 'dede', [{ itemId: 'kopi_sachet', qty: 1 }], 5_000);
  const dede = { ...owed.npcs.dede, indoors: false, shopping: false, pos: COUNTER_SPOT };
  return {
    ...owed,
    npcs: { ...owed.npcs, dede },
    player: { ...owed.player, pos: COUNTER_SPOT },
  };
}

function TalkHost(): JSX.Element {
  useTalk();
  return <TalkSheet />;
}

beforeEach(() => {
  Element.prototype.setPointerCapture = vi.fn();
  useUiStore.setState({ focus: null, overlay: 'none', phoneApp: 'home', report: null, talk: null });
});

afterEach(cleanup);

describe('NeedsBars', () => {
  it('shows the three needs, flags low ones and opens the food sheet', () => {
    useSim(withNeeds(bareState(), { energi: 80, lapar: 10, haus: 55 }));
    render(<NeedsBars />);
    const lapar = screen.getByRole('meter', { name: 'Kenyang 10 dari 100' });
    expect(lapar.getAttribute('aria-valuenow')).toBe('10');
    expect(lapar.querySelector('[class*="animate-pulse"]')).toBeTruthy();
    expect(screen.getByRole('meter', { name: 'Energi 80 dari 100' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: id.hud.food }));
    expect(useUiStore.getState().overlay).toBe('food');
  });

  it('hides the food button while resting', () => {
    const base = bareState();
    useSim({ ...base, player: { ...base.player, activity: 'resting' } });
    render(<NeedsBars />);
    expect(screen.queryByRole('button', { name: id.hud.food })).toBeNull();
  });
});

describe('FoodSheet', () => {
  it('eats from the shelf at the warung', () => {
    const atShop = withStock(bareState(), { roti: 2, garam: 3 });
    useSim(
      withNeeds({ ...atShop, player: { ...atShop.player, pos: COUNTER_SPOT } }, { lapar: 30 }),
    );
    useUiStore.getState().openFood();
    render(<FoodSheet />);
    expect(screen.getByText(id.food.hint)).toBeTruthy();
    expect(screen.queryByRole('button', { name: `Makan atau minum ${id.items.garam}` })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: `Makan atau minum ${id.items.roti}` }));
    expect(sim().player.needs.lapar).toBeGreaterThan(30);
    expect(sim().stats.today.ownUse).toBeGreaterThan(0);
  });

  it('only lets him eat at the warung or at home', () => {
    const outside = withStock(bareState(), { roti: 2 });
    useSim({ ...outside, player: { ...outside.player, pos: { x: HOME_SPAWN.x + 30, z: 0 } } });
    useUiStore.getState().openFood();
    render(<FoodSheet />);
    expect(screen.getByText(id.food.notHere)).toBeTruthy();
    const roti = screen.getByRole('button', { name: `Makan atau minum ${id.items.roti}` });
    expect((roti as HTMLButtonElement).disabled).toBe(true);
  });

  it('says so when there is nothing to eat', () => {
    useSim(bareState());
    useUiStore.getState().openFood();
    render(<FoodSheet />);
    expect(screen.getByText(id.food.empty)).toBeTruthy();
  });
});

describe('RestOverlay', () => {
  it('shows while he rests and gets him up on Bangun', () => {
    useSim(bareState());
    const { rerender } = render(<RestOverlay />);
    expect(screen.queryByText(id.rest.title)).toBeNull();
    act(() => useGameStore.getState().dispatch({ type: 'player/rest' }));
    rerender(<RestOverlay />);
    expect(screen.getByText(id.rest.title)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: id.rest.wake }));
    expect(sim().player.activity).toBe('free');
  });
});

describe('TalkSheet', () => {
  it('opens on a chat, asks about the debt and adds the reply', () => {
    useSim(chatScene());
    render(<TalkHost />);
    act(() => useGameStore.getState().dispatch({ type: 'npc/talk', npcId: 'dede' }));
    expect(
      screen.getByRole('dialog', { name: `Ngobrol dengan ${id.npcs.names.dede}` }),
    ).toBeTruthy();
    expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBe(
      String(Math.round(sim().npcs.dede.affinity)),
    );
    expect(screen.getByText('Utangnya Rp 5.000')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: id.talk.collectGently }));
    expect(screen.getByText(id.dialogue.darmo.collectGently)).toBeTruthy();
    const lines = useUiStore.getState().talk?.lines ?? [];
    expect(lines.at(-1)?.from).toBe('npc');
    expect(sim().npcs.dede.lastAskDay).toBe(1);
  });

  it('gives a gift once a day and closes on Sudah dulu', () => {
    useSim(chatScene());
    render(<TalkHost />);
    act(() => useGameStore.getState().dispatch({ type: 'npc/talk', npcId: 'dede' }));
    fireEvent.click(screen.getByRole('button', { name: id.talk.gift }));
    expect(screen.getByText(`Kasih apa ke ${id.npcs.names.dede}?`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(id.items.kopi_sachet) }));
    expect(sim().npcs.dede.lastGiftDay).toBe(1);
    const done = screen.getByRole('button', { name: id.talk.giftDone });
    expect((done as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: id.talk.bye }));
    expect(useUiStore.getState().overlay).toBe('none');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('BukuUtang', () => {
  it('lists who owes what and lets a debt go after asking', () => {
    const owed = writeDebt(chatScene(), 'kangAsep', [{ itemId: 'garam', qty: 1 }], 3_000);
    useSim(owed);
    render(<BukuUtang />);
    expect(screen.getByText('Rp 8.000')).toBeTruthy();
    const forgive = screen.getAllByRole('button', { name: id.bukuUtang.forgive });
    expect(forgive).toHaveLength(2);
    fireEvent.click(forgive[0] as HTMLElement);
    fireEvent.click(screen.getByRole('button', { name: id.bukuUtang.no }));
    expect(sim().debts).toHaveLength(2);
    fireEvent.click(
      screen.getAllByRole('button', { name: id.bukuUtang.forgive })[0] as HTMLElement,
    );
    fireEvent.click(screen.getByRole('button', { name: id.bukuUtang.yes }));
    expect(sim().debts).toHaveLength(1);
    expect(screen.getByText(id.bukuUtang.forgiven)).toBeTruthy();
  });

  it('is calm when nobody owes anything', () => {
    useSim(bareState());
    render(<BukuUtang />);
    expect(screen.getByText(id.bukuUtang.empty)).toBeTruthy();
  });
});

describe('CounterView for residents', () => {
  const regular = (overrides: Parameters<typeof atCounter>[3]): GameState =>
    startCheckout(
      atCounter(
        withStock(serving(residentsAway(bareState())), { roti: 4 }),
        [{ itemId: 'roti', qty: 1, price: 5_000 }],
        { 5000: 1 },
        { npcId: 'dede', ...overrides },
      ),
    );

  it('asks to write it down and shows it once accepted', () => {
    useSim(regular({ wantsCredit: true, tender: null }));
    render(<CounterView />);
    expect(screen.getByText(id.npcs.names.dede)).toBeTruthy();
    expect(screen.getByText(id.counter.creditAsk)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: id.counter.creditAccept }));
    expect(sim().checkout?.onCredit).toBe(true);
    expect(screen.getByText(id.counter.onCredit)).toBeTruthy();
  });

  it('hides a vague order until he recalls it', () => {
    useSim(regular({ vague: true }));
    render(<CounterView />);
    expect(screen.getByText(id.counter.vague)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: id.counter.recall }));
    expect(screen.queryByText(id.counter.vague)).toBeNull();
  });

  it('warns about dusty shelves and shaky hands', () => {
    const base = withNeeds(regular({}), { lapar: 5 });
    useSim({ ...base, shop: { ...base.shop, dust: DUST.dirty } });
    render(<CounterView />);
    expect(screen.getByText(id.counter.dusty)).toBeTruthy();
    expect(screen.getByText(id.counter.shaky)).toBeTruthy();
  });
});

describe('DayReport', () => {
  it('reflects on the day', () => {
    const report = buildReport(bareState());
    expect(reflection({ ...report, profit: -1 })).toBe('report.reflect.loss');
    expect(reflection({ ...report, profit: 0 })).toBe('report.reflect.flat');
    expect(reflection({ ...report, profit: 10_000, served: 3, starsTotal: 15 })).toBe(
      'report.reflect.good',
    );
    expect(reflection({ ...report, profit: 10_000, served: 12, starsTotal: 54 })).toBe(
      'report.reflect.great',
    );
  });

  it('names the best seller and the fainting', () => {
    const report = { ...buildReport(bareState()), bestSeller: 'roti' as const };
    useUiStore.getState().showReport({ report, cause: 'faint' });
    render(<DayReport />);
    expect(screen.getByText(`Terlaris hari ini: ${id.items.roti}`)).toBeTruthy();
    expect(screen.getByText(id.report.fainted)).toBeTruthy();
  });
});
