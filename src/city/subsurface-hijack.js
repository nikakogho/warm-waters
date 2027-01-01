// Repeatable underground tactical command consoles at Relay No. 6 and West Clinic:
// 1. District Trunk Blackout (90 s active, 120 s cooldown after expiry)
// 2. Convoy Signal Reroute / Tunnel-Mouth Ambush (45 s berth window, 180 s cooldown)
import {rerouteTo,releaseReroute,updateReroute} from './army-traffic.js';

export const BLACKOUT_DURATION=90,BLACKOUT_COOLDOWN=120;
export const REROUTE_WINDOW=45,REROUTE_COOLDOWN=180;
const BLACKOUT_HOLD=1.6,REROUTE_HOLD=1.5;
const KNOWN_DISTRICTS=new Set(['rustaveli','liberty','vera']);
const SITES={
 relay6:{
  districts:['rustaveli','liberty'],
  label:'Rustaveli & Liberty',
  mouth:'relay-rustaveli',
  mouthFallback:{x:-909,z:-822},
  mouthLabel:'Rustaveli tunnel mouth',
  receipt:'relay6:decoded',
  deny:'Decode the switchboard first',
  blackoutKey:'breaker',
  rerouteKey:'board',
  eastFace:true
 },
 clinic:{
  districts:['vera','rustaveli'],
  label:'Vera & Rustaveli',
  mouth:'clinic-vera',
  mouthFallback:{x:-1689,z:-1776},
  mouthLabel:'Vera tunnel mouth',
  receipt:'clinic:ledger',
  deny:'Photograph the ledger first',
  blackoutKey:'phone',
  rerouteKey:'ledger',
  eastFace:false
 }
};

const clamp=(v,max)=>Number.isFinite(v)&&v>0?Math.min(max,v):0;

