// Procedural desert terrain, biomes, trails, sky, and wind ribbons.
export function getTerrainHeight(x, z) {
  return sampleHeight(x, z);
}
export function getBiomeAt(x, z) {
  return classifyBiome(x, z);
}
export function buildDesertWorld(scene) {
  return createWorldMeshes(scene);
}

import * as THREE from 'three';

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
  [
    [0, 140], [4, 114], [1, 86], [0, 54],
    [-8, 22], [-28, -4], [-58, -18], [-82, -26],
  ],
  [
    [-82, -26], [-64, -58], [-32, -88], [0, -112],
  ],
  [
    [0, 54], [26, 26], [62, -6], [94, -34], [118, -56],
  ],
  [
    [118, -56], [84, -84], [42, -104], [0, -112],
  ],
  [
    [0, 54], [-34, 62], [-78, 60], [-124, 56],
  ],
  [
    [-124, 56], [-116, 18], [-98, -8], [-82, -26],
  ],
  [
    [0, 54], [4, 12], [-2, -32], [2, -74], [0, -112],
  ],
];

export const WIND_CORRIDORS = [
  { points: [[-68, -22], [-44, -56], [-12, -96]], color: 0x62f2ff },
  { points: [[16, 36], [52, -4], [96, -42]], color: 0xffe07a },
  { points: [[-18, 56], [-66, 58], [-108, 55]], color: 0x7ef7d6 },
  { points: [[4, 18], [0, -28], [0, -86]], color: 0x9cf0ff },
];

export const CAIRNS = [
  { id: 'c1', x: 34, z: 96, name: 'Sun-dial Ridge' },
  { id: 'c2', x: -46, z: 18, name: 'Windbreak Dune' },
  { id: 'c3', x: 66, z: 40, name: 'Amber Archway' },
  { id: 'c4', x: -42, z: -84, name: 'Salt Mirror Spur' },
  { id: 'c5', x: 86, z: -92, name: 'Palm Crest' },
  { id: 'c6', x: -96, z: 12, name: 'Redrock Shelf' },
];

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z, oct = 3) {
  let v = 0;
  let a = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    v += a * smoothNoise(x * f, z * f);
    f *= 2.02;
    a *= 0.48;
  }
  return v;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz || 1;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / lenSq, 0, 1);
  const cx = ax + dx * t;
  const cz = az + dz * t;
  return Math.hypot(px - cx, pz - cz);
}

