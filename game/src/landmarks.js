// Five monumental studio-grade desert landmarks, cairns, and triangulation beams.
import * as THREE from 'three';
import { LANDMARKS, CAIRNS, getTerrainHeight } from './terrain.js';

export function buildAllLandmarks(scene) { return createLandmarkSet(scene); }
export function updateLandmarks(rig, time, completedIds) { return animateLandmarks(rig, time, completedIds); }
export function getLandmarkById(id) { return LANDMARKS.find(l => l.id === id) || null; }

const { sin, cos, PI } = Math;

// Moderate metalness + subtle warm emissive bounce keeps brass/copper luminous without an envMap.
const makeMat = (color, roughness = 0.72, metalness = 0.1, emissive = 0, emissiveIntensity = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });

function mk(parent, geo, mat, x = 0, y = 0, z = 0, cs = false, rs = false) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cs; m.receiveShadow = rs;
  parent.add(m);
  return m;
}

function addBeam(parent, from, to, color, radius = 0.22, opacity = 0.42) {
  const dir = new THREE.Vector3().subVectors(to, from);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.55, radius, dir.length(), 6, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.copy(from).addScaledVector(dir, 0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(beam);
  return beam;
}

function buildTwinMonolithGate(x, z, y) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const stoneMat = makeMat(0xcf6a3e, 0.82, 0.04, 0x3b1a0c, 0.08);
  const plinthMat = makeMat(0xebd2a6, 0.68, 0.06, 0x422a14, 0.08);
  const brassMat = makeMat(0xf4be52, 0.3, 0.34, 0x6b450c, 0.22);
  const runeMat = makeMat(0x46f5e4, 0.18, 0.08, 0x22d6c4, 1.4);

  mk(g, new THREE.BoxGeometry(30, 1.5, 17), stoneMat, 0, -0.35, 0, false, true);
  mk(g, new THREE.BoxGeometry(11.5, 0.25, 17.6), plinthMat, 0, 0.42, 0, false, true);

  const banners = [];
  for (const side of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(side * 12.2, 0, 0); p.rotation.z = side * 0.15;
    mk(p, new THREE.BoxGeometry(8.2, 2.2, 8.2), plinthMat, 0, 1.1, 0, true, true);
    mk(p, new THREE.BoxGeometry(6.8, 3.6, 6.8), stoneMat, 0, 4.0, 0, true, true);
    const shaft = mk(p, new THREE.CylinderGeometry(2.1, 3.25, 34, 4), stoneMat, 0, 21.5, 0, true, true);
    shaft.rotation.y = PI * 0.25;

    for (const fz of [1, -1]) {
      const strip = mk(p, new THREE.BoxGeometry(0.46, 26, 0.28), runeMat, 0, 20.5, fz * 2.15);
      strip.rotation.x = fz * 0.032;
    }
    for (let h = 9.5; h <= 31.5; h += 7.2) {
      const bw = 5.3 - h * 0.05;
      mk(p, new THREE.BoxGeometry(bw, 0.95, bw), brassMat, 0, h, 0);
      mk(p, new THREE.BoxGeometry(1.15, 2.8, 0.32), runeMat, 0, h + 2.6, 2.48 - h * 0.032);
    }
    const cap = mk(p, new THREE.ConeGeometry(2.95, 6.8, 4), brassMat, 0, 41.2, 0, true);
    cap.rotation.y = PI * 0.25;

    mk(p, new THREE.BoxGeometry(3.6, 0.35, 0.35), brassMat, -side * 3.1, 24.5, 0.35);
    const bMat = new THREE.MeshStandardMaterial({
      color: side < 0 ? 0x2674cc : 0xf4a428, emissive: side < 0 ? 0x103360 : 0x5c3608,
      emissiveIntensity: 0.2, roughness: 0.66, side: THREE.DoubleSide,
    });
    banners.push(mk(p, new THREE.PlaneGeometry(2.6, 13.5), bMat, -side * 3.3, 17.6, 0.35));
    g.add(p);

    const spur = mk(g, new THREE.BoxGeometry(5.6, 1.3, 1.8), plinthMat, side * 6.4, 32.2, 0);
    spur.rotation.z = side * 0.14;
    mk(g, new THREE.CylinderGeometry(1.15, 0.85, 3.2, 6), plinthMat, side * 8.4, 1.6, 6.4, true);
    mk(g, new THREE.OctahedronGeometry(1.0, 0), makeMat(0xffcf5c, 0.18, 0, 0xff8a1a, 1.9), side * 8.4, 3.9, 6.4);
  }
  const crestRing = mk(g, new THREE.TorusGeometry(4.6, 0.42, 10, 32), runeMat, 0, 32.2, 0);
  return { group: g, animated: crestRing, banners, beaconOrigin: new THREE.Vector3(x, y + 32.2, z) };
}

function makeMirrorTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#1e5b9c'); g.addColorStop(0.32, '#4ba2e0'); g.addColorStop(0.54, '#fff2be');
  g.addColorStop(0.72, '#3a86c8'); g.addColorStop(1, '#184276');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  ctx.save(); ctx.translate(128, 128); ctx.rotate(-0.62);
  const sg = ctx.createLinearGradient(-44, 0, 44, 0);
  sg.addColorStop(0, 'rgba(255,250,218,0)'); sg.addColorStop(0.5, 'rgba(255,248,200,0.48)'); sg.addColorStop(1, 'rgba(255,250,218,0)');
  ctx.fillStyle = sg; ctx.fillRect(-44, -220, 88, 440); ctx.restore();
  ctx.strokeStyle = 'rgba(255,248,220,0.45)'; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    const p = i * 64;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.stroke();
  }
  ctx.strokeStyle = '#e8b954'; ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(128, 0); ctx.lineTo(128, 256); ctx.moveTo(0, 128); ctx.lineTo(256, 128); ctx.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSolarTower(x, z, y) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const plinthMat = makeMat(0xf4ead4, 0.68, 0.06, 0x3f3220, 0.08);
  const shaftMat = makeMat(0xe6955a, 0.66, 0.1, 0x5c2e10, 0.18);
  const copperMat = makeMat(0xe89c4c, 0.32, 0.34, 0x6e3a12, 0.24);
  const brassMat = makeMat(0xf7cb5e, 0.26, 0.36, 0x7a5210, 0.26);
  const mTex = makeMirrorTexture();
  const mirrorMat = new THREE.MeshStandardMaterial({
    map: mTex, emissiveMap: mTex, emissive: 0xffe4a0, emissiveIntensity: 0.48, roughness: 0.16, metalness: 0.24,
  });
  const coreMat = makeMat(0xfff2a8, 0.1, 0.12, 0xffca3a, 2.2);

  mk(g, new THREE.CylinderGeometry(14.5, 16.5, 2.2, 8), plinthMat, 0, 0.8, 0, true, true);
  mk(g, new THREE.CylinderGeometry(9.8, 12.0, 2.8, 8), plinthMat, 0, 3.2, 0, false, true);
  // Fluted sunlit sandstone-and-burnished-copper spire
  mk(g, new THREE.CylinderGeometry(2.1, 4.9, 44, 12), shaftMat, 0, 25, 0, true, true);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    const rib = mk(g, new THREE.CylinderGeometry(0.24, 0.52, 41, 6), copperMat, cos(a) * 3.1, 24.5, sin(a) * 3.1);
    rib.rotation.order = 'YXZ'; rib.rotation.y = -a; rib.rotation.z = -0.064;
  }
  for (let h = 11; h <= 41; h += 7.5) {
    const collar = mk(g, new THREE.TorusGeometry(4.6 - (h - 4) * 0.065, 0.36, 8, 24), brassMat, 0, h, 0);
    collar.rotation.x = PI * 0.5;
  }

  // Grounded terraced heliostat mirror array with brass frames & focus beams
  const crown = new THREE.Vector3(0, 50, 0), focusBeams = [];
  for (let tier = 0; tier < 2; tier++) {
    const count = tier ? 8 : 10, rad = tier ? 13.5 : 19.5, elev = tier ? 9.4 : 4.4;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * PI * 2 + tier * 0.3, mx = cos(a) * rad, mz = sin(a) * rad;
      mk(g, new THREE.CylinderGeometry(0.3, 0.44, elev, 6), copperMat, mx, elev * 0.5, mz, true);
      mk(g, new THREE.BoxGeometry(4.2, 5.6, 0.42), brassMat, mx, elev, mz, true).lookAt(crown);
      mk(g, new THREE.BoxGeometry(3.5, 4.9, 0.48), mirrorMat, mx, elev, mz).lookAt(crown);
      if (i % 2 === 0) focusBeams.push(addBeam(g, new THREE.Vector3(mx, elev + 0.8, mz), crown, 0xffdf7a, 0.24, 0.3));
    }
  }
  const core = mk(g, new THREE.OctahedronGeometry(4.4, 1), coreMat, 0, 50, 0);
  const halo1 = mk(g, new THREE.TorusGeometry(7.6, 0.52, 10, 32), brassMat, 0, 50, 0);
  const halo2 = mk(g, new THREE.TorusGeometry(9.8, 0.32, 8, 32), copperMat, 0, 50, 0);
  halo2.rotation.x = PI * 0.45;
  return { group: g, animated: halo1, halo2, core, focusBeams, beaconOrigin: new THREE.Vector3(x, y + 50, z) };
}

