// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest';
import { App } from '../../App';
import { HOME_SPAWN } from '../../content/village';
import { makeSaveFile } from '../../save/schema';
import { defaultSettings } from '../../save/settings';
import { readSlot, SETTINGS_KEY, SLOT_IDS, writeSlot, type SlotId } from '../../save/storage';
import { encodeWarungCode } from '../../save/warungCode';
import { createInitialState, type GameState } from '../../sim/state';
import { sinceNow } from '../../sim/systems/tasks';
import { dayStartTime } from '../../sim/time';
import { useGameStore } from '../../store/gameStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useUiStore } from '../../store/uiStore';
import { Typewriter } from '../components/Typewriter';
import { ErrorBoundary } from '../ErrorBoundary';
import { TutorialCard } from '../hud/TutorialCard';
import { SettingsPanel } from '../settings/SettingsPanel';
import { preloadScreens } from '../lazyScreen';

vi.mock('../../world/Scene', () => ({
  Scene: () => <div data-testid="scene" />,
}));

const button = (name: string | RegExp): HTMLElement => screen.getByRole('button', { name });
const sim = (): GameState => useGameStore.getState().sim;

/** A new game moved on to the morning of `day`. */
function onDay(day: number, seed = 4): GameState {
  const state = createInitialState(seed);
  return { ...state, clock: { day, t: dayStartTime(day) } };
}

function store(slot: SlotId, state: GameState, iso = '2026-08-03T09:00:00.000Z'): void {
  writeSlot(slot, makeSaveFile(state, '2026-08-01T00:00:00.000Z', new Date(iso)));
}

function inGame(state: GameState): void {
  useGameStore.setState({ sim: state, pauseReasons: [] });
  useUiStore.setState({ screen: 'game' });
}

// Code-split screens render at once in tests, as they do once preloaded in the game.
beforeAll(preloadScreens);

