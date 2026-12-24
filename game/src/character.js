// Articulated desert cartographer, scarf, sun-staff, and movement.
export function createCharacter(scene) {
  return buildCartographer(scene);
}
export function updateCharacter(char, dt, input, camYaw, worldState) {
  return stepCartographer(char, dt, input, camYaw, worldState);
}

import * as THREE from 'three';
import { getTerrainHeight, WORLD_RADIUS } from './terrain.js';

function buildCartographer(scene) {
  const root = new THREE.Group();

  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf4ead4, roughness: 0.78 });
  const indigoMat = new THREE.MeshStandardMaterial({ color: 0x20355d, roughness: 0.72 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xf29f38, roughness: 0.68 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.85 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b450, roughness: 0.32, metalness: 0.82 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc98f63, roughness: 0.72 });
  const orbMat = new THREE.MeshStandardMaterial({ color: 0x56f5e6, emissive: 0x22d6c4, emissiveIntensity: 1.8, roughness: 0.15 });

  // Ground contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 16),
    new THREE.MeshBasicMaterial({ color: 0x2a1808, transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.08;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);

  // Tunic skirt / lower robe
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.68, 1.15, 10), indigoMat);
  robe.position.y = 1.05;
  robe.castShadow = true;
  body.add(robe);

  // Ivory desert cloak torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.44, 0.92, 10), ivoryMat);
  torso.position.y = 1.72;
  torso.castShadow = true;
  body.add(torso);

  // Saffron shoulder mantle
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.56, 0.36, 10), saffronMat);
  mantle.position.y = 2.02;
  mantle.castShadow = true;
  body.add(mantle);

  // Leather backpack satchel + brass compass cylinder
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.36), leatherMat);
  pack.position.set(0, 1.78, 0.42);
  pack.castShadow = true;
  body.add(pack);
  const scrollTube = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.88, 8), brassMat);
  scrollTube.rotation.z = Math.PI * 0.5;
  scrollTube.position.set(0, 2.18, 0.44);
  body.add(scrollTube);

  // Head + explorer hood/hat + amber goggles
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), skinMat);
  head.position.y = 2.52;
  head.castShadow = true;
  body.add(head);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.08, 14), indigoMat);
  brim.position.y = 2.74;
  brim.castShadow = true;
  body.add(brim);
  const hatTop = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.52, 12), ivoryMat);
  hatTop.position.y = 3.0;
  hatTop.castShadow = true;
  body.add(hatTop);

  // Goggles facing -Z forward
  const goggle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.18), brassMat);
  goggle.position.set(0, 2.58, -0.3);
  body.add(goggle);

  // Articulated legs
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.58, 4, 8), leatherMat);
  legL.position.set(-0.22, 0.52, 0);
  legL.castShadow = true;
  body.add(legL);
  const legR = legL.clone();
  legR.position.x = 0.22;
  body.add(legR);

  // Articulated arms (right arm holds glowing Meridian Sun-Staff)
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.56, 4, 8), ivoryMat);
  armL.position.set(-0.62, 1.72, 0);
  armL.rotation.z = 0.16;
  armL.castShadow = true;
  body.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.62, 1.92, 0);
  const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.56, 4, 8), ivoryMat);
  armMesh.position.y = -0.22;
  armMesh.castShadow = true;
  armR.add(armMesh);

  const staff = new THREE.Group();
  staff.position.set(0.12, -0.45, -0.22);
  staff.rotation.x = 0.18;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 3.3, 8), brassMat);
  pole.position.y = 0.7;
  pole.castShadow = true;
  staff.add(pole);
  const staffRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 18), brassMat);
  staffRing.position.y = 2.5;
  staff.add(staffRing);
  const staffOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), orbMat);
  staffOrb.position.y = 2.5;
  staff.add(staffOrb);
  armR.add(staff);
  body.add(armR);

  // Dynamic billowing saffron scarf segments draping gracefully +Z behind shoulders
  const scarfSegs = [];
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(0.3 - i * 0.05, 0.055, 0.42),
      i % 2 === 0 ? saffronMat : indigoMat
    );
    seg.position.set(0, 2.15 - i * 0.22, 0.44 + i * 0.3);
    seg.rotation.x = 0.38 + i * 0.08;
    seg.castShadow = true;
    body.add(seg);
    scarfSegs.push(seg);
  }

  scene.add(root);

  const startX = -3.8;
  const startZ = 128;
  const startY = getTerrainHeight(startX, startZ);
  root.position.set(startX, startY, startZ);

  return {
    root,
    body,
    legL,
    legR,
    armL,
    armR,
    scarfSegs,
    staffOrb,
    pos: root.position,
    vel: new THREE.Vector3(),
    yaw: 0, // 0 faces -Z forward toward Twin Monolith Gate
    grounded: true,
    onFoot: true,
    stamina: 100,
    phase: 0,
    speed: 0,
    setTransform(x, z, yaw) {
      const y = getTerrainHeight(x, z);
      this.pos.set(x, y, z);
      this.yaw = yaw;
      this.root.rotation.y = yaw;
      this.vel.set(0, 0, 0);
      this.grounded = true;
    },
  };
}

