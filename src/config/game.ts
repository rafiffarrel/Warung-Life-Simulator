/**
 * Every tunable number in the game lives here. Systems read from these
 * objects instead of hard-coding values, so balancing never touches logic.
 */
import type { Weather } from '../sim/state';

/** Colours the browser and the installed app use around the game. */
export const BRAND = {
  /** Toolbar and status bar (terracotta). */
  theme: '#c4643f',
  /** Splash screen behind the icon while the app starts (cream). */
  background: '#f4e9d4',
} as const;

export const TIME = {
  /** Real seconds per simulation tick (10 Hz). */
  simDt: 0.1,
  /** Real seconds per in-game minute (the brief's TIME_SCALE). */
  realSecPerGameMin: 0.5,
  /** Longest frame the loop catches up on, in real seconds (avoids a spiral of death). */
  maxFrameDelta: 0.25,
  /** Hour Pak Darmo wakes up. */
  dayStartHour: 5,
  /** Earliest hour he may go to bed. */
  sleepFromHour: 19,
  /** Hours after the day's midnight when he dozes off if still awake (25 = 01:00). */
  dozeOffHour: 25,
  /** The clock runs at this fraction of normal speed while Pak Darmo serves at the counter. */
  counterFactor: 0.5,
  /** ...and this many times faster while he rests on a bale-bale. */
  restFactor: 4,
  /** ...while he is away at a side job or a village gathering. */
  awayFactor: 6,
  /** ...while he waits for a bite at the pond. */
  fishingFactor: 3,
  /** Hour he wakes during Ramadan when he gets up for sahur. */
  sahurHour: 3,
} as const;

export const CALENDAR = {
  daysPerWeek: 7,
  daysPerMonth: 28,
  monthsPerYear: 12,
  daysPerSemester: 28,
  /** Month of day 1; 0 = Januari, 7 = Agustus. */
  startMonth: 7,
  /** Weekday of day 1; 0 = Senin. */
  startWeekday: 0,
} as const;

export interface WeatherConfig {
  /** Hours at which each weather segment of the day begins; the first must be the wake-up hour. */
  readonly segmentStartHours: readonly number[];
  /** Chance that a segment keeps the previous segment's weather. */
  readonly persistence: number;
  /** Months (0 = Januari) that use the rainy-season odds. */
  readonly rainyMonths: readonly number[];
  /** Relative weights for a freshly rolled segment. */
  readonly odds: {
    readonly dry: Readonly<Record<Weather, number>>;
    readonly rainy: Readonly<Record<Weather, number>>;
  };
  /** Weather for the whole first day, so the tutorial starts sunny. */
  readonly firstDay: Weather;
}

export const WEATHER: WeatherConfig = {
  segmentStartHours: [5, 11, 15, 19],
  persistence: 0.5,
  rainyMonths: [10, 11, 0, 1, 2],
  odds: {
    dry: { cerah: 55, berawan: 30, hujan: 12, hujanDeras: 3 },
    rainy: { cerah: 25, berawan: 30, hujan: 30, hujanDeras: 15 },
  },
  firstDay: 'cerah',
};

export const PROGRESSION = {
  /** Warung level at the start of the game; items unlock by level. */
  startLevel: 1,
  maxLevel: 10,
  /** Price of the kiosk building at level 10; owning it ends the rent (M5 balance pass, D-104). */
  kioskPrice: 20_000_000,
} as const;

export const RENT = {
  /** Weekly rent to Haji Rohman by warung level (index 0 = level 1); it rises at 3, 5, 7 and 9. */
  weeklyByLevel: [
    50_000, 50_000, 75_000, 75_000, 100_000, 100_000, 125_000, 125_000, 150_000, 150_000,
  ],
  /** Rent falls due every this many days, first on this day (day 7 is a Minggu). */
  everyDays: 7,
  firstDueDay: 7,
  /** Reputation lost for each further week the rent stays unpaid after the warning letter. */
  lateRepPenalty: -2,
} as const;

