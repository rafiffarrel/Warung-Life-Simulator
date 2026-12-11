# PROMPT FOR CLAUDE CODE — "Warung Kampung" (web game, GitHub + Vercel)

> Paste everything below this line into Claude Code, from inside an empty project folder.

---

## 0. Role & operating rules

You are a senior game engineer (15+ years shipping web and mobile games, strong in TypeScript, Three.js, React, game-loop architecture, and deterministic simulation). You are building a complete, playable, deployable web game from an empty folder.

Operating rules — follow them strictly:

1. **Plan before code.** Before writing any code, produce `docs/PLAN.md` containing: architecture overview, folder tree, data schemas, milestone list, and open questions. Stop and wait for my approval of the plan.
2. **Ask before side effects.** Ask me before: installing anything outside the listed stack, running `git push`, creating a GitHub repo, or deploying to Vercel. Local `npm install`, `npm run dev`, tests and builds are fine without asking.
3. **Work in milestones** (Section 12). At the end of each milestone: run `npm run typecheck && npm run lint && npm run test && npm run build`, fix every error, then make one git commit using Conventional Commits (`feat:`, `fix:`, `chore:` ...). Give me a 5-line summary and wait for "lanjut" before the next milestone.
4. **No placeholders in shipped code.** No `TODO`, no `any`, no dead code, no commented-out blocks, no lorem ipsum. If something is out of scope, list it in `docs/BACKLOG.md` instead.
5. **No external asset downloads.** All 3D models are built from Three.js primitives in code; all sounds are synthesized with the Web Audio API; icons are inline SVG. This keeps the repo self-contained and license-clean.
6. **Original IP only.** The game is *inspired by* the mobile game "Warung Life Simulator" (NeoPaw Studio). Reproduce the *genre, mechanics and feel*, but use **original** names, characters, story text, and visuals. Do not use the names Pak Misran, Agus, Neo, NeoPaw, or any of their art or text.
7. When a spec detail is ambiguous, choose the simplest option that keeps the game fun, write the decision in `docs/DECISIONS.md`, and continue.

---

## 1. Game concept

**Title:** *Warung Kampung* (working title, configurable in `src/config/game.ts`).

**Pitch:** A cozy life-and-shop simulator set in a small village in West Java. You play **Pak Darmo**, a widowed father who runs a tiny roadside warung. His only son, **Raka**, has just been accepted to university in Bandung. Capital is thin but the dream is big: pay Raka's tuition every semester until he graduates, and eventually **buy the warung kiosk outright** instead of renting it.

**Core loop (one in-game day):**

```
Morning: check phone → order stock → courier delivers
   ↓
Open warung → serve customers (bag items, give change, QRIS, debt book)
   ↓
Adjust prices, read cash book, handle random events
   ↓
Close warung → walk the village: talk to residents, side jobs, fishing, eat/rest
   ↓
Sleep → end-of-day report → save
```

**Win condition:** Raka graduates (8 semesters paid) **and** the kiosk is purchased. After winning, the game continues in endless "free play" mode.

**Fail-soft design:** No game over. If money goes negative, the player gets an "Utang ke Koperasi" (co-op loan) with interest, and Raka's story beat for that semester becomes a sadder variant. Keep it cozy, never punishing.

**Language:** All in-game text is **Bahasa Indonesia** (casual, warm, with occasional Sundanese flavor words like "punten", "mangga", "hatur nuhun"). Store all strings in `src/i18n/id.ts` as a typed dictionary so an `en.ts` can be added later. Code, comments, and docs are in English.

---

## 2. Tech stack (fixed — do not substitute)

