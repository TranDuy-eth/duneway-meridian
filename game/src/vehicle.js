// Tri-Sail Sand-Skimmer land-yacht, billowing sail, and sand plumes.
export function createSandSkimmer(scene) {
  return buildSkimmer(scene);
}
export function updateSandSkimmer(veh, dt, input, camYaw, worldState) {
  return stepSkimmer(veh, dt, input, camYaw, worldState);
}

import * as THREE from 'three';
import { getTerrainHeight, getTerrainNormal, getBiomeAt, WIND_CORRIDORS, WORLD_RADIUS } from './terrain.js';

function makeSailTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#ffcf54');
  g.addColorStop(0.55, '#f59528');
  g.addColorStop(1.0, '#d85c24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Crisp ivory & cobalt expedition stripe bands
  ctx.fillStyle = '#fbf0d4';
  ctx.fillRect(0, 146, 256, 22);
  ctx.fillStyle = '#1b4787';
  ctx.fillRect(0, 174, 256, 18);
  // Sun meridian emblem
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(118, 92, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(118, 44);
  ctx.lineTo(118, 140);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePuffTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 246, 224, 0.88)');
  g.addColorStop(0.55, 'rgba(244, 218, 176, 0.42)');
  g.addColorStop(1, 'rgba(244, 218, 176, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function buildSkimmer(scene) {
  const root = new THREE.Group();
  const hullPivot = new THREE.Group();
  hullPivot.position.y = 0.28;
  root.add(hullPivot);

  const teakMat = new THREE.MeshStandardMaterial({ color: 0x8b4c2a, roughness: 0.68, metalness: 0.08 });
  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf8eed8, roughness: 0.52, metalness: 0.1 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf0be54, roughness: 0.26, metalness: 0.86 });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: 0x21529a, roughness: 0.55 });
  const saffronSailMat = new THREE.MeshStandardMaterial({
    map: makeSailTexture(),
    emissive: 0xd96e14,
    emissiveIntensity: 0.42,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x4ef5e6,
    emissive: 0x22d6c4,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });

  // Ground shadow blob
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 20),
    new THREE.MeshBasicMaterial({ color: 0x2a1808, transparent: true, opacity: 0.26, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(0.85, 1.45, 1);
  shadow.position.y = 0.08;
  root.add(shadow);

  // Sleek central sled hull pointing -Z forward
  const keel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.72, 6.2), teakMat);
  keel.position.set(0, 0.78, 0.2);
  keel.castShadow = true;
  keel.receiveShadow = true;
  hullPivot.add(keel);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.34, 5.4), ivoryMat);
  deck.position.set(0, 1.24, 0.2);
  deck.castShadow = true;
  hullPivot.add(deck);

  // Curved brass nose prow pointing -Z
  const prow = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.2, 6), brassMat);
  prow.rotation.x = -Math.PI * 0.5;
  prow.position.set(0, 1.02, -4.1);
  prow.castShadow = true;
  hullPivot.add(prow);

  // Outrigger twin ski runners anchored cleanly onto solid cross-spars
  for (const side of [-1, 1]) {
    const sparF = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.28, 0.44), teakMat);
    sparF.position.set(side * 1.75, 0.92, -0.55);
    sparF.castShadow = true;
    hullPivot.add(sparF);

    const sparR = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.28, 0.44), teakMat);
    sparR.position.set(side * 1.75, 0.92, 1.35);
    sparR.castShadow = true;
    hullPivot.add(sparR);

    for (const sz of [-0.55, 1.35]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.36), brassMat);
      strut.position.set(side * 2.95, 0.56, sz);
      strut.castShadow = true;
      hullPivot.add(strut);
    }

    const ski = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.32, 5.8), ivoryMat);
    ski.position.set(side * 2.95, 0.22, 0.3);
    ski.castShadow = true;
    hullPivot.add(ski);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.35, 5), brassMat);
    tip.rotation.x = -Math.PI * 0.42;
    tip.position.set(side * 2.95, 0.54, -2.85);
    hullPivot.add(tip);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 4.6), cyanGlowMat);
    strip.position.set(side * 2.95, 0.42, 0.25);
    hullPivot.add(strip);
  }

  // Seated wind-pilot silhouette (visible when riding)
  const rider = new THREE.Group();
  rider.position.set(0, 1.55, 1.1);
  const rBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 1.0, 8), cobaltMat);
  rBody.position.y = 0.5;
  rider.add(rBody);
  const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), ivoryMat);
  rHead.position.y = 1.22;
  rider.add(rHead);
  rider.visible = false;
  hullPivot.add(rider);

  // Rear wind-turbine booster ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.16, 10, 22), brassMat);
  ring.position.set(0, 1.65, 3.25);
  hullPivot.add(ring);
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.76, 16), cyanGlowMat);
  core.position.set(0, 1.65, 3.24);
  hullPivot.add(core);

  // Towering curved brass mast & billowing Tri-Sail assembly
  const mastPivot = new THREE.Group();
  mastPivot.position.set(0, 1.35, -0.55);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 8.8, 8), brassMat);
  mast.position.y = 4.3;
  mast.castShadow = true;
  mastPivot.add(mast);

  // Main curved saffron sail mesh tapered like a desert lateen wing (never boxy!)
  const sailGeo = new THREE.PlaneGeometry(4.6, 7.6, 10, 10);
  const sPos = sailGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i); // -2.3 to 2.3
    const sy = sPos.getY(i); // -3.8 to 3.8
    const tY = (sy + 3.8) / 7.6; // 0 bottom, 1 top
    const taper = 1 - tY * 0.78;
    const sweepBack = tY * 1.45;
    sPos.setXYZ(i, (sx + 2.3) * taper + sweepBack * 0.4 - 0.1, sy + 4.4, 0.15);
  }
  sailGeo.computeVertexNormals();
  const sailBasePos = Float32Array.from(sailGeo.attributes.position.array);
  const mainSail = new THREE.Mesh(sailGeo, saffronSailMat);
  mainSail.rotation.y = Math.PI * 0.34;
  mainSail.castShadow = true;
  mastPivot.add(mainSail);

  // Secondary cobalt jib sail cleanly forward on bowsprit (zero sail clipping)
  const jibGeo = new THREE.ConeGeometry(1.15, 4.4, 3);
  jibGeo.scale(0.06, 1, 1);
  const jib = new THREE.Mesh(jibGeo, cobaltMat);
  jib.position.set(0.0, 3.1, -2.55);
  jib.rotation.x = 0.28;
  mastPivot.add(jib);

  // Fluttering crimson pennant at masthead
  const pennant = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.55),
    new THREE.MeshBasicMaterial({ color: 0xe8483c, side: THREE.DoubleSide })
  );
  pennant.position.set(0, 8.5, 1.15);
  pennant.rotation.y = Math.PI * 0.5;
  mastPivot.add(pennant);

  hullPivot.add(mastPivot);
  scene.add(root);

  // Dual sand-plume particle system behind the ski runners
  const plumeCount = 90;
  const plumePos = new Float32Array(plumeCount * 3);
  const plumeVel = [];
  const plumeLife = new Float32Array(plumeCount);
  for (let i = 0; i < plumeCount; i++) {
    plumeVel.push(new THREE.Vector3());
    plumeLife[i] = Math.random();
    plumePos[i * 3 + 1] = -50;
  }
  const plumeGeo = new THREE.BufferGeometry();
  plumeGeo.setAttribute('position', new THREE.BufferAttribute(plumePos, 3));
  const plumeMat = new THREE.PointsMaterial({
    map: makePuffTexture(),
    color: 0xf4dfb4,
    size: 5.8,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const plumePts = new THREE.Points(plumeGeo, plumeMat);
  scene.add(plumePts);

  const startX = 3.2;
  const startZ = 124.5;
  const startY = getTerrainHeight(startX, startZ);
  root.position.set(startX, startY, startZ);
  root.rotation.y = -0.22;

  return {
    root,
    hullPivot,
    mastPivot,
    mainSail,
    sailBasePos,
    pennant,
    rider,
    core,
    plumeGeo,
    plumeVel,
    plumeLife,
    plumeMat,
    plumeIdx: 0,
    pos: root.position,
    vel: new THREE.Vector3(),
    yaw: -0.22,
    speed: 0,
    occupied: false,
    boost: 100,
    inWindCorridor: false,
    setTransform(x, z, yaw, speed = 0) {
      const y = getTerrainHeight(x, z);
      this.pos.set(x, y, z);
      this.yaw = yaw;
      this.root.rotation.y = yaw;
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      this.vel.set(fx * speed, 0, fz * speed);
      this.speed = speed;
    },
    seedPlume() {
      const arr = this.plumeGeo.attributes.position.array;
      const fx = -Math.sin(this.yaw);
      const fz = -Math.cos(this.yaw);
      const rx = Math.cos(this.yaw);
      const rz = -Math.sin(this.yaw);
      for (let i = 0; i < plumeCount; i++) {
        const back = 2.5 + (i / plumeCount) * 26;
        const side = (i % 2 === 0 ? 1 : -1) * (2.6 + Math.random() * 1.4);
        const px = this.pos.x - fx * back + rx * side;
        const pz = this.pos.z - fz * back + rz * side;
        arr[i * 3] = px;
        arr[i * 3 + 1] = getTerrainHeight(px, pz) + 0.6 + (back * 0.14);
        arr[i * 3 + 2] = pz;
        this.plumeVel[i].set((Math.random() - 0.5) * 1.5, 1.4 + Math.random() * 1.5, (Math.random() - 0.5) * 1.5);
        this.plumeLife[i] = Math.random();
      }
      this.plumeGeo.attributes.position.needsUpdate = true;
    },
  };
}

function checkWindCorridor(x, z) {
  for (let i = 0; i < WIND_CORRIDORS.length; i++) {
    const pts = WIND_CORRIDORS[i].points;
    for (let j = 0; j < pts.length - 1; j++) {
      const [ax, az] = pts[j];
      const [bx, bz] = pts[j + 1];
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < 14) return true;
    }
  }
  return false;
}

