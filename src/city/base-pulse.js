// The field pulse: a fictional prototype from the research bay of a large base. One charge blinds the cameras and turrets near it
// for one breach. It only answers a question, jammed(pos): the base decides what a camera or turret does with that. Soldiers,
// vehicles, alarms, missions and everything outside a base never ask, so nothing there can change. No key, no HUD, no noise.
//
// What it reads, each time anew, because the bases may be installed after it:
//   g.city.bases.sites = [{id, inside(x,z), y, lab:{x,y,z}, captured}]
export const PULSE={seconds:12,radius:24,height:14,lab:3.5,leave:18};   // metres; lab: how near its bay recharges, leave: how far counts as gone

const finite=q=>!!q&&[q.x,q.y,q.z].every(Number.isFinite);
const plain=q=>({x:q.x,y:q.y,z:q.z});
const far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

export function installBasePulse(g){
 const labs=new Set();                       // research bays he has been in
 let charge=0,live=null,gone=true;           // live: {base,x,y,z,left}; gone: away from every known bay since the charge was used
 const sites=()=>g.city?.bases?.sites||[];
 const within=(s,q)=>!!s.inside?.(q.x,q.z)&&(!Number.isFinite(s.y)||Math.abs(q.y-s.y)<=PULSE.height);
 const baseAt=q=>sites().find(s=>within(s,q));
 const player=()=>finite(g.player?.pos)?g.player.pos:null;

 // The first bay gives the device with its charge. Another bay only adds a place to recharge: there is never more than one charge.
 function unlock(id){
  if(labs.has(id)||!sites().some(s=>s.id===id&&finite(s.lab)))return false;
  if(!labs.size)charge=1;
  labs.add(id);return true
 }
 // Outside a base, or while one is running, it does nothing and keeps the charge
 function activate(pos=player()){
  if(!charge||live||!finite(pos)||g.player?.alive===false)return false;
  const s=baseAt(pos);if(!s)return false;
  charge=0;gone=false;live={base:s.id,...plain(pos),left:PULSE.seconds};
  g.bus?.emit?.('city:basePulse',{id:s.id,pos:plain(pos),radius:PULSE.radius,seconds:PULSE.seconds});
  return true
 }
 // Only in the base where it was set off: a camera across the wall belongs to somebody else
 function jammed(pos){
  if(!live||!finite(pos)||far(live,pos)>PULSE.radius)return false;
  const s=sites().find(s=>s.id===live.base);
  return !!s&&within(s,pos)
 }
 function update(dt){
  if(!(dt>0)||!Number.isFinite(dt)||g.state&&g.state!=='playing')return;
  if(live&&(live.left-=dt)<=0){const id=live.base;live=null;g.bus?.emit?.('city:basePulseEnd',{id})}
  if(charge||live||!labs.size||g.player?.alive===false)return;
  const p=player();if(!p)return;
  const known=sites().filter(s=>labs.has(s.id)&&finite(s.lab));
  if(!gone){gone=known.every(s=>far(s.lab,p)>PULSE.leave);return}
  const s=known.find(s=>s.captured===true&&far(s.lab,p)<=PULSE.lab);
  if(s){charge=1;g.bus?.emit?.('city:basePulseReady',{id:s.id})}
 }
 return {
  unlock,activate,jammed,update,
  get unlocked(){return labs.size>0},get charge(){return charge},get left(){return live?live.left:0},
  snapshot:()=>({v:1,labs:[...labs],charge,gone,live:live?{...live}:null}),
  // Bases need not exist yet, so ids are kept as they come. A running pulse goes on where it was: loading must not refill it.
  restore(s){
   labs.clear();charge=0;gone=true;live=null;
   if(!Array.isArray(s?.labs))return;
   for(const id of s.labs.slice(0,16))if(typeof id==='string'&&id&&id.length<64)labs.add(id);
   if(!labs.size)return;
   const q=s.live;
   if(q&&typeof q.base==='string'&&finite(q)&&Number.isFinite(q.left)&&q.left>0)live={base:q.base,...plain(q),left:Math.min(q.left,PULSE.seconds)};
   charge=!live&&s.charge===1?1:0;gone=s.gone!==false&&!live
  }
 }
}
