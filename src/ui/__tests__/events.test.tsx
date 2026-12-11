// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ADU_LARIS, DAILY_REWARD } from '../../config/game';
import { COUNTER_SPOT, LOCATIONS } from '../../content/village';
import { interpolate } from '../../i18n';
import { id } from '../../i18n/id';
import { bareState, withStock } from '../../sim/__tests__/support/fixtures';
import { atTime } from '../../sim/__tests__/support/run';
import type { SimEvent } from '../../sim/events';
import type { GameState } from '../../sim/state';
import { simEvents, useGameStore } from '../../store/gameStore';
import { useUiStore } from '../../store/uiStore';
import { FishingOverlay } from '../fishing/FishingOverlay';
import { FoodSheet } from '../food/FoodSheet';
import { formatToastVars, localDateString } from '../format';
import { usePauseForMenus } from '../hooks/usePauseForMenus';
import { AwayOverlay } from '../hud/AwayOverlay';
import { EventChips, FloodCard } from '../hud/EventBanner';
import { interact } from '../interact';
import { SideJobSheet } from '../minigames/SideJobSheet';
import { AduLaris, standings } from '../phone/AduLaris';
import { Hadiah } from '../phone/Hadiah';
import { claimedDays } from '../phone/rewardStatus';
import { Phone } from '../phone/Phone';
import { preloadScreens } from '../lazyScreen';

const sim = (): GameState => useGameStore.getState().sim;

function useSim(state: GameState): void {
  useGameStore.setState({ sim: state, pauseReasons: [] });
}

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
    sideJob: null,
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('event text', () => {
  it('names fish, events and categories in toasts', () => {
    expect(formatToastVars({ fishId: 'nila', eventId: 'jumatan', category: 'sembako' })).toEqual({
      fishId: 'nila',
      eventId: 'jumatan',
      fish: id.fishing.names.nila,
      event: id.events.names.jumatan,
      category: id.categories.sembako,
    });
    expect(formatToastVars({ fishId: 'hiu', eventId: 'pesta', category: 'emas' })).toMatchObject({
      fish: 'hiu',
      event: 'pesta',
      category: 'emas',
    });
  });

  it('writes the local date for the check-in', () => {
    expect(localDateString(new Date(2026, 11, 11, 23, 59))).toBe('2026-12-11');
    expect(localDateString(new Date(2027, 0, 5))).toBe('2027-01-05');
  });
});

describe('the event banner', () => {
  it('lists gatherings, a power cut and dearer goods', () => {
    const friday = atTime({ ...bareState(), clock: { ...bareState().clock, day: 5 } }, 12);
    useSim({
      ...friday,
      world: { ...friday.world, events: [{ id: 'matiListrik', until: friday.clock.t + 3_600 }] },
      market: { ...friday.market, spikes: [{ category: 'sembako', mult: 1.2, untilDay: 9 }] },
    });
    render(<EventChips />);
    expect(screen.getByText(new RegExp(id.events.names.jumatan))).toBeTruthy();
    expect(screen.getByText(interpolate(id.events.power, { time: '13:00' }))).toBeTruthy();
    expect(
      screen.getByText(interpolate(id.events.spike, { category: id.categories.sembako, pct: 20 })),
    ).toBeTruthy();
  });

  it('shows nothing on a quiet day', () => {
    useSim(atTime(bareState(), 9));
    const { container } = render(<EventChips />);
    expect(container.innerHTML).toBe('');
  });

  it('lets him lift the low goods when the water comes', () => {
    const start = withStock(atTime(bareState(), 15), { beras_liter: 5 });
    useSim({
      ...start,
      player: { ...start.player, pos: COUNTER_SPOT },
      world: { ...start.world, flood: { deadline: start.clock.t + 3_600, lifted: false } },
    });
    render(<FloodCard />);
    fireEvent.click(button(id.events.flood.lift));
    expect(sim().world.flood?.lifted).toBe(true);
    expect(screen.getByText(id.events.flood.lifted)).toBeTruthy();
  });

  it('hides the flood card when there is no flood', () => {
    useSim(bareState());
    const { container } = render(<FloodCard />);
    expect(container.innerHTML).toBe('');
  });
});

