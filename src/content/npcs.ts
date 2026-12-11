/**
 * The village's named residents (brief §7.4, plan §6.4): who they are, how they
 * shop, how reliably they repay, and where they spend each part of the day.
 */
import type { WeekdayId } from '../sim/time';
import type { ItemId } from './items';
import type { BuildingId, LocationId } from './village';

export const NPC_IDS = [
  'buEuis',
  'mangUjang',
  'ustazHilman',
  'buLilis',
  'kangAsep',
  'fikri',
  'pakRt',
  'dede',
  'hajiRohman',
  'tehImas',
  'bahKarta',
  'ceuNining',
] as const;
export type NpcId = (typeof NPC_IDS)[number];

export type BodyKind = 'bapak' | 'ibu' | 'anak' | 'pemuda';
export type Headwear = 'default' | 'peci' | 'caping' | 'helm' | 'hair';

export interface PersonLook {
  readonly kind: BodyKind;
  readonly skin: number;
  readonly top: number;
  readonly bottom: number;
  /** Kerudung, cap or sarung stripe colour. */
  readonly accent: number;
  /** Overrides the body kind's usual head: a peci, a caping straw hat, a helmet or bare hair. */
  readonly headwear: Headwear;
}

export const ACTIVITIES = [
  'tidur',
  'dirumah',
  'nyapu',
  'ngobrol',
  'ngopi',
  'nyawah',
  'makan',
  'nongkrong',
  'sholat',
  'mengajar',
  'ngojek',
  'mengaji',
  'mainBola',
  'sekolah',
  'main',
  'mancing',
  'jualan',
  'nyuci',
  'jalan',
  'jumatan',
] as const;
export type ActivityId = (typeof ACTIVITIES)[number];

/** Where a schedule entry sends a resident: a named spot, or their own front door. */
export type ScheduleSpot = LocationId | 'home';

export interface ScheduleEntry {
  /** Minute of the day the entry starts, e.g. `hm('06:30')`. */
  readonly from: number;
  /** Weekdays the entry applies to; every day when absent. */
  readonly days?: readonly WeekdayId[];
  readonly at: ScheduleSpot;
  readonly activity: ActivityId;
  /** Inside a building: not drawn and can't be talked to. */
  readonly indoors?: boolean;
  /** Too busy to drop by the warung. */
  readonly busy?: boolean;
}

export interface Personality {
  /** Multiplies queue patience. */
  readonly patience: number;
  /** Multiplies how fast a dearer price puts them off (1 = everyone else). */
  readonly priceSensitivity: number;
  /** 0..1, how much they like to talk. */
  readonly chattiness: number;
  /** 0..1, chance they hand back change that was too generous. */
  readonly honesty: number;
}

export interface NpcDef {
  readonly id: NpcId;
  readonly look: PersonLook;
  readonly personality: Personality;
  /** Favourite items and how much they like each (relative weights). */
  readonly prefs: readonly { readonly itemId: ItemId; readonly weight: number }[];
  /** 0..1, how dependably they repay what they put on the slate. */
  readonly reliability: number;
  /** Chance they ask "dicatat dulu ya, Pak" when they shop. */
  readonly creditChance: number;
  /** Relative chance of being the named resident who drops by next. */
  readonly shopWeight: number;
  /** Goes to Friday prayers 11:30–13:00 (D-08). */
  readonly attendsJumatan: boolean;
  readonly home: BuildingId;
  readonly startAffinity: number;
  /** Entries in order of `from`; the first starts at midnight. */
  readonly schedule: readonly ScheduleEntry[];
}

/** Minutes since midnight for a clock time written `HH:MM`. */
export function hm(time: string): number {
  const [h = '0', m = '0'] = time.split(':');
  return Number(h) * 60 + Number(m);
}

const SCHOOL_DAYS: readonly WeekdayId[] = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
const SUNDAY: readonly WeekdayId[] = ['minggu'];

const SKIN = { light: 0xe0a878, mid: 0xc98b5e, deep: 0x9a6440 } as const;

const sleepAt = (at: ScheduleSpot = 'home'): ScheduleEntry => ({
  from: 0,
  at,
  activity: 'tidur',
  indoors: true,
  busy: true,
});

