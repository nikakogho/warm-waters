// An arrest. In an occupied street an army truck draws up at the kerb, soldiers knock, break a house door in, lead one or two people
// out to the truck and drive away with them. The player may watch it to the end, or put a stop to it at any moment: at the door, on
// the way to the truck, at the tailboard, or later by stopping the truck. When no guard is left the people can be freed with [E].
// Nobody can hurt the people who are led away: they are no targets for anyone, bullets and blasts pass them by.
// The truck is a call-only patrol of army-traffic.js (life.raid), the soldiers are ordinary street posts of ai/index.js that carry
// out orders while they are calm, the door is street-door.js. How much may go on at the same time: army-day.js.
import * as T from 'three';
import {go,halt} from '../ai/move.js';
import {districtAt} from './occupation.js';
import {doorPlaces,streetDoors} from './street-door.js';
import {fleetGeometry} from '../vehicles/fleet.js';
import {bare} from '../vehicles/army.js';
import {militaryBench} from '../actors/vehicle-seats.js';

const KERB=-3.1,LANE=-.8,TAIL=4.75;              // metres: berth beside the lane, or beside parked cars; tailboard behind the centre
const FIRST=40,PACE=[150,310],SOON=[60,110],CLOSE=42,REACH=150,GONE=260;
const HOT=new Set(['combat','search','alarm']),CHURCH={x:-994,z:-1077.5};
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rnd=(a,b)=>a+Math.random()*(b-a),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const yawTo=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);   // actors look along -Z

// Where it can happen: a front door of a dwelling on the right-hand side of a patrol's round, with a clear stretch of kerb before it.
// Unit vector (dx,dz) is the way the truck drives; `side` says which side of the door that is, for door.out(m,side).
export function raidSites(u){
 if(u.raidSites)return u.raidSites;
 const out=[],keep=[...(u.army?.gates||[]).map(q=>[q.x,q.z,32]),...(u.forts||[]).map(q=>[q.x,q.z,48]),[CHURCH.x,CHURCH.z,48],
  ...Object.values(u.chapters||{}).map(([x,z])=>[x,z,28]),...(u.relays||[]).map(q=>[q.x??q[0],q.z??q[1],25]),...(u.stops||[]).map(q=>[q.x??q[0],q.z??q[1],25])].filter(q=>Number.isFinite(q[0]+q[1]));
 const stood=[...(u.army?.vehicles||[]),...(u.parked||[])],mouths=(u.lanes||[]).flatMap(({points})=>[points[0],points.at(-1)]);
 for(const d of doorPlaces(u)){
  if(d.scanned)continue;
  let best=null,near=20*20;
  for(const road of u.army?.loops||[])for(let i=0;i<road.pts.length;i++){const p=road.pts[i],k=(p.x-d.x)**2+(p.z-d.z)**2;if(k<near){near=k;best={road,i,p}}}
  if(!best)continue;
  // along the avenue nearly every house has a shop beside its front door
  if(d.shop&&best.road.district!=='rustaveli'&&best.road.district!=='liberty')continue;
  const {road,i,p}=best,n=road.pts.length,c=road.pts[(i+1)%n],l=Math.hypot(c.x-p.x,c.z-p.z),dx=(c.x-p.x)/l,dz=(c.z-p.z)/l;
  const lat=-(d.x-p.x)*dz+(d.z-p.z)*dx;
  // The Liberty loop bends past a chamfered facade. On that round
  // allow a door up to 30 degrees off square, never a longer crossing.
  const facing=Math.sin(d.yaw)*dz-Math.cos(d.yaw)*dx;
  if(lat<8.6||lat>16||facing<(road.district==='liberty'?Math.cos(Math.PI/6):.93)||Math.abs(d.y-p.y)>1.1)continue;
  // straight, and room for the truck to pull in and out
  let ok=true;for(let k=-13;k<=16&&ok;k++){const q=road.pts[(i+k+n)%n],s=k*road.step;ok=Math.hypot(q.x-p.x-dx*s,q.z-p.z-dz*s)<(k>-5&&k<10?1:3.4)&&Math.abs(q.y-p.y)<3}
  if(!ok||keep.some(([a,b,r])=>Math.hypot(a-d.x,b-d.z)<r))continue;
  // at the kerb if that is free, otherwise in the second row; the way from the door to the tailboard goes between the parked cars
  const cars=stood.map(q=>({x:(q.x-d.x)*dx+(q.z-d.z)*dz,z:(q.x-d.x)*dz-(q.z-d.z)*dx,l:q.kind?3.9:2.5,army:!!q.kind})).filter(q=>Math.abs(q.x)<30&&q.z>0&&q.z<lat);
  for(const [shift,past] of [[KERB,6.2],[KERB,7.6],[KERB,5.2],[LANE,6.2],[LANE,7.8],[LANE,4.8],[LANE,9.4],[LANE,3.4]]){
   if(facing<.93&&shift!==KERB)continue; // no diagonal through a row of parked cars
   const x=d.x+dz*(lat+shift)+dx*past,z=d.z-dx*(lat+shift)+dz*past,tail=past-TAIL;
   if(mouths.some(([a,b])=>Math.hypot(a-x,b-z)<11))continue;
   if(cars.some(q=>q.army&&Math.abs(q.x-past)<9)||shift===KERB&&cars.some(q=>Math.abs(q.x-past)<q.l+(q.x>past?11:15))||cars.some(q=>{const k=Math.min(1,q.z/(lat+shift));return Math.abs(q.x-tail*k)<q.l+.75}))continue;
   const s=((i*road.step+(d.x-p.x)*dx+(d.z-p.z)*dz+past)%road.length+road.length)%road.length;
   out.push({id:d.id,door:d,road,s,shift,past,dx,dz,lat,x:d.x,y:d.y,z:d.z,truck:V(x,u.ground(x,z),z),side:dx*Math.cos(d.yaw)-dz*Math.sin(d.yaw)>0?1:-1,district:road.district});break
  }
 }
 return u.raidSites=out
}

const WHO=[[1,'Woman from the house'],[3,'Man from the house'],[5,'Baker'],[2,'Old woman'],[4,'Young woman'],[0,'Old man']];
const THANKS=['Go. I never saw your face. Thank you.','They had a list. Tell the others there is a list.','My mother is still inside. God keep you.','I thought nobody would come.'];
const PLEAS=['That is a baker’s house. Ask anybody in the street.','We are only neighbours here. Whom did we harm?','You have the wrong door. Look at the number again.','At least let them take a coat.'];
const KIND=['Mind the step. Slowly.','Take your coat. The truck is cold.','I only drive them, mother. Go inside.','Nobody will push you. Just walk.'];