| Concern | Choice |
|---|---|
| Build | **Vite 5+**, **TypeScript 5+** with `"strict": true`, `noUncheckedIndexedAccess: true` |
| UI | **React 18** |
| 3D | **three**, **@react-three/fiber**, **@react-three/drei** |
| State | **zustand** (with `subscribeWithSelector`) |
| Styling | **Tailwind CSS** for HUD/menus |
| Tests | **Vitest** (+ `@testing-library/react` for a few UI tests) |
| Lint/format | ESLint (typescript-eslint, react-hooks) + Prettier |
| Persistence | `localStorage` (via a versioned save module) |
| Audio | Web Audio API, procedural (no files) |
| Hosting | GitHub repo + **Vercel** (static SPA) |
| Node | Node 20 LTS, pinned in `.nvmrc` and `package.json#engines` |

No backend. No physics engine (simple custom AABB / circle collision is enough). No game framework besides the above.

---

## 3. Architecture

### 3.1 Principles

- **Simulation is pure and separate from rendering.** All game rules live in `src/sim/` as plain TypeScript with zero imports from React or Three. This makes it unit-testable and deterministic.
- **Fixed-timestep sim**, variable-rate render. Sim ticks at 10 Hz (`SIM_DT = 0.1s` real time); render interpolates. Use an accumulator loop.
- **Seeded RNG** (mulberry32 or similar) stored in save state, so a given seed + inputs reproduces the same day. Never call `Math.random()` inside `src/sim/`.
- **Event bus** (`src/sim/events.ts`, typed) for sim → UI notifications (toasts, sounds, story popups). UI never mutates sim state directly; it dispatches **actions** (`src/sim/actions.ts`) that are validated and applied by reducers.
- **Data-driven content.** Items, upgrades, NPCs, missions, events, dialogue all live in `src/content/*.ts` as typed constant arrays. Adding an item should never require touching system code.

### 3.2 Folder tree

```
/
├─ .github/workflows/ci.yml
├─ docs/ PLAN.md DECISIONS.md BACKLOG.md CONTENT_GUIDE.md
├─ public/ favicon.svg  manifest.webmanifest
├─ src/
│  ├─ main.tsx  App.tsx
│  ├─ config/        game.ts (all tunable numbers live here)
│  ├─ i18n/          id.ts  index.ts
│  ├─ sim/           (pure TS, no React/Three)
│  │   ├─ state.ts         GameState type + initial state
│  │   ├─ actions.ts       discriminated union of all player actions
│  │   ├─ reducer.ts       applyAction(state, action) → state
│  │   ├─ tick.ts          tick(state, dt, rng) → state
│  │   ├─ rng.ts  events.ts  time.ts
│  │   ├─ systems/
│  │   │   economy.ts  pricing.ts  inventory.ts  delivery.ts
│  │   │   customers.ts  checkout.ts  debt.ts  reputation.ts
│  │   │   needs.ts  levels.ts  upgrades.ts  rent.ts  tuition.ts
│  │   │   npcSchedule.ts  missions.ts  randomEvents.ts
│  │   │   sideJobs.ts  fishing.ts  dailyReward.ts  aduLaris.ts
│  │   └─ __tests__/       one test file per system
│  ├─ content/       items.ts upgrades.ts levels.ts npcs.ts missions.ts
│  │                 events.ts dialogue.ts sideJobs.ts story.ts
│  ├─ save/          schema.ts  migrate.ts  storage.ts  warungCode.ts
│  ├─ store/         gameStore.ts (zustand wrapper around sim)
│  ├─ world/         (Three / R3F)
│  │   ├─ Scene.tsx  Camera.tsx  Lighting.tsx (day/night)  Weather.tsx
│  │   ├─ Village.tsx  Warung.tsx  Player.tsx  Npc.tsx  Cat.tsx
│  │   ├─ props/      (procedural low-poly: shelf, etalase, fan, radio,
│  │   │               cctv, wifi router, rice field, mosque, school,
│  │   │               pesantren, houses, trees, motorbike, pond)
│  │   ├─ collision.ts  navGrid.ts  interactables.ts
│  ├─ ui/
│  │   ├─ hud/        TopBar  NeedsBars  Clock  MoneyChip  Toasts  Joystick
│  │   ├─ counter/    CounterView  ShelfGrid  KresekBag  ChangeTray  QrisModal
│  │   ├─ phone/      Phone  apps/{Belanja, BukuKas, BukuUtang, Misi, Hadiah,
│  │   │               Pesan, Peta, AduLaris, Pengaturan}
│  │   ├─ screens/    Title  DayReport  StoryCutscene  Upgrades  PriceEditor
│  │   ├─ minigames/  Fishing  SideJob*
│  │   └─ components/ Button Modal Sheet ProgressBar (shared)
│  ├─ audio/        synth.ts  sfx.ts  music.ts
│  └─ styles/       index.css
├─ index.html  vite.config.ts  tailwind.config.ts  tsconfig.json
├─ vercel.json  .nvmrc  .gitignore  README.md  LICENSE (MIT)
```