function addMiniPalm(parent, ox, oy, oz, s = 0.8) {
  const g = new THREE.Group(); g.position.set(ox, oy, oz);
  mk(g, new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 5.2 * s, 6), makeMat(0x885836, 0.88, 0.04), 0, 2.6 * s, 0);
  const lm = new THREE.MeshStandardMaterial({ color: 0x229e5e, roughness: 0.62, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2, f = mk(g, new THREE.ConeGeometry(0.55 * s, 3.6 * s, 4), lm, cos(a) * 1.45 * s, 5.1 * s, sin(a) * 1.45 * s);
    f.scale.set(1, 1, 0.18); f.rotation.order = 'YXZ'; f.rotation.y = -a + PI * 0.5; f.rotation.x = 1.15;
  }
  parent.add(g);
}

function buildHangingOasis(x, z, y) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const rockMat = makeMat(0xc46740, 0.84, 0.04, 0x3b1b0c, 0.06);
  const mossMat = makeMat(0x28a462, 0.7, 0.04);
  const ivoryMat = makeMat(0xf5ecd8, 0.62, 0.06);
  const brassMat = makeMat(0xf0bc52, 0.3, 0.32, 0x613e0c, 0.18);

  for (const [rx, h, oy, ox, oz] of [[14, 6, 2, 4, -4], [10.5, 7, 8.5, 8, -7], [7.5, 7, 15, 11, -9]]) {
    mk(g, new THREE.CylinderGeometry(rx, rx * 1.08, h, 14), rockMat, ox, oy, oz, true, true);
    mk(g, new THREE.CylinderGeometry(rx * 0.96, rx, 0.95, 14), mossMat, ox, oy + h * 0.5 + 0.1, oz, false, true);
    mk(g, new THREE.TorusGeometry(rx * 0.98, 0.28, 6, 20), ivoryMat, ox, oy + h * 0.5 + 0.45, oz).rotation.x = PI * 0.5;
  }
  [[-4.5, 5.4, 3.0, 0.9], [13.5, 5.4, 3.2, 0.85], [1.5, 12.4, -2.5, 0.82], [15.2, 12.4, -5.5, 0.78]].forEach(p => addMiniPalm(g, ...p));

  for (const i of [-1, 0, 1]) {
    const f = mk(g, new THREE.BoxGeometry(i ? 1.4 : 3.2, 20, 0.7), new THREE.MeshBasicMaterial({ color: i ? 0x38e8da : 0x60fff4, transparent: true, opacity: i ? 0.56 : 0.8 }), 1.5 + i * 2.2, 9.5, i ? 2.0 : 2.2);
    f.rotation.x = 0.2;
  }
  const splash = mk(g, new THREE.RingGeometry(1.8, 4.4, 24), new THREE.MeshBasicMaterial({ color: 0xe6fffc, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }), 1.5, 0.35, 4.2);
  splash.rotation.x = -PI / 2;

  const pav = new THREE.Group(); pav.position.set(11, 18.8, -9);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    mk(pav, new THREE.CylinderGeometry(0.45, 0.55, 6.2, 8), ivoryMat, cos(a) * 4.4, 3.1, sin(a) * 4.4, true);
  }
  mk(pav, new THREE.TorusGeometry(4.6, 0.32, 8, 24), brassMat, 0, 6.2, 0).rotation.x = PI * 0.5;
  mk(pav, new THREE.SphereGeometry(5.1, 16, 10, 0, PI * 2, 0, PI * 0.52), makeMat(0x28d4c4, 0.28, 0.18, 0x106862, 0.2), 0, 6.2, 0, true);
  const finial = mk(pav, new THREE.OctahedronGeometry(1.55, 0), makeMat(0x36f5e4, 0.14, 0.12, 0x16c6bc, 0.95), 0, 13, 0);
  g.add(pav);
  return { group: g, animated: finial, splash, beaconOrigin: new THREE.Vector3(x + 11, y + 32, z - 9) };
}

