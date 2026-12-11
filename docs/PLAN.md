# Warung Kampung — Technical Plan

**Status:** APPROVED (v1). M0 done; later changes are logged in `docs/DECISIONS.md`.
**Source brief:** the full prompt from the kickoff message. In M0 it is saved verbatim as `docs/SPEC.md`; section refs like **§5.3** in this plan point there.

---

## 0. Goal (restated)

Build _Warung Kampung_, an original, cozy, Bahasa-Indonesia life-and-shop simulator in the browser: Pak Darmo runs a village warung in West Java to pay his son Raka's 8 semesters of tuition and finally buy the kiosk.
The game is a React + Three.js (R3F) SPA with a pure, deterministic, fully unit-tested TypeScript simulation core, a low-poly procedural 3D village, a DOM-based counter/checkout view and an in-game phone, all assets generated in code.
It ships as an installable offline PWA from GitHub to Vercel, built milestone by milestone (M0–M9), each one green on typecheck, lint, test and build.

---

## 1. Architecture overview

### 1.1 Layers

```
 ┌───────────────────────────── React (DOM) ─────────────────────────────┐
 │  ui/  HUD · Counter view · Phone apps · Screens · Minigames            │
 │        │ dispatch(Action)                 ▲ selectors / SimEvents      │
 ├────────┼──────────────────────────────────┼────────────────────────────┤
 │  store/ gameStore (zustand + subscribeWithSelector)  uiStore (screens) │
 │        │ applyAction / tick               │ publish events             │
 ├────────▼──────────────────────────────────┴────────────────────────────┤
 │  sim/   PURE TS: state · actions · reducer · tick · systems/* · rng    │
 │         reads content/* + config/*  (no React, no Three, no Date)      │
 ├────────────────────────────────────────────────────────────────────────┤
 │  world/ R3F scene: reads store snapshots in useFrame, never mutates    │
 │  audio/ Web Audio synth, reacts to SimEvents                           │
 │  save/  versioned save files, Kode Warung codec (pure + storage glue)  │
 └────────────────────────────────────────────────────────────────────────┘
```

- **One-way data flow.** The UI and the world never mutate the sim. They dispatch typed `Action`s. The sim returns a new state plus a list of `SimEvent`s that the store publishes on the event bus (toasts, SFX, story popups).
- **Sim purity is enforced by lint.** ESLint `no-restricted-imports` bans `react`, `three`, `@react-three/*`, `zustand` and `src/world|ui|store|audio` inside `src/sim/**`. `no-restricted-properties` / `no-restricted-globals` ban `Math.random`, `Date`, `performance` and `window` there.

### 1.2 Sim contract (small deviation from the brief, see D-01)

```ts
interface SimResult { state: GameState; events: SimEvent[] }

applyAction(state: GameState, action: Action): SimResult
tick(state: GameState, step: TickStep): SimResult
interface TickStep { realDt: number; gameDtSec: number } // fixed per mode, never frame-dependent
```