export function getTrailDistance(x, z) {
  let best = 9999;
  for (let p = 0; p < TRAIL_PATHS.length; p++) {
    const pts = TRAIL_PATHS[p];
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distToSegment(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

function mesaPlateau(x, z, cx, cz, rx, rz, h, rot = 0) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const dx = x - cx;
  const dz = z - cz;
  const lx = (dx * c - dz * s) / rx;
  const lz = (dx * s + dz * c) / rz;
  const warp = 0.14 * Math.sin(Math.atan2(lz, lx) * 5 + cx * 0.1);
  const d = Math.hypot(lx, lz) + warp;
  if (d > 1.35) return 0;
  const t = 1 - smoothstep(0.62, 1.24, d);
  const stepped = Math.floor(t * 3) * 0.04 + t * 0.96;
  return stepped * h;
}

function sampleHeight(x, z) {
  const r = Math.hypot(x, z);

  // Base undulating golden sand dunes
  const dune1 = Math.pow(Math.abs(Math.sin(x * 0.028 + z * 0.014 + fbm(x * 0.012, z * 0.012, 2) * 2.2)), 1.35) * 7.5;
  const dune2 = smoothNoise(x * 0.036 + 11, z * 0.032 - 5) * 4.2;
  let h = 2.0 + dune1 + dune2;

  // Starting scenic sandstone overlook ridge south of Twin Monolith Gate
  const ridgeMask = smoothstep(52, 11, Math.hypot((x - 2) * 0.72, z - 130));
  h = h * (1 - ridgeMask) + (15.5 + Math.sin(x * 0.09) * 0.9) * ridgeMask;

  // Secondary western ridge framing the cover shot
  h += mesaPlateau(x, z, -52, 108, 28, 22, 24, 0.35);
  // Flanking dramatic painted canyon mesas framing the horizon without blocking sightlines
  h += mesaPlateau(x, z, -64, 58, 22, 18, 28, -0.2);
  h += mesaPlateau(x, z, 58, 66, 26, 20, 26, 0.4);
  h += mesaPlateau(x, z, 64, 116, 30, 22, 29, -0.3);
  h += mesaPlateau(x, z, 152, -74, 34, 28, 34, 0.25);
  h += mesaPlateau(x, z, 158, 12, 28, 34, 30, -0.15);
  h += mesaPlateau(x, z, -162, 16, 30, 34, 36, 0.1);
  h += mesaPlateau(x, z, -148, -94, 38, 28, 35, -0.4);
  h += mesaPlateau(x, z, 68, -158, 42, 26, 38, 0.18);
  h += mesaPlateau(x, z, -68, -156, 38, 26, 34, -0.22);

  // Shimmering flat Salt Flats around Solar Tower
  const saltDist = Math.hypot((x + 82) * 0.92, (z + 24) * 1.05);
  const saltFlat = 1 - smoothstep(46, 86, saltDist);
  h = h * (1 - saltFlat) + 1.35 * saltFlat;

  // Central valley gentle flatness for crisp sightlines through Twin Gate to Astrolabe
  const corridorFlat = 1 - smoothstep(20, 44, Math.abs(x));
  const corridorZ = smoothstep(-140, -100, z) * (1 - smoothstep(70, 102, z));
  const cMask = corridorFlat * corridorZ * 0.72;
  h = h * (1 - cMask) + 2.6 * cMask;

  // Oasis pool basin around Hanging Oasis Gardens
  const oasisDist = Math.hypot(x - 108, z + 52);
  const oasisPool = 1 - smoothstep(14, 30, oasisDist);
  h = h * (1 - oasisPool) + (-1.35) * oasisPool;
  // Elevated oasis spring bluff just behind the pool
  const bluff = mesaPlateau(x, z, 134, -66, 26, 22, 15, 0.2);
  h += bluff;

  // Echo Amphitheater carved flat sandy arena rimmed on the west
  const echoDist = Math.hypot(x + 124, z - 56);
  const echoArena = 1 - smoothstep(18, 34, echoDist);
  h = h * (1 - echoArena) + 2.8 * echoArena;

  // Mirage Astrolabe sunken dial plinth plateau
  const astroDist = Math.hypot(x, z + 112);
  const astroMask = 1 - smoothstep(24, 46, astroDist);
  h = h * (1 - astroMask) + 3.6 * astroMask;

  // Smooth the Meridian Trail roadbed slightly
  const td = getTrailDistance(x, z);
  const trailSmooth = 1 - smoothstep(3.2, 8.5, td);
  if (trailSmooth > 0.01 && r < 240) {
    const avg = (
      h +
      Math.max(1.5, 2.2 + 0.01 * Math.max(0, z - 40))
    ) * 0.5;
    h = h * (1 - trailSmooth * 0.25) + avg * (trailSmooth * 0.25);
  }

  // Dramatic outer redrock canyon rim enclosing the world horizon
  const rimStart = 205;
  if (r > rimStart) {
    const t = smoothstep(rimStart, WORLD_RADIUS - 12, r);
    const angle = Math.atan2(z, x);
    const peaks = 0.72 + 0.48 * Math.abs(Math.sin(angle * 7 + 0.5)) + 0.3 * fbm(x * 0.025, z * 0.025, 2);
    const stepped = Math.floor(t * 5) * 0.14 + t * 0.86;
    h += stepped * 56 * peaks;
  }

  return h;
}

function classifyBiome(x, z) {
  const h = sampleHeight(x, z);
  const oasisDist = Math.hypot(x - 108, z + 52);
  if (oasisDist < 23 && h < 1.35) return 'oasis';
  if (oasisDist < 36) return 'oasisEdge';
  const saltDist = Math.hypot((x + 82) * 0.92, (z + 24) * 1.05);
  if (saltDist < 54 && h < 2.3) return 'salt';
  if (getTrailDistance(x, z) < 5.0 && h < 19) return 'trail';
  if (h > 20) return 'cliff';
  if (h > 11.5) return 'mesa';
  return 'dune';
}

export function getTerrainNormal(x, z) {
  const e = 1.4;
  const hL = sampleHeight(x - e, z);
  const hR = sampleHeight(x + e, z);
  const hD = sampleHeight(x, z - e);
  const hU = sampleHeight(x, z + e);
  return new THREE.Vector3(hL - hR, 2 * e, hD - hU).normalize();
}

function makeSandstoneTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e9d6bb';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal sedimentary strata + sand ripples
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.08) * 10 + Math.sin(y * 0.31) * 5;
    const tone = Math.round(226 + wave);
    ctx.fillStyle = `rgb(${tone}, ${Math.round(tone * 0.93)}, ${Math.round(tone * 0.84)})`;
    ctx.fillRect(0, y, 512, 2);
  }
  ctx.strokeStyle = 'rgba(130, 88, 52, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 64; i++) {
    ctx.beginPath();
    const y0 = i * 8;
    ctx.moveTo(0, y0);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y0 + Math.sin(x * 0.03 + i) * 3.5);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 2400; i++) {
    const rx = Math.random() * 512;
    const ry = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,250,235,0.16)' : 'rgba(110,65,30,0.12)';
    ctx.fillRect(rx, ry, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#1049a8');
  g.addColorStop(0.28, '#2877d4');
  g.addColorStop(0.50, '#72c2ee');
  g.addColorStop(0.64, '#ffe1b0');
  g.addColorStop(0.75, '#f6b375');
  g.addColorStop(1.0, '#d98452');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Painted stylized desert cloud ribbons
  for (let i = 0; i < 22; i++) {
    const cx = (i * 97) % 512;
    const cy = 175 + Math.sin(i * 1.9) * 52;
    const rw = 55 + (i % 5) * 28;
    const rh = 9 + (i % 4) * 5;
    ctx.fillStyle = 'rgba(255, 248, 232, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 225, 190, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + rh * 0.45, rw * 0.9, rh * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWaterTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#18b8b2';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    ctx.strokeStyle = 'rgba(205, 255, 250, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const y = (i * 5.3) % 256;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 6, 170, y - 6, 256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPalmTree(scale = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7d5133, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1d8a55, roughness: 0.65, side: THREE.DoubleSide });
  const segs = 5;
  let px = 0;
  let py = 0;
  const lean = (Math.random() - 0.5) * 0.28;
  for (let i = 0; i < segs; i++) {
    const segH = 1.65 * scale;
    const r0 = (0.34 - i * 0.04) * scale;
    const r1 = (0.3 - i * 0.04) * scale;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, segH, 7), trunkMat);
    m.position.set(px + lean * i * 0.5, py + segH * 0.5, 0);
    m.rotation.z = -lean * 0.4;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    px += lean * 0.72 * scale;
    py += segH * 0.94;
  }
  const crown = new THREE.Group();
  crown.position.set(px, py, 0);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.68 * scale, 4.6 * scale, 4), leafMat);
    frond.scale.set(1, 1, 0.16);
    frond.position.set(Math.cos(ang) * 1.9 * scale, 0.2 * scale, Math.sin(ang) * 1.9 * scale);
    frond.rotation.order = 'YXZ';
    frond.rotation.y = -ang + Math.PI * 0.5;
    frond.rotation.x = 1.18 + (i % 2) * 0.16;
    frond.castShadow = true;
    crown.add(frond);
  }
  g.add(crown);
  return g;
}

