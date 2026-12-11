import { DAILIES } from '../../config/game';
import { DAILY_POOL, type MissionId } from '../../content/missions';
import { createRng, deriveSeed } from '../rng';
import type { DayIndex } from '../state';

/** Stream id so the daily draw never shares numbers with the market walk. */
const STREAM = 0xda11;

/**
 * The day's tasks, drawn without repeats from the pool. The stream is derived
 * from the seed and the day, so it never disturbs the main rng.
 */
export function pickDailies(seed: number, day: DayIndex): readonly MissionId[] {
  const rng = createRng(deriveSeed(seed, STREAM, day));
  const pool = DAILY_POOL.map((m) => m.id);
  const picked: MissionId[] = [];
  while (picked.length < DAILIES.count && pool.length > 0) {
    const index = Math.floor(rng.next() * pool.length);
    const [id] = pool.splice(index, 1);
    if (id) picked.push(id);
  }
  return picked;
}