export const TUITION = {
  /** Raka's UKT for semester 1, growing by `growth` each semester, rounded to `rounding`. */
  base: 1_000_000,
  growth: 0.075,
  rounding: 5_000,
  semesters: 8,
  /** UKT is due every semester length (28 days), on the last day of the semester. */
  everyDays: 28,
  /** Days after the due day before the koperasi steps in (D-23). */
  graceDays: 3,
  /** Reminder toasts start this many days before the due day. */
  remindDays: 3,
} as const;

export const COOP = {
  /** Koperasi loan interest per week (D-23), rounded up to `rounding`. */
  weeklyRate: 0.02,
  rounding: 100,
} as const;

export const JAR = {
  /** Amounts offered by the celengan buttons. */
  steps: [50_000, 100_000],
} as const;

export const QRIS = {
  /** Share of cash customers who pay by QRIS once the stand is installed. */
  share: 0.35,
  /** Merchant discount rate on QRIS payments (brief §5.4). */
  mdr: 0.003,
} as const;

export const DIGITAL = {
  /** The digital deposit is topped up from savings in steps of this much. */
  topUpStep: 50_000,
  /** Share of patience a wrong number costs. */
  wrongNumberPatience: 0.15,
  /** Digits in a phone number (starting 08) and in an electricity meter number. */
  phoneDigits: 12,
  meterDigits: 11,
} as const;

export const EVENTS = {
  /** No random events before this day, so the first days stay calm. */
  calmDays: 3,
  /** Chance each game hour that one random event starts. */
  hourlyChance: 0.05,
} as const;

export const FLOOD = {
  /** Chance each hour of heavy rain that the road floods (banjir). */
  chancePerHour: 0.3,
  /** Game minutes from the warning until the water reaches the warung. */
  warnMinutes: 60,
  /** Energi it takes to lift the low goods onto the bench. */
  liftEnergi: 6,
  /** Share of each low-stored item lost when nothing was lifted (D-20). */
  lossMin: 0.3,
  lossMax: 0.6,
  /** Metres from the counter within which the goods can be lifted. */
  reach: 7,
} as const;

export const POWER_CUT = {
  /** Game minutes the power stays off. */
  minMinutes: 120,
  maxMinutes: 300,
} as const;

export const PRICE_SPIKE = {
  /** Supplier and fair price multiplier for one category, and how many days it lasts. */
  multMin: 1.15,
  multMax: 1.25,
  daysMin: 3,
  daysMax: 5,
} as const;

export const GROUP_ORDER = {
  /** A rombongan asks for this many different goods, this many of each. */
  lines: [3, 4],
  qty: [3, 6],
  /** They wait this much longer than one customer. */
  patienceMult: 1.6,
} as const;

export const THIEF = {
  /** Units taken of one or two goods. */
  units: [2, 5],
  /** Reputation for a thief caught on CCTV (the village feels safer). */
  caughtRep: 1,
} as const;

export const FISHING = {
  /** Game minutes from the cast until a fish bites. */
  biteMin: 10,
  biteMax: 35,
  /** Energi each cast takes, and the least Energi he needs to go fishing. */
  castEnergi: 1,
  minEnergi: 10,
  /** Hours the pond is open for fishing: [from, to). */
  hours: [5, 21],
} as const;

export const SIDE_JOB = {
  /** The wage paid is this share of the full wage plus the rest scaled by the mini-game score. */
  baseShare: 0.5,
  /** He needs this much Energi left over after the job's cost. */
  energiMargin: 5,
  /** Affinity with the resident who offers the job. */
  affinity: 2,
} as const;

export const DAILY_REWARD = {
  /** Days on the calendar; the track starts again after the last one. */
  trackDays: 30,
  /** Pay for an ordinary day, every 4th day and the last day. */
  daily: 5_000,
  bigEvery: 4,
  big: 20_000,
  final: 50_000,
} as const;

