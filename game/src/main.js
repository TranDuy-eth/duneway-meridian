// Main loop, lighting, HUD, input bindings, and showcase shots.
export function startDunewayGame() {
  return initGame();
}
export function applyShowcaseShot(mode) {
  return setupShot(mode);
}
export function updateExpeditionHud(state) {
  return syncHud(state);
}

import * as THREE from 'three';
import { buildDesertWorld, LANDMARKS, CAIRNS, getTerrainHeight, getBiomeAt, sampleWindCorridor, updateDesertWorld } from './terrain.js';
import { buildAllLandmarks, updateLandmarks } from './landmarks.js';
import { createCharacter, updateCharacter } from './character.js';
import { createSandSkimmer, updateSandSkimmer } from './vehicle.js';
import { createCameraRig, updateCameraRig, setCameraShowcase } from './camera.js';
import { createQuestState, updateQuestState, getActiveTarget, setShowcaseProgress } from './quests.js';
import { createCartography, renderMinimap, renderWorldMap, mapCanvasToWorld } from './map.js';
import { createDesertAudio, updateDesertAudio, playDiscoveryChime } from './audio.js';

const SKY_PRESETS = [
  {
    name: 'Golden Hour',
    bg: 0x6dbbe8,
    fog: 0xebb98c,
    fogDensity: 0.00125,
    hemiSky: 0x9ed2ff,
    hemiGround: 0xd99c62,
    hemiInt: 1.12,
    sunCol: 0xfff0d0,
    sunInt: 2.35,
    sunPos: [-110, 148, 86],
    rimCol: 0x80dcff,
    rimInt: 0.62,
    exposure: 1.1,
  },
  {
    name: 'High Noon',
    bg: 0x5ab4eb,
    fog: 0xdfebf2,
    fogDensity: 0.00102,
    hemiSky: 0xc2e6ff,
    hemiGround: 0xd8b48a,
    hemiInt: 1.24,
    sunCol: 0xffffff,
    sunInt: 2.45,
    sunPos: [-28, 210, 42],
    rimCol: 0x96e0ff,
    rimInt: 0.54,
    exposure: 1.06,
  },
  {
    name: 'Sunset Dusk',
    bg: 0x6b6fa8,
    fog: 0xe6986d,
    fogDensity: 0.00148,
    hemiSky: 0x989ee0,
    hemiGround: 0xd67c4c,
    hemiInt: 1.02,
    sunCol: 0xffb368,
    sunInt: 2.15,
    sunPos: [-168, 72, 92],
    rimCol: 0x8ab8ff,
    rimInt: 0.74,
    exposure: 1.12,
  },
];

let ctxRef = null;

