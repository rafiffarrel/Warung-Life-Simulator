/**
 * Village events (brief §8): the weekly and yearly calendar, and the random
 * happenings that interrupt a day. Each event changes the game only through
 * its effects, which `computeModifiers` adds up. Names live in i18n.
 */
import type { MonthId, WeekdayId } from '../sim/time';
import type { Category, ItemId } from './items';
import type { ActivityId, NpcId } from './npcs';
import type { EffectSpec } from './upgrades';
import type { LocationId } from './village';

export const CALENDAR_EVENT_IDS = [
  'jumatan',
  'pengajian',
  'kerjaBakti',
  'tujuhbelasan',
  'sahur',
  'puasa',
  'ngabuburit',
  'lebaran',
] as const;
export type CalendarEventId = (typeof CALENDAR_EVENT_IDS)[number];

export const RANDOM_EVENT_IDS = [
  'banjir',
  'matiListrik',
  'hargaNaik',
  'rombongan',
  'maling',
] as const;
export type RandomEventId = (typeof RANDOM_EVENT_IDS)[number];

export type EventId = CalendarEventId | RandomEventId;

export const EVENT_IDS: readonly EventId[] = [...CALENDAR_EVENT_IDS, ...RANDOM_EVENT_IDS];

/** Which days a calendar event falls on: a weekday, or days of a month every year. */
export type CalendarRule =
  | { readonly kind: 'weekly'; readonly weekday: WeekdayId }
  | ({ readonly kind: 'dates' } & DateWindow);

/** Pak Darmo can take part: he walks there and the time passes while he joins in. */
export interface JoinSpec {
  readonly at: LocationId;
  readonly reputation: number;
  readonly affinity: readonly { readonly npcId: NpcId; readonly amount: number }[];
  /** Energi it takes (kerja bakti is hard work). */
  readonly energi: number;
}

export interface CalendarEventDef {
  readonly id: CalendarEventId;
  readonly rule: CalendarRule;
  /** Minutes of the day [from, to) the event runs. */
  readonly from: number;
  readonly to: number;
  readonly effects: readonly EffectSpec[];
  readonly join: JoinSpec | null;
  /** Residents who gather at the join spot while it runs (Friday prayers use NpcDef.attendsJumatan). */
  readonly gathers: readonly NpcId[];
  /** What the gathered residents are shown doing there. */
  readonly gatherAs?: ActivityId;
}

const hm = (h: number, m = 0): number => h * 60 + m;

const DEFS: Readonly<Record<CalendarEventId, Omit<CalendarEventDef, 'id'>>> = {
  jumatan: {
    rule: { kind: 'weekly', weekday: 'jumat' },
    from: hm(11, 30),
    to: hm(13),
    effects: [{ kind: 'arrivalMult', value: 0.6 }],
    join: {
      at: 'masjid',
      reputation: 0.5,
      affinity: [{ npcId: 'ustazHilman', amount: 2 }],
      energi: 0,
    },
    gathers: [],
  },
  pengajian: {
    rule: { kind: 'weekly', weekday: 'kamis' },
    from: hm(19, 30),
    to: hm(21),
    effects: [
      { kind: 'arrivalMult', value: 0.7 },
      { kind: 'categoryDemand', category: 'snack', value: 1.4 },
    ],
    join: {
      at: 'masjid',
      reputation: 1,
      affinity: [
        { npcId: 'ustazHilman', amount: 3 },
        { npcId: 'buEuis', amount: 2 },
      ],
      energi: 0,
    },
    gathers: ['ustazHilman', 'buEuis', 'buLilis', 'ceuNining', 'fikri'],
    gatherAs: 'mengaji',
  },
  kerjaBakti: {
    rule: { kind: 'weekly', weekday: 'minggu' },
    from: hm(6),
    to: hm(9),
    effects: [
      { kind: 'arrivalMult', value: 0.7 },
      { kind: 'categoryDemand', category: 'minuman', value: 1.5 },
    ],
    join: {
      at: 'lapangan',
      reputation: 2,
      affinity: [
        { npcId: 'pakRt', amount: 5 },
        { npcId: 'mangUjang', amount: 2 },
      ],
      energi: 12,
    },
    gathers: ['pakRt', 'mangUjang', 'kangAsep', 'bahKarta', 'fikri'],
    gatherAs: 'nyapu',
  },
  tujuhbelasan: {
    rule: { kind: 'dates', month: 'agustus', from: 17, to: 17 },
    from: hm(7),
    to: hm(12),
    effects: [
      { kind: 'arrivalMult', value: 1.2 },
      { kind: 'itemDemand', itemId: 'kerupuk', value: 3 },
      { kind: 'itemDemand', itemId: 'bendera_kecil', value: 3 },
    ],
    join: {
      at: 'lapangan',
      reputation: 2,
      affinity: [
        { npcId: 'pakRt', amount: 3 },
        { npcId: 'buLilis', amount: 3 },
        { npcId: 'dede', amount: 5 },
      ],
      energi: 8,
    },
    gathers: ['pakRt', 'buLilis', 'dede', 'fikri', 'bahKarta'],
    gatherAs: 'main',
  },
  sahur: {
    rule: { kind: 'dates', month: 'februari', from: 1, to: 28 },
    from: hm(3),
    to: hm(4, 45),
    effects: [
      { kind: 'arrivalMult', value: 12 },
      { kind: 'itemDemand', itemId: 'mi_instan_goreng', value: 2 },
      { kind: 'itemDemand', itemId: 'telur', value: 2 },
    ],
    join: null,
    gathers: [],
  },
  puasa: {
    rule: { kind: 'dates', month: 'februari', from: 1, to: 28 },
    from: hm(5),
    to: hm(16, 30),
    effects: [
      { kind: 'arrivalMult', value: 0.55 },
      { kind: 'categoryDemand', category: 'minuman', value: 0.4 },
      { kind: 'categoryDemand', category: 'snack', value: 0.6 },
    ],
    join: null,
    gathers: [],
  },
  ngabuburit: {
    rule: { kind: 'dates', month: 'februari', from: 1, to: 28 },
    from: hm(16, 30),
    to: hm(18, 30),
    effects: [
      { kind: 'arrivalMult', value: 1.8 },
      { kind: 'categoryDemand', category: 'minuman', value: 1.6 },
      { kind: 'categoryDemand', category: 'snack', value: 1.5 },
      { kind: 'itemDemand', itemId: 'sirup_botol', value: 2 },
    ],
    join: null,
    gathers: [],
  },
  lebaran: {
    rule: { kind: 'dates', month: 'maret', from: 1, to: 2 },
    from: hm(5),
    to: hm(24),
    effects: [
      { kind: 'arrivalMult', value: 1.4 },
      { kind: 'extraLine', value: 0.5 },
      { kind: 'categoryDemand', category: 'musiman', value: 3 },
    ],
    join: null,
    gathers: [],
  },
};

