// Exact parchment topographic map cache, minimap, and World Atlas.
export function createCartography(m, w) {
  return buildMapRenderer(m, w);
}
export function renderMinimap(carto, state) {
  return drawMinimap(carto, state);
}
export function renderWorldMap(carto, state) {
  return drawWorldMap(carto, state);
}

import { WORLD_RADIUS, LANDMARKS, TRAIL_PATHS, CAIRNS, getTerrainHeight, getBiomeAt } from './terrain.js';

const MAP_EXTENT = 240; // covers all 5 landmarks & canyons crisply

function worldToNorm(wx, wz) {
  return {
    u: (wx + MAP_EXTENT) / (MAP_EXTENT * 2),
    v: (wz + MAP_EXTENT) / (MAP_EXTENT * 2),
  };
}

export function mapCanvasToWorld(clientX, clientY, canvas) {
  const rect = canvas.getBoundingClientRect();
  const u = (clientX - rect.left) / rect.width;
  const v = (clientY - rect.top) / rect.height;
  return {
    x: (u * 2 - 1) * MAP_EXTENT,
    z: (v * 2 - 1) * MAP_EXTENT,
  };
}

function buildBaseParchmentCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Render exact elevation & biome matching the 3D world 1:1
  for (let py = 0; py < size; py++) {
    const wz = ((py / (size - 1)) * 2 - 1) * MAP_EXTENT;
    for (let px = 0; px < size; px++) {
      const wx = ((px / (size - 1)) * 2 - 1) * MAP_EXTENT;
      const h = getTerrainHeight(wx, wz);
      const hX = getTerrainHeight(wx + 3.2, wz);
      const hZ = getTerrainHeight(wx, wz + 3.2);
      const shade = Math.max(-24, Math.min(26, ((hX - h) + (hZ - h)) * -14));
      const biome = getBiomeAt(wx, wz);

      let r = 236;
      let g = 204;
      let b = 152;
      if (biome === 'salt') { r = 228; g = 243; b = 246; }
      else if (biome === 'oasis') { r = 34; g = 186; b = 178; }
      else if (biome === 'oasisEdge') { r = 82; g = 166; b = 112; }
      else if (biome === 'cliff') { r = 166; g = 88; b = 60; }
      else if (biome === 'mesa') { r = 206; g = 128; b = 82; }
      else if (biome === 'trail') { r = 216; g = 156; b = 98; }
      else {
        const t = Math.min(1, Math.max(0, h / 14));
        r = 238 - t * 28;
        g = 210 - t * 44;
        b = 156 - t * 46;
      }

      // Crisp elevation contour rings every 5m
      const frac = ((h % 5) + 5) % 5;
      const isContour = frac < 0.38 && biome !== 'salt' && biome !== 'oasis';
      if (isContour) {
        r -= 32;
        g -= 26;
        b -= 22;
      }

      // Subtle parchment edge vignette
      const edge = Math.hypot((px / size - 0.5) * 2, (py / size - 0.5) * 2);
      const vig = Math.max(0, (edge - 0.85) * 0.45);
      const i = (py * size + px) * 4;
      data[i] = Math.max(0, Math.min(255, r + shade - vig * 70));
      data[i + 1] = Math.max(0, Math.min(255, g + shade - vig * 60));
      data[i + 2] = Math.max(0, Math.min(255, b + shade - vig * 50));
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle brass cartographic lat/long grid
  ctx.strokeStyle = 'rgba(72, 48, 28, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const p = (i / 6) * size;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
  }

  // Meridian Trails as crisp dashed sepia roads
  ctx.save();
  ctx.strokeStyle = '#6f3e1d';
  ctx.lineWidth = size > 320 ? 3.2 : 2.1;
  ctx.setLineDash(size > 320 ? [8, 6] : [4, 3]);
  for (const path of TRAIL_PATHS) {
    ctx.beginPath();
    path.forEach(([x, z], idx) => {
      const { u, v } = worldToNorm(x, z);
      if (idx === 0) ctx.moveTo(u * size, v * size);
      else ctx.lineTo(u * size, v * size);
    });
    ctx.stroke();
  }
  ctx.restore();

  // Named biome map annotations on the full atlas
  if (size > 320) {
    ctx.save();
    ctx.font = 'italic 600 15px Georgia, serif';
    ctx.fillStyle = 'rgba(54, 78, 92, 0.85)';
    ctx.textAlign = 'center';
    const sPt = worldToNorm(-82, -62);
    ctx.fillText('MIRAGE SALT FLATS', sPt.u * size, sPt.v * size);
    ctx.fillStyle = 'rgba(26, 76, 60, 0.88)';
    const oPt = worldToNorm(118, -16);
    ctx.fillText('EMERALD OASIS', oPt.u * size, oPt.v * size);
    ctx.fillStyle = 'rgba(104, 52, 28, 0.78)';
    const rPt = worldToNorm(2, 166);
    ctx.fillText('OVERLOOK RIDGE', rPt.u * size, rPt.v * size);
    ctx.restore();
  }

  return c;
}

