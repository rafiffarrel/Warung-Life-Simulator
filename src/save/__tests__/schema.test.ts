import { describe, expect, it } from 'vitest';
import { shopBot } from '../../sim/__tests__/support/bot';
import { runSim } from '../../sim/__tests__/support/run';
import { createInitialState, type GameState } from '../../sim/state';
import { migrate } from '../migrate';
import { isGameState, isSaveFileV1, makeSaveFile, type SaveFile } from '../schema';

const NOW = new Date('2026-08-01T07:00:00.000Z');
const fresh = (): SaveFile => makeSaveFile(createInitialState(42), NOW.toISOString(), NOW);

type Slice = Record<string, unknown>;

/** A state as plain JSON, open to any edit. */
interface RawState {
  [key: string]: unknown;
  v: unknown;
  reputation: unknown;
  world?: Slice;
  clock: Slice;
  player: Slice;
  wallet: Slice;
  shop: Slice;
  bills: Slice;
  missions: Slice;
}

type Edit = (state: RawState) => void;

/** A copy of the save with its state changed through plain JSON. */
function tampered(edit: Edit): unknown {
  const raw = JSON.parse(JSON.stringify(fresh())) as { state: RawState };
  edit(raw.state);
  return raw;
}

describe('save file guard', () => {
  it('accepts a new game and its JSON copy', () => {
    const file = fresh();
    expect(file).toMatchObject({ version: 1, seed: 42, updatedAt: NOW.toISOString() });
    expect(isSaveFileV1(file)).toBe(true);
    expect(isSaveFileV1(JSON.parse(JSON.stringify(file)))).toBe(true);
  });

  it('accepts a game played for several days', () => {
    const { state } = runSim(createInitialState(5), 9_000, shopBot());
    expect(isGameState(state)).toBe(true);
  });

  it('rejects things that are not saves', () => {
    for (const bad of [null, 3, 'save', [], {}, { version: 1 }]) {
      expect(isSaveFileV1(bad)).toBe(false);
    }
  });

  it('rejects a bad envelope', () => {
    const file = fresh();
    expect(isSaveFileV1({ ...file, version: 2 })).toBe(false);
    expect(isSaveFileV1({ ...file, createdAt: 'kemarin' })).toBe(false);
    expect(isSaveFileV1({ ...file, seed: 7 })).toBe(false);
    expect(isSaveFileV1({ ...file, seed: -1 })).toBe(false);
  });

  it('rejects a state with missing or mistyped parts', () => {
    const cases: Edit[] = [
      (s) => delete s.world,
      (s) => (s.shop = { open: 'ya' }),
      (s) => (s.shop.prices = []),
      (s) => delete s.player.needs,
      (s) => (s.missions.done = {}),
      (s) => (s.clock.day = 0),
      (s) => (s.v = 2),
    ];
    for (const edit of cases) expect(migrate(tampered(edit))).toBeNull();
  });

  it('rejects money that is not whole, non-negative Rupiah', () => {
    const cases: Edit[] = [
      (s) => (s.wallet.savings = 1500.5),
      (s) => (s.wallet.jar = -100),
      (s) => (s.wallet.drawer = { ...(s.wallet.drawer as object), 1000: -1 }),
      (s) => (s.bills.coopLoan = 0.25),
      (s) => (s.shop.prices = { ...(s.shop.prices as object), telur: 0 }),
    ];
    for (const edit of cases) expect(migrate(tampered(edit))).toBeNull();
  });

  it('rejects values outside their ranges', () => {
    const cases: Edit[] = [
      (s) => (s.reputation = 150),
      (s) => (s.player.needs = { energi: 120, lapar: 50, haus: 50 }),
      (s) => (s.player.pos = { x: null, z: 0 }),
      (s) => (s.shop.shelf = { teh_celup: [{ qty: 0, cost: 0, expiresDay: null }] }),
    ];
    for (const edit of cases) expect(migrate(tampered(edit))).toBeNull();
  });

  it('accepts optional parts once they are filled in', () => {
    const base = createInitialState(42);
    const busy: GameState = {
      ...base,
      courier: null,
      player: { ...base.player, restUntil: 1234, outfit: 'sarungKotak' },
      rewards: { lastClaim: '2026-08-01', streak: 3 },
      tutorial: { status: 'skipped' },
    };
    expect(isGameState(busy)).toBe(true);
  });
});

describe('migrate', () => {
  it('passes a valid v1 save through and refuses unknown versions or junk', () => {
    const file = fresh();
    expect(migrate(file)).toBe(file);
    expect(migrate({ ...file, version: 99 })).toBeNull();
    expect(migrate(null)).toBeNull();
    expect(migrate('WK1')).toBeNull();
    expect(migrate({ state: file.state })).toBeNull();
  });
});