/** Tuning for the UI mini-games (they only report a result to the sim). */
export const MINIGAMES = {
  reel: {
    /** Height of the green catch box, as a share of the bar, for the easiest fish. */
    zoneSize: 0.32,
    /** How much smaller the box gets for the hardest fish. */
    zoneShrink: 0.14,
    /** Upward push while held and the pull back down, in bar heights per second². */
    lift: 2.6,
    gravity: 1.8,
    /** How fast the fish darts about: base and extra for the hardest fish (bar heights / s). */
    fishSpeed: 0.22,
    fishSpeedExtra: 0.55,
    /** The catch meter: where it starts and how fast it fills or drains per second. */
    progressStart: 0.3,
    gain: 0.32,
    drain: 0.22,
  },
  rhythm: {
    beats: 8,
    /** Seconds to the first seedling and between seedlings. */
    lead: 1.6,
    interval: 0.95,
    /** Seconds either side of the beat for a perfect and for a good tap. */
    perfect: 0.11,
    good: 0.24,
    goodScore: 0.6,
  },
  timing: {
    tubes: 5,
    /** Sweeps of the needle per second for the first tube, and how much faster each next one is. */
    speed: 0.7,
    speedUp: 0.15,
    /** Width of the green zone, and the margin either side of it that still counts half. */
    zone: 0.2,
    near: 0.08,
  },
  quiz: {
    questions: 5,
    /** Seconds to answer each question. */
    seconds: 10,
    choices: 4,
  },
  sprint: {
    /** Seconds between one customer leaving and the next stepping up. */
    gap: 0.4,
    /** A customer's stars drop by one every this many seconds, and by one per wrong item. */
    starEvery: 2.5,
    /** Items on the counter to choose from, and most items in one order. */
    goods: 6,
    maxLines: 3,
  },
} as const;

export const ADU_LARIS = {
  /** Length of the sprint in real seconds. */
  seconds: 60,
  /** Most customers one person can serve in a minute; higher reports are clamped. */
  maxServed: 30,
  /** Prize by rank, 1st to 4th. */
  prizes: [50_000, 25_000, 15_000, 5_000],
  /** Rival scores: base plus this much per warung level, give or take `spread`. */
  rivalBase: 40,
  rivalPerLevel: 4,
  rivalSpread: 0.3,
} as const;

export const DAILIES = {
  /** Daily tasks drawn each morning. */
  count: 3,
} as const;

export const STORY = {
  /** Days into each semester when Raka's two messages arrive. */
  messageDays: [6, 17],
} as const;

export const ECONOMY = {
  /** Uang simpanan at the start, in Rupiah. */
  startSavings: 750_000,
  /** Small notes and coins in the cash drawer at the start (count per denomination). */
  startDrawer: { 500: 20, 1000: 20, 2000: 15, 5000: 8, 10000: 5, 20000: 0, 50000: 0, 100000: 0 },
  /** Packs already on the shelf on day 1. */
  starterPacks: {
    mi_instan_goreng: 2,
    mi_instan_kuah: 1,
    kopi_sachet: 2,
    gula_pasir: 1,
    sabun_mandi: 1,
    permen: 1,
  },
  /** Sell prices move in steps of this many Rupiah. */
  priceStep: 500,
  /** Highest sell price as a multiple of the fair price. */
  maxPriceRatio: 3,
  /** Supplier pack prices are rounded to this many Rupiah. */
  supplierRounding: 100,
  /** Weekly supplier price walk per category: step size and bounds of the multiplier. */
  marketSigma: 0.035,
  marketMin: 0.9,
  marketMax: 1.1,
  /** "Tukar uang": once a day, this much from savings comes back as small change. */
  exchangeBundle: { 500: 10, 1000: 10, 2000: 5, 5000: 5, 10000: 0, 20000: 0, 50000: 0, 100000: 0 },
} as const;

export const DELIVERY = {
  ojekMinutes: 30,
  ojekFee: 5_000,
  ojekMaxPacks: 5,
  /** The kurir comes the next morning at this hour. */
  kurirHour: 7,
  kurirFee: 10_000,
  /** Kurir orders at least this big ship free. */
  kurirFreeFrom: 100_000,
  /** Motorbike speed in metres per real second. */
  bikeSpeed: 9,
  /** Real seconds the courier spends dropping boxes. */
  dropSeconds: 2,
} as const;

