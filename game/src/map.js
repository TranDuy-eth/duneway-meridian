// Illuminated Field Atlas, minimap, Tailwind Corridors, Cairns & waypoints.
export function createCartography(m, w) {
  return buildMapRenderer(m, w);
}
export function renderMinimap(carto, state) {
  return drawMinimap(carto, state);
}
export function renderWorldMap(carto, state) {
  return drawWorldMap(carto, state);
}

import {LANDMARKS,TRAIL_PATHS,WIND_CORRIDORS,CAIRNS,getTerrainHeight,getBiomeAt} from './terrain.js';

const MAP_EXTENT=240;
const w2n=(wx,wz)=>({u:(wx+MAP_EXTENT)/(MAP_EXTENT*2),v:(wz+MAP_EXTENT)/(MAP_EXTENT*2)});

export function mapCanvasToWorld(clientX,clientY,canvas){
  const r=canvas.getBoundingClientRect();
  return{x:((clientX-r.left)/r.width*2-1)*MAP_EXTENT,z:((clientY-r.top)/r.height*2-1)*MAP_EXTENT};
}

function drawWindCorridors(ctx,w,h,full){
  for(const wc of WIND_CORRIDORS){
    const pts=wc.points.map(([x,z])=>{const n=w2n(x,z);return[n.u*w,n.v*h];});
    if(pts.length<2)continue;
    const hex='#'+(wc.color!==undefined?wc.color.toString(16).padStart(6,'0'):'62f2ff');
    const trace=()=>{
      ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
      for(let i=1;i<pts.length-1;i++)ctx.quadraticCurveTo(pts[i][0],pts[i][1],(pts[i][0]+pts[i+1][0])*.5,(pts[i][1]+pts[i+1][1])*.5);
      ctx.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
    };
    ctx.save();ctx.lineCap=ctx.lineJoin='round';
    ctx.strokeStyle=full?'rgba(42,168,198,.24)':'rgba(42,168,198,.30)';ctx.lineWidth=full?16:9;trace();ctx.stroke();
    ctx.strokeStyle=hex;ctx.globalAlpha=full?.85:.72;ctx.lineWidth=full?2.4:1.5;ctx.setLineDash(full?[10,7]:[5,4]);trace();ctx.stroke();
    ctx.setLineDash([]);ctx.fillStyle=hex;ctx.strokeStyle='rgba(18,36,52,.82)';ctx.lineWidth=full?1.4:.9;
    const cs=full?6.2:3.8,cnt=full?2:1;
    for(let i=0;i<pts.length-1;i++){
      const[ax,ay]=pts[i],[bx,by]=pts[i+1],ang=Math.atan2(by-ay,bx-ax);
      for(let k=1;k<=cnt;k++){
        const f=k/(cnt+1);ctx.save();ctx.translate(ax+(bx-ax)*f,ay+(by-ay)*f);ctx.rotate(ang);
        ctx.beginPath();ctx.moveTo(cs,0);ctx.lineTo(-cs*.7,-cs*.75);ctx.lineTo(-cs*.25,0);ctx.lineTo(-cs*.7,cs*.75);ctx.closePath();
        ctx.fill();ctx.stroke();ctx.restore();
      }
    }
    ctx.restore();
  }
}

function drawRegionLabel(ctx,text,wx,wz,size,color){
  const pt=w2n(wx,wz);ctx.save();
  ctx.font='italic 700 12px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=4.2;ctx.strokeStyle='rgba(248,236,208,.92)';ctx.strokeText(text,pt.u*size,pt.v*size);
  ctx.fillStyle=color;ctx.fillText(text,pt.u*size,pt.v*size);ctx.restore();
}

