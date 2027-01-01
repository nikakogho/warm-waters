import {Vector3,Matrix4} from 'three';
import {Civilians} from '../story/civilians.js';
import {raycast} from '../ai/targets.js';
import {TYPES,PART} from '../ai/types.js';
import {hold,SEATS} from '../vehicles/passenger.js';
import {keyArt} from './key-art.js';

const names=['Bride','Groom','Hired driver','Photographer','Claimant','Claimant','Contact'];
const clothes=[[1,1],[3,8],[0,5],[5,3],[4,4],[0,6],[2,3]];
const front={...SEATS.saloon,hip:[0,.52,0],floor:.27,feet:[[.1,.27,-.66],[-.12,.27,-.61]],
 hands:[[.156,.84,-.44],[-.156,.84,-.44]],tip:.21};
const back={...front,feet:[[.1,.27,-.43],[-.12,.27,-.45]],hands:[[.11,.62,-.33],[-.11,.62,-.33]]};
// Low sill and the rear bench of the two-door. Mission art faces +Z,
// but hold() works with each rotated actor's local -Z forward.
const sportFront={...front,low:true,hip:[0,.26,0],floor:.18,feet:[[.10,.18,-.74],[-.11,.18,-.72]],
 hands:[[.148,.73,-.285],[-.148,.73,-.285]],tip:.20};
const sportRear={...back,low:true,hip:[0,.28,0],floor:.18,feet:[[.11,.18,-.47],[-.11,.18,-.47]],
 hands:[[.12,.5,-.29],[-.12,.5,-.29]],tip:.14};
const xz=v=>[v.x,v.z],valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const face=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
function unseat(g,q){
 if(!q.ride)return;
 const a=q.actor;
 q.ride.release();q.ride=null;a.mesh.raycast=q.footRay;g.scene.add(a.root);
 delete a.root.userData.keySeat;a.root.rotation.set(0,0,0);
 if(q.prop)q.prop.visible=true
}
function sit(q,car,driver,x,z){
 if(q.ride)return;
 const a=q.actor,coupe=car.style==='coupe';
 const seat=coupe?(driver?sportFront:sportRear):(driver?front:back);
 if(coupe){x=Math.sign(x)*(driver?(q.keySon?.33:.38):.34);z=driver?-.236:-.78}
 a.setMove(0);a.play('idle');q.ride=hold(a,seat);car.mesh.add(a.root);
 a.root.position.set(x,seat.floor,z);a.root.rotation.set(0,Math.PI,0);
 a.root.userData.keySeat=q.keySon?'son':'civilian';
 // Plain actors opt out of Three raycasts. While mounted, route the
 // same posed capsules through the car's glass / nearest surface test.
 q.footRay=a.mesh.raycast;
 const seatBody={alive:true,actor:a,pos:new Vector3()},seatTargets={enemies:[seatBody]},inv=new Matrix4();
 a.mesh.raycast=(r,hits)=>{
  a.root.getWorldPosition(seatBody.pos);
  const hit=raycast(seatTargets,r.ray.origin,r.ray.direction,r.far);
  if(!hit||hit.distance<r.near)return;
  const normal=r.ray.direction.clone().negate().transformDirection(inv.copy(a.mesh.matrixWorld).invert());
  hits.push({object:a.mesh,face:{normal},distance:hit.distance,point:hit.point})
 };
 if(q.prop)q.prop.visible=false
}

