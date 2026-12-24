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
import { buildDesertWorld, LANDMARKS, CAIRNS, getTerrainHeight, getBiomeAt } from './terrain.js';
import { buildAllLandmarks, updateLandmarks } from './landmarks.js';
import { createCharacter, updateCharacter } from './character.js';
import { createSandSkimmer, updateSandSkimmer } from './vehicle.js';
import { createCameraRig, updateCameraRig, setCameraShowcase } from './camera.js';
import { createQuestState, updateQuestState, getActiveTarget } from './quests.js';
import { createCartography, renderMinimap, renderWorldMap, mapCanvasToWorld } from './map.js';
import { createDesertAudio, updateDesertAudio, playDiscoveryChime } from './audio.js';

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
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x63b8ec);
  scene.fog = new THREE.FogExp2(0xe6c39a, 0.00145);

  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.5, 900);

  // Warm sunlit desert key light + crisp cobalt sky bounce hemisphere light
  const hemi = new THREE.HemisphereLight(0x88ccff, 0xc77d48, 0.92);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff0cc, 2.35);
  sun.position.set(-110, 145, 78);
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

  const rim = new THREE.DirectionalLight(0x70d8ff, 0.45);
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

  let audio = null;
  let muted = false;
  let mapOpen = false;
  let started = Boolean(shotMode);
  let elapsed = 0;
  let lastT = performance.now();
  let triggerPulse = false;

  const input = {
    forward: false, back: false, left: false, right: false,
    sprint: false, jump: false, lookDX: 0, lookDY: 0,
  };

  ctxRef = {
    renderer, scene, camera, world, landmarks, character, vehicle, camRig, quests, carto,
    input, shotMode, get time() { return elapsed; },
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

    world.update(dt, elapsed);
    updateLandmarks(landmarks, elapsed, quests.triangulated);

    if (started && !mapOpen && !shotMode) {
      updateCharacter(character, dt, input, camRig.yaw, { time: elapsed });
      updateSandSkimmer(vehicle, dt, input, camRig.yaw, { time: elapsed });

      const active = vehicle.occupied ? vehicle : character;
      const evts = updateQuestState(quests, active.pos.x, active.pos.z, triggerPulse);
      triggerPulse = false;
      for (const ev of evts) {
        playDiscoveryChime(audio, ev.type === 'triangulate');
      }
      updateCameraRig(camRig, dt, active, vehicle.occupied, input);
      updateDesertAudio(audio, active.speed, vehicle.occupied, muted);
    } else if (shotMode) {
      // Gently animate sails, plumes, scarf & astrolabe in static showcase frames
      const savedOccupied = vehicle.occupied;
      const zeroInput = { forward: false, back: false, left: false, right: false, sprint: false, jump: false, lookDX: 0, lookDY: 0 };
      if (shotMode === 'vehicle') {
        vehicle.setTransform(vehicle.pos.x, vehicle.pos.z, vehicle.yaw, 28);
      } else {
        updateCharacter(character, 0.0001, zeroInput, camRig.yaw, { time: elapsed });
      }
      vehicle.occupied = savedOccupied;
      // Keep sail fluttering without drifting position
      const sp = vehicle.mainSail.geometry.attributes.position;
      const base = vehicle.sailBasePos;
      const billow = shotMode === 'vehicle' ? 1.45 : 0.65;
      for (let i = 0; i < sp.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const bz = base[i * 3 + 2];
        const u = Math.max(0, Math.min(1, (bx + 0.7) / 4.4));
        const v = Math.max(0, Math.min(1, (by - 1.0) / 6.8));
        sp.setXYZ(i, bx, by, bz - Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * (billow + Math.sin(elapsed * 3.5) * 0.1));
      }
      sp.needsUpdate = true;
      vehicle.pennant.rotation.y = Math.PI * 0.5 + Math.sin(elapsed * 8) * 0.25;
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
  quests.triangulated.clear();
  quests.cairnsFound.clear();
  quests.routePin = null;
  quests.toast = null;

  if (mode === 'horizon') {
    // COVER: Hero overlook ridge with Cartographer & grounded Tri-Sail Sand-Skimmer
    // framing Twin Monolith Gate (active 0/5 task!), Solar Tower & Mirage Astrolabe!
    character.onFoot = true;
    character.root.visible = true;
    character.setTransform(-5.2, 129.0, -0.22);
    vehicle.occupied = false;
    vehicle.rider.visible = false;
    vehicle.setTransform(4.8, 126.8, -0.58, 0);
    vehicle.pos.y = getTerrainHeight(4.8, 126.8) + 0.35;
    vehicle.hullPivot.rotation.set(0, 0, 0);
    const ry = getTerrainHeight(0, 138);
    setCameraShowcase(camRig, [-0.5, ry + 7.4, 141.8], [0, 16.5, 22], 58);
  } else if (mode === 'vehicle') {
    // Sailing the Tri-Sail Sand-Skimmer across clean open white Mirage Salt Flats with FULL Solar Tower!
    character.onFoot = false;
    character.root.visible = false;
    vehicle.occupied = true;
    vehicle.rider.visible = true;
    vehicle.setTransform(-54, 4, -0.78, 36);
    vehicle.hullPivot.rotation.z = -0.14;
    vehicle.seedPlume();
    quests.triangulated.add('gate');
    quests.triangulated.add('oasis');
    const vy = getTerrainHeight(-54, 4);
    setCameraShowcase(camRig, [-34.0, vy + 8.8, 22.0], [-76, vy + 19.5, -26], 62);
  } else if (mode === 'map') {
    // Full parchment cartographic World Map with active quests & triangulation links
    character.onFoot = true;
    character.setTransform(-38, 12, -0.45);
    vehicle.occupied = false;
    vehicle.setTransform(-32, 16, -0.45, 0);
    quests.triangulated.add('gate');
    quests.triangulated.add('solar');
    quests.cairnsFound.add('c1');
    quests.cairnsFound.add('c2');
    const ry = getTerrainHeight(0, 138);
    setCameraShowcase(camRig, [0, ry + 8, 140], [0, 14, 15], 58);
    setMapOpen(true);
  } else if (mode === 'landmark') {
    // Full hero composition at the Mirage Astrolabe: full Cartographer + Skimmer + ALL 3 brass rings + skyward beams!
    character.onFoot = true;
    character.root.visible = true;
    character.setTransform(-5.8, -68, 0.22);
    vehicle.occupied = false;
    vehicle.rider.visible = false;
    vehicle.setTransform(11.8, -71, -0.82, 0);
    quests.triangulated.add('gate');
    quests.triangulated.add('solar');
    quests.triangulated.add('oasis');
    quests.triangulated.add('echo');
    quests.triangulated.add('astrolabe');
    quests.completedAll = true;
    quests.toast = {
      title: 'MIRAGE ASTROLABE AWAKENED · 5 / 5',
      subtitle: 'All Meridian Beacons Triangulated Across Duneway Basin',
      timer: 99,
    };
    const cy = getTerrainHeight(-5.8, -68);
    setCameraShowcase(camRig, [-2.2, cy + 6.4, -49.5], [0, 22.8, -112], 64);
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
  document.getElementById('wind-tag').classList.toggle('hidden', !(state.inVehicle && veh.inWindCorridor));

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
