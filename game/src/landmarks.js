// Five colossal desert landmarks, cairns, and triangulation beams.
export function buildAllLandmarks(scene) {
  return createLandmarkSet(scene);
}
export function updateLandmarks(rig, time, completedIds) {
  return animateLandmarks(rig, time, completedIds);
}
export function getLandmarkById(id) {
  return findLandmark(id);
}

import * as THREE from 'three';
import { LANDMARKS, CAIRNS, getTerrainHeight } from './terrain.js';

function findLandmark(id) {
  return LANDMARKS.find(l => l.id === id) || null;
}

function makeMat(color, roughness = 0.78, metalness = 0.08, emissive = 0x000000, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity });
}

function buildTwinMonolithGate(x, z, y) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const stoneMat = makeMat(0xc45e37, 0.85, 0.05);
  const trimMat = makeMat(0xead1a1, 0.65, 0.12);
  const goldMat = makeMat(0xf0b84e, 0.35, 0.78);
  const runeMat = makeMat(0x38f0dc, 0.2, 0.1, 0x22d6c4, 1.3);

  // Carved stone causeway slab
  const deck = new THREE.Mesh(new THREE.BoxGeometry(28, 1.4, 16), stoneMat);
  deck.position.y = -0.3;
  deck.receiveShadow = true;
  g.add(deck);

  // Two monumental tilted sandstone obelisks framing the Meridian Trail
  for (const side of [-1, 1]) {
    const pillar = new THREE.Group();
    pillar.position.set(side * 12.2, 0, 0);
    pillar.rotation.z = side * 0.16;

    const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5, 6.8), stoneMat);
    base.position.y = 2.5;
    base.castShadow = true;
    base.receiveShadow = true;
    pillar.add(base);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.2, 34, 4), stoneMat);
    shaft.rotation.y = Math.PI * 0.25;
    shaft.position.y = 20;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pillar.add(shaft);

    // Carved brass bands & turquoise rune chevrons facing the approaching road
    for (let h = 9; h <= 31; h += 7.2) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(5.2 - h * 0.05, 0.9, 5.2 - h * 0.05), goldMat);
      band.position.y = h;
      pillar.add(band);

      const rune = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 0.3), runeMat);
      rune.position.set(0, h + 2.6, 2.45 - h * 0.032);
      pillar.add(rune);
    }

    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.9, 6.5, 4), goldMat);
    cap.rotation.y = Math.PI * 0.25;
    cap.position.y = 40;
    cap.castShadow = true;
    pillar.add(cap);

    // Crimson & saffron expedition banners whipping inside the gate
    const bannerMat = new THREE.MeshStandardMaterial({
      color: side < 0 ? 0xe05832 : 0xf2a830,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 12), bannerMat);
    banner.position.set(-side * 3.1, 18, 0.4);
    banner.rotation.y = Math.PI * 0.12 * side;
    pillar.add(banner);

    g.add(pillar);
  }

  // Flanking fire braziers
  for (const side of [-1, 1]) {
    const brazier = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.8, 3.2, 6), trimMat);
    brazier.position.set(side * 8.2, 1.6, 6.2);
    brazier.castShadow = true;
    g.add(brazier);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), makeMat(0xffbe4a, 0.2, 0, 0xff8a1a, 1.8));
    flame.position.set(side * 8.2, 3.8, 6.2);
    g.add(flame);
  }

  // Radiant suspended lintel ring between the monolith peaks
  const crestRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.36, 10, 28), runeMat);
  crestRing.position.set(0, 32, 0);
  g.add(crestRing);

  return { group: g, animated: crestRing, beaconOrigin: new THREE.Vector3(x, y + 32, z) };
}

