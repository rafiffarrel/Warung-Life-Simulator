import { describe, expect, it } from 'vitest';
import { shopBot } from '../../sim/__tests__/support/bot';
import { hashState } from '../../sim/__tests__/support/hash';
import { runSim } from '../../sim/__tests__/support/run';
import { createInitialState } from '../../sim/state';
import { makeSaveFile } from '../schema';
import { readSlot, writeSlot } from '../storage';
import { decodeWarungCode, encodeWarungCode } from '../warungCode';
import { memoryStore } from './memoryStore';

const SEED = 2026;
const TOTAL = 24_000;
const SPLIT = 13_579;
const NOW = new Date('2026-08-10T12:00:00.000Z');

describe('reload restores the exact game (M7 acceptance)', () => {
  const whole = runSim(createInitialState(SEED), TOTAL, shopBot());
  const before = runSim(createInitialState(SEED), SPLIT, shopBot());

  it('saves to a slot, loads it back and continues identically', () => {
    const store = memoryStore();
    writeSlot('auto', makeSaveFile(before.state, NOW.toISOString(), NOW), store);
    const read = readSlot('auto', store);
    if (read.kind !== 'ok') throw new Error('save did not load');
    expect(hashState(read.file.state)).toBe(hashState(before.state));
    const after = runSim(read.file.state, TOTAL - SPLIT, shopBot());
    expect(hashState(after.state)).toBe(hashState(whole.state));
  });

  it('does the same through a Kode Warung', async () => {
    const code = await encodeWarungCode(makeSaveFile(before.state, NOW.toISOString(), NOW));
    const decoded = await decodeWarungCode(code);
    if (!decoded.ok) throw new Error(decoded.error);
    const after = runSim(decoded.file.state, TOTAL - SPLIT, shopBot());
    expect(hashState(after.state)).toBe(hashState(whole.state));
  });
});