function stepCartographer(char, dt, input, camYaw, worldState) {
  if (!char.onFoot) {
    char.root.visible = false;
    return;
  }
  char.root.visible = true;

  // Compute horizontal move vector relative to camera yaw (+X right, -Z forward)
  const forwardX = -Math.sin(camYaw);
  const forwardZ = -Math.cos(camYaw);
  const rightX = Math.cos(camYaw);
  const rightZ = -Math.sin(camYaw);

  let mx = 0;
  let mz = 0;
  if (input.forward) { mx += forwardX; mz += forwardZ; }
  if (input.back) { mx -= forwardX; mz -= forwardZ; }
  if (input.right) { mx += rightX; mz += rightZ; }
  if (input.left) { mx -= rightX; mz -= rightZ; }

  const mLen = Math.hypot(mx, mz);
  const sprinting = input.sprint && char.stamina > 4 && mLen > 0.01;
  const maxSpeed = sprinting ? 18.5 : 11.2;

  if (mLen > 0.01) {
    mx /= mLen;
    mz /= mLen;
    const accel = char.grounded ? 42 : 16;
    char.vel.x += (mx * maxSpeed - char.vel.x) * Math.min(1, accel * dt);
    char.vel.z += (mz * maxSpeed - char.vel.z) * Math.min(1, accel * dt);
    // Align facing yaw so -Z points along (mx, mz)
    const targetYaw = Math.atan2(-mx, -mz);
    let diff = targetYaw - char.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    char.yaw += diff * Math.min(1, dt * 11);
    if (sprinting) char.stamina = Math.max(0, char.stamina - dt * 26);
  } else {
    const drag = char.grounded ? 12 : 2;
    char.vel.x *= Math.max(0, 1 - drag * dt);
    char.vel.z *= Math.max(0, 1 - drag * dt);
    char.stamina = Math.min(100, char.stamina + dt * 22);
  }

  if (input.jump && char.grounded) {
    char.vel.y = 11.5;
    char.grounded = false;
  }

  // Gravity & terrain collision clamp
  char.vel.y -= 28 * dt;
  char.pos.x += char.vel.x * dt;
  char.pos.z += char.vel.z * dt;
  char.pos.y += char.vel.y * dt;

  const r = Math.hypot(char.pos.x, char.pos.z);
  const maxR = WORLD_RADIUS - 26;
  if (r > maxR) {
    char.pos.x = (char.pos.x / r) * maxR;
    char.pos.z = (char.pos.z / r) * maxR;
  }

  const gy = getTerrainHeight(char.pos.x, char.pos.z);
  if (char.pos.y <= gy) {
    char.pos.y = gy;
    char.vel.y = 0;
    char.grounded = true;
  }

  char.root.rotation.y = char.yaw;
  char.speed = Math.hypot(char.vel.x, char.vel.z);

  // Expressive walk/run cycle + billowing scarf animation
  const t = worldState.time;
  if (char.speed > 0.6 && char.grounded) {
    char.phase += dt * (char.speed * 0.72);
    const swing = Math.sin(char.phase) * 0.65;
    char.legL.rotation.x = swing;
    char.legR.rotation.x = -swing;
    char.armL.rotation.x = -swing * 0.8;
    char.armR.rotation.x = swing * 0.45 - 0.12;
    char.body.position.y = Math.abs(Math.sin(char.phase * 2)) * 0.1;
  } else {
    char.legL.rotation.x *= 0.85;
    char.legR.rotation.x *= 0.85;
    char.armL.rotation.x *= 0.85;
    char.armR.rotation.x = Math.sin(t * 2.0) * 0.05;
    char.body.position.y = Math.sin(t * 2.1) * 0.03;
  }

  for (let i = 0; i < char.scarfSegs.length; i++) {
    const seg = char.scarfSegs[i];
    const gust = 0.05 + char.speed * 0.018;
    seg.position.x = Math.sin(t * 4.8 - i * 0.85) * (0.06 + i * gust);
    seg.position.y = 2.15 - i * (char.speed > 5 ? 0.1 : 0.22) + Math.cos(t * 5.2 - i) * 0.03;
    seg.rotation.y = Math.sin(t * 4.8 - i * 0.85) * 0.25;
  }
  char.staffOrb.rotation.y = t * 2.4;
}
