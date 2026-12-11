import { describe, expect, it } from 'vitest';
import { crc32 } from '../../../src/save/crc32';
import { encodePng } from '../png';

interface Chunk {
  readonly type: string;
  readonly data: Uint8Array;
  readonly crcOk: boolean;
}

function chunks(png: Uint8Array): Chunk[] {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const out: Chunk[] = [];
  for (let at = 8; at < png.length;) {
    const length = view.getUint32(at);
    const typed = png.subarray(at + 4, at + 8 + length);
    out.push({
      type: String.fromCharCode(...typed.subarray(0, 4)),
      data: typed.subarray(4),
      crcOk: crc32(typed) === view.getUint32(at + 8 + length),
    });
    at += 12 + length;
  }
  return out;
}

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([new Uint8Array(bytes)])
    .stream()
    .pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

describe('PNG writer', () => {
  it('writes the signature and IHDR, IDAT and IEND with valid checksums', async () => {
    const pixels = Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 0, 9, 9, 9, 255]);
    const png = await encodePng(pixels, 2, 2);
    expect(Array.from(png.subarray(0, 8))).toEqual([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const list = chunks(png);
    expect(list.map((c) => c.type)).toEqual(['IHDR', 'IDAT', 'IEND']);
    expect(list.every((c) => c.crcOk)).toBe(true);
    const header = list[0]?.data ?? new Uint8Array(0);
    const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
    expect([view.getUint32(0), view.getUint32(4)]).toEqual([2, 2]);
    expect(Array.from(header.subarray(8))).toEqual([8, 6, 0, 0, 0]);
  });

  it('stores each row behind a filter byte, losslessly', async () => {
    const pixels = Uint8Array.from({ length: 3 * 2 * 4 }, (_, i) => (i * 37) % 256);
    const idat = chunks(await encodePng(pixels, 3, 2)).find((c) => c.type === 'IDAT');
    const raw = await inflate(idat?.data ?? new Uint8Array(0));
    expect(raw.length).toBe(2 * (1 + 3 * 4));
    expect(raw[0]).toBe(0);
    expect(Array.from(raw.subarray(1, 13))).toEqual(Array.from(pixels.subarray(0, 12)));
    expect(raw[13]).toBe(0);
    expect(Array.from(raw.subarray(14))).toEqual(Array.from(pixels.subarray(12)));
  });

  it('refuses a buffer that does not match the size', async () => {
    await expect(encodePng(new Uint8Array(4), 2, 2)).rejects.toThrow(RangeError);
  });
});