function buildBaseParchmentCanvas(size){
  const c=document.createElement('canvas');c.width=c.height=size;
  const ctx=c.getContext('2d'),img=ctx.createImageData(size,size),d=img.data;
  for(let py=0;py<size;py++){
    const wz=(py/(size-1)*2-1)*MAP_EXTENT;
    for(let px=0;px<size;px++){
      const wx=(px/(size-1)*2-1)*MAP_EXTENT,h=getTerrainHeight(wx,wz);
      const sh=Math.max(-24,Math.min(26,((getTerrainHeight(wx+3.2,wz)-h)+(getTerrainHeight(wx,wz+3.2)-h))*-14));
      const bm=getBiomeAt(wx,wz);
      let r=236,g=204,b=152;
      if(bm==='salt'){r=228;g=243;b=246;}
      else if(bm==='oasis'){r=34;g=186;b=178;}
      else if(bm==='oasisEdge'){r=82;g=166;b=112;}
      else if(bm==='cliff'){r=166;g=88;b=60;}
      else if(bm==='mesa'){r=206;g=128;b=82;}
      else if(bm==='trail'){r=216;g=156;b=98;}
      else{const t=Math.min(1,Math.max(0,h/14));r=238-t*28;g=210-t*44;b=156-t*46;}
      if((((h%5)+5)%5)<.38&&bm!=='salt'&&bm!=='oasis'){r-=32;g-=26;b-=22;}
      const vig=Math.max(0,(Math.hypot((px/size-.5)*2,(py/size-.5)*2)-.85)*.45),i=(py*size+px)*4;
      d[i]=Math.max(0,Math.min(255,r+sh-vig*70));d[i+1]=Math.max(0,Math.min(255,g+sh-vig*60));d[i+2]=Math.max(0,Math.min(255,b+sh-vig*50));d[i+3]=255;
    }
  }
  ctx.putImageData(img,0,0);
  ctx.strokeStyle='rgba(72,48,28,.16)';ctx.lineWidth=1;
  for(let i=1;i<6;i++){const p=i/6*size;ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,size);ctx.moveTo(0,p);ctx.lineTo(size,p);ctx.stroke();}
  ctx.save();ctx.strokeStyle='#6f3e1d';ctx.lineWidth=size>320?3:1.9;ctx.setLineDash(size>320?[8,6]:[4,3]);
  for(const path of TRAIL_PATHS){
    ctx.beginPath();path.forEach(([x,z],idx)=>{const{u,v}=w2n(x,z);idx?ctx.lineTo(u*size,v*size):ctx.moveTo(u*size,v*size);});ctx.stroke();
  }
  ctx.restore();
  if(size>320){
    ctx.save();ctx.strokeStyle='rgba(104,68,30,.55)';ctx.lineWidth=3;ctx.strokeRect(8,8,size-16,size-16);
    ctx.lineWidth=1.2;ctx.strokeRect(14,14,size-28,size-28);ctx.restore();
    drawRegionLabel(ctx,'MIRAGE SALT FLATS',-108,-54,size,'#234a5d');
    drawRegionLabel(ctx,'EMERALD OASIS',120,-2,size,'#15543e');
    drawRegionLabel(ctx,'OVERLOOK RIDGE',2,168,size,'#6e2e16');
  }
  return c;
}

function drawCairn(ctx,x,y,found,r){
  ctx.save();ctx.translate(x,y);ctx.beginPath();
  ctx.moveTo(0,-r);ctx.lineTo(r*.85,0);ctx.lineTo(0,r);ctx.lineTo(-r*.85,0);ctx.closePath();
  ctx.fillStyle=found?'#27e6d2':'#f0b848';ctx.fill();
  ctx.lineWidth=r>5?1.8:1.2;ctx.strokeStyle=found?'#0d2633':'#3a220c';ctx.stroke();
  ctx.fillStyle=found?'#fff':'#3a220c';ctx.beginPath();ctx.arc(0,0,r*.28,0,6.283);ctx.fill();ctx.restore();
}

function drawLandmarkIcon(ctx,x,y,lm,done,sc=1){
  ctx.save();ctx.translate(x,y);ctx.scale(sc,sc);
  ctx.beginPath();ctx.arc(0,0,done?11:9,0,6.283);ctx.fillStyle=done?'#152538':'#241c18';ctx.fill();
  ctx.lineWidth=2.4;ctx.strokeStyle=done?'#4bf5e6':lm.color;ctx.stroke();
  ctx.fillStyle=done?'#4bf5e6':lm.color;
  if(lm.icon==='astrolabe'){
    ctx.beginPath();ctx.arc(0,0,5.2,0,6.283);ctx.lineWidth=1.8;ctx.strokeStyle='#fff5cf';ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,2.2,0,6.283);ctx.fill();
  }else if(lm.icon==='gate'){ctx.fillRect(-4.2,-4.5,2.6,9);ctx.fillRect(1.6,-4.5,2.6,9);}
  else if(lm.icon==='tower'){ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,5);ctx.lineTo(-4,5);ctx.closePath();ctx.fill();}
  else if(lm.icon==='oasis'){ctx.beginPath();ctx.moveTo(0,-5.5);ctx.lineTo(5,0);ctx.lineTo(0,5.5);ctx.lineTo(-5,0);ctx.closePath();ctx.fill();}
  else{ctx.beginPath();ctx.arc(0,1,4.5,Math.PI,0);ctx.lineWidth=2.4;ctx.strokeStyle=done?'#4bf5e6':lm.color;ctx.stroke();}
  ctx.restore();
}

