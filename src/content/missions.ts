/**
 * Missions (brief §6.4): resident side-stories and the pool of daily tasks.
 * The main story (tuition, levels, the kiosk) runs on its own systems and is
 * listed in the Misi app from them. Titles and step texts live in i18n.
 */
import type { ItemId } from './items';
import type { NpcId } from './npcs';
import type { TaskSpec } from './tasks';
import type { UpgradeId } from './upgrades';

const SIDE_IDS = [
  'euis_arisan',
  'euis_resep',
  'ujang_kopi',
  'ujang_panen',
  'karta_radio',
  'karta_ronda',
  'nining_cucian',
  'nining_lapang',
  'lilis_kelas',
  'lilis_lomba',
  'asep_langganan',
  'asep_hujan',
] as const;
/** Residents' side-stories. */
export type SideMissionId = (typeof SIDE_IDS)[number];

const DAILY_IDS = [
  'harian_layani',
  'harian_ramai',
  'harian_bintang',
  'harian_ngobrol',
  'harian_akrab',
  'harian_hadiah',
  'harian_sapu',
  'harian_untung',
  'harian_mancing',
  'harian_kerja',
] as const;

export const MISSION_IDS = [...SIDE_IDS, ...DAILY_IDS] as const;
export type MissionId = (typeof MISSION_IDS)[number];

export function isSideMission(id: MissionId): id is SideMissionId {
  return (SIDE_IDS as readonly string[]).includes(id);
}

export type Condition =
  | { readonly kind: 'level'; readonly min: number }
  | { readonly kind: 'affinity'; readonly npcId: NpcId; readonly min: number }
  | { readonly kind: 'missionDone'; readonly id: MissionId };

/** A lasting bonus a resident's story can grant. */
export type Perk = 'ojekHalfFee';

export type Reward =
  | { readonly kind: 'money'; readonly amount: number }
  | { readonly kind: 'reputation'; readonly amount: number }
  | { readonly kind: 'affinity'; readonly npcId: NpcId; readonly amount: number }
  /** The item can be stocked before its level. */
  | { readonly kind: 'unlockItem'; readonly itemId: ItemId }
  | { readonly kind: 'upgradeDiscount'; readonly upgradeId: UpgradeId; readonly pct: number }
  /** The resident becomes a regular who drops by twice as often. */
  | { readonly kind: 'loyal'; readonly npcId: NpcId }
  | { readonly kind: 'perk'; readonly perk: Perk };

export interface MissionDef {
  readonly id: MissionId;
  /** Side-stories are given by a resident; daily tasks reset every morning. */
  readonly kind: 'side' | 'daily';
  readonly giver: NpcId | null;
  readonly requires: readonly Condition[];
  readonly steps: readonly TaskSpec[];
  readonly rewards: readonly Reward[];
}

type Spec = Omit<MissionDef, 'id'>;

const side = (
  giver: NpcId,
  requires: readonly Condition[],
  steps: readonly TaskSpec[],
  rewards: readonly Reward[],
): Spec => ({ kind: 'side', giver, requires, steps, rewards });

const daily = (step: TaskSpec, money: number): Spec => ({
  kind: 'daily',
  giver: null,
  requires: [],
  steps: [step],
  rewards: [{ kind: 'money', amount: money }],
});