export const SHOP = {
  /** Shelf space at the start, in slots (each item pack uses `shelfSlots`). */
  shelfSlots: 40,
  /** Places in the queue in front of the counter, including the one at the counter. */
  queueSlots: 4,
} as const;

export const CUSTOMERS = {
  /** Base arrivals per game hour by hour of day (index 0 = 00:00), at reputation 50 in fine weather. */
  ratePerHour: [
    0.1, 0.1, 0.1, 0.1, 0.1, 0.5, 2.0, 2.4, 1.6, 1.0, 1.0, 1.4, 1.6, 1.2, 0.9, 1.0, 1.6, 2.0, 2.0,
    1.6, 1.2, 0.6, 0.3, 0.1,
  ],
  /** Arrival multiplier = repBase + repSpan × reputation / 100 (0.5× at 0, 1.8× at 100). */
  repBase: 0.5,
  repSpan: 1.3,
  /** A bigger warung draws more people: arrivals grow this much per level above 1. */
  levelArrival: 0.15,
  weatherMult: { cerah: 1, berawan: 0.95, hujan: 0.75, hujanDeras: 0.5 },
  /** Hours [from, to) that count as evening for the lampu terang bonus. */
  eveningHours: [17, 22],
  /** Walking speed in metres per real second. */
  walkSpeed: 2.2,
  /** Patience in real seconds at reputation 50, plus this much per reputation point above 50. */
  patienceSec: 60,
  patiencePerRep: 0.2,
  /** Patience drains this much slower while nobody minds the counter. */
  unattendedDrain: 0.5,
  /** Relative odds of 1, 2 or 3 different items in an order. */
  lineCountWeights: [5, 3, 2],
  /** Chance per level above 1 that a customer picks up one more item (a fuller warung tempts). */
  levelExtraLine: 0.08,
  /** Relative odds of buying 1, 2 or 3 of an item. */
  qtyWeights: [55, 30, 15],
  /** Chance to pick another item of the same category when one is sold out. */
  substituteChance: 0.3,
  /** How customers pay cash: exact money, the smallest note that covers it, one note up, or 100k. */
  tenderOdds: { exact: 25, smallest: 45, nextUp: 20, big: 10 },
  /** "Minta uang pas": chance they have exact money, and the share of patience it costs. */
  exactChance: 0.6,
  exactPatienceCost: 0.2,
  /** Chance a customer hands back change that was too generous. */
  honesty: 0.4,
} as const;

/** Purchase probability, the brief's §5.3 formula with retuned intercept and slope (D-56). */
export const PRICING = {
  /** Base chance at the reference price, and how fast it falls per unit of price ratio above it. */
  atFair: 0.95,
  slope: 1.75,
  baseMin: 0.05,
  baseMax: 1,
  repCenter: 50,
  repDivisor: 250,
  affinityDivisor: 500,
  pMin: 0.02,
  pMax: 0.98,
  /** Price ratio bands for the Murah / Wajar / Mahal / Kemahalan labels (upper bounds). */
  bands: { murah: 0.95, wajar: 1.1, mahal: 1.3 },
} as const;

export const SERVICE = {
  /** Real seconds a checkout may take before stars drop: base plus per unit ordered. */
  expectedSec: 15,
  expectedSecPerUnit: 2,
  /** Stars lost when service takes longer than 1.5× and 2× the expected time. */
  slowRatio: 1.5,
  verySlowRatio: 2,
  /** At most this many stars are lost for wrong lines. */
  maxWrongLinePenalty: 3,
  shortChangeStars: 2,
} as const;