function stepSkimmer(veh, dt, input, _camYaw, worldState) {
  const t = worldState.time;
  veh.rider.visible = veh.occupied;

  // Dynamic billowing sail vertex deformation
  const sp = veh.mainSail.geometry.attributes.position;
  const base = veh.sailBasePos;
  const billowAmt = 0.38 + Math.min(1.4, veh.speed * 0.032) + Math.sin(t * 3.8) * 0.12;
  for (let i = 0; i < sp.count; i++) {
    const bx = base[i * 3];
    const by = base[i * 3 + 1];
    const bz = base[i * 3 + 2];
    const u = Math.max(0, Math.min(1, (bx + 0.7) / 4.4));
    const v = Math.max(0, Math.min(1, (by - 1.0) / 6.8));
    const curve = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * billowAmt;
    sp.setXYZ(i, bx, by, bz - curve);
  }
  sp.needsUpdate = true;
  veh.pennant.rotation.y = Math.PI * 0.5 + Math.sin(t * 8.5) * 0.25;

  const biome = getBiomeAt(veh.pos.x, veh.pos.z);
  veh.inWindCorridor = checkWindCorridor(veh.pos.x, veh.pos.z);
  veh.plumeMat.color.setHex(biome === 'salt' ? 0xf2fbff : 0xf4dfb4);

  if (veh.occupied) {
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const turnRate = steer * (1.85 - Math.min(0.65, veh.speed * 0.012));
    veh.yaw += turnRate * dt;

    const fx = -Math.sin(veh.yaw);
    const fz = -Math.cos(veh.yaw);

    const boosting = (input.jump || input.sprint) && veh.boost > 5;
    const baseTop = biome === 'salt' ? 42 : biome === 'trail' ? 36 : 30;
    const maxSpeed = baseTop + (veh.inWindCorridor ? 12 : 0) + (boosting ? 14 : 0);

    if (input.forward) {
      veh.speed += (maxSpeed - veh.speed) * Math.min(1, dt * (boosting ? 3.2 : 1.7));
    } else if (input.back) {
      veh.speed += (-10 - veh.speed) * Math.min(1, dt * 2.5);
    } else {
      veh.speed *= Math.max(0, 1 - dt * 1.15);
    }

    if (boosting && input.forward) {
      veh.boost = Math.max(0, veh.boost - dt * 32);
    } else {
      veh.boost = Math.min(100, veh.boost + dt * (veh.inWindCorridor ? 34 : 18));
    }

    veh.vel.x = fx * veh.speed;
    veh.vel.z = fz * veh.speed;
    veh.hullPivot.rotation.z += (steer * Math.min(0.24, veh.speed * 0.008) - veh.hullPivot.rotation.z) * Math.min(1, dt * 7);
    veh.mastPivot.rotation.y += (steer * 0.35 - veh.mastPivot.rotation.y) * Math.min(1, dt * 5);
    veh.core.scale.setScalar(boosting ? 1.25 : 0.92 + Math.min(0.22, veh.speed * 0.005));
  } else {
    veh.speed *= Math.max(0, 1 - dt * 4.5);
    veh.vel.multiplyScalar(Math.max(0, 1 - dt * 4.5));
    veh.hullPivot.rotation.z *= 0.9;
    veh.mastPivot.rotation.y = Math.sin(t * 0.9) * 0.14;
  }

  veh.pos.x += veh.vel.x * dt;
  veh.pos.z += veh.vel.z * dt;
  const r = Math.hypot(veh.pos.x, veh.pos.z);
  const maxR = WORLD_RADIUS - 28;
  if (r > maxR) {
    veh.pos.x = (veh.pos.x / r) * maxR;
    veh.pos.z = (veh.pos.z / r) * maxR;
    veh.speed *= 0.3;
  }

  const gy = getTerrainHeight(veh.pos.x, veh.pos.z);
  veh.pos.y = gy;
  veh.root.rotation.y = veh.yaw;

  // Pitch slightly to align with terrain slope along heading
  const n = getTerrainNormal(veh.pos.x, veh.pos.z);
  const fx = -Math.sin(veh.yaw);
  const fz = -Math.cos(veh.yaw);
  const slopeAlong = fx * n.x + fz * n.z;
  veh.hullPivot.rotation.x += (slopeAlong * 0.65 - veh.hullPivot.rotation.x) * Math.min(1, dt * 6);

  // Update sand-plume rooster tails behind skis
  const arr = veh.plumeGeo.attributes.position.array;
  const rx = Math.cos(veh.yaw);
  const rz = -Math.sin(veh.yaw);
  const emitCount = veh.speed > 5 ? 3 : 0;
  for (let e = 0; e < emitCount; e++) {
    const idx = veh.plumeIdx;
    veh.plumeIdx = (veh.plumeIdx + 1) % veh.plumeLife.length;
    const side = e % 2 === 0 ? 2.9 : -2.9;
    arr[idx * 3] = veh.pos.x - fx * 2.5 + rx * side;
    arr[idx * 3 + 1] = veh.pos.y + 0.5;
    arr[idx * 3 + 2] = veh.pos.z - fz * 2.5 + rz * side;
    veh.plumeVel[idx].set(-fx * 2.2 + (Math.random() - 0.5) * 3, 2.2 + Math.random() * 2.2, -fz * 2.2 + (Math.random() - 0.5) * 3);
    veh.plumeLife[idx] = 1.0;
  }
  for (let i = 0; i < veh.plumeLife.length; i++) {
    if (veh.plumeLife[i] <= 0) continue;
    veh.plumeLife[i] -= dt * 1.15;
    arr[i * 3] += veh.plumeVel[i].x * dt;
    arr[i * 3 + 1] += veh.plumeVel[i].y * dt;
    arr[i * 3 + 2] += veh.plumeVel[i].z * dt;
    if (veh.plumeLife[i] <= 0) arr[i * 3 + 1] = -50;
  }
  veh.plumeGeo.attributes.position.needsUpdate = true;
}
