// Betlemi Pump House, Sololaki: who is down there, and what the water does. Optional; nothing in the story asks for it.
// Three men, as in West Clinic. The quiet way into the office is a culvert that stands under water, and water gives a man away. The
// wheel in the west lobby drains it for a while; the needle in the hall drops, and the rifleman there leaves his round to look at it.
// Soldiers cannot follow into the culvert, so whenever they search the house they look into both ends of it.
import {siteGuards} from './site-guards.js';
import {intercept} from './relay.js';
import {lure} from './post-features.js';
import {yawTo} from '../ai/types.js';

export const DRAIN=4,DRY=90,FILL=6,PEEK=16,WADE=9;
const receipt='pump:main',LOOK=9;
export function pumpDetail(s){
 const patrol=(name,type,x,to,z)=>{
  const a=s.at(x,z),b=s.at(to,z);
  return {id:s.id+'-'+name,type,pos:a,yaw:yawTo(a,b),patrol:[a,b]}
 };
 // unequal rounds: with 17 and 18 m the two in the hall kept opposite step for minutes, and the lobby was never out of sight of both
 return [patrol('hall','rifleman',-8.5,8.5,2.6),patrol('mains','rifleman',9,-5,-9.4),patrol('office','officer',14.3,7.6,8.2)]
}

