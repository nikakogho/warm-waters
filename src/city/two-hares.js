import {hareWorkshop} from './hare-workshop.js';
// Two Hares. All projections use metres in the Iveria forecourt frame.
// A moving car supplies light, never an event-owned vehicle or a traffic override.
import {Vector3} from 'three';
import {headsOf,sideOf,RIGHT} from '../vehicles/headlights.js';
import {dusk} from '../vehicles/lamps.js';
import {hareArt} from './two-hares-art.js';

const moons={
 pair:[{x:-.64,y:1.54,r:.48},{x:.64,y:1.54,r:.48}],
 solo:[{x:0,y:1.54,r:.59}]
};
const restoreFlags=q=>({pair:q?.pair===true,solo:q?.solo===true,shutter:q?.shutter===true});
const civil=k=>k&&!k.wreck&&!k.burning&&!k.mount&&!k.m?.temporary&&!k.body.kit?.bike;

// Project through the puppet at z=22.5 to the plane z=18. The lamp axis
// lands separately from its shadow. A missed beam can never unlock solo.
function project(g,s,k,l,lane,lit){
 const origin=k.body.world(new Vector3(l.x,l.y,l.z),new Vector3());
 const [m,n]=s.local(origin.x,origin.z),x=m-lane,y=origin.y-s.y;
 if(n<25||n>33)return;
 const forward=new Vector3(0,0,l.dir).applyQuaternion(k.body.q);
 const [dx,dz]=s.local(s.x+forward.x,s.z+forward.z);
 if(dz>-.75)return;
 const puppet=s.at(lane,22.5,1.12),ray=puppet.clone().sub(origin);
 if(ray.dot(forward)<.9*ray.length())return;
 const scale=(n-18)/(n-22.5);
 const hit=origin.clone().addScaledVector(ray,scale);
 const sx=x*(1-scale),sy=hit.y-s.y;
 if(Math.abs(sx)>2.25||sy<0||sy>3.2||!g.physics.lineOfSight(origin,hit))return;
 const travel=(18-n)/dz;
 return {x:sx,y:sy,scale,beamX:x+dx*travel,beamY:y+forward.y*travel,lit}
}

