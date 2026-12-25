// Procedural desert terrain, biomes, trails, sky, wind ribbons, and birds.
import * as THREE from 'three';

export function getTerrainHeight(x, z) {
  return sampleHeight(x, z);
}
export function sampleWindCorridor(x, z) {
  return evaluateWindCorridor(x, z);
}
export function getBiomeAt(x, z) {
  return classifyBiome(x, z);
}
export function buildDesertWorld(scene) {
  return createWorldMeshes(scene);
}

export const WORLD_RADIUS = 320;
export const WATER_LEVEL = 0.7;

export const LANDMARKS = [
  { id: 'gate', name: 'Twin Monolith Gate', short: 'GATE', x: 0, z: 54, radius: 22, color: '#f07c3e', icon: 'gate', order: 0 },
  { id: 'solar', name: 'Salt-Flat Solar Tower', short: 'SOLAR', x: -82, z: -26, radius: 24, color: '#f6c445', icon: 'tower', order: 1 },
  { id: 'oasis', name: 'Hanging Oasis Gardens', short: 'OASIS', x: 118, z: -56, radius: 26, color: '#27d3b4', icon: 'oasis', order: 2 },
  { id: 'echo', name: 'Echo Amphitheater', short: 'ECHO', x: -124, z: 56, radius: 26, color: '#e65d6c', icon: 'arch', order: 3 },
  { id: 'astrolabe', name: 'Mirage Astrolabe', short: 'ASTROLABE', x: 0, z: -112, radius: 28, color: '#50c4ff', icon: 'astrolabe', order: 4 },
];

export const TRAIL_PATHS = [
  [[0, 140], [4, 114], [1, 86], [0, 54], [-8, 22], [-28, -4], [-58, -18], [-82, -26]],
  [[-82, -26], [-64, -58], [-32, -88], [0, -112]],
  [[0, 54], [26, 26], [62, -6], [94, -34], [118, -56]],
  [[118, -56], [84, -84], [42, -104], [0, -112]],
  [[0, 54], [-34, 62], [-78, 60], [-124, 56]],
  [[-124, 56], [-116, 18], [-98, -8], [-82, -26]],
  [[0, 54], [4, 12], [-2, -32], [2, -74], [0, -112]],
];

export const WIND_CORRIDORS = [
  { name: 'Saltwind Slipstream', points: [[-68, -22], [-44, -56], [-12, -96]], color: 0xffe29a },
  { name: 'Oasis Thermal', points: [[16, 36], [52, -4], [96, -42]], color: 0xffd06e },
  { name: 'Echo Tradewind', points: [[-18, 56], [-66, 58], [-108, 55]], color: 0xfff0c8 },
  { name: 'Meridian Jet', points: [[4, 18], [0, -28], [0, -86]], color: 0xffe7a8 },
];

export const CAIRNS = [
  { id: 'c1', x: 34, z: 96, name: 'Sun-dial Ridge' },
  { id: 'c2', x: -46, z: 18, name: 'Windbreak Dune' },
  { id: 'c3', x: 66, z: 40, name: 'Amber Archway' },
  { id: 'c4', x: -42, z: -84, name: 'Salt Mirror Spur' },
  { id: 'c5', x: 86, z: -92, name: 'Palm Crest' },
  { id: 'c6', x: -96, z: 12, name: 'Redrock Shelf' },
];

const { sin, cos, abs, hypot, floor, atan2, min, max, sqrt, PI, random } = Math;

function hash2(x, z) {
  const n = sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - floor(n);
}

function smoothNoise(x, z) {
  const ix = floor(x), iz = floor(z), fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z, oct = 3) {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { v += a * smoothNoise(x * f, z * f); f *= 2.02; a *= 0.48; }
  return v;
}

const clamp = (v, lo, hi) => max(lo, min(hi, v));
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return hypot(px - (ax + dx * t), pz - (az + dz * t));
}

