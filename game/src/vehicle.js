// Sculpted Desert Dhow Catamaran Sand-Skimmer, lateen sail, and wake VFX.
export function createSandSkimmer(scene) {
  return buildSkimmer(scene);
}
export function updateSandSkimmer(veh, dt, input, camYaw, worldState) {
  return stepSkimmer(veh, dt, input, camYaw, worldState);
}

import * as THREE from 'three';
import {getTerrainHeight,getBiomeAt,WIND_CORRIDORS,WORLD_RADIUS} from './terrain.js';

const mkC=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')];};
const mkTex=(c,srgb)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
const mMesh=(g,m,x=0,y=0,z=0,cs=false)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cs;return o;};

function makeSailTexture(){
  const[c,x]=mkC(512,512),g=x.createLinearGradient(0,0,0,512);
  g.addColorStop(0,'#ffdc70');g.addColorStop(.45,'#f59c2a');g.addColorStop(.85,'#dc6322');g.addColorStop(1,'#b94418');
  x.fillStyle=g;x.fillRect(0,0,512,512);
  x.strokeStyle='rgba(130,54,16,.14)';x.lineWidth=2;
  for(let y=0;y<512;y+=8){x.beginPath();x.moveTo(0,y);x.lineTo(512,y);x.stroke();}
  x.strokeStyle='rgba(92,38,12,.38)';x.lineWidth=5;
  for(const y of[118,224,342,438]){x.beginPath();x.moveTo(0,y);x.lineTo(512,y);x.stroke();}
  x.fillStyle='#fbf0d4';x.fillRect(0,294,512,42);
  x.fillStyle='#194585';x.fillRect(0,344,512,34);
  x.fillStyle='#f2be52';x.fillRect(0,286,512,8);x.fillRect(0,378,512,8);
  x.save();x.translate(228,178);
  x.fillStyle='rgba(255,248,224,.16)';x.beginPath();x.arc(0,0,82,0,6.283);x.fill();
  x.strokeStyle='#fff6dc';x.lineWidth=8;x.beginPath();x.arc(0,0,74,0,6.283);x.stroke();
  x.strokeStyle='#194585';x.lineWidth=4;x.beginPath();x.arc(0,0,56,0,6.283);x.stroke();
  x.strokeStyle='#fff6dc';x.lineWidth=6;x.beginPath();x.moveTo(0,-96);x.lineTo(0,96);x.moveTo(-70,0);x.lineTo(70,0);x.stroke();
  x.fillStyle='#fff7e0';x.beginPath();
  for(let i=0;i<8;i++){const a=i*.7854,r=i%2?16:48;i?x.lineTo(Math.cos(a)*r,Math.sin(a)*r):x.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
  x.closePath();x.fill();
  x.fillStyle='#194585';x.beginPath();x.arc(0,0,10,0,6.283);x.fill();x.restore();
  x.strokeStyle='#6c2d12';x.lineWidth=14;x.strokeRect(7,7,498,498);
  return mkTex(c,1);
}

function makeWoodTexture(){
  const[c,x]=mkC(128,128);x.fillStyle='#753f22';x.fillRect(0,0,128,128);
  for(let i=0;i<16;i++){x.fillStyle=i%2?'rgba(176,104,56,.2)':'rgba(46,22,10,.28)';x.fillRect(0,i*8,128,4);}
  const t=mkTex(c,1);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}

function makePuffTexture(){
  const[c,x]=mkC(64,64),g=x.createRadialGradient(32,32,4,32,32,30);
  g.addColorStop(0,'rgba(255,248,228,.92)');g.addColorStop(.5,'rgba(244,218,176,.48)');g.addColorStop(1,'rgba(244,218,176,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);return mkTex(c);
}

function makeSoftShadowTex(){
  const[c,x]=mkC(64,64),g=x.createRadialGradient(32,32,4,32,32,30);
  g.addColorStop(0,'rgba(28,14,4,.55)');g.addColorStop(.6,'rgba(28,14,4,.22)');g.addColorStop(1,'rgba(28,14,4,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);return mkTex(c);
}

function makeWakeTexture(){
  const[c,x]=mkC(64,128),g=x.createLinearGradient(0,0,0,128),gx=x.createLinearGradient(0,0,64,0);
  g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.45,'rgba(180,250,245,.45)');g.addColorStop(1,'rgba(120,240,235,0)');
  gx.addColorStop(0,'rgba(0,0,0,0)');gx.addColorStop(.5,'#fff');gx.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g;x.fillRect(0,0,64,128);x.globalCompositeOperation='destination-in';x.fillStyle=gx;x.fillRect(0,0,64,128);
  return mkTex(c);
}

function makeDhowHullGeo(){
  const st=[[-4.45,.04,1.18,1.62],[-3.55,.46,.72,1.48],[-2.35,.96,.36,1.38],[-.95,1.24,.28,1.32],[.55,1.26,.28,1.32],[1.95,1.06,.36,1.40],[3.10,.74,.60,1.54]];
  const verts=[],uvs=[],idx=[],n=7;
  for(let s=0;s<st.length;s++){
    const[z,w,b,t]=st[s],m=(b+t)*.48,pts=[[-w,t],[-w*.82,m],[-w*.38,b+.08],[0,b],[w*.38,b+.08],[w*.82,m],[w,t]];
    for(let k=0;k<n;k++){verts.push(pts[k][0],pts[k][1],z);uvs.push(k/(n-1),s/(st.length-1)*2);}
  }
  for(let s=0;s<st.length-1;s++)for(let k=0;k<n-1;k++){
    const a=s*n+k,b=(s+1)*n+k;idx.push(a,a+1,b,a+1,b+1,b);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(idx);g.computeVertexNormals();return g;
}

function makeSkiGeo(){
  const s=new THREE.Shape();
  s.moveTo(-3.45,.78);s.quadraticCurveTo(-2.55,.04,-1.65,0);s.lineTo(2.45,0);
  s.quadraticCurveTo(3.02,.02,3.28,.28);s.lineTo(3.15,.42);s.quadraticCurveTo(2.85,.22,2.38,.22);
  s.lineTo(-1.58,.22);s.quadraticCurveTo(-2.35,.25,-3.22,.90);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:.62,bevelEnabled:true,bevelThickness:.06,bevelSize:.04,bevelSegments:2,curveSegments:14});
  g.translate(0,0,-.31);g.rotateY(-Math.PI*.5);return g;
}

function makeRigLine(a,b,r,mat){
  const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),d=vb.clone().sub(va);
  const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),5),mat);
  o.position.copy(va).add(vb).multiplyScalar(.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;
}