function buildSolarTower(x, z, y) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const plinthMat = makeMat(0xebe3d0, 0.72, 0.1);
  const copperMat = makeMat(0xd47e42, 0.34, 0.82);
  const mirrorMat = makeMat(0xfff4c8, 0.08, 0.96, 0xffd268, 0.65);
  const coreMat = makeMat(0xffea88, 0.1, 0.2, 0xffc633, 2.2);

  // Stepped octagonal travertine plinth rising cleanly off the white salt flat
  const plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 2.2, 8), plinthMat);
  plinth1.position.y = 0.8;
  plinth1.receiveShadow = true;
  plinth1.castShadow = true;
  g.add(plinth1);

  const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 11.5, 2.8, 8), plinthMat);
  plinth2.position.y = 3.2;
  plinth2.receiveShadow = true;
  g.add(plinth2);

  // Soaring tapered copper heliotower spire
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 4.8, 44, 10), copperMat);
  spire.position.y = 25;
  spire.castShadow = true;
  spire.receiveShadow = true;
  g.add(spire);

  // 2 concentric tilted solar-mirror petal arrays grounded on brass struts
  const rings = new THREE.Group();
  for (let tier = 0; tier < 2; tier++) {
    const count = tier === 0 ? 10 : 8;
    const rad = tier === 0 ? 19 : 13;
    const elev = tier === 0 ? 4.2 : 9.0;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + tier * 0.3;
      const mx = Math.cos(ang) * rad;
      const mz = Math.sin(ang) * rad;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, elev, 6), copperMat);
      strut.position.set(mx, elev * 0.5, mz);
      strut.castShadow = true;
      rings.add(strut);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.2, 0.35), mirrorMat);
      mirror.position.set(mx, elev, mz);
      mirror.lookAt(0, 48, 0);
      mirror.castShadow = true;
      rings.add(mirror);
    }
  }
  g.add(rings);

  // Crown condenser halo & blazing solar core orb
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 1), coreMat);
  core.position.y = 50;
  g.add(core);

  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.48, 10, 32), copperMat);
  halo1.position.y = 50;
  g.add(halo1);

  return { group: g, animated: halo1, core, beaconOrigin: new THREE.Vector3(x, y + 50, z) };
}

function buildHangingOasis(x, z, y) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const rockMat = makeMat(0xb85b3a, 0.88, 0.04);
  const mossMat = makeMat(0x28995d, 0.72, 0.05);
  const ivoryMat = makeMat(0xf4ead6, 0.65, 0.08);
  const waterMat = makeMat(0x30f0de, 0.14, 0.2, 0x16b8b0, 0.85);

  // Three sculpted emerald sandstone hanging terraces overlooking the oasis lake
  const tiers = [
    { rx: 14, rz: 12, h: 6, oy: 2, ox: 4, oz: -4 },
    { rx: 10.5, rz: 9, h: 7, oy: 8.5, ox: 8, oz: -7 },
    { rx: 7.5, rz: 6.5, h: 7, oy: 15, ox: 11, oz: -9 },
  ];
  for (const t of tiers) {
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(t.rx, t.rx * 1.08, t.h, 12), rockMat);
    slab.position.set(t.ox, t.oy, t.oz);
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(t.rx * 0.96, t.rx, 0.9, 12), mossMat);
    lawn.position.set(t.ox, t.oy + t.h * 0.5 + 0.1, t.oz);
    lawn.receiveShadow = true;
    g.add(lawn);
  }

  // Cascading turquoise waterfall curtain plunging into the lake
  const fall = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 20, 0.9),
    new THREE.MeshBasicMaterial({ color: 0x52fff0, transparent: true, opacity: 0.78 })
  );
  fall.position.set(1.5, 9.5, 1.8);
  fall.rotation.x = 0.2;
  g.add(fall);

  // Colonnaded ivory oasis pavilion crowning the highest terrace
  const pav = new THREE.Group();
  pav.position.set(11, 18.8, -9);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 6.2, 8), ivoryMat);
    col.position.set(Math.cos(a) * 4.4, 3.1, Math.sin(a) * 4.4);
    col.castShadow = true;
    pav.add(col);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), makeMat(0x28c7b8, 0.3, 0.45));
  dome.position.y = 6.2;
  dome.castShadow = true;
  pav.add(dome);
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), waterMat);
  finial.position.y = 13;
  pav.add(finial);
  g.add(pav);

  return { group: g, animated: finial, beaconOrigin: new THREE.Vector3(x + 11, y + 32, z - 9) };
}

