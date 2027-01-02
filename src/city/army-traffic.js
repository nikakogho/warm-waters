// The army on the road. Solo patrols and occasional deliveries as long as his part of town is occupied;
// where a district is free the same places in the traffic belong to ordinary cars. They use the ordinary traffic code of life.js.
// Every group stays on a round inside one district (army-sites.js). It comes and goes only where nobody can see it.
import * as T from 'three';
import {districtAt} from './occupation.js';
import {gatePursuit} from './gate-pursuit.js';
import {patrolCustody} from './patrol-custody.js';
import {installSeats} from './crew-seats.js';
import {shape,cabPanes} from '../vehicles/army.js';
import {cabGlass} from '../vehicles/cab.js';

// vehicles from the front backwards. `ahead`: this one is met from behind, the others come towards him.
// `min`: only where the army is at least this strong: `presence` of core/difficulty.js (.65 story, 1 rebel, 1.6 partisan), times
// what it still has in that district (war.js: 1.5 untouched, .35 nearly won; 1 where there is no war.js)
export const GROUPS=[
 {id:'convoy',army:['apc','truck','truck'],min:.9},{id:'escort',army:['truck','apc'],ahead:true,min:.9},{id:'patrol',army:['apc']},{id:'supply',army:['truck'],ahead:true,min:.5},
 {id:'town-a',cars:1},{id:'town-b',cars:1,ahead:true},{id:'town-c',cars:1},{id:'town-d',cars:1,ahead:true},{id:'town-e',cars:1},
 // `call`: comes only when somebody sends for it, and stops at a kerb: the truck of army-raids.js
 {id:'raid',army:['truck'],call:true},
 {id:'convoy-b',army:['apc','truck','truck'],ahead:true,min:1.3},{id:'patrol-b',army:['apc'],min:1.3},{id:'patrol-c',army:['apc'],min:2}
];
const GAP=17,SEEN=280,CAR=185,FAR=330;      // metres: between two vehicles, drawn within, out of the game beyond
export const sightOf=a=>a.army?SEEN:CAR;

export function appendGroups(g,traffic,{carrier,truck}){
 const loops=g.world.uptown.army?.loops;if(!loops)return [];
 const add=(mesh,o)=>{const a={mesh,i:traffic.length,dir:new T.Vector3(0,0,1),offset:0,extra:true,away:true,road:loops[0],...o};mesh.visible=false;g.scene.add(mesh);traffic.push(a);return a};
 return GROUPS.map((q,k)=>({...q,k,state:'away',wait:0,members:q.army?q.army.map((kind,n)=>{
  const apc=kind==='apc',from=traffic[apc?0:1],[width,half]=shape(kind)?.half||(apc?[1.45,3.5]:[1.45,3.5]);
  const mesh=new T.Mesh(from.mesh.geometry,from.mesh.material);mesh.name='Patrol '+kind;mesh.receiveShadow=true;
  const a=add(mesh,{id:'patrol-'+q.id+'-'+n,army:kind,mass:apc?5:3,width,half});
  if(apc){const t=traffic[0].mesh.getObjectByName('Boulevard turret'),head=new T.Mesh(t.geometry,mesh.material);head.position.copy(t.position);head.name='Patrol turret';mesh.add(head);a.head=head}
  a.models=apc?carrier:truck;
  // people who are not soldiers may sit in this one: it can be shot to a standstill, but it does not burn under them
  if(q.call){let health=0;a.prisoners=0;Object.defineProperty(a,'health',{get:()=>health,set:v=>{health=a.prisoners?Math.max(1,v):v}})}
  return a
 }):[add(traffic[2+k%3].mesh.clone(),{id:'town-'+q.id,width:.92,half:2.23})]}))
}

// Two soldiers to be seen, and to be hit. When the driver falls the other one takes the wheel after a while, as in crew.js.
export function patrolCrew(g,a,geo,passenger){
 if(a.army==='truck'&&a.models)a.glass=cabGlass(a.mesh,cabPanes()??undefined);
 return installSeats(g,a,geo,passenger)
}