describe('being away', () => {
  it('says where he is and until when', () => {
    const start = atTime(bareState(), 19);
    useSim({
      ...start,
      player: {
        ...start.player,
        activity: 'away',
        away: { reason: { kind: 'job', id: 'les' }, until: start.clock.t + 3_600 },
      },
    });
    render(<AwayOverlay />);
    expect(
      screen.getByText(interpolate(id.events.away.job, { job: id.jobs.names.les })),
    ).toBeTruthy();
    expect(screen.getByText(interpolate(id.events.until, { time: '20:00' }))).toBeTruthy();
    cleanup();
    useSim({
      ...start,
      player: {
        ...start.player,
        activity: 'away',
        away: { reason: { kind: 'event', id: 'pengajian' }, until: start.clock.t },
      },
    });
    render(<AwayOverlay />);
    expect(
      screen.getByText(interpolate(id.events.away.event, { event: id.events.names.pengajian })),
    ).toBeTruthy();
  });
});

describe('fishing', () => {
  const onLine = (bitten: boolean): GameState => {
    const start = atTime(bareState(), 8);
    return {
      ...start,
      player: {
        ...start.player,
        activity: 'fishing',
        pantry: { wader: 2 },
        fishing: { fish: 'nila', biteAt: start.clock.t + 600, bitten },
      },
    };
  };

  it('waits for a bite and can reel in early', () => {
    useSim(onLine(false));
    render(<FishingOverlay />);
    expect(screen.getByText(id.fishing.waiting)).toBeTruthy();
    expect(screen.getByText(`${id.fishing.names.wader} ×2`)).toBeTruthy();
    fireEvent.click(button(id.fishing.stop));
    expect(sim().player.activity).toBe('free');
  });

  it('pauses the clock for the reel and reports the catch', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    useSim(onLine(true));
    renderHook(() => usePauseForMenus());
    render(<FishingOverlay />);
    expect(useGameStore.getState().pauseReasons).toContain('menu');
    expect(screen.getByRole('dialog', { name: id.fishing.bite })).toBeTruthy();
    // Left alone, the fish gets away.
    for (let i = 0; i < 40 && sim().player.fishing; i += 1) {
      act(() => {
        vi.advanceTimersByTime(500);
      });
    }
    expect(sim().player.fishing).toBeNull();
    expect(sim().player.pantry.nila).toBeUndefined();
  });

  it('grills a caught fish from the food sheet', () => {
    const start = atTime(bareState(), 12);
    useSim({
      ...start,
      player: {
        ...start.player,
        pos: COUNTER_SPOT,
        pantry: { lele: 1 },
        needs: { ...start.player.needs, lapar: 20 },
      },
    });
    useUiStore.getState().openFood();
    render(<FoodSheet />);
    fireEvent.click(
      button(new RegExp(interpolate(id.fishing.grill, { fish: id.fishing.names.lele }))),
    );
    expect(sim().player.pantry.lele).toBe(0);
    expect(sim().player.needs.lapar).toBeGreaterThan(20);
  });
});

describe('side jobs', () => {
  const atLes = (energi: number): GameState => {
    const start = atTime(bareState(), 19);
    return {
      ...start,
      player: {
        ...start.player,
        pos: LOCATIONS.posRonda,
        needs: { ...start.player.needs, energi },
      },
    };
  };

  it('says why a job cannot start instead of opening it', () => {
    useSim(atLes(5));
    useUiStore.setState({ focus: 'kerjaLes' });
    const seen: SimEvent[] = [];
    const off = simEvents.on('toast', (e) => seen.push(e));
    interact();
    off();
    expect(useUiStore.getState().overlay).toBe('none');
    expect(seen).toEqual([{ type: 'toast', key: 'toast.job.tired', tone: 'info' }]);
  });

  it('plays the quiz and pays for the result', () => {
    useSim(atLes(80));
    useUiStore.setState({ focus: 'kerjaLes' });
    interact();
    expect(useUiStore.getState()).toMatchObject({ overlay: 'sideJob', sideJob: 'les' });
    render(<SideJobSheet />);
    fireEvent.click(button(id.jobs.start));
    for (let n = 0; n < 5; n += 1) {
      const sum = screen.getByText(/= \?$/).textContent ?? '';
      const [a = 0, op = '+', b = 0] = sum
        .split(' ')
        .map((p) => (/^\d+$/.test(p) ? Number(p) : p)) as [number, string, number];
      const answer = op === '+' ? a + b : op === '−' ? a - b : a * b;
      fireEvent.click(button(String(answer)));
    }
    expect(screen.getByText(interpolate(id.jobs.score, { pct: 100 }))).toBeTruthy();
    const before = sim().wallet.savings;
    fireEvent.click(button(id.jobs.done));
    expect(sim().wallet.savings).toBe(before + 30_000);
    expect(sim().player.activity).toBe('away');
    expect(useUiStore.getState().overlay).toBe('none');
  });

  it('can be put off from the intro', () => {
    useSim(atLes(80));
    useUiStore.getState().openSideJob('gas');
    render(<SideJobSheet />);
    expect(screen.getByText(id.jobs.about.gas)).toBeTruthy();
    fireEvent.click(button(id.jobs.cancel));
    expect(useUiStore.getState()).toMatchObject({ overlay: 'none', sideJob: null });
  });
});