export function getTrailDistance(x, z) {
  let best = 9999;
  for (const pts of TRAIL_PATHS) {
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distToSegment(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

function evaluateWindCorridor(x, z) {
  const hw = 13.5;
  let bestD = hw, best = null;
  for (const wc of WIND_CORRIDORS) {
    for (let j = 0; j < wc.points.length - 1; j++) {
      const [ax, az] = wc.points[j], [bx, bz] = wc.points[j + 1];
      const d = distToSegment(x, z, ax, az, bx, bz);
      if (d < bestD) {
        bestD = d;
        const dx = bx - ax, dz = bz - az, len = hypot(dx, dz) || 1;
        best = { active: true, strength: clamp(1 - d / hw, 0, 1), dirX: dx / len, dirZ: dz / len, name: wc.name };
      }
    }
  }
  return best || { active: false, strength: 0, dirX: 0, dirZ: 0, name: '' };
}

function mesaPlateau(x, z, cx, cz, rx, rz, h, rot = 0) {
  const c = cos(rot), s = sin(rot), dx = x - cx, dz = z - cz;
  const lx = (dx * c - dz * s) / rx, lz = (dx * s + dz * c) / rz;
  const d = hypot(lx, lz) + 0.14 * sin(atan2(lz, lx) * 5 + cx * 0.1);
  if (d > 1.35) return 0;
  const t = 1 - smoothstep(0.62, 1.24, d);
  return (floor(t * 3) * 0.04 + t * 0.96) * h;
}

const MESAS = [
  [-52, 108, 28, 22, 24, 0.35], [-64, 58, 22, 18, 28, -0.2], [58, 66, 26, 20, 26, 0.4],
  [64, 116, 30, 22, 29, -0.3], [152, -74, 34, 28, 34, 0.25], [158, 12, 28, 34, 30, -0.15],
  [-162, 16, 30, 34, 36, 0.1], [-148, -94, 38, 28, 35, -0.4], [68, -158, 42, 26, 38, 0.18],
  [-68, -156, 38, 26, 34, -0.22],
];

function sampleHeight(x, z) {
  const r = hypot(x, z);
  const dune1 = Math.pow(abs(sin(x * 0.028 + z * 0.014 + fbm(x * 0.012, z * 0.012, 2) * 2.2)), 1.35) * 7.5;
  let h = 2.0 + dune1 + smoothNoise(x * 0.036 + 11, z * 0.032 - 5) * 4.2;

  const ridgeMask = smoothstep(52, 11, hypot((x - 2) * 0.72, z - 130));
  h = h * (1 - ridgeMask) + (15.5 + sin(x * 0.09) * 0.9) * ridgeMask;
  for (const m of MESAS) h += mesaPlateau(x, z, m[0], m[1], m[2], m[3], m[4], m[5]);

  const saltFlat = 1 - smoothstep(46, 86, hypot((x + 82) * 0.92, (z + 24) * 1.05));
  h = h * (1 - saltFlat) + 1.35 * saltFlat;

  const cMask = (1 - smoothstep(20, 44, abs(x))) * smoothstep(-140, -100, z) * (1 - smoothstep(70, 102, z)) * 0.72;
  h = h * (1 - cMask) + 2.6 * cMask;

  const oasisPool = 1 - smoothstep(14, 30, hypot(x - 108, z + 52));
  h = h * (1 - oasisPool) - 1.35 * oasisPool + mesaPlateau(x, z, 134, -66, 26, 22, 15, 0.2);

  const echoArena = 1 - smoothstep(18, 34, hypot(x + 124, z - 56));
  h = h * (1 - echoArena) + 2.8 * echoArena;

  const astroMask = 1 - smoothstep(24, 46, hypot(x, z + 112));
  h = h * (1 - astroMask) + 3.6 * astroMask;

  const trailSmooth = 1 - smoothstep(3.2, 8.5, getTrailDistance(x, z));
  if (trailSmooth > 0.01 && r < 240) {
    h = h * (1 - trailSmooth * 0.25) + (h + max(1.5, 2.2 + 0.01 * max(0, z - 40))) * 0.5 * (trailSmooth * 0.25);
  }
  if (r > 205) {
    const t = smoothstep(205, WORLD_RADIUS - 12, r);
    const peaks = 0.72 + 0.48 * abs(sin(atan2(z, x) * 7 + 0.5)) + 0.3 * fbm(x * 0.025, z * 0.025, 2);
    h += (floor(t * 5) * 0.14 + t * 0.86) * 56 * peaks;
  }
  return h;
}

function classifyBiome(x, z) {
  const h = sampleHeight(x, z), oasisD = hypot(x - 108, z + 52);
  if (oasisD < 23 && h < 1.35) return 'oasis';
  if (oasisD < 36) return 'oasisEdge';
  if (hypot((x + 82) * 0.92, (z + 24) * 1.05) < 54 && h < 2.3) return 'salt';
  if (getTrailDistance(x, z) < 5.0 && h < 19) return 'trail';
  return h > 20 ? 'cliff' : h > 11.5 ? 'mesa' : 'dune';
}

export function getTerrainNormal(x, z) {
  const e = 1.4;
  return new THREE.Vector3(sampleHeight(x - e, z) - sampleHeight(x + e, z), 2 * e, sampleHeight(x, z - e) - sampleHeight(x, z + e)).normalize();
}

function makeTex(w, h, rx, ry, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (rx > 0) { t.wrapS = THREE.RepeatWrapping; t.wrapT = ry > 0 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.repeat.set(rx, max(1, ry)); }
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const makeSandstoneTexture = () => makeTex(512, 512, 22, 22, (ctx, w, h) => {
  ctx.fillStyle = '#f1dec4'; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) {
    const tone = Math.round(234 + sin(y * 0.055) * 11 + sin(y * 0.21) * 6 + sin(y * 0.52) * 3);
    ctx.fillStyle = `rgb(${clamp(tone, 195, 255)},${clamp(Math.round(tone * 0.93), 178, 246)},${clamp(Math.round(tone * 0.84), 156, 228)})`;
    ctx.fillRect(0, y, w, 2);
  }
  for (let i = 0; i < 64; i++) {
    const y0 = i * 8;
    ctx.strokeStyle = i % 2 ? 'rgba(148,86,46,0.16)' : 'rgba(255,246,220,0.34)';
    ctx.lineWidth = i % 2 ? 1.6 : 1.8;
    ctx.beginPath(); ctx.moveTo(0, y0);
    for (let x = 0; x <= w; x += 24) ctx.lineTo(x, y0 + sin(x * 0.025 + i * 0.9) * 3.8);
    ctx.stroke();
  }
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = i % 3 ? 'rgba(128,72,34,0.12)' : 'rgba(255,252,238,0.22)';
    ctx.fillRect(abs((i * 73.1 + sin(i * 1.7) * 90) % w), abs((i * 139.7 + cos(i * 2.3) * 90) % h), 2, 2);
  }
});

const makeSaltCrystalTexture = () => makeTex(512, 512, 3, 3, (ctx, w, h) => {
  const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 260);
  g.addColorStop(0, '#f4fdff'); g.addColorStop(0.55, '#dff5fa'); g.addColorStop(1, '#c4e7ef');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6;
  const r = 34, dx = r * 1.5, dy = r * sqrt(3);
  for (let row = -1; row < 10; row++) for (let col = -1; col < 12; col++) {
    const cx = col * dx, cy = row * dy + (col % 2 ? dy * 0.5 : 0);
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * PI * 2;
      const px = cx + cos(a) * r + (hash2(row * 7 + k, col * 11) - 0.5) * 4;
      const py = cy + sin(a) * r + (hash2(row * 13, col * 5 + k) - 0.5) * 4;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.stroke();
    if (hash2(row, col) > 0.55) { ctx.fillStyle = 'rgba(155,230,248,0.24)'; ctx.fill(); }
  }
});

const makeSkyTexture = () => makeTex(512, 512, 0, 0, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  [[0, '#144496'], [0.22, '#246ec4'], [0.43, '#63b4e8'], [0.56, '#b8dceb'], [0.65, '#ffe1ac'], [0.75, '#f8b272'], [0.86, '#e58d58'], [1, '#cc6e42']].forEach(([s, c]) => g.addColorStop(s, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 28; i++) {
    const cx = (i * 89) % w, cy = 170 + sin(i * 1.7) * 58, rw = 58 + (i % 5) * 32, rh = 7 + (i % 4) * 5;
    ctx.fillStyle = 'rgba(255,250,234,0.34)'; ctx.beginPath(); ctx.ellipse(cx, cy, rw, rh, 0, 0, PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,206,152,0.22)'; ctx.beginPath(); ctx.ellipse(cx + 8, cy + rh * 0.55, rw * 0.85, rh * 0.52, 0, 0, PI * 2); ctx.fill();
  }
});

const makeWaterTexture = () => makeTex(256, 256, 3, 3, (ctx, w, h) => {
  ctx.fillStyle = '#14c9c1'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 52; i++) {
    ctx.strokeStyle = i % 3 ? 'rgba(135,250,240,0.28)' : 'rgba(232,255,252,0.48)';
    ctx.lineWidth = i % 3 ? 1.6 : 2.4;
    const y = (i * 4.9) % h;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(75, y + 7, 175, y - 7, w, y); ctx.stroke();
  }
});