// A stop at the kerb. a.berth={s,shift}: where on its round, and how far to the left of the lane (negative: towards the kerb).
// It comes to rest there (a.held), and drives on once `go` is set and the lane behind it is free. Returns the shift for this moment.
export const RUN=20;                        // metres in which it leaves or finds its lane
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
export function berth(a,traffic){
 const b=a.berth,n=a.road.length,d=(b.s-a.s+n*1.5)%n-n*.5;
 b.limit=Infinity;
 if(!b.out){
  if(!a.held&&b.reroute&&d<-2)return 0;
  if(d<.12)a.held=true;
  if(!a.held||!b.go){b.limit=a.held?0:Math.max(.35,Math.sqrt(3.2*Math.max(0,d-.1)));return b.shift*ease(1-(d-2)/RUN)}
  for(const c of traffic)if(c!==a&&!c.away&&!c.wreck&&!c.held&&c.speed>.5){
   const x=c.mesh.position.x-a.mesh.position.x,z=c.mesh.position.z-a.mesh.position.z,back=-(x*a.dir.x+z*a.dir.z);
   if(back>-9&&back<24&&Math.abs(x*a.dir.z-z*a.dir.x)<5&&c.dir.dot(a.dir)>.5){b.limit=0;return b.shift}
  }
  b.out=true;a.held=false
 }
 if(-d>=RUN){a.berth=null;return 0}
 return b.shift*(1-ease(-d/RUN))
}

const REROUTE_RANGE=60,REROUTE_SHIFT=-2.6,REROUTE_TRANSIT=90;
// Pull the nearest active, non-wrecked, non-captured military vehicle whose road
// passes near (x, z) to kerb-berth for up to `seconds`.
export function rerouteTo(traffic,x,z,seconds=45){
 if(!Array.isArray(traffic)||!Number.isFinite(x+z)||!(seconds>0))return null;
 let pick=null,bestScore=Infinity;
 for(const a of traffic){
  const isArmy=a.i<2||!!a.army;
  if(!isArmy||a.away||a.wreck||a.captured||a.driverOut||a.prisoners||a.berth||a.held||a.chasing||a.checkingIn)continue;
  const road=a.road;
  if(!road?.pts?.length||!(road.length>0)||!(road.step>0))continue;
  const pts=road.pts,n=road.length,as=((a.s||0)%n+n)%n;
  let minFast=Infinity,minAny=Infinity;
  for(let i=0;i<pts.length;i++){
   const p=pts[i],d=Math.hypot(p.x-x,p.z-z);
   if(d<minAny)minAny=d;
   if((p.v??10)>=8&&d<minFast)minFast=d
  }
  const useFast=minFast<=REROUTE_RANGE,base=useFast?minFast:minAny;
  if(base>REROUTE_RANGE)continue;
  const cap=Math.min(REROUTE_RANGE,base+16),m=pts.length;
  let chosen=null,bestFwd=Infinity,fallback=null,fallbackFwd=Infinity;
  const consider=(i,p)=>{
   const s=i*road.step,fwd=(s-as+n)%n;
   if(fwd>=RUN&&fwd<bestFwd){bestFwd=fwd;chosen={s,p,fwd}}
   if(fwd<fallbackFwd){fallbackFwd=fwd;fallback={s,p,fwd}}
  };
  // Prefer local closest points (one per lane passing the mouth) so the
  // vehicle berths right beside the mouth rather than at the outer edge of `cap`.
  let anyMin=false;
  for(let i=0;i<m;i++){
   const p=pts[i];
   if(useFast&&(p.v??10)<8)continue;
   const d=Math.hypot(p.x-x,p.z-z);
   if(d>cap)continue;
   const prev=pts[(i-1+m)%m],next=pts[(i+1)%m];
   if(d<=Math.hypot(prev.x-x,prev.z-z)&&d<=Math.hypot(next.x-x,next.z-z)){anyMin=true;consider(i,p)}
  }
  if(!anyMin)for(let i=0;i<m;i++){
   const p=pts[i];
   if(useFast&&(p.v??10)<8)continue;
   if(Math.hypot(p.x-x,p.z-z)<=base+1)consider(i,p)
  }
  const spot=chosen||fallback;
  if(!spot)continue;
  const truck=a.i===1||a.army==='truck';
  const score=spot.fwd-(truck?25:0);
  if(score<bestScore){bestScore=score;pick={a,spot}}
 }
 if(!pick)return null;
 const {a,spot}=pick;
 a.berth={s:spot.s,shift:REROUTE_SHIFT,go:false,out:false,limit:Infinity,
  reroute:{left:seconds,transit:REROUTE_TRANSIT,x:spot.p.x,z:spot.p.z,mouthX:x,mouthZ:z,
   hull:Number.isFinite(a.health)?a.health:null}};
 return a
}