function buildEchoAmphitheater(x, z, y) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const redMat = makeMat(0xc4563c, 0.84, 0.04, 0x3b160c, 0.08);
  const brassMat = makeMat(0xefb952, 0.3, 0.34, 0x6b450c, 0.22);
  const crystalMat = makeMat(0xff7e96, 0.16, 0.12, 0xf2466a, 1.45);

  for (let s = 0; s < 4; s++) {
    const r = 13 + s * 3.8, h = 2.0 + s * 2.4;
    mk(g, new THREE.CylinderGeometry(r, r + 1.2, h, 20, 1, false, PI * 0.55, PI * 1.15), redMat, 0, h * 0.5, 0, true, true);
  }
  for (let i = 0; i < 7; i++) {
    const a = PI * 0.65 + (i / 6) * PI * 0.92, h = 14 + sin((i / 6) * PI) * 18;
    const px = cos(a) * 20, pz = sin(a) * 20;
    mk(g, new THREE.BoxGeometry(2.6, h, 3.2), redMat, px, h * 0.5, pz, true).lookAt(0, h * 0.5, 0);
    mk(g, new THREE.BoxGeometry(2.85, 0.65, 3.45), brassMat, px, h * 0.72, pz).lookAt(0, h * 0.72, 0);
    mk(g, new THREE.OctahedronGeometry(1.15, 0), crystalMat, px, h + 2.0, pz);
  }
  mk(g, new THREE.CylinderGeometry(6.8, 7.6, 1.4, 20), makeMat(0xedd09a, 0.78, 0.04), 0, 0.7, 0, false, true);
  for (const rr of [2.6, 4.4, 6.2]) mk(g, new THREE.RingGeometry(rr, rr + 0.28, 32), brassMat, 0, 1.44, 0).rotation.x = -PI / 2;
  const hoop = mk(g, new THREE.TorusGeometry(4.4, 0.36, 10, 32), brassMat, 0, 7.4, 0);
  return { group: g, animated: hoop, beaconOrigin: new THREE.Vector3(x, y + 22, z) };
}