export const REPUTATION = {
  start: 40,
  /** Reputation change per star rating, 1 to 5 stars (gains softened in D-57). */
  perStar: [-0.6, -0.3, 0, 0.08, 0.2],
  shortChange: -1.5,
  /** Only charged when the refused price was above the Wajar band (D-57). */
  priceReject: -0.5,
  leftEmpty: -0.5,
  leftImpatient: -1,
  /** Fainting from exhaustion (brief §4). */
  faint: -2,
  /** Letting a debt go ("diikhlaskan"): debts handled kindly. */
  forgiveDebt: 1,
  /** Pressing a debtor hard gets talked about. */
  collectFirmly: -0.5,
} as const;

export const NEEDS = {
  /** Energi, Lapar and Haus on day 1 (100 = full, 0 = empty). */
  start: { energi: 100, lapar: 80, haus: 80 },
  /** Points lost per game hour while awake. */
  decayPerHour: { energi: 3.5, lapar: 5, haus: 5.5 },
  /** Decay multiplier while serving at the counter ("faster while working"). */
  counterMult: 1.4,
  /** Energi drains this much faster while Lapar or Haus is empty. */
  emptyMult: 2,
  /** Below this a need is low: slower walk, wobbly hands, a warning toast. */
  low: 25,
  /** Walking speed multiplier while any need is low. */
  slowWalk: 0.7,
  /** Waking up: Energi after a night in bed, after dozing off, after fainting. */
  wake: { sleep: 100, dozeOff: 70, faint: 60 },
  /** Lapar and Haus lost overnight. */
  overnight: { lapar: 20, haus: 20 },
  /** Fainting costs this share of the cash on hand ("berobat"). */
  faintCashShare: 0.1,
  /** Energi regained per game hour on a bale-bale, and how long one rest lasts (game minutes). */
  restPerHour: 30,
  restMinutes: 60,
  /** A plate of nasi with a glass of teh tawar from the warung nasi next door. */
  meal: { price: 12_000, lapar: 60, haus: 25, openHour: 6, closeHour: 21 },
  /** Petting Belang once a day. */
  petEnergi: 5,
  /** Energi it takes to sweep the warung. */
  sweepEnergi: 3,
} as const;

export const SOCIAL = {
  /** Affinity for the first chat of the day with a resident (brief §7.4). */
  talk: 2,
  /** Gift from stock: one of their favourite items, or anything else. */
  giftFavourite: 8,
  giftOther: 3,
  /** After a sale to a resident: 4–5 stars, and 1–2 stars. */
  servedWell: 1,
  servedBadly: -2,
  /** Saying no when they ask to put it on the slate. */
  refuseCredit: -5,
  /** Chance a named resident is the next customer instead of a generic villager. */
  namedShare: 0.4,
  /** A loyal regular (after their side-story) is this much likelier to be picked. */
  loyalWeight: 2,
  /** Regulars with at least this affinity sometimes just ask for "yang biasa". */
  vagueMinAffinity: 45,
  vagueChance: 0.35,
  /** Walking speed of residents in metres per real second. */
  walkSpeed: 2.4,
  /** Distance at which Pak Darmo can talk to a resident or pet the cat. */
  talkRadius: 1.8,
  /** Friday prayers: residents who attend are at the masjid between these minutes of the day. */
  jumatan: { from: 690, to: 780 },
  /** Residents standing at the same spot spread out on a ring this wide (metres). */
  crowdRadius: 0.8,
} as const;

export const DEBT = {
  /** Days until the promised payback, chosen per resident from this range. */
  promiseDays: [2, 6],
  /** How far a broken promise is pushed back. */
  extendDays: [2, 4],
  /** Share of the debt paid when a resident pays only part. */
  partialShare: 0.5,
  /** Collecting in person: base chance, plus reliability and affinity terms; firm adds a bonus. */
  collectBase: 0.2,
  collectReliability: 0.4,
  collectAffinityDivisor: 250,
  collectFirmBonus: 0.25,
  /** Affinity change for asking gently or firmly, and for letting a debt go. */
  askGently: -1,
  askFirmly: -8,
  forgive: 10,
  /** Chance a resident pays cash after being refused credit (otherwise they leave). */
  payAfterRefusal: 0.5,
  /** Settled debts kept for the Buku Utang history. */
  historyKept: 30,
} as const;