---

## 4. Time, day/night & needs

- **Clock:** 1 in-game minute = 0.5 real seconds by default (`TIME_SCALE` in config). A full day 05:00 → 23:00 ≈ 9 real minutes of active play. Sleeping skips to 05:00.
- **Warung hours:** player chooses when to open/close (toggle the shutter at the counter). Customers only spawn while open. Suggested hours shown in the tutorial: 06:00–21:00.
- **Calendar:** days, weeks, and months; 1 semester = 28 in-game days. Friday has *Jumatan* (12:00–13:00: most male NPCs go to the mosque, foot traffic drops, the player may join for a small reputation bonus). One month per year is Ramadan (customer peak shifts to before *buka puasa* 17:00–18:00 and *sahur* 03:00–04:00, i.e. allow a special "open early" option), followed by **Lebaran** (2-day event: huge demand for syrup, biscuits, and THR spending; residents visit).
- **Lighting:** sky color, sun angle, and ambient light lerp across the day; street lamps and warung bulb turn on at 18:00. Rain uses a particle system plus darker fog.
- **Player needs** (0–100 each): **Energi**, **Lapar**, **Haus/Kopi**.
  - Decay continuously; faster while working.
  - Below 25: walk speed −30%, checkout drag gets a slight wobble, a toast warns the player.
  - At 0 Energi: Pak Darmo faints, wakes at home next morning, loses 10% of cash-on-hand (spent "berobat"), and reputation −2. Soft, not game-over.
  - Restore by: eating (own stock costs inventory; or buy at the neighbor's warung nasi), drinking coffee (sachet from own stock + hot water), resting on the bale-bale, or sleeping.

---

## 5. Shop systems (the heart of the game)

### 5.1 Items (`src/content/items.ts`)

Define at least **30 items** across categories. Each item:

```ts
interface ItemDef {
  id: ItemId;                 // 'indomie_goreng' → use generic names: 'mi_instan_goreng'
  name: string;               // "Mi Instan Goreng"
  category: 'sembako' | 'minuman' | 'snack' | 'rokok_free' | 'rumah_tangga' | 'digital' | 'gas' | 'musiman';
  buyPrice: number;           // supplier cost in Rupiah (integers only)
  refPrice: number;           // "harga pasaran" customers consider fair
  packSize: number;           // units per supplier order
  shelfSlots: number;         // how much shelf space a pack uses
  unlockLevel: number;        // warung level required
  unlockMission?: MissionId;  // OR unlocked by a mission
  perishableDays?: number;    // eggs, bread, ice → spoil
  needsUpgrade?: UpgradeId;   // e.g. ice/cold drinks need 'kulkas'
  demandWeight: number;       // base popularity
  timeOfDayCurve?: 'morning' | 'noon' | 'evening' | 'flat';
  icon: IconSpec;             // procedural SVG description (shape + colors)
}
```

Must include (generic, non-branded names): mi instan (goreng & kuah), beras per liter, telur, minyak goreng, gula, kopi sachet, teh celup, air mineral, es teh plastik, sabun mandi, sampo sachet, deterjen, kerupuk, roti, permen, korek api, baterai, gas LPG 3 kg (special: exchange-tube logic), **pulsa/paket data** and **token listrik** (category `digital`: no shelf space, entered via a keypad mini-UI with a phone/meter number the customer reads out — the player must type it correctly), seasonal items (sirup, biskuit kaleng) only near Lebaran. **No cigarettes or alcohol** (keeps it 7+).

### 5.2 Ordering stock & delivery

- Opened through the **in-game phone → app "Belanja"**: a mock marketplace with categories, search, filter, cart, and two delivery options:
  - **Ojek** (fast: arrives in 30 in-game minutes, +Rp 5.000 fee, max 5 packs),
  - **Kurir** (slow: arrives next morning 07:00, free above Rp 100.000).
- The courier NPC physically rides a low-poly motorbike to the warung, honks, and drops boxes. Player taps the boxes to stock them onto shelves (auto-arrange, but limited by `shelfSlots` capacity which grows with upgrades).
- Supplier prices fluctuate ±10% weekly with a seeded random walk; a "harga naik" event can spike one category.
- Insufficient money → cart button disabled with clear message.

### 5.3 Pricing

- **Price editor** screen: per item, a stepper (Rp 500 steps) plus a colored indicator: *Murah / Wajar / Mahal / Kemahalan* relative to `refPrice`.
- **Purchase probability** when a customer wants an item:

```
ratio      = sellPrice / refPrice
base       = clamp(1.25 - 0.9 * ratio, 0.05, 1.0)
repBonus   = (reputation - 50) / 250           // −0.2 … +0.2
loyalty    = npc.affinity / 500                // 0 … +0.2
pBuy       = clamp(base + repBonus + loyalty, 0.02, 0.98)
```

- If a customer rejects due to price, they say a line ("Wah, mahal pisan, Pak…"), reputation −0.5, and it is logged in the cash book as "batal beli (harga)". Put all coefficients in `config/game.ts` and unit-test the curve.

### 5.4 Customers & checkout (2D counter view)

When the player stands behind the counter and taps **"Jaga Warung"**, switch to a **2D counter view** overlaid on the 3D scene (camera locks to a front-facing shot of the counter; UI is DOM-based for crisp touch input):

1. Customer arrives (3D NPC walks up to the counter). A **speech bubble** lists the order, e.g. "Mi goreng 2, telur 3, kopi 1". Occasionally vague ("yang biasa, Pak") for regulars — the player should remember from the Buku Kas customer history.
2. **Patience bar** above the customer (duration depends on NPC personality + reputation; shorter when it rains or during rush).
3. Player **drags items** from the shelf grid into the **kantong kresek** (plastic bag). Wrong item → drag it back out, or into the trash (`Tas` → buang). Quantities via repeated drags or long-press for a quantity picker.
4. Customer pays:
   - **Cash**: they hand a note (e.g. Rp 50.000 for a Rp 23.500 total). Player must build exact change from a **change tray** (coins 500 / 1.000, notes 2.000 / 5.000 / 10.000 / 20.000 / 50.000 / 100.000). Cash drawer has finite denominations — running out of small change is a real problem (player can "tukar uang" at the mosque charity box or at the neighbor's shop once per day).
   - **QRIS** (only after the QRIS upgrade): a QR modal appears, a short "scanning…" animation, then "Pembayaran berhasil". No change needed, but a 0.3% MDR fee applies (configurable).
   - **Ngutang** (credit): some NPCs ask "dicatat dulu ya, Pak". Player can accept or politely refuse (refusing lowers that NPC's affinity).
5. Result: rating 1–5 stars from speed, accuracy, and correct change. Overcharging the change by mistake = loss; undercharging = customer complaint and reputation hit.
6. Customer walks away; a **floating "+Rp"** and a star popup appear.

**Customer spawn model:** Poisson arrivals per in-game minute, rate = `baseRate(timeOfDay) × reputationMultiplier × weatherMultiplier × upgradeMultiplier × eventMultiplier`. Orders are sampled from the NPC's preference list weighted by `demandWeight` and time-of-day curves. Out-of-stock items: customer either substitutes (30%), buys partial, or leaves disappointed.

### 5.5 Buku Utang (debt book)

- Phone app listing each debtor: name, total owed, items, days outstanding, and the promised payback day.
- Each NPC has a hidden `reliability` (0–1). On the promised day they pay in full / partially / make an excuse with a story line. Long unpaid debts can be "ditagih" (asked) during village walks — success depends on affinity; asking too aggressively lowers affinity.
- Some side-story missions are unlocked by being generous with debt to specific families.

### 5.6 Buku Kas (cash book)

Phone app with tabs: **Hari ini**, **Mingguan**, **Barang terlaris**, **Riwayat pelanggan**. Shows revenue, cost of goods (HPP), gross profit, fees, rent, tuition saved, and a tiny bar chart (SVG, no chart library). This is how the player learns what to restock and how to price.

### 5.7 Reputation

0–100, starts at 40. Affected by service stars, price fairness, stockouts, cleanliness (dust accumulates on shelves; sweeping mini-action), events (helping at kerja bakti +), and debts handled kindly. Reputation scales customer arrival rate (0.5× at 0 → 1.8× at 100) and unlocks some missions.

---

## 6. Progression

### 6.1 Warung levels (10 levels, `content/levels.ts`)

Each level has **3–5 tasks** (e.g. "Layani 50 pelanggan", "Punya 10 jenis barang", "Reputasi ≥ 55", "Pasang kipas"). Completing all tasks lets the player tap "Naik Level" for a short celebration animation. Each level visibly changes the warung model (paint, signboard, roof, extra shelf, lighting) and unlocks items/upgrades.

| Lv | Unlocks (indicative) | Rent change |
|---|---|---|
| 1 | Basic sembako, 1 shelf | base rent |
| 2 | Snacks, drinks, **Etalase** | — |
| 3 | Gas LPG, **Kipas angin** | rent ↑ |
| 4 | **Radio** (+customer patience), eggs | — |
| 5 | **QRIS**, digital goods (pulsa, token) | rent ↑ |
| 6 | **Kulkas** (cold drinks, es) | — |
| 7 | **CCTV** (prevents shoplifting event) | rent ↑ |
| 8 | **WiFi** (customers linger, +sales of snacks/drinks) | — |
| 9 | Second counter / bale-bale seating, seasonal stock | rent ↑ |
| 10 | Option to **buy the kiosk** (big purchase → no more rent) | — |

Rent is a fixed weekly amount, only increasing at levels 3, 5, 7, 9; it can be paid in cash at the owner's house or via QRIS once unlocked. Late rent → warning letter, then reputation penalty (never eviction).

### 6.2 Upgrades (`content/upgrades.ts`)

Each: cost, level requirement, effect (typed `EffectSpec`, e.g. `{ kind: 'patienceMult', value: 1.15 }`), and a 3D prop that appears in the warung. Effects are applied by a single `computeModifiers(state)` function — no scattered special cases.

### 6.3 Tuition & story (`content/story.ts`)

- Tuition due every 28 days (`UKT` amount grows modestly per semester). A savings jar in the house shows progress.
- **8 semester story beats**, each a short cutscene (static camera + dialogue box + portrait drawn with simple SVG shapes): Raka's acceptance, first time away from home, part-time job, internship, a student competition, thesis struggles, sidang, graduation (wisuda) where Pak Darmo travels to Bandung (special scene).
- Messages from Raka arrive in the phone's **Pesan** app between beats (asking how the warung is, sending photos as simple drawn postcards). Paying tuition late changes the next message's tone but never blocks progress.

### 6.4 Missions (`content/missions.ts`)

- Main missions (story), resident side-stories (6+ residents, 2–4 missions each), and daily small tasks.
- Phone app **Misi**: tapping a mission shows the target NPC's **location and schedule** and a "Tunjukkan di peta" button that draws a path on the minimap.
- Completing side-stories unlocks new items, upgrades discounts, or loyal customers.

---

## 7. Village & NPCs (3D world)

### 7.1 Visual style

- **Low-poly, flat-shaded, warm palette** (terracotta roofs, green rice paddies, cream walls, teal accents). Built entirely from Three primitives (boxes, cylinders, cones, extruded shapes). Characters are chunky capsule-body "toy" figures with simple faces (SVG texture or small meshes), distinct by color, headwear (peci, kerudung, caping, helmet), and silhouette.
- Camera: **third-person, angled top-down (~50°) follow camera** with smooth damping; pinch/scroll zoom within limits. Inside the warung the camera tightens.
- Target **60 fps on a mid-range Android phone in Chrome**: instanced meshes for repeated props (trees, rice plants, fences), merged static geometry, ≤ 150 draw calls, shadows only from the sun on a limited frustum, `dpr={[1, 1.75]}`.

### 7.2 Map

A compact walkable village (~120 × 120 units) with: Pak Darmo's warung + house, a main road, **sawah** (rice fields), **masjid**, **SD** (school), **pesantren**, 8–10 resident houses, the kiosk owner's house, a neighbor's warung nasi, a **pond/river for fishing**, a pos ronda, and a lapangan. Navigation via a coarse **nav grid** (`navGrid.ts`) with A* for NPCs. Player collision against AABBs.

### 7.3 Controls

- **Mobile (primary):** virtual joystick bottom-left; context action button bottom-right ("Bicara", "Jaga Warung", "Mancing", "Tidur"…) that appears when near an interactable; phone button top-right.
- **Desktop:** WASD/arrows to move, `E` interact, `P` phone, `Esc` pause, mouse drag in counter view.
- **Stuck rescue:** Settings → "Pak Darmo nyangkut? Pindahkan" teleports the player to the warung.

### 7.4 NPCs (`content/npcs.ts`)

At least **12 named residents** with: name, role (petani, guru, ustaz, ibu rumah tangga, ojek driver, santri, kepala RT, anak sekolah, pemilik kios, etc.), personality (patience, price sensitivity, chattiness), preferred items, reliability for debt, **daily schedule** (time → location → activity), affinity (0–100) with the player, and a dialogue tree (`content/dialogue.ts`) with lines that change with affinity, season, weather, and story progress. Plus: a stray **cat** (named *Belang*) that wanders, sleeps on the counter, and can be petted for a tiny Energi boost.

Talking to an NPC once per day: +2 affinity. Gifts from stock: affinity based on preference.

---

## 8. Side activities & events

- **Side jobs** (after closing): helping in the sawah (rhythm tap mini-game), carrying gas tubes for the RT (timing mini-game), tutoring kids at the school (simple math quiz). Each pays a small wage and costs Energi.
- **Fishing:** cast → wait → a moving-bar mini-game; catches can be sold to the warung nasi or eaten (restores Lapar). 6 fish types with rarity.
- **Random events** (`content/events.ts`, weighted, with cooldowns): hujan deras (fewer customers, chance of **banjir** that damages bottom-shelf stock unless the player moves it up — prompt with a timer), **mati listrik** (kulkas stops, QRIS unavailable, lights off until repaired; candle item sells out), harga naik, pelanggan rombongan (big order), maling kecil (prevented by CCTV), **kerja bakti** (Sunday: join for reputation), **pengajian**, Jumatan, Ramadan, Lebaran, 17 Agustusan (lomba event with flags, extra kerupuk demand).
- **Daily reward calendar** (phone app **Hadiah**): check in once per real day (use real date, not in-game) for small cash; every 4th day bigger; day 30 unlocks a **sarung** cosmetic. Missing a day resets the streak.
- **Adu Laris** (phone app): a **1-minute sales sprint** against 3 AI-rival warungs with seeded behavior. Higher customer arrival rate, scoring = customers served × average stars. Rewards: cash + a weekly title. (No online multiplayer — rivals are simulated. Design `aduLaris.ts` behind an interface so a real leaderboard backend could be added later; list that in BACKLOG.)

---

## 9. Save system

- **Autosave** on every day end, every major action (purchase, level up), and every 60 s real time; also on `visibilitychange` → hidden.
- `save/schema.ts`: `SaveFileV1 { version: 1; createdAt; updatedAt; seed; state: GameState }`. Validate on load with a hand-written type guard (no extra lib); write `migrate.ts` with a version switch even if only v1 exists.
- 3 save slots + one autosave slot. Title screen: Lanjutkan / Main Baru / Muat.
- **Kode Warung** (backup/transfer): Settings → "Salin Kode Warung" exports the save as `JSON → deflate (CompressionStream) → base64url` with a CRC32 checksum prefix, shown in a textarea + copy button + "Download .txt". "Masukkan Kode Warung" imports it, validates checksum and schema, and shows a confirmation before overwriting. Unit-test round-trips and corruption detection.

---

## 10. UI / UX

- **HUD:** top bar with day + clock + weather icon, money chip (format `Rp 1.250.000` using `Intl.NumberFormat('id-ID')`), reputation stars, level badge; needs bars on the left; toasts top-center; joystick and action button at the bottom.
- **Phone overlay:** a stylized smartphone that slides up, with an app-grid home screen (Belanja, Buku Kas, Buku Utang, Misi, Pesan, Peta, Hadiah, Adu Laris, Pengaturan). Notification badges on apps.
- **End-of-day report:** customers served, revenue, profit, best seller, reputation change, debts collected, tuition progress bar, and a short reflective line from Pak Darmo.
- **Tutorial:** first day is guided step by step (order stock → stock shelves → open → serve 3 customers → close → sleep), skippable.
- **Settings:** master/music/SFX volumes (separate), text speed, graphics quality (Low/Med/High → toggles shadows, dpr, particle counts), reset save (with confirm), language placeholder, credits.
- **Pause** button always visible; game auto-pauses when the tab is hidden or the phone overlay is open during counter view.
- **Accessibility:** all touch targets ≥ 44 px, readable fonts (min 14 px), color indicators always paired with icons/text, `prefers-reduced-motion` respected.
- **Responsive:** designed portrait-first for phones, also playable in landscape and on desktop (max content width for menus).
- **PWA:** `manifest.webmanifest` + simple service worker for offline play (Vite plugin is OK: `vite-plugin-pwa`). Installable on Android home screen.

---

## 11. Audio (procedural)

`audio/synth.ts` builds tiny sounds with oscillators + noise + envelopes: coin clink, kresek rustle, cash drawer, QRIS beep, motorbike honk, rain loop (filtered noise), rooster at dawn, adzan-like *non-vocal* distant tone cue (respectful, subtle; or just a bell/gong cue — choose the respectful option and document it), cat meow, level-up jingle. Simple background music: a gentle pentatonic (degung-inspired) loop generated in code with a scheduler. Audio context unlocks on first user gesture.

---

## 12. Milestones & acceptance criteria

Each milestone ends with green CI-equivalent checks and a commit.

**M0 — Scaffold.** Vite + React + TS + Tailwind + R3F + zustand + Vitest + ESLint/Prettier, scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `format`. Empty scene renders a ground plane. README with setup steps. `vercel.json` and CI workflow added.
*Accept:* `npm run build` produces `dist/`; CI file valid.

**M1 — Sim core.** GameState, actions, reducer, fixed-step loop, seeded RNG, clock/calendar, event bus, config. Tests for time progression and determinism (same seed + actions ⇒ identical state hash).

**M2 — World & movement.** Procedural village layout, warung, house, joystick + keyboard controls, follow camera, collision, day/night lighting, interactables with the context button.
*Accept:* walk around the whole village at 60 fps on desktop; no walking through walls.

**M3 — Shop loop.** Items content, inventory, phone + Belanja app, ojek/kurir delivery with courier NPC, stocking shelves, counter view, drag-to-kresek, cash change tray, pricing, purchase probability, Buku Kas.
*Accept:* I can play a full day: order, stock, serve 10+ customers with correct change, close, see the day report. Unit tests for pricing, checkout change-making, inventory.

**M4 — Needs, NPCs, debt, reputation.** Needs bars and restoration, 12 NPCs with schedules + A*, dialogue, affinity, Buku Utang, reputation effects, cat.

**M5 — Progression.** 10 levels with tasks, upgrades with visible props and modifiers, rent, QRIS, digital goods keypad, tuition + 8 story beats + Pesan app, missions + Misi app + map paths.

**M6 — Events & side content.** Weather, banjir, mati listrik, weekly/seasonal events (Jumatan, kerja bakti, pengajian, Ramadan, Lebaran, 17 Agustus), side jobs, fishing, daily reward calendar, Adu Laris.

**M7 — Save, settings, audio, tutorial.** Save slots, autosave, Kode Warung import/export, settings, procedural audio and music, tutorial day, title screen.

**M8 — Polish & performance.** Juice (tweens on money, bouncy UI, particles on level-up), loading screen, mobile testing pass, performance budget check (report draw calls and fps via a dev-only overlay toggled with `` ` ``), Lighthouse PWA check, bundle split (lazy-load minigames and phone apps), final README with screenshots description and controls table.

**M9 — Ship.** (Ask me before each step.) Create GitHub repo, push, connect to Vercel, deploy, verify production URL.

---

## 13. Quality bar

- **Tests:** every file in `src/sim/systems/` has tests; aim ≥ 80% line coverage on `src/sim/`. Include a **"simulate 30 days headless"** test with a scripted bot policy that asserts: no NaN/negative inventory, money is integer, no exceptions, state serializes/deserializes identically.
- **Balance test:** a headless bot with a reasonable strategy should afford semester 1 tuition by day 28 with ~20–40% margin. Print a balance summary table in the test output so I can tune `config/game.ts`.
- **Money is always integer Rupiah.** Never floats for money.
- **No memory leaks:** dispose geometries/materials on unmount; reuse materials.
- **Errors:** a React error boundary that shows "Waduh, ada yang error" with a button to export the Kode Warung and reload.
- **Code style:** small pure functions, explicit return types on exported functions, no default exports except React components where idiomatic, discriminated unions over boolean flags.

---

## 14. GitHub & Vercel config

- `.gitignore`: node_modules, dist, coverage, .env*, .vercel, .DS_Store.
- `.github/workflows/ci.yml`: on push + PR to `main`: checkout → setup-node (20, npm cache) → `npm ci` → typecheck → lint → test → build.
- `vercel.json`:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
  "headers": [
    { "source": "/assets/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] }
  ]
}
```

- README sections: description, screenshots (placeholder text describing what to capture), how to play, controls, local dev, tests, deploy to Vercel (Import Git Repository → framework Vite → deploy), project structure, content guide link, license, and a credit line: "Inspired by the genre of Indonesian warung simulators. All names, characters, code, and visuals are original."
- Branch strategy: `main` is always deployable; I'll use Vercel preview deployments for PRs.

---

## 15. Start now

1. Restate the goal in 3 sentences to confirm understanding.
2. List any questions you truly need answered (max 5); otherwise assume and document.
3. Write `docs/PLAN.md` and wait for my approval before M0.