function buildMirageAstrolabe(x, z, y) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const sandstoneMat = makeMat(0xecd4a4, 0.72, 0.06, 0x3b2810, 0.08);
  const terraMat = makeMat(0xc96b42, 0.78, 0.05, 0x38190b, 0.08);
  const lapisMat = makeMat(0x3a6494, 0.52, 0.16, 0x162c48, 0.16);
  const brassMat = makeMat(0xf7cc60, 0.26, 0.38, 0x7d5612, 0.28);
  const cyanMat = makeMat(0x66ebff, 0.1, 0.1, 0x38d2ff, 2.1);

  // Sculpted sunlit sandstone sanctuary plaza + inlaid brass meridian compass
  mk(g, new THREE.CylinderGeometry(28.5, 31.5, 1.8, 24), sandstoneMat, 0, 0.7, 0, false, true);
  mk(g, new THREE.CylinderGeometry(18.5, 20.8, 2.2, 16), terraMat, 0, 2.6, 0, true, true);
  mk(g, new THREE.CylinderGeometry(11.5, 12.2, 0.45, 24), lapisMat, 0, 3.85, 0, false, true);
  for (const [rIn, rOut, ry, m] of [[10.2, 10.9, 4.1, brassMat], [6.4, 6.95, 4.1, cyanMat], [22.4, 23.3, 1.66, brassMat], [25.6, 26.2, 1.66, terraMat]]) {
    mk(g, new THREE.RingGeometry(rIn, rOut, 48), m, 0, ry, 0).rotation.x = -PI / 2;
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    mk(g, new THREE.BoxGeometry(i % 2 ? 0.32 : 0.55, 0.16, 26), brassMat, sin(a) * 12.8, 1.68, cos(a) * 12.8).rotation.y = a;
  }
  // 4 cardinal carved approach staircases
  for (let i = 0; i < 4; i++) {
    const sg = new THREE.Group(); sg.rotation.y = (i / 4) * PI * 2;
    for (let s = 0; s < 3; s++) mk(sg, new THREE.BoxGeometry(7.2, 0.65, 2.2), sandstoneMat, 0, 0.32 + s * 0.52, 31.8 - s * 1.9, false, true);
    g.add(sg);
  }

  // 4 outer sandstone obelisks with converging additive meridian beams
  const corePos = new THREE.Vector3(0, 32, 0), pylonBeams = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI * 0.25, px = cos(a) * 19.2, pz = sin(a) * 19.2;
    mk(g, new THREE.CylinderGeometry(1.25, 2.6, 22.5, 4), terraMat, px, 12.5, pz, true).rotation.y = PI * 0.25;
    mk(g, new THREE.BoxGeometry(2.8, 0.85, 2.8), brassMat, px, 18.5, pz);
    const tip = new THREE.Vector3(px, 25.0, pz);
    mk(g, new THREE.OctahedronGeometry(1.4, 0), cyanMat, px, 25.0, pz);
    pylonBeams.push(addBeam(g, tip, corePos, 0x62ecff, 0.34, 0.52));
  }

  // Concentric engraved brass rings (castShadow=false avoids disconnected hoop shadows on cliffs)
  const astroPivot = new THREE.Group(); astroPivot.position.y = 32;
  const outerRing = mk(astroPivot, new THREE.TorusGeometry(22, 1.38, 12, 56), brassMat);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    mk(outerRing, new THREE.BoxGeometry(0.9, 2.2, 2.1), brassMat, cos(a) * 22, sin(a) * 22, 0).rotation.z = a;
  }
  const midRing = mk(astroPivot, new THREE.TorusGeometry(15.6, 1.06, 12, 46), brassMat); midRing.rotation.x = PI * 0.34;
  const innerRing = mk(astroPivot, new THREE.TorusGeometry(10.0, 0.82, 10, 38), cyanMat); innerRing.rotation.y = PI * 0.4;
  const core = mk(astroPivot, new THREE.OctahedronGeometry(5.1, 1), makeMat(0xfff6ce, 0.1, 0.12, 0x72e6ff, 2.5));
  g.add(astroPivot);

  const skyBeam = mk(g, new THREE.CylinderGeometry(0.95, 2.3, 185, 12, 1, true), new THREE.MeshBasicMaterial({
    color: 0x4ee8ff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
  }), 0, 96, 0);
  return { group: g, animated: astroPivot, rings: [outerRing, midRing, innerRing], core, skyBeam, pylonBeams, beaconOrigin: new THREE.Vector3(x, y + 32, z) };
}

