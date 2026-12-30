// The people in the lockup: adults, sitting and standing behind the bars, and their way home once the door is open. Nothing can
// hurt them (they are not in story.raycastCivilian), and nobody has to be led: whoever is out has made it.
import {Vector3} from 'three';
import {captives} from './depot-plan.js';
const NEAR=95,FAR=125,VARIANT=[0,2,4,5,1],POSE=['idle','sit','idle','talk','sit'];

export function depotPeople(g){
 const p=g.player,H=g.world.groundAt,groups=new Map(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const drop=c=>{if(c.gone)return;c.gone=true;g.ai.debug?.paths.cancel(c);c.actor.dispose()};
 function gather(s){
  const n=captives(g.difficulty?.presence??1);
  const list=s.people.slice(0,n).map((at,i)=>{
   const actor=g.actors.spawn('civilian',{variant:VARIANT[i],id:'lockup-'+s.id+'-'+i}),yaw=s.yaw+Math.PI+(i%2?.5:-.4);
   actor.setWeaponVisible?.(false);actor.root.position.copy(at);actor.root.rotation.y=yaw;actor.play?.(POSE[i]);
   return {actor,i,pos:actor.root.position,path:null,k:0,t:0,state:'held'}
  });
  groups.set(s.id,{s,list});return list
 }
 function disperse(c){                          // away from him, along a street, whichever way there is one
  const A=g.ai.debug,away=Math.atan2(c.pos.x-p.pos.x,c.pos.z-p.pos.z)+(c.i-2)*.35,tries=[0,.8,-.8,1.6,-1.6,2.4,-2.4,Math.PI];let n=0;
  const seek=()=>{
   if(c.gone||n>=tries.length)return;const a=away+tries[n++],x=c.pos.x+Math.sin(a)*50,z=c.pos.z+Math.cos(a)*50,y=H(x,z);
   const to=Number.isFinite(y)?A.paths.snap(new Vector3(x,y,z),new Vector3(),4):null;
   if(!to||Math.hypot(to.x-c.pos.x,to.z-c.pos.z)<20)return seek();
   A.paths.request(c,c.pos,to,q=>{if(!q)return seek();c.path=q.map(v=>v.clone());c.k=0})
  };seek()
 }
 function release(s){
  const list=groups.get(s.id)?.list||gather(s);
  // the one next to the door first, the others after him
  [...list].sort((a,b)=>a.pos.distanceToSquared(s.out[0])-b.pos.distanceToSquared(s.out[0])).forEach((c,i)=>{c.state='wait';c.t=-.5-i*.85})
 }
 function step(c,s,dt){
  c.t+=dt;
  if(c.state==='wait'){if(c.t<0)return;c.state='out';c.actor.play?.('idle');c.path=s.out.map(v=>v.clone());c.k=0}
  const r=c.actor.root;let v=0;
  if(c.path){
   const w=c.path[c.k],dx=w.x-r.position.x,dz=w.z-r.position.z,d=Math.hypot(dx,dz);
   if(d<.14){if(++c.k>=c.path.length){c.path=null;if(c.state==='out'){c.state='home';disperse(c)}}}
   else{v=c.state==='out'?2.1:3.1;const k=Math.min(1,v*dt/d);r.position.x+=dx*k;r.position.z+=dz*k;r.rotation.y+=Math.max(-7*dt,Math.min(7*dt,wrap(Math.atan2(-dx,-dz)-r.rotation.y)))}
   const h=H(r.position.x,r.position.z),y=c.state==='out'&&c.k<2?w.y:Number.isFinite(h)&&Math.abs(h-w.y)<1.2?h:w.y;r.position.y+=(y-r.position.y)*Math.min(1,dt*10)
  }
  c.actor.setMove?.(v)
 }
 return {
  groups,release,
  update(dt){for(const q of groups.values())for(const c of q.list)if(!c.gone&&c.state!=='held')step(c,q.s,dt)},
  // held: is somebody still locked up there
  stream(sites,held){
   for(const s of sites){
    if(s.kind!=='lockup')continue;const q=groups.get(s.id),d=Math.hypot(s.x-p.pos.x,s.z-p.pos.z);
    if(!q){if(held(s)&&d<NEAR)gather(s);continue}
    for(const c of q.list){
     if(c.gone)continue;
     if(c.state==='held'){if(d>FAR||!held(s))drop(c)}
     else if(c.state==='home'&&c.t>4&&(g.city.armyDay.unseen(c.pos,2,110)||c.t>60&&c.pos.distanceTo(p.pos)>40))drop(c)
    }
    if(q.list.every(c=>c.gone))groups.delete(s.id)
   }
  },
  clear(){for(const q of groups.values())q.list.forEach(drop);groups.clear()}
 }
}