const makeWindRibbonTexture = () => makeTex(256, 64, 3, 0, (ctx, w, h) => {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, 'rgba(255,246,210,0)'); bg.addColorStop(0.5, 'rgba(255,232,160,0.55)'); bg.addColorStop(1, 'rgba(255,246,210,0)');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const x0 = i * 64 + 10, s = ctx.createLinearGradient(x0, 0, x0 + 48, 0);
    s.addColorStop(0, 'rgba(255,250,224,0)'); s.addColorStop(0.65, 'rgba(255,252,236,0.92)'); s.addColorStop(1, 'rgba(255,214,118,0)');
    ctx.fillStyle = s; ctx.beginPath();
    ctx.moveTo(x0, 22); ctx.lineTo(x0 + 36, 28); ctx.lineTo(x0 + 48, 32); ctx.lineTo(x0 + 36, 36); ctx.lineTo(x0, 42); ctx.lineTo(x0 + 12, 32);
    ctx.closePath(); ctx.fill();
  }
});

function createPalmTree(scale = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x865635, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22995a, roughness: 0.62, side: THREE.DoubleSide });
  let px = 0, py = 0;
  const lean = (random() - 0.5) * 0.28;
  for (let i = 0; i < 5; i++) {
    const segH = 1.65 * scale;
    const m = new THREE.Mesh(new THREE.CylinderGeometry((0.3 - i * 0.04) * scale, (0.34 - i * 0.04) * scale, segH, 7), trunkMat);
    m.position.set(px + lean * i * 0.5, py + segH * 0.5, 0); m.rotation.z = -lean * 0.4; m.castShadow = m.receiveShadow = true;
    g.add(m); px += lean * 0.72 * scale; py += segH * 0.94;
  }
  const crown = new THREE.Group(); crown.position.set(px, py, 0);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.72 * scale, 4.7 * scale, 4), leafMat);
    frond.scale.set(1, 1, 0.16); frond.position.set(cos(ang) * 1.95 * scale, 0.2 * scale, sin(ang) * 1.95 * scale);
    frond.rotation.order = 'YXZ'; frond.rotation.y = -ang + PI * 0.5; frond.rotation.x = 1.18 + (i % 2) * 0.16; frond.castShadow = true;
    crown.add(frond);
  }
  g.add(crown);
  return g;
}