function drawCompassRose(ctx,cx,cy,r){
  ctx.save();ctx.translate(cx,cy);
  ctx.fillStyle='rgba(250,240,216,.9)';ctx.beginPath();ctx.arc(0,0,r+6,0,6.283);ctx.fill();
  ctx.strokeStyle='#6f4b23';ctx.lineWidth=1.8;ctx.stroke();ctx.beginPath();ctx.arc(0,0,r+2,0,6.283);ctx.lineWidth=.8;ctx.stroke();
  for(let i=0;i<8;i++){
    const len=i%2?r*.62:r;ctx.save();ctx.rotate(i*.7854);
    ctx.beginPath();ctx.moveTo(0,-len);ctx.lineTo(r*.18,0);ctx.lineTo(0,-r*.2);ctx.closePath();
    ctx.fillStyle=i===0?'#c8422b':i%2?'#856031':'#2e2115';ctx.fill();
    ctx.beginPath();ctx.moveTo(0,-len);ctx.lineTo(-r*.18,0);ctx.lineTo(0,-r*.2);ctx.closePath();
    ctx.fillStyle='#c89b4a';ctx.fill();ctx.restore();
  }
  ctx.font='bold 11px Georgia,serif';ctx.fillStyle='#2d1c0c';ctx.textAlign='center';ctx.fillText('N',0,-r-9);ctx.restore();
}

function buildMapRenderer(miniCanvas,worldCanvas){
  return{miniCanvas,worldCanvas,miniBase:buildBaseParchmentCanvas(240),worldBase:buildBaseParchmentCanvas(640)};
}

function drawLinks(ctx,w,h,tri,glow){
  const a=w2n(LANDMARKS.find(l=>l.id==='astrolabe').x,LANDMARKS.find(l=>l.id==='astrolabe').z);
  for(const lm of LANDMARKS)if(lm.id!=='astrolabe'&&tri.has(lm.id)){
    const p=w2n(lm.x,lm.z);ctx.save();ctx.strokeStyle=glow?'#25d8c8':'rgba(72,240,226,.72)';ctx.lineWidth=glow?3.2:1.6;
    if(glow){ctx.shadowColor='#25d8c8';ctx.shadowBlur=8;}
    ctx.beginPath();ctx.moveTo(p.u*w,p.v*h);ctx.lineTo(a.u*w,a.v*h);ctx.stroke();ctx.restore();
  }
}

function drawPlayer(ctx,w,h,px,pz,yaw,sc){
  const p=w2n(px,pz);ctx.save();ctx.translate(p.u*w,p.v*h);ctx.rotate(-yaw);ctx.scale(sc,sc);
  ctx.fillStyle='#fff';ctx.strokeStyle='#0c1c2e';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5.5,6);ctx.lineTo(0,3);ctx.lineTo(-5.5,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}

function drawMinimap(carto,state){
  const c=carto.miniCanvas,ctx=c.getContext('2d'),w=c.width,h=c.height;
  ctx.clearRect(0,0,w,h);ctx.save();ctx.beginPath();ctx.roundRect(0,0,w,h,14);ctx.clip();
  ctx.drawImage(carto.miniBase,0,0,w,h);drawWindCorridors(ctx,w,h,false);
  const t=state.activeTarget;
  if(t){
    const pin=t.id==='pin',p1=w2n(state.px,state.pz),p2=w2n(t.x,t.z);
    ctx.save();ctx.strokeStyle=pin?'#27e6f0':'#f5a524';ctx.lineWidth=2.4;ctx.setLineDash([5,4]);
    ctx.beginPath();ctx.moveTo(p1.u*w,p1.v*h);ctx.lineTo(p2.u*w,p2.v*h);ctx.stroke();
    if(pin){ctx.setLineDash([]);drawCairn(ctx,p2.u*w,p2.v*h,true,5.5);}ctx.restore();
  }
  drawLinks(ctx,w,h,state.quests.triangulated,false);
  for(const cr of CAIRNS){const p=w2n(cr.x,cr.z);drawCairn(ctx,p.u*w,p.v*h,state.quests.cairnsFound.has(cr.id),3.6);}
  for(const lm of LANDMARKS){const p=w2n(lm.x,lm.z);drawLandmarkIcon(ctx,p.u*w,p.v*h,lm,state.quests.triangulated.has(lm.id),.7);}
  if(!state.inVehicle){
    const vp=w2n(state.vx,state.vz);ctx.fillStyle='#f29f38';ctx.strokeStyle='#1b140d';ctx.lineWidth=1.5;
    ctx.fillRect(vp.u*w-4,vp.v*h-4,8,8);ctx.strokeRect(vp.u*w-4,vp.v*h-4,8,8);
  }
  drawPlayer(ctx,w,h,state.px,state.pz,state.yaw,1);ctx.restore();
}