const DEFS: Readonly<Record<MissionId, Spec>> = {
  euis_arisan: side(
    'buEuis',
    [{ kind: 'affinity', npcId: 'buEuis', min: 30 }],
    [
      { kind: 'talkTo', npcId: 'buEuis' },
      { kind: 'deliver', npcId: 'buEuis', itemId: 'gula_pasir', qty: 3 },
      { kind: 'deliver', npcId: 'buEuis', itemId: 'teh_celup', qty: 2 },
    ],
    [
      { kind: 'money', amount: 25_000 },
      { kind: 'affinity', npcId: 'buEuis', amount: 5 },
    ],
  ),
  euis_resep: side(
    'buEuis',
    [
      { kind: 'missionDone', id: 'euis_arisan' },
      { kind: 'level', min: 3 },
    ],
    [
      { kind: 'talkTo', npcId: 'buEuis' },
      { kind: 'deliver', npcId: 'buEuis', itemId: 'minyak_goreng', qty: 2 },
      { kind: 'affinity', npcId: 'buEuis', min: 60 },
    ],
    [
      { kind: 'unlockItem', itemId: 'telur' },
      { kind: 'loyal', npcId: 'buEuis' },
    ],
  ),
  ujang_kopi: side(
    'mangUjang',
    [{ kind: 'affinity', npcId: 'mangUjang', min: 25 }],
    [
      { kind: 'talkTo', npcId: 'mangUjang' },
      { kind: 'deliver', npcId: 'mangUjang', itemId: 'kopi_sachet', qty: 6 },
    ],
    [
      { kind: 'reputation', amount: 1 },
      { kind: 'affinity', npcId: 'mangUjang', amount: 5 },
    ],
  ),
  ujang_panen: side(
    'mangUjang',
    [
      { kind: 'missionDone', id: 'ujang_kopi' },
      { kind: 'level', min: 2 },
    ],
    [
      { kind: 'affinity', npcId: 'mangUjang', min: 50 },
      { kind: 'deliver', npcId: 'mangUjang', itemId: 'air_mineral', qty: 6 },
      { kind: 'talkTo', npcId: 'mangUjang' },
    ],
    [{ kind: 'money', amount: 75_000 }],
  ),
  karta_radio: side(
    'bahKarta',
    [
      { kind: 'affinity', npcId: 'bahKarta', min: 30 },
      { kind: 'level', min: 3 },
    ],
    [
      { kind: 'talkTo', npcId: 'bahKarta' },
      { kind: 'deliver', npcId: 'bahKarta', itemId: 'baterai_aa', qty: 2 },
    ],
    [
      { kind: 'upgradeDiscount', upgradeId: 'radio', pct: 50 },
      { kind: 'affinity', npcId: 'bahKarta', amount: 8 },
    ],
  ),
  karta_ronda: side(
    'bahKarta',
    [{ kind: 'missionDone', id: 'karta_radio' }],
    [
      { kind: 'affinity', npcId: 'bahKarta', min: 60 },
      { kind: 'deliver', npcId: 'bahKarta', itemId: 'kopi_sachet', qty: 4 },
      { kind: 'talkTo', npcId: 'bahKarta' },
    ],
    [
      { kind: 'reputation', amount: 2 },
      { kind: 'money', amount: 30_000 },
    ],
  ),
  nining_cucian: side(
    'ceuNining',
    [{ kind: 'affinity', npcId: 'ceuNining', min: 20 }],
    [
      { kind: 'talkTo', npcId: 'ceuNining' },
      { kind: 'deliver', npcId: 'ceuNining', itemId: 'deterjen_sachet', qty: 5 },
      { kind: 'deliver', npcId: 'ceuNining', itemId: 'sabun_mandi', qty: 2 },
    ],
    [{ kind: 'affinity', npcId: 'ceuNining', amount: 8 }],
  ),
  nining_lapang: side(
    'ceuNining',
    [{ kind: 'missionDone', id: 'nining_cucian' }],
    [
      { kind: 'affinity', npcId: 'ceuNining', min: 60 },
      { kind: 'talkTo', npcId: 'ceuNining' },
    ],
    [
      { kind: 'loyal', npcId: 'ceuNining' },
      { kind: 'reputation', amount: 2 },
    ],
  ),
  lilis_kelas: side(
    'buLilis',
    [{ kind: 'level', min: 2 }],
    [
      { kind: 'talkTo', npcId: 'buLilis' },
      { kind: 'deliver', npcId: 'buLilis', itemId: 'biskuit_sachet', qty: 10 },
    ],
    [
      { kind: 'money', amount: 30_000 },
      { kind: 'affinity', npcId: 'buLilis', amount: 5 },
    ],
  ),
  lilis_lomba: side(
    'buLilis',
    [
      { kind: 'missionDone', id: 'lilis_kelas' },
      { kind: 'affinity', npcId: 'buLilis', min: 40 },
    ],
    [
      { kind: 'deliver', npcId: 'buLilis', itemId: 'air_mineral', qty: 10 },
      { kind: 'talkTo', npcId: 'buLilis' },
    ],
    [{ kind: 'reputation', amount: 3 }],
  ),
  asep_langganan: side(
    'kangAsep',
    [
      { kind: 'affinity', npcId: 'kangAsep', min: 25 },
      { kind: 'level', min: 2 },
    ],
    [
      { kind: 'talkTo', npcId: 'kangAsep' },
      { kind: 'deliver', npcId: 'kangAsep', itemId: 'air_mineral', qty: 2 },
    ],
    [{ kind: 'perk', perk: 'ojekHalfFee' }],
  ),
  asep_hujan: side(
    'kangAsep',
    [{ kind: 'missionDone', id: 'asep_langganan' }],
    [
      { kind: 'affinity', npcId: 'kangAsep', min: 50 },
      { kind: 'deliver', npcId: 'kangAsep', itemId: 'kopi_sachet', qty: 3 },
    ],
    [
      { kind: 'money', amount: 40_000 },
      { kind: 'affinity', npcId: 'kangAsep', amount: 5 },
    ],
  ),
  harian_layani: daily({ kind: 'serve', count: 15 }, 15_000),
  harian_ramai: daily({ kind: 'serve', count: 25 }, 25_000),
  harian_bintang: daily({ kind: 'fiveStars', count: 10 }, 15_000),
  harian_ngobrol: daily({ kind: 'talks', count: 3 }, 10_000),
  harian_akrab: daily({ kind: 'talks', count: 5 }, 15_000),
  harian_hadiah: daily({ kind: 'gifts', count: 1 }, 10_000),
  harian_sapu: daily({ kind: 'sweeps', count: 1 }, 5_000),
  harian_untung: daily({ kind: 'profit', amount: 50_000 }, 20_000),
  harian_mancing: daily({ kind: 'fish', count: 2 }, 10_000),
  harian_kerja: daily({ kind: 'jobs', count: 1 }, 10_000),
};

export const MISSIONS: Readonly<Record<MissionId, MissionDef>> = Object.fromEntries(
  MISSION_IDS.map((id) => [id, { ...DEFS[id], id }]),
) as Record<MissionId, MissionDef>;

export const MISSION_LIST: readonly MissionDef[] = MISSION_IDS.map((id) => MISSIONS[id]);
export const SIDE_MISSIONS: readonly MissionDef[] = MISSION_LIST.filter((m) => m.kind === 'side');
export const DAILY_POOL: readonly MissionDef[] = MISSION_LIST.filter((m) => m.kind === 'daily');

export function isMissionId(value: string): value is MissionId {
  return (MISSION_IDS as readonly string[]).includes(value);
}
