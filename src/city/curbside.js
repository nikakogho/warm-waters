import {clearSight} from './street-sight.js';
import {Vector3} from 'three';

// Walkers outside the ten rendered rigs have the same schedule and
// visibility test. The resistance ledger deduplicates each district/load
// across reloads. A checkpoint stop draws looks but never supplies truck intel.
export function curbside(g){
 const eye=new Vector3(),target=new Vector3();
 let alternate=false,cursor=0,next=0,inspection=null,load=null,heard=new Set();
 g.bus.on('city:roadInspection',q=>{
  if(q.stage==='checking')inspection={pos:q.pos,life:5};
  else if(q.stage!=='ordered')inspection=null
 });
 g.bus.on('reset',()=>{inspection=load=null;heard.clear();next=0});
 return (walks,dt,now)=>{
  if(inspection&&(inspection.life-=dt)<=0)inspection=null;
  if((next-=dt)>0)return;
  next=.45;
  const c=g.city;
  if(g.mission?.id!=='stairs'||!g.story?.roaming||c.chapters?.inside||g.metro?.active||
     g.ai?.alert!=='calm'||c.occupation?.wanted||!g.physics?.lineOfSight)return;
  const t=c.life?.transport;
  let q=t?.manifest?.length&&!t.destroyed&&!t.truck.driverOut&&
          c.posts?.delivery?.();
  // Alternate when a convoy passes a simultaneous road stop. Both
  // incidents share the two-ray budget, even if a wall hides the first.
  if(q&&inspection){
   alternate=!alternate;
   if(alternate)q=null
  }
  const pos=q?t.truck.mesh.position:inspection?.pos;
  if(!pos||!q&&g.player.pos.distanceToSquared(pos)>112**2)return;
  if(q&&load!==q.id){load=q.id;heard.clear()}
  const light=c.weather?.daylight??1,rain=c.weather?.rainfall??0;
  const sight=(14+light*18-rain*5)**2;
  let checks=2;
  target.copy(pos);target.y+=q?1.7:1.15;
  for(let i=0;i<walks.length;i++){
   cursor=(cursor+1)%walks.length;
   const w=walks[cursor];
   if(w.joined||w.cross||w.fear||w.quietAt>now||w.watch||w.cool>0||
      (q?heard.has(w.district):w.inspection===inspection))continue;
   const root=w.actors[0]?.root;
   if(root){
    if(!w.pose||!root.visible||root.position.distanceToSquared(pos)>sight)continue;
    eye.copy(root.position)
   }else{
    if(!q||!w.awake||Math.abs(w.x-pos.x)>w.span+32||Math.abs(w.z-pos.z)>w.span+32)continue;
    const d=Math.min(w.phase,2*w.span-w.phase),x=w.x+d*w.dx,z=w.z+d*w.dz;
    if((pos.x-x)**2+(pos.z-z)**2>sight)continue;
    eye.set(x,g.world.groundAt(x,z),z);
    if(eye.distanceToSquared(pos)>sight)continue
   }
   eye.y+=1.56;
   if(!clearSight(g,eye,target)){if(--checks===0)break;continue}
   // Keep the truck position by reference. Let walkers turn before pointing.
   if(root){
    w.browsing=false;w.watch=pos;w.signal=!!q;w.wait=q?2.55:2+w.seed%3;
    w.chat=false;w.chatIn=9;w.cool=11
   }
   if(q){
    heard.add(w.district);
    g.bus.emit('city:truckWitness',{district:w.district,serial:q.id,pos:eye.clone()});
   }else w.inspection=inspection;
   break
  }
 }
}