beforeEach(() => {
  localStorage.clear();
  useUiStore.setState({
    screen: 'title',
    overlay: 'none',
    phoneApp: 'home',
    report: null,
    levelUp: null,
    talk: null,
    tracking: null,
    sideJob: null,
    focus: null,
    walking: false,
  });
  useGameStore.setState({ sim: createInitialState(1), pauseReasons: [] });
  useSettingsStore.setState({ settings: defaultSettings(false) });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('title screen', () => {
  it('offers a new game, loading and settings, and no Lanjutkan without saves', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Warung Kampung' })).toBeTruthy();
    expect(button('Main Baru')).toBeTruthy();
    expect(button('Muat')).toBeTruthy();
    expect(button('Pengaturan')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Lanjutkan/ })).toBeNull();
    expect(screen.queryByTestId('scene')).toBeNull();
  });

  it('starts a new game with the first-day guide and saves it at once', () => {
    render(<App />);
    fireEvent.click(button('Main Baru'));
    expect(screen.getByTestId('scene')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Hari pertama' })).toBeTruthy();
    expect(screen.getByText('Pesan barang')).toBeTruthy();
    const auto = readSlot('auto');
    expect(auto.kind === 'ok' && auto.file.state.clock.day).toBe(1);
  });

  it('continues the latest save', () => {
    store('auto', onDay(3), '2026-08-03T09:00:00.000Z');
    store(2, onDay(5), '2026-08-04T09:00:00.000Z');
    render(<App />);
    fireEvent.click(button(/Lanjutkan Hari ke-5 · Rp 900\.000/));
    expect(screen.getByText('Hari ke-5')).toBeTruthy();
  });

  it('asks before a new game replaces the autosave', () => {
    store('auto', onDay(3));
    render(<App />);
    fireEvent.click(button('Main Baru'));
    const dialog = screen.getByRole('alertdialog', { name: 'Mulai permainan baru?' });
    expect(dialog.textContent).toContain('Hari ke-3');
    fireEvent.click(button('Batal'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    fireEvent.click(button('Main Baru'));
    fireEvent.click(button('Mulai'));
    expect(screen.getByText('Hari ke-1')).toBeTruthy();
  });

  it('lists the slots to load or delete', () => {
    store(1, onDay(2));
    localStorage.setItem('wk:save:3', '{broken');
    render(<App />);
    fireEvent.click(button('Muat'));
    expect(screen.getByText('Simpanan rusak')).toBeTruthy();
    fireEvent.click(button('Hapus Slot 3'));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Hapus' }));
    expect(readSlot(3)).toEqual({ kind: 'empty' });
    expect(screen.queryByText('Simpanan rusak')).toBeNull();
    expect(within(screen.getByRole('dialog')).getByText(/Hari ke-2/)).toBeTruthy();
  });
});

describe('pause menu and saving', () => {
  it('opens with Escape, pauses the clock and resumes', () => {
    inGame(onDay(2));
    render(<App />);
    fireEvent.keyDown(window, { code: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Jeda' })).toBeTruthy();
    expect(useGameStore.getState().pauseReasons).toContain('menu');
    fireEvent.click(button('Lanjut main'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(useGameStore.getState().pauseReasons).toEqual([]);
  });

  it('saves into a slot, asking before it overwrites one', () => {
    inGame(onDay(2));
    store(2, onDay(7));
    render(<App />);
    fireEvent.click(button('Jeda'));
    fireEvent.click(button('Simpan permainan'));
    fireEvent.click(button('Simpan Slot 1'));
    expect(screen.getByText('Tersimpan di slot 1.')).toBeTruthy();
    const one = readSlot(1);
    expect(one.kind === 'ok' && one.file.state.clock.day).toBe(2);

    fireEvent.click(button('Simpan Slot 2'));
    expect(screen.getByRole('alertdialog', { name: 'Timpa slot 2?' }).textContent).toContain(
      'Hari ke-7',
    );
    fireEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Simpan' }),
    );
    const two = readSlot(2);
    expect(two.kind === 'ok' && two.file.state.clock.day).toBe(2);
  });

  it('autosaves and returns to the title', () => {
    inGame(onDay(6));
    render(<App />);
    fireEvent.click(button('Jeda'));
    fireEvent.click(button('Ke menu utama'));
    expect(button(/Lanjutkan Hari ke-6/)).toBeTruthy();
  });

  it('autosaves after a purchase', () => {
    inGame(onDay(2));
    render(<App />);
    act(() => {
      useGameStore.getState().dispatch({
        type: 'market/order',
        lines: [{ itemId: 'teh_celup', qty: 1 }],
        method: 'ojek',
      });
    });
    return waitFor(() => {
      const auto = readSlot('auto');
      expect(auto.kind === 'ok' && auto.file.state.orders.length).toBe(1);
    });
  });
});

describe('settings', () => {
  it('changes volumes, text speed and graphics and keeps them', () => {
    render(<SettingsPanel onReset={vi.fn()} />);
    fireEvent.change(screen.getByRole('slider', { name: /Musik/ }), { target: { value: '30' } });
    fireEvent.click(within(screen.getByRole('group', { name: 'Grafis' })).getByText('Rendah'));
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Kecepatan teks' })).getByText('Lambat'),
    );
    expect(useSettingsStore.getState().settings).toMatchObject({
      music: 0.3,
      graphics: 'low',
      textSpeed: 'slow',
    });
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}')).toMatchObject({
      graphics: 'low',
    });
    expect(button('Rendah').getAttribute('aria-pressed')).toBe('true');
  });

  it('hides the in-game tools on the title screen', () => {
    render(<SettingsPanel onReset={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Pak Darmo nyangkut? Pindahkan' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Salin Kode Warung' })).toBeNull();
    expect(button('Masukkan Kode Warung')).toBeTruthy();
  });

  it('deletes every save after asking, and keeps the settings', () => {
    for (const slot of SLOT_IDS) store(slot, onDay(2));
    useSettingsStore.getState().update({ sfx: 0.4 });
    const onReset = vi.fn();
    render(<SettingsPanel onReset={onReset} />);
    fireEvent.click(button('Hapus semua simpanan'));
    fireEvent.click(button('Ya, hapus semua'));
    for (const slot of SLOT_IDS) expect(readSlot(slot)).toEqual({ kind: 'empty' });
    expect(localStorage.getItem(SETTINGS_KEY)).not.toBeNull();
    expect(onReset).toHaveBeenCalledOnce();
  });

  it('moves a stuck Pak Darmo home', () => {
    const lost = onDay(2);
    inGame({ ...lost, player: { ...lost.player, pos: { x: 50, z: 50 } } });
    const onRescue = vi.fn();
    render(<SettingsPanel onReset={vi.fn()} onRescue={onRescue} />);
    fireEvent.click(button('Pak Darmo nyangkut? Pindahkan'));
    expect(sim().player.pos).toEqual(HOME_SPAWN);
    expect(onRescue).toHaveBeenCalledOnce();
  });

  it('is an app on the phone', () => {
    inGame(onDay(2));
    useUiStore.getState().openPhone();
    render(<App />);
    fireEvent.click(button('Pengaturan'));
    expect(screen.getByRole('group', { name: 'Grafis' })).toBeTruthy();
  });
});

