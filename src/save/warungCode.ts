/**
 * Kode Warung (brief §9): a whole save as text, for backups and moving to
 * another device. Format: `WK1.<crc32 of the JSON>.<base64url(deflate-raw(JSON))>`.
 */
import { SAVE } from '../config/game';
import { crc32Hex } from './crc32';
import { migrate } from './migrate';
import type { SaveFile } from './schema';

const CODE_PATTERN = /^WK1\.([0-9a-fA-F]{8})\.([A-Za-z0-9_-]+)$/;

export type CodeError = 'format' | 'checksum' | 'corrupt' | 'invalid';

export type CodeResult =
  | { readonly ok: true; readonly file: SaveFile }
  | { readonly ok: false; readonly error: CodeError };

const fail = (error: CodeError): CodeResult => ({ ok: false, error });

/** Runs bytes through a (de)compression stream, refusing output past `limit` bytes. */
async function transform(
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream,
  limit: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const writer = stream.writable.getWriter();
  // A broken input rejects these too; the reader below reports it.
  writer.write(bytes).catch(() => undefined);
  writer.close().catch(() => undefined);
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await reader.cancel();
      throw new RangeError('Kode Warung unpacks too large');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  const padded =
    text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

export async function encodeWarungCode(file: SaveFile): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(file));
  const packed = await transform(json, new CompressionStream('deflate-raw'), SAVE.maxCodeBytes);
  return `WK1.${crc32Hex(json)}.${toBase64Url(packed)}`;
}

/** Checks a pasted code (whitespace and line breaks are ignored) and returns the save inside. */
export async function decodeWarungCode(code: string): Promise<CodeResult> {
  const match = CODE_PATTERN.exec(code.replace(/\s+/g, ''));
  const checksum = match?.[1];
  const body = match?.[2];
  if (checksum === undefined || body === undefined) return fail('format');
  const packed = fromBase64Url(body);
  if (!packed) return fail('corrupt');
  let json: Uint8Array;
  try {
    json = await transform(packed, new DecompressionStream('deflate-raw'), SAVE.maxCodeBytes);
  } catch {
    return fail('corrupt');
  }
  if (crc32Hex(json) !== checksum.toLowerCase()) return fail('checksum');
  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder().decode(json)) as unknown;
  } catch {
    return fail('corrupt');
  }
  const file = migrate(raw);
  return file ? { ok: true, file } : fail('invalid');
}
