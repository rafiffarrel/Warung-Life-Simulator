import { describe, expect, it } from 'vitest';
import { shopBot } from '../../sim/__tests__/support/bot';
import { runSim } from '../../sim/__tests__/support/run';
import { createInitialState } from '../../sim/state';
import { crc32Hex } from '../crc32';
import { makeSaveFile, type SaveFile } from '../schema';
import { decodeWarungCode, encodeWarungCode } from '../warungCode';

const NOW = new Date('2026-08-05T08:30:00.000Z');
const fresh = (): SaveFile => makeSaveFile(createInitialState(8), NOW.toISOString(), NOW);

describe('Kode Warung', () => {
  it('round-trips a save exactly', async () => {
    const file = fresh();
    const code = await encodeWarungCode(file);
    expect(code).toMatch(/^WK1\.[0-9a-f]{8}\.[A-Za-z0-9_-]+$/);
    expect(await decodeWarungCode(code)).toEqual({ ok: true, file });
  });

  it('round-trips a game played for days and keeps it short enough to paste', async () => {
    const { state } = runSim(createInitialState(12), 9_000, shopBot());
    const file = makeSaveFile(state, NOW.toISOString(), NOW);
    const code = await encodeWarungCode(file);
    expect(code.length).toBeLessThan(JSON.stringify(file).length / 3);
    const decoded = await decodeWarungCode(code);
    expect(decoded.ok && decoded.file).toEqual(file);
  });

  it('ignores spaces and line breaks added while pasting', async () => {
    const code = await encodeWarungCode(fresh());
    const wrapped = ` ${code.slice(0, 20)}\n${code.slice(20, 50)}\r\n\t${code.slice(50)} `;
    expect((await decodeWarungCode(wrapped)).ok).toBe(true);
  });

  it('rejects text that is not a code', async () => {
    for (const text of ['', 'halo', 'WK2.cbf43926.abc', 'WK1.xyz.abc', 'WK1.cbf43926.ab!c']) {
      expect(await decodeWarungCode(text)).toEqual({ ok: false, error: 'format' });
    }
  });

  it('detects a wrong checksum', async () => {
    const code = await encodeWarungCode(fresh());
    const [, checksum, body] = code.split('.');
    const wrong = checksum === '00000000' ? '00000001' : '00000000';
    expect(await decodeWarungCode(`WK1.${wrong}.${body}`)).toEqual({
      ok: false,
      error: 'checksum',
    });
  });

  it('detects a truncated or garbled body', async () => {
    const code = await encodeWarungCode(fresh());
    const truncated = await decodeWarungCode(code.slice(0, Math.floor(code.length * 0.6)));
    expect(truncated.ok).toBe(false);
    const garbled = await decodeWarungCode(code.slice(0, 20) + 'AAAAAAAAAAAAAAAA' + code.slice(36));
    expect(garbled.ok).toBe(false);
    expect(await decodeWarungCode('WK1.00000000.A')).toEqual({ ok: false, error: 'corrupt' });
  });

  it('rejects a well-formed code whose save is not valid', async () => {
    const json = new TextEncoder().encode(JSON.stringify({ version: 1, state: {} }));
    const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const packed = new Uint8Array(await new Response(stream).arrayBuffer());
    const body = btoa(String.fromCharCode(...packed))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    expect(await decodeWarungCode(`WK1.${crc32Hex(json)}.${body}`)).toEqual({
      ok: false,
      error: 'invalid',
    });
  });
});
