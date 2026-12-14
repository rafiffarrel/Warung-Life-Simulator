# Warung Kampung

A cozy life-and-shop simulator for the web, set in a small village in West Java.
You play **Pak Darmo**, a widowed father who runs a tiny roadside warung. His son **Raka** has just been accepted to university in Bandung. Keep the shop running, serve your neighbours, pay every semester of tuition until Raka graduates, and one day buy the kiosk outright.

All in-game text is in Bahasa Indonesia. The game runs in the browser, works offline as an installable PWA, and generates every model, sound and icon in code.

**Play it:** <https://warung-life-simulator.vercel.app>

> **Status:** released. Milestones **M0–M9** are done: the village, the shop loop, village life, progression with Raka's story, village events and side content, saves and settings, sound and music, a first-day tutorial, the polish and performance pass (installable offline PWA, loading screen, mobile layout), and the release on Vercel. See [`docs/PLAN.md`](docs/PLAN.md) for the roadmap and [`docs/BACKLOG.md`](docs/BACKLOG.md) for what could come next.

## Screenshots

Real captures from a phone are still to come (see the backlog). Here is what each one will show:

1. **Title screen.** A hand-drawn warung under a morning sky on a cream page, with big rounded buttons: _Lanjutkan_ with the last save's day and money, _Main Baru_, _Muat_ and _Pengaturan_.
2. **The village at golden hour.** Pak Darmo walks past the rice paddies toward the warung's terracotta roof and teal awning; residents head home and the street lamps start to glow. The HUD shows the day, the clock, money, the needs bars and the first-day guide card.
3. **The counter mid-checkout.** A customer's speech bubble lists the order; goods from the rack drop into the kresek; the drawer below holds notes from Rp 500 to Rp 100.000 for making change.
4. **The phone on Buku Kas.** Today's profit and loss line by line, and a seven-day bar chart of profit in teal and terracotta.
5. **A level up.** Confetti bursts around the _Lv 2_ card while the money counter rolls up in the corner.
6. **The day report.** Sales, stars and a short reflection after Pak Darmo goes to sleep.

## Install on your phone

The game is a Progressive Web App: after the first visit it plays fully offline.

