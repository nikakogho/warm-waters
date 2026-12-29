// Cold Water. Otar stays on the street while Tako chooses whether to stop.
// World checkpoints save parked cars. A short dismount leaves his seat reserved.
import {Vector3} from 'three';
import {CITY_ROAD,WEST_APPROACH} from '../world/maps/old-town-road.js';

const script=[
 [54,'Tako','Dad, they wrote it down. Cold water. Twice.'],
 [66,'Otar','The first time the hot tap stuck.'],
 [80,'Tako','I fixed that tap.'],
 [95,'Otar','You did. It turns beautifully.']
];
const receipt='ride:otar',name='Otar · Cold water';
const near=(p,q,r)=>p.distanceToSquared(q)<r*r;
const pin=(q,label)=>({x:q.x,z:q.z,label,fatherRide:true});
export function installFatherRide(g){
 const {city:c,player:p,vehicles:f,world:w}=g;
 const yard=w.uptown?.courtyards?.find(t=>t.id==='lermontovi');
 if(!yard||!f?.board)return {};
 const start=yard.points[0],stop=start.clone(),road=([x,z])=>new Vector3(x,w.groundAt(x,z),z);
 const end=road(CITY_ROAD[2]),link=road(WEST_APPROACH.at(-1));
 const turns=[...WEST_APPROACH.slice(1).reverse(),...CITY_ROAD.slice(2).reverse()].map(road);
 const waiting=pin(start,'Otar · Lermontovi'),junction=pin(link,'Otar · Betlemi turn'),home=pin(end,'Otar · Baths');
 let waved=false,panic=false;
 let riding=false,retry=0,man,car,approach,walk=[],rest,leg=0,stage=0,wait=0,pending,travel=0,previous=new Vector3();
 const done=()=>c.progression.claimed(receipt);
 const unlocked=()=>g.mission.id==='stairs'&&g.story.roaming&&c.progression.claimed('baths:rescue:c0');
 const outside=()=>unlocked()&&!c.chapters.running&&!c.chapters.inside&&!g.metro?.active&&!c.funicular?.active&&!c.boxing?.active;
 const available=()=>outside()&&!c.activities?.summary?.()&&c.smuggling?.phase!=='loaded'&&c.smuggling?.phase!=='across';
 const calm=()=>g.ai.alert==='calm'&&!c.occupation.wanted&&!c.life.alerted;
 const stopped=k=>k&&k.body.speed<.4&&k.body.U.y>.8;
 const usable=k=>k&&!k.wreck&&!k.burning&&!k.body.dead&&!k.mount;
 const say=(who,line)=>{
  if(who==='Otar')man?.play('talk');
  g.ui.subtitle(who,line,4.4)
 };
 function clearPin(){if(c.pin?.fatherRide){c.pin=null;c.footpath=null}}
 function remove(){
  man?.dispose();man=null;walk=[];approach=rest=null;waved=panic=false
 }
 function reset(){
  clearPin();if(riding&&f.riding(man))f.alight(car,{force:true});
  car=null;riding=false;stop.copy(start);leg=stage=travel=wait=0;remove()
 }
 function spawn(q){
  man=g.actors.spawn('civilian',{look:'otarwell',id:'ride-otar'});
  man.root.name=name;man.root.position.copy(q);man.setWeaponVisible(false);man.play('idle')
 }
 function move(dt){
  const pos=man.root.position,to=walk[0]||p.pos;
  man.root.rotation.y=Math.atan2(pos.x-to.x,pos.z-to.z);
  if(!walk.length)return;
  const d=pos.distanceTo(to);
  pos.lerp(to,Math.min(1,dt*1.85/(d||1)));
  man.setMove(1.85);
  if(d<=dt*1.85){walk.shift();if(!walk.length)man.setMove(0)}
 }
 function curb(k,x,z){
  const q=k.body.world(new Vector3(x,0,z),new Vector3());
  q.y=w.groundAt(q.x,q.z);
  return q
 }
 function door(k){return curb(k,k.body.kit?.bike ? .85 : 1.6,k.body.kit?.bike ? .5 : 0)}
 function canSeat(k){return usable(k)&&!f.canBoard(k,man,{far:true})}
 function invite({id}){
  const k=f.mine;
  if(!man||riding||approach||rest||done()||!available()||!calm()||!p.alive||
     id!==k?.id||!usable(k)||car&&k!==car||!stopped(k)||!near(stop,k.body.pos,9)||!canSeat(k))return;
  const dest=door(k),a=man.root.position;
  if(walk.length||a.distanceTo(dest)>11)return;
  // If parked facing the other way, walk around the nearest bumper.
  const side=a.clone().sub(k.body.pos).dot(k.body.R),path=[];
  if(side<.95&&!k.body.kit?.bike){
   const z=(a.clone().sub(k.body.pos).dot(k.body.B)>0?1:-1)*((k.body.kit?.extents?.[1]||2)+.85);
   if(side<0)path.push(curb(k,-1.55,z));
   path.push(curb(k,1.55,z))
  }
  path.push(dest);
  if(path.some((q,i)=>{
   const prev=path[i-1]||a,up=new Vector3(0,.8,0);
   return Math.abs(q.y-prev.y)>1.5||!g.physics.lineOfSight(prev.clone().add(up),q.clone().add(up))
  })){g.ui.toast('Leave space by the passenger door');return}
  walk=path;approach=k;
  say('Otar','Wait for me, Tako. These are my good knees.')
 }
 function embark(k){
  if(!f.board(k,man,{who:'otar'}))return;
  riding=true;previous.copy(k.body.pos);
  if(!leg){c.pin=junction;c.footpath=null}
  if(car){wait=4.5;return}
  car=k;wait=5;leg=stage=travel=0;
  say('Otar','Down to the baths. Turn before the square if you want to miss the soldiers.')
 }
 function talk(dt){
  const b=car.body;
  travel+=Math.min(2,b.pos.distanceTo(previous));previous.copy(b.pos);
  if((wait-=dt)>0||!calm())return;
  const line=script[stage];
  if(line&&travel>=line[0]){say(line[1],line[2]);stage++;wait=4.6}
 }
 function target(){
  if(!car)return;
  if(!riding)return pin(stop,'Otar · Return to your ride');
  if(!leg)return junction;
  const pos=car.body.pos;
  if(near(pos,end,10))return {...home,prompt:!calm()?'Otar · Lose the patrol first':'Otar · Stop by the baths'};
  return pin(turns[leg-1]||end,'Otar · Baths')
 }
 function route(){
  const pos=car.body.pos;
  // At the seam the survey guide ends. Follow the actual Old Town bends.
  for(let i=leg;i<turns.length;i++){
   if(!near(pos,turns[i],i===0?8:13))continue;
   clearPin();
   leg=i+1
  }
 }
 function finish(){
  const vehicle=car;
  if(!f.alight(car)){
   retry=2;g.ui.toast('Otar · Pull forward to a clear kerb');return
  }
  car=null;riding=false;clearPin();
  const exit=man.root.position.clone();
  rest=exit;
  // Follow the side he actually stepped out on along the verge.
  const dest=exit.clone().add(new Vector3(5,0,6));dest.y=w.groundAt(dest.x,dest.z);
  const path=g.nav.path(exit,dest,{maxNodes:160});
  // The first grid centre can land inside the hull margin. Start at the real door.
  if(path?.length&&near(exit,path[0],1.2)&&near(dest,path.at(-1),1.5)&&
     !path.some((q,i)=>q.link||(i>0&&f.inside(q,vehicle,.12))))walk=path.slice(1);
  c.progression.award(receipt,{xp:55});
  c.requestSave?.();
  say('Otar','Leave me here. You’re on the first shift tomorrow, plumber.')
 }
 function update(dt){
  if(dt<=0||!p.alive)return;
  if(pending){resume(pending);pending=null}
  if(car&&(!outside()||!near(p.pos,riding?car.body.pos:stop,36))){
   reset();return
  }
  if(car&&!usable(car)){
   if(riding)f.alight(car,{force:true});
   riding=false;
   car=null;rest=man.root.position.clone();clearPin();man.play('panic')
  }
  if(riding){
   if(f.mine!==car||p.mode!=='drive')return;
   if(!leg&&(!c.pin||c.pin.fatherRide))c.pin=junction;
   route();talk(dt);
   retry-=dt;
   if(retry<=0&&near(car.body.pos,end,10)&&calm()&&stopped(car))finish();
   return
  }
  if(rest){
   if(!near(rest,p.pos,38)){reset();return}
   move(dt);return
  }
  if(!near(stop,p.pos,38)||done()||!outside()){if(man)remove();return}
  if(!man){
   if(!near(start,p.pos,29)||!available()||g.story.civilians?.some(q=>q.who==='otar'))return;
   spawn(start)
  }
  if(!approach&&!walk.length){
   const danger=!calm();
   if(danger!==panic){panic=danger;man.play(panic?'panic':'idle')}
   if(!waved&&!panic&&f.mine&&near(p.pos,stop,22)){
    waved=true;man.play('wave')
   }
  }
  if(approach&&(approach!==f.mine||!stopped(approach)||!calm()||!available()||!usable(approach))){
   approach=null;walk=[stop]
  }
  move(dt);
  if(approach&&!walk.length){
   const k=approach;approach=null;
   if(near(man.root.position,door(k),.75))embark(k);
   if(!riding)walk=[stop]
  }
 }
 g.bus.on('vehicle:alight',({actor,why,pos})=>{
  if(!man||actor!==man)return;
  riding=false;stop.copy(pos);clearPin();
  if(why==='left')say('Otar','I’ll wait here. Give me a honk when you’re ready.')
 });
 g.bus.on('vehicle:horn',invite);g.bus.on('reset',reset);
 return {update,target,get active(){return !!car},
  prompt(){
   if(!man||riding||rest||!available()||!calm()||!near(p.pos,stop,13))return;
   const k=f.mine;
   return {...pin(stop,waiting.label),prompt:approach?'Otar · Wait for him to get in':car&&car!==k?'Otar · Get back in the same vehicle':!usable(k)?'Otar · Bring a car or a motorbike':
    !stopped(k)||!near(k.body.pos,stop,9)?'Otar · Pull over beside me':!canSeat(k)?'Otar · I need a free seat':
    car?'[H] Call Otar back':'[H] Offer Otar a lift to the baths'}
  },
  get locations(){
   if(done()||rest||!available())return [];
   if(car&&!riding)return [{...pin(stop,'Otar · Waiting'),status:'Cold water',summary:'Bring the same vehicle back beside Otar and sound the horn [H].'}];
   return [{...(car?home:waiting),status:'Cold water',summary:car?'Stop at the baths once the street is quiet.':'Pull over by the red rug. Sound the horn [H] to give your father a lift.'}]
  },
  snapshot(){return car?{id:car.id,leg,stage,travel,at:riding?door(car).toArray():stop.toArray()}:null},
  restore(s){
   reset();
   pending=s
  }}
 // City records restore before the world restores parked vehicle transforms.
 function resume(s){
   if(!s||done()||!c.progression.claimed('baths:rescue:c0'))return;
   const k=f.cars.find(q=>q.id===s.id);
   if(!usable(k)||!outside()||!Array.isArray(s.at)||s.at.length!==3||!s.at.every(Number.isFinite))return;
   const at=new Vector3(...s.at);
   if(!near(p.pos,at,36)||!near(k.body.pos,at,12))return;
   car=k;stop.copy(at);spawn(stop);
   leg=Number.isInteger(s.leg)&&s.leg>0&&s.leg<=turns.length?s.leg:0;
   stage=Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=4?s.stage:0;
   travel=Number.isFinite(s.travel)?Math.max(0,s.travel):0;wait=3
 }
}