export function installPumpHouse(g){
 const {city:c,bus,player:p,ai}=g,u=g.world.uptown,s=u?.survey&&u.subsurface?.pump;
 if(!s||g.replayId){
  let archive;
  return {locations:[],target:()=>null,restricted:()=>false,update(){},snapshot:()=>archive,restore(q){archive=q}}
 }
 let shown,clock=0,level=1,sent=false,main=false,muted=false,flowing,sound=null,poll=0,again=0,turn=0,watchers=[];
 const on=()=>g.mission.id==='stairs'&&!!g.story?.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const floor=q=>Math.abs(q.y-s.y)<2.4;
 const here=()=>floor(p.pos)&&s.inside(p.pos.x,p.pos.z);
 const free=()=>on()&&!c.bases?.active&&!c.prisons?.active&&!c.fatherRide?.active&&!c.extraction?.active&&!c.deadLetter?.active&&
  !c.activities?.summary?.()&&!['loaded','across'].includes(c.smuggling?.phase)&&!c.funicular?.active&&!c.boxing?.active&&!c.occupation?.inspection?.active;
 const done=()=>main||c.progression.claimed(receipt);
 const guards=siteGuards(g,[s],()=>false,()=>{
  bus.emit('city:fortAlarm',{id:s.id,district:'stairs',pos:s.phone.clone()})
 },()=>muted,{
  detail:pumpDetail,
  assign(m,e){e.pumpGuard=s.id;if(e.type==='officer')e.radioed=true},
  message:()=>'Pump house guard calling for help · cut the line on the west wall'
 });

 // The shutter below the lower stairs stays down until Two Cups is over: that mission is played next door.
 const near=q=>Math.abs(q.pos.y-s.shutter.pos.y)<2&&Math.abs(q.pos.x-s.shutter.pos.x)<1&&Math.abs(q.pos.z-s.shutter.pos.z)<1.6;
 function shutter(){
  const open=!!c.chapters?.finished?.('cups');
  if(open===shown||!open&&(near(p)||ai?.enemies?.some(e=>e.alive&&near(e))))return;
  shown=open;s.shutter.setOpen(open)
 }

 // ---- the water: down in DRAIN seconds, away for DRY, back in FILL
 function water(dt){
  if(!clock)return;
  const back=DRAIN+DRY,was=clock;clock+=dt;
  level=clock<DRAIN?1-clock/DRAIN:clock<back?0:Math.min(1,(clock-back)/FILL);
  if(!sent&&clock>=DRAIN*.7){sent=true;send()}
  if(was<back&&clock>=back&&here())g.ui?.toast?.('The culvert is filling again','warn');
  if(level===1&&clock>back)clock=0;
  s.level?.(level)
 }
 // A crouched step in water carries 2 to 3 m, which nobody in the hall would hear. Under the vault it splashes: about 5 m through the
 // brick, 9 m along the culvert. Standing still makes none.
 bus.on('player:step',({surface})=>{if(surface==='water'&&on()&&here()&&s.culvert(p.pos))p.makeNoise?.(WADE,'wading step')});
 // The needle hangs in the hall: its rifleman goes. Without him the man on the pipe walk
 function send(){
  for(const id of ['pump-hall','pump-mains']){
   const e=guards.placed.get(id),man=e&&lure([{e}],s.at(13.7,-3),60);
   if(man){man.lookFor=LOOK;if(here())g.ui?.toast?.('Pressure drops · a guard goes to the gauge','good');return man}
  }
 }

 // ---- searching: two men look into the culvert, one from either end; a man alone takes the ends in turn
 function search(dt){
  if((poll-=dt)>0)return;
  poll=.3;
  const centre=ai?.debug?.search?.center,men=[...guards.placed.values()].filter(e=>e.alive&&!e.held&&!e.yielded&&!e.disarmed&&e.state==='search');
  if(!men.length||!centre||!floor(centre)||!s.inside(centre.x,centre.z)){again=0;watchers=[];return}
  if((again-=.3)<=0){
   again=PEEK;turn^=1;
   const d=(e,i)=>e.pos.distanceTo(s.ends[i]);
   if(men.length===1)watchers=[[men[0],turn]];
   else{
    let best=1e9;watchers=[];
    for(const a of men)for(const b of men)if(a!==b&&d(a,0)+d(b,1)<best){best=d(a,0)+d(b,1);watchers=[[a,0],[b,1]]}
   }
   for(const [e,i] of watchers){e.stim.copy(s.ends[i]);e.curious=true}
  }
  watchers=watchers.filter(([e,i])=>{
   if(!men.includes(e))return false;
   if(e.curious||e.pos.distanceTo(s.ends[i])>1.4||e.phase!=='look')return true;
   e.baseYaw=e.faceYaw=yawTo(s.ends[i],s.ends[1-i]);e.lookT=2.6;e.wait=Math.max(e.wait||0,3);return false
  })
 }

 // ---- the tap on the Betlemi road, running for good once the main valve is open
 function tap(){
  const run=done();
  if(run!==flowing){flowing=run;s.run?.(run)}
  const close=run&&s.tap&&p.pos.distanceToSquared(s.tap)<18**2;
  if(close&&!sound)sound=g.audio?.playAt?.('stream',s.tap,{volume:.35,pitch:1.5})||null;
  else if(!close&&sound){sound.stop?.();sound=null}
 }

 function offer(key,hold,text,available,act){
  const pos=s[key];
  const ready=()=>here()&&p.alive&&p.mode==='walk'&&p.grounded&&!p.carrying&&!g.vehicles?.mine&&
   p.pos.distanceToSquared(pos)<2.3**2&&available()&&free();
  p.addInteractable({id:s.id+'-'+key,pos,kind:'pump',radius:1.85,once:false,hold,text,
   enabled:ready,onUse(){if(ready()){act();c.requestSave?.()}}})
 }
 bus.on('reset',()=>{
  p.addInteractable({id:'pump-shutter',pos:s.shutter.pos,kind:'tunnel',radius:1.9,girth:.35,once:false,hold:.8,text:'Open the shutter',
   enabled(){this.deny='Chained shut · Finish Two Cups first';return shown===false&&p.alive&&p.mode==='walk'},onUse(){}});
  offer('wheel',1.4,'Drain the culvert · the gauge will drop',()=>!clock,()=>{
   clock=1e-6;sent=false;
   g.audio?.playAt?.('impact_metal',s.wheel,{volume:.5});
   g.ui?.toast?.('Culvert draining · dry for '+DRY+' seconds','good')
  });
  offer('phone',1.2,'Cut the telephone line · guards will investigate',()=>!muted,()=>{
   muted=true;
   guards.challenge(s,s.at(-14.6,-6));
   g.ui?.toast?.('Telephone line cut · nobody can call out','good')
  });
  offer('register',3,'Copy the register and open the main valve',()=>!done(),()=>{
   main=true;
   const labels=intercept(c,['stairs']);
   c.progression.award(receipt,{xp:150});
   g.audio?.playAt?.('impact_metal',s.register,{volume:.5});
   g.ui?.subtitle?.('Tap register','“Betlemi road, public tap. Shut by order of the garrison. No fault found.”',6);
   g.ui?.toast?.((labels.length?'Marked on M · '+labels.join(' · '):'Register copied · all addresses already known')+' · Water runs on the Betlemi road','good')
  })
 });
 function target(){
  if(!here()||!free()||done())return null;
  const {x,z}=s.register;
  return {x,y:s.y,z,label:'Tap register · office, through the culvert or past the hall'}
 }
 return {guards,target,send,restricted:(id,q)=>floor(q)&&guards.restricted(id,q),
  get level(){return level},get watchers(){return watchers},
  update(dt){shutter();water(dt);guards.update(dt,on());if(on())search(dt);tap()},
  get locations(){
   return on()?[{id:s.id,district:'stairs',x:s.x,z:s.z,label:'Betlemi Pump House · underground',
    status:done()?'Water running':'Army water works',
    summary:done()?'The main valve is open and the tap on the Betlemi road runs again. Surviving guards still patrol.':
     'Take the stairs below the detention yard, or the branch at the foot of the Lermontov stairs. The register lies in the office, southeast. The wheel in the west lobby drains the culvert that leads there, and the falling gauge draws a guard.'+
     (muted?' Telephone line cut.':' The telephone line runs through the box on the west wall.')}]:[]
  },
  snapshot:()=>({main:done(),muted,guards:guards.snapshot()}),
  // the water is always up again after loading
  restore(q){main=q?.main===true;muted=q?.muted===true;shown=flowing=undefined;clock=0;sent=false;level=1;again=poll=0;watchers=[];s.level?.(1);guards.restore(q?.guards)}
 }
}