function createAgave(scale = 1) {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x3b9b76, roughness: 0.68, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 2, b = new THREE.Mesh(new THREE.ConeGeometry(0.28 * scale, 1.55 * scale, 4), mat);
    b.scale.set(1, 1, 0.3); b.position.set(cos(a) * 0.42 * scale, 0.55 * scale, sin(a) * 0.42 * scale);
    b.rotation.order = 'YXZ'; b.rotation.y = -a + PI * 0.5; b.rotation.x = 0.72 + (i % 2) * 0.22;
    g.add(b);
  }
  return g;
}

function createBird(mat) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 4), mat); body.rotation.x = PI * 0.5; g.add(body);
  const wg = new THREE.BoxGeometry(1.5, 0.06, 0.42);
  const lwPivot = new THREE.Group(), rwPivot = new THREE.Group();
  const lw = new THREE.Mesh(wg, mat); lw.position.x = -0.78; lwPivot.add(lw);
  const rw = new THREE.Mesh(wg, mat); rw.position.x = 0.78; rwPivot.add(rw);
  g.add(lwPivot, rwPivot);
  return { group: g, lwPivot, rwPivot };
}

function makeRadialTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d'), g = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  for (const [s, col] of stops) g.addColorStop(s, col);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createWorldMeshes(scene) {
  const worldGroup = new THREE.Group(); scene.add(worldGroup);
  scene.fog = new THREE.FogExp2(0xebb98c, 0.0013);

  worldGroup.add(new THREE.Mesh(new THREE.SphereGeometry(520, 32, 24), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false })));

  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(19, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff9df, fog: false }));
  sunDisc.position.set(-142, 166, -320); worldGroup.add(sunDisc);
  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeRadialTex([[0, 'rgba(255,250,218,0.92)'], [0.3, 'rgba(255,224,148,0.48)'], [0.68, 'rgba(255,186,108,0.16)'], [1, 'rgba(255,178,100,0)']]),
    transparent: true, fog: false, depthWrite: false,
  }));
  sunHalo.position.copy(sunDisc.position); sunHalo.scale.set(175, 175, 1); worldGroup.add(sunHalo);

  // Terrain mesh colored by painted biome, slope & strata bands
  const geo = new THREE.PlaneGeometry(WORLD_RADIUS * 2, WORLD_RADIUS * 2, 156, 156); geo.rotateX(-PI / 2);
  const pos = geo.attributes.position, colors = new Float32Array(pos.count * 3);
  const cDune = new THREE.Color('#ebb260'), cDuneLit = new THREE.Color('#f8d587'), cTrail = new THREE.Color('#d88f4c'), cTrailTrim = new THREE.Color('#c26b34');
  const cSalt = new THREE.Color('#f1fbfe'), cSaltRim = new THREE.Color('#bfe5f0'), cOasis = new THREE.Color('#32a66a');
  const cMesa = new THREE.Color('#d46f40'), cOchre = new THREE.Color('#e59b52'), cCliff = new THREE.Color('#9c3f2c'), cStrata = new THREE.Color('#b85535');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = sampleHeight(x, z);
    pos.setY(i, h);
    const slope = hypot(sampleHeight(x + 2, z) - h, sampleHeight(x, z + 2) - h) * 0.5;
    const biome = classifyBiome(x, z);
    if (biome === 'salt') tmp.copy(cSaltRim).lerp(cSalt, 0.58 + smoothNoise(x * 0.08, z * 0.08) * 0.42);
    else if (biome === 'oasis' || biome === 'oasisEdge') tmp.copy(cDune).lerp(cOasis, (1 - smoothstep(15, 36, hypot(x - 108, z + 52))) * 0.94);
    else if (biome === 'trail') tmp.copy(cTrail).lerp(cTrailTrim, smoothstep(2.2, 5.0, getTrailDistance(x, z)));
    else if (slope > 0.68 || h > 16) {
      const band = sin(h * 0.88 + smoothNoise(x * 0.04, z * 0.04) * 1.4) * 0.5 + 0.5;
      if (band > 0.72) tmp.copy(cMesa).lerp(cOchre, (band - 0.72) * 3.2); else tmp.copy(cCliff).lerp(band > 0.42 ? cMesa : cStrata, band);
    } else if (h > 9.5) tmp.copy(cDune).lerp(cMesa, smoothstep(9.5, 16, h));
    else tmp.copy(cDune).lerp(cDuneLit, clamp(0.24 + smoothNoise(x * 0.06, z * 0.06) * 0.62 + (h - 2) * 0.04, 0, 1));
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: makeSandstoneTexture(), roughness: 0.88, metalness: 0.02 }));
  terrainMesh.receiveShadow = true; worldGroup.add(terrainMesh);

  // Turquoise Oasis water + bright shoreline foam ring
  const waterTex = makeWaterTexture();
  const oasisWater = new THREE.Mesh(new THREE.CircleGeometry(28, 36), new THREE.MeshStandardMaterial({
    map: waterTex, color: 0x26ece0, emissive: 0x109a96, emissiveIntensity: 0.25, roughness: 0.14, metalness: 0.08, transparent: true, opacity: 0.92,
  }));
  oasisWater.rotation.x = -PI / 2; oasisWater.position.set(108, WATER_LEVEL, -52); oasisWater.receiveShadow = true; worldGroup.add(oasisWater);
  const oasisFoam = new THREE.Mesh(new THREE.RingGeometry(20.5, 23.2, 40), new THREE.MeshBasicMaterial({ color: 0xeafffd, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false }));
  oasisFoam.rotation.x = -PI / 2; oasisFoam.position.set(108, WATER_LEVEL + 0.08, -52); worldGroup.add(oasisFoam);

  // Crystalline chalk-white / ice-cyan Mirage Salt Flats surface
  const saltMirror = new THREE.Mesh(new THREE.CircleGeometry(46, 40), new THREE.MeshStandardMaterial({
    map: makeSaltCrystalTexture(), color: 0xeefbff, emissive: 0x9adff0, emissiveIntensity: 0.22, roughness: 0.22, metalness: 0.08, transparent: true, opacity: 0.78,
  }));
  saltMirror.rotation.x = -PI / 2; saltMirror.position.set(-82, 1.48, -24); saltMirror.receiveShadow = true; worldGroup.add(saltMirror);

  // Carved stone trail cairns & fluttering saffron/cobalt expedition banners
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc97446, roughness: 0.84 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xefd7aa, roughness: 0.7 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x52f5e6 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xf49d2a, roughness: 0.65, side: THREE.DoubleSide });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: 0x2a76c9, roughness: 0.65, side: THREE.DoubleSide });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xb88642, roughness: 0.45, metalness: 0.2 });
  const baseGeo = new THREE.CylinderGeometry(0.45, 0.68, 0.65, 6), postGeo = new THREE.CylinderGeometry(0.28, 0.4, 2.0, 6);
  const capGeo = new THREE.OctahedronGeometry(0.32, 0), bannerGeo = new THREE.PlaneGeometry(0.85, 2.5), poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 4.4, 5);
  const wayMarkers = [], banners = [];
  let mIdx = 0;
  for (let p = 0; p < TRAIL_PATHS.length; p++) {
    const pts = TRAIL_PATHS[p];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = hypot(bx - ax, bz - az) || 1;
      const steps = max(1, floor(len / 24));
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1), side = mIdx % 2 ? -1 : 1;
        const mx = ax + (bx - ax) * t - ((bz - az) / len) * side * 4.8;
        const mz = az + (bz - az) * t + ((bx - ax) / len) * side * 4.8;
        const my = sampleHeight(mx, mz);
        if (mz > 118 && hypot(mx, mz - 127) < 10.5) { mIdx++; continue; }
        if (p === 6 && mz < -40 && mz > -86) { mIdx++; continue; }
        const base = new THREE.Mesh(baseGeo, trimMat); base.position.set(mx, my + 0.3, mz); base.castShadow = true; worldGroup.add(base);
        const post = new THREE.Mesh(postGeo, stoneMat); post.position.set(mx, my + 1.45, mz); post.castShadow = true; worldGroup.add(post);
        const cap = new THREE.Mesh(capGeo, glowMat); cap.position.set(mx, my + 2.75, mz); worldGroup.add(cap); wayMarkers.push(cap);
        if (mIdx % 2 === 0 || p === 0 || p === 6) {
          const pole = new THREE.Mesh(poleGeo, poleMat); pole.position.set(mx, my + 2.2, mz); worldGroup.add(pole);
          const cloth = new THREE.Mesh(bannerGeo, mIdx % 4 < 2 ? saffronMat : cobaltMat);
          cloth.position.set(mx + 0.45, my + 3.15, mz); cloth.rotation.y = atan2(bx - ax, bz - az) + PI * 0.5;
          worldGroup.add(cloth); banners.push({ mesh: cloth, baseRotY: cloth.rotation.y, phase: mIdx * 0.9 });
        }
        mIdx++;
      }
    }
  }

  // Painted sandstone boulders safely off-trail
  const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xc86b3e, roughness: 0.9, flatShading: true }), 110);
  rockInst.castShadow = rockInst.receiveShadow = true;
  const dummy = new THREE.Object3D(); let placed = 0;
  for (let i = 0; i < 420 && placed < 110; i++) {
    const ang = hash2(i, 3.1) * PI * 2, rad = 22 + hash2(i, 9.7) * 185;
    const rx = cos(ang) * rad, rz = sin(ang) * rad;
    if (getTrailDistance(rx, rz) < 10) continue;
    const b = classifyBiome(rx, rz); if (b === 'salt' || b === 'oasis') continue;
    if (LANDMARKS.some(lm => hypot(rx - lm.x, rz - lm.z) < 22)) continue;
    const ry = sampleHeight(rx, rz);
    if (hypot(sampleHeight(rx + 3, rz) - ry, sampleHeight(rx, rz + 3) - ry) > 1.35 || ry > 17) continue;
    const sy = 1.2 + hash2(i, 5.2) * 5.2;
    dummy.position.set(rx, ry + sy * 0.12, rz);
    dummy.scale.set(1.6 + hash2(i, 1.3) * 4.2, sy, 1.6 + hash2(i, 8.4) * 3.8);
    dummy.rotation.set(hash2(i, 2) * 0.4, hash2(i, 4) * PI, hash2(i, 6) * 0.3);
    dummy.updateMatrix(); rockInst.setMatrixAt(placed++, dummy.matrix);
  }
  rockInst.count = placed; worldGroup.add(rockInst);

  // Date palms, agave clusters & reeds ringing the Oasis pool
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x3ea868, roughness: 0.72 });
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * PI * 2 + (hash2(i, 7) - 0.5) * 0.2, rad = 21 + (i % 3) * 5.4;
    const px = 108 + cos(ang) * rad, pz = -52 + sin(ang) * rad, py = sampleHeight(px, pz);
    if (py < 0.7 || py > 10) continue;
    const palm = createPalmTree(0.9 + (i % 4) * 0.22); palm.position.set(px, py - 0.2, pz); palm.rotation.y = hash2(i, 11) * PI * 2; worldGroup.add(palm);
    const agave = createAgave(0.85 + (i % 3) * 0.2); agave.position.set(px + cos(ang + 0.5) * 2.4, py - 0.1, pz + sin(ang + 0.5) * 2.4); worldGroup.add(agave);
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2, rx = 108 + cos(a) * 21.2, rz = -52 + sin(a) * 21.2, ry = max(WATER_LEVEL - 0.1, sampleHeight(rx, rz));
    for (let k = 0; k < 3; k++) {
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 2.1 + (k % 2) * 0.7, 5), reedMat);
      reed.position.set(rx + (k - 1) * 0.55, ry + 0.9, rz + ((i + k) % 2 - 0.5) * 0.5); reed.rotation.z = (k - 1) * 0.16; worldGroup.add(reed);
    }
  }

  // Visible 3D amber-gold & ivory Tailwind Corridor ribbon streams
  const ribbonTex = makeWindRibbonTexture(), ribbonMeshes = [];
  for (let i = 0; i < WIND_CORRIDORS.length; i++) {
    const wc = WIND_CORRIDORS[i];
    for (const lane of [-1, 1]) {
      const pts = wc.points.map(([x, z], idx) => new THREE.Vector3(x + lane * 2.6, sampleHeight(x, z) + (lane < 0 ? 2.6 : 3.9) + (idx === 1 ? 0.8 : 0), z));
      const texClone = ribbonTex.clone(); texClone.needsUpdate = true;
      const ribbon = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 34, lane < 0 ? 0.42 : 0.28, 6, false), new THREE.MeshBasicMaterial({
        map: texClone, color: lane < 0 ? wc.color : 0xfff8e4, transparent: true, opacity: lane < 0 ? 0.58 : 0.46, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      worldGroup.add(ribbon);
      ribbonMeshes.push({ mesh: ribbon, tex: texClone, speed: 0.42 + i * 0.08 + (lane > 0 ? 0.16 : 0), phase: i * 1.4 + lane });
    }
  }

  // Stylized cloud bands circling the canyon
  const cloudGroup = new THREE.Group(), cloudMat = new THREE.MeshBasicMaterial({ color: 0xfff4df, transparent: true, opacity: 0.72, fog: false });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * PI * 2, dist = 215 + (i % 3) * 55, cg = new THREE.Group(), puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(14 + (p % 2) * 8, 10, 8), cloudMat);
      m.scale.set(1.9, 0.4, 1.0); m.position.set((p - puffs * 0.5) * 16, (p % 2) * 3.0, (p % 3) * 3.0); cg.add(m);
    }
    cg.position.set(cos(ang) * dist, 108 + (i % 4) * 14, sin(ang) * dist); cg.lookAt(0, 108, 0); cloudGroup.add(cg);
  }
  worldGroup.add(cloudGroup);

  // 8 soaring desert kites/birds circling high on thermals
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x3b2c26, side: THREE.DoubleSide }), birds = [];
  for (let i = 0; i < 8; i++) {
    const b = createBird(birdMat); worldGroup.add(b.group);
    birds.push({ ...b, orbitR: 38 + (i % 4) * 18, baseY: 42 + (i % 3) * 11, cx: i < 4 ? -12 : 18, cz: i < 4 ? 18 : -46, speed: 0.22 + (i % 3) * 0.06, phase: (i / 8) * PI * 2 });
  }

  // Soft golden sun motes
  const motePos = new Float32Array(600);
  for (let i = 0; i < 200; i++) { motePos[i * 3] = (random() - 0.5) * 320; motePos[i * 3 + 1] = 4 + random() * 28; motePos[i * 3 + 2] = (random() - 0.5) * 320; }
  const moteGeo = new THREE.BufferGeometry(); moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    map: makeRadialTex([[0, 'rgba(255,246,200,0.95)'], [1, 'rgba(255,232,168,0)']]), color: 0xffeaa8, size: 1.5, transparent: true, opacity: 0.65, depthWrite: false,
  }));
  worldGroup.add(motes);

  const worldRig = { worldGroup, terrainMesh, waterTex, oasisFoam, cloudGroup, ribbonMeshes, wayMarkers, banners, birds, motes, update(_dt, time) { updateDesertWorld(worldRig, time); } };
  return worldRig;
}