export const DUST = {
  /** Dust gained per game hour while the warung is open, and per sale. */
  perHourOpen: 4,
  perSale: 0.5,
  /** At this much dust customers notice: one star less per sale and a warning. */
  dirty: 60,
  dirtyStars: 1,
} as const;

export const CAT = {
  /** Walking speed in metres per real second. */
  walkSpeed: 1.6,
  /** Real seconds Belang idles at a spot before wandering on. */
  idleMin: 10,
  idleMax: 25,
  /** Hours (start, end) of the naps on the warung counter. */
  naps: [
    [12, 15],
    [20, 23],
  ],
} as const;

export const STATS = {
  /** Day summaries kept for the weekly Buku Kas view. */
  daysKept: 56,
  /** Recent customers kept for the Riwayat pelanggan tab. */
  customerLogKept: 200,
} as const;

export const DEMAND = {
  /** Demand multiplier per item time-of-day curve, for morning (05–10), midday (10–15) and evening (15+). */
  curves: {
    flat: [1, 1, 1],
    morning: [1.7, 0.8, 0.6],
    noon: [0.8, 1.7, 0.9],
    evening: [0.6, 0.9, 1.7],
  },
  /** Hours at which midday and evening begin. */
  middayHour: 10,
  eveningHour: 15,
} as const;

export const WORLD = {
  /** Side length of the square village map, in world units (1 unit = 1 m). */
  size: 120,
  /** Furthest the player may walk from the centre along either axis. */
  walkLimit: 58,
} as const;

export const PLAYER = {
  /** Walking speed in metres per real second. */
  speed: 4.5,
  /** Collision radius in metres. */
  radius: 0.35,
  /** Longest single movement sub-step, in metres, so fast frames can't tunnel through walls. */
  maxStep: 0.2,
  /** How often the render layer reports the player's position to the sim, in real seconds. */
  reportInterval: 0.1,
  /** Walking bob height in metres and steps per metre walked. */
  bobHeight: 0.06,
  bobFrequency: 1.6,
} as const;

export const NAV = {
  /** Nav grid cell size in metres; small enough that a 1.6 m doorway stays open. */
  cellSize: 0.5,
  /** Walkers' radius: cells closer than this to an obstacle are blocked. */
  clearance: 0.3,
} as const;

export const CAMERA = {
  fov: 45,
  /** Downward angle of the follow camera, in degrees. */
  pitchDeg: 50,
  /** Distance from the camera to the player on a landscape screen, in metres. */
  distance: 24,
  /** Portrait screens see less sideways; the distance grows by up to this factor. */
  maxPortraitBoost: 1.7,
  /** Aspect ratio (width / height) below which the portrait boost starts. */
  portraitAspect: 0.9,
  minZoom: 0.55,
  maxZoom: 1.5,
  /** Distance factor while the player is inside a building. */
  indoorFactor: 0.6,
  /** Counter shot: camera distance in metres, and how far south of Pak Darmo it aims so the
   * customers sit above the counter panel on screen. */
  counterDistance: 8.5,
  counterFocusOffset: 1.8,
  /** Exponential smoothing rates (higher = snappier). */
  followRate: 6,
  zoomRate: 5,
  /** Height above the ground the camera looks at, in metres. */
  targetHeight: 1,
  near: 0.5,
  far: 320,
} as const;

/** Performance budgets (brief §7.4, docs/PERFORMANCE.md), shown in the dev overlay. */
export const PERF_BUDGET = {
  drawCalls: 150,
  /** The target is 60 fps; the overlay marks the fps once it drops below this. */
  fpsWarnBelow: 55,
} as const;

export const RENDER = {
  /** Times the auto resolution may switch between lowering and raising before it settles low. */
  resolutionFlipflops: 3,
  shadowMapSize: 1024,
  /** Half-size of the sun's shadow frustum around the player, in metres. */
  shadowRange: 28,
} as const;