describe('Kode Warung', () => {
  let clipboard: MockInstance<(text: string) => Promise<void>>;

  beforeEach(() => {
    const writeText = (): Promise<void> => Promise.resolve();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    clipboard = vi.spyOn(navigator.clipboard, 'writeText');
  });

  it('copies the current game as a code', async () => {
    inGame(onDay(3));
    render(<SettingsPanel onReset={vi.fn()} onRescue={vi.fn()} />);
    fireEvent.click(button('Salin Kode Warung'));
    const area = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Kode Warung' });
    await waitFor(() => expect(area.value).toMatch(/^WK1\./));
    fireEvent.click(button('Salin'));
    await waitFor(() => expect(screen.getByText('Kode Warung sudah disalin.')).toBeTruthy());
    expect(clipboard).toHaveBeenCalledWith(area.value);
  });

  it('checks a pasted code and loads it as the current game', async () => {
    const code = await encodeWarungCode(
      makeSaveFile(onDay(9, 77), '2026-08-01T00:00:00.000Z', new Date('2026-08-09T00:00:00Z')),
    );
    render(<App />);
    fireEvent.click(button('Muat'));
    fireEvent.click(button('Masukkan Kode Warung'));
    fireEvent.change(screen.getByRole('textbox', { name: 'Masukkan Kode Warung' }), {
      target: { value: `  ${code}\n` },
    });
    fireEvent.click(button('Periksa kode'));
    await screen.findByText('Kode benar: Hari ke-9 · Rp 900.000, level 1.');
    fireEvent.click(button('Muat kode ini'));
    expect(sim().clock.day).toBe(9);
    expect(sim().seed).toBe(77);
    const auto = readSlot('auto');
    expect(auto.kind === 'ok' && auto.file.state.seed).toBe(77);
  });

  it('explains what is wrong with a bad code', async () => {
    render(<App />);
    fireEvent.click(button('Muat'));
    fireEvent.click(button('Masukkan Kode Warung'));
    fireEvent.change(screen.getByRole('textbox', { name: 'Masukkan Kode Warung' }), {
      target: { value: 'halo pak' },
    });
    fireEvent.click(button('Periksa kode'));
    await screen.findByText('Ini bukan Kode Warung. Kodenya selalu diawali "WK1.".');
    expect(screen.queryByRole('button', { name: 'Muat kode ini' })).toBeNull();
  });
});

