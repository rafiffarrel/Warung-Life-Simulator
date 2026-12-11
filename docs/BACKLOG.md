# Backlog

Ideas and work that are deliberately **out of scope** for milestones M0–M9.
Anything here is a candidate for a later version, not a promise.

| Item                                   | Notes                                                                                                                                                                                         |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Online Adu Laris leaderboard           | `aduLaris.ts` talks to rivals through a `RivalProvider` interface; a backend implementation could replace the simulated rivals. Needs a server, auth and anti-cheat.                          |
| English translation (`src/i18n/en.ts`) | The dictionary type (`Dict`) already enforces the same shape; this needs only translation work plus a language switch in Pengaturan.                                                          |
| Cloud save sync                        | Today's backup/transfer path is the Kode Warung string. Sync would need accounts and a backend.                                                                                               |
| Real-device performance lab            | Draw calls, downloads and script time are measured in the sandbox (docs/PERFORMANCE.md), but frame rate needs a real GPU: profile a few mid-range Android phones with Chrome remote DevTools. |
| In-world guide path for missions       | Missions show their path on the Peta minimap; a 3D ground arrow or trail in the world is a possible extra.                                                                                    |
| Per-item shelf placement               | The 3D rack shows packs in catalogue order; letting the player arrange goods (and customers reaching for them) would need a placement editor.                                                 |
| Drag-and-drop between notes            | Change is given by tapping notes; dragging notes from the drawer onto the tray would be a nice touch-screen extra.                                                                            |
| LPG tube deposit                       | D-21 planned a deposit on empty tubes; LPG is sold as a plain item for now (D-105). Needs a swap flow at the counter and a tube stock.                                                        |
| Helper character                       | A part-time helper who serves the counter while Pak Darmo is out; would need its own story beats and wages.                                                                                   |
| Broke-player safety net                | The koperasi stops UKT from blocking the game, but a player with no money and no stock could still be stuck; a small emergency loan or a free restock day would cover it.                     |
| Gathering animations                   | Residents at a pengajian, kerja bakti or lomba stand at the spot with the right activity label; praying, sweeping or sack-race animations would make them livelier.                           |
| Harga turun and more random events     | Harga naik (D-113) has no opposite yet; a cheap-week event, a wedding order or a lost-wallet story would widen the pool.                                                                      |
| More fish and side jobs                | Six fish and three side jobs ship in M6; night fishing, ojek runs or helping at the warung nasi could follow with their own mini-games.                                                       |
| Regional prayer times                  | The bedug sounds at five fixed times (D-131); following the real schedule for a chosen city would need a prayer-time table.                                                                   |
| More music                             | One degung-like piece with a night variation ships in M7; pieces per season, for Ramadan or for rain would add variety.                                                                       |
| Replayable tutorial                    | The guide runs once per game; a _Panduan_ entry in Pengaturan could replay a step or show tips for later features.                                                                            |
| QR code for the Kode Warung            | Moving a warung between devices means copying a ~3 KB string; a QR code would make phone-to-phone transfer one scan.                                                                          |
| Update prompt                          | A new version waits until every tab is closed (D-134); a _Versi baru siap_ toast with a reload button would bring updates sooner.                                                             |
| Screenshots in the README              | The README describes four planned captures; real screenshots from a phone would show the game better than words.                                                                              |
| Haptics                                | A short vibration on a sale or a level up (`navigator.vibrate`) would add to the juice on Android.                                                                                            |