function drawLandmarkIcon(ctx, x, y, lm, done, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Outer halo ring
  ctx.beginPath();
  ctx.arc(0, 0, done ? 11 : 9, 0, Math.PI * 2);
  ctx.fillStyle = done ? '#152538' : '#241c18';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = done ? '#4bf5e6' : lm.color;
  ctx.stroke();

  // Inner geometric symbol
  ctx.fillStyle = done ? '#4bf5e6' : lm.color;
  if (lm.icon === 'astrolabe') {
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#fff5cf';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (lm.icon === 'gate') {
    ctx.fillRect(-4.2, -4.5, 2.6, 9);
    ctx.fillRect(1.6, -4.5, 2.6, 9);
  } else if (lm.icon === 'tower') {
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(4, 5); ctx.lineTo(-4, 5); ctx.closePath();
    ctx.fill();
  } else if (lm.icon === 'oasis') {
    ctx.beginPath();
    ctx.moveTo(0, -5.5); ctx.lineTo(5, 0); ctx.lineTo(0, 5.5); ctx.lineTo(-5, 0); ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 1, 4.5, Math.PI, 0);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = done ? '#4bf5e6' : lm.color;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCompassRose(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(250, 240, 216, 0.85)';
  ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6f4b23';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.22, 0);
    ctx.lineTo(0, -r * 0.22);
    ctx.closePath();
    ctx.fillStyle = i === 0 ? '#c8422b' : '#3a2b1c';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(-r * 0.22, 0);
    ctx.lineTo(0, -r * 0.22);
    ctx.closePath();
    ctx.fillStyle = '#c89b4a';
    ctx.fill();
    ctx.restore();
  }
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillStyle = '#2d1c0c';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -r - 7);
  ctx.restore();
}

function buildMapRenderer(miniCanvas, worldCanvas) {
  const miniBase = buildBaseParchmentCanvas(240);
  const worldBase = buildBaseParchmentCanvas(640);
  return { miniCanvas, worldCanvas, miniBase, worldBase };
}