export function installSubsurfaceHijack(g){
 const {city:c,bus,player:p}=g,u=g.world?.uptown;
 const relay=u?.survey&&u.subsurface?.relay;
 const clinic=u?.survey&&u.subsurface?.clinic;
 if((!relay&&!clinic)||g.replayId){
  let archive;
  return {
   blackoutActive:()=>false,
   target:()=>null,
   get state(){return {blackout:{districts:[],left:0,cooldown:0},reroute:{active:false,left:0,cooldown:0,site:null,vehicleId:null}}},
   triggerBlackout:()=>false,
   triggerReroute:()=>false,
   update(){},
   snapshot:()=>archive,
   restore(q){archive=q}
  }
 }
 const nodes={relay6:relay,clinic};
 let blackout={districts:[],left:0,cooldown:0};
 let reroute={vehicle:null,site:null,cooldown:0};
 const offs=[];

 const on=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!g.replayId&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const foot=()=>!!(p?.alive&&p.mode==='walk'&&p.grounded&&!p.carrying&&!g.vehicles?.mine);
 const here=s=>Math.abs(p.pos.y-s.y)<2.4&&s.inside(p.pos.x,p.pos.z);
 const free=()=>on()&&!c.bases?.active&&!c.prisons?.active&&!c.fatherRide?.active&&!c.extraction?.active&&!c.deadLetter?.active&&
  !c.activities?.summary?.()&&!['loaded','across'].includes(c.smuggling?.phase)&&!c.funicular?.active&&!c.boxing?.active&&!c.occupation?.inspection?.active;
 const alerted=()=>g.ai?.alert==='combat'||!!c.occupation?.wanted||!!c.life?.alerted;
 const decoded=id=>{
  const spec=SITES[id];
  if(!spec)return false;
  if(c.progression?.claimed?.(spec.receipt))return true;
  return id==='relay6'?c.relay?.snapshot?.()?.sent===true:c.clinic?.snapshot?.()?.copied===true
 };
 const mouthOf=id=>{
  const spec=SITES[id];
  return u.subsurface?.mouths?.find(m=>m.id===spec.mouth)?.pos||spec.mouthFallback
 };
 const kindOf=v=>v?.army==='apc'||v?.i===0?'carrier':'truck';
 const activeReroute=()=>reroute.vehicle?.berth?.reroute||null;

 function clearReroute(startCooldown=false){
  if(reroute.vehicle)releaseReroute(reroute.vehicle);
  reroute.vehicle=null;reroute.site=null;
  if(startCooldown)reroute.cooldown=REROUTE_COOLDOWN
 }

 function triggerBlackout(siteId){
  const spec=SITES[siteId];
  if(!spec||!nodes[siteId]||!on()||blackout.left>0||blackout.cooldown>0)return false;
  blackout={districts:[...spec.districts],left:BLACKOUT_DURATION,cooldown:0};
  g.audio?.play?.('pickup');
  g.ui?.toast?.('District trunk blackout · '+spec.label+' · '+BLACKOUT_DURATION+' s','good');
  c.requestSave?.();
  return true
 }

 function triggerReroute(siteId){
  const spec=SITES[siteId];
  if(!spec||!nodes[siteId]||!on()||!decoded(siteId)||activeReroute()||reroute.cooldown>0)return false;
  const mouth=mouthOf(siteId);
  const v=c.life?.raid?.rerouteTo?.(mouth.x,mouth.z,REROUTE_WINDOW)
   ??(c.life?.traffic?rerouteTo(c.life.traffic,mouth.x,mouth.z,REROUTE_WINDOW):null);
  if(!v){
   g.ui?.toast?.('No active military vehicle on the avenue','warn');
   return false
  }
  reroute.vehicle=v;reroute.site=siteId;
  g.audio?.play?.('ui_click');
  g.ui?.toast?.('False dispatch sent · '+kindOf(v)+' rerouted to '+spec.mouthLabel+' · '+REROUTE_WINDOW+' s','good');
  c.requestSave?.();
  return true
 }

 function bind(){
  for(const off of offs)off?.();
  offs.length=0;
  clearReroute(false);
  for(const [siteId,spec] of Object.entries(SITES)){
   const s=nodes[siteId];
   if(!s)continue;
   const bPos=s[spec.blackoutKey];
   if(bPos){
    const near=()=>here(s)&&foot()&&free()&&p.pos.distanceToSquared(bPos)<2.3**2;
    const off=p.addInteractable?.({
     id:'hijack-'+siteId+'-blackout',kind:'hijack',pos:bPos,radius:1.85,once:false,hold:BLACKOUT_HOLD,
     text:'Trip district trunk blackout · '+spec.label+' ('+BLACKOUT_DURATION+' s)',
     enabled(){
      if(!near())return false;
      this.deny=blackout.left>0?'Trunk blackout active · '+Math.ceil(blackout.left)+' s':
       blackout.cooldown>0?'Trunk resetting · '+Math.ceil(blackout.cooldown)+' s':null;
      return true
     },
     onUse(){if(near()&&blackout.left<=0&&blackout.cooldown<=0)triggerBlackout(siteId)}
    });
    if(off)offs.push(off)
   }
   const rPos=s[spec.rerouteKey];
   if(rPos){
    const near=()=>here(s)&&foot()&&free()&&(!spec.eastFace||p.pos.x>rPos.x)&&p.pos.distanceToSquared(rPos)<2.3**2;
    const off=p.addInteractable?.({
     id:'hijack-'+siteId+'-reroute',kind:'hijack',pos:rPos,radius:1.85,once:false,hold:REROUTE_HOLD,
     text:'Transmit false dispatch · '+spec.mouthLabel,
     enabled(){
      if(!near())return false;
      const cur=activeReroute();
      this.deny=!decoded(siteId)?spec.deny:
       cur?'Convoy reroute active · '+Math.ceil(cur.left)+' s':
       reroute.cooldown>0?'Dispatch channel resetting · '+Math.ceil(reroute.cooldown)+' s':null;
      return true
     },
     onUse(){if(near()&&decoded(siteId)&&!activeReroute()&&reroute.cooldown<=0)triggerReroute(siteId)}
    });
    if(off)offs.push(off)
   }
  }
 }
 bus.on('reset',bind);

 function update(dt){
  if(!(dt>0))return;
  if(blackout.left>0){
   blackout.left=Math.max(0,blackout.left-dt);
   if(blackout.left===0){
    blackout.districts=[];
    blackout.cooldown=BLACKOUT_COOLDOWN;
    g.ui?.toast?.('District trunk power restored')
   }
  }else if(blackout.cooldown>0){
   blackout.cooldown=Math.max(0,blackout.cooldown-dt)
  }
  if(reroute.vehicle){
   if(!on()){
    clearReroute(true)
   }else{
    const status=updateReroute(reroute.vehicle,dt,alerted());
    if(status!=='active'){
     reroute.vehicle=null;reroute.site=null;reroute.cooldown=REROUTE_COOLDOWN;
     if(status==='expired')g.ui?.toast?.('Rerouted vehicle resumed patrol')
    }
   }
  }else if(reroute.cooldown>0){
   reroute.cooldown=Math.max(0,reroute.cooldown-dt)
  }
 }

 function target(){
  const cur=activeReroute();
  if(!on()||!cur)return null;
  const v=reroute.vehicle,pos=v.mesh?.position,sec=Math.max(1,Math.ceil(cur.left)),kind=kindOf(v);
  const label=v.held?'Rerouted '+kind+' · tunnel mouth '+sec+' s':'Rerouted '+kind+' · incoming · tunnel mouth '+sec+' s';
  return {hijack:reroute.site,x:pos?pos.x:cur.x,y:pos?pos.y:undefined,z:pos?pos.z:cur.z,label}
 }

 const blackoutActive=district=>blackout.left>0&&blackout.districts.includes(district);

 return {
  blackoutActive,
  triggerBlackout,
  triggerReroute,
  target,
  update,
  get state(){
   const cur=activeReroute();
   return {
    blackout:{districts:[...blackout.districts],left:blackout.left,cooldown:blackout.cooldown},
    reroute:{active:!!cur,left:cur?cur.left:0,cooldown:reroute.cooldown,site:reroute.site,vehicleId:cur?reroute.vehicle.id??null:null}
   }
  },
  snapshot:()=>({
   blackout:{districts:[...blackout.districts],left:blackout.left,cooldown:blackout.cooldown},
   reroute:{cooldown:activeReroute()?REROUTE_COOLDOWN:reroute.cooldown}
  }),
  restore(data){
   clearReroute(false);
   const b=data?.blackout;
   const left=clamp(b?.left,BLACKOUT_DURATION);
   const districts=left>0&&Array.isArray(b?.districts)?b.districts.filter(d=>KNOWN_DISTRICTS.has(d)):[];
   blackout={
    districts,
    left:districts.length?left:0,
    cooldown:districts.length?0:clamp(b?.cooldown,BLACKOUT_COOLDOWN)
   };
   reroute.cooldown=clamp(data?.reroute?.cooldown,REROUTE_COOLDOWN)
  }
 }
}