function drawWorldMap(carto,state){
  const c=carto.worldCanvas,ctx=c.getContext('2d'),w=c.width,h=c.height;
  ctx.clearRect(0,0,w,h);ctx.drawImage(carto.worldBase,0,0,w,h);
  drawWindCorridors(ctx,w,h,true);
  drawLinks(ctx,w,h,state.quests.triangulated,true);
  const t=state.activeTarget;
  if(t){
    const pin=t.id==='pin',pp=w2n(state.px,state.pz),tp=w2n(t.x,t.z),col=pin?'#1fdde8':'#f28c1c';
    ctx.save();ctx.strokeStyle=col;ctx.lineWidth=3.8;ctx.setLineDash([10,7]);
    ctx.beginPath();ctx.moveTo(pp.u*w,pp.v*h);ctx.lineTo(tp.u*w,tp.v*h);ctx.stroke();ctx.setLineDash([]);
    ctx.lineWidth=2.6;ctx.beginPath();ctx.arc(tp.u*w,tp.v*h,pin?14:18,0,6.283);ctx.stroke();
    if(pin){
      drawCairn(ctx,tp.u*w,tp.v*h,true,8);ctx.font='bold 11px system-ui,sans-serif';ctx.fillStyle='#0e2230';
      ctx.beginPath();ctx.roundRect(tp.u*w-16,tp.v*h-30,32,16,4);ctx.fill();
      ctx.strokeStyle='#36f0fa';ctx.lineWidth=1.2;ctx.stroke();
      ctx.fillStyle='#e8fbff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('WP',tp.u*w,tp.v*h-22);
    }
    ctx.restore();
  }
  for(const cr of CAIRNS){const p=w2n(cr.x,cr.z);drawCairn(ctx,p.u*w,p.v*h,state.quests.cairnsFound.has(cr.id),6.8);}
  for(const lm of LANDMARKS){
    const p=w2n(lm.x,lm.z),done=state.quests.triangulated.has(lm.id);drawLandmarkIcon(ctx,p.u*w,p.v*h,lm,done,1.15);
    ctx.save();ctx.font='bold 12px system-ui,sans-serif';const lbl=`${lm.short}${done?' ✓':''}`,tw=ctx.measureText(lbl).width+12;
    const lx=p.u*w-tw/2,ly=p.v*h+16;ctx.fillStyle='rgba(22,26,38,.88)';ctx.beginPath();ctx.roundRect(lx,ly,tw,20,4);ctx.fill();
    ctx.strokeStyle=done?'#4bf5e6':lm.color;ctx.lineWidth=1.2;ctx.stroke();
    ctx.fillStyle='#fbf4e4';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(lbl,p.u*w,ly+10.5);ctx.restore();
  }
  const vp=w2n(state.vx,state.vz);ctx.save();ctx.translate(vp.u*w,vp.v*h);
  ctx.fillStyle='#f29f38';ctx.strokeStyle='#18130e';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(7,4);ctx.lineTo(0,7);ctx.lineTo(-7,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  drawPlayer(ctx,w,h,state.px,state.pz,state.yaw,1.3);
  drawCompassRose(ctx,w-54,h-54,28);

  ctx.save();ctx.fillStyle='rgba(22,26,38,.84)';ctx.beginPath();ctx.roundRect(22,h-46,224,24,6);ctx.fill();
  ctx.strokeStyle='rgba(235,192,92,.6)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.strokeStyle='#62f2ff';ctx.lineWidth=2.5;ctx.setLineDash([5,3]);ctx.beginPath();ctx.moveTo(32,h-34);ctx.lineTo(54,h-34);ctx.stroke();ctx.setLineDash([]);
  ctx.font='bold 10.5px system-ui,sans-serif';ctx.fillStyle='#e8f6ff';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('TAILWIND',60,h-34);
  drawCairn(ctx,132,h-34,false,5);ctx.fillStyle='#ffe9b2';ctx.fillText('CAIRN',142,h-34);
  drawCairn(ctx,188,h-34,true,5);ctx.fillStyle='#9cfcf0';ctx.fillText('FOUND',198,h-34);ctx.restore();
}