function drawMinimap(carto, state) {
  const canvas = carto.miniCanvas;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 14);
  ctx.clip();

  ctx.drawImage(carto.miniBase, 0, 0, w, h);

  // Dashed golden route line to active target
  const target = state.activeTarget;
  if (target) {
    const p1 = worldToNorm(state.px, state.pz);
    const p2 = worldToNorm(target.x, target.z);
    ctx.save();
    ctx.strokeStyle = '#f5a524';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(p1.u * w, p1.v * h);
    ctx.lineTo(p2.u * w, p2.v * h);
    ctx.stroke();
    ctx.restore();
  }

  // Triangulation beams on map
  const astro = LANDMARKS.find(l => l.id === 'astrolabe');
  const aPt = worldToNorm(astro.x, astro.z);
  for (const lm of LANDMARKS) {
    if (lm.id !== 'astrolabe' && state.quests.triangulated.has(lm.id)) {
      const lp = worldToNorm(lm.x, lm.z);
      ctx.strokeStyle = 'rgba(72, 240, 226, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lp.u * w, lp.v * h);
      ctx.lineTo(aPt.u * w, aPt.v * h);
      ctx.stroke();
    }
  }

  for (const lm of LANDMARKS) {
    const pt = worldToNorm(lm.x, lm.z);
    drawLandmarkIcon(ctx, pt.u * w, pt.v * h, lm, state.quests.triangulated.has(lm.id), 0.7);
  }

  // Parked skimmer marker if on foot
  if (!state.inVehicle) {
    const vp = worldToNorm(state.vx, state.vz);
    ctx.fillStyle = '#f29f38';
    ctx.strokeStyle = '#1b140d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(vp.u * w - 4, vp.v * h - 4, 8, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Player directional heading arrow
  const pp = worldToNorm(state.px, state.pz);
  ctx.save();
  ctx.translate(pp.u * w, pp.v * h);
  ctx.rotate(-state.yaw);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0c1c2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(5.5, 6);
  ctx.lineTo(0, 3);
  ctx.lineTo(-5.5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawWorldMap(carto, state) {
  const canvas = carto.worldCanvas;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(carto.worldBase, 0, 0, w, h);

  // Completed triangulation arcs radiating to Mirage Astrolabe
  const astro = LANDMARKS.find(l => l.id === 'astrolabe');
  const aPt = worldToNorm(astro.x, astro.z);
  for (const lm of LANDMARKS) {
    if (lm.id !== 'astrolabe' && state.quests.triangulated.has(lm.id)) {
      const lp = worldToNorm(lm.x, lm.z);
      ctx.save();
      ctx.strokeStyle = '#25d8c8';
      ctx.lineWidth = 3.2;
      ctx.shadowColor = '#25d8c8';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(lp.u * w, lp.v * h);
      ctx.lineTo(aPt.u * w, aPt.v * h);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Active plotted route vector
  const target = state.activeTarget;
  if (target) {
    const pp = worldToNorm(state.px, state.pz);
    const tp = worldToNorm(target.x, target.z);
    ctx.save();
    ctx.strokeStyle = '#f28c1c';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.moveTo(pp.u * w, pp.v * h);
    ctx.lineTo(tp.u * w, tp.v * h);
    ctx.stroke();
    ctx.restore();

    // Target beacon ring
    ctx.save();
    ctx.strokeStyle = '#f28c1c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(tp.u * w, tp.v * h, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Wind cairn relic dots
  for (const c of CAIRNS) {
    const cp = worldToNorm(c.x, c.z);
    const found = state.quests.cairnsFound.has(c.id);
    ctx.fillStyle = found ? '#27d3b4' : 'rgba(240, 184, 78, 0.85)';
    ctx.strokeStyle = '#2b1c0e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cp.u * w, cp.v * h, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Landmark pins + legible parchment callout labels
  for (const lm of LANDMARKS) {
    const pt = worldToNorm(lm.x, lm.z);
    const done = state.quests.triangulated.has(lm.id);
    drawLandmarkIcon(ctx, pt.u * w, pt.v * h, lm, done, 1.15);

    ctx.save();
    ctx.font = 'bold 12px system-ui, sans-serif';
    const label = `${lm.short}${done ? ' ✓' : ''}`;
    const tw = ctx.measureText(label).width + 12;
    const lx = pt.u * w - tw / 2;
    const ly = pt.v * h + 16;
    ctx.fillStyle = 'rgba(22, 26, 38, 0.86)';
    ctx.beginPath(); ctx.roundRect(lx, ly, tw, 20, 4); ctx.fill();
    ctx.strokeStyle = done ? '#4bf5e6' : lm.color;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#fbf4e4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pt.u * w, ly + 10.5);
    ctx.restore();
  }

  // Skimmer icon
  const vp = worldToNorm(state.vx, state.vz);
  ctx.save();
  ctx.translate(vp.u * w, vp.v * h);
  ctx.fillStyle = '#f29f38';
  ctx.strokeStyle = '#18130e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(7, 4); ctx.lineTo(0, 7); ctx.lineTo(-7, 4); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();

  // Player arrow
  const pp = worldToNorm(state.px, state.pz);
  ctx.save();
  ctx.translate(pp.u * w, pp.v * h);
  ctx.rotate(-state.yaw);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#102033';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();

  drawCompassRose(ctx, w - 52, h - 52, 28);
}
