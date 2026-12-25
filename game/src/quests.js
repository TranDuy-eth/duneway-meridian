// Expedition triangulation quests, cairns, showcase progress & route logic.
export function createQuestState() {
  return { triangulated: new Set(), cairnsFound: new Set(), routePin: null, toast: null, activeId: 'gate', completedAll: false };
}
export function updateQuestState(state, px, pz, triggerPress) {
  return evaluateQuests(state, px, pz, triggerPress);
}
export function getActiveTarget(state) {
  return resolveTarget(state);
}
export function setShowcaseProgress(state, completedCount = 0, cairnsFoundCount = 0) {
  return applyShowcase(state, completedCount, cairnsFoundCount);
}

import {LANDMARKS,CAIRNS} from './terrain.js';

function applyShowcase(state,completedCount,cairnsFoundCount){
  state.triangulated.clear();state.cairnsFound.clear();
  const ord=[...LANDMARKS].sort((a,b)=>(a.order??0)-(b.order??0));
  for(let i=0;i<Math.max(0,Math.min(ord.length,completedCount|0));i++)state.triangulated.add(ord[i].id);
  for(let i=0;i<Math.max(0,Math.min(CAIRNS.length,cairnsFoundCount|0));i++)state.cairnsFound.add(CAIRNS[i].id);
  state.completedAll=state.triangulated.size>=LANDMARKS.length;
  const t=resolveTarget(state);state.activeId=t?t.id:'astrolabe';return state;
}

function resolveTarget(state){
  if(state.routePin)return{x:state.routePin.x,z:state.routePin.z,name:state.routePin.name||'Plotted Route',color:'#27e6f0',id:'pin'};
  return LANDMARKS.find(l=>l.id!=='astrolabe'&&!state.triangulated.has(l.id))||LANDMARKS.find(l=>l.id==='astrolabe');
}

function evaluateQuests(state,px,pz,triggerPress){
  const ev=[];
  for(const lm of LANDMARKS){
    if(state.triangulated.has(lm.id))continue;
    const d=Math.hypot(px-lm.x,pz-lm.z);
    if(d<=lm.radius+3||(triggerPress&&d<=lm.radius+14)){
      if(lm.id==='astrolabe'&&state.triangulated.size<4){
        if(triggerPress)state.toast={title:'MIRAGE ASTROLABE SEALED',subtitle:`Triangulate ${4-state.triangulated.size} remaining obelisks first`,timer:3.5};
        continue;
      }
      state.triangulated.add(lm.id);
      if(lm.id==='astrolabe'){state.completedAll=true;state.toast={title:'EXPEDITION COMPLETE · 5 / 5',subtitle:'The Mirage Astrolabe awakens across Duneway Basin',timer:6.5};}
      else state.toast={title:`TRIANGULATED: ${lm.name.toUpperCase()}`,subtitle:`Meridian Beacon Linked · ${state.triangulated.size} / 5 Landmarks`,timer:4.2};
      ev.push({type:'triangulate',landmark:lm});
    }
  }
  for(const c of CAIRNS){
    if(!state.cairnsFound.has(c.id)&&Math.hypot(px-c.x,pz-c.z)<11){
      state.cairnsFound.add(c.id);
      state.toast={title:`CAIRN DISCOVERED: ${c.name.toUpperCase()}`,subtitle:`Field Survey Relic · ${state.cairnsFound.size} / ${CAIRNS.length}`,timer:3.4};
      ev.push({type:'cairn',cairn:c});
    }
  }
  if(state.routePin&&Math.hypot(px-state.routePin.x,pz-state.routePin.z)<12)state.routePin=null;
  state.activeId=resolveTarget(state).id;return ev;
}