function buildSkimmer(scene){
  const root=new THREE.Group(),hullPivot=new THREE.Group();
  hullPivot.position.y=.02;root.add(hullPivot);

  const walnut=new THREE.MeshStandardMaterial({map:makeWoodTexture(),color:0xb0744e,roughness:.62,metalness:.08,side:2});
  const ivory=new THREE.MeshStandardMaterial({color:0xf8eed8,roughness:.46,metalness:.1});
  const brass=new THREE.MeshStandardMaterial({color:0xeec058,roughness:.24,metalness:.88});
  const cobalt=new THREE.MeshStandardMaterial({color:0x1b4585,roughness:.54,side:2});
  const leather=new THREE.MeshStandardMaterial({color:0x5c331a,roughness:.78});
  const saffron=new THREE.MeshStandardMaterial({color:0xf29f38,roughness:.65});
  const rope=new THREE.MeshStandardMaterial({color:0xd4b483,roughness:.82});
  const glass=new THREE.MeshStandardMaterial({color:0x76e8e0,transparent:true,opacity:.44,roughness:.08,metalness:.3,side:2});
  const sailMat=new THREE.MeshStandardMaterial({map:makeSailTexture(),emissive:0xc96212,emissiveIntensity:.36,roughness:.54,side:2});
  const glow=new THREE.MeshStandardMaterial({color:0x56f7e8,emissive:0x1fd4c4,emissiveIntensity:1.65,roughness:.12});
  const wakeMat=new THREE.MeshBasicMaterial({map:makeWakeTexture(),color:0x72f6ee,transparent:true,opacity:0,side:2,depthWrite:false,blending:THREE.AdditiveBlending});
  const shMat=new THREE.MeshBasicMaterial({map:makeSoftShadowTex(),transparent:true,opacity:.55,depthWrite:false});

  const cSh=mMesh(new THREE.PlaneGeometry(3.2,8.2),shMat,0,.04,-.3);cSh.rotation.x=-Math.PI/2;hullPivot.add(cSh);

  // Tapered dhow hull, ivory deck inlay, transom, brass rails & bowsprit lantern
  const hull=mMesh(makeDhowHullGeo(),walnut,0,0,0,1);hull.receiveShadow=true;hullPivot.add(hull);
  const ds=new THREE.Shape();
  ds.moveTo(0,-4.25);ds.quadraticCurveTo(1.22,-2.1,1.2,0.55);ds.quadraticCurveTo(1.06,2.15,.72,3.06);
  ds.lineTo(-.72,3.06);ds.quadraticCurveTo(-1.06,2.15,-1.2,.55);ds.quadraticCurveTo(-1.22,-2.1,0,-4.25);
  const dg=new THREE.ExtrudeGeometry(ds,{depth:.12,bevelEnabled:false});dg.rotateX(Math.PI*.5);
  const deck=mMesh(dg,ivory,0,1.4,0);deck.receiveShadow=true;hullPivot.add(deck);
  hullPivot.add(mMesh(new THREE.BoxGeometry(1.48,.94,.18),walnut,0,1.08,3.08,1));

  for(const s of[-1,1]){
    const rc=new THREE.CatmullRomCurve3([
      new THREE.Vector3(s*.06,1.62,-4.38),new THREE.Vector3(s*.56,1.5,-3.3),
      new THREE.Vector3(s*1.18,1.4,-1.3),new THREE.Vector3(s*1.24,1.38,.55),new THREE.Vector3(s*.76,1.56,3.05),
    ]);
    hullPivot.add(mMesh(new THREE.TubeGeometry(rc,20,.065,6,false),brass,0,0,0,1));
  }
  const sprit=mMesh(new THREE.CylinderGeometry(.05,.11,2.9,8),brass,0,1.98,-4.95,1);sprit.rotation.x=Math.PI*.42;hullPivot.add(sprit);
  hullPivot.add(mMesh(new THREE.OctahedronGeometry(.18,0),glow,0,2.34,-6.22));

  // Windscreen canopy, leather seat & brass tiller helm
  const scr=mMesh(new THREE.CylinderGeometry(.92,.96,.56,14,1,true,-Math.PI*.36,Math.PI*.72),glass,0,1.66,.44);
  scr.rotation.set(.28,Math.PI,0);hullPivot.add(scr);
  const rim=mMesh(new THREE.TorusGeometry(.92,.04,6,18,Math.PI*.72),brass,0,.28,0);rim.rotation.set(Math.PI*.5,0,Math.PI*.14);scr.add(rim);
  hullPivot.add(mMesh(new THREE.BoxGeometry(1.12,.22,.82),leather,0,1.48,1.25));
  const sb=mMesh(new THREE.BoxGeometry(1.1,.62,.16),leather,0,1.78,1.64);sb.rotation.x=-.18;hullPivot.add(sb);
  hullPivot.add(mMesh(new THREE.CylinderGeometry(.055,.075,.65,8),brass,0,1.68,.58));
  hullPivot.add(mMesh(new THREE.BoxGeometry(.92,.06,.08),walnut,0,1.98,.58));

  // Arched brass outriggers, curved twin sand-ski runners & wake ribbons
  const skiGeo=makeSkiGeo(),wakeMeshes=[];
  for(const s of[-1,1]){
    const sx=s*2.95;
    for(const az of[-.95,1.25]){
      const ac=new THREE.CatmullRomCurve3([new THREE.Vector3(s*.92,1.2,az),new THREE.Vector3(s*1.95,1.54,az),new THREE.Vector3(sx,.85,az),new THREE.Vector3(sx,.2,az)]);
      hullPivot.add(mMesh(new THREE.TubeGeometry(ac,12,.1,7,false),brass,0,0,0,1));
      hullPivot.add(makeRigLine([s*1.02,.55,az],[sx,.36,az],.045,walnut));
    }
    const ski=mMesh(skiGeo,ivory,sx,0,0,1);ski.receiveShadow=true;hullPivot.add(ski);
    hullPivot.add(mMesh(new THREE.BoxGeometry(.16,.1,4.1),brass,sx,.28,.35));
    hullPivot.add(mMesh(new THREE.BoxGeometry(.12,.09,3.6),glow,sx,.32,.42));
    const ss=mMesh(new THREE.PlaneGeometry(1.5,6.8),shMat,sx,.03,.1);ss.rotation.x=-Math.PI/2;hullPivot.add(ss);
    const wk=mMesh(new THREE.PlaneGeometry(.72,9.5),wakeMat,sx,.14,7.6);wk.rotation.x=-Math.PI/2;hullPivot.add(wk);wakeMeshes.push(wk);
  }

  // Seated Cartographer rider (visible when riding)
  const rider=new THREE.Group();rider.position.set(0,1.56,1.18);
  rider.add(mMesh(new THREE.CylinderGeometry(.32,.48,.88,10),cobalt,0,.44,0));
  rider.add(mMesh(new THREE.CylinderGeometry(.42,.46,.28,10),saffron,0,.8,0));
  rider.add(mMesh(new THREE.SphereGeometry(.26,10,8),new THREE.MeshStandardMaterial({color:0xc98f63,roughness:.7}),0,1.12,0));
  rider.add(mMesh(new THREE.CylinderGeometry(.56,.6,.06,12),cobalt,0,1.3,0));
  rider.add(mMesh(new THREE.CylinderGeometry(.24,.3,.28,10),ivory,0,1.44,0));
  const rs=mMesh(new THREE.BoxGeometry(.24,.06,.92),saffron,0,.84,.56);rs.rotation.x=.22;rider.add(rs);
  rider.visible=false;hullPivot.add(rider);

  // Rear solar thruster ring with radial vanes & plasma core
  hullPivot.add(mMesh(new THREE.TorusGeometry(.92,.14,10,26),brass,0,1.72,3.28));
  for(let i=0;i<6;i++){
    const a=i/6*Math.PI*2,v=mMesh(new THREE.BoxGeometry(.06,.86,.1),brass,Math.cos(a)*.44,1.72+Math.sin(a)*.44,3.26);
    v.rotation.z=a+Math.PI*.5;hullPivot.add(v);
  }
  const core=mMesh(new THREE.CircleGeometry(.76,18),glow,0,1.72,3.24);hullPivot.add(core);

  // Towering brass mast, lateen sail (bx in [-0.4,3.7], by in [1.0,7.9]), boom, jib & pennant
  const mastPivot=new THREE.Group();mastPivot.position.set(0,1.38,-.58);
  mastPivot.add(mMesh(new THREE.CylinderGeometry(.09,.18,8.9,10),brass,0,4.35,0,1));

  const sg=new THREE.PlaneGeometry(4.5,7.5,12,12),sp=sg.attributes.position;
  for(let i=0;i<sp.count;i++){
    const sx=sp.getX(i),sy=sp.getY(i),tY=(sy+3.75)/7.5;
    sp.setXYZ(i,(sx+2.25)*(1-tY*.78)+tY*.5-.12,sy+4.45,.14);
  }
  sg.computeVertexNormals();
  const sailBasePos=Float32Array.from(sg.attributes.position.array);
  const mainSail=mMesh(sg,sailMat,0,0,0,1);mainSail.rotation.y=Math.PI*.34;mastPivot.add(mainSail);

  const boom=mMesh(new THREE.CylinderGeometry(.06,.08,4.6,8),walnut,1.0,.72,-1.82);
  boom.rotation.set(0,Math.PI*.34,Math.PI*.5);mastPivot.add(boom);

  const js=new THREE.Shape();js.moveTo(0,.6);js.lineTo(-4.8,1);js.quadraticCurveTo(-2.1,4.2,-.05,7.2);js.closePath();
  const jg=new THREE.ShapeGeometry(js,8);jg.rotateY(-Math.PI*.5);
  mastPivot.add(mMesh(jg,cobalt,0,0,-.18,1));

  const ps=new THREE.Shape();ps.moveTo(0,.28);ps.lineTo(2.4,.06);ps.lineTo(1.85,0);ps.lineTo(2.4,-.14);ps.lineTo(0,-.28);ps.closePath();
  const pennant=mMesh(new THREE.ShapeGeometry(ps),new THREE.MeshBasicMaterial({color:0xe64538,side:2}),0,8.62,.02);
  pennant.rotation.y=-Math.PI*.5;mastPivot.add(pennant);
  hullPivot.add(mastPivot);

  for(const[a,b,r]of[[[0,9.6,-.58],[0,2.34,-6.18],.022],[[0,9.2,-.58],[0,1.85,3.05],.022],[[0,8.2,-.58],[-2.9,.85,0],.02],[[0,8.2,-.58],[2.9,.85,0],.02]])
    hullPivot.add(makeRigLine(a,b,r,rope));

  scene.add(root);

  // Dual rooster-tail sand/salt plume particles
  const pN=120,pPos=new Float32Array(pN*3),pVel=[],pLife=new Float32Array(pN);
  for(let i=0;i<pN;i++){pVel.push(new THREE.Vector3());pPos[i*3+1]=-50;}
  const plumeGeo=new THREE.BufferGeometry();plumeGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
  const plumeMat=new THREE.PointsMaterial({map:makePuffTexture(),color:0xf4dfb4,size:2.9,transparent:true,opacity:.45,depthWrite:false});
  scene.add(new THREE.Points(plumeGeo,plumeMat));

  root.position.set(3.2,getTerrainHeight(3.2,124.5),124.5);root.rotation.y=-.22;
  const veh={
    root,hullPivot,mastPivot,mainSail,sailBasePos,pennant,rider,core,wakeMeshes,wakeMat,
    plumeGeo,plumeVel:pVel,plumeLife:pLife,plumeMat,plumeIdx:0,
    pos:root.position,vel:new THREE.Vector3(),yaw:-.22,speed:0,occupied:false,boost:100,
    surgeTimer:0,inWindCorridor:false,inTailwind:false,windName:'',
    setTransform(x,z,yaw,speed=0){
      this.pos.set(x,getTerrainHeight(x,z),z);this.yaw=yaw;this.root.rotation.y=yaw;
      this.vel.set(-Math.sin(yaw)*speed,0,-Math.cos(yaw)*speed);this.speed=speed;
      alignHullToTerrain(this,1);
      this.wakeMat.opacity=speed>10?Math.min(.45,(speed-10)*.016):0;
    },
    seedPlume(){
      const arr=this.plumeGeo.attributes.position.array,fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw),rx=Math.cos(this.yaw),rz=-Math.sin(this.yaw);
      for(let i=0;i<pN;i++){
        const bk=4.6+i/pN*28,sd=(i%2?1:-1)*(2.85+Math.random()*.55);
        const px=this.pos.x-fx*bk+rx*sd,pz=this.pos.z-fz*bk+rz*sd;
        arr[i*3]=px;arr[i*3+1]=getTerrainHeight(px,pz)+.26+bk*.04;arr[i*3+2]=pz;
        this.plumeVel[i].set((Math.random()-.5)*.8,.55+Math.random()*.75,(Math.random()-.5)*.8);
        this.plumeLife[i]=.2+Math.random()*.8;
      }
      this.plumeGeo.attributes.position.needsUpdate=true;this.wakeMat.opacity=.42;
    },
  };
  alignHullToTerrain(veh,1);return veh;
}