function initGame() {
  const params = new URLSearchParams(window.location.search);
  const shotMode = params.get('shot');

  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = SKY_PRESETS[0].exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY_PRESETS[0].bg);
  scene.fog = new THREE.FogExp2(SKY_PRESETS[0].fog, SKY_PRESETS[0].fogDensity);

  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.5, 900);

  // Warm sunlit desert key light + crisp cobalt sky bounce hemisphere light
  const hemi = new THREE.HemisphereLight(SKY_PRESETS[0].hemiSky, SKY_PRESETS[0].hemiGround, SKY_PRESETS[0].hemiInt);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(SKY_PRESETS[0].sunCol, SKY_PRESETS[0].sunInt);
  sun.position.set(...SKY_PRESETS[0].sunPos);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -190;
  sun.shadow.camera.right = 190;
  sun.shadow.camera.top = 190;
  sun.shadow.camera.bottom = -190;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 420;
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(SKY_PRESETS[0].rimCol, SKY_PRESETS[0].rimInt);
  rim.position.set(120, 48, -140);
  scene.add(rim);

  const world = buildDesertWorld(scene);
  const landmarks = buildAllLandmarks(scene);
  const character = createCharacter(scene);
  const vehicle = createSandSkimmer(scene);
  const camRig = createCameraRig(camera);
  const quests = createQuestState();
  const carto = createCartography(
    document.getElementById('minimap-canvas'),
    document.getElementById('worldmap-canvas')
  );

  let skyIdx = Number(params.get('sky') || 0) % SKY_PRESETS.length;
  if (Number.isNaN(skyIdx) || skyIdx < 0) skyIdx = 0;
  let audio = null;
  let muted = false;
  let mapOpen = false;
  let started = Boolean(shotMode);
  let elapsed = 0;
  let lastT = performance.now();
  let triggerPulse = false;

  const tgtBg = new THREE.Color(SKY_PRESETS[skyIdx].bg);
  const tgtFog = new THREE.Color(SKY_PRESETS[skyIdx].fog);
  const tgtHemiSky = new THREE.Color(SKY_PRESETS[skyIdx].hemiSky);
  const tgtHemiGnd = new THREE.Color(SKY_PRESETS[skyIdx].hemiGround);
  const tgtSunCol = new THREE.Color(SKY_PRESETS[skyIdx].sunCol);
  const tgtRimCol = new THREE.Color(SKY_PRESETS[skyIdx].rimCol);
  const tgtSunPos = new THREE.Vector3(...SKY_PRESETS[skyIdx].sunPos);

  function applySkyInstant(idx) {
    const p = SKY_PRESETS[idx];
    scene.background.setHex(p.bg);
    scene.fog.color.setHex(p.fog);
    scene.fog.density = p.fogDensity;
    hemi.color.setHex(p.hemiSky);
    hemi.groundColor.setHex(p.hemiGround);
    hemi.intensity = p.hemiInt;
    sun.color.setHex(p.sunCol);
    sun.intensity = p.sunInt;
    sun.position.set(...p.sunPos);
    rim.color.setHex(p.rimCol);
    rim.intensity = p.rimInt;
    renderer.toneMappingExposure = p.exposure;
    tgtBg.setHex(p.bg);
    tgtFog.setHex(p.fog);
    tgtHemiSky.setHex(p.hemiSky);
    tgtHemiGnd.setHex(p.hemiGround);
    tgtSunCol.setHex(p.sunCol);
    tgtRimCol.setHex(p.rimCol);
    tgtSunPos.set(...p.sunPos);
  }
  applySkyInstant(skyIdx);

  function smoothSky(dt) {
    const p = SKY_PRESETS[skyIdx];
    const k = Math.min(1, dt * 3.0);
    scene.background.lerp(tgtBg, k);
    scene.fog.color.lerp(tgtFog, k);
    scene.fog.density += (p.fogDensity - scene.fog.density) * k;
    hemi.color.lerp(tgtHemiSky, k);
    hemi.groundColor.lerp(tgtHemiGnd, k);
    hemi.intensity += (p.hemiInt - hemi.intensity) * k;
    sun.color.lerp(tgtSunCol, k);
    sun.intensity += (p.sunInt - sun.intensity) * k;
    sun.position.lerp(tgtSunPos, k);
    rim.color.lerp(tgtRimCol, k);
    rim.intensity += (p.rimInt - rim.intensity) * k;
    renderer.toneMappingExposure += (p.exposure - renderer.toneMappingExposure) * k;
  }

  function cycleSky() {
    skyIdx = (skyIdx + 1) % SKY_PRESETS.length;
    const p = SKY_PRESETS[skyIdx];
    tgtBg.setHex(p.bg);
    tgtFog.setHex(p.fog);
    tgtHemiSky.setHex(p.hemiSky);
    tgtHemiGnd.setHex(p.hemiGround);
    tgtSunCol.setHex(p.sunCol);
    tgtRimCol.setHex(p.rimCol);
    tgtSunPos.set(...p.sunPos);
    quests.toast = { title: `SKY · ${p.name.toUpperCase()}`, subtitle: 'Press T to cycle Golden Hour / High Noon / Sunset Dusk', timer: 2.2 };
  }

  const input = {
    forward: false, back: false, left: false, right: false,
    sprint: false, jump: false, lookDX: 0, lookDY: 0,
  };

  ctxRef = {
    renderer, scene, camera, world, landmarks, character, vehicle, camRig, quests, carto,
    input, shotMode, get time() { return elapsed; },
    vehicleLock: null,
    setMapOpen(open) {
      mapOpen = open;
      const modal = document.getElementById('worldmap-modal');
      modal.classList.toggle('hidden', !open);
      if (open) renderWorldMap(carto, buildMapState());
    },
  };

  function ensureAudio() {
    if (!audio) audio = createDesertAudio();
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
  }

  function buildMapState() {
    const active = vehicle.occupied ? vehicle : character;
    return {
      px: active.pos.x,
      pz: active.pos.z,
      yaw: active.yaw,
      vx: vehicle.pos.x,
      vz: vehicle.pos.z,
      inVehicle: vehicle.occupied,
      quests,
      activeTarget: getActiveTarget(quests),
    };
  }

  function toggleVehicle() {
    if (vehicle.occupied) {
      vehicle.occupied = false;
      character.onFoot = true;
      character.setTransform(vehicle.pos.x - 4.2, vehicle.pos.z + 1.8, vehicle.yaw);
    } else if (character.pos.distanceTo(vehicle.pos) < 12) {
      vehicle.occupied = true;
      character.onFoot = false;
    }
  }

  function bindControls() {
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const keyMap = {
      KeyW: 'forward', ArrowUp: 'forward',
      KeyS: 'back', ArrowDown: 'back',
      KeyA: 'left', ArrowLeft: 'left',
      KeyD: 'right', ArrowRight: 'right',
      ShiftLeft: 'sprint', ShiftRight: 'sprint',
      Space: 'jump',
    };
    window.addEventListener('keydown', (e) => {
      if (keyMap[e.code]) {
        input[keyMap[e.code]] = true;
        if (e.code === 'Space') e.preventDefault();
      }
      if (e.code === 'KeyE' && started) {
        ensureAudio();
        toggleVehicle();
      }
      if (e.code === 'KeyF' && started) {
        ensureAudio();
        triggerPulse = true;
      }
      if (e.code === 'KeyM' && started) {
        ctxRef.setMapOpen(!mapOpen);
      }
      if (e.code === 'KeyN') {
        muted = !muted;
      }
      if (e.code === 'KeyT' && started) {
        cycleSky();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (keyMap[e.code]) input[keyMap[e.code]] = false;
    });

    let dragging = false;
    let prevX = 0;
    let prevY = 0;
    canvas.addEventListener('mousedown', (e) => {
      dragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      ensureAudio();
    });
    window.addEventListener('mouseup', () => { dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (!dragging || mapOpen) return;
      input.lookDX += e.clientX - prevX;
      input.lookDY += e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
    });

    const wmCanvas = document.getElementById('worldmap-canvas');
    wmCanvas.addEventListener('click', (e) => {
      const pt = mapCanvasToWorld(e.clientX, e.clientY, wmCanvas);
      quests.routePin = { x: pt.x, z: pt.z, name: 'Plotted Bearing' };
      quests.toast = { title: 'ROUTE PLOTTED', subtitle: `Bearing set to ${Math.round(pt.x)}E, ${Math.round(-pt.z)}N`, timer: 2.8 };
      renderWorldMap(carto, buildMapState());
    });

    document.getElementById('close-map-btn').addEventListener('click', () => ctxRef.setMapOpen(false));
    document.getElementById('minimap-wrap').addEventListener('click', () => { if (started) ctxRef.setMapOpen(true); });
    document.getElementById('play-btn').addEventListener('click', () => {
      started = true;
      ensureAudio();
      document.getElementById('title-overlay').classList.add('hidden');
    });
  }

  bindControls();

  if (shotMode) {
    document.getElementById('title-overlay').classList.add('hidden');
    setupShot(shotMode);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    elapsed += dt;

    updateDesertWorld(world, elapsed);
    updateLandmarks(landmarks, elapsed, quests.triangulated);
    smoothSky(dt);

    const activePre = vehicle.occupied ? vehicle : character;
    const wind = sampleWindCorridor(activePre.pos.x, activePre.pos.z);

    if (started && !mapOpen && !shotMode) {
      const worldState = { time: elapsed, wind };
      updateCharacter(character, dt, input, camRig.yaw, worldState);
      updateSandSkimmer(vehicle, dt, input, camRig.yaw, worldState);

      const active = vehicle.occupied ? vehicle : character;
      const evts = updateQuestState(quests, active.pos.x, active.pos.z, triggerPulse);
      triggerPulse = false;
      for (const ev of evts) {
        playDiscoveryChime(audio, ev.type === 'triangulate');
      }
      updateCameraRig(camRig, dt, active, vehicle.occupied, input);
      updateDesertAudio(audio, active.speed, vehicle.occupied, muted, vehicle.inTailwind);
    } else if (shotMode) {
      // Gently animate sails, dual rooster-tail plumes, scarf & astrolabe in static showcase frames
      const zeroInput = { forward: false, back: false, left: false, right: false, sprint: false, jump: false, lookDX: 0, lookDY: 0 };
      if (shotMode === 'vehicle' && ctxRef.vehicleLock) {
        const lk = ctxRef.vehicleLock;
        const shotWind = wind.active ? wind : { active: true, strength: 1, dirX: -Math.sin(lk.yaw), dirZ: -Math.cos(lk.yaw), name: 'Saltwind Slipstream' };
        const rushInput = { ...zeroInput, forward: true, sprint: true };
        updateSandSkimmer(vehicle, 0.032, rushInput, camRig.yaw, { time: elapsed, wind: shotWind });
        vehicle.setTransform(lk.x, lk.z, lk.yaw, lk.speed);
        vehicle.inTailwind = true;
        vehicle.inWindCorridor = true;
        vehicle.surgeTimer = 1.0;
        vehicle.hullPivot.rotation.z = lk.lean;
        vehicle.wakeMat.opacity = 0.56;
        vehicle.wakeMat.color.setHex(0xffd666);
      } else {
        updateCharacter(character, 0.0001, zeroInput, camRig.yaw, { time: elapsed, wind });
        updateSandSkimmer(vehicle, 0.0001, zeroInput, camRig.yaw, { time: elapsed, wind });
      }
      vehicle.pennant.rotation.y = -Math.PI * 0.5 + Math.sin(elapsed * (shotMode === 'vehicle' ? 14 : 8)) * 0.25;
      camera.lookAt(camRig.showcase ? camRig.showcase.lookAt : new THREE.Vector3(0, 8, 54));
    }

    if (quests.toast && !shotMode) {
      quests.toast.timer -= dt;
      if (quests.toast.timer <= 0) quests.toast = null;
    }

    renderer.render(scene, camera);

    const ms = buildMapState();
    renderMinimap(carto, ms);
    if (mapOpen) renderWorldMap(carto, ms);
    syncHud(ms);
  }

  requestAnimationFrame(frame);
}

