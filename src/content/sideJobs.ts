/**
 * Side jobs after closing (brief §8, D-33): each one belongs to a resident,
 * is done at their spot inside a time window, and plays a mini-game whose
 * score sets the wage. Names live in i18n.
 */
import type { NpcId } from './npcs';
import type { LocationId } from './village';

export const SIDE_JOB_IDS = ['sawah', 'gas', 'les'] as const;
export type SideJobId = (typeof SIDE_JOB_IDS)[number];

export type MinigameKind = 'rhythm' | 'timing' | 'quiz';

export interface SideJobDef {
  readonly id: SideJobId;
  /** Who asks for the help and is glad of it. */
  readonly npcId: NpcId;
  readonly at: LocationId;
  /** Minute-of-day windows [from, to) the job can be started in. */
  readonly windows: readonly (readonly [number, number])[];
  readonly minigame: MinigameKind;
  /** Full wage for a perfect score. */
  readonly wage: number;
  readonly energi: number;
  /** Game minutes the work takes. */
  readonly minutes: number;
}

const hm = (h: number, m = 0): number => h * 60 + m;

const DEFS: Readonly<Record<SideJobId, Omit<SideJobDef, 'id'>>> = {
  sawah: {
    npcId: 'mangUjang',
    at: 'sawahBarat',
    windows: [
      [hm(5), hm(6, 30)],
      [hm(16), hm(18)],
    ],
    minigame: 'rhythm',
    wage: 25_000,
    energi: 15,
    minutes: 90,
  },
  gas: {
    npcId: 'pakRt',
    at: 'pangkalan',
    windows: [[hm(19), hm(21)]],
    minigame: 'timing',
    wage: 25_000,
    energi: 18,
    minutes: 60,
  },
  les: {
    npcId: 'fikri',
    at: 'posRonda',
    windows: [[hm(19), hm(21)]],
    minigame: 'quiz',
    wage: 30_000,
    energi: 8,
    minutes: 60,
  },
};

export const SIDE_JOBS: Readonly<Record<SideJobId, SideJobDef>> = Object.fromEntries(
  SIDE_JOB_IDS.map((id) => [id, { ...DEFS[id], id }]),
) as Record<SideJobId, SideJobDef>;

export const SIDE_JOB_LIST: readonly SideJobDef[] = SIDE_JOB_IDS.map((id) => SIDE_JOBS[id]);