export function installArmyRaids(g){
 const u=g.world?.uptown,life=()=>g.city.life,A=g.ai?.debug;
 if(!u?.survey||!u.army||!A||!g.ai.deployPost||!g.city?.armyDay)return {};
 const {player:P,bus,ai}=g,day=g.city.armyDay,H=g.world.groundAt,tmp=V(),tmp2=V(),hand=V(0,-900,0);
 let S=null,next=FIRST,serial=0,recent=[],kit=null,litter=[],why='',tried={},keep=null,slow=0,told=0,freed=0;
 const benches=[];raidSites(u);
 const raid=()=>life()?.raid,say=(who,line,at,r=26,sec=3.4)=>{if(flat(P.pos,at)<r)g.ui?.subtitle?.(who,line,sec)};
 const voice=(name,at,volume=1,pitch=1)=>g.audio?.playAt?.(name,tmp.set(at.x,at.y+1.6,at.z).clone(),{volume,pitch});
 const active=m=>!!m.e&&!m.in&&m.e.alive&&!m.e.yielded&&!m.e.asleep&&!m.e.disarmed&&ai.enemies.includes(m.e);
 const guards=()=>S.men.filter(active),dead=t=>t.wreck||t.driverOut||t.crew?.empty||t.prisoners>0&&t.health<=t.max*.12;

 // ---- people without a gun: placed by hand, never part of the fight
 function person(variant,at,yaw,pose='idle'){
  const actor=g.actors.spawn('civilian',{variant,id:'raid-'+serial+'-'+variant});
  actor.setWeaponVisible?.(false);actor.root.position.copy(at);actor.root.rotation.y=yaw;actor.play?.(pose);
  return {actor,pos:actor.root.position,variant,pose,path:null,i:0,speed:0,face:null}
 }
 const pose=(c,p)=>{if(c.pose!==p){c.pose=p;c.actor.play?.(p)}};
 function send(c,path,speed){c.path=path;c.i=0;c.speed=speed}
 function walk(c,dt){
  const r=c.actor.root;let want=null,v=0;
  if(c.path&&!c.hold){
   const w=c.path[c.i],dx=w.x-r.position.x,dz=w.z-r.position.z,d=Math.hypot(dx,dz);
   if(d<.12){if(++c.i>=c.path.length)c.path=null}
   else{v=c.speed;const k=Math.min(1,v*dt/d);r.position.x+=dx*k;r.position.z+=dz*k;want=yawTo({x:0,z:0},{x:dx,z:dz})}
   const y=w.y,h=H(r.position.x,r.position.z);r.position.y+=((Number.isFinite(h)&&Math.abs(h-y)<1?h:y)-r.position.y)*Math.min(1,dt*12)
  }else if(c.face)want=yawTo(r.position,c.face);
  if(want!==null){const e=Math.atan2(Math.sin(want-r.rotation.y),Math.cos(want-r.rotation.y));r.rotation.y+=T.MathUtils.clamp(e*6,-5,5)*dt}
  c.actor.setMove?.(v,0,c.pose==='panic')
 }
 const drop=c=>{if(!c.gone){c.gone=true;c.actor.dispose?.()}};

 // ---- soldiers. Calm ones follow orders (e.duty); any suspicion or fight is the ordinary AI's business
 function duty(A,e,dt){
  const m=e.raid;if(!m||!S||S.fight)return false;
  e.chatCd=9;e.crouch=false;
  if(m.to){
   if(m.sent!==m.to){m.sent=m.to;e.home.copy(m.to);go(A,e,m.to,m.speed||1.35,{direct:!!m.direct})}
   if(e.arrived&&!e.waiting){if(flat(e.pos,m.to)>1.2&&!m.again){m.again=true;m.direct=false;m.sent=null}else{m.to=null;m.there=true}}
   else{e.faceYaw=null;return true}
  }
  if(m.face)e.faceYaw=yawTo(e.pos,m.face);
  return true
 }
 function order(m,to,{speed=1.35,direct=false,face=null}={}){
  if(!active(m))return;const e=m.e;
  m.to=to.clone();m.speed=speed;m.direct=direct;m.face=face;m.there=m.again=false;m.sent=null;e.duty=duty;e.home.copy(m.to);
  if(e.state==='return'){halt(A,e);A.enter(e,'post')}
 }
 // Through a doorway or over the tailboard: there is no floor for the path finder, so he is moved by hand and nothing else looks after him
 function glide(m,points,seconds,then){
  const e=m.e;halt(A,e);const from=e.pos.clone(),all=[from,...points];let t=0,l=0;const at=all.map((p,i)=>i?l+=p.distanceTo(all[i-1]):0);
  e.ghost=true;m.glide=true;
  e.script=(e,dt)=>{
   if(!m.glide)return true;
   t+=dt;const s=Math.min(1,t/seconds)*l;let i=1;while(i<all.length-1&&at[i]<s)i++;
   const a=all[i-1],b=all[i],k=(s-at[i-1])/Math.max(.001,at[i]-at[i-1]);
   e.pos.lerpVectors(a,b,Math.min(1,k));
   if(flat(a,b)>.05){const w=yawTo(a,b),d=Math.atan2(Math.sin(w-e.yaw),Math.cos(w-e.yaw));e.yaw+=d*Math.min(1,dt*9);e.actor.root.rotation.y=e.yaw}
   e.eye.set(e.pos.x,e.pos.y+1.64,e.pos.z);e.gy=e.pos.y;e.actor.setMove?.(l/seconds);
   if(t>=seconds){m.glide=false;e.actor.setMove?.(0);then?.()}
   return true
  }
 }
 function release(m){if(m.e){m.e.script=null;m.e.ghost=false;m.glide=false;m.inside=false}}
 function lift(e){                                 // off the street, not a loss: he sits in the truck, or he has gone home
  const i=ai.enemies.indexOf(e);if(i<0)return;
  A.paths.cancel(e);ai.enemies.splice(i,1);if(e.alive)A.alive--;
  for(let k=A.joins.length-1;k>=0;k--)if(A.joins[k].e===e)A.joins.splice(k,1);
  const b=ai.bodies?.findIndex(b=>b.enemy===e)??-1;if(b>=0)ai.bodies.splice(b,1);
  const t=P.tagged?.indexOf(e)??-1;if(t>=0)P.tagged.splice(t,1);
  if(!e.alive)bus.emit('city:reserveRetired',{enemy:e});
  e.actor.dispose?.()
 }
 function board(m){
  if(S.truck.wreck){release(m);m.home=false;return}
  m.hp=m.e.health;m.maxHealth=m.e.maxHealth;m.in=true;m.glide=false;
  P.seatedTags?.board(S.truck,m,m.e);lift(m.e);m.e=null;seats()
 }
 function step(m,pos,face){                         // one man out of the truck
  if(!m.in||m.lost||S.truck.wreck)return false;
  const t=S.truck,e=ai.deployPost({id:m.id+(m.out?'-'+m.out:''),type:'rifleman',pos,yaw:yawTo(pos,face||S.door.place),patrol:[]},t);
  if(!e)return false;
  P.seatedTags?.leave(t,m,e.actor);
  if(e.actor?.rig)e.actor.rig.dismount=.38;
  m.out=(m.out||0)+1;m.e=e;m.in=false;e.raid=m;if(m.hp>0)e.health=Math.min(e.maxHealth,m.hp);
  m.to=null;m.face=face||null;e.duty=duty;e.chatCd=9;seats();return true
 }

 // ---- the truck: who sits where, and what one sees of the men in the back
 const bed=(t,x,o)=>t.mesh.localToWorld(o.set(x,1.27,-2.44)),tailPoint=(t,o,side=0)=>{
  o.copy(t.mesh.position).addScaledVector(t.dir,-TAIL);o.x+=side*t.dir.z;o.z-=side*t.dir.x;o.y=H(o.x,o.z);return o};
 // A soldier keeps his identity through every deployment. Only the rear
 // pair move forward when a civilian needs their place at the tailgate.
 const aboard=id=>S?.men.find(m=>m.id===id&&m.in);
 function casualty(m){
  P.seatedTags?.remove(S.truck,m);
  m.hp=0;m.in=false;m.lost=true
 }
 function lostCargo(){
  for(const m of S.men)if(m.in)casualty(m);
  seats()
 }
 function hitRider(id,damage){
  const m=aboard(id);
  if(!m||S.truck.wreck||!(damage>0))return;
  const health=m.maxHealth||100;
  m.hp=(m.hp||health)-health*(damage>=20?1:.5);
  if(m.hp>0)return {killed:false};
  casualty(m);seats();return {killed:true}
 }
 function clearCargo(){
  for(const m of S.men)P.seatedTags?.remove(S.truck,m);
  delete S.truck.raidCargo;
  for(const b of benches)if(b){b.visible=false;b.userData.inactive=true;delete b.userData.rider}
 }
 function seats(){
  const t=S?.truck;if(!t?.mesh.add)return;
  for(let i=0;i<Math.max(S.men.length,benches.length);i++){
   const m=S.men[i],present=!!m?.in&&!t.wreck;
   if(!benches[i]){
    if(!present)continue;
    const b=benches[i]=militaryBench(g,t,i);
    b.load('bench-rifleman',bare(fleetGeometry('bench-rifleman','near')));
    b.name='Guard in the back';b.visible=false;t.mesh.add(b)
   }
   const b=benches[i];
   if(present){
    const x=i%2?.56:-.56;
    const occupied=S.people.some(c=>['climb','aboard','jump'].includes(c.state)&&seatOf(c)*x>0);
    b.position.set(x,0,m.back?(occupied?-.44:-2.44):-1.44);
    b.userData.rider=m.id;
    if(!b.visible)b.board?.()
   }else delete b.userData.rider;
   b.visible=present;b.userData.inactive=!present
  }
 }
 const seatOf=c=>S.people.length>1?(S.people.indexOf(c)?.62:-.62):-.56;
 function ride(c){const t=S.truck;bed(t,seatOf(c),c.pos);c.actor.root.rotation.y=Math.atan2(t.dir.x,t.dir.z)+(t.veer||0);if(c.vis!==t.mesh.visible)c.actor.root.visible=c.vis=t.mesh.visible}
 function climb(c,up){c.state=up?'climb':'jump';c.t=0;c.path=null;pose(c,'idle')}
 function climbing(c,dt){
  const t=S.truck,up=c.state==='climb',k=(c.t+=dt/(up?1.9:1.1));tailPoint(t,tmp,seatOf(c)*.5);bed(t,seatOf(c),tmp2);
  const q=Math.min(1,up?k:1-k),a=Math.min(1,q/.55),b=Math.max(0,(q-.55)/.45);
  c.pos.lerpVectors(tmp,tmp2,b*.6+a*.4);c.pos.y=tmp.y+(tmp2.y-tmp.y)*a*(1+.12*Math.sin(b*Math.PI));
  c.actor.root.rotation.y=Math.atan2(-t.dir.x,-t.dir.z)+(b>.4?Math.PI*Math.min(1,(b-.4)/.5):0);c.actor.setMove?.(a<1?.7:0);
  if(k<1)return;
  if(up){c.state='aboard';pose(c,'sit');ride(c)}else{c.state='down';c.pos.copy(tmp);if(c.vis===false)c.actor.root.visible=c.vis=true}
  t.prisoners=S.people.filter(c=>c.state==='aboard'||c.state==='climb').length;seats()
 }

 // ---- choosing the place
 const strip=(a,b)=>{                               // can one walk there upright, shoulder to shoulder with nothing
  const l=flat(a,b)||1,ox=-(b.z-a.z)/l*.36,oz=(b.x-a.x)/l*.36;
  for(const s of [-1,1])for(const h of [.5,1.25])if(!g.physics.lineOfSight(tmp.set(a.x+ox*s,a.y+h,a.z+oz*s),tmp2.set(b.x+ox*s,b.y+h,b.z+oz*s)))return false;
  return true};
 const firm=p=>{const q=A.paths.snap(p,V(),2);return !!q&&flat(q,p)<.75&&Math.abs(q.y-p.y)<.8};
 function spots(q){
  const d=q.door,s=Math.sin(d.yaw),c=Math.cos(d.yaw),at=(m,o)=>{const x=d.x+s*m+c*o*q.side,z=d.z+c*m-s*o*q.side;return V(x,H(x,z),z)};
  const tail=(o,m=0)=>{const x=q.truck.x-q.dx*(TAIL+m)+q.dz*o,z=q.truck.z-q.dz*(TAIL+m)-q.dx*o;return V(x,H(x,z),z)};
  return {at,front:at(1.15,0),ram:at(1.1,.12),second:at(1.35,-1.05),wall:at(1.9,-3.7),kerb:at(3.4,2.9),via:at(2.3,.35),tail:tail(0),left:tail(1.5,.3),right:tail(-1.5,.3),near:[at(1.5,-6.6),at(1.35,-8.3)]}
 }
 // null when it can happen here now, otherwise what is in the way
 function bar(q,p){
  if(!Number.isFinite(p.front.y+p.tail.y+p.via.y+p.kerb.y))return 'no ground';
  const soft=['ram','second','wall','kerb','tail','left','right'].find(k=>!firm(p[k]));if(soft)return 'no room at '+soft;
  if(q.district==='liberty'&&(!strip(p.at(.15,0),p.front)||!strip(p.ram,p.second)))return 'blocked doorstep';
  if(!strip(p.front,p.via)||!strip(p.via,p.tail))return 'something on the way to the truck';
  if(g.vehicles?.cars?.some(k=>{const x=k.body.pos.x-q.truck.x,z=k.body.pos.z-q.truck.z;return Math.abs(x*q.dz-z*q.dx)<4.5&&Math.abs(x*q.dx+z*q.dz)<17}))return 'a car in the berth';
  const e=ai.enemies.find(e=>e.alive&&Math.abs(e.pos.y-p.front.y)<3&&(flat(e.pos,p.front)<4||flat(e.pos,p.tail)<3));
  return e?'soldier '+e.id:null
 }
 const fits=(q,p)=>!(why=bar(q,p)||'');
 // a district whose lockup is gone has nowhere to take anybody
 const jail=q=>{const war=g.city.war;return !war?.active||war.works('lockup',q.district)};
 const choices=only=>raidSites(u).filter(q=>only?q.id===only&&jail(q):!recent.slice(-3).includes(q.id)&&day.occupied(q)&&jail(q)).map(q=>{
  const x=q.x-P.pos.x,z=q.z-P.pos.z,d=Math.hypot(x,z),front=-(x*Math.sin(P.yaw)+z*Math.cos(P.yaw))/(d||1);
  return {q,d,score:Math.abs(d-75)-front*28+(recent.includes(q.id)?60:0)+rnd(0,45)}}).filter(k=>only||k.d>CLOSE&&k.d<REACH).sort((a,b)=>a.score-b.score);
 // Checks and squads fill every gap in a street where he stays, and then no raid would ever come. So one door near him is always
 // kept free. The place held is a point inside the house: squads march past it, only other scenes settle a little further on
 const hold=(q,owner,o)=>day.take(owner,{x:q.x-Math.sin(q.door.yaw)*2,z:q.z-Math.cos(q.door.yaw)*2,r:0,...o});
 function reserve(){
  if(keep){const d=flat(keep.q,P.pos);if(d>CLOSE-10&&d<REACH+15&&day.occupied(keep.q)&&jail(keep.q))return;keep.lease.end();keep=null}
  for(const {q} of choices().slice(0,6)){if(!fits(q,spots(q)))continue;const lease=hold(q,'raid-soon',{people:1});if(lease){keep={q,lease};return}}
 }
 function begin(only,street=!only&&Math.random()<.25){
  const r=raid();why=r?.out?'truck is out':'no place near';if(!r||r.out)return false;
  const list=choices(only);if(keep){keep.lease.end();if(!only)list.unshift(...list.splice(list.findIndex(k=>k.q===keep.q)>>>0,1));keep=null}
  tried={};for(const {q} of list.slice(0,9)){
   const p=spots(q);if(!fits(q,p)){tried[q.id]=why;continue}
   const size=Math.random()<.4?3:4,two=Math.random()<.45;
   const lease=hold(q,'raid',{men:size,people:(two?2:1)+2});if(!lease){tried[q.id]=why='no room';continue}
   kit??=streetDoors(g);const door=kit.take(q.door);if(!door){lease.end();why='doors';return false}
   if(!r.send(q.road,q.s,q.shift)){door.end();lease.end();tried[q.id]=why='nowhere to come from';continue}
   lease.r=8;lease.move({x:q.x+q.dx*3,z:q.z+q.dz*3});
   serial++;recent.push(q.id);if(recent.length>14)recent.shift();
   const cast=WHO.slice().sort(()=>Math.random()-.5);
   S={n:serial,q,p,door,lease,truck:r.truck,phase:'drive',t:0,fight:false,calm:0,seen:false,byHim:false,paid:false,people:[],crowd:[],cast,street,two,
    men:Array.from({length:size},(_,i)=>({i,id:'raid-'+serial+'-'+i,role:['ram','second','kind','wall'][i],hp:0,in:true,back:i>1||size===3&&i>0,e:null})),plea:Math.random()<.6,opens:Math.random()<.25};
   S.truck.raidCargo={aboard,hitRider,destroy:lostCargo};seats();
   neighbours();return true
  }
  return false
 }
 // Two people from next door, there before the truck is; if he can see the place they stay away
 function neighbours(){
  for(const at of S.p.near){if(S.crowd.length>1||!firm(at)||!day.unseen(at,1,200))continue;
   const [v,name]=S.cast[4+S.crowd.length];S.crowd.push({...person(v,at,yawTo(at,S.p.via)),name,face:S.p.via})}
  // Somebody may be taken from the pavement in front of his house instead
  if(S.street){const at=S.p.at(1.5,-.4);if(day.unseen(at,1,200)){const [v,name]=S.cast[0];S.two=false;S.people.push({...person(v,at,S.q.door.yaw+Math.PI),name,state:'waits',face:S.p.kerb})}else S.street=false}
 }

 // ---- the scene
 const phase=p=>{S.phase=p;S.t=0;S.k=0};
 const man=role=>S.men.find(m=>m.role===role&&active(m))||guards()[0];
 const path=()=>[S.p.front.clone(),S.p.via.clone(),tailPoint(S.truck,V())];
 function captive(i){const [v,name]=S.cast[i],c={...person(v,S.door.out(-1.1),S.q.door.yaw+Math.PI,'surrender'),name,state:'inside'};c.actor.root.visible=c.vis=false;S.people.push(c);return c}
 function noticed(){                                // once in a scene, and only if it is near
  if(S.said||flat(P.pos,S.q)>105)return;S.said=true;
  if(told++<6||Math.random()<.4)g.ui?.toast?.(S.street?'Shouting nearby  ·  Soldiers are holding somebody':'Shouting nearby  ·  Soldiers at a door','warn')
 }
 function watching(){if(!S.seen&&flat(P.pos,S.q)<95&&g.physics.lineOfSight(P.eye(),tmp.set(S.p.front.x,S.p.front.y+1.5,S.p.front.z)))S.seen=true}
 function called(){                                 // nothing comes of it: they get in and leave
  if(S.men.some(active))phase('board');else{raid()?.drive();phase('over')}
 }
 const loose=()=>S.people.filter(c=>['led','down','climb','waits'].includes(c.state)),held=()=>S.people.filter(c=>!['free','gone','inside'].includes(c.state));

 const steps={
  drive(){
   const t=S.truck;
   if(!raid().out||S.t>100||!t.berth){why='the truck did not get there';if(t.berth)t.berth=null;raid().drive();return phase('over')}
   if(t.held&&t.speed<.05){if(!day.calm()){why='alarm on arrival: '+(g.ai.alert!=='calm'?g.ai.alert:g.city.occupation?.wanted?'wanted':'a job or chapter');raid().drive();return phase('over')}phase('out')}
  },
  out(){
   const to={ram:S.p.ram,second:S.p.second,kind:S.p.kerb,wall:S.p.wall},m=S.men.find(m=>m.in&&!m.skip);
   if(m&&S.t>S.k){S.k=S.t+.45;if(step(m,to[m.role],m.role==='kind'?S.p.front:m.role==='wall'?S.p.near[0]:S.q.door)){order(m,to[m.role],{speed:m.role==='ram'?1.9:1.6,face:m.face})}else if(S.t>16)m.skip=true}
   if(S.men.every(m=>!m.in||m.skip)){
    if(!guards().length)return called();
    if(S.t>26||S.men.every(m=>!active(m)||m.role!=='ram'&&m.role!=='second'||m.there))phase(S.people.length?'stop':'knock')
   }
  },
  // taken in the street: papers, hands up, along to the truck
  stop(){
   const c=S.people[0],m=man('ram');if(!m)return;
   c.face=m.e.pos;
   if(!S.k){S.k=1;order(m,S.p.at(2.6,-.4),{face:c.pos});m.e.actor.play?.('point');voice('vox_notice',m.e.pos,1.6);say('Soldier','You. Papers.',c.pos,30);noticed()}
   if(S.k===1&&S.t>4){S.k=2;pose(c,'surrender');voice('vox_alert',m.e.pos,1);say('Soldier','You are on the list. Hands on your head.',c.pos,30)}
   if(S.k===2&&S.t>6.5){c.state='led';c.wait=0;phase('lead')}
  },
  knock(){
   const m=man('ram');if(!m)return;
   if(S.k===0){S.k=1;m.e.actor.play?.('point');S.door.knock(false);voice('vox_notice',m.e.pos,1.4);say('Soldier','Open the door. Document check.',S.q,42);noticed()}
   if(S.k===1&&S.t>3.2){S.k=2;S.door.knock(true);voice('vox_alert',m.e.pos,1.5);say('Soldier',S.opens?'I can hear you in there.':'Last warning.',S.q,42)}
   if(S.k===2&&S.t>6){S.k=3;if(S.opens)S.door.open(1);else{S.door.knock(true);m.to=null;m.inside=true;glide(m,[S.door.out(.42,.1)],.45)}}   // with his shoulder
   if(S.k===3&&S.t>(S.opens?7.1:6.4)){
    if(!S.opens){S.door.smash();voice('vox_alert',m.e.pos,1.6,.95)}
    const c=S.crowd[0];if(c){pose(c,'panic');c.after=S.t+5}
    phase('enter')
   }
  },
  enter(){
   const pair=[man('ram'),S.men.find(m=>m.role==='second'&&active(m))].filter((m,i,l)=>m&&l.indexOf(m)===i);
   if(S.t>S.k*.9+.5&&S.k<pair.length){const m=pair[S.k++];m.to=null;m.inside=true;glide(m,[S.door.out(.75,m.role==='ram'?0:-.1),S.door.out(-1.15,S.k===1?-.3:.3)],1.25)}
   if(S.k>=pair.length&&pair.every(m=>!m.glide)&&S.t>2.6){phase('inside');S.stay=rnd(4.5,7.5);while(S.people.length<(S.two?2:1))captive(S.people.length)}
  },
  inside(){
   if(S.k===0&&S.t>1.1){S.k=1;voice('vox_alert',S.door.out(-1),.8,.95);g.audio?.playAt?.('impact_wood',S.door.out(-1),{volume:1,pitch:.6})}
   if(S.k===1&&S.t>2.6){S.k=2;const c=S.crowd[1]||S.crowd[0];if(c&&S.plea){pose(c,'talk');c.face=S.p.wall;say(c.name,PLEAS[S.n%PLEAS.length],c.pos,26,4)}}
   if(S.t<S.stay)return;
   S.people.forEach((c,i)=>{c.state='led';c.wait=i*2.6;c.door=true});phase('lead');voice('vox_alert',S.door.out(0),1.2);say('Soldier','Out. Hands on your head. Walk.',S.q,34)
  },
  lead(dt){
   const men=guards();if(!men.length)return;
   // those from the house follow their prisoner out, the others go to the tailboard
   for(const m of men)if(!m.leads){
    m.leads=true;
    if(m.inside)m.exit=S.people.length>1&&m.role==='second'?4:1.5;
    else order(m,m.role==='wall'?S.p.wall:S.p.right,{face:m.role==='wall'?S.p.near[0]:S.p.via})
   }
   for(const m of men)if(m.inside&&S.t>m.exit&&!m.glide&&!m.leaving){m.leaving=true;glide(m,[S.door.out(1.15,.05)],1.5,()=>{release(m);m.leaving=false;order(m,m.role==='ram'?S.p.left:S.p.via.clone().lerp(S.p.tail,.55),{speed:1.25,direct:true,face:S.p.tail})})}
   if(S.k===0&&S.t>3.4){S.k=1;const m=S.men.find(m=>m.role==='kind'&&active(m));if(m){m.e.actor.play?.('talk');say('Young soldier',KIND[S.n%KIND.length],m.e.pos,26,3.6)}}
   for(const c of S.people){
    if(c.state==='led'){
     if((c.wait-=dt)>0)continue;
     if(c.vis===false)c.actor.root.visible=c.vis=true;
     pose(c,'surrender');
     if(!c.path&&!c.sent){c.sent=true;send(c,path(),1.12)}
     // nobody walks to the truck by himself
     c.hold=c.i>0&&!men.some(m=>flat(m.e.pos,c.pos)<6.5);
     if(!c.path&&!S.people.some(o=>o.state==='climb'))climb(c,true)
    }
   }
   if(S.people.every(c=>['aboard','free','gone'].includes(c.state)))phase('board');
   else if(S.t>70)called()
  },
  board(){
   const men=guards(),t=S.truck;
   if(t.wreck||dead(t))return phase('wait');
   for(const m of men){
    if(m.inside&&!m.leaving&&!m.glide){m.leaving=true;glide(m,[S.door.out(1.15)],1.4,()=>{release(m);m.leaving=false});continue}
    if(m.inside||m.glide||m.home)continue;
    m.home=true;order(m,tailPoint(t,V(),(m.i%2?-.6:.6)),{speed:1.7,direct:flat(m.e.pos,tailPoint(t,tmp))<9})
   }
   const m=men.find(m=>m.home&&!m.glide&&(m.there||flat(m.e.pos,tailPoint(t,tmp))<1.3));
   if(m&&!men.some(m=>m.glide)&&HOT.has(m.e.state)===false){
    const x=m.i%2?-.45:.45,a=t.mesh.localToWorld(V(m.i%2?.4:-.4,1,-3.95));m.to=null;glide(m,[a,t.mesh.localToWorld(V(m.i%2?-.5:.5,1.35,-2.5))],1.35,()=>board(m))
   }
   if(!men.length){raid().drive();phase('away');S.k=t.s}
   else if(S.t>45)for(const m of men)if(!m.glide&&day.unseen(m.e.pos,1,120))board(m)
  },
  away(dt){
   const t=S.truck;S.lease.move(t.mesh.position);
   if(!S.shutAt)S.shutAt=clock+14;
   if(!raid().out)return finish();
   if(S.stopNow||dead(t)&&S.men.some(m=>m.in)||t.speed<.3&&!t.held&&flat(P.pos,t.mesh.position)<30&&(S.still=(S.still||0)+dt)>5)return halted();
   if(t.speed>1)S.still=0;
   if(S.t>14&&day.unseen(t.mesh.position,7,290,3)&&flat(t.mesh.position,P.pos)>75){
    if(held().length&&S.seen&&!S.word){S.word=true;g.ui?.subtitle?.('','The truck is gone. Somebody sweeps up the glass.',4)}
    raid().dismiss();finish()
   }
  },
  // stopped on the road, by a bullet, a car across the lane or a dead driver: the men in the back get out
  halted(dt){
   const t=S.truck,m=S.men.find(m=>m.in);t.stop=Math.max(t.stop,1.5);
   if(m&&S.t>S.k){
    S.k=S.t+.5;const at=tailPoint(t,V(),m.i%2?2.4:-2.4);
    if(step(m,at,P.pos)){order(m,at,{speed:2.4,face:P.pos.clone()});ai.challengePost(m.e.id,P.pos.clone())}
    else if(S.t>20){casualty(m);seats()}
   }
   if(!m&&guards().length){if((S.quiet=(S.quiet||0)+dt)>14){S.quiet=0;for(const m of S.men)m.home=false;phase(dead(t)?'wait':'board')}}
   else if(!m)phase(held().length?'open':'over')
  },
  // no truck to leave with: they stand guard over the people until somebody comes, or nobody looks any more
  wait(){
   for(const m of guards()){if(m.inside&&!m.glide&&!m.leaving){m.leaving=true;glide(m,[S.door.out(1.15)],1.4,()=>{release(m);m.leaving=false})}
    else if(!m.inside&&!m.post){m.post=true;const c=loose()[0];order(m,c?c.pos.clone().addScaledVector(tmp.set(S.q.dx,0,S.q.dz),m.i%2?1.7:-1.7):tailPoint(S.truck,V(),m.i%2?2:-2),{face:c?c.pos:S.p.via})}}
   for(const c of loose()){c.hold=true;pose(c,'bound')}
   if(!S.truck.wreck&&!held().length){raid().drive()}
  },
  // no guard is left, the people are still there
  open(){
   const t=S.truck;
   if(!held().length)return phase('over');
   if(S.people.some(c=>c.state==='aboard')){if(!dead(t)&&S.t>15){raid().drive();phase('away');S.still=0}}
   else if(S.t>5&&!S.left){S.left=true;raid().drive()}
  },
  // the house was not taken after all: somebody comes to the door
  thanks(){
   if(S.k===0){S.k=1;S.door.open(.8);const c=S.people[0]?.state==='inside'?S.people[0]:captive(0);S.host=c;c.state='host';pose(c,'idle')}
   const c=S.host;
   if(S.k===1&&S.t>1.2){S.k=2;c.actor.root.visible=c.vis=true;send(c,[S.door.out(.25)],1.1)}
   if(S.k===2&&!c.path){S.k=3;S.t=0;c.face=P.pos;c.actor.play?.('talk');pay(c)}
   if(S.k===3&&S.t>4.2){S.k=4;c.face=null;send(c,[S.door.out(-1.2)],1.2)}
   if(S.k===4&&!c.path){drop(c);c.state='gone';S.door.close(.8);raid().drive();phase('over')}
  },
  over(){if(!S.left){S.left=true;raid()?.drive()}if(S.t>4&&!S.people.some(c=>c.state==='free'||c.state==='jump')&&(S.door.shut||day.unseen(S.q,2,170)))finish()}
 };
 const PARKED=new Set(['out','stop','knock','enter','inside','lead','board','wait','halted']);
 const CREW=new Set(['drive','away','over','open','thanks','halted']);

 function halted(){
  // A pursuit moves the encounter to the truck. Keep traffic recycling
  // from taking the vehicle away while the escort is fighting on foot.
  if(S.phase==='away')S.onRoad=true;
  raid().hold();
  S.stopNow=false;S.fight=false;S.still=0;S.quiet=0;
  for(const m of S.men)m.home=m.post=m.leads=false;
  if(!S.men.some(m=>m.in))return phase(guards().length?'board':'open');
  phase('halted');S.k=.4
 }
 // A fight: orders are off, the men in the house come out, prisoners duck where they are
 function fight(){
  S.fight=true;S.calm=0;
  for(const c of S.people)if(c.state==='climb')climb(c,false);
  for(const m of S.men){m.leads=m.home=m.post=false;m.to=null;
   if(!active(m))continue;
   if(m.inside){m.leaving=true;const e=m.e;glide(m,[S.door.out(1.1,m.role==='ram'?.2:-.2)],m.role==='ram'?.8:1.6,()=>{release(m);m.leaving=false;e.home.copy(S.p.front)})}
   else if(m.glide){release(m);const q=A.paths.snap(tailPoint(S.truck,tmp),V(),2);if(q)m.e.pos.copy(q)}}
  for(const c of S.crowd){pose(c,'panic');c.path=null}
 }
 function settle(){                                  // calm again, some of them are still on their feet
  S.fight=false;for(const m of S.men){m.leads=m.home=m.post=m.there=false}
  for(const c of S.crowd)pose(c,'idle');
  const t=S.truck;
  if(t.wreck||dead(t))return phase('wait');
  if(S.onRoad)return halted();
  if(loose().length){for(const c of loose()){if(c.state!=='led'){c.state='led';c.wait=0}c.sent=false;c.path=null}phase('lead');for(const c of S.people)if(c.state==='led'){c.sent=true;send(c,[tailPoint(t,V())],1.12)}}
  else phase('board')
 }
 function lone(){                                    // the last guard is out of it
  S.fight=false;for(const c of S.crowd)pose(c,'idle');
  // The escort clock can start before either actor exits the doorway.
  // A person still hidden in the house needs no interaction in the street.
  for(const c of S.people)if(c.state==='led'&&c.vis===false)c.state='inside';
  if(S.men.some(m=>m.in)&&S.phase!=='away')return halted();
  if(held().length)phase('open');else if(S.byHim&&!S.people.some(c=>c.state!=='inside')&&!S.street&&S.phase!=='drive')phase('thanks');else phase('over')
 }

 // ---- freeing
 const reach=c=>c.state==='aboard'?S.truck.speed<.3&&flat(P.pos,tailPoint(S.truck,tmp))<3.1:['led','down','waits'].includes(c.state)&&flat(P.pos,c.pos)<2.8;
 const clear=()=>!!S&&!S.men.some(m=>m.in&&!m.skip||active(m)&&flat(m.e.pos,P.pos)<60);
 function pay(c){
  say(c.name,THANKS[S.n%THANKS.length],P.pos,99,4.4);
  if(S.paid)return;S.paid=true;freed++;
  g.city.progression?.award?.('raid:'+S.n,{xp:60,rep:1,influence:4,district:S.q.district==='stairs'?'stairs':S.q.district});
  g.ui?.toast?.(S.phase==='thanks'?'Arrest prevented  ·  Word gets round':S.people.length>1?'Prisoners freed  ·  Word gets round':'Prisoner freed  ·  Word gets round','good');
  bus.emit('city:raidFreed',{n:S.n,district:S.q.district});g.city.requestSave?.()
 }
 function untie(){
  if(!clear())return;let first=true;
  for(const c of S.people)if(c.state==='aboard'||['led','down','waits'].includes(c.state)&&flat(c.pos,P.pos)<9){
   if(first){pay(c);first=false}
   c.loose=true;if(c.state==='aboard')climb(c,false);else run(c)
  }
  if(!S.people.some(c=>c.state==='aboard'||c.state==='jump'))S.truck.prisoners=0;
  seats()
 }
 function run(c){
  c.state='free';c.hold=false;c.actor.root.visible=c.vis=true;pose(c,'idle');c.t=0;c.path=null;
  if(c.door&&S.door.openness>.5&&flat(c.pos,S.p.front)<14&&strip(c.pos,S.p.front)){send(c,[S.p.front.clone(),S.door.out(-1.2)],3);c.indoors=true;return}
  // away from him, along the street
  const away=Math.atan2(c.pos.x-P.pos.x,c.pos.z-P.pos.z),tries=[0,.8,-.8,1.6,-1.6,2.4,-2.4,Math.PI];let k=0;
  const seek=()=>{if(c.gone||c.state!=='free'||k>=tries.length)return;const a=away+tries[k++],x=c.pos.x+Math.sin(a)*46,z=c.pos.z+Math.cos(a)*46,y=H(x,z),to=Number.isFinite(y)?A.paths.snap(V(x,y,z),V(),4):null;
   if(!to||flat(to,c.pos)<20)return seek();A.paths.request(c,c.pos,to,p=>p?send(c,p.map(q=>q.clone()),3.1):seek())};
  seek()
 }
 function people(dt){
  for(const c of S.people){
   if(c.gone)continue;
   if(c.state==='climb'||c.state==='jump'){climbing(c,dt);if(c.state==='down'&&c.loose)run(c);continue}
   if(c.state==='aboard'){ride(c);continue}
   if(c.state==='inside')continue;
   if(S.fight&&c.state!=='free'){c.path=null;c.sent=false;pose(c,'panic')}
   if(S.phase==='open'&&c.state!=='free'){c.path=null;pose(c,'bound');c.face=P.pos}
   walk(c,dt);
   if(c.state==='free'){
    c.t+=dt;if(c.indoors&&!c.path){drop(c);c.state='gone';S.door.close(.7)}
    else if(!c.indoors&&(c.t>3&&day.unseen(c.pos,2,120)||c.t>60&&flat(c.pos,P.pos)>45)){A.paths.cancel(c);drop(c);c.state='gone'}
   }
  }
  for(const c of S.crowd){if(c.gone)continue;if(c.after&&S.phase!=='knock'&&!S.fight&&(c.after-=dt)<=0){c.after=0;pose(c,'idle')}walk(c,dt)}
 }

 // ---- the end of a scene
 function finish(){
  const s=S;if(!s)return;
  for(const m of s.men){if(m.e){m.e.raid=null;if(m.e.alive&&!m.e.yielded){release(m);m.e.duty=null}litter.push(m.e)}}
  for(const c of s.people){A.paths.cancel?.(c);drop(c)}
  for(const c of s.crowd)litter.push(c);
  if(s.truck){s.truck.prisoners=0;const r=raid();if(r?.out)r.drive()}
  clearCargo()
  if(s.door.shut||day.unseen(s.q,2,170))s.door.end();else{s.door.close(.8);litter.push({door:s.door,q:s.q})}
  s.lease.end();S=null;next=day.wait(s.seen||s.said||s.paid?rnd(...PACE):rnd(...SOON))
 }
 // What is left lying or standing about goes when he is away
 function sweep(){
  for(let i=litter.length-1;i>=0;i--){
   const q=litter[i];let done=false;
   if(q.door){done=q.door.shut||day.unseen(q.q,2,170);if(done)q.door.end()}
   else if(q.actor&&q.path!==undefined&&q.variant!==undefined){done=day.unseen(q.pos,1,170);if(done)drop(q)}
   else if(!ai.enemies.includes(q))done=true;
   else if(q.alive&&!q.yielded){if(flat(q.pos,P.pos)>45&&day.unseen(q.pos,1,220))done=ai.withdrawPost(q)}
   else if(q.yielded){if(!q.held&&flat(q.pos,P.pos)>230&&day.unseen(q.pos,1,280)){lift(q);done=true}}
   else done=ai.retirePost(q);
   if(done)litter.splice(i,1)
  }
 }
 // A standalone restore can precede AI reset. Retire any guards still on its roster, including those from a finished scene.
 function wipe(){
  if(S){clearCargo();for(const c of [...S.people,...S.crowd]){A.paths?.cancel?.(c);drop(c)}for(const m of S.men)if(m.e&&ai.enemies.includes(m.e))lift(m.e);if(S.truck){S.truck.prisoners=0;S.truck.berth=null}S.door.end();S.lease.end();S=null}
  for(const q of litter){if(q.door)q.door.end();else if(q.variant!==undefined&&q.path!==undefined)drop(q);else if(ai.enemies.includes(q))lift(q)}
  litter=[];for(const b of benches)if(b){b.visible=false;b.userData.inactive=true}
  keep?.lease.end();keep=null;if(raid()?.out)raid().dismiss();next=FIRST
 }
 // not `low`: the weapons and the bodies of the guards lie at the same tailboard, and people come before loot
 const offer=()=>P.addInteractable?.({kind:'raid',id:'raid-free',pos:hand,radius:3,hold:1,once:false,text:'Cut them loose',enabled:()=>P.mode==='walk'&&!P.handsBusy&&clear()&&S.people.some(reach),onUse:untie});
 bus.on('reset',()=>{wipe();offer()});
 for(const name of ['enemy:killed','enemy:surrender','enemy:tied'])bus.on(name,({enemy,by}={})=>{const m=S&&enemy&&S.men.find(m=>m.e===enemy);if(m){if(by!=='resistance'&&by!=='enemy')S.byHim=true;if(name==='enemy:killed')release(m)}});
 bus.on('city:convoyHit',({id,by}={})=>{if(!S||id!==S.truck.id||by!=='player')return;S.byHim=true;if(S.phase==='away')S.stopNow=true});

 let clock=0,ahead=0;
 return {
  get scene(){return S},get why(){return why},get tried(){return tried},get reserved(){return keep?.q.id},get count(){return serial},sites:()=>raidSites(u),
  begin:(id,street)=>!S&&begin(id,street),finish,wipe,fits:q=>fits(q,spots(q)),spots,
  update(dt){
   if(!(dt>0)||g.state!=='playing')return;
   clock+=dt;kit?.update(dt);
   if((slow-=dt)<=0){slow=2;if(litter.length)sweep();
    const location=S?.onRoad?S.truck.mesh.position:S?.q;
    if(S&&(!day.roam()||g.city.chapters?.running||S.phase!=='away'&&flat(P.pos,location)>GONE&&day.unseen(location,8,GONE))){
     // nobody is there to see it: what stands in the street is put away behind his back
     if(S.phase!=='drive'||!day.roam())raid()?.dismiss();if(!S.seen&&!S.paid)next=20;const s=S;finish();if(!s.seen&&!s.paid)next=30}
    else if(S)watching()}
   if(!S){
    const calm=()=>day.calm()&&day.occupied(P.pos)&&P.alive!==false;
    if((next-=dt)<=0){next=4;if(calm()&&!begin())reserve()}
    else if((ahead-=dt)<=0){ahead=1;if(calm())reserve()}
    return}
   if(S.truck.wreck){
    if(S.men.some(m=>m.in))lostCargo();
    if(S.phase==='drive')phase('over');
    if(S.phase==='away')halted()
   }
   for(const b of benches)if(b?.visible)b.tick(dt,!!S.fight);
   S.t+=dt;
   if(S.shutAt&&clock>S.shutAt&&!S.shutDone){S.shutDone=true;S.door.close(1.1)}
   const men=guards();
   if(!S.fight&&!['drive','over','thanks'].includes(S.phase)&&men.some(m=>HOT.has(m.e.state)))fight();
   if(S.fight){
    if(!men.length)lone();
    else if(men.some(m=>HOT.has(m.e.state)||m.e.held))S.calm=0;
    else if((S.calm+=dt)>5&&!men.some(m=>m.glide))settle();
    // those already on the bench get out again
    if(S?.fight&&S.phase!=='away'){const m=S.men.find(m=>m.in&&!m.skip);if(m&&S.truck.speed<.3&&(S.again=(S.again||0)-dt)<=0){S.again=.6;if(step(m,tailPoint(S.truck,V(),m.i%2?2.2:-2.2),P.pos)){ai.challengePost(m.e.id,P.pos.clone())}else if((S.stuck=(S.stuck||0)+1)>25)m.skip=true}}
   }else if(!men.length&&!CREW.has(S.phase)&&S.phase!=='out'&&!(S.phase==='board'&&S.men.some(m=>m.in)))lone();
   if(!S)return;
   // on the road it stands as long as they fight for it. When nobody is left in the back, the driver takes a while to make up his mind
   // (on the way out of its berth as well: there it used to roll on, with the guards still on the bench)
   if(S.fight||PARKED.has(S.phase)||S.phase==='open'&&S.t<15&&S.people.some(c=>c.state==='aboard'))S.truck.stop=Math.max(S.truck.stop,1);
   if(dead(S.truck)&&S.truck.prisoners>0)S.truck.stop=Math.max(S.truck.stop,2);
   people(dt);
   if(!S.fight)steps[S.phase]?.(dt);
   if(!S)return;
   // the prompt stands where the next one can be reached
   const c=clear()&&S.people.find(reach);
   if(c){if(c.state==='aboard'){tailPoint(S.truck,hand);hand.y+=.9}else hand.set(c.pos.x,c.pos.y+.9,c.pos.z)}else hand.y=-900
  },
  // A scene is over when the game is loaded. Only that it happened is kept, so nobody is paid twice
  snapshot:()=>({serial,recent:recent.slice(-8),freed}),
  restore(s){wipe();serial=Math.max(0,Math.floor(Number(s?.serial)||0));recent=Array.isArray(s?.recent)?s.recent.filter(q=>typeof q==='string').slice(-14):[];freed=Math.max(0,Math.floor(Number(s?.freed)||0))}
 }
}