function setupShot(mode) {
  const { character, vehicle, camRig, quests, setMapOpen } = ctxRef;
  if (ctxRef.world.birds) for (const b of ctxRef.world.birds) b.group.visible = true;
  quests.triangulated.clear();
  quests.cairnsFound.clear();
  quests.routePin = null;
  quests.toast = null;

  if (mode === 'horizon') {
    // COVER: Hero overlook ridge with sculpted Cartographer & grounded dhow Sand-Skimmer
    // framing Twin Monolith Gate -> Mirage Astrolabe with fluttering banners & wind streams.
    character.onFoot = true;
    character.root.visible = true;
    character.setTransform(-5.2, 129.0, -0.22);
    vehicle.occupied = false;
    vehicle.rider.visible = false;
    vehicle.setTransform(4.6, 128.8, -0.52, 0);
    const ry = getTerrainHeight(0, 138);
    setCameraShowcase(camRig, [-0.4, ry + 7.2, 142.8], [0, 16.0, 22], 58);
  } else if (mode === 'vehicle') {
    // Dynamic 3/4 rear-quarter chase shot on Mirage Salt Flats inside Saltwind Slipstream
    // with unobstructed sunlit Salt-Flat Solar Tower on left-center & larger hero skimmer!
    character.onFoot = false;
    character.root.visible = false;
    vehicle.occupied = true;
    vehicle.rider.visible = true;
    const vx = -45, vz = -35, vyaw = 0.56, vspd = 36;
    ctxRef.vehicleLock = { x: vx, z: vz, yaw: vyaw, speed: vspd, lean: -0.14 };
    vehicle.setTransform(vx, vz, vyaw, vspd);
    vehicle.inTailwind = true;
    vehicle.inWindCorridor = true;
    vehicle.surgeTimer = 1.0;
    vehicle.boost = 92;
    vehicle.hullPivot.rotation.z = -0.14;
    vehicle.seedPlume();
    setShowcaseProgress(quests, 2, 1);
    const vy = getTerrainHeight(vx, vz);
    setCameraShowcase(camRig, [-22.5, vy + 7.2, -19.0], [-65.5, vy + 14.6, -39.5], 68);
  } else if (mode === 'map') {
    // Illuminated Field Atlas with 2/5 landmarks, 2/6 Wind Cairns, Tailwind ribbons & plotted WP
    character.onFoot = true;
    character.setTransform(-38, 12, -0.45);
    vehicle.occupied = false;
    vehicle.setTransform(-32, 16, -0.45, 0);
    setShowcaseProgress(quests, 2, 2);
    quests.routePin = { x: 118, z: -56, name: 'Oasis Bearing' };
    const ry = getTerrainHeight(0, 138);
    setCameraShowcase(camRig, [0, ry + 8, 140], [0, 14, 15], 58);
    setMapOpen(true);
  } else if (mode === 'landmark') {
    // Climax shot: Mirage Astrolabe Awakened (5/5 beacons, 4/6 Cairns) with grounded Skimmer & Cartographer
    const { world } = ctxRef;
    if (world.birds) for (const b of world.birds) b.group.visible = false;
    character.onFoot = true;
    character.root.visible = true;
    character.setTransform(-6.4, -67.5, 0.24);
    vehicle.occupied = false;
    vehicle.rider.visible = false;
    vehicle.setTransform(11.4, -74.0, -0.78, 0);
    setShowcaseProgress(quests, 5, 4);
    quests.toast = {
      title: 'MIRAGE ASTROLABE AWAKENED · 5 / 5',
      subtitle: 'All Meridian Beacons Triangulated Across Duneway Basin',
      timer: 99,
    };
    const cy = getTerrainHeight(-6.4, -67.5);
    setCameraShowcase(camRig, [-2.2, cy + 6.4, -36.0], [0, 27.6, -112], 62);
  }
}