function buildEchoAmphitheater(x, z, y) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const redMat = makeMat(0xb64a36, 0.88, 0.05);
  const sandMat = makeMat(0xe7ba78, 0.82, 0.05);
  const crystalMat = makeMat(0xff7890, 0.16, 0.15, 0xf2466a, 1.35);
  const brassMat = makeMat(0xe2ad4c, 0.32, 0.78);

  // Semicircular stepped amphitheater bowl facing east toward the desert basin
  for (let s = 0; s < 4; s++) {
    const r = 13 + s * 3.8;
    const h = 2.0 + s * 2.4;
    const arc = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 1.2, h, 18, 1, false, Math.PI * 0.55, Math.PI * 1.15), redMat);
    arc.position.y = h * 0.5;
    arc.receiveShadow = true;
    arc.castShadow = true;
    g.add(arc);
  }

  // Seven soaring acoustic tuning pillars curving behind the stage
  const pillars = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const ang = Math.PI * 0.65 + (i / 6) * Math.PI * 0.92;
    const h = 14 + Math.sin((i / 6) * Math.PI) * 18;
    const px = Math.cos(ang) * 20;
    const pz = Math.sin(ang) * 20;
    const col = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, 3.2), redMat);
    col.position.set(px, h * 0.5, pz);
    col.lookAt(0, h * 0.5, 0);
    col.castShadow = true;
    pillars.add(col);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), crystalMat);
    gem.position.set(px, h + 2.0, pz);
    pillars.add(gem);
  }
  g.add(pillars);

  // Central carved acoustic dais & floating resonant hoop
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.6, 1.4, 16), sandMat);
  dais.position.y = 0.7;
  dais.receiveShadow = true;
  g.add(dais);

  const hoop = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.34, 10, 32), brassMat);
  hoop.position.y = 7.2;
  g.add(hoop);

  return { group: g, animated: hoop, beaconOrigin: new THREE.Vector3(x, y + 22, z) };
}

function buildMirageAstrolabe(x, z, y) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const stoneMat = makeMat(0x3f547a, 0.56, 0.24);
  const sandTrim = makeMat(0xead09b, 0.68, 0.12);
  const brassMat = makeMat(0xf5c85c, 0.24, 0.86, 0x805a10, 0.22);
  const cyanMat = makeMat(0x66e8ff, 0.1, 0.15, 0x38d2ff, 2.2);

  // Grand sunken star-dial temple base readable from kilometers away
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(24, 27, 2.4, 12), sandTrim);
  base1.position.y = 0.9;
  base1.receiveShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 19, 2.8, 12), stoneMat);
  base2.position.y = 3.2;
  base2.receiveShadow = true;
  base2.castShadow = true;
  g.add(base2);

  // Four corner sandstone spire pylons framing the giant rings
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.4, 22, 4), stoneMat);
    pylon.position.set(Math.cos(a) * 18.5, 12, Math.sin(a) * 18.5);
    pylon.castShadow = true;
    g.add(pylon);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), cyanMat);
    tip.position.set(Math.cos(a) * 18.5, 24.4, Math.sin(a) * 18.5);
    g.add(tip);
  }

  // Colossal counter-rotating concentric brass astrolabe rings high against the cobalt sky
  const astroPivot = new THREE.Group();
  astroPivot.position.y = 32;

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(22, 1.35, 12, 48), brassMat);
  outerRing.castShadow = true;
  astroPivot.add(outerRing);

  const midRing = new THREE.Mesh(new THREE.TorusGeometry(15.6, 1.05, 12, 42), brassMat);
  midRing.rotation.x = Math.PI * 0.34;
  midRing.castShadow = true;
  astroPivot.add(midRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(10.0, 0.8, 10, 36), cyanMat);
  innerRing.rotation.y = Math.PI * 0.4;
  astroPivot.add(innerRing);

  const sunCore = new THREE.Mesh(new THREE.OctahedronGeometry(5.0, 1), makeMat(0xfff4c4, 0.1, 0.2, 0x72e6ff, 2.6));
  astroPivot.add(sunCore);

  g.add(astroPivot);

  // Towering subtle skyward meridian pillar visible across the whole horizon
  const skyBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 3.8, 180, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x62e8ff, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
  );
  skyBeam.position.y = 95;
  g.add(skyBeam);

  return {
    group: g,
    animated: astroPivot,
    rings: [outerRing, midRing, innerRing],
    core: sunCore,
    skyBeam,
    beaconOrigin: new THREE.Vector3(x, y + 32, z),
  };
}