function createLandmarkSet(scene) {
  const root = new THREE.Group(); scene.add(root);
  const built = {}, builders = { gate: buildTwinMonolithGate, solar: buildSolarTower, oasis: buildHangingOasis, echo: buildEchoAmphitheater, astrolabe: buildMirageAstrolabe };
  for (const lm of LANDMARKS) {
    const y = getTerrainHeight(lm.x, lm.z), entry = builders[lm.id](lm.x, lm.z, y);
    root.add(entry.group);
    const zoneRing = mk(root, new THREE.RingGeometry(lm.radius * 0.78, lm.radius * 0.85, 36), new THREE.MeshBasicMaterial({
      color: lm.color, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false,
    }), lm.x, y + 0.55, lm.z);
    zoneRing.rotation.x = -PI / 2;
    entry.zoneRing = zoneRing; entry.meta = lm; built[lm.id] = entry;
  }

  const astroPos = built.astrolabe.beaconOrigin, beams = {};
  for (const lm of LANDMARKS) {
    if (lm.id === 'astrolabe') continue;
    const st = built[lm.id].beaconOrigin;
    const curve = new THREE.QuadraticBezierCurve3(st, st.clone().lerp(astroPos, 0.5).add(new THREE.Vector3(0, 5, 0)), astroPos);
    const beam = mk(root, new THREE.TubeGeometry(curve, 24, 0.58, 6, false), new THREE.MeshBasicMaterial({
      color: lm.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    beam.visible = false; beams[lm.id] = beam;
  }

  const cairnMeshes = {}, cairnMat = makeMat(0xe8ba66, 0.58, 0.18, 0x3f2a0a, 0.08), gemMat = makeMat(0x4bf5e6, 0.1, 0.12, 0x20d6ca, 1.5);
  for (const c of CAIRNS) {
    const cg = new THREE.Group(); cg.position.set(c.x, getTerrainHeight(c.x, c.z), c.z);
    for (let k = 0; k < 3; k++) mk(cg, new THREE.CylinderGeometry(0.9 - k * 0.2, 1.2 - k * 0.22, 0.85, 6), cairnMat, 0, 0.4 + k * 0.82, 0, true);
    const gem = mk(cg, new THREE.OctahedronGeometry(0.55, 0), gemMat.clone(), 0, 3.5, 0);
    root.add(cg); cairnMeshes[c.id] = { group: cg, gem, meta: c };
  }
  return { root, built, beams, cairnMeshes };
}

function animateLandmarks(rig, time, completedIds) {
  const { gate, solar, oasis, echo, astrolabe: astro } = rig.built;
  if (gate) {
    if (gate.animated) gate.animated.rotation.z = time * 0.55;
    if (gate.banners) gate.banners.forEach((b, i) => { b.rotation.y = sin(time * 3.1 + i * 1.9) * 0.16; });
  }
  if (solar) {
    solar.animated.rotation.x = PI * 0.35 + sin(time * 0.7) * 0.35;
    solar.animated.rotation.y = time * 0.85;
    if (solar.halo2) solar.halo2.rotation.z = -time * 0.55;
    if (solar.core) solar.core.rotation.y = -time * 1.1;
    if (solar.focusBeams) { const op = 0.22 + 0.1 * sin(time * 2.8); for (const bm of solar.focusBeams) bm.material.opacity = op; }
  }
  if (oasis) {
    if (oasis.animated) { oasis.animated.rotation.y = time * 1.2; oasis.animated.position.y = 13 + sin(time * 2.2) * 0.4; }
    if (oasis.splash) { const s = 1 + 0.08 * sin(time * 3.4); oasis.splash.scale.set(s, s, 1); }
  }
  if (echo && echo.animated) echo.animated.rotation.y = time * 0.9;
  if (astro && astro.rings) {
    astro.rings[0].rotation.y = time * 0.24; astro.rings[0].rotation.x = 0.25 * sin(time * 0.3);
    astro.rings[1].rotation.x = time * 0.42; astro.rings[1].rotation.z = time * 0.28;
    astro.rings[2].rotation.y = -time * 0.65; astro.rings[2].rotation.z = time * 0.48;
    astro.core.rotation.y = -time * 0.9; astro.core.scale.setScalar(1 + 0.08 * sin(time * 3.0));
    astro.skyBeam.material.opacity = completedIds.has('astrolabe') ? 0.26 : completedIds.size >= 4 ? 0.2 : 0.14;
    if (astro.pylonBeams) {
      const pop = completedIds.has('astrolabe') ? 0.44 : 0.28 + 0.1 * sin(time * 2.6);
      for (const bm of astro.pylonBeams) bm.material.opacity = pop;
    }
  }
  for (const [id, beam] of Object.entries(rig.beams)) {
    const active = completedIds.has(id); beam.visible = active;
    if (active) beam.material.opacity = 0.54 + 0.16 * sin(time * 3.2);
  }
  for (const [id, entry] of Object.entries(rig.built)) entry.zoneRing.material.opacity = completedIds.has(id) ? 0.18 : 0.42 + 0.16 * sin(time * 2.6);
  for (const c of Object.values(rig.cairnMeshes)) { c.gem.rotation.y = time * 1.8; c.gem.position.y = 3.5 + sin(time * 2.5 + c.meta.x) * 0.25; }
}