export function installTwoHares(g){
 const u=g.world?.uptown,s=u?.iveria;
 if(!u?.survey||!s||g.replayId){
  let flags;
  return {locations:[],snapshot:()=>flags,restore(q){flags=restoreFlags(q)}}
 }
 const workshop=hareWorkshop(g),maker=u.northHomes?.find(h=>h.plan.id===30667);
 const f={...restoreFlags(),night:false,mode:'pair',shadows:[],moons:moons.pair,
  steady:0,play:null,lane:-18,folded:false};
 const lever=s.at(-16.5,22.5,1),start=new Vector3();
 let car,moved=false,replay=false,art;
 const free=()=>!g.replayId&&g.mission?.id==='stairs'&&g.story?.roaming&&!g.city.chapters?.running&&
  !g.city.chapters?.inside&&!g.metro?.active;
 const calm=()=>g.player.alive&&(!g.ai||g.ai.alert==='calm')&&!g.city.occupation?.wanted;
 const night=()=>dusk(g.city.weather?.daylight)>0;
 function reset(){
  f.steady=0;f.play=null;f.shadows.length=0;car=null;moved=replay=false
 }
 const ready=()=>free()&&night()&&calm()&&!f.folded&&g.player.mode==='walk'&&
  g.player.grounded&&!g.player.handsBusy&&!g.player.carrying;
 g.bus.on('reset',()=>{
  reset();
  for(const close of [true,false])g.player.addInteractable({
   id:close?'hares-solo':'hares-pair',kind:'twoHares',pos:lever,radius:1.7,once:false,
   text:close?'Two Hares · Close the shutter for a solo':'Two Hares · Open the shutter for a pair',
   enabled:()=>ready()&&f.shutter!==close,
   onUse(){
    if(!ready()||g.player.pos.distanceTo(lever)>2||f.shutter===close)return;
    f.shutter=close;g.city.requestSave?.()
   }
  })
 });
 function drive(k,dt){
  const [x,z]=s.local(k.body.pos.x,k.body.pos.z);
  f.folded=false;
  if(z<14||z>36||x< -23||x> -9||Math.abs(k.body.pos.y-s.y)>2){reset();return}
  // The neighbouring empty bay accepts a player's own car. Keep the screen
  // still during fine steering and fold it out of a departing car's way.
  const lane=x< -16.5?-18:x> -15.5?-14:f.lane;
  if(lane!==f.lane){
   f.lane=lane;lever.copy(s.at(lane+1.5,22.5,1));reset()
  }
  f.folded=z<25.5&&Math.abs(x-lane)<3.6;
  if(f.folded||!civil(k)||!f.night||!calm()){reset();return}
  const lights=g.vehicles.lights(k);
  if(k.dark||!lights.head){reset();return}
  const lenses=headsOf(k.lampSpec).filter(l=>!(k.blind&sideOf(l)));
  if(lenses.length===2&&f.shutter){
   const right=lenses.findIndex(l=>sideOf(l)===RIGHT);
   if(right>=0)lenses.splice(right,1)
  }
  if(!lenses.length||lenses.length>2){reset();return}
  const mode=lenses.length===1?'solo':'pair';
  if(k!==car||mode!==f.mode){
   reset();car=k;start.copy(k.body.pos);f.mode=mode;f.moons=moons[mode]
  }
  if(!moved&&start.distanceTo(k.body.pos)>=(replay ? .65 : .45))moved=true;
  f.shadows=lenses.map(l=>project(g,s,k,l,lane,lights.lit)).filter(Boolean).sort((a,b)=>a.x-b.x);
  const aligned=f.shadows.length===lenses.length&&f.shadows.every((a,i)=>
   Math.hypot(a.x-f.moons[i].x,a.y-f.moons[i].y)<=(mode==='solo' ? .29 : .21));
  if(!moved||!aligned||k.body.speed>=.18){f.steady=0;f.play=null;return}
  if(f.play===null){
   f.steady=Math.min(1,f.steady+dt/1.5);
   if(f.steady===1)f.play=0
  }else if((f.play+=dt/10)>=1){
   const first=!f[mode];
   f[mode]=true;f.play=null;f.steady=0;moved=false;replay=true;start.copy(k.body.pos);
   if(first)g.city.requestSave?.();
   g.ui?.toast?.(first?'Two Hares · '+(mode==='solo'?'Solo':'Pair')+' in the lobby · Signed copy at the puppet maker’s':'Two Hares · Curtain call','good')
  }
 }
 function update(dt){
  if(!(dt>0))return;
  const here=free(),k=here?g.vehicles?.mine:null;
  workshop(here,f);
  const at=k?.body.pos||g.player?.pos;
  const near=here&&at&&s.entry&&at.distanceToSquared(s.entry)<65**2;
  f.night=!!here&&night();
  if(near&&k&&g.player.mode==='drive')drive(k,dt);
  else{
   reset();f.folded=false;
   f.mode=f.shutter?'solo':'pair';f.moons=moons[f.mode]
  }
  if(!near||!g.scene||g.simOnly){
   if(art){art.dispose();art=null}
   return
  }
  art??=hareArt(g,s,f.lane);
  art.update(f)
 }
 return {frame:f,update,snapshot:()=>restoreFlags(f),restore(q){reset();Object.assign(f,restoreFlags(q))},
  get locations(){
   if(!free())return [];
   const {x,z}=s.at(f.lane,28);
   const leads=[{x,z,label:'Two Hares · Iveria forecourt',status:!night()?'After dark':f.solo&&f.pair?'Both prints · Replay':f.shutter?'Solo shutter':'Pair of moons',
    summary:'The puppeteer needs headlights. Bring a car after dark. L toggles lights. Edge forward or reverse to centre one shadow in each moon. Stay parked for the show. E at the stand changes between solo and pair.'}];
   if(maker&&(f.pair||f.solo)){
    const [x,z]=maker.at(maker.plan.front.doors[0],-1.25);
    leads.push({x,z,label:'Puppet maker’s workshop',status:f.pair&&f.solo?'Both signed prints':f.solo?'Star Catcher':'Together',
     summary:'Enter from the street. Turn right through the partition to the carving bench below the puppets. The maker keeps a signed copy of each Iveria show here.'})
   }
   return leads
  }}
}
