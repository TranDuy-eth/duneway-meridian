// Expedition triangulation quests, cairns, and route logic.
export function createQuestState() {
  return initQuests();
}
export function updateQuestState(state, px, pz, triggerPress) {
  return evaluateQuests(state, px, pz, triggerPress);
}
export function getActiveTarget(state) {
  return resolveTarget(state);
}

import { LANDMARKS, CAIRNS } from './terrain.js';

function initQuests() {
  return {
    triangulated: new Set(),
    cairnsFound: new Set(),
    routePin: null, // optional custom map-clicked { x, z, name }
    toast: null, // { title, subtitle, timer }
    activeId: 'gate',
    completedAll: false,
  };
}

function resolveTarget(state) {
  if (state.routePin) {
    return { x: state.routePin.x, z: state.routePin.z, name: state.routePin.name || 'Plotted Route', color: '#f29f38', id: 'pin' };
  }
  const obelisks = LANDMARKS.filter(l => l.id !== 'astrolabe');
  const nextObelisk = obelisks.find(l => !state.triangulated.has(l.id));
  if (nextObelisk) return nextObelisk;
  return LANDMARKS.find(l => l.id === 'astrolabe');
}

function evaluateQuests(state, px, pz, triggerPress) {
  let events = [];

  for (const lm of LANDMARKS) {
    if (state.triangulated.has(lm.id)) continue;
    const d = Math.hypot(px - lm.x, pz - lm.z);
    if (d <= lm.radius + 3 || (triggerPress && d <= lm.radius + 14)) {
      if (lm.id === 'astrolabe' && state.triangulated.size < 4) {
        if (triggerPress) {
          state.toast = {
            title: 'MIRAGE ASTROLABE SEALED',
            subtitle: `Triangulate ${4 - state.triangulated.size} remaining obelisks first`,
            timer: 3.5,
          };
        }
        continue;
      }
      state.triangulated.add(lm.id);
      const count = state.triangulated.size;
      if (lm.id === 'astrolabe') {
        state.completedAll = true;
        state.toast = {
          title: 'EXPEDITION COMPLETE · 5 / 5',
          subtitle: 'The Mirage Astrolabe awakens across Duneway Basin',
          timer: 6.5,
        };
      } else {
        state.toast = {
          title: `TRIANGULATED: ${lm.name.toUpperCase()}`,
          subtitle: `Meridian Beacon Linked · ${count} / 5 Landmarks`,
          timer: 4.2,
        };
      }
      events.push({ type: 'triangulate', landmark: lm });
    }
  }

  for (const c of CAIRNS) {
    if (state.cairnsFound.has(c.id)) continue;
    if (Math.hypot(px - c.x, pz - c.z) < 11) {
      state.cairnsFound.add(c.id);
      state.toast = {
        title: `CAIRN DISCOVERED: ${c.name.toUpperCase()}`,
        subtitle: `Field Survey Relic · ${state.cairnsFound.size} / ${CAIRNS.length}`,
        timer: 3.4,
      };
      events.push({ type: 'cairn', cairn: c });
    }
  }

  if (state.routePin && Math.hypot(px - state.routePin.x, pz - state.routePin.z) < 12) {
    state.routePin = null;
  }

  const target = resolveTarget(state);
  state.activeId = target.id;
  return events;
}