- The RNG state lives **inside `GameState` (`state.rng`)**, so a save captures it exactly. Each call does `rng = rngFrom(state.rng)` → uses it → writes `rng.state` back. Passing an external rng object (as the brief's `tick(state, dt, rng)` suggests) would let it drift from the saved state.
- The weekly supplier price walk uses **derived seeds** (`hash(seed, week, category)`), so prices don't depend on how much randomness gameplay consumed.
- Updates are immutable: systems copy only the slices they touch. State is plain JSON (no classes, Maps or Dates), so save = `JSON.stringify(state)`.

### 1.3 Loop

```
GameLoop (inside <Canvas>, useFrame priority -1)
  acc += min(frameDelta, 0.25)          // clamp avoids spiral of death
  while acc >= SIM_DT (0.1 s):
      store.step()                      // tick + publish events, keeps prev snapshot
      acc -= SIM_DT
  renderClock.alpha = acc / SIM_DT      // module-level mutable, NOT in zustand
```

- 10 Hz sim and variable render. Entities interpolate `prev → curr` positions with `alpha`.
- The loop stops while any pause reason is set (`menu`, `hidden`, `cutscene`, `minigame`, `phoneDuringCounter`).
- **Render discipline:** 3D entities read `useGameStore.getState()` inside `useFrame` (transient reads, no re-render). HUD components subscribe to narrow, rounded selectors (money, clock minute, needs rounded to 1).

### 1.4 Time model (D-05)

- `clock.t` is an **integer of game-seconds** since Day 1 00:00. There are no float clocks, so no drift.
- Default `REAL_SEC_PER_GAME_MIN = 0.5` gives `gameDtSec = 12` per tick. **While in counter view the clock runs at `COUNTER_TIME_FACTOR = 0.5`** (6 game-sec per tick), so serving a customer is never a race against the clock. This is tunable. A config test asserts that every factor yields an integer `gameDtSec`.
- **Movement and patience use real seconds (`realDt`)**, not game time. NPCs walk at a believable pace even though the clock is compressed, the same approach Stardew-like games use.
- The day runs 05:00 → 23:00 (~9 real min). If the player hasn't slept by **01:00**, Pak Darmo dozes off where he stands and wakes at home at 05:00 with a reduced Energi restore (D-28).

### 1.5 Player movement vs sim (D-02)

- Locomotion runs **at frame rate in the world layer** (`world/playerController.ts`, a pure function using `world/collision.ts`) for responsive joystick feel.
- The position is reported to the sim with a throttled `player/setPosition` action (on tick boundaries, only when it changed). The reducer clamps it to map bounds.
- The sim only _moves_ the player through teleports (sleep, faint, stuck-rescue). It bumps `player.teleportSeq`, and the controller snaps when it sees a new value.
- Sim rules never depend on the exact player position, only on discrete actions (`counter/enter`, `npc/talk`…). That keeps determinism tests independent of joystick input.

### 1.6 Money model (D-04)

All money is **integer Rupiah**. Helpers live in `sim/money.ts` (`mulRate()` rounds to whole Rupiah; percentage fees round half-up).

| Pool             | What it is                                               | In                                       | Out                                                |
| ---------------- | -------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------- |
| `wallet.drawer`  | physical cash as **denomination counts** (500 … 100.000) | customer cash                            | change; tukar uang                                 |
| `wallet.savings` | abstract "uang simpanan"                                 | QRIS income, side jobs, setor at closing | Belanja, rent, fees                                |
| `wallet.jar`     | celengan for UKT (at home)                               | manual deposit                           | tuition (manual withdraw allowed, with a sad line) |
| `wallet.digital` | pulsa/token deposit balance                              | top-up in Belanja                        | digital sales (at buy price)                       |

- `pay(amount)` draws savings first, then drawer notes largest-first; any overpay remainder goes back to savings. Wealth can always be spent, but **small change can't be conjured**. It only comes from customers, **tukar uang** (once per day at masjid or neighbor) or **"Minta uang pas"** (ask the customer for exact money, which costs patience) (D-31).
- The HUD money chip shows `savings + drawer`. The jar and digital balance are shown in their own apps.

### 1.7 Text & i18n (D-06)

- Every player-facing string lives in `i18n/id.ts`. It is one nested `as const` dictionary assembled from `i18n/id/{ui,items,npcs,dialogue,story,missions,events}.ts` so no single file gets huge.
- `t(key: TextKey, vars?)` takes a `TextKey` derived from the dictionary with recursive template-literal types, so a missing key is a compile error. `en.ts` will later have to `satisfies Dict`.
- **Content refers to text by key, never inline.** `ItemDef.name` from the brief is dropped: the display name is `t(\`items.${id}\`)`, and the dictionary types `items`as`Record<ItemId, string>`, so a new item without a name doesn't compile.
- A test walks all content and asserts every referenced key resolves.

### 1.8 Data-driven systems

- **`computeModifiers(state): Modifiers`** (`sim/modifiers.ts`) is the _only_ place upgrade/level/weather/event/needs/reputation effects are combined into multipliers and flags. Systems read `Modifiers` and never check "do I own the kulkas?" directly.
- **`TaskSpec` + `evaluateTask(state, task, baseline)`** (`sim/tasks.ts`) is shared by level tasks, missions and daily tasks. Tasks measure lifetime counters relative to a baseline snapshot taken on activation, so "Layani 50 pelanggan" counts from when the level started.
- Adding an item, upgrade, NPC, mission or event means adding content entries plus i18n keys, with no system code changes. `docs/CONTENT_GUIDE.md` documents how.

---

## 2. Stack & pinned versions

Checked on npm today. The brief fixes React 18, which pins R3F to v8 and drei to v9.

| Package                                                | Version                             | Note                                                              |
| ------------------------------------------------------ | ----------------------------------- | ----------------------------------------------------------------- |
| react / react-dom                                      | 18.3.1                              | fixed by brief                                                    |
| three / @types/three                                   | **0.181.0**                         | M0 smoke test: r182+ makes R3F 8 log deprecation warnings (D-35)  |
| @react-three/fiber                                     | 8.18.x                              | last line supporting React 18                                     |
| @react-three/drei                                      | 9.122.x                             | peer `@react-three/fiber ^8`                                      |
| zustand                                                | 5.x                                 | `subscribeWithSelector` middleware                                |
| vite                                                   | 8.x                                 | needs Node ≥ 20.19 / ≥ 22.12                                      |
| @vitejs/plugin-react                                   | 6.x                                 | requires Vite 8                                                   |
| typescript                                             | **5.9.x**                           | typescript-eslint 8 supports `<6.1`, so **not** TS 7 (D-16)       |
| tailwindcss                                            | **3.4.x** (+ postcss, autoprefixer) | matches `tailwind.config.ts` in the brief's tree (D-15)           |
| vitest / @vitest/coverage-v8                           | 5.x                                 |                                                                   |
| @testing-library/react (+ @testing-library/dom)        | 16.x                                |                                                                   |
| eslint / typescript-eslint / eslint-plugin-react-hooks | 9.x or 10.x / 8.x / 7.x             | flat config; ESLint major picked in M0 by what all plugins accept |
| prettier (+ eslint-config-prettier)                    | 3.x                                 |                                                                   |
| vite-plugin-pwa                                        | 2.x                                 | the brief explicitly allows it                                    |

**Supporting dev deps needing your OK** (plan approval = OK; they're required plumbing, not new runtime libs): `@vitejs/plugin-react`, `postcss`, `autoprefixer`, `jsdom` (DOM for UI tests), `@vitest/coverage-v8`, `@testing-library/dom`, `eslint-config-prettier`, `globals`, `@types/react`, `@types/react-dom`, `@types/three`.

**Runtime bundle = react, react-dom, three, R3F, drei (tree-shaken), zustand.** Nothing else.

---

## 3. Folder tree

Matches the brief. `(+)` = added, `(→)` = moved, each with a decision ID.

```
/
├─ .github/workflows/ci.yml
├─ docs/  SPEC.md(+)  PLAN.md  DECISIONS.md  BACKLOG.md  CONTENT_GUIDE.md
├─ public/  favicon.svg  manifest.webmanifest  icons/(+ 192/512 PNG, M8)
├─ src/
│  ├─ main.tsx  App.tsx
│  ├─ config/        game.ts                       ← every tunable number
│  ├─ i18n/          index.ts  id.ts  id/(+){ui,items,npcs,dialogue,story,missions,events}.ts
│  ├─ sim/                                          ← pure TS, lint-enforced
│  │   ├─ state.ts  actions.ts  reducer.ts  tick.ts  rng.ts  events.ts  time.ts
│  │   ├─ money.ts(+)  modifiers.ts(+)  tasks.ts(+)  hash.ts(+)
│  │   ├─ spatial/(→ D-03)  navGrid.ts  pathfinding.ts
│  │   ├─ systems/
│  │   │   economy  pricing  inventory  delivery  customers  checkout  debt
│  │   │   reputation  needs  levels  upgrades  rent  tuition  npcSchedule
│  │   │   missions  randomEvents  sideJobs  fishing  dailyReward  aduLaris
│  │   │   weather(+)  calendarEvents(+)  dialogue(+)  dayEnd(+)  tutorial(+)
│  │   └─ __tests__/   one file per system + determinism, headless-30-days,
│  │                   balance, support/bot.ts (scripted policy)
│  ├─ content/       items  upgrades  levels  npcs  missions  events  dialogue
│  │                 sideJobs  story  village(+)  fish(+)  rewards(+)  tutorial(+)
│  ├─ save/          schema.ts  migrate.ts  storage.ts  warungCode.ts  crc32.ts(+)
│  ├─ store/         gameStore.ts  uiStore.ts(+ screens, overlays, settings, pause reasons)
│  ├─ world/
│  │   ├─ Scene  Camera  Lighting  Weather  Village  Warung  Player  Npc  Cat
│  │   ├─ GameLoop.tsx(+)  DevOverlay.tsx(+)  Courier.tsx(+)
│  │   ├─ props/     shelf etalase fan radio cctv router ricefield mosque school
│  │   │             pesantren houses trees motorbike pond …
│  │   ├─ collision.ts  interactables.ts  playerController.ts(+)
│  │   └─ materials.ts(+ shared palette)  geo.ts(+ merge/vertex-color helpers)
│  ├─ ui/
│  │   ├─ hud/       TopBar NeedsBars Clock MoneyChip Toasts Joystick ActionButton(+)
│  │   ├─ counter/   CounterView ShelfGrid KresekBag ChangeTray QrisModal DigitalKeypad(+)
│  │   ├─ phone/     Phone apps/{Belanja BukuKas BukuUtang Misi Hadiah Pesan Peta AduLaris Pengaturan}
│  │   ├─ screens/   Title DayReport StoryCutscene Upgrades PriceEditor Loading(+) Pause(+)
│  │   ├─ minigames/ Fishing SideJobSawah SideJobGas SideJobLes
│  │   ├─ components/ Button Modal Sheet ProgressBar Portrait(+) Icon(+) ErrorBoundary(+)
│  ├─ audio/        synth.ts  sfx.ts  music.ts
│  └─ styles/       index.css
├─ index.html  vite.config.ts  tailwind.config.ts  postcss.config.js(+)
├─ tsconfig.json  eslint.config.js(+)  .prettierrc(+)
├─ vercel.json  .nvmrc  .gitignore  README.md  LICENSE (MIT)
```

---

## 4. Data schemas

### 4.1 Primitives

```ts
type Rupiah = number; // ALWAYS integer; asserted by tests and dev-mode guards
type GameSec = number; // integer game-seconds since Day 1 00:00
type DayIndex = number; // 1-based
type Denom = 500 | 1000 | 2000 | 5000 | 10000 | 20000 | 50000 | 100000;
type DenomCounts = Record<Denom, number>;
interface Vec2 {
  x: number;
  z: number;
} // ground plane, 1 unit = 1 m
type EntityId = number; // from state.nextId
```

### 4.2 GameState (`sim/state.ts`, abridged)

```ts
interface GameState {
  v: 1;
  seed: number;
  rng: number; // mulberry32 state
  nextId: EntityId;
  clock: { t: GameSec; mode: 'normal' | 'counter' };
  player: {
    pos: Vec2;
    facing: number;
    teleportSeq: number;
    needs: { energi: number; lapar: number; haus: number }; // 0..100
    activity: 'free' | 'counter' | 'resting' | 'sideJob' | 'fishing' | 'sleeping';
    pantry: Partial<Record<PantryId, number>>; // caught fish, nasi bungkus
    cosmetics: CosmeticId[];
  };
  wallet: {
    savings: Rupiah;
    drawer: DenomCounts;
    jar: Rupiah;
    digital: Rupiah;
    coopLoan: { principal: Rupiah; interest: Rupiah; takenDay: DayIndex } | null;
    exchangeUsedDay: DayIndex | null;
  };
  shop: {
    open: boolean;
    prices: Record<ItemId, Rupiah>;
    shelf: Partial<Record<ItemId, StockBatch[]>>; // batches for perishables (FIFO)
    lpgEmptyTubes: number;
    dust: number; // 0..100
    unlocked: ItemId[];
  };
  market: {
    week: number;
    categoryMult: Record<Category, number>;
    spikes: { category: Category; mult: number; untilDay: DayIndex }[];
  };
  orders: SupplierOrder[]; // placed, not yet delivered
  courier: CourierState | null; // the motorbike in the world
  boxes: DeliveredBox[]; // dropped at the warung, waiting to be unpacked
  customers: Customer[]; // walking in / queueing / at counter / leaving
  checkout: CheckoutSession | null;
  npcs: Record<NpcId, NpcState>;
  cat: { pos: Vec2; state: 'wander' | 'sleepCounter' | 'follow'; pettedDay: DayIndex | null };
  debts: DebtEntry[];
  reputation: number; // 0..100 (float OK — not money)
  progression: {
    level: number;
    levelBaseline: Counters;
    upgrades: UpgradeId[];
    kioskOwned: boolean;
    rent: { weekly: Rupiah; dueDay: DayIndex; overdueWeeks: number; lettersSent: number };
  };
  tuition: { semester: number; dueDay: DayIndex; paid: boolean[]; late: boolean[] };
  story: {
    seen: StoryBeatId[];
    pending: StoryBeatId | null;
    messages: { id: MessageId; at: GameSec; read: boolean; tone: 'warm' | 'worried' }[];
  };
  missions: {
    active: Partial<Record<MissionId, { step: number; baseline: Counters }>>;
    done: MissionId[];
    tracked: MissionId | null;
    daily: { day: DayIndex; ids: MissionId[] };
  };
  world: {
    weather: { current: Weather; plan: { from: GameSec; weather: Weather }[] };
    active: ActiveEvent[];
    cooldowns: Partial<Record<EventId, DayIndex>>;
    powerOut: boolean;
    flood: { deadline: GameSec; protected: boolean } | null;
  };
  stats: {
    lifetime: Counters; // served, fiveStars, revenue, profit, talks, fish, ...
    today: DayStats; // revenue, cogs, fees, served, rejectedPrice, stockouts …
    days: DaySummary[]; // rolling 56 days for Buku Kas weekly view
    items: Partial<Record<ItemId, { sold: number; revenue: Rupiah; cogs: Rupiah }>>;
    customerLog: CustomerLogEntry[]; // rolling 200, for "yang biasa, Pak"
  };
  rewards: { lastClaim: string | null; streak: number }; // real date 'YYYY-MM-DD'
  aduLaris: {
    lastPlayedDay: DayIndex | null;
    weekBest: number;
    titles: { week: number; title: TitleId }[];
  };
  tutorial: { step: TutorialStep | 'done' | 'skipped' };
  flags: { won: boolean; freePlay: boolean };
}

interface StockBatch {
  qty: number;
  expiresDay: DayIndex | null;
}
interface OrderLine {
  itemId: ItemId;
  qty: number;
} // units for sales, packs for supplier orders
interface SupplierOrder {
  id: EntityId;
  lines: OrderLine[];
  method: 'ojek' | 'kurir';
  eta: GameSec;
  cost: Rupiah;
  fee: Rupiah;
}
interface Customer {
  id: EntityId;
  who: { kind: 'npc'; npcId: NpcId } | { kind: 'warga'; lookSeed: number; nameIdx: number };
  phase: 'walkingIn' | 'queueing' | 'atCounter' | 'leaving';
  pos: Vec2;
  path: Vec2[];
  pathIdx: number;
  wants: OrderLine[]; // raw desire
  order: OrderLine[] | null; // final, after stock + price checks at the counter
  vague: boolean; // "yang biasa, Pak"
  patience: number;
  patienceMax: number; // REAL seconds
  pay: 'cash' | 'qris' | 'credit';
  tendered: Denom[];
  digital: { kind: 'pulsa' | 'token'; target: string; itemId: ItemId } | null;
  lpgExchange: boolean;
}
interface CheckoutSession {
  customerId: EntityId;
  bag: Partial<Record<ItemId, number>>;
  change: DenomCounts;
  digitalInput: string;
  startedAt: GameSec;
  askedExact: boolean;
  credit: 'none' | 'asked' | 'accepted' | 'refused';
}
interface NpcState {
  affinity: number;
  pos: Vec2;
  path: Vec2[];
  pathIdx: number;
  at: LocationId;
  activity: ActivityId;
  lastTalkDay: DayIndex | null;
  lastGiftDay: DayIndex | null;
  lastShopDay: DayIndex | null;
}
interface DebtEntry {
  id: EntityId;
  npcId: NpcId;
  lines: OrderLine[];
  amount: Rupiah;
  remaining: Rupiah;
  createdDay: DayIndex;
  promisedDay: DayIndex;
  asks: number;
}
```

### 4.3 Actions (`sim/actions.ts`, discriminated union, grouped)

```ts
type Action =
  // shop & stock
  | { type: 'shop/toggleOpen' }
  | { type: 'shop/setPrice'; itemId: ItemId; price: Rupiah }
  | { type: 'shop/sweep' }
  | { type: 'shop/setor' } // drawer excess → savings
  | { type: 'market/order'; lines: OrderLine[]; method: 'ojek' | 'kurir' }
  | { type: 'market/topUpDigital'; amount: Rupiah }
  | { type: 'stock/unpack'; boxId: EntityId }
  // counter & checkout
  | { type: 'counter/enter' }
  | { type: 'counter/leave' }
  | { type: 'checkout/bagAdd'; itemId: ItemId; qty: number }
  | { type: 'checkout/bagRemove'; itemId: ItemId; qty: number } // trash = back to shelf (D-11)
  | { type: 'checkout/changeAdd'; denom: Denom }
  | { type: 'checkout/changeRemove'; denom: Denom }
  | { type: 'checkout/askExact' }
  | { type: 'checkout/digitalInput'; value: string }
  | { type: 'checkout/credit'; accept: boolean }
  | { type: 'checkout/confirm' }
  | { type: 'money/exchange'; at: 'masjid' | 'tetangga' }
  // player & needs
  | { type: 'player/setPosition'; pos: Vec2; facing: number }
  | { type: 'player/eat'; source: ItemId | PantryId | 'warungNasi' }
  | { type: 'player/drinkCoffee' }
  | { type: 'player/rest' }
  | { type: 'player/sleep' }
  | { type: 'player/rescue' }
  | { type: 'cat/pet' }
  // social & debt
  | { type: 'npc/talk'; npcId: NpcId; choice?: number }
  | { type: 'npc/gift'; npcId: NpcId; itemId: ItemId }
  | { type: 'debt/collect'; debtId: EntityId; tone: 'halus' | 'tegas' }
  // progression & money
  | { type: 'rent/pay'; method: 'cash' | 'qris' }
  | { type: 'jar/deposit' | 'jar/withdraw'; amount: Rupiah }
  | { type: 'tuition/pay' }
  | { type: 'coop/repay'; amount: Rupiah }
  | { type: 'level/up' }
  | { type: 'upgrade/buy'; upgradeId: UpgradeId }
  | { type: 'kiosk/buy' }
  | { type: 'mission/track'; missionId: MissionId | null }
  // events & side content (minigames report results; the sim validates and clamps them)
  | { type: 'event/respond'; eventId: EventId; response: ResponseId }
  | { type: 'sideJob/finish'; jobId: SideJobId; score: number } // 0..1
  | { type: 'fishing/cast' }
  | { type: 'fishing/resolve'; success: boolean }
  | { type: 'reward/claim'; realDate: string } // UI passes real date (D-14)
  | { type: 'aduLaris/finish'; served: number; avgStars: number }
  | { type: 'story/ack'; beatId: StoryBeatId }
  | { type: 'message/read'; id: MessageId }
  | { type: 'tutorial/advance' }
  | { type: 'tutorial/skip' };
```

Invalid actions (not enough money, wrong state) return the state unchanged plus a `toast` event explaining why. They never throw.

### 4.4 Sim events (`sim/events.ts`)

```ts
type SimEvent =
  | {
      type: 'toast';
      key: TextKey;
      vars?: Record<string, string | number>;
      tone: 'info' | 'good' | 'warn';
    }
  | { type: 'sfx'; id: SfxId }
  | { type: 'sale'; customerId: EntityId; amount: Rupiah; stars: 1 | 2 | 3 | 4 | 5 }
  | { type: 'customer/rejected'; customerId: EntityId; reason: 'price' | 'stockout' | 'patience' }
  | { type: 'delivery/arrived'; orderId: EntityId }
  | { type: 'level/ready' }
  | { type: 'level/up'; level: number }
  | { type: 'story/beat'; beatId: StoryBeatId }
  | { type: 'message/new'; id: MessageId }
  | { type: 'needs/low'; need: NeedId }
  | { type: 'player/fainted' }
  | { type: 'event/start' | 'event/end'; eventId: EventId }
  | { type: 'day/ended'; report: DayReport }
  | { type: 'game/won' };
```

The bus is `createEventBus<SimEvent>()` with typed `on(type, handler)`. The store publishes after every `step()`/`dispatch()`. React subscribes via `useSimEvent(type, handler)`.

### 4.5 Content types (`content/*`)

```ts
type Category = 'sembako' | 'minuman' | 'snack' | 'rumah_tangga' | 'digital' | 'gas' | 'musiman';
// 'rokok_free' from the brief is dropped: no items would use it (D-32).

interface ItemDef {
  id: ItemId; // name comes from i18n items.<id>
  category: Category;
  buyPrice: Rupiah; // per UNIT; order cost = buyPrice × packSize × marketMult, rounded to Rp 100
  refPrice: Rupiah; // fair price, multiple of Rp 500
  packSize: number;
  shelfSlots: number;
  unlockLevel: number;
  unlockMission?: MissionId;
  perishableDays?: number;
  needsUpgrade?: UpgradeId;
  demandWeight: number;
  timeOfDayCurve?: 'morning' | 'noon' | 'evening' | 'flat';
  season?: 'lebaran' | 'agustusan';
  floodRisk?: boolean; // stored low: damaged in banjir unless protected
  icon: IconSpec; // { shape: 'pack'|'bottle'|'sachet'|'box'|'tube'|'card'|…; fg; bg; mark? }
}

type EffectSpec =
  | { kind: 'patienceMult' | 'arrivalMult' | 'dustRateMult' | 'perishMult'; value: number }
  | { kind: 'shelfSlots' | 'queueSlots'; value: number }
  | { kind: 'categoryDemand'; category: Category; value: number }
  | { kind: 'enable'; feature: 'qris' | 'cold' | 'cctv' | 'wifiLinger' | 'seating' };

interface UpgradeDef {
  id: UpgradeId;
  cost: Rupiah;
  level: number;
  effects: EffectSpec[];
  prop: PropId;
  discount?: { mission: MissionId; pct: number };
}

interface LevelDef {
  level: number;
  tasks: TaskSpec[];
  unlocks: { items: ItemId[]; upgrades: UpgradeId[] };
  rentWeekly: Rupiah;
  look: WarungLook;
}

type TaskSpec =
  | { kind: 'serve'; count: number }
  | { kind: 'fiveStars'; count: number }
  | { kind: 'distinctStocked'; count: number }
  | { kind: 'reputation'; min: number }
  | { kind: 'ownUpgrade'; upgradeId: UpgradeId }
  | { kind: 'profit'; amount: Rupiah }
  | { kind: 'talkTo'; npcId: NpcId }
  | { kind: 'affinity'; npcId: NpcId; min: number }
  | { kind: 'deliver'; npcId: NpcId; itemId: ItemId; qty: number }
  | { kind: 'catchFish'; count: number; fishId?: FishId }
  | { kind: 'sideJob'; jobId: SideJobId; count: number }
  | { kind: 'joinEvent'; eventId: EventId }
  | { kind: 'debtsForgiven'; npcId: NpcId; amount: Rupiah };

interface NpcDef {
  id: NpcId;
  role: RoleId;
  look: LookSpec; // body color, headwear: 'peci'|'kerudung'|'caping'|'helm'|…
  personality: { patience: number; priceSensitivity: number; chattiness: number; honesty: number };
  prefs: { itemId: ItemId; weight: number }[];
  reliability: number;
  attendsJumatan: boolean;
  home: LocationId;
  schedule: ScheduleEntry[]; // { from: 'HH:MM'; days?: Weekday[]; at: LocationId; activity: ActivityId }
}

interface DialogueNode {
  id: string;
  npcId: NpcId;
  when: Condition[];
  priority: number;
  lines: TextKey[];
  choices?: { text: TextKey; effects: Reward[] }[];
}
type Condition =
  | { kind: 'affinity'; min?: number; max?: number }
  | { kind: 'weather'; is: Weather }
  | { kind: 'season'; is: SeasonId }
  | { kind: 'semesterAtLeast'; n: number }
  | { kind: 'mission'; id: MissionId; state: 'active' | 'done' };

interface MissionDef {
  id: MissionId;
  kind: 'main' | 'side' | 'daily';
  giver?: NpcId;
  requires: Condition[];
  steps: TaskSpec[];
  rewards: Reward[];
  target?: NpcId | LocationId;
}
type Reward =
  | { kind: 'money'; amount: Rupiah }
  | { kind: 'unlockItem'; itemId: ItemId }
  | { kind: 'affinity'; npcId: NpcId; amount: number }
  | { kind: 'reputation'; amount: number }
  | { kind: 'upgradeDiscount'; upgradeId: UpgradeId; pct: number }
  | { kind: 'loyal'; npcId: NpcId };

interface EventDef {
  id: EventId;
  trigger:
    | { kind: 'random'; weight: number; cooldownDays: number; when: Condition[] }
    | { kind: 'calendar'; rule: CalendarRule }; // weekday / date / month range
  durationMin: number;
  effects: EffectSpec[];
  prompt?: {
    responses: { id: ResponseId; text: TextKey; outcome: Reward[] }[];
    timeoutMin: number;
  };
}

interface StoryBeatDef {
  id: StoryBeatId;
  afterSemesterPaid: number;
  scene: SceneId;
  variants: { normal: ScriptLine[]; sad: ScriptLine[] };
} // sad = paid late / via koperasi
interface FishDef {
  id: FishId;
  rarity: number;
  difficulty: number;
  sellPrice: Rupiah;
  lapar: number;
}
interface SideJobDef {
  id: SideJobId;
  at: LocationId;
  window: ['HH:MM', 'HH:MM'];
  minigame: 'rhythm' | 'timing' | 'quiz';
  wage: Rupiah;
  energiCost: number;
}
```

### 4.6 Save (`save/schema.ts`)

```ts
interface SaveFileV1 {
  version: 1;
  createdAt: string;
  updatedAt: string;
  seed: number;
  state: GameState;
}
// localStorage keys: wk:save:auto, wk:save:1..3, wk:settings (settings are NOT in the save, D-26)
// Kode Warung: "WK1." + crc32hex(payload) + "." + base64url(deflate-raw(JSON))
```

`isSaveFileV1(x: unknown): x is SaveFileV1` is a hand-written guard. It checks structure, integer money, and ranges. `migrate(raw)` switches on `version`.

---

## 5. Core algorithms

**Tick order** (`tick.ts`): advance clock → minute-boundary triggers (calendar events, lamps 18:00, rooster 05:00) → weather → needs → delivery/courier → NPC schedules and movement → customer spawn (if open) → customer movement/queue/patience → dust → hourly random-event roll → task/mission/level evaluation (on counter change) → emit events.
**Day end** (`dayEnd.ts`, on sleep or doze-off): spoilage → debt promise days → rent/tuition due checks → co-op interest → weekly market walk (Mondays) → report → daily missions reset → next day's weather plan → clock to 05:00 (03:00 if the Ramadan "sahur" option is on).

**Customer spawn:** per tick, `n ~ Poisson(λ · gameDtSec/60)` with
`λ = baseRate(hour) × repMult × weatherMult × upgradeMult × eventMult`, where `repMult = 0.5 + 1.3 × rep/100` (0.5× → 1.8×, per §5.7). Poisson uses Knuth sampling with the seeded rng. The visitor is a scheduled named NPC with some probability (if that NPC is free and hasn't shopped today), otherwise a generated _warga_ (D-09). The order is sampled from prefs × `demandWeight` × time-of-day curve × category modifiers.

**At the counter** (D-10), each wanted line is checked:

- **Stockout:** 30% substitute (same category, in stock), else drop the line. If every line is dropped, the customer leaves (−1 rep, logged).
- **Price** uses §5.3 exactly, with a per-NPC slope factor (`priceSensitivity`; generic customers = 1.0, i.e. the brief's curve):
  `ratio = sell/ref; base = clamp(1.25 − 0.9·s·ratio, 0.05, 1); pBuy = clamp(base + (rep−50)/250 + affinity/500, 0.02, 0.98)`. A rejected line triggers a "mahal pisan" line, −0.5 rep and a log entry.

**Tendered cash:** exact (25%), smallest single note ≥ total (45%), next note up (20%) or 100k (10%). Kids pay in coins / 2k notes. Personality shifts these odds.

**Stars:** start at 5.

- −1 / −2 if service time exceeds expected by 50% / 100%.
- −1 per wrong line (max −3).
- Short change: −2 stars and −1.5 rep.
- Over-change: money lost, but an honest NPC may hand it back (`honesty`).
- Clamped to 1..5. Rep delta per star: `[−0.6, −0.3, 0, +0.2, +0.4]`.

**Market walk:** weekly per category, `m ← clamp(m + N(0, 0.035), 0.9, 1.1)` from the derived seed. A _harga naik_ spike multiplies one category by 1.15–1.25 for 3–5 days. Customers' `refPrice` follows spikes, so raising your price during a spike is fair.

**Pathfinding:** static nav grid (1 u cells, 120×120) baked from `content/village.ts` colliders. A* with an octile heuristic and a binary heap, plus string-pulling to smooth paths. Location-to-location paths are memoized (the grid is static, so this stays pure).

**Change-making helper** (pure, tested): `greedyChange(amount, drawer)` is used for the "Hint" button and the bot. Because drawer counts are finite, it falls back to bounded DP when greedy fails.

---

## 6. Content outline (original names only)

### 6.1 Items (38)

Prices are tentative and get tuned by the balance test. Format: buy / ref per unit.

| Cat          | Items (unlock Lv)                                                                                                                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| sembako      | mi instan goreng 2.600/3.500 (1), mi instan kuah 2.500/3.500 (1), beras per liter 12.000/14.000 (1), minyak goreng 1 L 15.000/17.500 (1), gula ¼ kg 4.500/5.500 (1), garam 2.000/3.000 (1), kopi sachet 1.200/2.000 (1), teh celup 5.000/7.000 (1), kecap sachet 600/1.000 (2), telur 2.000/2.500 (4, perish 10d) |
| minuman      | air mineral 2.500/3.500 (2), teh kemasan 3.000/4.500 (2), susu kotak 3.500/5.000 (2), minuman dingin 4.500/6.500 (6, kulkas), es teh plastik 1.500/3.000 (6, kulkas, perish 1d), es batu 400/1.000 (6, kulkas, perish 1d)                                                                                         |
| snack        | kerupuk 400/1.000 (2), roti 2.500/3.500 (2, perish 4d), permen (3 biji) 300/500 (1), keripik singkong 1.200/2.000 (2), biskuit sachet 1.500/2.500 (2), wafer 1.600/2.500 (3)                                                                                                                                      |
| rumah_tangga | sabun mandi 2.800/4.000 (1), sampo sachet 700/1.000 (1), deterjen sachet 700/1.000 (1), lilin 1.000/2.000 (1), korek api 1.000/1.500 (1), pasta gigi 6.000/8.000 (3), baterai AA 3.000/5.000 (3), obat nyamuk bakar 2.500/3.500 (3)                                                                               |
| gas          | gas LPG 3 kg refill 17.000/21.000 (3). Tube exchange: full ↔ empty; a customer without an empty tube pays the tube deposit (D-21)                                                                                                                                                                                 |
| digital      | pulsa 10k, pulsa 25k, paket data, token listrik 20k, token listrik 50k (5). Sold from the digital deposit; keypad entry must match the number the customer reads out (D-22)                                                                                                                                       |
| musiman      | sirup botol 11.000/15.000, biskuit kaleng 35.000/45.000 (9, Lebaran window), bendera kecil 1.500/3.000 (mission _Persiapan Agustusan_, August only)                                                                                                                                                               |

### 6.2 Upgrades (12)

Sapu lidi (start), rak tambahan I/II/III (Lv 1/3/5, +slots), etalase (Lv2), lampu terang (Lv2, evening arrivals↑), papan nama (Lv3), kipas angin (Lv3, patience↑, Energi decay↓ at counter), radio (Lv4, patience ×1.15), QRIS stand (Lv5), kulkas (Lv6, cold items, perish↓), CCTV (Lv7, blocks _maling_), WiFi router (Lv8, linger → snack/drink demand↑), bale-bale + 2nd counter (Lv9, queue slots↑, seating). Each one has a 3D prop that appears in the warung.

### 6.3 Levels

The 10 levels follow the brief's table. Rent rises at 3/5/7/9, starting at Rp 75.000/week, +25.000 each step (tentative). The warung model changes each level: tarp → zinc → terracotta roof, painted sign, tiles, string lights, and at Lv10 a "Milik Sendiri" signboard after purchase.

### 6.4 Residents (12 + cat + courier)

| NPC           | Role                   | Hook                                                         |
| ------------- | ---------------------- | ------------------------------------------------------------ |
| Bu Euis       | ibu rumah tangga       | chatty, daily sembako, reliable debtor                       |
| Mang Ujang    | petani                 | dawn coffee buyer, sawah side job, beras-discount story      |
| Ustaz Hilman  | ustaz                  | Jumatan / pengajian, very reliable, kind dialogue            |
| Bu Lilis      | guru SD                | snacks for class, pulsa; _lomba_ story                       |
| Kang Asep     | tukang ojek            | impatient, ojek-fee discount story                           |
| Fikri         | santri                 | mi instan + kerupuk, tutoring side job unlock                |
| Pak RT Sobari | kepala RT              | kerja bakti, 17-an, gas-carry side job                       |
| Dede          | anak SD                | coins, permen/wafer, sweet comedic lines                     |
| Haji Rohman   | pemilik kios           | landlord: rent, sells the kiosk at Lv10                      |
| Teh Imas      | warung nasi            | neighbor: meals, buys fish, eggs & oil in bulk               |
| Bah Karta     | pensiunan              | sits at pos ronda, old radio story → radio discount          |
| Ceu Nining    | buruh cuci, single mom | often asks for credit; generosity story unlocks a helper     |
| _Kang Jajang_ | courier                | rides the motorbike, honks                                   |
| _Belang_      | cat                    | wanders, sleeps on the counter, pet for a small Energi boost |
| _Raka_        | son (off-map)          | Pesan app + story cutscenes                                  |

### 6.5 Missions & story

- **Main:** the tutorial chain, tuition, the kiosk.
- **Side:** 8 residents × 2–4 missions.
- **Daily:** 3 per day from a pool.
- **Story beats** play when semester _N−1_ is paid: 1 acceptance (intro) · 2 first time away · 3 part-time job · 4 internship · 5 competition · 6 thesis struggles · 7 sidang · 8 wisuda in Bandung (special scene). Each has a _normal_ and a _sad_ variant (late or koperasi-covered tuition).

### 6.6 Calendar (D-07)

- 7-day weeks and **28-day months** named Jan–Des (1 month = 1 semester).
- **Day 1 = Senin, 1 Agustus.** 17 Agustusan lands on day 17, an early fun event.
- **Ramadan = game "Februari"** (days 169–196), **Lebaran** days 197–198, inside semester 8, so THR spending helps the final payment.
- Weekly: Jumatan (Fri 12–13), **pengajian** (Kamis malam), kerja bakti (Minggu pagi). Month mapping and lengths are configurable.

### 6.7 Side content

- **Fish (6):** wader, mujair, nila, lele, gurame, belut (rare).
- **Side jobs** have time windows: sawah rhythm-tap (05:00–06:30 and 16:00–18:00), angkut gas for Pak RT (19:00–21:00), les anak (19:00–21:00 at pos ronda). The player decides whether to close the warung for them (D-33).
- **Adu Laris** (D-13): a 60 s self-contained sprint with virtual stock. The main clock pauses, it's playable once per game day, and 3 seeded rivals come from a `RivalProvider` interface (a real leaderboard goes in the BACKLOG).
- **Daily reward:** 30-day track keyed on the real date; every 4th day is bigger; day 30 gives a **sarung** cosmetic; missing a day resets the streak.

---

## 7. Village map (`content/village.ts`, ~120 × 120 u, north up)

```
 z-60 ┌────────────────────────────────────────────────────────────┐
      │  SAWAH (instanced rice)     │  PESANTREN  │   SAWAH         │
      │  saung · pematang paths     │  + asrama   │   + kebun pisang│
      ├──────────── jalan kampung (dirt) ───────────────────────────┤
      │ rumah  rumah   MASJID   LAPANGAN    SD      rumah   rumah   │
      ├═════════════════ JALAN UTAMA (asphalt, E–W) ════════════════┤
      │ rumah  WARUNG+RUMAH DARMO  WARUNG NASI  POS RONDA   rumah    │
      │ rumah     rumah Hj. Rohman      rumah         rumah          │
      │   KOLAM / sungai (fishing)   rumpun bambu      sawah        │
 z+60 └────────────────────────────────────────────────────────────┘
       x-60                                                    x+60
```

`village.ts` holds building AABBs and door points, named `LocationId` points (counter, queue 0–3, masjid, sawah spots, homes, road edges for the courier and passers-by) and interactables (`{ id, kind, pos, radius, action }`). The world renders from this data. Colliders and the nav grid are derived from the same source, so the art and the collision can't disagree.

---

## 8. Rendering & performance

- **Draw-call budget ≤ 150.** Buildings and characters are built from primitives with **vertex colors** and merged into **one geometry per object** (D-19), so ~20 characters cost ~20 calls. Rice plants, trees, fences and bamboo are `InstancedMesh`. Static village chunks are merged per material.
- **Shared materials:** ~12 flat-shaded `MeshLambertMaterial`s in `materials.ts`, created once. Geometries are disposed on unmount, and a dev leak check compares `renderer.info.memory` before and after remounting the scene.
- **Shadows:** sun only, tight frustum following the player, 1024 map (Med) / 2048 (High) / off (Low). `dpr`: Low [1,1], Med [1,1.5], High [1,1.75].
- **Day/night:** a keyframed table (sky, fog, hemi and sun color/intensity, sun angle) lerped by minute-of-day. Lamps and the warung bulb are emissive materials turned on at 18:00 (no extra lights). Rain is one `InstancedMesh` of streaks around the camera, with count by quality.
- **Camera:** ~50° follow with damping, pinch/scroll zoom clamp, tighter inside the warung. Counter view uses a fixed front shot with the DOM overlay on top.
- **Dev overlay** (`` ` `` key, dev builds only): fps, frame ms, `renderer.info.render.calls`, triangles, geometries/textures count. Introduced early in M2, polished in M8.
- **Code splitting:** phone apps, minigames, cutscenes and Adu Laris are lazy-loaded.

---

## 9. UI map

- **Title:** Lanjutkan / Main Baru / Muat (3 slots + auto).
- **Game:** Canvas + HUD + context action button + joystick.
- **Overlays:**
  - Counter view: shelf grid ⇄ kresek, change tray, QRIS modal, digital keypad.
  - Phone: home grid with badges, plus 9 apps.
  - Others: Price editor, Upgrades, Day report, Story cutscene, Minigames, Pause / Settings.
- **Drag & drop:** hand-written pointer events (pointerdown → ghost → `elementFromPoint` drop target). Long-press opens a quantity picker. Below 25 Lapar/Energi, a wobble is added to the ghost transform (none under `prefers-reduced-motion`).
- **A11y:** ≥ 44 px targets, ≥ 14 px text, color always paired with an icon or label (Murah/Wajar/Mahal/Kemahalan chips), `prefers-reduced-motion` honored.
- **Error boundary:** "Waduh, ada yang error" with _Salin Kode Warung_ and _Muat ulang_ buttons.

---

## 10. Testing strategy

- **Vitest**, `node` env by default; UI tests opt in with `// @vitest-environment jsdom`. Coverage via v8 with an **80% line threshold on `src/sim/**`** enforced in config.
- **One test file per system** (pricing curve table, change-making incl. infeasible drawers, inventory FIFO and spoilage, delivery timing, Poisson spawn mean, checkout stars, debt promises, rent/tuition grace and koperasi, modifiers, tasks, A*, …).
- **Determinism:**
  - Scripted `{atTick, action}[]` run twice gives identical `hash(state)` (FNV-1a over canonical JSON).
  - Run N ticks → save → load → run M more gives the same hash as an uninterrupted N+M run. This proves the save captures _everything_.
- **Headless 30 days** with the bot policy (`__tests__/support/bot.ts`) asserts:
  - no exceptions
  - all money values are integers ≥ 0, except the co-op loan path
  - no NaN, no negative stock
  - serialize ↔ deserialize is identical
- **Balance test:** the bot opens 06–21, prices at ref, restocks via kurir at night, serves with a simulated ~18 real-s delay, eats/sleeps sensibly. It asserts that **semester-1 UKT is affordable by day 28 with a 20–40% margin** and prints a `console.table` (daily revenue/profit/customers/rep) for tuning `config/game.ts`.
- **Content integrity:** every `TextKey` resolves, ids are unique, every unlock references an existing id, and every schedule location exists in the village.
- **Codec:** Kode Warung round-trip, CRC mismatch detection, truncated / garbage input rejected.
- **UI (a few):** money formatting, price editor indicator, change tray add/remove, the error boundary renders.

**Tentative starting economy** (tuned in the M3/M5 balance passes): start savings Rp 750.000 + drawer float Rp 150.000 (small notes) + starter stock. UKT sem 1 Rp 1.500.000, +7.5% per semester. Rent Rp 75.000/week. Kiosk Rp 30.000.000. Lv1 ~18–25 customers/day at rep 40, average basket ~Rp 15.000, ~25–30% gross margin.

---

## 11. Milestones

Every milestone ends with `npm run typecheck && npm run lint && npm run test && npm run build` all green, then one Conventional Commit, a 5-line summary, and a wait for **"lanjut"**.

| #      | Scope (additions to the brief in _italics_)                                                                                                                                                                                                                                                                                                                                                                                                | Acceptance                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| **M0** | Scaffold: Vite 8 + React 18 + TS 5.9 strict (+`noUncheckedIndexedAccess`) + Tailwind 3 + R3F + zustand + Vitest + ESLint/Prettier (_with sim-purity, no-TODO, no-default-export-in-.ts rules_). Scripts `dev build preview typecheck lint test format`. Ground plane scene. README skeleton, LICENSE, `.nvmrc`, `vercel.json`, CI. _`docs/SPEC.md`, `DECISIONS.md` (from plan section 12), `BACKLOG.md`._ _three/drei version smoke test._ | `dist/` builds; CI YAML valid; all scripts green                                                                    |
| **M1** | Sim core: state, actions, reducer, tick, rng, time/calendar, event bus, config, _money helpers, hash, modifiers & tasks skeletons_, store + _GameLoop accumulator_.                                                                                                                                                                                                                                                                        | Tests: rng, clock/calendar math, determinism hash, save-load-continue hash                                          |
| **M2** | World: `village.ts` layout, _nav grid + A\*_, procedural village/warung/house, player controller + collision, joystick + WASD, follow camera, day/night, interactables + context button, _HUD clock_, _dev overlay v1_.                                                                                                                                                                                                                    | Walk the whole village at 60 fps on desktop, no wall clipping, ≤150 draw calls (overlay)                            |
| **M3** | Shop loop: items, inventory, phone shell + Belanja, ojek/kurir + courier bike, unpacking boxes, counter view, drag-to-kresek, change tray, _minta uang pas_, _tukar uang_, pricing + price editor, purchase probability, Buku Kas, _sleep → basic day report_, _headless 30-day + balance test v1_.                                                                                                                                        | A full day: order, stock, serve 10+ with correct change, close, report. Tests for pricing, change-making, inventory |
| **M4** | Needs + restoration + faint; 12 NPCs, schedules, A* walking; dialogue + affinity; Buku Utang; reputation effects (incl. dust/sweeping); cat.                                                                                                                                                                                                                                                                                               | NPCs follow schedules all day; debts get paid / excused per reliability                                             |
| **M5** | 10 levels + tasks, upgrades + props + modifiers, rent, QRIS, digital keypad, tuition + jar + koperasi, 8 story beats + Pesan, missions + Misi + Peta path, _win → free play_.                                                                                                                                                                                                                                                              | Bot reaches Lv3+ and pays semesters 1–2 in a headless run                                                           |
| **M6** | Weather, banjir, mati listrik, harga naik, rombongan, maling, Jumatan, kerja bakti, pengajian, Ramadan/sahur, Lebaran, 17 Agustus; side jobs (3 minigames); fishing; daily rewards; Adu Laris.                                                                                                                                                                                                                                             | Each event is unit-tested for triggers/effects; minigames playable                                                  |
| **M7** | Save slots + autosave (day end, major actions, 60 s, hidden) + migrate; Kode Warung import/export; settings; procedural SFX + degung-style music; tutorial day; title screen.                                                                                                                                                                                                                                                              | Codec tests; a reload restores the exact state                                                                      |
| **M8** | Juice, loading screen, mobile pass (Chromium device emulation + CPU throttling), perf budget report, PWA + icons, Lighthouse PWA check (_needs your OK to install `lighthouse`_), lazy chunks, final README.                                                                                                                                                                                                                               | Budgets met; installable PWA                                                                                        |
| **M9** | Ship (ask before **each** step): push, PR/merge to `main`, Vercel import, verify the URL.                                                                                                                                                                                                                                                                                                                                                  | Production URL works                                                                                                |

---

## 12. Decisions (copied to `docs/DECISIONS.md` in M0)

| ID   | Decision                                                                                                                                                                                |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-01 | `applyAction`/`tick` return `{ state, events }`; rng state lives in `GameState`; tick takes `{ realDt, gameDtSec }`.                                                                    |
| D-02 | Player locomotion runs at frame rate in the world layer; position is reported to the sim via a throttled action; the sim only teleports.                                                |
| D-03 | `navGrid` + A* move to `sim/spatial/` (the sim needs them for NPCs); the layout is data in `content/village.ts`.                                                                        |
| D-04 | Money pools: drawer (denominations) / savings / jar / digital; `pay()` uses savings first, then notes largest-first.                                                                    |
| D-05 | Integer game-seconds clock; 12 game-s per tick; clock ×0.5 in counter view; movement and patience in real seconds.                                                                      |
| D-06 | All text keyed in i18n (split files); `ItemDef.name` replaced by `items.<id>`.                                                                                                          |
| D-07 | 28-day months, start Senin 1 Agustus; Ramadan = Februari; Lebaran days 197–198.                                                                                                         |
| D-09 | Customers = scheduled named NPCs + seeded generic _warga_.                                                                                                                              |
| D-10 | Stockout substitution and price acceptance are resolved when the customer reaches the counter; the bubble shows the final order.                                                        |
| D-11 | Dragging an item to the trash just returns it to the shelf (no loss).                                                                                                                   |
| D-12 | Prayer-time cue = synthesized **bedug** (mosque drum) + soft gong; no vocal imitation.                                                                                                  |
| D-13 | Adu Laris is a self-contained 60 s session with virtual stock, once per game day, behind a `RivalProvider` interface.                                                                   |
| D-14 | The daily reward uses the real date passed in by the UI; the sim stays clock-free.                                                                                                      |
| D-15 | Tailwind 3.4 (matches `tailwind.config.ts`).                                                                                                                                            |
| D-16 | TypeScript 5.9 (typescript-eslint doesn't support TS ≥ 6.1 yet).                                                                                                                        |
| D-17 | React 18 → R3F 8.18 + drei 9.122; three pinned to 0.181.0, the newest version verified with drei 9 (see D-35).                                                                          |
| D-19 | Merged vertex-colored geometry per building/character; instancing for repeated props.                                                                                                   |
| D-20 | Banjir: a timed "Angkat barang" prompt; unprotected `floodRisk` stock loses 30–60%.                                                                                                     |
| D-21 | LPG tube exchange: refill price with an empty tube, + deposit without one.                                                                                                              |
| D-22 | Digital goods are sold from a prepaid deposit; the keypad input must match the read-out number.                                                                                         |
| D-23 | Tuition has a 3-day grace period, then the koperasi covers any shortfall as a loan (2%/week) and the story beat uses its sad variant. Late rent → letter → rep penalty, never eviction. |
| D-24 | Win = 8 semesters paid + kiosk owned → ending scene → free play continues.                                                                                                              |
| D-26 | Settings are stored separately from save slots.                                                                                                                                         |
| D-27 | LICENSE holder: "Warung Kampung contributors" (change if you prefer your name).                                                                                                         |
| D-28 | Not asleep by 01:00 → dozes off and wakes home at 05:00 with reduced restore.                                                                                                           |
| D-30 | If the warung is open but nobody is at the counter, customers queue with patience ×0.5 drain, plus an "Ada pembeli!" toast and bell.                                                    |
| D-31 | "Minta uang pas" lets the customer try to pay exact money (personality-based chance, costs patience).                                                                                   |
| D-32 | The `rokok_free` category is removed: no cigarettes or alcohol exist, so no category is needed.                                                                                         |
| D-33 | Side jobs have time windows; closing the warung to do them is the player's choice.                                                                                                      |

---

## 13. Risks & limits

- **Scope is big.** Realistically tens of thousands of lines over 10 milestones. Milestone gating keeps it reviewable, and content volume (dialogue, missions) is the main time sink.
- **Real-device perf can't be measured from this cloud container.** I can verify desktop Chromium plus emulated mobile with CPU throttling; the final "60 fps on a mid-range Android" check needs you on a phone.
- **Vercel isn't reachable from this sandbox** (not on the network allowlist), so I can't deploy or curl the production URL myself. In M9 I prepare everything, you click _Import Git Repository_ on vercel.com, and you paste back what you see.
- **Ephemeral container:** unpushed commits die with the session, so pushing the dev branch after each milestone is strongly advised (see Q2).
- **Lighthouse** isn't installed; installing it in M8 is outside the listed stack, so I'll ask then.
- **drei 9 vs. the newest three:** a possible incompatibility, mitigated by the M0 smoke test and exact pinning.

---

## 14. Open questions

1. **Node version.** _(Resolved: Node 22, D-34.)_ The brief pins Node 20 LTS, but Node 20 reached end-of-life in April 2026 and Vercel may stop offering it. I suggest **Node 22 LTS** (`.nvmrc` 22, `engines: ">=22.12"`, CI on 22), which is what this container runs so I can verify it. OK?
2. **Repo & branches.** _(Open: repo name and push permission.)_ `rafiffarrel/Warung-Life-Simulator` already exists (public, empty, default `main`). Its name is the _original_ game's title. Keep it, or rename it to e.g. `warung-kampung` to keep the IP clean? I'm also required to develop on `claude/gifted-franklin-jvp1al`. May I **push that branch after each milestone commit** (never `main`, no PRs until M9)?
3. **Supporting dev deps** _(Resolved: covered by plan approval.)_ (§2 list: jsdom, coverage-v8, postcss/autoprefixer, eslint-config-prettier, @types/*, …). Does approving this plan cover installing them?
4. **Vercel in M9:** _(Open until M9.)_ fine that you do the Import click on vercel.com yourself (I can't reach Vercel from here), with me giving exact steps?
