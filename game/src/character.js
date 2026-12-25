// Stylized desert Cartographer explorer, poncho, twin scarf, and compass-staff.
export function createCharacter(scene) {
  return buildCartographer(scene);
}
export function updateCharacter(char, dt, input, camYaw, worldState) {
  return stepCartographer(char, dt, input, camYaw, worldState);
}

import * as THREE from 'three';
import {getTerrainHeight,WORLD_RADIUS} from './terrain.js';

const mMesh=(g,m,x=0,y=0,z=0,cs=false)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cs;return o;};

function makeContactShadowTex(){
  const c=document.createElement('canvas');c.width=c.height=64;
  const x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,30);
  g.addColorStop(0,'rgba(28,14,4,.52)');g.addColorStop(.55,'rgba(28,14,4,.24)');g.addColorStop(1,'rgba(28,14,4,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);
}

function buildCartographer(scene){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const ivory=new THREE.MeshStandardMaterial({color:0xf6ecd6,roughness:.72});
  const cobalt=new THREE.MeshStandardMaterial({color:0x1d4078,roughness:.68});
  const ochre=new THREE.MeshStandardMaterial({color:0xe69732,roughness:.64,side:2});
  const gold=new THREE.MeshStandardMaterial({color:0xf3c65c,roughness:.48,metalness:.3});
  const leather=new THREE.MeshStandardMaterial({color:0x62361e,roughness:.84});
  const brass=new THREE.MeshStandardMaterial({color:0xebc058,roughness:.26,metalness:.86});
  const skin=new THREE.MeshStandardMaterial({color:0xc98f63,roughness:.7});
  const dark=new THREE.MeshStandardMaterial({color:0x241c1a,roughness:.6});
  const orb=new THREE.MeshStandardMaterial({color:0x5cf7ea,emissive:0x1cd4c4,emissiveIntensity:2,roughness:.12});

  const sh=mMesh(new THREE.PlaneGeometry(2.3,2.3),new THREE.MeshBasicMaterial({map:makeContactShadowTex(),transparent:true,opacity:.78,depthWrite:false}),0,.06,0);
  sh.rotation.x=-Math.PI/2;root.add(sh);

  // Flared cobalt robe, golden hem trim & layered ochre poncho
  body.add(mMesh(new THREE.CylinderGeometry(.42,.74,1.18,12),cobalt,0,1.04,0,1));
  const hem=mMesh(new THREE.TorusGeometry(.73,.055,6,16),gold,0,.49,0);hem.rotation.x=Math.PI*.5;body.add(hem);
  body.add(mMesh(new THREE.CylinderGeometry(.46,.5,.86,12),ivory,0,1.66,0,1));
  body.add(mMesh(new THREE.CylinderGeometry(.48,.9,.66,12,1,true),ochre,0,1.88,0,1));
  const pTrim=mMesh(new THREE.TorusGeometry(.88,.045,6,18),cobalt,0,1.56,0);pTrim.rotation.x=Math.PI*.5;body.add(pTrim);

  // Belt, brass-strapped satchel & rolled map scroll tube
  body.add(mMesh(new THREE.CylinderGeometry(.48,.49,.14,12),leather,0,1.38,0));
  body.add(mMesh(new THREE.BoxGeometry(.18,.16,.08),brass,0,1.38,-.47));
  body.add(mMesh(new THREE.BoxGeometry(.72,.64,.36),leather,0,1.8,.42,1));
  for(const sx of[-.22,.22])body.add(mMesh(new THREE.BoxGeometry(.08,.66,.4),brass,sx,1.8,.42));
  const tube=mMesh(new THREE.CylinderGeometry(.12,.12,.96,10),ivory,.04,2.22,.45,1);tube.rotation.z=Math.PI*.46;body.add(tube);
  for(const ex of[-.46,.46]){const cap=mMesh(new THREE.CylinderGeometry(.135,.135,.1,10),brass,.04+ex,2.22-ex*.12,.45);cap.rotation.z=Math.PI*.46;body.add(cap);}

  // Collar, head, eyes, wide-brimmed explorer sun-hat & brass goggles
  const col=mMesh(new THREE.TorusGeometry(.32,.1,8,14),ochre,0,2.28,0);col.rotation.x=Math.PI*.5;body.add(col);
  body.add(mMesh(new THREE.SphereGeometry(.33,14,12),skin,0,2.55,0,1));
  for(const ex of[-.11,.11])body.add(mMesh(new THREE.SphereGeometry(.036,8,6),dark,ex,2.54,-.3));

  body.add(mMesh(new THREE.CylinderGeometry(.84,.92,.07,18),ivory,0,2.79,0,1));
  const bE=mMesh(new THREE.TorusGeometry(.88,.035,6,18),cobalt,0,2.79,0);bE.rotation.x=Math.PI*.5;body.add(bE);
  body.add(mMesh(new THREE.CylinderGeometry(.39,.41,.14,14),cobalt,0,2.88,0));
  body.add(mMesh(new THREE.SphereGeometry(.38,14,10,0,6.283,0,Math.PI*.58),ivory,0,2.88,0,1));
  body.add(mMesh(new THREE.OctahedronGeometry(.08,0),brass,0,3.28,0));
  body.add(mMesh(new THREE.BoxGeometry(.46,.15,.16),brass,0,2.7,-.34));
  for(const gx of[-.12,.12]){const l=mMesh(new THREE.CircleGeometry(.06,10),orb,gx,2.7,-.43);l.rotation.y=Math.PI;body.add(l);}

  // Articulated limbs & ornate Meridian Compass-Staff
  const legL=mMesh(new THREE.CapsuleGeometry(.14,.58,4,8),leather,-.22,.52,0,1);body.add(legL);
  const legR=legL.clone();legR.position.x=.22;body.add(legR);
  const armL=mMesh(new THREE.CapsuleGeometry(.12,.56,4,8),ivory,-.62,1.72,0,1);armL.rotation.z=.18;body.add(armL);

  const armR=new THREE.Group();armR.position.set(.62,1.92,0);
  armR.add(mMesh(new THREE.CapsuleGeometry(.12,.56,4,8),ivory,0,-.22,0,1));
  const staff=new THREE.Group();staff.position.set(.14,-.46,-.24);staff.rotation.x=.18;
  staff.add(mMesh(new THREE.CylinderGeometry(.055,.044,3.45,8),leather,0,.72,0,1));
  for(const ry of[.1,1.25,2.12])staff.add(mMesh(new THREE.CylinderGeometry(.072,.072,.12,8),brass,0,ry,0));
  staff.add(mMesh(new THREE.TorusGeometry(.32,.045,8,22),brass,0,2.62,0));
  const staffInnerRing=mMesh(new THREE.TorusGeometry(.22,.028,6,18),gold,0,2.62,0);staff.add(staffInnerRing);
  const staffOrb=mMesh(new THREE.OctahedronGeometry(.14,0),orb,0,2.62,0);staff.add(staffOrb);
  armR.add(staff);body.add(armR);

  // Twin-tail fluttering saffron scarf ribbons
  const scarfSegs=[];
  for(const tail of[-1,1])for(let i=0;i<4;i++){
    const seg=mMesh(new THREE.BoxGeometry(.24-i*.038,.045,.4),i===3?cobalt:ochre,tail*(.14+i*.04),2.18-i*.2,.44+i*.3,1);
    seg.rotation.x=.36+i*.09;seg.userData={tail,idx:i};body.add(seg);scarfSegs.push(seg);
  }

  scene.add(root);root.position.set(-3.8,getTerrainHeight(-3.8,128),128);
  return{
    root,body,legL,legR,armL,armR,scarfSegs,staffInnerRing,staffOrb,
    pos:root.position,vel:new THREE.Vector3(),yaw:0,grounded:true,onFoot:true,stamina:100,phase:0,speed:0,
    setTransform(x,z,yaw){this.pos.set(x,getTerrainHeight(x,z),z);this.yaw=yaw;this.root.rotation.y=yaw;this.vel.set(0,0,0);this.grounded=true;},
  };
}

