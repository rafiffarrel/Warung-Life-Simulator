import { isSaveFileV1, type SaveFile } from './schema';

/**
 * Brings a parsed save from any known version up to the current one, or
 * returns null when it is not a save this build can trust. Only v1 exists so
 * far; each future version adds a case that upgrades the one before it.
 */
export function migrate(raw: unknown): SaveFile | null {
  if (typeof raw !== 'object' || raw === null || !('version' in raw)) return null;
  switch (raw.version) {
    case 1:
      return isSaveFileV1(raw) ? raw : null;
    default:
      return null;
  }
}
