/**
 * Fish in the kampung pond (brief §8): how often each bites, how hard it is
 * to reel in, what Teh Imas pays for it and how filling it is grilled.
 * Names live in i18n.
 */
export const FISH_IDS = ['wader', 'mujair', 'nila', 'lele', 'gurame', 'belut'] as const;
export type FishId = (typeof FISH_IDS)[number];

export interface FishDef {
  readonly id: FishId;
  /** Relative chance of a bite. */
  readonly weight: number;
  /** 0..1: how fast and jumpy it is in the reel mini-game. */
  readonly difficulty: number;
  /** What the warung nasi pays for one. */
  readonly sellPrice: number;
  /** Kenyang it gives when Pak Darmo grills and eats it. */
  readonly lapar: number;
  /** Bites more in the evening and in the rain. */
  readonly night: boolean;
}

const DEFS: Readonly<Record<FishId, Omit<FishDef, 'id'>>> = {
  wader: { weight: 40, difficulty: 0.15, sellPrice: 3_000, lapar: 8, night: false },
  mujair: { weight: 25, difficulty: 0.35, sellPrice: 6_000, lapar: 15, night: false },
  nila: { weight: 18, difficulty: 0.45, sellPrice: 8_000, lapar: 18, night: false },
  lele: { weight: 10, difficulty: 0.5, sellPrice: 7_000, lapar: 18, night: true },
  gurame: { weight: 5, difficulty: 0.7, sellPrice: 15_000, lapar: 25, night: false },
  belut: { weight: 2, difficulty: 0.9, sellPrice: 20_000, lapar: 20, night: true },
};

export const FISH: Readonly<Record<FishId, FishDef>> = Object.fromEntries(
  FISH_IDS.map((id) => [id, { ...DEFS[id], id }]),
) as Record<FishId, FishDef>;

export const FISH_LIST: readonly FishDef[] = FISH_IDS.map((id) => FISH[id]);

export function isFishId(value: string): value is FishId {
  return (FISH_IDS as readonly string[]).includes(value);
}