function alignHullToTerrain(veh,alpha){
  const fx=-Math.sin(veh.yaw),fz=-Math.cos(veh.yaw),rx=Math.cos(veh.yaw),rz=-Math.sin(veh.yaw);
  const hF=getTerrainHeight(veh.pos.x+fx*2.8,veh.pos.z+fz*2.8);
  const hR=getTerrainHeight(veh.pos.x-fx*2.6,veh.pos.z-fz*2.6);
  const hRt=getTerrainHeight(veh.pos.x+rx*2.95,veh.pos.z+rz*2.95);
  const hLt=getTerrainHeight(veh.pos.x-rx*2.95,veh.pos.z-rz*2.95);
  veh.pos.y=Math.max(hF,hR,hRt,hLt)+0.14;
  const p=Math.max(-.36,Math.min(.36,Math.atan2(hF-hR,5.4)));
  const r=Math.max(-.32,Math.min(.32,Math.atan2(hRt-hLt,5.9)));
  veh.hullPivot.rotation.x+=(p-veh.hullPivot.rotation.x)*alpha;
  veh._terrainRoll=r;
  if(!veh.occupied)veh.hullPivot.rotation.z+=(r-veh.hullPivot.rotation.z)*alpha;
}

function fallbackWind(x,z){
  for(const wc of WIND_CORRIDORS){
    const pts=wc.points;
    for(let j=0;j<pts.length-1;j++){
      const[ax,az]=pts[j],[bx,bz]=pts[j+1],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2));
      if(Math.hypot(x-ax-dx*t,z-az-dz*t)<15){const l=Math.sqrt(l2);return{active:true,strength:1,dirX:dx/l,dirZ:dz/l,name:wc.name||'Tailwind Stream'};}
    }
  }
  return{active:false,strength:0,dirX:0,dirZ:-1,name:''};
}

