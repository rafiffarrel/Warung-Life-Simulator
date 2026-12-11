# Backlog

Ideas and work that are deliberately **out of scope** for milestones M0–M9.
Anything here is a candidate for a later version, not a promise.

| Item                                   | Notes                                                                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Online Adu Laris leaderboard           | `aduLaris.ts` talks to rivals through a `RivalProvider` interface; a backend implementation could replace the simulated rivals. Needs a server, auth and anti-cheat.      |
| English translation (`src/i18n/en.ts`) | The dictionary type (`Dict`) already enforces the same shape; this needs only translation work plus a language switch in Pengaturan.                                      |
| Cloud save sync                        | Today's backup/transfer path is the Kode Warung string. Sync would need accounts and a backend.                                                                           |
| Real-device performance lab            | The 60 fps target is checked with emulation in development; profiling across several real Android phones is a manual follow-up.                                           |
| In-world guide path for missions       | Missions show their path on the Peta minimap; a 3D ground arrow or trail in the world is a possible extra.                                                                |
| Per-item shelf placement               | The 3D rack shows packs in catalogue order; letting the player arrange goods (and customers reaching for them) would need a placement editor.                             |
| Drag-and-drop between notes            | Change is given by tapping notes; dragging notes from the drawer onto the tray would be a nice touch-screen extra.                                                        |
| LPG tube deposit                       | D-21 planned a deposit on empty tubes; LPG is sold as a plain item for now (D-105). Needs a swap flow at the counter and a tube stock.                                    |
| Helper character                       | A part-time helper who serves the counter while Pak Darmo is out; would need its own story beats and wages.                                                               |
| Broke-player safety net                | The koperasi stops UKT from blocking the game, but a player with no money and no stock could still be stuck; a small emergency loan or a free restock day would cover it. |