describe('the Hadiah app', () => {
  const today = localDateString(new Date());

  it('counts the days already ticked off', () => {
    expect(claimedDays({ lastClaim: null, streak: 0 }, '2026-12-11')).toBe(0);
    expect(claimedDays({ lastClaim: '2026-12-10', streak: 6 }, '2026-12-11')).toBe(6);
    expect(claimedDays({ lastClaim: '2026-12-11', streak: 7 }, '2026-12-11')).toBe(7);
    expect(claimedDays({ lastClaim: '2026-12-01', streak: 7 }, '2026-12-11')).toBe(0);
  });

  it('badges the phone until today is claimed, then pays the day', () => {
    useSim(bareState());
    useUiStore.getState().openPhone();
    render(<Phone />);
    expect(screen.getByLabelText(id.phone.badgeReward)).toBeTruthy();
    cleanup();
    render(<Hadiah />);
    fireEvent.click(button(new RegExp(id.hadiah.claim)));
    expect(sim().rewards).toEqual({ lastClaim: today, streak: 1 });
    expect(sim().wallet.savings).toBe(bareState().wallet.savings + DAILY_REWARD.daily);
    expect(screen.getByText(id.hadiah.claimed, { selector: 'p' })).toBeTruthy();
  });

  it('lets him wear and take off the sarung', () => {
    const start = bareState();
    useSim({
      ...start,
      rewards: { lastClaim: today, streak: 30 },
      player: { ...start.player, cosmetics: ['sarungKotak'], outfit: 'sarungKotak' },
    });
    render(<Hadiah />);
    const item = id.hadiah.cosmetics.sarungKotak;
    fireEvent.click(button(interpolate(id.hadiah.takeOff, { item })));
    expect(sim().player.outfit).toBeNull();
    fireEvent.click(button(interpolate(id.hadiah.wear, { item })));
    expect(sim().player.outfit).toBe('sarungKotak');
  });
});

describe('the Adu Laris app', () => {
  it('ranks Pak Darmo among the rivals, ties going to them', () => {
    const state = bareState();
    const rows = standings(state, 0);
    expect(rows).toHaveLength(4);
    expect(rows[3]?.you).toBe(true);
    expect(standings(state, 999)[0]?.you).toBe(true);
  });

  it('runs a one-minute sprint and sends the result', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    useSim(bareState());
    render(<AduLaris />);
    fireEvent.click(button(id.aduLaris.start));
    expect(screen.getByText(id.aduLaris.tapHint)).toBeTruthy();
    for (let i = 0; i < 70; i += 1) {
      act(() => {
        vi.advanceTimersByTime(1_000);
      });
    }
    expect(screen.getByText(interpolate(id.aduLaris.score, { score: 0 }))).toBeTruthy();
    fireEvent.click(button(id.aduLaris.finish));
    expect(sim().aduLaris.last?.rank).toBe(4);
    expect(sim().wallet.savings).toBe(bareState().wallet.savings + (ADU_LARIS.prizes[3] ?? 0));
    expect(screen.getByText(id.aduLaris.doneToday)).toBeTruthy();
    expect(screen.getByText(interpolate(id.aduLaris.rank, { rank: 4 }))).toBeTruthy();
  });

  it('celebrates a weekly title', () => {
    const start = bareState();
    useSim({
      ...start,
      aduLaris: {
        last: { day: 1, score: 120, rank: 1, prize: 50_000 },
        week: 0,
        weekBest: 120,
        titles: [0],
      },
    });
    render(<AduLaris />);
    expect(screen.getByText(id.aduLaris.titleWon)).toBeTruthy();
    expect(screen.getByText(interpolate(id.aduLaris.weekBest, { score: 120 }))).toBeTruthy();
  });
});
