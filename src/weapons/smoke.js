// Universal tactical LOS-blocking smoke registry (works across Campaign, Replay & Open World).
// Fed by thrown Smoke Canisters (THROW.smoke), burning vehicles, and smoking disabled military convoys.
import * as THREE from 'three';

const MAX_CLOUDS=12;
const seg=new THREE.Vector3(),to=new THREE.Vector3(),pt=new THREE.Vector3();

export function createSmoke(ctx,fx){
 const {scene,bus}=ctx;
 const clouds=[];
 const geo=new THREE.SphereGeometry(1,10,8);
 const matLight=new THREE.MeshLambertMaterial({color:0xb8beb8,transparent:true,opacity:.36,depthWrite:false});
 const matDark=new THREE.MeshLambertMaterial({color:0x36383a,transparent:true,opacity:.32,depthWrite:false});

 function buildVisual(pos,dense){
  if(!scene)return null;
  const g=new THREE.Group();
  g.position.copy(pos);
  const mat=(dense?matLight:matDark).clone();
  const offs=dense?[[0,.85,0,1.0],[1.4,.65,.9,.82],[-1.3,.7,.8,.78],[.3,1.5,-1.2,.85]]:[[0,1.1,0,.95],[.6,1.9,.4,.72],[-.5,2.4,-.3,.64]];
  for(const [x,y,z,s] of offs){
   const m=new THREE.Mesh(geo,mat);
   m.position.set(x,y,z);m.scale.setScalar(s);
   m.renderOrder=14;
   g.add(m)
  }
  scene.add(g);
  return {group:g,mat}
 }

 function removeAt(i){
  const c=clouds[i];
  if(c.vis){c.vis.group.removeFromParent();c.vis.mat.dispose()}
  clouds.splice(i,1)
 }

 function deploy(pos,{radius=6.2,dur=14,dense=true,id=null}={}){
  if(!pos)return null;
  if(id){
   const existing=clouds.find(c=>c.id===id);
   if(existing){
    existing.pos.copy(pos);
    existing.r=Math.max(existing.r,radius);
    existing.dur=Math.max(existing.dur,existing.t+dur);
    if(existing.vis)existing.vis.group.position.copy(pos);
    return existing
   }
  }
  while(clouds.length>=MAX_CLOUDS)removeAt(0);
  const c={id,pos:pos.clone(),r:radius,t:0,dur,dense,puffT:0,vis:buildVisual(pos,dense)};
  clouds.push(c);
  if(dense){
   ctx.audio?.playAt?.('cloth',pos,{volume:.95});
   bus?.emit?.('smoke:deployed',{pos:pos.clone(),radius,dur});
   if(fx?.smoke){
    for(let i=0;i<6;i++){
     const a=i*1.047;
     pt.set(pos.x+Math.cos(a)*1.4,pos.y+.5+(i%2)*.5,pos.z+Math.sin(a)*1.4);
     fx.smoke(pt,1.5,.72)
    }
   }
  }
  return c
 }

 function effRadius(c){
  const grow=c.dense?Math.min(1,c.t/.9):Math.min(1,c.t/.4+.45);
  const fade=Math.min(1,(c.dur-c.t)/2.2);
  return c.r*Math.max(0,grow*fade)
 }

 // Segment-sphere LOS occlusion test shared by ai/perception.js and watchtower searchlights.
 function blocks(a,b){
  if(!clouds.length||!a||!b)return false;
  seg.subVectors(b,a);
  const lenSq=seg.lengthSq();
  if(lenSq<1e-6)return inside(a);
  for(const c of clouds){
   const R=effRadius(c);
   if(R<.6)continue;
   const cy=c.pos.y+Math.min(1.6,R*.32);
   to.set(c.pos.x-a.x,cy-a.y,c.pos.z-a.z);
   const t=Math.max(0,Math.min(1,to.dot(seg)/lenSq));
   const dx=a.x+seg.x*t-c.pos.x,dy=a.y+seg.y*t-cy,dz=a.z+seg.z*t-c.pos.z;
   if(dx*dx+dy*dy+dz*dz<R*R)return true
  }
  return false
 }

 function inside(p){
  if(!clouds.length||!p)return false;
  for(const c of clouds){
   const R=effRadius(c);
   if(R<.6)continue;
   const dx=p.x-c.pos.x,dz=p.z-c.pos.z,dy=(p.y+.9)-(c.pos.y+Math.min(1.6,R*.32));
   if(dx*dx+dz*dz+dy*dy<R*R)return true
  }
  return false
 }

 function update(dt){
  if(!(dt>0))return;
  for(let i=clouds.length-1;i>=0;i--){
   const c=clouds[i];
   c.t+=dt;
   if(c.t>=c.dur){removeAt(i);continue}
   const R=effRadius(c);
   if(c.vis){
    const s=Math.max(.2,R*.52);
    c.vis.group.scale.set(s,Math.min(s*.68,2.6),s);
    c.vis.group.rotation.y+=dt*(c.dense?.18:.12);
    const fade=Math.min(1,(c.dur-c.t)/2.2)*Math.min(1,c.t/.7+.2);
    c.vis.mat.opacity=(c.dense?.38:.28)*fade
   }
   c.puffT-=dt;
   if(c.dense&&c.puffT<=0&&c.dur-c.t>2&&fx?.smoke){
    c.puffT=.42;
    const ang=Math.random()*6.283,rad=Math.random()*R*.45;
    pt.set(c.pos.x+Math.cos(ang)*rad,c.pos.y+.6,c.pos.z+Math.sin(ang)*rad);
    fx.smoke(pt,1.15,.68)
   }
  }
 }

 function reset(){while(clouds.length)removeAt(0)}

 return {clouds,deploy,blocks,inside,update,reset}
}