export function releaseReroute(a){
 if(!a?.berth?.reroute)return;
 a.berth.go=true;
 delete a.berth.reroute
}

export function updateReroute(a,dt,alerted=false){
 const r=a?.berth?.reroute;
 if(!r)return 'none';
 const damaged=r.hull!==null&&Number.isFinite(a.health)&&a.health<r.hull;
 if(a.away||a.wreck||a.captured||a.driverOut||a.prisoners||a.fire>0||damaged||alerted){
  releaseReroute(a);
  return 'cancelled'
 }
 if(dt>0){
  if(a.held){
   if((r.left=Math.max(0,r.left-dt))<=0){releaseReroute(a);return 'expired'}
  }else if((r.transit=Math.max(0,r.transit-dt))<=0){
   releaseReroute(a);return 'expired'
  }
 }
 return 'active'
}

export function groupTraffic(g,traffic,groups,optic,mouth){
 const loops=g.world.uptown.army.loops,P=g.player,eye=new T.Vector3(),q=new T.Vector3();
 // Keep existing reservation indices; a patrol blocked after a pursuit
 // can also surrender and be saved on the cross-town lane.
 const supply=optic&&traffic[0]?.road;
 const custody=patrolCustody(g,groups,supply?[...loops,supply]:loops);
 let poll=0,fresh=true;
 // Share one timetable across all local freight, including escorted trucks.
 // The cross-town supply pair and requested raids never wait for this.
 const freight=groups.filter(o=>!o.call&&o.army?.includes('truck'));
 // The additional APC slots are alternatives, not a second parallel patrol.
 // Prefer the strongest available unit. Rotate only when it is eligible.
 const solos=groups.filter(o=>!o.call&&o.army?.length===1&&o.army[0]==='apc').reverse();
 const out=o=>o.state==='out';
 let next=0,delay=30,soloDelay=0,soloNext=0;
 // Routine dispatch is separate from requested raids, crew and reinforcements.
 g.bus.on('city:convoyHit',({by})=>{
  if(by!=='player')return;
  delay=Math.max(delay,90);soloDelay=Math.max(soloDelay,90)
 });
 function patrol(){
  if(soloDelay>0||!solos.length||solos.some(out)||freight.some(out))return;
  for(let i=0;i<solos.length;i++){
   const index=(soloNext+i)%solos.length,o=solos[index];
   if(!place(o))continue;
   soloNext=(index+1)%solos.length;
   soloDelay=Math.max(205,Math.min(355,245/level(o.district)));
   delay=Math.max(delay,35);
   return
  }
  soloDelay=2
 }
 function deliveries(){
  if(delay>0||!freight.length||freight.some(o=>o.state==='out'))return;
  for(let i=0;i<freight.length;i++){
   const index=(next+i)%freight.length,o=freight[index];
   if(!place(o))continue;
   next=(index+1)%freight.length;
   soloDelay=Math.max(soloDelay,45);
   delay=Math.max(150,Math.min(280,185/level(o.district)));
   return
  }
  delay=2 // no clear road, or supply cut off
 }
 const free=d=>!!g.city?.territories?.liberated(d);
 // both change under way, with a load or with every place that falls: ask every time
 const war=()=>g.city?.war?.active?g.city.war:null,level=d=>(g.difficulty?.presence??1)*(war()?.density(d)??1);
 const due=(o,d)=>!o.min||!o.army||level(d)>=o.min;
 // lorries bring something, and there has to be somebody who sends it
 const sent=(o,d)=>o.call||!o.army?.includes('truck')||(war()?.works('supply',d)??true);
 // nobody sees the place: behind a house. Which way he looks does not matter, he can turn round
 const hidden=p=>!g.physics.lineOfSight(eye.copy(P.eye()),q.copy(p).setY(p.y+1.8))&&!g.physics.lineOfSight(eye,q.setY(p.y+3));
 const gone=(p,r)=>{const d=p.distanceToSquared(P.pos);return d>r*r||d>75*75&&hidden(p)};
 const chase=gatePursuit(g,traffic,solos,supply,enter,gone,optic,mouth);
 function retire(a){a.away=true;a.jam=a.ghost=0;a.speed=0;a.stop=0;a.detonate=null;a.fire=0;a.berth=null;a.held=false;a.veer=0;a.prisoners=0;a.mesh.visible=false;a.mesh.position.set(1e6+a.i*50,-1e4,1e6);a.lamps?.reset()}
 function leave(o){
  custody.retire(o);
  // A late arrival, or one stopped by fighting, should still leave a gap.
  if(freight.includes(o)){delay=Math.max(delay,35);soloDelay=Math.max(soloDelay,25)}
  if(solos.includes(o))soloDelay=Math.max(soloDelay,60);
  for(const a of o.members)retire(a);
  o.state='away';o.busy=false;
  if(!o.army)o.wait=2+Math.random()*4
 }
 // Best place to put a group in: a straight piece, room for all of it, out of sight, and coming his way
 function place(o){
  let best=null,most=-1e9;const sight=(o.army?SEEN:CAR)+8,start=fresh?60:0;
  for(const road of loops){
   if(free(road.district)===!!o.army||!due(o,road.district)||!sent(o,road.district))continue;
   const n=road.pts.length,back=Math.round(GAP/road.step);
   for(let i=Math.floor(Math.random()*6);i<n;i+=6){
    const p=road.pts[i],dx=p.x-P.pos.x,dz=p.z-P.pos.z,d=Math.hypot(dx,dz);
    if(d>FAR-20||d<(start||75))continue;
    const c=road.pts[(i+1)%n],ux=(c.x-p.x)/road.step,uz=(c.z-p.z)/road.step,towards=-(dx*ux+dz*uz)/d;
    // towards him, or in front of him the way he looks
    const front=-(dx*Math.sin(P.yaw)+dz*Math.cos(P.yaw))/d;
    const score=(o.ahead?front-towards*.5:towards+front*.4)-d/260+Math.random()*.35;
    if(score<=most)continue;
    const spots=o.members.map((_,k)=>road.pts[(i-k*back+n*4)%n]);
    if(spots.some(s=>s.v<8))continue;
    if(spots.some(s=>traffic.some(b=>!b.away&&!b.captured&&b.mesh.position.distanceToSquared(s)<20*20)||g.vehicles.cars.some(k=>k.body.pos.distanceToSquared(s)<14*14)))continue;
    if(!start&&spots.some(s=>!gone(s,sight)))continue;
    if(start&&spots.some(s=>s.distanceToSquared(P.pos)<45*45))continue;
    most=score;best={road,i,back,n}
   }
  }
  if(!best)return false;
  return enter(o,best)
 }
 function enter(o,best){
  o.members.forEach((a,k)=>{
   a.road=best.road;a.s=((best.i-k*best.back+best.n*4)%best.n)*best.road.step;
   a.away=a.wreck=false;a.health=a.max;a.fire=a.smoke=a.stop=a.shift=0;a.detonate=null;a.blind=0;a.held=false;a.berth=null;a.veer=0;a.still=0;a.speed=8;a.engineHp=a.engineMax;a.engineLimp=a.engineDead=a.bailed=false;a.cookoff=0;
   a.mesh.material.color.setScalar(1);if(a.glass)a.glass.visible=true;a.crew?.restore();
   // there at once: the next group placed in this same moment must see it, or it is put on top of this one
   {const i=Math.round(a.s/a.road.step)%best.n,p=a.road.pts[i];a.mesh.position.copy(p);a.dir.subVectors(a.road.pts[(i+1)%best.n],p).normalize()}
  });
  o.district=best.road.district;o.state='out';o.passed=false;return true
 }
 // The truck that was sent for: it joins its round before the stop, where nobody sees it, and goes on as an ordinary patrol after.
 const called=groups.find(o=>o.call),car=called?.members[0];
 const raid=car&&{truck:car,loops,
  get out(){return called.state==='out'},
  send(road,s,shift){
   if(called.state==='out'||free(road.district))return false;
   const n=road.pts.length,at=Math.round(s/road.step);
   for(let back=70;back<460&&back<road.length*.8;back+=9){
    const i=((at-Math.round(back/road.step))%n+n)%n,p=road.pts[i];
    if(p.v<8||!gone(p,SEEN+8)||traffic.some(b=>!b.away&&!b.captured&&b.mesh.position.distanceToSquared(p)<20*20)||g.vehicles.cars.some(k=>k.body.pos.distanceToSquared(p)<14*14))continue;
    enter(called,{road,i,back:0,n});car.berth={s,shift,go:false,out:false,limit:Infinity};called.busy=true;return true
   }
   return false
  },
  drive(){if(car.berth)car.berth.go=true;called.busy=false},       // from now on it is one patrol more
  hold(){called.busy=true},
  dismiss(){if(called.state==='out')leave(called)},
  rerouteTo:(x,z,seconds=45)=>rerouteTo(traffic,x,z,seconds)
 };
 return {raid,
  available:custody.available,
  take(a){
   const group=groups.find(o=>o.members.includes(a));
   g.player.seatedTags?.remove(a);
   retire(a);
   custody.detach(a);
   if(group.members.every(m=>m.away))leave(group)
  },
  snapshot:()=>({
   ...custody.snapshot(),
   delay:freight.some(out)?Math.max(delay,35):delay,next,
   soloDelay:Math.max(soloDelay,freight.some(out)?25:0,solos.some(out)?60:0),soloNext
  }),
  reset(saved){
   chase.reset();fresh=true;poll=0;custody.reset();for(const o of groups){leave(o);o.wait=0}
   custody.reset(saved?.reservation);
   delay=Number.isFinite(saved?.delay)?Math.min(280,Math.max(0,saved.delay)):30;
   next=Number.isInteger(saved?.next)&&saved.next>=0&&saved.next<freight.length?saved.next:0;
   soloDelay=Number.isFinite(saved?.soloDelay)?Math.min(355,Math.max(0,saved.soloDelay)):0;
   soloNext=Number.isInteger(saved?.soloNext)&&saved.soloNext>=0&&saved.soloNext<solos.length?saved.soloNext:0
  },
  // a hit on one stops the others of its group
  partners:a=>groups.find(o=>o.members.includes(a))?.members||[a],
  update(dt){
   chase.update(dt);
   if(!g.city?.subsurfaceHijack){
    const hot=g.ai?.alert==='combat'||!!g.city?.occupation?.wanted||!!g.city?.life?.alerted;
    for(const a of traffic)if(a.berth?.reroute)updateReroute(a,dt,hot)
   }
   if((poll-=dt)>0)return;poll=.5;
   if(!g.city?.territories||g.mission?.id!=='stairs'||!g.story?.roaming||g.metro?.active){fresh=false;return}
   custody.update();
   delay=Math.max(0,delay-.5);soloDelay=Math.max(0,soloDelay-.5);
   // A resumed game has not rendered its first frame yet. Use normal
   // out-of-sight checks for deliveries even when a save had no delay left.
   for(const o of groups){
    if(o.state==='away'&&o.army)continue;
    if(o.call&&(o.state==='away'||o.busy)||custody.hold(o)||chase.hold(o)||o.members.some(a=>a.berth?.reroute))continue;
    if(o.state==='away'){if((o.wait-=.5)<=0&&!place(o))o.wait=1.5;continue}
    // the district has changed hands, or the army has grown too weak in it: off the street as soon as nobody looks
    // End a routine run after the first close pass, once the road is hidden.
    if((solos.includes(o)||freight.includes(o))&&o.members.some(a=>!a.away&&a.mesh.position.distanceToSquared(P.pos)<90*90))o.passed=true;
    const wrong=o.passed||free(o.district)===!!o.army||!due(o,o.district)||freight.includes(o)&&delay<=35;
    for(const a of o.members)if(!a.away)a.still=a.speed<.3&&!a.wreck?a.still+.5:0;
    const stuck=o.members.some(a=>!a.away&&a.still>25);
    if(o.members.every(a=>gone(a.mesh.position,wrong||stuck?(a.army?SEEN:CAR):FAR))&&
       (wrong||stuck||o.members.every(a=>a.mesh.position.distanceToSquared(P.pos)>FAR*FAR||a.mesh.position.distanceToSquared(P.pos)>220*220&&(P.pos.x-a.mesh.position.x)*a.dir.x+(P.pos.z-a.mesh.position.z)*a.dir.z<0)))leave(o)
   }
   const quiet=(!g.ai?.alert||g.ai.alert==='calm')&&!g.city.occupation?.wanted&&!g.city.life?.alerted;
   if(quiet)patrol();fresh=false;if(quiet)deliveries()
  }}
}

