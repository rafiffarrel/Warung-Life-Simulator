/**
 * The ten warung levels (brief §6.1). A level's tasks are what must be done
 * at that level to move up; items and upgrades unlock through their own
 * `unlockLevel` / `level`, and rent follows RENT.weeklyByLevel.
 */
import type { TaskSpec } from './tasks';

export type RoofKind = 'tarp' | 'zinc' | 'tile';

/** How the warung building looks at a level. */
export interface WarungLook {
  readonly roof: RoofKind;
  readonly wall: number;
  readonly trim: number;
  /** Tiled floor instead of bare cement. */
  readonly tiles: boolean;
  /** Festoon lights along the awning. */
  readonly lights: boolean;
}

export interface LevelDef {
  readonly level: number;
  readonly tasks: readonly TaskSpec[];
  readonly look: WarungLook;
}

const TARP = 0x2f8f8a;
const BROWN = 0x7a5236;
const TEAL = 0x2f8f8a;

export const LEVELS: readonly LevelDef[] = [
  {
    level: 1,
    tasks: [
      { kind: 'serve', count: 40 },
      { kind: 'distinctStocked', count: 10 },
      { kind: 'reputation', min: 45 },
    ],
    look: { roof: 'tarp', wall: 0xe8d2a6, trim: BROWN, tiles: false, lights: false },
  },
  {
    level: 2,
    tasks: [
      { kind: 'serve', count: 80 },
      { kind: 'fiveStars', count: 50 },
      { kind: 'ownUpgrade', upgradeId: 'etalase' },
      { kind: 'profit', amount: 250_000 },
    ],
    look: { roof: 'tarp', wall: 0xf0dcb0, trim: BROWN, tiles: false, lights: false },
  },
  {
    level: 3,
    tasks: [
      { kind: 'serve', count: 120 },
      { kind: 'reputation', min: 60 },
      { kind: 'ownUpgrade', upgradeId: 'kipas' },
      { kind: 'talks', count: 8 },
    ],
    look: { roof: 'zinc', wall: 0xf3e2b8, trim: TEAL, tiles: false, lights: false },
  },
  {
    level: 4,
    tasks: [
      { kind: 'serve', count: 160 },
      { kind: 'ownUpgrade', upgradeId: 'radio' },
      { kind: 'profit', amount: 600_000 },
      { kind: 'affinity', npcId: 'bahKarta', min: 50 },
    ],
    look: { roof: 'zinc', wall: 0xf3e2b8, trim: TEAL, tiles: true, lights: false },
  },
  {
    level: 5,
    tasks: [
      { kind: 'serve', count: 200 },
      { kind: 'ownUpgrade', upgradeId: 'qris' },
      { kind: 'distinctStocked', count: 20 },
      { kind: 'reputation', min: 70 },
    ],
    look: { roof: 'zinc', wall: 0xd5ead8, trim: BROWN, tiles: true, lights: false },
  },
  {
    level: 6,
    tasks: [
      { kind: 'serve', count: 250 },
      { kind: 'ownUpgrade', upgradeId: 'kulkas' },
      { kind: 'fiveStars', count: 200 },
      { kind: 'profit', amount: 1_200_000 },
    ],
    look: { roof: 'tile', wall: 0xf6e6c4, trim: TEAL, tiles: true, lights: false },
  },
  {
    level: 7,
    tasks: [
      { kind: 'serve', count: 300 },
      { kind: 'ownUpgrade', upgradeId: 'cctv' },
      { kind: 'reputation', min: 75 },
      { kind: 'gifts', count: 8 },
    ],
    look: { roof: 'tile', wall: 0xf3dfa2, trim: TEAL, tiles: true, lights: false },
  },
  {
    level: 8,
    tasks: [
      { kind: 'serve', count: 350 },
      { kind: 'ownUpgrade', upgradeId: 'wifi' },
      { kind: 'profit', amount: 2_000_000 },
      { kind: 'talks', count: 40 },
    ],
    look: { roof: 'tile', wall: 0xf3dfa2, trim: BROWN, tiles: true, lights: true },
  },
  {
    level: 9,
    tasks: [
      { kind: 'serve', count: 400 },
      { kind: 'ownUpgrade', upgradeId: 'bale_bale' },
      { kind: 'reputation', min: 85 },
      { kind: 'distinctStocked', count: 28 },
    ],
    look: { roof: 'tile', wall: 0xf2c9a8, trim: TEAL, tiles: true, lights: true },
  },
  {
    level: 10,
    tasks: [],
    look: { roof: 'tile', wall: 0xf2c9a8, trim: TARP, tiles: true, lights: true },
  },
];

export function levelDef(level: number): LevelDef {
  const index = Math.min(LEVELS.length, Math.max(1, Math.round(level))) - 1;
  const def = LEVELS[index];
  if (!def) throw new Error(`No level ${level}`);
  return def;
}