export const NPCS: Readonly<Record<NpcId, NpcDef>> = {
  buEuis: {
    id: 'buEuis',
    look: {
      kind: 'ibu',
      skin: SKIN.mid,
      top: 0xd9822b,
      bottom: 0x7a3b3b,
      accent: 0xf2b632,
      headwear: 'default',
    },
    personality: { patience: 1.2, priceSensitivity: 1.2, chattiness: 0.95, honesty: 0.8 },
    prefs: [
      { itemId: 'beras_liter', weight: 3 },
      { itemId: 'minyak_goreng', weight: 2 },
      { itemId: 'gula_pasir', weight: 2 },
      { itemId: 'telur', weight: 2 },
      { itemId: 'deterjen_sachet', weight: 1 },
      { itemId: 'kecap_sachet', weight: 1 },
    ],
    reliability: 0.9,
    creditChance: 0.15,
    shopWeight: 3,
    attendsJumatan: false,
    home: 'rumah5',
    startAffinity: 40,
    schedule: [
      sleepAt(),
      { from: hm('05:30'), at: 'home', activity: 'nyapu' },
      { from: hm('07:00'), at: 'warungNasi', activity: 'ngobrol' },
      { from: hm('09:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
      { from: hm('15:30'), at: 'home', activity: 'ngobrol' },
      { from: hm('17:00'), at: 'masjid', activity: 'jalan' },
      { from: hm('18:30'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
  mangUjang: {
    id: 'mangUjang',
    look: {
      kind: 'bapak',
      skin: SKIN.deep,
      top: 0x7a9a4a,
      bottom: 0x2b2420,
      accent: 0xe7c97a,
      headwear: 'caping',
    },
    personality: { patience: 1.1, priceSensitivity: 1.3, chattiness: 0.5, honesty: 0.9 },
    prefs: [
      { itemId: 'kopi_sachet', weight: 4 },
      { itemId: 'mi_instan_kuah', weight: 2 },
      { itemId: 'korek_api', weight: 1 },
      { itemId: 'gula_pasir', weight: 1 },
    ],
    reliability: 0.65,
    creditChance: 0.25,
    shopWeight: 3,
    attendsJumatan: true,
    home: 'rumah1',
    startAffinity: 35,
    schedule: [
      sleepAt(),
      { from: hm('05:00'), at: 'home', activity: 'ngopi' },
      { from: hm('06:00'), at: 'sawahBarat', activity: 'nyawah' },
      { from: hm('11:30'), at: 'home', activity: 'makan', indoors: true, busy: true },
      { from: hm('13:00'), at: 'sawahBarat', activity: 'nyawah' },
      { from: hm('17:00'), at: 'posRonda', activity: 'nongkrong' },
      { from: hm('19:30'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
  ustazHilman: {
    id: 'ustazHilman',
    look: {
      kind: 'bapak',
      skin: SKIN.light,
      top: 0xf4efe2,
      bottom: 0x2f6f5e,
      accent: 0x2f6f5e,
      headwear: 'peci',
    },
    personality: { patience: 1.4, priceSensitivity: 0.8, chattiness: 0.7, honesty: 1 },
    prefs: [
      { itemId: 'teh_celup', weight: 3 },
      { itemId: 'gula_pasir', weight: 2 },
      { itemId: 'lilin', weight: 1 },
      { itemId: 'air_mineral', weight: 2 },
      { itemId: 'sabun_mandi', weight: 1 },
    ],
    reliability: 0.98,
    creditChance: 0.03,
    shopWeight: 2,
    attendsJumatan: true,
    home: 'rumah2',
    startAffinity: 45,
    schedule: [
      sleepAt(),
      { from: hm('05:00'), at: 'masjid', activity: 'sholat', indoors: true, busy: true },
      { from: hm('06:00'), at: 'masjid', activity: 'nyapu' },
      { from: hm('08:00'), at: 'pesantren', activity: 'mengajar', indoors: true, busy: true },
      { from: hm('11:45'), at: 'masjid', activity: 'sholat' },
      { from: hm('13:30'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
      { from: hm('15:30'), at: 'masjid', activity: 'ngobrol' },
      { from: hm('18:00'), at: 'masjid', activity: 'sholat', indoors: true, busy: true },
      { from: hm('20:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
  buLilis: {
    id: 'buLilis',
    look: {
      kind: 'ibu',
      skin: SKIN.light,
      top: 0x3c7fb8,
      bottom: 0x2b2420,
      accent: 0x8a5aa6,
      headwear: 'default',
    },
    personality: { patience: 1, priceSensitivity: 1, chattiness: 0.75, honesty: 1 },
    prefs: [
      { itemId: 'permen', weight: 3 },
      { itemId: 'wafer', weight: 2 },
      { itemId: 'biskuit_sachet', weight: 2 },
      { itemId: 'teh_kemasan', weight: 1 },
      { itemId: 'pulsa_10k', weight: 1 },
      { itemId: 'sabun_mandi', weight: 1 },
    ],
    reliability: 0.92,
    creditChance: 0.05,
    shopWeight: 2,
    attendsJumatan: false,
    home: 'rumah3',
    startAffinity: 40,
    schedule: [
      sleepAt(),
      { from: hm('05:30'), at: 'home', activity: 'dirumah', indoors: true },
      {
        from: hm('06:30'),
        at: 'sd',
        days: SCHOOL_DAYS,
        activity: 'mengajar',
        indoors: true,
        busy: true,
      },
      { from: hm('07:00'), at: 'lapangan', days: SUNDAY, activity: 'jalan' },
      {
        from: hm('09:00'),
        at: 'home',
        days: SUNDAY,
        activity: 'dirumah',
        indoors: true,
        busy: true,
      },
      { from: hm('12:30'), at: 'sd', days: SCHOOL_DAYS, activity: 'ngobrol' },
      { from: hm('13:30'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
      { from: hm('16:00'), at: 'lapangan', activity: 'jalan' },
      { from: hm('18:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
  kangAsep: {
    id: 'kangAsep',
    look: {
      kind: 'pemuda',
      skin: SKIN.mid,
      top: 0x2f6f5e,
      bottom: 0x3f4a5a,
      accent: 0xd9312b,
      headwear: 'helm',
    },
    personality: { patience: 0.65, priceSensitivity: 1.1, chattiness: 0.6, honesty: 0.6 },
    prefs: [
      { itemId: 'kopi_sachet', weight: 3 },
      { itemId: 'mi_instan_goreng', weight: 2 },
      { itemId: 'air_mineral', weight: 2 },
      { itemId: 'korek_api', weight: 1 },
      { itemId: 'minuman_dingin', weight: 1 },
    ],
    reliability: 0.5,
    creditChance: 0.3,
    shopWeight: 2.5,
    attendsJumatan: true,
    home: 'rumah7',
    startAffinity: 30,
    schedule: [
      sleepAt(),
      { from: hm('05:30'), at: 'pangkalan', activity: 'ngojek' },
      { from: hm('11:30'), at: 'warungNasi', activity: 'makan' },
      { from: hm('12:30'), at: 'pangkalan', activity: 'ngojek' },
      { from: hm('18:30'), at: 'posRonda', activity: 'nongkrong' },
      { from: hm('21:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
  fikri: {
    id: 'fikri',
    look: {
      kind: 'pemuda',
      skin: SKIN.mid,
      top: 0xf4efe2,
      bottom: 0x2b5f5c,
      accent: 0x2b2420,
      headwear: 'peci',
    },
    personality: { patience: 1.1, priceSensitivity: 1.4, chattiness: 0.65, honesty: 0.95 },
    prefs: [
      { itemId: 'mi_instan_goreng', weight: 3 },
      { itemId: 'mi_instan_kuah', weight: 2 },
      { itemId: 'kerupuk', weight: 2 },
      { itemId: 'sampo_sachet', weight: 1 },
      { itemId: 'deterjen_sachet', weight: 1 },
    ],
    reliability: 0.8,
    creditChance: 0.12,
    shopWeight: 2,
    attendsJumatan: true,
    home: 'pesantren',
    startAffinity: 40,
    schedule: [
      sleepAt(),
      { from: hm('05:00'), at: 'home', activity: 'mengaji', indoors: true, busy: true },
      { from: hm('06:30'), at: 'home', activity: 'nyapu' },
      { from: hm('07:30'), at: 'home', activity: 'mengaji', indoors: true, busy: true },
      { from: hm('11:00'), at: 'lapangan', activity: 'mainBola' },
      { from: hm('12:00'), at: 'home', activity: 'mengaji', indoors: true, busy: true },
      { from: hm('15:30'), at: 'lapangan', activity: 'mainBola' },
      { from: hm('17:30'), at: 'home', activity: 'mengaji', indoors: true, busy: true },
      { from: hm('19:30'), at: 'posRonda', activity: 'nongkrong' },
      { from: hm('21:00'), at: 'home', activity: 'tidur', indoors: true, busy: true },
    ],
  },
  pakRt: {
    id: 'pakRt',
    look: {
      kind: 'bapak',
      skin: SKIN.mid,
      top: 0x8a5aa6,
      bottom: 0x3f4a5a,
      accent: 0x2b2420,
      headwear: 'peci',
    },
    personality: { patience: 1.15, priceSensitivity: 0.9, chattiness: 0.85, honesty: 0.95 },
    prefs: [
      { itemId: 'kopi_sachet', weight: 2 },
      { itemId: 'gas_lpg', weight: 1 },
      { itemId: 'obat_nyamuk', weight: 1 },
      { itemId: 'baterai_aa', weight: 1 },
      { itemId: 'lilin', weight: 1 },
      { itemId: 'gula_pasir', weight: 1 },
    ],
    reliability: 0.85,
    creditChance: 0.08,
    shopWeight: 2,
    attendsJumatan: true,
    home: 'rumah6',
    startAffinity: 40,
    schedule: [
      sleepAt(),
      { from: hm('05:30'), at: 'home', activity: 'dirumah', indoors: true },
      { from: hm('06:30'), at: 'home', activity: 'nyapu' },
      { from: hm('08:00'), at: 'posRonda', activity: 'ngobrol' },
      { from: hm('11:30'), at: 'home', activity: 'makan', indoors: true, busy: true },
      { from: hm('14:00'), at: 'lapangan', activity: 'jalan' },
      { from: hm('16:00'), at: 'posRonda', activity: 'nongkrong' },
      { from: hm('21:30'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
  dede: {
    id: 'dede',
    look: {
      kind: 'anak',
      skin: SKIN.mid,
      top: 0xf4efe2,
      bottom: 0xd9312b,
      accent: 0x3c7fb8,
      headwear: 'default',
    },
    personality: { patience: 0.8, priceSensitivity: 1.5, chattiness: 0.9, honesty: 1 },
    prefs: [
      { itemId: 'permen', weight: 4 },
      { itemId: 'wafer', weight: 3 },
      { itemId: 'kerupuk', weight: 2 },
      { itemId: 'keripik_singkong', weight: 2 },
      { itemId: 'es_teh_plastik', weight: 2 },
    ],
    reliability: 0.7,
    creditChance: 0,
    shopWeight: 2.5,
    attendsJumatan: false,
    home: 'rumah10',
    startAffinity: 45,
    schedule: [
      sleepAt(),
      { from: hm('05:30'), at: 'home', activity: 'dirumah', indoors: true },
      { from: hm('06:15'), at: 'home', activity: 'main' },
      {
        from: hm('06:45'),
        at: 'sd',
        days: SCHOOL_DAYS,
        activity: 'sekolah',
        indoors: true,
        busy: true,
      },
      { from: hm('07:00'), at: 'lapangan', days: SUNDAY, activity: 'mainBola' },
      { from: hm('12:00'), at: 'lapangan', activity: 'main' },
      { from: hm('14:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
      { from: hm('15:30'), at: 'kolam', activity: 'mancing' },
      { from: hm('17:30'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
  hajiRohman: {
    id: 'hajiRohman',
    look: {
      kind: 'bapak',
      skin: SKIN.light,
      top: 0xf4efe2,
      bottom: 0x5a4232,
      accent: 0xf4efe2,
      headwear: 'peci',
    },
    personality: { patience: 1.1, priceSensitivity: 0.7, chattiness: 0.55, honesty: 1 },
    prefs: [
      { itemId: 'teh_celup', weight: 2 },
      { itemId: 'gula_pasir', weight: 2 },
      { itemId: 'pasta_gigi', weight: 1 },
      { itemId: 'air_mineral', weight: 1 },
      { itemId: 'susu_kotak', weight: 1 },
    ],
    reliability: 1,
    creditChance: 0,
    shopWeight: 1,
    attendsJumatan: true,
    home: 'rumahRohman',
    startAffinity: 35,
    schedule: [
      sleepAt(),
      { from: hm('05:00'), at: 'masjid', activity: 'sholat', indoors: true, busy: true },
      { from: hm('06:00'), at: 'rumahRohman', activity: 'ngopi' },
      { from: hm('09:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
      { from: hm('15:00'), at: 'rumahRohman', activity: 'ngobrol' },
      { from: hm('17:00'), at: 'masjid', activity: 'jalan' },
      { from: hm('19:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
  tehImas: {
    id: 'tehImas',
    look: {
      kind: 'ibu',
      skin: SKIN.mid,
      top: 0xf6c445,
      bottom: 0x2f6f5e,
      accent: 0xd9312b,
      headwear: 'default',
    },
    personality: { patience: 1, priceSensitivity: 1.2, chattiness: 0.8, honesty: 0.9 },
    prefs: [
      { itemId: 'minyak_goreng', weight: 3 },
      { itemId: 'telur', weight: 3 },
      { itemId: 'beras_liter', weight: 2 },
      { itemId: 'garam', weight: 1 },
      { itemId: 'kecap_sachet', weight: 2 },
    ],
    reliability: 0.88,
    creditChance: 0.12,
    shopWeight: 2,
    attendsJumatan: false,
    home: 'warungNasi',
    startAffinity: 45,
    schedule: [
      sleepAt(),
      { from: hm('05:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
      { from: hm('05:45'), at: 'warungNasi', activity: 'jualan', busy: true },
      { from: hm('10:00'), at: 'warungNasi', activity: 'jualan' },
      { from: hm('11:00'), at: 'warungNasi', activity: 'jualan', busy: true },
      { from: hm('14:00'), at: 'warungNasi', activity: 'jualan' },
      { from: hm('21:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
  bahKarta: {
    id: 'bahKarta',
    look: {
      kind: 'bapak',
      skin: SKIN.deep,
      top: 0x5a4232,
      bottom: 0x2b2420,
      accent: 0xe8e2d6,
      headwear: 'hair',
    },
    personality: { patience: 1.3, priceSensitivity: 1.25, chattiness: 1, honesty: 0.95 },
    prefs: [
      { itemId: 'kopi_sachet', weight: 3 },
      { itemId: 'baterai_aa', weight: 2 },
      { itemId: 'gula_pasir', weight: 1 },
      { itemId: 'obat_nyamuk', weight: 1 },
      { itemId: 'korek_api', weight: 1 },
    ],
    reliability: 0.75,
    creditChance: 0.15,
    shopWeight: 2,
    attendsJumatan: true,
    home: 'rumah8',
    startAffinity: 40,
    schedule: [
      sleepAt(),
      { from: hm('05:30'), at: 'home', activity: 'dirumah', indoors: true },
      { from: hm('06:00'), at: 'posRonda', activity: 'ngopi' },
      { from: hm('11:00'), at: 'home', activity: 'tidur', indoors: true, busy: true },
      { from: hm('15:00'), at: 'kolam', activity: 'mancing' },
      { from: hm('17:30'), at: 'posRonda', activity: 'nongkrong' },
      { from: hm('21:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
  ceuNining: {
    id: 'ceuNining',
    look: {
      kind: 'ibu',
      skin: SKIN.deep,
      top: 0x7a9a4a,
      bottom: 0x5a4232,
      accent: 0x3c7fb8,
      headwear: 'default',
    },
    personality: { patience: 0.95, priceSensitivity: 1.45, chattiness: 0.6, honesty: 0.95 },
    prefs: [
      { itemId: 'beras_liter', weight: 3 },
      { itemId: 'mi_instan_kuah', weight: 2 },
      { itemId: 'deterjen_sachet', weight: 3 },
      { itemId: 'sabun_mandi', weight: 1 },
      { itemId: 'telur', weight: 1 },
    ],
    reliability: 0.55,
    creditChance: 0.45,
    shopWeight: 2.5,
    attendsJumatan: false,
    home: 'rumah10',
    startAffinity: 35,
    schedule: [
      sleepAt(),
      { from: hm('05:30'), at: 'home', activity: 'nyuci' },
      { from: hm('08:00'), at: 'rumahRohman', activity: 'nyuci', busy: true },
      { from: hm('11:30'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
      { from: hm('14:00'), at: 'warungNasi', activity: 'nyuci', busy: true },
      { from: hm('16:30'), at: 'home', activity: 'ngobrol' },
      { from: hm('18:00'), at: 'home', activity: 'dirumah', indoors: true, busy: true },
    ],
  },
};

export const NPC_LIST: readonly NpcDef[] = NPC_IDS.map((id) => NPCS[id]);

export function isNpcId(value: string): value is NpcId {
  return (NPC_IDS as readonly string[]).includes(value);
}
