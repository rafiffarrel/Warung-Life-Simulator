import { describe, expect, it } from 'vitest';
import { crc32, crc32Hex } from '../crc32';

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('crc32', () => {
  it('matches the standard check value', () => {
    expect(crc32(bytes('123456789'))).toBe(0xcbf43926);
    expect(crc32Hex(bytes('123456789'))).toBe('cbf43926');
  });

  it('pads short checksums to eight hex digits', () => {
    expect(crc32Hex(new Uint8Array())).toBe('00000000');
    expect(crc32Hex(bytes('a'))).toBe('e8b7be43');
  });

  it('changes when a single byte changes', () => {
    expect(crc32(bytes('warung kampung'))).not.toBe(crc32(bytes('warung kampunG')));
  });
});