/** Rain streaks around the player and the flood water sheet. */
export const WEATHER_FX = {
  /** Streaks drawn for each kind of rain. */
  rain: { cerah: 0, berawan: 0, hujan: 320, hujanDeras: 760 },
  /** Streaks fall in a column this wide and tall around the player, this fast (m/s). */
  rainRadius: 16,
  rainTop: 12,
  rainSpeed: 17,
  /** Highest the flood water climbs before the deadline: just under the floors. */
  floodTop: 0.1,
  /** How quickly the water level follows its target (per second). */
  floodRate: 1.5,
} as const;

export const INPUT = {
  /** Radius of the on-screen joystick base, in CSS pixels. */
  joystickRadius: 56,
  /** Joystick deflection (0..1) ignored as noise. */
  joystickDeadzone: 0.12,
} as const;

/** One point of the day/night colour cycle; colours are sRGB hex. */
export interface SkyKeyframe {
  /** Minute of the day, 0..1440. */
  readonly minute: number;
  readonly sky: number;
  readonly hemiSky: number;
  readonly hemiGround: number;
  readonly hemiIntensity: number;
  readonly sunColor: number;
  readonly sunIntensity: number;
}

const NIGHT: Omit<SkyKeyframe, 'minute'> = {
  sky: 0x16203a,
  hemiSky: 0x3e4c7c,
  hemiGround: 0x1d2416,
  hemiIntensity: 0.6,
  sunColor: 0x8fa3d9,
  sunIntensity: 0.4,
};
const MIDDAY: Omit<SkyKeyframe, 'minute'> = {
  sky: 0xbfe3ee,
  hemiSky: 0xcde9f2,
  hemiGround: 0x7d8f52,
  hemiIntensity: 1.05,
  sunColor: 0xfff1d6,
  sunIntensity: 1.7,
};

export const LIGHTING = {
  /** Keyframes must start at minute 0 and end at minute 1440. */
  keyframes: [
    { minute: 0, ...NIGHT },
    {
      minute: 300,
      sky: 0x4a5788,
      hemiSky: 0x7d8cc0,
      hemiGround: 0x3a3f2e,
      hemiIntensity: 0.95,
      sunColor: 0xb9a6d6,
      sunIntensity: 0.55,
    },
    {
      minute: 360,
      sky: 0xf2b08a,
      hemiSky: 0xf6c8a8,
      hemiGround: 0x5a5a38,
      hemiIntensity: 0.85,
      sunColor: 0xffc58f,
      sunIntensity: 1.0,
    },
    { minute: 480, ...MIDDAY },
    { minute: 960, ...MIDDAY },
    {
      minute: 1050,
      sky: 0xf6c48f,
      hemiSky: 0xf5d2a6,
      hemiGround: 0x6f6a40,
      hemiIntensity: 0.95,
      sunColor: 0xffb070,
      sunIntensity: 1.4,
    },
    {
      minute: 1110,
      sky: 0x8a6f9e,
      hemiSky: 0x9a86b0,
      hemiGround: 0x3c3a2a,
      hemiIntensity: 0.72,
      sunColor: 0xd0845e,
      sunIntensity: 0.6,
    },
    { minute: 1170, ...NIGHT, sky: 0x1f2a4a },
    { minute: 1440, ...NIGHT },
  ] as readonly SkyKeyframe[],
  /** Sun is above the horizon between these minutes. */
  sunrise: 330,
  sunset: 1110,
  /** Lamps fade on over [lampsOn, lampsOn + lampFade] and off over [lampsOff - lampFade, lampsOff]. */
  lampsOn: 1080,
  lampsOff: 360,
  lampFade: 10,
  /** Grey that overcast weather pulls the sky towards. */
  overcast: 0x8a929a,
  /** How quickly the scene eases into new weather (higher = faster). */
  weatherRate: 0.6,
  lampIntensity: 1.6,
  warungBulbIntensity: 6,
} as const;

/** How each weather tints the scene. */
export interface WeatherLook {
  /** Multiplier on all light intensities. */
  readonly light: number;
  /** 0..1 blend of sky colours toward overcast grey. */
  readonly gray: number;
  readonly fogNear: number;
  readonly fogFar: number;
}