export const CALENDAR_EVENTS: Readonly<Record<CalendarEventId, CalendarEventDef>> =
  Object.fromEntries(CALENDAR_EVENT_IDS.map((id) => [id, { ...DEFS[id], id }])) as Record<
    CalendarEventId,
    CalendarEventDef
  >;

export const CALENDAR_EVENT_LIST: readonly CalendarEventDef[] = CALENDAR_EVENT_IDS.map(
  (id) => CALENDAR_EVENTS[id],
);

/** Days `from`..`to` of a month, every year. */
export interface DateWindow {
  readonly month: MonthId;
  readonly from: number;
  readonly to: number;
}

/**
 * When seasonal goods can be ordered and are asked for: flags all August,
 * Lebaran goods from mid-Ramadan through the two days of Lebaran.
 */
export const SEASONS = {
  agustusan: [{ month: 'agustus', from: 1, to: 28 }],
  lebaran: [
    { month: 'februari', from: 15, to: 28 },
    { month: 'maret', from: 1, to: 2 },
  ],
} as const satisfies Readonly<Record<string, readonly DateWindow[]>>;
export type SeasonId = keyof typeof SEASONS;

// ---------------------------------------------------------------------------
// Random events

export interface RandomEventDef {
  readonly id: RandomEventId;
  /** Relative chance among the events that can start right now. */
  readonly weight: number;
  /** Days before the same event can happen again. */
  readonly cooldownDays: number;
  /** Hours of the day [from, to) it may start. */
  readonly hours: readonly [number, number];
  /** Only while the warung is open. */
  readonly needsOpen: boolean;
  /** What it changes while it lasts (only lasting events have effects). */
  readonly effects: readonly EffectSpec[];
}

const RANDOM_DEFS: Readonly<Record<RandomEventId, Omit<RandomEventDef, 'id'>>> = {
  banjir: { weight: 0, cooldownDays: 4, hours: [5, 22], needsOpen: false, effects: [] },
  matiListrik: {
    weight: 3,
    cooldownDays: 6,
    hours: [7, 21],
    needsOpen: false,
    effects: [
      { kind: 'disable', feature: 'qris' },
      { kind: 'disable', feature: 'cold' },
      { kind: 'itemDemand', itemId: 'lilin', value: 8 },
      { kind: 'itemDemand', itemId: 'korek_api', value: 3 },
    ],
  },
  hargaNaik: { weight: 2, cooldownDays: 7, hours: [6, 10], needsOpen: false, effects: [] },
  rombongan: { weight: 4, cooldownDays: 2, hours: [8, 20], needsOpen: true, effects: [] },
  maling: { weight: 2, cooldownDays: 5, hours: [9, 21], needsOpen: true, effects: [] },
};

export const RANDOM_EVENTS: Readonly<Record<RandomEventId, RandomEventDef>> = Object.fromEntries(
  RANDOM_EVENT_IDS.map((id) => [id, { ...RANDOM_DEFS[id], id }]),
) as Record<RandomEventId, RandomEventDef>;

/** Categories whose supplier price can jump (harga naik). */
export const SPIKE_CATEGORIES: readonly Category[] = [
  'sembako',
  'minuman',
  'snack',
  'rumah_tangga',
  'gas',
];

/** Goods kept low in the warung that a flood soaks unless lifted up (D-20). */
export const FLOOD_RISK: readonly ItemId[] = [
  'beras_liter',
  'gula_pasir',
  'garam',
  'mi_instan_goreng',
  'mi_instan_kuah',
  'deterjen_sachet',
];
