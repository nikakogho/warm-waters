import {siteGuards} from './site-guards.js';
import {yawTo} from '../ai/types.js';

const receipt='relay6:decoded';
const districts=['liberty','rustaveli'];
export function relayDetail(s){
 function patrol(name,type,x,to,z){
  const a=s.at(x,z),b=s.at(to,z);
  return {id:s.id+'-'+name,type,pos:a,yaw:yawTo(a,b),patrol:[a,b]}
 }
 return [patrol('west','rifleman',-13,-3,2.8),patrol('records','rifleman',-12,10,-8),
  patrol('line','officer',10,-8,8),patrol('exchange','rifleman',3,13,-2.8)]
}

// Prefer one live intercept per district. Don't burn a slot on a cleared,
// scouted or mandatory target. Clinic couriers also logged supply caches.
export function intercept(c,places=districts){
 const w=c.war,marks=[];
 const options=places.map(d=>w?.free(d)?[]:(w?.list(d)||[]).filter(t=>
  ['supply','tower','reserve','lockup'].includes(t.kind)&&!w.known(t.id)));
 for(const i of [0,1])for(const list of options){
  const t=list[i];
  if(t&&marks.length<2){w.know(t.id);marks.push(t.label)}
 }
 for(const d of places)if(marks.length<2){
  const name=c.caches?.markSupply?.(d);
  if(name)marks.push(name+' cache')
 }
 return marks
}

export function installRelay(g){
 const {city:c,bus,player:p}=g,u=g.world.uptown,s=u?.survey&&u.subsurface?.relay;
 if(!s||g.replayId){
  let archive;
  return {locations:[],target:()=>null,restricted:()=>false,update(){},snapshot:()=>archive,restore(q){archive=q}}
 }
 let code=false,muted=false,sent=false,blast=false;
 const on=()=>g.mission.id==='stairs'&&!!g.story?.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const floor=q=>Math.abs(q.y-s.y)<2.4;
 const here=()=>floor(p.pos)&&s.inside(p.pos.x,p.pos.z);
 const free=()=>on()&&!c.bases?.active&&!c.prisons?.active&&!c.fatherRide?.active&&!c.extraction?.active&&!c.deadLetter?.active&&
  !c.activities?.summary?.()&&!['loaded','across'].includes(c.smuggling?.phase)&&!c.funicular?.active&&!c.boxing?.active&&!c.occupation?.inspection?.active;
 const done=()=>sent||c.progression.claimed(receipt);
 const guards=siteGuards(g,[s],()=>false,()=>{
  bus.emit('city:fortAlarm',{id:s.id,district:'liberty',pos:s.board.clone()})
 },()=>muted,{
  detail:relayDetail,
  assign(m,e){e.relayGuard=s.id;if(e.type==='officer')e.radioed=true},
  message:()=> 'Relay guard calling for help · cut the south line'
 });
 bus.on('city:tunnelOpen',({id,method})=>{
  if(on()&&id==='relay-blast'&&method==='blast')blast=true
 });
 function update(dt){
  guards.update(dt,on());
  if(blast){blast=false;guards.challenge(s,s.at(9,10),2)}
 }
 function offer(key,hold,text,available,act){
  const pos=s[key];
  function ready(){
   return here()&&p.alive&&p.mode==='walk'&&p.grounded&&!p.carrying&&!g.vehicles?.mine&&
    p.pos.distanceToSquared(pos)<2.3**2&&available()&&free()
  }
  p.addInteractable({id:s.id+'-'+key,pos,kind:'relay6',radius:1.85,once:false,hold,text,
   enabled(){
    if(!ready())return false;
    this.deny=key==='board'&&!code?'Find the call signs in the northwest records room':null;
    return true
   },
   onUse(){if(ready()&&(key!=='board'||code)){act();c.requestSave?.()}}
  })
 }
 bus.on('reset',()=>{
  offer('desk',1.2,'Copy the call signs from the intake sheet',()=>!code&&!done(),()=>{
   code=true;
   g.ui?.subtitle?.('Clinic register','“The bed numbers are call signs. Tune the central board to hear their dispatches.” — Salome',6)
  });
  offer('breaker',1.2,'Cut outgoing calls · guards will investigate',()=>!muted,()=>{
   muted=true;
   guards.challenge(s,s.at(11,10));
   g.ui?.toast?.('Outgoing line cut · the receiver still works','good')
  });
  offer('board',3,'Decode dispatches · printer makes noise',()=>p.pos.x>s.board.x&&!done(),()=>{
   sent=true;
   const labels=intercept(c);
   c.progression.award(receipt,{xp:150});
   guards.challenge(s,s.at(2,0),2);
   g.audio?.playAt?.('impact_metal',s.board,{volume:.7});
   g.ui?.toast?.(labels.length?'Marked on M · '+labels.join(' · '):'Dispatches decoded · all locations already known','good')
  })
 });
 function target(){
  if(!here()||!free()||done())return null;
  const {x,z}=code?s.board:s.desk;
  return {x,y:s.y,z,label:code?'Decode dispatches · east face of switchboard':'Copy call signs · northwest records'}
 }
 return {guards,update,target,restricted:(id,q)=>floor(q)&&guards.restricted(id,q),
  get locations(){
   return on()?[{id:s.id,district:'liberty',x:s.x,z:s.z,label:'Relay No. 6 · underground',
    status:done()?'Decoded':code?'Call signs copied':'Army exchange',
    summary:done()?'The clinic register gave up its secrets. Surviving guards still patrol.':
     'Enter from Rustaveli in the west, use a Freedom Square tier 1 card in the east or blast the south door. '+
     (code?'Tune the central switchboard.':'Copy the call signs from the northwest records desk, then tune the central switchboard.')+
     (muted?' Outgoing calls cut.':' Cut outgoing calls at the south breaker.')}]:[]
  },
  snapshot:()=>({code,muted,sent:done(),guards:guards.snapshot()}),
  restore(q){sent=q?.sent===true;code=sent||q?.code===true;muted=q?.muted===true;blast=false;guards.restore(q?.guards)}
 }
}