function createLandmarkSet(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const built = {};
  const builders = {
    gate: buildTwinMonolithGate,
    solar: buildSolarTower,
    oasis: buildHangingOasis,
    echo: buildEchoAmphitheater,
    astrolabe: buildMirageAstrolabe,
  };

  for (const lm of LANDMARKS) {
    const y = getTerrainHeight(lm.x, lm.z);
    const entry = builders[lm.id](lm.x, lm.z, y);
    root.add(entry.group);

    // Subtle ground beacon halo ring showing discovery/triangulation zone
    const zoneRing = new THREE.Mesh(
      new THREE.RingGeometry(lm.radius * 0.78, lm.radius * 0.85, 36),
      new THREE.MeshBasicMaterial({ color: lm.color, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
    );
    zoneRing.rotation.x = -Math.PI / 2;
    zoneRing.position.set(lm.x, y + 0.55, lm.z);
    root.add(zoneRing);

    entry.zoneRing = zoneRing;
    entry.meta = lm;
    built[lm.id] = entry;
  }

  // Triangulation light beams from the 4 obelisk landmarks straight into the Mirage Astrolabe
  const astroPos = built.astrolabe.beaconOrigin;
  const beams = {};
  for (const lm of LANDMARKS) {
    if (lm.id === 'astrolabe') continue;
    const start = built[lm.id].beaconOrigin;
    const curve = new THREE.QuadraticBezierCurve3(
      start,
      start.clone().lerp(astroPos, 0.5).add(new THREE.Vector3(0, 26, 0)),
      astroPos
    );
    const beam = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.55, 6, false),
      new THREE.MeshBasicMaterial({ color: lm.color, transparent: true, opacity: 0.0, depthWrite: false })
    );
    beam.visible = false;
    root.add(beam);
    beams[lm.id] = beam;
  }

  // Optional side-route Wind Cairns for off-trail discovery depth
  const cairnMeshes = {};
  const cairnMat = makeMat(0xe5b864, 0.55, 0.35);
  const gemMat = makeMat(0x4bf5e6, 0.1, 0.2, 0x20d6ca, 1.5);
  for (const c of CAIRNS) {
    const cg = new THREE.Group();
    const cy = getTerrainHeight(c.x, c.z);
    cg.position.set(c.x, cy, c.z);
    for (let k = 0; k < 3; k++) {
      const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.9 - k * 0.2, 1.2 - k * 0.22, 0.85, 6), cairnMat);
      rock.position.y = 0.4 + k * 0.82;
      rock.castShadow = true;
      cg.add(rock);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), gemMat.clone());
    gem.position.y = 3.5;
    cg.add(gem);
    root.add(cg);
    cairnMeshes[c.id] = { group: cg, gem, meta: c };
  }

  return { root, built, beams, cairnMeshes };
}

function animateLandmarks(rig, time, completedIds) {
  const gate = rig.built.gate;
  if (gate && gate.animated) {
    gate.animated.rotation.z = time * 0.55;
  }
  const solar = rig.built.solar;
  if (solar) {
    solar.animated.rotation.x = Math.PI * 0.35 + Math.sin(time * 0.7) * 0.35;
    solar.animated.rotation.y = time * 0.85;
    if (solar.core) solar.core.rotation.y = -time * 1.1;
  }
  const oasis = rig.built.oasis;
  if (oasis && oasis.animated) {
    oasis.animated.rotation.y = time * 1.2;
    oasis.animated.position.y = 13 + Math.sin(time * 2.2) * 0.4;
  }
  const echo = rig.built.echo;
  if (echo && echo.animated) {
    echo.animated.rotation.y = time * 0.9;
  }
  const astro = rig.built.astrolabe;
  if (astro && astro.rings) {
    astro.rings[0].rotation.y = time * 0.24;
    astro.rings[0].rotation.x = 0.25 * Math.sin(time * 0.3);
    astro.rings[1].rotation.x = time * 0.42;
    astro.rings[1].rotation.z = time * 0.28;
    astro.rings[2].rotation.y = -time * 0.65;
    astro.rings[2].rotation.z = time * 0.48;
    astro.core.rotation.y = -time * 0.9;
    astro.core.scale.setScalar(1 + 0.08 * Math.sin(time * 3.0));
    const allDone = completedIds.size >= 4;
    astro.skyBeam.material.opacity = completedIds.has('astrolabe') ? 0.52 : allDone ? 0.36 : 0.2;
  }

  for (const [id, beam] of Object.entries(rig.beams)) {
    const active = completedIds.has(id);
    beam.visible = active;
    if (active) beam.material.opacity = 0.52 + 0.16 * Math.sin(time * 3.2);
  }
  for (const [id, entry] of Object.entries(rig.built)) {
    entry.zoneRing.material.opacity = completedIds.has(id) ? 0.18 : 0.42 + 0.16 * Math.sin(time * 2.6);
  }
  for (const c of Object.values(rig.cairnMeshes)) {
    c.gem.rotation.y = time * 1.8;
    c.gem.position.y = 3.5 + Math.sin(time * 2.5 + c.meta.x) * 0.25;
  }
}