function createWorldMeshes(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Sky dome with stylized painted horizon
  const skyGeo = new THREE.SphereGeometry(520, 32, 24);
  const skyMat = new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  worldGroup.add(skyDome);

  // Crisp glowing sun disc + smooth radial glow sprite positioned upper-left of northern horizon
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(18, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false })
  );
  sunDisc.position.set(-145, 168, -320);
  worldGroup.add(sunDisc);
  const sunGlowCanvas = document.createElement('canvas');
  sunGlowCanvas.width = 128;
  sunGlowCanvas.height = 128;
  const sgCtx = sunGlowCanvas.getContext('2d');
  const sgGrad = sgCtx.createRadialGradient(64, 64, 10, 64, 64, 64);
  sgGrad.addColorStop(0, 'rgba(255, 248, 210, 0.85)');
  sgGrad.addColorStop(0.35, 'rgba(255, 224, 148, 0.42)');
  sgGrad.addColorStop(0.7, 'rgba(255, 198, 110, 0.14)');
  sgGrad.addColorStop(1, 'rgba(255, 198, 110, 0)');
  sgCtx.fillStyle = sgGrad;
  sgCtx.fillRect(0, 0, 128, 128);
  const sunGlowTex = new THREE.CanvasTexture(sunGlowCanvas);
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: sunGlowTex, transparent: true, fog: false, depthWrite: false })
  );
  sunHalo.position.copy(sunDisc.position);
  sunHalo.scale.set(145, 145, 1);
  worldGroup.add(sunHalo);

  // High-detail terrain mesh colored by biome & slope for painterly contrast
  const size = WORLD_RADIUS * 2;
  const segs = 156;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cDune = new THREE.Color('#e8b263');
  const cDuneLit = new THREE.Color('#f4cc7e');
  const cTrail = new THREE.Color('#d2894a');
  const cTrailTrim = new THREE.Color('#c06b34');
  const cSalt = new THREE.Color('#e8f4f7');
  const cSaltRim = new THREE.Color('#c8e4ea');
  const cOasis = new THREE.Color('#3ca367');
  const cMesa = new THREE.Color('#cc6c42');
  const cCliff = new THREE.Color('#9e402c');
  const cStrata = new THREE.Color('#b85535');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = sampleHeight(x, z);
    pos.setY(i, h);

    const hR = sampleHeight(x + 2, z);
    const hU = sampleHeight(x, z + 2);
    const slope = Math.hypot(hR - h, hU - h) * 0.5;
    const biome = classifyBiome(x, z);

    if (biome === 'salt') {
      const sheen = smoothNoise(x * 0.08, z * 0.08);
      tmp.copy(cSaltRim).lerp(cSalt, 0.55 + sheen * 0.45);
    } else if (biome === 'oasis' || biome === 'oasisEdge') {
      const t = 1 - smoothstep(16, 36, Math.hypot(x - 108, z + 52));
      tmp.copy(cDune).lerp(cOasis, t * 0.92);
    } else if (biome === 'trail') {
      const td = getTrailDistance(x, z);
      tmp.copy(cTrail).lerp(cTrailTrim, smoothstep(2.2, 5.0, td));
    } else if (slope > 0.72 || h > 16) {
      const band = Math.sin(h * 0.95) * 0.5 + 0.5;
      tmp.copy(cCliff).lerp(band > 0.5 ? cMesa : cStrata, band);
    } else if (h > 9.5) {
      const t = smoothstep(9.5, 16, h);
      tmp.copy(cDune).lerp(cMesa, t);
    } else {
      const sunRip = smoothNoise(x * 0.06, z * 0.06);
      tmp.copy(cDune).lerp(cDuneLit, clamp(0.2 + sunRip * 0.65 + (h - 2) * 0.04, 0, 1));
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: makeSandstoneTexture(),
    roughness: 0.9,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  worldGroup.add(terrainMesh);

  // Shimmering turquoise Oasis Lake
  const waterTex = makeWaterTexture();
  const oasisWater = new THREE.Mesh(
    new THREE.CircleGeometry(28, 36),
    new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x26dfd3,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.9,
    })
  );
  oasisWater.rotation.x = -Math.PI / 2;
  oasisWater.position.set(108, WATER_LEVEL, -52);
  oasisWater.receiveShadow = true;
  worldGroup.add(oasisWater);

  // Glossy salt-flat mirror patches for crisp horizon reflections
  const saltPoolMat = new THREE.MeshStandardMaterial({
    color: 0xdff6fc,
    roughness: 0.12,
    metalness: 0.45,
    transparent: true,
    opacity: 0.52,
  });
  const saltMirror = new THREE.Mesh(new THREE.CircleGeometry(44, 36), saltPoolMat);
  saltMirror.rotation.x = -Math.PI / 2;
  saltMirror.position.set(-82, 1.48, -24);
  saltMirror.receiveShadow = true;
  worldGroup.add(saltMirror);

  // Subtle painted stone route markers / wayfinder bollards lining the Meridian Trail
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xb95f39, roughness: 0.8 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x4bf0dc });
  const bollardGeo = new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6);
  const capGeo = new THREE.OctahedronGeometry(0.32, 0);
  const wayMarkers = [];
  for (let p = 0; p < TRAIL_PATHS.length; p++) {
    const pts = TRAIL_PATHS[p];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const steps = Math.max(1, Math.floor(Math.hypot(bx - ax, bz - az) / 26));
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        const mx = ax + (bx - ax) * t + (s % 2 === 0 ? 4.4 : -4.4);
        const mz = az + (bz - az) * t;
        const my = sampleHeight(mx, mz);
        const post = new THREE.Mesh(bollardGeo, bollardMat);
        post.position.set(mx, my + 1.0, mz);
        post.castShadow = true;
        worldGroup.add(post);
        const cap = new THREE.Mesh(capGeo, glowMat);
        cap.position.set(mx, my + 2.35, mz);
        worldGroup.add(cap);
        wayMarkers.push(cap);
      }
    }
  }

  // Painted sandstone rock spires & boulders scattered safely off-trail
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xc2653b, roughness: 0.92, flatShading: true });
  const rockCount = 110;
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let i = 0; i < 420 && placed < rockCount; i++) {
    const ang = hash2(i, 3.1) * Math.PI * 2;
    const rad = 22 + hash2(i, 9.7) * 185;
    const rx = Math.cos(ang) * rad;
    const rz = Math.sin(ang) * rad;
    if (getTrailDistance(rx, rz) < 10) continue;
    const b = classifyBiome(rx, rz);
    if (b === 'salt' || b === 'oasis') continue;
    const nearLM = LANDMARKS.some(lm => Math.hypot(rx - lm.x, rz - lm.z) < 22);
    if (nearLM) continue;
    const ry = sampleHeight(rx, rz);
    // Reject steep cliff slopes so rocks never look perched or floating
    const slopeCheck = Math.hypot(sampleHeight(rx + 3, rz) - ry, sampleHeight(rx, rz + 3) - ry);
    if (slopeCheck > 1.35 || ry > 17) continue;
    const sx = 1.6 + hash2(i, 1.3) * 4.2;
    const sy = 1.2 + hash2(i, 5.2) * 5.2;
    const sz = 1.6 + hash2(i, 8.4) * 3.8;
    dummy.position.set(rx, ry + sy * 0.12, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(hash2(i, 2) * 0.4, hash2(i, 4) * Math.PI, hash2(i, 6) * 0.3);
    dummy.updateMatrix();
    rockInst.setMatrixAt(placed++, dummy.matrix);
  }
  rockInst.count = placed;
  worldGroup.add(rockInst);

  // Lush desert palm trees ringing the Hanging Oasis Gardens pool
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + (hash2(i, 7) - 0.5) * 0.2;
    const rad = 21 + (i % 3) * 5.5;
    const px = 108 + Math.cos(ang) * rad;
    const pz = -52 + Math.sin(ang) * rad;
    const py = sampleHeight(px, pz);
    if (py < 0.7 || py > 10) continue;
    const palm = createPalmTree(0.9 + (i % 4) * 0.22);
    palm.position.set(px, py - 0.2, pz);
    palm.rotation.y = hash2(i, 11) * Math.PI * 2;
    worldGroup.add(palm);
  }

  // Wind-corridor flowing silk ribbons that accelerate the Sand-Skimmer & pull sightlines
  const ribbonMeshes = [];
  for (let i = 0; i < WIND_CORRIDORS.length; i++) {
    const wc = WIND_CORRIDORS[i];
    const pts = wc.points.map(([x, z]) => new THREE.Vector3(x, sampleHeight(x, z) + 5.8, z));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.42, 6, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: wc.color,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const ribbon = new THREE.Mesh(tubeGeo, tubeMat);
    worldGroup.add(ribbon);
    ribbonMeshes.push({ mesh: ribbon, curve, speed: 0.5 + i * 0.12 });
  }

  // Stylized floating cloud bands circling above the canyon
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xfff8ea, transparent: true, opacity: 0.72, fog: false });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const dist = 215 + (i % 3) * 55;
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(14 + (p % 2) * 8, 10, 8), cloudMat);
      m.scale.set(1.8, 0.42, 1.0);
      m.position.set((p - puffs * 0.5) * 16, (p % 2) * 3.2, (p % 3) * 3.0);
      cg.add(m);
    }
    cg.position.set(Math.cos(ang) * dist, 105 + (i % 4) * 14, Math.sin(ang) * dist);
    cg.lookAt(0, 105, 0);
    cloudGroup.add(cg);
  }
  worldGroup.add(cloudGroup);

  // Ambient floating soft golden sun motes (radial puff texture, never hard squares)
  const moteC = document.createElement('canvas');
  moteC.width = 32;
  moteC.height = 32;
  const mc = moteC.getContext('2d');
  const mg = mc.createRadialGradient(16, 16, 1, 16, 16, 16);
  mg.addColorStop(0, 'rgba(255, 244, 196, 0.95)');
  mg.addColorStop(1, 'rgba(255, 232, 168, 0)');
  mc.fillStyle = mg;
  mc.fillRect(0, 0, 32, 32);
  const moteTex = new THREE.CanvasTexture(moteC);
  const moteCount = 200;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 320;
    motePos[i * 3 + 1] = 4 + Math.random() * 28;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 320;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ map: moteTex, color: 0xffe8a8, size: 1.5, transparent: true, opacity: 0.65, depthWrite: false })
  );
  worldGroup.add(motes);

  return {
    worldGroup,
    terrainMesh,
    waterTex,
    cloudGroup,
    ribbonMeshes,
    wayMarkers,
    motes,
    update(dt, time) {
      waterTex.offset.x += dt * 0.04;
      waterTex.offset.y += dt * 0.025;
      cloudGroup.rotation.y += dt * 0.008;
      for (let i = 0; i < ribbonMeshes.length; i++) {
        ribbonMeshes[i].mesh.material.opacity = 0.2 + 0.16 * Math.sin(time * 2.2 + i * 1.7);
      }
      for (let i = 0; i < wayMarkers.length; i++) {
        wayMarkers[i].rotation.y = time * 1.4 + i;
      }
      motes.rotation.y = time * 0.015;
    },
  };
}