export function keyPeople(g,site,s){
 const H=g.world.groundAt,point=([x,z])=>new Vector3(x,H(x,z),z);
 const civ=new Civilians(g,()=>{}),targets={enemies:[]},people=new Map();
 const start=[...site.guests,site.contact],desk=point(site.desk),contact=point(site.contact);
 const publish=point(site.publish),camera=point(start[3]),portrait=point(start[0]);
 const a=new Vector3(),b=new Vector3(),player=g.player;
 let officer,props,last=null,quiet=0,posing=0;
 const save=()=>g.city.requestSave?.();
 const state=()=>s.people;
 const near=q=>Math.hypot(player.pos.x-q[0],player.pos.z-q[1])<145;
 function part(id,where){
  const son=id==='son',opts=son?{id:'key-son'}:{id:'key-'+id,variant:clothes[id][0],outfit:clothes[id][1]};
  const actor=g.actors.spawn(son?'officer':'civilian',opts);
  actor.setWeaponVisible(false);
  const q={id:'key-'+id,who:son?'Lt Sokolov':names[id],actor,pos:actor.root.position,alive:true,
   type:son?'officer':'civilian',health:state().health??TYPES.officer.health,keySon:son};
  q.pos.copy(point(where));actor.root.name=q.who;people.set(id,q);
  if(son){
   q.keyDamage=damage;targets.enemies=[q];officer=q
  }else{
   q.prop=props.attach(actor,id);q.keyHurt=()=>g.bus.emit('civilian:hurt',{by:'player',civilian:q});
   civ.list.push(q)
  }
  return q
 }
 function remove(id){
  const q=people.get(id);if(!q)return;
  if(q.ride)unseat(g,q);q.prop?.dispose();q.actor.dispose();people.delete(id);
  if(q.keySon){officer=null;targets.enemies=[]}
  else civ.list.splice(civ.list.indexOf(q),1)
 }
 function dispose(){
  for(const id of people.keys())remove(id);
  props?.dispose();props=null;quiet=posing=0;last=null
 }
 function damage(hit){
  const e=officer;
  if(!e?.alive||s.dead||s.outcome||e.ride)return;
  const amount=(hit.amount||0)*(hit.part==='head'?TYPES.officer.head:PART[hit.part]??1);
  if(amount<=0)return;
  e.health=Math.max(0,e.health-amount);state().health=e.health;
  if(!e.health){
   s.phase='dead';s.dead=true;e.alive=false;e.yielded=false;
   e.actor.die?.({dir:hit.dir,part:hit.part});
   g.ui.toast('Lt Sokolov killed · You can still publish the signed order','warn')
  }else e.actor.play('hit',{part:hit.part,dir:hit.dir??new Vector3()});
  save()
 }
 // Use the same zone tests as ordinary infantry and captives. Occupants
 // are handled by the car's windows and bodywork, never hit a second time.
 function officerRay(o,d,max){
  if(!officer?.alive||officer.ride||s.outcome)return null;
  return raycast(targets,o,d,max)
 }
 civ.visible=q=>!q.ride&&q.actor.root.visible;
 const civilianRay=(o,d,max)=>civ.list.length?civ.raycast(o,d,max):null;
 const visible=(x,y)=>g.physics.lineOfSight(a.copy(x).setY(x.y+.93),b.copy(y).setY(y.y+.93));
 const stop=(q,look)=>{
  q.actor.setMove(0);
  if(look)q.actor.root.rotation.y=face(q.pos,look)
 };
 // Follow ordinary nav corners only. Losing sight beyond the custody
 // radius strands him where he stands; no warp or catch-up through walls.
 function walk(q,dest,dt,speed=1.7,r=.35){
  const p=q.pos,d=p.distanceTo(dest);
  if(d<=r){stop(q,dest);return true}
  q.retry=(q.retry||0)-dt;
  let to=dest;
  if(d>4||!visible(p,dest)){
   if(q.retry<=0&&(!q.path?.length||q.end.distanceToSquared(dest)>1.5)){
    q.retry=.65;q.end=dest.clone();
    q.path=g.nav.path(p,dest,{maxNodes:2400})||[]
   }
   while(q.path?.length&&q.path[0].distanceToSquared(p)<.32**2)q.path.shift();
   to=q.path?.[0];
   if(!to||!visible(p,to)){stop(q);return false}
  }else q.path=null;
  q.actor.root.rotation.y=face(p,to);
  const l=Math.max(.01,Math.hypot(to.x-p.x,to.z-p.z)),f=Math.min(1,speed*dt/l);
  const x=p.x+(to.x-p.x)*f,z=p.z+(to.z-p.z)*f,y=H(x,z);
  if(!Number.isFinite(y)||Math.abs(y-p.y)>.52){stop(q);return false}
  p.set(x,y,z);q.actor.setMove(speed);return false
 }
 // Wait at the end of the walk while Tako is watching. Unload only
 // out of view, so a signed agreement never makes a person blink out.
 const outOfView=q=>q.pos.distanceToSquared(player.pos)>15**2&&(
  !visible(q.pos,player.pos)||Math.sin(player.yaw)*(q.pos.x-player.pos.x)+Math.cos(player.yaw)*(q.pos.z-player.pos.z)>0);
 function son(dt){
  const sport=s.fleet?.sport;
  const seated=s.phase==='drive'||s.outcome==='published'&&!s.foot;
  const where=seated&&sport?.active?xz(sport.mesh.position):s.foot;
  if(s.dead||s.phase==='dead'){
   if(officer?.alive||!where||!near(where))remove('son');
   return
  }
  if(!where||!near(where)||state().released){remove('son');return}
  const e=officer??part('son',where);
  if(seated){if(sport?.active)sit(e,sport,true,.38,0);return}
  if(e.ride||last==='drive'){unseat(g,e);e.pos.copy(point(where))}
  if(last!==s.phase){
   e.path=null;e.yielded=['yielded','custody','exchange'].includes(s.phase);
   e.actor.play(s.phase==='yielded'?'surrender':'idle')
  }
  if(s.phase==='custody'&&player.mode==='walk'&&e.pos.distanceTo(player.pos)<10){
   walk(e,player.pos,dt,3.1,1.36)
  }else if(s.outcome==='published'){
   walk(e,point([-1645.97,-1698.3]),dt);
  }else if(s.outcome){
   if(walk(e,point(site.walk[1]),dt,1.9)){
    stop(e,desk);
    if(outOfView(e)){state().released=true;remove('son');return}
   }
  }else stop(e,posing>0?camera:player.pos);
  s.foot=xz(e.pos)
 }
 function boardWalk(q,car,i,side,dt){
  const dx=q.pos.x-car.mesh.position.x,dz=q.pos.z-car.mesh.position.z;
  const x=dx*car.dir.z-dz*car.dir.x,z=dx*car.dir.x+dz*car.dir.z;
  // Approach the far-side doors around the bumper, not through the bonnet.
  const door=car.at(side*1.36,i===2?0:-.7);
  if(!q.bumper&&side*x<1&&Math.abs(z)>2.4)q.bumper=Math.sign(z);
  if(!q.bumper&&side*x<1)q.bumper=z<0?-1:1;
  if(q.bumper){
   const end=q.bumper*2.85;
   if(Math.abs(z)<2.45&&x*side<-.85){
    walk(q,car.at(-side*1.52,end),dt,2.1,.2);return false
   }
   if(!walk(q,car.at(side*1.52,end),dt,2.1,.2))return false;
   q.bumper=0
  }
  return walk(q,door,dt,2.1,.54)
 }
 function guests(dt){
  const ride=s.outcome==='keys'||s.outcome==='staff',car=s.fleet?.[s.outcome==='staff'?'staff':'sport'];
  const departed=!!s.cars?.departed;
  let board=0;
  for(let i=0;i<start.length;i++){
   const saved=state()['at'+i],pos=valid(saved)?saved:start[i];
   const inCar=i<3&&ride&&(departed||state()['seat'+i]);
   if((inCar?!car?.active||!near(xz(car.mesh.position)):!near(pos))||
      ((i===4||i===5)&&s.outcome!=='hearing')||state()['gone'+i]){remove(i);continue}
   const q=people.get(i)??part(i,pos);
   if(i<3&&ride&&car?.active&&(s.outcome!=='staff'||car.ready||departed)){
    const side=i===0?-1:1;
    if(inCar||boardWalk(q,car,i,side,dt)){
     sit(q,car,i===2,side*.38,i===2?0:-.69);state()['seat'+i]=true;board++
    }
   }else if(i<2&&s.outcome==='hearing'){
    const away=point([-1609.4+i*.78,-1675.6-i*.53]);
    if(walk(q,away,dt,1.5)&&outOfView(q)){state()['gone'+i]=true;remove(i);continue}
   }else if(i===4||i===5){
    if(walk(q,point([site.hearing[0]-1.4+(i-4)*1.16,site.hearing[1]+.8]),dt))stop(q,contact)
   }else stop(q,i<2?camera:i===3?portrait:i===6?player.pos:desk);
   if(!q.ride&&s.outcome)state()['at'+i]=xz(q.pos)
  }
  if(board===3)car.boarded=true;
 }
 // Check each cue only when it can play. A surrender or a deal
 // immediately interrupts the photographer and clears the ambient line.
 function conversation(dt){
  const atStop=s.phase==='visit',d=state(),e=officer;
  const quietStreet=g.ai?.alert==='calm'&&!g.city.occupation?.wanted;
  if(s.outcome||s.dead||s.car!=='ok'||!quietStreet||!atStop&&s.phase!=='drive'){
   if(quiet>0)g.ui.hideSubtitle?.('wedding');
   quiet=posing=0;return
  }
  quiet=Math.max(0,quiet-dt);posing=Math.max(0,posing-dt);
  if(quiet||g.ui.coversGuide)return;
  function play(flag,who,text){
   d[flag]=true;quiet=5.5;g.ui.subtitle(who,text,5,{id:'wedding'})
  }
  if(atStop&&e?.alive&&!e.ride&&e.pos.distanceTo(player.pos)<17&&visible(player.pos,e.pos)){
   if(!d.called&&s.escort==='ok')
    return play('called','Escort','Лейтенант Соколов, водитель ждёт. · Lieutenant Sokolov, the driver is waiting.');
   if(!d.portrait&&people.get(3)?.alive&&visible(e.pos,camera)){
    posing=5;stop(e,camera);
    play('portrait','Lt Sokolov','One more. Just me and the car. They can wait.');
    save();return
   }
  }
  if(!d.refused&&s.phase==='drive'&&!s.read&&desk.distanceTo(player.pos)<13)
   return play('refused','Hired driver','I showed them the receipt. They took both keys and told me to wait.');
  if(!d.photo&&camera.distanceTo(player.pos)<12)
   play('photo','Photographer','ერთიც, გთხოვთ! · One more of the two of you, please.')
 }
 const off=g.bus.on('explosion',({pos,radius=6,by})=>{
  if(!pos||by==='enemy')return;
  for(const q of people.values())if(q.alive&&!q.ride&&q.pos.distanceTo(pos)<radius*.75&&visible(pos,q.pos)){
   if(q.keySon)damage({amount:140,part:'body',dir:q.pos.clone().sub(pos).normalize()});
   else{q.keyHurt();break}
  }
 });
 return {
  update(dt){
   const fleet=s.fleet,sport=fleet?.sport;
   if(!near(site.desk)&&!near(site.contact)&&!near(site.challenge)&&!(s.foot&&near(s.foot))&&
    !(sport?.active&&near(xz(sport.mesh.position)))&&!(fleet?.staff?.active&&near(xz(fleet.staff.mesh.position)))){
    if(props)dispose();return
   }
   props??=keyArt(g,site,point);props.update(s);
   son(dt);guests(dt);conversation(dt);last=s.phase
  },
  get officer(){return officer},civilianRay,officerRay,
  restore:dispose,dispose(){dispose();off?.()}
 }
}
