import {Ray,Vector3} from 'three';

// Track people during a live encounter only. A bench passenger owns the
// manifest entry, never its index (the survivor can change sides).
export function seatedTags(g,p){
 const range=450,tracked=new Map(),rows=[],ray=new Ray();
 let focus=null,depth=Infinity,poll=0;
 const has=(a,key)=>!!tracked.get(a)?.keys.has(key);
 const role=(a,key)=>key===0?'Driver':key===1?(a.i===0||a.army==='apc'?'Gunner':'Co-driver'):'Rider';
 function add(a,key){
  if(!tracked.has(a))tracked.set(a,{keys:new Set(),vehicle:a,pos:a.mesh.position});
  tracked.get(a).keys.add(key)
 }
 function clear(){focus=null;depth=Infinity;poll=0}
 function remove(a,key){
  if(focus?.vehicle===a&&(key===undefined||focus.key===key))clear();
  const row=tracked.get(a);
  if(!row)return false;
  if(key===undefined)return tracked.delete(a);
  const old=row.keys.delete(key);
  if(!row.keys.size)tracked.delete(a);
  return old
 }
 // The centre pixel often falls between the helmet and window trim,
 // particularly with a moving convoy. Select one nearby visible candidate
 // then require the same physical seat triangle as an actual shot.
 const target=new Vector3(),offset=new Vector3(),toward=new Vector3();
 function adjacent(traffic,eye,dir,limit){
  let best=1,owner,person;
  const tan=Math.tan(g.camera.fov*Math.PI/360)*.076;
  function consider(a,m){
   const data=m.userData;
   if(!m.visible||data.inactive||data.changing||data.seat==null&&!data.rider)return;
   target.set(0,data.rider?2.46:.62,0);m.localToWorld(target);
   offset.copy(target).sub(eye);
   const z=offset.dot(dir);
   if(z<2||z>limit||z>range)return;
   const radius=Math.min(.6,.22+tan*z);
   const score=(offset.lengthSq()-z*z)/(radius*radius);
   if(score<best){best=score;owner=a;person=data;toward.copy(offset)}
  }
  for(const a of traffic){
   if(!a.crew||a.away||a.wreck||a.captured||!a.mesh.visible||ray.distanceSqToPoint(a.mesh.position)>25)continue;
   for(const m of a.mesh.children){
    consider(a,m);
    if(m===a.head||m.name==='Boulevard turret')for(const gunner of m.children)consider(a,gunner)
   }
  }
  if(!owner)return;
  toward.normalize();
  const max=g.physics.raycast(eye,toward,range)?.distance??range;
  const h=g.vehicles.scanSeat(eye,toward,max);
  if(h?.vehicle===owner&&h.distance<=max&&h.seat===person.seat&&h.rider===person.rider)return h
 }
 function trace(eye,dir){
  const traffic=g.city?.life?.traffic;
  if(!traffic||!g.vehicles?.scanSeat)return;
  ray.set(eye,dir);
  if(!traffic.some(a=>a.crew&&!a.away&&!a.wreck&&!a.captured&&a.mesh.visible&&
   eye.distanceToSquared(a.mesh.position)<(range+6)**2&&ray.distanceSqToPoint(a.mesh.position)<36))return;
  const max=g.physics.raycast(eye,dir,range)?.distance??range;
  let hit=g.vehicles.scanSeat(eye,dir,max);
  if(hit?.seat==null&&!hit?.rider&&p.binoculars){
   const near=adjacent(traffic,eye,dir,max);
   if(near){hit=near;dir=toward}
  }
  if(!hit||hit.distance>max)return;
  depth=hit.distance;
  const a=hit.vehicle;
  if(!a?.crew||a.wreck||a.away||a.captured||depth<2||g.city.steam?.blocks?.(eye,hit.point)||
   g.city.tank?.scan?.(eye,dir,depth))return;
  const key=hit.rider?(a.raidCargo?.aboard(hit.rider)??g.city.life.transport?.manifest.find(q=>q.id===hit.rider)):hit.seat;
  if(key===undefined)return;
  return {vehicle:a,key,label:role(a,key),tagged:has(a,key),distance:depth}
 }
 return {
  has,remove,clear,occlude(){focus=null},get focus(){return focus},
  reset(){clear();tracked.clear();rows.length=0},
  sample(eye,dir,dt,force){
   if(force||(poll-=dt)<=0){
    poll=.15;depth=Infinity;
    const hit=trace(eye,dir);
    if(hit&&focus?.vehicle===hit.vehicle&&focus.key===hit.key)focus.distance=depth;
    else focus=hit||null
   }
   return depth
  },
  tag(){
   if(!focus||focus.tagged)return;
   add(focus.vehicle,focus.key);focus.tagged=true;
   g.audio?.play?.('tag')
  },
  leave(a,key,actor){
   if(!remove(a,key)||!actor)return;
   const e=g.ai.enemies.find(e=>e.actor===actor);
   if(!e?.alive||e.tagged)return;
   e.tagged=true;p.tagged.push(e);actor.highlight?.(true)
  },
  board(a,key,e){
   if(!e)return;
   const i=p.tagged.indexOf(e);
   if(i<0&&!e.tagged)return;
   if(i>=0)p.tagged.splice(i,1);
   e.tagged=false;add(a,key)
  },
  takeover(a){if(remove(a,1))add(a,0)},
  markers(){
   rows.length=0;
   for(const [a,row] of tracked){
    if(a.captured||a.wreck||a.away){remove(a);continue}
    for(const key of row.keys)if(typeof key==='object'&&a.raidCargo?.aboard(key.id)!==key&&!g.city.life.transport?.manifest.includes(key))remove(a,key);
    if(!row.keys.size||!a.mesh.visible)continue;
    row.count=row.keys.size;
    row.label=row.count>1?row.count+' marked':role(a,row.keys.values().next().value);
    rows.push(row)
   }
   return rows
  }
 }
}
