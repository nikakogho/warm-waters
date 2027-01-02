// Curated Tbilisi rooftop-to-rooftop ziplines connecting existing roof-entry.js ladder roofs.
// Spawned at runtime (zero static world cache invalidation) into g.world.markers.ziplines so
// movement.js (startZip/zipStep), cable-rig.js, and mid-zip [F] drop-takedowns work natively.
import * as THREE from 'three';

const MIN_DH=20,MAX_DH=64,MIN_DY=2.5,MAX_DY=18,MAX_SPANS=10,MIN_SEP=24;

function buildCableMesh(from,to,matCable,matPost,matBand){
 const grp=new THREE.Group();
 const dir=to.clone().sub(from),len=dir.length();
 const mid=from.clone().lerp(to,.5);
 const wire=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,len,5,1),matCable);
 wire.position.copy(mid);
 wire.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());
 grp.add(wire);
 for(const pt of [from,to]){
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.055,.065,2.35,6),matPost);
  post.position.set(pt.x,pt.y-1.15,pt.z);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.068,.068,.24,6),matBand);
  band.position.set(pt.x,pt.y-.28,pt.z);
  grp.add(post,band)
 }
 return grp
}

export function installRoofZiplines(g){
 const u=g.world?.uptown;
 if(!u?.survey||g.replayId)return {spans:[],update(){}};
 const {scene,physics}=g;
 const group=scene?new THREE.Group():null;
 if(group){group.name='city-roof-ziplines';scene.add(group)}
 const matCable=new THREE.MeshStandardMaterial({color:0x30363c,metalness:.75,roughness:.4});
 const matPost=new THREE.MeshStandardMaterial({color:0x4a5054,metalness:.55,roughness:.55});
 const matBand=new THREE.MeshStandardMaterial({color:0xe5ad3a,roughness:.5});
 const spans=[];
 let built=false;

 function build(){
  if(built)return;
  const climbs=(g.world?.markers?.climbs||[]).filter(c=>!c.tunnel&&c.top);
  if(climbs.length<2)return;
  built=true;
  const candidates=[];
  for(let i=0;i<climbs.length;i++){
   const A=climbs[i].top;
   for(let j=0;j<climbs.length;j++){
    if(i===j)continue;
    const B=climbs[j].top;
    const dy=A.y-B.y,dh=Math.hypot(A.x-B.x,A.z-B.z);
    if(dy<MIN_DY||dy>MAX_DY||dh<MIN_DH||dh>MAX_DH)continue;
    const from=new THREE.Vector3(A.x,A.y+2.2,A.z);
    const to=new THREE.Vector3(B.x,B.y+2.2,B.z);
    if(physics?.lineOfSight&&!physics.lineOfSight(from,to))continue;
    candidates.push({from,to,dh,dy,score:dh+dy*2.2})
   }
  }
  // Pick well-distributed non-overlapping spans across Tbilisi rooftops.
  candidates.sort((a,b)=>b.score-a.score);
  const chosen=[];
  for(const c of candidates){
   if(chosen.length>=MAX_SPANS)break;
   if(chosen.some(o=>o.from.distanceTo(c.from)<MIN_SEP||o.to.distanceTo(c.to)<MIN_SEP*.7))continue;
   chosen.push(c)
  }
  const list=g.world.markers.ziplines??=[];
  for(let k=0;k<chosen.length;k++){
   const c=chosen[k],id='city-zip-'+k;
   const entry={id,from:c.from,to:c.to};
   spans.push(entry);
   if(!list.some(z=>z.id===id))list.push(entry);
   if(group)group.add(buildCableMesh(c.from,c.to,matCable,matPost,matBand))
  }
 }

 g.bus?.on?.('reset',()=>{
  build();
  const list=g.world?.markers?.ziplines;
  if(list)for(const s of spans)if(!list.some(z=>z.id===s.id))list.push(s)
 });

 return {spans,build,update(){}}
}