function syncHud(state) {
  const { quests } = state;
  const active = quests.triangulated.size;
  document.getElementById('progress-count').textContent = `${active}/5`;

  const pips = document.getElementById('landmark-pips');
  pips.innerHTML = LANDMARKS.map(lm => {
    const done = quests.triangulated.has(lm.id);
    const isNext = state.activeTarget && state.activeTarget.id === lm.id;
    return `<span class="pip ${done ? 'done' : ''} ${isNext ? 'active' : ''}" title="${lm.name}" style="--c:${lm.color}"></span>`;
  }).join('');

  const t = state.activeTarget;
  const dist = t ? Math.round(Math.hypot(t.x - state.px, t.z - state.pz)) : 0;
  document.getElementById('objective-title').textContent = quests.completedAll
    ? 'All Meridian Beacons Active'
    : active >= 4
      ? 'Awaken Mirage Astrolabe'
      : `Triangulate: ${t.name}`;
  document.getElementById('objective-dist').textContent = quests.completedAll ? `Cairns ${quests.cairnsFound.size}/${CAIRNS.length}` : `${dist}m · ${getBiomeAt(state.px, state.pz).toUpperCase()}`;

  // Top Expedition Compass ticks & landmark pins
  const strip = document.getElementById('compass-marks');
  const heading = ((-state.yaw * 180) / Math.PI + 360) % 360;
  let html = '';
  const dirs = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]];
  for (const [label, deg] of dirs) {
    let d = deg - heading;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    if (Math.abs(d) > 78) continue;
    const pct = 50 + (d / 78) * 48;
    html += `<span class="c-dir" style="left:${pct}%">${label}</span>`;
  }
  const placedPct = [];
  const lmSorted = [...LANDMARKS].sort((a, b) => {
    const da = Math.hypot(a.x - state.px, a.z - state.pz);
    const db = Math.hypot(b.x - state.px, b.z - state.pz);
    return (quests.triangulated.has(a.id) ? 1 : 0) - (quests.triangulated.has(b.id) ? 1 : 0) || da - db;
  });
  for (const lm of lmSorted) {
    const ang = (Math.atan2(lm.x - state.px, -(lm.z - state.pz)) * 180) / Math.PI;
    let d = ang - heading;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    if (Math.abs(d) > 76) continue;
    const pct = 50 + (d / 76) * 48;
    if (placedPct.some(p => Math.abs(p - pct) < 13)) continue;
    placedPct.push(pct);
    const done = quests.triangulated.has(lm.id);
    const ldist = Math.round(Math.hypot(lm.x - state.px, lm.z - state.pz));
    html += `<span class="c-pin ${done ? 'done' : ''}" style="left:${pct}%;--c:${lm.color}"><i></i>${ldist}m</span>`;
  }
  strip.innerHTML = html;

  // Bottom-left telemetry pill
  const veh = ctxRef.vehicle;
  const chr = ctxRef.character;
  document.getElementById('mode-label').textContent = state.inVehicle ? 'SAND-SKIMMER' : 'CARTOGRAPHER';
  const spd = state.inVehicle ? Math.abs(Math.round(veh.speed * 1.4)) : Math.round(chr.speed * 1.2);
  document.getElementById('speed-val').textContent = `${spd} ${state.inVehicle ? 'kts' : 'm/s'}`;
  const barPct = state.inVehicle ? veh.boost : chr.stamina;
  document.getElementById('gauge-fill').style.width = `${Math.round(barPct)}%`;
  document.getElementById('wind-tag').classList.toggle('hidden', !(state.inVehicle && veh.inTailwind));

  // Toast banner
  const toastEl = document.getElementById('discovery-toast');
  if (quests.toast) {
    toastEl.classList.remove('hidden');
    document.getElementById('toast-title').textContent = quests.toast.title;
    document.getElementById('toast-sub').textContent = quests.toast.subtitle;
  } else {
    toastEl.classList.add('hidden');
  }

  // World Map sidebar checklist sync
  const listEl = document.getElementById('map-landmark-list');
  if (listEl && !document.getElementById('worldmap-modal').classList.contains('hidden')) {
    listEl.innerHTML = LANDMARKS.map(lm => {
      const done = quests.triangulated.has(lm.id);
      const ldist = Math.round(Math.hypot(lm.x - state.px, lm.z - state.pz));
      return `<div class="ml-item ${done ? 'done' : ''}">
        <span class="ml-dot" style="background:${done ? '#4bf5e6' : lm.color}"></span>
        <span class="ml-name">${lm.name}</span>
        <span class="ml-meta">${done ? 'LINKED' : `${ldist}m`}</span>
      </div>`;
    }).join('');
    document.getElementById('map-cairn-stat').textContent = `${quests.cairnsFound.size} / ${CAIRNS.length} Wind Cairns Found`;
  }
}

startDunewayGame();
