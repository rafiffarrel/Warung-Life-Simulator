import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../sim/state';
import { makeSaveFile } from '../schema';
import {
  clearSlot,
  latestSave,
  listSlots,
  readJson,
  readSlot,
  slotKey,
  summarize,
  writeJson,
  writeSlot,
  type KeyValueStore,
} from '../storage';
import { memoryStore } from './memoryStore';

const at = (iso: string, seed = 3) =>
  makeSaveFile(createInitialState(seed), '2026-08-01T00:00:00.000Z', new Date(iso));

const throwing: KeyValueStore = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new DOMException('full', 'QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
};

describe('save slots', () => {
  it('writes and reads a slot back unchanged', () => {
    const store = memoryStore();
    const file = at('2026-08-02T10:00:00.000Z');
    expect(writeSlot(2, file, store)).toBe(true);
    expect(store.data.has('wk:save:2')).toBe(true);
    expect(readSlot(2, store)).toEqual({ kind: 'ok', file });
    expect(readSlot(1, store)).toEqual({ kind: 'empty' });
  });

  it('reports unreadable or invalid slots as broken', () => {
    const store = memoryStore();
    store.setItem(slotKey('auto'), '{not json');
    store.setItem(slotKey(1), JSON.stringify({ version: 1, state: {} }));
    expect(readSlot('auto', store)).toEqual({ kind: 'broken' });
    expect(readSlot(1, store)).toEqual({ kind: 'broken' });
  });

  it('clears a slot', () => {
    const store = memoryStore();
    writeSlot(3, at('2026-08-02T10:00:00.000Z'), store);
    clearSlot(3, store);
    expect(readSlot(3, store)).toEqual({ kind: 'empty' });
  });

  it('lists every slot and finds the latest save', () => {
    const store = memoryStore();
    const older = at('2026-08-02T10:00:00.000Z', 1);
    const newer = at('2026-08-03T10:00:00.000Z', 2);
    writeSlot('auto', older, store);
    writeSlot(3, newer, store);
    const entries = listSlots(store);
    expect(entries.map((e) => e.slot)).toEqual(['auto', 1, 2, 3]);
    expect(latestSave(entries)).toEqual({ slot: 3, file: newer });
    expect(latestSave(listSlots(memoryStore()))).toBeNull();
  });

  it('survives storage that is missing, blocked or full', () => {
    const file = at('2026-08-02T10:00:00.000Z');
    expect(readSlot('auto', null)).toEqual({ kind: 'empty' });
    expect(writeSlot('auto', file, null)).toBe(false);
    expect(readSlot('auto', throwing)).toEqual({ kind: 'empty' });
    expect(writeSlot('auto', file, throwing)).toBe(false);
    expect(() => clearSlot('auto', throwing)).not.toThrow();
    expect(readJson('wk:settings', throwing)).toBeNull();
    expect(writeJson('wk:settings', {}, throwing)).toBe(false);
  });

  it('stores plain JSON values such as settings', () => {
    const store = memoryStore();
    expect(writeJson('wk:settings', { music: 0.4 }, store)).toBe(true);
    expect(readJson('wk:settings', store)).toEqual({ music: 0.4 });
    expect(readJson('missing', store)).toBeNull();
  });

  it('summarises a save for the slot list', () => {
    const file = at('2026-08-02T10:00:00.000Z');
    expect(summarize(file)).toEqual({
      day: 1,
      money: 900_000,
      level: 1,
      updatedAt: '2026-08-02T10:00:00.000Z',
    });
  });
});