- **Android (Chrome):** open [the game](https://warung-life-simulator.vercel.app), then tap **⋮ → Install app** (or **Add to Home screen**).
- **iPhone (Safari):** tap **Share → Add to Home Screen**.

Saves stay on the device. Copy your _Kode Warung_ in _Pengaturan_ to back up a warung or move it to another phone.

## How to play

- **Start:** _Main Baru_ on the title screen starts day 1 with a short guide card (top-left) that walks through the first day. It folds while you walk; tap it to fold or open it, or skip it any time. _Lanjutkan_ picks up the newest save.
- **Morning:** open the phone, order stock in the _Belanja_ app, and stock the boxes the courier drops off.
- **Day:** open the shutter and tap _Jaga Warung_. Drag what each customer asks for into the kresek, then give exact change (or use QRIS, or write it in the debt book).
- **Evening:** close up, walk the village, chat with residents, take side jobs, go fishing, eat and rest.
- **Night:** sleep to see the day report. Tuition (UKT) is due every 28 days.
- **Growing the warung:** finish each level's tasks, then tap the level chip next to your money and choose _Naik Level_. Each level brings more customers, new goods and new renovations in the _Renovasi_ app. From level 3 the warung also sells pulsa and token listrik: type the customer's number on the keypad.
- **Bills:** rent is due every week. Pay it at Haji Rohman's house or, once you have QRIS, in the _Tagihan_ app. Put spare money in the celengan on the table at home; it pays UKT first. If a UKT is still unpaid three days after its due day, the koperasi covers it as a loan with weekly interest.
- **Story and missions:** Raka writes to the _Pesan_ app, and a short scene plays after each semester is paid. Residents offer side stories when you chat; the _Misi_ app lists them with the daily tasks, and _Peta_ draws the path to any goal.
- **Village events:** Jumatan, pengajian, kerja bakti, the 17 Agustus lomba, Ramadan and Lebaran follow the calendar; join them at the masjid or lapangan for reputation and friends. Floods, power cuts, price rises, big group orders and thieves come at random. _Misi › Acara_ lists what's coming.
- **Saving:** the game saves itself to the auto slot (end of day, big purchases, every minute, and when you leave the tab). Save to one of three slots from the pause menu, and copy a _Kode Warung_ in _Pengaturan_ to back up or move your warung to another device.
- **Side content:** fish at the pond dock and grill or sell the catch, help residents with three side jobs (each a small mini-game), check in daily in the _Hadiah_ app, and race three rival warungs in the one-minute _Adu Laris_ sprint.

## Controls

| Action                                                  | Mobile                                                  | Desktop                                          |
| ------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| Move                                                    | Joystick: press anywhere bottom-left                    | `W` `A` `S` `D` / arrow keys                     |
| Interact (talk, pet Belang, sweep, Jaga Warung, sleep…) | Context button (bottom-right)                           | `E`                                              |
| Eat or drink from the shelf                             | Bowl button under the money                             | —                                                |
| Get up from a rest on the bale-bale                     | _Bangun_ button                                         | `Esc`                                            |
| Reel in a fish                                          | Hold _Tahan_                                            | Hold `Space`                                     |
| Stop fishing                                            | _Udahan_ button                                         | `Esc`                                            |
| Phone                                                   | Phone button (top-right)                                | `P`                                              |
| Level tasks, _Naik Level_                               | Level chip next to the money                            | Click the level chip                             |
| Use the celengan, pay rent at Haji Rohman's             | Context button near the jar or his door                 | `E`                                              |
| Type a pulsa or token number                            | On-screen keypad, then _Kirim_                          | Click the keypad                                 |
| Close a menu, leave the counter                         | ✕ button, _Keluar_                                      | `Esc`                                            |
| Pause (save, settings, back to the title)               | Pause button (top-right)                                | `Esc`                                            |
| Bag an item at the counter                              | Tap, long-press for a quantity, or drag into the kresek | Click or drag; `Enter`/`Space` on a focused item |
| Hand over the kresek (_Selesai_)                        | _Selesai_ button                                        | `Enter`                                          |

## Local development

Requires **Node 22** (see `.nvmrc`).

```bash
nvm use
```

```bash
npm install
```

```bash
npm run dev
```

| Script              | What it does                       |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Start the Vite dev server          |
| `npm run build`     | Production build into `dist/`      |
| `npm run preview`   | Serve the production build locally |
| `npm run typecheck` | TypeScript, strict, no emit        |
| `npm run lint`      | ESLint with zero warnings allowed  |
| `npm run test`      | Run the Vitest suite once          |
| `npm run format`    | Format everything with Prettier    |

**Developer overlay:** press `` ` `` (backtick) in a dev build, or add `?debug` to the URL in any build, to see fps, frame time, draw calls against the 150 budget, triangles and Pak Darmo's position.

## Performance

The title screen needs 129 KB (gzip) and shows in about 1.5 s on a throttled phone over slow 4G. The 3D village (252 KB) loads while the title is open. The village draws in 18–19 draw calls (budget 150). Phone apps, mini-games and story scenes load on first use. Budgets, measurements and how to repeat them are in [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md).

## Tests

```bash
npm run test
```

Game rules live in `src/sim/` as pure TypeScript with no React or Three imports, so they're tested headlessly with Vitest. UI tests opt into jsdom per file. Lint rules keep the simulation deterministic: no `Math.random`, `Date` or browser globals inside `src/sim/`. The build tools in `tools/` (icon drawing, PNG writing, the splash) have their own tests.

## Deploy to Vercel

The live game builds from `main`. Every pull request into `main`, and every push to it, runs CI (`.github/workflows/ci.yml`: typecheck, lint, tests, build).

1. Push the repository to GitHub, with `main` as the default branch.
2. On vercel.com choose **Add New → Project → Import Git Repository** and pick this repo.
3. The framework preset is **Vite** and Node is 22.x (the build needs ≥ 22.12). `vercel.json` already sets the build command, output directory, SPA rewrites, long-term caching for `/assets`, and no-cache headers for the service worker and the manifest.
4. Deploy. Pushes to `main` go to production; pull requests get preview deployments.

## Project structure

```
src/
  config/   every tunable number (game.ts)
  i18n/     Bahasa Indonesia dictionary + typed t()
  sim/      pure deterministic simulation (rules, systems, rng)
  content/  data: items, upgrades, NPCs, missions, events, story
  save/     versioned saves and the Kode Warung backup codec
  store/    zustand stores bridging sim ↔ UI
  world/    React Three Fiber scene: village, characters, lighting
  ui/       HUD, counter view, phone apps, screens, minigames
  audio/    procedural Web Audio sound and music
tools/      build-time code: app icons drawn from shapes, the loading splash
docs/       SPEC, PLAN, DECISIONS, BACKLOG, PERFORMANCE
```

## Documentation

- [`docs/SPEC.md`](docs/SPEC.md): the original design brief
- [`docs/PLAN.md`](docs/PLAN.md): architecture, schemas and milestones
- [`docs/DECISIONS.md`](docs/DECISIONS.md): decisions taken along the way
- [`docs/BACKLOG.md`](docs/BACKLOG.md): ideas out of the current scope
- [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md): performance budgets and the mobile pass

## License

[MIT](LICENSE)

---

Inspired by the genre of Indonesian warung simulators. All names, characters, code, and visuals are original.
