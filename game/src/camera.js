// Third-person chase camera with terrain clearance guard.
export function createCameraRig(camera) {
  return makeRig(camera);
}
export function updateCameraRig(rig, dt, target, isDriving, input) {
  return stepRig(rig, dt, target, isDriving, input);
}
export function setCameraShowcase(rig, pos, lookAt, fov) {
  return applyShowcase(rig, pos, lookAt, fov);
}

import * as THREE from 'three';
import { getTerrainHeight } from './terrain.js';

function makeRig(camera) {
  return {
    camera,
    yaw: 0,
    pitch: 0.24,
    distance: 15,
    currentPos: camera.position.clone(),
    currentLook: new THREE.Vector3(0, 8, 54),
    showcase: null,
  };
}

function applyShowcase(rig, pos, lookAt, fov = 56) {
  rig.showcase = { pos: new THREE.Vector3(...pos), lookAt: new THREE.Vector3(...lookAt), fov };
  rig.camera.position.copy(rig.showcase.pos);
  rig.camera.fov = fov;
  rig.camera.updateProjectionMatrix();
  rig.camera.lookAt(rig.showcase.lookAt);
}

function stepRig(rig, dt, target, isDriving, input) {
  if (rig.showcase) {
    rig.camera.position.copy(rig.showcase.pos);
    rig.camera.lookAt(rig.showcase.lookAt);
    return;
  }

  // Smooth mouse-orbit drag or gentle trailing follow while sailing
  if (input.lookDX !== 0 || input.lookDY !== 0) {
    rig.yaw -= input.lookDX * 0.0042;
    rig.pitch = Math.max(0.06, Math.min(0.88, rig.pitch + input.lookDY * 0.0034));
    input.lookDX = 0;
    input.lookDY = 0;
  } else if (isDriving && Math.abs(target.speed) > 2) {
    let diff = target.yaw - rig.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    rig.yaw += diff * Math.min(1, dt * 3.8);
  }

  const desiredDist = isDriving ? 19.5 + Math.min(6, target.speed * 0.14) : 11.8;
  rig.distance += (desiredDist - rig.distance) * Math.min(1, dt * 5);
  const desiredFov = isDriving ? 58 + Math.min(14, target.speed * 0.28) : 54;
  rig.camera.fov += (desiredFov - rig.camera.fov) * Math.min(1, dt * 4);
  rig.camera.updateProjectionMatrix();

  const elev = isDriving ? 5.2 : 3.2;
  const cx = target.pos.x + Math.sin(rig.yaw) * rig.distance * Math.cos(rig.pitch);
  const cz = target.pos.z + Math.cos(rig.yaw) * rig.distance * Math.cos(rig.pitch);
  let cy = target.pos.y + elev + Math.sin(rig.pitch) * rig.distance * 0.85;

  // Hard invariant: camera NEVER clips into desert dunes or mesas
  const groundAtCam = getTerrainHeight(cx, cz);
  if (cy < groundAtCam + 2.2) cy = groundAtCam + 2.2;

  const alpha = Math.min(1, dt * 7.5);
  rig.currentPos.x += (cx - rig.currentPos.x) * alpha;
  rig.currentPos.y += (cy - rig.currentPos.y) * alpha;
  rig.currentPos.z += (cz - rig.currentPos.z) * alpha;

  const lookAhead = isDriving ? 10.5 : 4.2;
  const lx = target.pos.x - Math.sin(rig.yaw) * lookAhead;
  const lz = target.pos.z - Math.cos(rig.yaw) * lookAhead;
  const ly = target.pos.y + (isDriving ? 3.8 : 2.9);
  rig.currentLook.x += (lx - rig.currentLook.x) * alpha;
  rig.currentLook.y += (ly - rig.currentLook.y) * alpha;
  rig.currentLook.z += (lz - rig.currentLook.z) * alpha;

  rig.camera.position.copy(rig.currentPos);
  rig.camera.lookAt(rig.currentLook);
}
