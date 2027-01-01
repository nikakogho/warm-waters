import {baseInfiltration} from './base-infiltration.js';
import {baseGuards} from './base-guards.js';
import {baseDefense} from './base-defense.js';
import {installBaseGates} from './base-yard-gates.js';
import {installVaultGate} from './base-interior.js';
import {permittedEntry,officerCheck,pocket} from './base-credentials.js';

const catalogue={
 baths:['Pulse Lab','EMP jammer'],stairs:['Night Optics','Thermal scope'],
 liberty:['Recovery Works','Recovery winch'],rustaveli:['Signal Range','Drone decoy'],
 vera:['Field Hospital','Field sterilizer'],mast:['Walker Hangar','Walker codes']
};
const tiers=a=>[false,a?.[1]===true,a?.[2]===true,a?.[3]===true];
const carrying=s=>s.state.taken&&!s.state.extracted;
const over=s=>s.state.captured;
function init(g,s){
 const [label,reward]=catalogue[s.district],at=s.at;
 Object.assign(s,{label,reward,state:{cards:tiers(),open:tiers(),captured:false,taken:false,extracted:false,alarm:false},
  exit:at(0,60),covert:at(-39,60),lab:at(0,-38),console:at(-14,-38),
  gates:[[1,-4.95,54.61],[1,-41,54.45],[2,2.85,27.5],[2,-34.46*s.sign,-4.75],[3,0,-30.55]]
   .map(([tier,x,z])=>({tier,pos:at(x,z)})),
  yard:installBaseGates(g,s),vault:installVaultGate(g,s),suspect:0,scrutiny:0,controls:[],pockets:[],near:false});
 Object.defineProperty(s,'captured',{get:()=>over(s),configurable:true})
}
export function installBases(g){
 const {city:c,player:p,bus}=g,u=g.world?.uptown;
 const sites=u?.survey?u.bases||[]:[];
 for(const s of sites)init(g,s);
 const roaming=()=>!g.replayId&&g.mission.id==='stairs'&&!!g.story?.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const d2=s=>(p.pos.x-s.x)**2+(p.pos.z-s.z)**2;
 function geometry(s,live){
  const q=s.state;
  s.yard(q.open[1],q.open[2]);s.vault(q.open[3]);
  s.showPrototype?.(live&&!q.taken&&d2(s)<125**2)
 }
 const closed=()=>sites.map(s=>({id:s.id,name:s.reward,label:s.label,district:s.district,x:s.exit.x,z:s.exit.z,
  status:'Closed',summary:g.replayId?'No equipment transfers in replay.':'Return in free roam after The Stairs.'}));
 if(!sites.length||g.replayId){
  let archive;
  return {locations:closed(),sites,active:false,restricted:()=>false,target:()=>null,
   update(){for(const s of sites)geometry(s,false)},snapshot:()=>archive,restore(q){archive=q}}
 }
 const save=()=>c.requestSave?.(),say=(t,k)=>g.ui?.toast?.(t,k);
 const permitted=(s,pos)=>permittedEntry(g,s,pos);
 const muted=s=>defense.muted(s)||infiltration.muted(s);
 const guards=baseGuards(g,sites,over,alarm,muted);
 const defense=baseDefense(g,sites,guards,permitted,over);
 const infiltration=baseInfiltration(g,guards,defense,breach);
 const haul=()=>sites.find(carrying);
 const foot=()=>p.alive&&p.mode==='walk'&&!p.carrying&&!g.vehicles?.mine;
 const free=()=>roaming()&&!c.prisons?.active&&!c.fatherRide?.active&&!c.extraction?.active&&!c.deadLetter?.active&&
  !c.activities?.summary?.()&&!['loaded','across'].includes(c.smuggling?.phase)&&!c.funicular?.active&&!c.boxing?.active&&!c.occupation?.inspection?.active;
 function alarm(s){
  if(over(s)||muted(s))return;
  s.state.alarm=true;s.suspect=18;bus.emit('city:fortAlarm',{id:'base-'+s.id,district:s.district,pos:s.gates[0].pos.clone(),street:s.at(0,64),keep:(x,z)=>s.inside(x,z,3)});
  say('Base alarm · City on alert','warn');save()
 }
 function breach(s,tier,pos=s.gates.find(t=>t.tier===tier)?.pos){
  if(!roaming()||!pos||over(s)||s.state.open[tier])return false;
  s.state.open[tier]=true;s.suspect=18;
  g.audio?.playAt?.('impact_metal',pos,{volume:3,pitch:.62});
  guards.challenge(s,pos,3);geometry(s,true);save();return true
 }
 function surfaced(s){
  const top=s.tunnel?.entrance;
  if(!top||p.pos.distanceToSquared(top)>2.5**2||Math.abs(p.pos.y-top.y)>.55)return false;
  return s.local(p.pos.x,p.pos.z)[1]>=56&&g.physics.lineOfSight(p.eye(),top.clone().setY(top.y+1.25))
 }
 function reward(s){
  if(s.state.extracted)return;
  s.state.extracted=true;
  c.prototypes.unlock(s.id);
  bus.emit('city:baseReward',{id:s.id,district:s.district});
  save()
 }
 function attach(s){
  const q=s.state;
  s.near=true;
  function offer(key,pos,text,hold,allowed,act,radius=2.15){
   const ok=()=>s.near&&free()&&foot()&&p.pos.distanceToSquared(pos)<radius**2;
   s.controls.push(p.addInteractable({id:'base-'+s.id+'-'+key,kind:'base',pos,radius,text,hold,once:false,
    enabled(){this.deny=null;return ok()&&allowed(this)},
    onUse(){if(ok()&&allowed(this)&&!this.deny){act();geometry(s,true);save()}}
   }))
  }
  infiltration.attach(s,offer);
  s.officers.forEach((id,i)=>{
   const tier=i+1,pos=s.men.find(m=>m.id===id).pos.clone();
   s.pockets.push({id,pos,tier});
   offer('card-'+tier,pos,'Take pass',.55,item=>{
    const man=guards.man(id);
    item.text=(man.fallen?'Recover':'Steal')+' clearance '+tier;
    return pocket(g,s,tier,man)
   },()=>{
    q.cards[tier]=true;
    g.audio?.play?.('ui_confirm');say('Clearance '+tier+' · Holster and keep clear of officers')
   },1.85)
  });
  s.gates.forEach(({tier,pos},i)=>{
   offer('gate-'+i,pos,'Scan pass',.7,item=>{
    if(q.open[tier])return false;
    item.hold=q.cards[tier]?.7:2.7;
    item.text=q.cards[tier]?'Scan clearance '+tier:'Force gate (loud) · Or steal pass '+tier;
    return true
   },()=>{
    if(!q.cards[tier]){breach(s,tier,pos);return}
    q.open[tier]=true;g.audio?.play?.('ui_confirm')
   })
  });
  offer('lab',s.lab,'Take '+s.reward,1.4,item=>{
   if(q.taken)return false;
   if(!q.open[3])item.deny='Open the vault first';
   else if(haul())item.deny='Deliver the first prototype';
   return true
  },()=>{
   q.taken=true;
   if(s.district==='mast')reward(s);
   else say('Carry '+s.reward+' out through '+(s.tunnel?'the tunnel or either gate':'either outer gate'))
  });
  offer('console',s.console,'Secure '+s.label,2.5,item=>{
   if(over(s))return false;
   if(!guards.cleared(s))item.deny='Neutralise the garrison to capture this base';
   return true
  },()=>{
   q.captured=true;q.open=[false,true,true,true];
   c.progression.award('base-capture:'+s.id,{district:s.district,xp:350,cash:80,rep:2});
   say(s.label+' secured','good')
  })
 }
 function detach(s){
  for(const off of s.controls)off();
  s.controls.length=0;s.pockets.length=0;s.near=false
 }
 bus.on('reset',()=>{infiltration.reset();sites.forEach(detach)});
 function update(dt){
  const on=roaming();
  infiltration.update(dt,on);guards.update(dt,on);defense.update(dt,on);
  for(const s of sites){
   const d=d2(s);
   if(carrying(s)&&on&&p.alive){
    if(d>250**2){s.state.taken=false;say('Prototype lost · Returned to '+s.label,'warn');save()}
    else if(foot()&&p.grounded&&(p.pos.distanceToSquared(s.exit)<16||p.pos.distanceToSquared(s.covert)<16||surfaced(s)))reward(s)
   }
   geometry(s,on);
   if(!on||d>125**2){if(s.near)detach(s);continue}
   if(!s.near&&d<105**2)attach(s);
   if(!s.near)continue;
   for(const {id,pos,tier} of s.pockets){
    if(!s.state.cards[tier]){
     const at=guards.man(id).at;
     if(at)pos.copy(at)
    }
   }
   if(!over(s))officerCheck(g,s,guards,dt)
  }
 }
 function snapshot(){
  return {guards:guards.snapshot(),defense:defense.snapshot(),sites:Object.fromEntries(sites.map(s=>[s.id,
   {...s.state,cards:tiers(s.state.cards),open:tiers(s.state.open)}]))}
 }
 function restore(data){
  infiltration.reset();
  for(const s of sites){
   detach(s);s.suspect=s.scrutiny=0;
   const row=data?.sites?.[s.id],captured=row?.captured===true,extracted=row?.extracted===true;
   s.state={cards:tiers(row?.cards),open:captured?[false,true,true,true]:tiers(row?.open),
    captured,extracted,taken:extracted||row?.taken===true,alarm:row?.alarm===true}
  }
  guards.restore(data?.guards);defense.restore(data?.defense)
 }
 function target(){
  if(!roaming())return null;
  const s=haul()||sites.find(t=>t.near&&d2(t)<82**2&&(!over(t)||!t.state.extracted));
  if(!s||!carrying(s)&&!free())return null;
  const q=s.state,point=(v,label)=>({base:s.id,x:v.x,z:v.z,label});
  if(carrying(s)&&s.tunnel&&d2(s)<95**2&&(p.pos.y<s.y-2||p.pos.distanceToSquared(s.tunnel.exit)<18**2))
   return point(p.pos.y<s.y-2?s.tunnel.entrance:s.tunnel.exit,'Escape through the tunnel with '+s.reward);
  if(carrying(s))return point(s.exit.distanceToSquared(p.pos)<s.covert.distanceToSquared(p.pos)?s.exit:s.covert,
    d2(s)>180**2?'Return now · Prototype lost beyond 250 m':'Carry '+s.reward+' out on foot');
  if(q.extracted)return point(s.console,guards.cleared(s)?'Secure '+s.label:'Optional · Neutralise the garrison');
  const hint=infiltration.hint(s);
  if(hint)return point(s.station,hint);
  for(const tier of [1,2,3]){
   if(q.open[tier]||tier===1&&s.tunnel&&s.inside(p.pos.x,p.pos.z)&&s.local(p.pos.x,p.pos.z)[1]<53)continue;
   const officer=guards.man(s.officers[tier-1]);
   if(!q.cards[tier]&&officer.at&&foot()&&g.ai.alert!=='combat'){
    const cue=officer.fallen?'Recover pass ':g.weapons.holstered?'Steal from behind · pass ':'Holster to steal pass ';
    return point(officer.at,cue+tier)
   }
   const gate=s.gates.filter(v=>v.tier===tier).sort((a,b)=>a.pos.distanceToSquared(p.pos)-b.pos.distanceToSquared(p.pos))[0];
   return point(gate.pos,'Clearance '+tier+' · '+(q.cards[tier]?'Scan pass':'Force gate'))
  }
  return point(s.lab,'Take '+s.reward)
 }
 return {sites,guards,defense,breach,permitted,restricted:guards.restricted,update,target,snapshot,restore,
  get active(){return !!haul()},
  get locations(){
   if(!roaming())return closed();
   return sites.map(s=>({id:s.id,name:s.reward,label:s.label,district:s.district,x:s.exit.x,z:s.exit.z,
    status:over(s)?'Captured':s.state.extracted?'Vault taken':'Army base',
    summary:s.reward+' · '+(s.state.extracted?c.prototypes?.hint?.(s.id)||'Unlocked':carrying(s)?'Escape on foot':'Steal three passes or breach the gates · Inspectors recognise faces up close')}))
  }
 }
}
