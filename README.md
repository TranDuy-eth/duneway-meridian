# Duneway Meridian

**Painted Canyon & Sand-Sailer Open World Expedition** — an original 3D browser open world game built with Three.js ES modules, procedural Canvas2D textures, exact parchment cartography, and Web Audio sound synthesis. Zero external network requests, zero build step.

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/TranDuy-eth/duneway-meridian/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/TranDuy-eth/duneway-meridian/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

## Features
- **Five Colossal Desert Landmarks:** Twin Monolith Gate, Salt-Flat Solar Tower, Hanging Oasis Gardens, Canyon Echo Amphitheater, and the rotating Mirage Astrolabe.
- **On-Foot & Vehicle Traversal:** Play as the desert cartographer (with animated scarf & sun-staff) or press **`E`** to board the **Tri-Sail Sand-Skimmer** with billowing saffron sail, salt-flat top speed, sand plumes, and wind-corridor boosts.
- **Exact Parchment Cartography:** Live minimap and interactive full-screen Atlas (`M`) generated directly from `getTerrainHeight` & `getBiomeAt` with elevation contours, dashed trails, landmark pins, and click-to-plot route vectors.
- **Triangulation Quest Loop:** Link the 4 Meridian Obelisks across the basin to fire radiant sky-beams into the Mirage Astrolabe and unlock 6 optional Wind Cairns.

## Controls
- `WASD` / Arrows — Move or steer the Sand-Skimmer
- `Mouse Drag` — Orbit camera
- `E` — Board / dismount the Tri-Sail Sand-Skimmer
- `Space` / `Shift` — Jump, sprint, or trigger wind-surge boost
- `F` — Activate triangulation beacon near a landmark
- `M` — Open / close the parchment World Map Atlas (click to plot a route)
- `N` — Mute / unmute procedural desert audio

## Build & Verify
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
