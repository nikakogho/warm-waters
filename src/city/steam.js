import {Vector3} from 'three';
import {vapour} from '../cine/vapour.js';
import {pressureBleed,crossesCloud} from './pressure-bleed.js';
import {steamHardware} from './steam-hardware.js';
import {leafCover} from './leaf-cover.js';
import {clothBoards} from './post-features.js';
import {BOARD} from './army-kit.js';

export function installSteam(g){
 if(!g.world?.uptown?.survey||!g.scene)return {};
 const at=(x,z)=>new Vector3(x,g.world.groundAt(x,z),z);
 const base=at(-23.5,46.5),vent=at(-17.5,43.5);
 const fittings=steamHardware(g,base,vent,Math.PI);
 let cloud;
 const api=pressureBleed(g,base,vent,(pressure,density,time)=>{
  fittings.update(pressure);
  if(!density){if(cloud)cloud.mesh.visible=false;return}
  if(!cloud){
   // A low, broad bank and the thinner rising jet share one draw and
   // the same soft texture as the plumes above the brick domes.
   cloud=vapour([
    {p:vent,n:32,rise:2.3,size:2.75,life:2.9,drift:[.45,-.25],spread:3.8,alpha:.91},
    {p:vent,n:14,rise:4.8,size:1.35,life:1.9,drift:[.6,-.25],spread:.36,alpha:.78}
   ],{near:.03,lit:.42});
   g.scene.add(cloud.mesh)
  }
  cloud.mesh.visible=true;cloud.u.amount.value=density;cloud.u.time.value=time
 });
 const smoke=portableScreen(g),burn=blastSmoke(g),u=g.world.uptown;
 let annex;
 const gates=(u.army?.gates||[]).map(q=>({x:q.x,y:Math.max(q.at(0,9.9).y,q.at(0,-9.9).y)+BOARD[2],z:q.z,dx:q.dx,dz:q.dz,w:BOARD[0],h:BOARD[1]}));
 const leaves=leafCover(u.crowns,[...gates,...clothBoards(u.outposts)]);
 return {base,vent,annex(pos){annex??=portableScreen(g,28,[.82,.79,.73]);annex.start(pos)},screen:smoke.start,burn:burn.start,snapshot:api.snapshot,
  blocks:(a,b)=>api.blocks(a,b)||smoke.blocks(a,b)||burn.blocks(a,b)||!!annex?.blocks(a,b)||leaves.blocks(a,b),leaves,
  update(dt){api.update(dt);smoke.update(dt);burn.update(dt);annex?.update(dt)},
  restore(value){smoke.end();burn.end();annex?.end();api.restore(value)}
 }
}


// The bolt and the valve share a sight test. Only one portable cloud can
// exist. Reuse its geometry on later impacts and never put it in a save.
export function portableScreen(g,duration=5,color=[.36,.37,.38]){
 const origin=new Vector3();
 let age=-1,density=0,cloud;
 function end(){
  age=-1;density=0;
  if(cloud)cloud.mesh.visible=false
 }
 function start(pos){
  if(!pos||!Number.isFinite(pos.x+pos.y+pos.z))return false;
  if(!cloud){
   cloud=vapour([{p:new Vector3(),n:38,rise:2.6,size:2.85,life:3.8,drift:[.18,.1],spread:3.8,alpha:.96}],
    {near:.03,lit:.1,color});
   g.scene.add(cloud.mesh)
  }
  end();age=0;origin.copy(pos);
  cloud.mesh.position.copy(origin);
  return true
 }
 function update(dt){
  if(age<0)return;
  age+=dt;
  if(age>=duration){end();return}
  density=Math.min(1,age/.38,(duration-age)/1.2);
  cloud.mesh.visible=true;cloud.u.amount.value=density;cloud.u.time.value=age
 }
 g.bus.on('reset',end);
 g.bus.on('state',({state})=>{if(['dead','menu','complete'].includes(state))end()});
 return {start,end,update,blocks:(a,b)=>density>0&&crossesCloud(a,b,origin,density)}
}

// A burning pair gets its own two plumes. Never move a player's bolt cloud.
// Avoid any mesh construction or line tests until the first fuel detonation.
export function blastSmoke(g,create=portableScreen){
 const plumes=[];
 let next=0;
 return {
  start(pos){
   const plume=plumes[next]??=create(g,3.6,[.19,.17,.15]);
   next=1-next;plume.start(pos)
  },
  update(dt){for(let i=0;i<plumes.length;i++)plumes[i].update(dt)},
  blocks(a,b){return !!(plumes[0]?.blocks(a,b)||plumes[1]?.blocks(a,b))},
  end(){for(const plume of plumes)plume.end();next=0}
 }
}