describe('first-day guide', () => {
  it('shows the step with a shortcut to Belanja', () => {
    inGame(createInitialState(2));
    render(<TutorialCard />);
    expect(screen.getByText('Langkah 1 dari 6', { exact: false })).toBeTruthy();
    fireEvent.click(button('Buka Belanja'));
    expect(useUiStore.getState()).toMatchObject({ overlay: 'phone', phoneApp: 'belanja' });
  });

  it('counts customers on the serving step and shows the counter on the map', () => {
    const base = createInitialState(2);
    const start = { ...base, shop: { ...base.shop, open: true } };
    const serving: GameState = {
      ...start,
      tutorial: { status: 'active', step: 'serve', since: sinceNow(start), day: 1 },
      stats: { ...start.stats, today: { ...start.stats.today, served: 1 } },
    };
    inGame(serving);
    render(<TutorialCard />);
    expect(screen.getByText(/Sudah 1 dari 3 pembeli/)).toBeTruthy();
    fireEvent.click(button('Tunjukkan'));
    expect(useUiStore.getState().tracking).toMatchObject({ kind: 'place' });
    expect(useUiStore.getState().phoneApp).toBe('peta');
  });

  it('can be skipped after a confirmation', () => {
    inGame(createInitialState(2));
    render(<TutorialCard />);
    fireEvent.click(button('Lewati panduan'));
    fireEvent.click(button('Lewati'));
    expect(sim().tutorial).toEqual({ status: 'skipped' });
    expect(screen.queryByRole('region', { name: 'Hari pertama' })).toBeNull();
  });

  it('folds to a pill when tapped and opens again', () => {
    inGame(createInitialState(2));
    render(<TutorialCard />);
    fireEvent.click(button('Lipat panduan'));
    expect(screen.queryByRole('region', { name: 'Hari pertama' })).toBeNull();
    fireEvent.click(button('Buka panduan: Langkah 1 dari 6, Pesan barang'));
    expect(screen.getByRole('region', { name: 'Hari pertama' })).toBeTruthy();
  });

  it('folds while Pak Darmo walks and opens once he stops', () => {
    inGame(createInitialState(2));
    render(<TutorialCard />);
    act(() => useUiStore.getState().setWalking(true));
    expect(screen.queryByRole('region', { name: 'Hari pertama' })).toBeNull();
    expect(button(/^Buka panduan/)).toBeTruthy();
    act(() => useUiStore.getState().setWalking(false));
    expect(screen.getByRole('region', { name: 'Hari pertama' })).toBeTruthy();
  });

  it('starts folded on a short screen', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('max-height') }));
    inGame(createInitialState(2));
    render(<TutorialCard />);
    expect(screen.queryByRole('region', { name: 'Hari pertama' })).toBeNull();
    expect(button(/^Buka panduan/)).toBeTruthy();
  });
});

describe('typewriter', () => {
  it('reveals a line over time and all of it on a tap, with the whole line for screen readers', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    useSettingsStore.getState().update({ textSpeed: 'slow' });
    const { container } = render(<Typewriter text="Assalamualaikum, Pak Darmo!" />);
    const visible = (): string =>
      container.querySelector('[data-shown]')?.getAttribute('data-shown') ?? '';
    expect(screen.getByText('Assalamualaikum, Pak Darmo!')).toBeTruthy();
    expect(visible()).toBe('');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(visible().length).toBeGreaterThan(3);
    expect(visible().length).toBeLessThan(20);
    fireEvent.click(screen.getByText('Assalamualaikum, Pak Darmo!'));
    expect(visible()).toBe('Assalamualaikum, Pak Darmo!');
  });

  it('shows lines at once on the fast speed', () => {
    useSettingsStore.getState().update({ textSpeed: 'fast' });
    const { container } = render(<Typewriter text="Siap, Pak." />);
    expect(container.querySelector('[data-shown]')?.getAttribute('data-shown')).toBe('Siap, Pak.');
  });
});

describe('error screen', () => {
  it('replaces a crashed game with a way to save it and reload', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    inGame(onDay(4));
    const Boom = (): never => {
      throw new Error('boom');
    };
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('heading', { name: 'Waduh, ada yang error' })).toBeTruthy();
    expect(button('Muat ulang')).toBeTruthy();
    const area = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Kode Warung' });
    await waitFor(() => expect(area.value).toMatch(/^WK1\./));
    quiet.mockRestore();
  });
});