// The regular carrier and its supply truck run through the whole town. Empty and unseen they skip the districts that are free or have lost their supply, and
// stay in barracks when there is nothing left to supply.
export function bypass(g,pair,busy){
 let poll=2;const eye=new T.Vector3(),q=new T.Vector3(),road=pair[0].road,n=road.pts.length;
 const at=s=>road.pts[Math.floor(((s%road.length)+road.length)%road.length/road.step)%n];
 // free, or without a supply dump: nothing to bring there
 const free=s=>{const d=districtAt(at(s),true),war=g.city.war;return !!g.city.territories?.liberated(d)||!!war?.active&&!war.works('supply',d)};
 const unseen=p=>{const d=p.distanceToSquared(g.player.pos);return d>240*240||d>90*90&&!g.physics.lineOfSight(eye.copy(g.player.eye()),q.copy(p).setY(p.y+2))};
 // The road can fill while this pair is in barracks. Apply the same
 // clearance checks on re-entry as when skipping a liberated district.
 const clear=to=>to.every(unseen)&&!g.vehicles.cars.some(k=>to.some(p=>k.body.pos.distanceToSquared(p)<15*15))&&
  !g.city.life.traffic.some(b=>!pair.includes(b)&&!b.away&&to.some(p=>b.mesh.position.distanceToSquared(p)<18*18));
 function home(){for(const a of pair){a.away=true;a.speed=0;a.mesh.visible=false;a.mesh.position.set(1e6+a.i*50,-1e4,1e6);a.lamps?.reset()}}
 return dt=>{
  if((poll-=dt)>0)return;poll=1;
  if(!g.city?.territories||g.mission?.id!=='stairs'||!g.story?.roaming||pair.some(a=>a.wreck||a.captured||a.driverOut||a.fire||a.crew?.away||a.berth?.reroute))return;
  const [lead,truck]=pair,gap=(lead.s-truck.s+road.length)%road.length;
  if(lead.away){
   if((busy()||!free(lead.s)||!free(truck.s))&&clear([at(lead.s),at(truck.s)]))for(const a of pair)a.away=false;
   return
  }
  if(busy()||gap>60||!free(lead.s)||!free(truck.s)||!pair.every(a=>unseen(a.mesh.position)))return;
  for(let d=10;d<road.length;d+=10){
   if(free(lead.s+d)||free(lead.s+d-gap)||at(lead.s+d).v<9)continue;
   const to=[at(lead.s+d),at(lead.s+d-gap)];
   if(!clear(to))return;
   lead.s=(lead.s+d)%road.length;truck.s=(truck.s+d)%road.length;return
  }
  home()
 }
}
