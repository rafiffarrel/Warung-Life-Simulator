# Performance and mobile report

Measured in M8 on the production build (`npm run build && npm run preview`) with headless Chromium driven by Playwright. The sandbox has no GPU, so WebGL runs on SwiftShader, Chromium's CPU renderer. Draw calls, triangles, download sizes and main-thread time are the same as on a phone; frame rate is not (see the last row).

- **Devices (emulated):** Pixel 7 (412×915), Pixel 7 landscape, Moto G4 (360×640), iPhone SE (320×568) and Galaxy Tab S4.
- **Slow phone:** DevTools CPU throttling at 4×.
- **Slow network:** 150 ms latency, 1.6 Mbit/s down, 750 kbit/s up (roughly "Slow 4G").

## Budgets

| Budget                          | Target                                 | Measured                                                                                                                                                                      | Result |
| ------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Draw calls                      | ≤ 150                                  | 18–19 everywhere: at home, after walking in all four directions, at night in heavy rain                                                                                       | ✅     |
| Triangles                       | none set                               | about 66 000                                                                                                                                                                  |        |
| Script per frame (4× CPU)       | ≤ 16.7 ms (60 fps)                     | 10.4 ms, about 92 ms of script per second; layout and style under 5 ms per second                                                                                             | ✅     |
| JS heap                         | none set                               | 13 MB after the village loads                                                                                                                                                 |        |
| Page open → title (slow 4G, 4×) | ≤ 3 s                                  | 1.45 s, 1.50 s, 1.46 s over three runs                                                                                                                                        | ✅     |
| _Main Baru_ → playable village  | ≤ 6 s                                  | 3.43 s, 3.56 s, 3.59 s (the 3D code is fetched in idle time while the title shows)                                                                                            | ✅     |
| Download for the title screen   | ≤ 200 KB gzip                          | 129 KB of JS and CSS, plus 1.6 KB of HTML; three.js is not loaded                                                                                                             | ✅     |
| Download for the 3D game        | ≤ 300 KB gzip                          | 252 KB: three.js 184 KB, React Three Fiber 39 KB, the game and HUD 38 KB                                                                                                      | ✅     |
| Phone apps, mini-games, scenes  | loaded on first use                    | 18 chunks, 24 KB gzip in total                                                                                                                                                | ✅     |
| Offline cache                   | ≤ 2 MB                                 | 37 files, 1.43 MB                                                                                                                                                             | ✅     |
| Touch targets                   | ≥ 44 × 44 px                           | every button on every screen checked (after the fixes below)                                                                                                                  | ✅     |
| Installable PWA                 | Chrome's installability check is clean | no installability or manifest errors; offline: reload, new game and a lazy app all work                                                                                       | ✅     |
| 60 fps on a mid-range phone     | 60 fps                                 | not measurable here: SwiftShader draws 9–13 fps at Pixel 7 size with or without CPU throttling, so the CPU-emulated GPU is the limit. Real-device profiling is in the backlog | ⚠️     |

## Screens checked

The touch-target and layout audit visited each screen on every device above. It checked for:

- buttons smaller than 44 px;
- buttons cut off at the screen edge;
- horizontal overflow;
- console errors.

The screens were:

- **Production build:** the title, title settings, the HUD, the phone home screen and all 11 phone apps, and the pause menu.
- **Dev build (opened through the stores):** the level, celengan and landlord sheets, the food sheet, the price editor, the counter with a customer waiting, and the level-up card.

The only items still reported off-screen are the category chips in _Belanja_. They sit in a row that scrolls sideways by design.

## Fixes made during the pass

- **Title loads without three.js.** The game screen is code-split, and the React chunk group now has the highest priority (see D-136 in `DECISIONS.md`).
- **Larger touch targets.** These controls were under 44 px and now meet it:
  - the level chip;
  - the _Misi_ tabs and the Ramadan sahur toggle;
  - the counter's _Ingat-ingat pesanannya_ button;
  - the _Hapus tujuan_ button in _Peta_.
- **Narrow phones.** Below 400 px the reputation and shop chips stack and the needs bars narrow; below 360 px the HUD's side padding shrinks. The HUD now fits 360 px and 320 px screens.
- **No sideways shift.** The game view clips instead of hiding overflow, so a focused button near the edge can no longer scroll the whole game sideways.

## Thumb and HUD pass (after release)

A player reported that the thumb on the joystick sat over the guide card and that movement felt rough. The HUD was measured on five phone screens with the browser bars taken off: 375 × 548 (iPhone SE in Safari), 360 × 660, 390 × 664, 412 × 780 and 740 × 340 (a phone held sideways).

| Found                                                                                                                             | Fix                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The guide card ran into the joystick on the SE and sideways, and on every phone it covered Pak Darmo in the middle of the screen. | The card folds to a pill while he walks and whenever it is folded by hand; it starts folded on screens up to 600 px tall, and the open card stays left of him. |
| The thumb had to land inside a fixed 112 px stick.                                                                                | A press anywhere in the lower-left area starts the stick under the thumb. The area lies below the HUD, and the guide's text lets touches through to it.        |
| Toasts covered the money and the level chip.                                                                                      | While walking they sit above the thumb controls (between the thumbs on short screens); at the counter, under the top HUD.                                      |
| Sideways, the HUD's left column was taller than the screen.                                                                       | On screens up to 420 px tall the date and money share a row.                                                                                                   |
| Customers, residents and the cat surged ten times a second, chasing each new sim position.                                        | They glide at an even pace between the last two positions, one tick behind the sim.                                                                            |
| A long press on HUD text could select it or open the iOS callout.                                                                 | The HUD is not selectable and has no touch callout.                                                                                                            |

All five screens now pass: walking works from where a thumb rests, the guide folds while walking and opens again once Pak Darmo stops, nothing overlaps the stick or covers him, and the console stays clean.

Script time while walking is small: about 10 % of the main thread with the CPU slowed 4×. On a phone, rough movement most likely comes from the GPU, which the sandbox can't measure. As a safety net, the render resolution now adapts: when the frame rate sags, drei's `PerformanceMonitor` lowers the pixel ratio within the graphics preset, and raises it again once frames come easily (D-151).

## How to measure again

- **Live counters:** press `` ` `` in a dev build, or open the production site with `?debug`. The overlay shows fps, frame time, draw calls against the 150 budget, triangles and geometries, and marks a value that is over its limit.
- **Sizes:** `npm run build` prints every chunk with its gzip size.
