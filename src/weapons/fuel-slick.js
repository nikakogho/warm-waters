// Emergent Leaking Fuel Slicks & Running Flame Trails (Campaign + Replay + Open World parity).
// Shooting fuel drums, puncturing vehicle fuel lines, or spilling jerrycans creates a glossy dark downhill
// fuel trail. Any bullet spark, Molotov, or blast ignites a ~5.8 m/s running flame front along the slick
// that ignites linked barrels, vehicles, and enemy squads!
import * as THREE from 'three';

const MAX_SLICKS=5,STEP=0.68,FIRE_SPEED=5.8,BURN_TIME=7.5,SLICK_LIFE=45;
const UP=new THREE.Vector3(0,1,0),DOWN=new THREE.Vector3(0,-1,0);
const tmp=new THREE.Vector3(),dir=new THREE.Vector3();

export function createFuelSlicks(ctx,fx){
 const {scene,physics,bus}=ctx;
 const slicks=[];
 const discGeo=scene?new THREE.CircleGeometry(.52,12).rotateX(-Math.PI/2):null;
 const fuelMat=scene?new THREE.MeshStandardMaterial({color:0x14171c,roughness:.12,metalness:.38,transparent:true,opacity:.84,depthWrite:false}):null;

 function removeAt(idx){
  const s=slicks[idx];
  if(s.group)s.group.removeFromParent();
  slicks.splice(idx,1)
 }

 function sampleGround(x,y,z){
  if(physics?.raycast){
   const h=physics.raycast(tmp.set(x,y+1.2,z),DOWN,3.5);
   if(h&&h.normal.y>.65)return h.point.clone()
  }
  const gy=ctx.world?.groundAt?ctx.world.groundAt(x,z):y;
  return new THREE.Vector3(x,gy,z)
 }

 function spill(origin,dirHint=null,{length=7.2,id=null}={}){
  if(!origin)return null;
  if(id&&slicks.some(s=>s.id===id))return slicks.find(s=>s.id===id);
  while(slicks.length>=MAX_SLICKS)removeAt(0);

  // Pick initial flow direction (prefer downhill gradient if terrain slopes, else dirHint / radial).
  let dx=dirHint?.x??Math.cos((origin.x+origin.z)*1.7),dz=dirHint?.z??Math.sin((origin.x+origin.z)*1.7);
  const g0=sampleGround(origin.x,origin.y,origin.z);
  let lowestY=g0.y;
  for(let k=0;k<6;k++){
   const a=k*1.047,sx=g0.x+Math.cos(a)*1.6,sz=g0.z+Math.sin(a)*1.6;
   const g1=sampleGround(sx,g0.y,sz);
   if(g1.y<lowestY-.04){lowestY=g1.y;dx=sx-g0.x;dz=sz-g0.z}
  }
  const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;

  const group=scene?new THREE.Group():null;
  if(group){group.name='fuel-slick';scene.add(group)}
  const nodes=[];
  const count=Math.max(4,Math.min(13,Math.round(length/STEP)));
  let cx=g0.x,cy=g0.y,cz=g0.z;
  for(let i=0;i<count;i++){
   const p=sampleGround(cx,cy,cz);
   let mesh=null;
   if(group&&discGeo&&fuelMat){
    mesh=new THREE.Mesh(discGeo,fuelMat);
    mesh.position.set(p.x,p.y+.025,p.z);
    const sc=.82+Math.sin(i*1.7)*.22+(i===0?.28:0);
    mesh.scale.set(sc,1,sc*(.88+(i%3)*.12));
    mesh.renderOrder=4;
    group.add(mesh)
   }
   nodes.push({pos:p,lit:false,burn:0,mesh});
   // Slight organic meander along the trail
   const wobble=Math.sin(i*1.3)*.22;
   const nx=dx*Math.cos(wobble)-dz*Math.sin(wobble);
   const nz=dx*Math.sin(wobble)+dz*Math.cos(wobble);
   cx=p.x+nx*STEP;cz=p.z+nz*STEP;cy=p.y
  }
  const slick={id,nodes,group,age:0,ignited:false,frontLo:-1,frontHi:-1,frontT:0,tick:0};
  slicks.push(slick);
  bus?.emit?.('fuel:spilled',{pos:g0.clone(),nodes:nodes.length});
  return slick
 }

 function ignite(pos,radius=2.2,by='player'){
  if(!pos||!slicks.length)return false;
  let litAny=false;
  const r2=radius*radius;
  for(const s of slicks){
   let bestI=-1,bestD2=r2;
   for(let i=0;i<s.nodes.length;i++){
    const d2=s.nodes[i].pos.distanceToSquared(pos);
    if(d2<bestD2){bestD2=d2;bestI=i}
   }
   if(bestI<0)continue;
   if(!s.ignited){
    s.ignited=true;s.frontLo=bestI;s.frontHi=bestI;s.frontT=0;s.by=by;
    s.nodes[bestI].lit=true;
    ctx.audio?.playAt?.('fire_whoosh',s.nodes[bestI].pos,{volume:.9});
    bus?.emit?.('noise',{pos:s.nodes[bestI].pos.clone(),radius:16,kind:'fire'});
    bus?.emit?.('fuel:ignited',{pos:s.nodes[bestI].pos.clone(),by});
    litAny=true
   }else if(!s.nodes[bestI].lit){
    s.nodes[bestI].lit=true;litAny=true
   }
  }
  return litAny
 }

 function update(dt){
  if(!(dt>0)||!slicks.length)return;
  for(let si=slicks.length-1;si>=0;si--){
   const s=slicks[si];
   s.age+=dt;
   if(!s.ignited){
    if(s.age>=SLICK_LIFE)removeAt(si);
    continue
   }
   // Propagate running flame front outwards at ~5.8 m/s!
   s.frontT+=dt*FIRE_SPEED;
   while(s.frontT>=STEP){
    s.frontT-=STEP;
    if(s.frontLo>0){s.frontLo--;s.nodes[s.frontLo].lit=true}
    if(s.frontHi<s.nodes.length-1){s.frontHi++;s.nodes[s.frontHi].lit=true}
   }
   let anyBurning=false;
   for(const n of s.nodes){
    if(!n.lit)continue;
    n.burn+=dt;
    if(n.burn>=BURN_TIME){
     if(n.mesh)n.mesh.visible=false;
     continue
    }
    anyBurning=true;
    const k=n.burn>BURN_TIME-1.5?(BURN_TIME-n.burn)/1.5:1;
    if(fx?.flame&&Math.random()<dt*16*k){
     tmp.set(n.pos.x+(Math.random()-.5)*.45,n.pos.y+.06,n.pos.z+(Math.random()-.5)*.45);
     fx.flame(tmp,1.4*k+.35,1)
    }
    if(fx?.smoke&&Math.random()<dt*2.2*k){
     tmp.set(n.pos.x,n.pos.y+.9,n.pos.z);
     fx.smoke(tmp,.55,.12)
    }
   }
   // Periodic fire damage to enemies, player, barrels & vehicles touching burning nodes
   s.tick-=dt;
   if(s.tick<=0){
    s.tick=.32;
    for(const n of s.nodes){
     if(!n.lit||n.burn>=BURN_TIME)continue;
     for(const e of ctx.ai?.enemies||[]){
      if(!e.alive)continue;
      if(Math.abs(e.pos.y-n.pos.y)<1.5&&Math.hypot(e.pos.x-n.pos.x,e.pos.z-n.pos.z)<1.25){
       ctx.ai.damage?.(e,{amount:16,part:'body',point:e.pos.clone().setY(e.pos.y+.8),dir:UP.clone(),weapon:'molotov',by:s.by||'player'})
      }
     }
     for(const x of ctx.world?.markers?.explosives||[]){
      if(ctx.weapons?.ball?.gone?.has?.(x.id))continue;
      if(Math.hypot(x.pos.x-n.pos.x,x.pos.z-n.pos.z)<1.6&&x.arm)x.arm(s.by||'player',n.pos)
     }
     for(const car of ctx.vehicles?.cars||[]){
      if(car.wreck||!car.body?.pos)continue;
      if(Math.hypot(car.body.pos.x-n.pos.x,car.body.pos.z-n.pos.z)<2.2){
       ctx.vehicles.damage?.(car,22,s.by||'player')
      }
     }
    }
   }
   if(!anyBurning&&s.frontLo<=0&&s.frontHi>=s.nodes.length-1)removeAt(si)
  }
 }

 function reset(){while(slicks.length)removeAt(0)}

 return {slicks,spill,ignite,update,reset}
}