export function updateDesertWorld(worldRig, time) {
  if (!worldRig) return;
  if (worldRig.waterTex) { worldRig.waterTex.offset.x = time * 0.04; worldRig.waterTex.offset.y = time * 0.025; }
  if (worldRig.oasisFoam) {
    const s = 1 + 0.03 * sin(time * 2.0);
    worldRig.oasisFoam.scale.set(s, s, 1); worldRig.oasisFoam.material.opacity = 0.44 + 0.16 * sin(time * 2.0);
  }
  if (worldRig.cloudGroup) worldRig.cloudGroup.rotation.y = time * 0.008;
  if (worldRig.ribbonMeshes) {
    for (const r of worldRig.ribbonMeshes) { r.tex.offset.x = -time * r.speed; r.mesh.material.opacity = 0.36 + 0.22 * sin(time * 2.1 + r.phase); }
  }
  if (worldRig.wayMarkers) for (let i = 0; i < worldRig.wayMarkers.length; i++) worldRig.wayMarkers[i].rotation.y = time * 1.4 + i;
  if (worldRig.banners) for (const b of worldRig.banners) { b.mesh.rotation.y = b.baseRotY + sin(time * 3.8 + b.phase) * 0.18; b.mesh.rotation.z = sin(time * 4.4 + b.phase) * 0.08; }
  if (worldRig.birds) for (const b of worldRig.birds) {
    const ang = time * b.speed + b.phase;
    b.group.position.set(b.cx + cos(ang) * b.orbitR, b.baseY + sin(ang * 2) * 2.2, b.cz + sin(ang) * b.orbitR * 0.78);
    b.group.rotation.y = atan2(-sin(ang) * b.orbitR, cos(ang) * b.orbitR * 0.78);
    b.group.rotation.z = -0.22;
    const flap = sin(time * 3.6 + b.phase * 3) * 0.24 + 0.1;
    b.lwPivot.rotation.z = flap; b.rwPivot.rotation.z = -flap;
  }
  if (worldRig.motes) worldRig.motes.rotation.y = time * 0.015;
}