export const WEATHER_LOOK: Readonly<Record<Weather, WeatherLook>> = {
  cerah: { light: 1, gray: 0, fogNear: 70, fogFar: 180 },
  berawan: { light: 0.85, gray: 0.3, fogNear: 55, fogFar: 155 },
  hujan: { light: 0.68, gray: 0.55, fogNear: 35, fogFar: 115 },
  hujanDeras: { light: 0.52, gray: 0.7, fogNear: 22, fogFar: 85 },
};

/** Small motion touches (all skipped when the system asks for reduced motion). */
export const JUICE = {
  /** The money counter rolls to a new amount over this long. */
  countUpMs: 650,
  /** While rolling it shows whole steps of this many rupiah. */
  countUpStep: 100,
  /** Confetti pieces for a level up or the ending. */
  confettiPieces: 36,
} as const;

export const UI = {
  /** The loading screen fades out over this long once the village has drawn. */
  loadingFadeMs: 450,
  /** How long a toast stays on screen, in milliseconds. */
  toastMs: 3500,
  /** Most toasts shown at once; older ones drop off. */
  maxToasts: 3,
} as const;

/** The guided first day (brief §10). */
export const TUTORIAL = {
  /** Customers to serve in the serving step. */
  serve: 3,
  /** Real seconds Pak Darmo must stand still before the folded guide card opens again. */
  unfoldAfterStill: 0.6,
  /** Screens up to this tall (CSS px), phones held sideways included, start with the guide card folded. */
  foldBelowHeight: 600,
} as const;

/** Autosave timing and Kode Warung limits (brief §9). */
export const SAVE = {
  /** Real milliseconds between timed autosaves. */
  intervalMs: 60_000,
  /** Largest unpacked Kode Warung accepted, in bytes. */
  maxCodeBytes: 16 * 1024 * 1024,
} as const;

/** A graphics preset in Settings. */
export interface QualityPreset {
  /** Device-pixel-ratio range handed to the canvas. */
  readonly dpr: readonly [number, number];
  readonly shadows: boolean;
  /** Share of the rain streaks drawn. */
  readonly particles: number;
}

/** Graphics presets: Rendah, Sedang, Tinggi. */
export const QUALITY = {
  low: { dpr: [1, 1], shadows: false, particles: 0.35 },
  medium: { dpr: [1, 1.5], shadows: true, particles: 0.7 },
  high: { dpr: [1, 1.75], shadows: true, particles: 1 },
} as const satisfies Readonly<Record<string, QualityPreset>>;

/** Characters per second revealed for each text speed; the fast speed shows lines at once. */
export const TEXT_SPEED = {
  slow: 28,
  normal: 60,
  fast: Number.POSITIVE_INFINITY,
} as const;

/** Procedural sound (brief §11). Volumes are 0..1. */
export const AUDIO = {
  defaults: { master: 0.8, music: 0.5, sfx: 0.8 },
  /** Rain loop gain for each weather. */
  rain: { cerah: 0, berawan: 0, hujan: 0.22, hujanDeras: 0.45 },
  /** Game minutes when the masjid bedug sounds (D-12): Subuh, Dzuhur, Ashar, Maghrib, Isya. */
  prayerMinutes: [4 * 60 + 40, 12 * 60, 15 * 60 + 15, 18 * 60, 19 * 60 + 10],
  /** The rooster crows at dawn. */
  roosterMinute: 5 * 60 + 20,
} as const;

/** The degung-style background loop. */
export const MUSIC = {
  bpm: 72,
  /** Beats in one gong cycle. */
  beatsPerCycle: 16,
  /** How far ahead notes are scheduled, in seconds, and how often the scheduler wakes, in ms. */
  lookahead: 0.25,
  wakeMs: 60,
  /** Evening and night play a slower, softer variation. */
  nightFromMinute: 19 * 60,
  nightToMinute: 5 * 60,
  nightTempo: 0.82,
} as const;
