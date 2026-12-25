# Duneway Meridian

**Painted Canyon & Sand-Sailer Open World Expedition** — an original 3D browser open world game built with Three.js ES modules, procedural Canvas2D textures, exact parchment cartography, and Web Audio sound synthesis. Zero external network requests, zero build step.

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/TranDuy-eth/duneway-meridian/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/TranDuy-eth/duneway-meridian/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

## Features
- **Five Colossal Desert Landmarks:** Fluted sunlit sandstone-and-copper Salt-Flat Solar Tower with converging heliostat beams, Twin Monolith Gate with hanging sun-banners, terraced Hanging Oasis Gardens with waterfalls, Canyon Echo Amphitheater, and the sanctuary Mirage Astrolabe with inlaid brass compass rings.
- **Sculpted Dhow Catamaran & Cartographer:** Play on foot as the desert cartographer (layered poncho, satchel, fluttering twin-tail scarf, rotating meridian compass-staff) or press **`E`** to board the **Desert Dhow Sand-Skimmer** with 4-point terrain-aligned twin skis, woven lateen sail, bowsprit lantern, dual rooster-tail plumes, and **`+35%` Tailwind Corridor speed surge**.
- **Living Atmosphere & Sky Cycle:** Scrolling 3D Tailwind Corridor ribbons, fluttering trail banners, crystalline salt flats, soaring wing-flapping desert birds, and **`T`** Time-of-Day lighting cycle (`Golden Hour`, `High Noon`, `Sunset Dusk`).
- **Illuminated Field Atlas:** Live minimap and full-screen Atlas (`M`) generated directly from `getTerrainHeight` & `getBiomeAt` with curving Tailwind Corridor streamlines, Wind Cairn diamond markers, click-to-plot custom bearing waypoints (`WP`), and triangulation links.
- **Triangulation Quest Loop:** Link the 4 Meridian Obelisks across the basin to fire radiant sky-beams into the Mirage Astrolabe and discover 6 optional Wind Cairns.

## Controls
- `WASD` / Arrows — Move or steer the Sand-Skimmer
- `Mouse Drag` — Orbit camera
- `E` — Board / dismount the Desert Dhow Sand-Skimmer
- `Space` / `Shift` — Jump, sprint, or trigger wind-surge boost
- `F` — Activate triangulation beacon near a landmark
- `M` — Open / close the Field Atlas (click to plot a bearing waypoint)
- `T` — Cycle Time of Day (`Golden Hour` / `High Noon` / `Sunset Dusk`)
- `N` — Mute / unmute procedural desert audio (wind, sail flutter & tailwind shimmer)

## Build & Verify
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