function stepCartographer(char,dt,input,camYaw,worldState){
  if(!char.onFoot){char.root.visible=false;return;}
  char.root.visible=true;
  const fX=-Math.sin(camYaw),fZ=-Math.cos(camYaw),rX=Math.cos(camYaw),rZ=-Math.sin(camYaw);
  let mx=0,mz=0;
  if(input.forward){mx+=fX;mz+=fZ;}if(input.back){mx-=fX;mz-=fZ;}
  if(input.right){mx+=rX;mz+=rZ;}if(input.left){mx-=rX;mz-=rZ;}

  const mL=Math.hypot(mx,mz),spr=input.sprint&&char.stamina>4&&mL>.01,maxS=spr?18.5:11.2;
  if(mL>.01){
    mx/=mL;mz/=mL;
    const a=Math.min(1,(char.grounded?42:16)*dt);
    char.vel.x+=(mx*maxS-char.vel.x)*a;char.vel.z+=(mz*maxS-char.vel.z)*a;
    let d=Math.atan2(-mx,-mz)-char.yaw;
    while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;
    char.yaw+=d*Math.min(1,dt*11);
    if(spr)char.stamina=Math.max(0,char.stamina-dt*26);
  }else{
    const drag=Math.max(0,1-(char.grounded?12:2)*dt);
    char.vel.x*=drag;char.vel.z*=drag;char.stamina=Math.min(100,char.stamina+dt*22);
  }

  if(input.jump&&char.grounded){char.vel.y=11.5;char.grounded=false;}
  char.vel.y-=28*dt;char.pos.x+=char.vel.x*dt;char.pos.z+=char.vel.z*dt;char.pos.y+=char.vel.y*dt;
  const r=Math.hypot(char.pos.x,char.pos.z),maxR=WORLD_RADIUS-26;
  if(r>maxR){char.pos.x=char.pos.x/r*maxR;char.pos.z=char.pos.z/r*maxR;}
  const gy=getTerrainHeight(char.pos.x,char.pos.z);
  if(char.pos.y<=gy){char.pos.y=gy;char.vel.y=0;char.grounded=true;}

  char.root.rotation.y=char.yaw;char.speed=Math.hypot(char.vel.x,char.vel.z);
  const t=worldState?.time||0,wb=worldState?.wind?.active?1.55:1;
  if(char.speed>.6&&char.grounded){
    char.phase+=dt*char.speed*.72;const sw=Math.sin(char.phase)*.65;
    char.legL.rotation.x=sw;char.legR.rotation.x=-sw;char.armL.rotation.x=-sw*.8;char.armR.rotation.x=sw*.45-.12;
    char.body.position.y=Math.abs(Math.sin(char.phase*2))*.1;
  }else{
    char.legL.rotation.x*=.85;char.legR.rotation.x*=.85;char.armL.rotation.x*=.85;
    char.armR.rotation.x=Math.sin(t*2)*.05;char.body.position.y=Math.sin(t*2.1)*.03;
  }
  for(const seg of char.scarfSegs){
    const{tail,idx}=seg.userData,gust=(.06+char.speed*.02)*wb;
    seg.position.x=tail*(.14+idx*.045)+Math.sin(t*5.2-idx*.85+tail*.6)*(.05+idx*gust);
    seg.position.y=2.18-idx*(char.speed>5?.09:.21)+Math.cos(t*5.6-idx)*.03;
    seg.rotation.y=Math.sin(t*5.2-idx*.85+tail*.5)*.28;
  }
  char.staffInnerRing.rotation.y=t*1.9;char.staffInnerRing.rotation.x=Math.sin(t*1.1)*.45;char.staffOrb.rotation.y=-t*2.6;
}