function stepSkimmer(veh,dt,input,_camYaw,worldState){
  const t=worldState?.time||0;veh.rider.visible=veh.occupied;
  const wind=worldState?.wind||fallbackWind(veh.pos.x,veh.pos.z),tw=Boolean(wind?.active);
  veh.inTailwind=veh.inWindCorridor=tw;veh.windName=tw?(wind.name||'Tailwind Stream'):'';

  const sp=veh.mainSail.geometry.attributes.position,base=veh.sailBasePos;
  const bl=.4+Math.min(1.45,veh.speed*.032)+(tw?.55:0)+Math.sin(t*4)*.12;
  for(let i=0;i<sp.count;i++){
    const bx=base[i*3],by=base[i*3+1],bz=base[i*3+2];
    const u=Math.max(0,Math.min(1,(bx+.5)/4.2)),v=Math.max(0,Math.min(1,(by-1)/6.8));
    sp.setXYZ(i,bx,by,bz-Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*bl);
  }
  sp.needsUpdate=true;
  veh.pennant.rotation.y=-Math.PI*.5+Math.sin(t*(tw?14:8.8))*.28;

  const biome=getBiomeAt(veh.pos.x,veh.pos.z);
  veh.plumeMat.color.setHex(biome==='salt'?0xf4fcff:tw?0xffe8a6:0xf4dfb4);

  let steer=0,boost=false;
  if(veh.occupied){
    steer=(input.left?1:0)-(input.right?1:0);
    veh.yaw+=steer*(1.88-Math.min(.65,veh.speed*.012))*dt;
    const fx=-Math.sin(veh.yaw),fz=-Math.cos(veh.yaw);
    boost=(input.jump||input.sprint)&&veh.boost>5;
    veh.surgeTimer=boost&&input.forward?Math.min(1.2,veh.surgeTimer+dt*2.2):Math.max(0,veh.surgeTimer-dt*1.4);
    const maxS=(biome==='salt'?42:biome==='trail'?36:30)*(tw?1.35:1)+(boost?14:0);
    if(input.forward)veh.speed+=(maxS-veh.speed)*Math.min(1,dt*(boost?3.4:tw?2.4:1.75));
    else if(input.back)veh.speed+=(-10-veh.speed)*Math.min(1,dt*2.5);
    else veh.speed*=Math.max(0,1-dt*(tw?.72:1.15));
    veh.boost=boost&&input.forward?Math.max(0,veh.boost-dt*(tw?20:32)):Math.min(100,veh.boost+dt*(tw?42:18));
    veh.vel.set(fx*veh.speed,0,fz*veh.speed);
    veh.mastPivot.rotation.y+=(steer*.35-veh.mastPivot.rotation.y)*Math.min(1,dt*5);
    veh.core.scale.setScalar(boost||tw?1.28:.94+Math.min(.22,veh.speed*.005));
    veh.core.material.emissive.setHex(tw?0xffcc48:boost?0x5ef8f0:0x1fd4c4);
  }else{
    veh.speed*=Math.max(0,1-dt*4.5);veh.vel.multiplyScalar(Math.max(0,1-dt*4.5));
    veh.surgeTimer=Math.max(0,veh.surgeTimer-dt*2);veh.mastPivot.rotation.y=Math.sin(t*.9)*.14;
  }

  veh.pos.x+=veh.vel.x*dt;veh.pos.z+=veh.vel.z*dt;
  const r=Math.hypot(veh.pos.x,veh.pos.z),maxR=WORLD_RADIUS-28;
  if(r>maxR){veh.pos.x=veh.pos.x/r*maxR;veh.pos.z=veh.pos.z/r*maxR;veh.speed*=.3;}
  veh.root.rotation.y=veh.yaw;
  alignHullToTerrain(veh,Math.min(1,dt*9));
  const lean=veh.occupied?steer*Math.min(.22,veh.speed*.007):0;
  veh.hullPivot.rotation.z+=(((veh._terrainRoll||0)+lean)-veh.hullPivot.rotation.z)*Math.min(1,dt*7);

  const wT=veh.speed>10||tw||veh.surgeTimer>.1?Math.min(.55,Math.max(0,veh.speed-9)*.018+(tw?.22:0)):0;
  veh.wakeMat.opacity+=(wT-veh.wakeMat.opacity)*Math.min(1,dt*6);
  veh.wakeMat.color.setHex(tw?0xffd666:0x5cf5ea);

  const arr=veh.plumeGeo.attributes.position.array,fx=-Math.sin(veh.yaw),fz=-Math.cos(veh.yaw),rx=Math.cos(veh.yaw),rz=-Math.sin(veh.yaw);
  const em=veh.speed>5?(tw||boost?4:2):0;
  for(let e=0;e<em;e++){
    const i=veh.plumeIdx;veh.plumeIdx=(i+1)%veh.plumeLife.length;
    const sd=e%2? -2.95:2.95;
    arr[i*3]=veh.pos.x-fx*4.3+rx*sd;arr[i*3+1]=veh.pos.y+.24;arr[i*3+2]=veh.pos.z-fz*4.3+rz*sd;
    veh.plumeVel[i].set(-fx*2.8+(Math.random()-.5)*1.4,.9+Math.random()*1.1,-fz*2.8+(Math.random()-.5)*1.4);
    veh.plumeLife[i]=1;
  }
  for(let i=0;i<veh.plumeLife.length;i++){
    if(veh.plumeLife[i]<=0)continue;
    veh.plumeLife[i]-=dt*1.15;
    arr[i*3]+=veh.plumeVel[i].x*dt;arr[i*3+1]+=veh.plumeVel[i].y*dt;arr[i*3+2]+=veh.plumeVel[i].z*dt;
    if(veh.plumeLife[i]<=0)arr[i*3+1]=-50;
  }
  veh.plumeGeo.attributes.position.needsUpdate=true;
}
