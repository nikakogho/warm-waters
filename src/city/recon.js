import {clearSight} from './street-sight.js';
import {Vector3} from 'three';

// The original hotelRecon save slot keeps its four low bits. Give each yard a
// permanent triplet so reordering or temporarily omitting a site cannot move pins.
const yards=[
 ['prison','Records','Seize the records to learn where patrols are moving.'],
 ['depot','Waybills','Spoil the waybills to block fresh replacements. Watch for trucks already on the road.'],
 ['radio','Uplink','Cut the uplink to silence yard calls and delay pursuit dispatch.'],
 ['barracks','Call-up lists','Burn the lists to limit each new relief truck to one replacement.'],
 ['fuel','Fuel main','Shut the main to slow military traffic around the city.']
];
const mask=(1<<(4+yards.length*3))-1;

// Optional notes from real sight lines. Both types of site share one camera
// cone, one focus timer and at most one LOS ray per poll.
export function hotelRecon(g){
 const u=g.world.uptown,h=u?.hotel,p=g.player;
 let notes=0,selected=null,focus=0,poll=0,hinted=false;
 const sights=[],byLabel=new Map();
 function add(bit,aim,pin,available,describe){
  const s={bit:1<<bit,aim,pin,available,describe};
  sights.push(s);byLabel.set(pin.label,s)
 }
 const hotelOpen=()=>!g.city.guestbook?.done;
 if(h)[
  [-10,7.38,1.55,'Staff entrance','The service corridor leads around reception.'],
  [0,7.38,1.55,'Hotel lobby','The main entrance faces the reception desk.'],
  [-6,7.54,1.18,'Street box','Leave the pages here if nobody sees you and everyone lives.'],
  [9,7.6,1.28,'Street phone','Ring reception from here to draw a guard away.']
 ].forEach(([i,j,y,label,summary],bit)=>add(bit,h.at(i,j,y),{...h.at(i,8.4),label,status:'Hotel Lile · Approach note'},hotelOpen,()=>summary));
 yards.forEach(([id,control,description],index)=>{
  const site=u?.forts?.find(f=>f.id===id),s=g.city.forts?.sites?.find(f=>f.id===id);
  if(!site||!s)return;
  function mark(offset,key,title,at,available,describe){
   if(!site[key])return;
   const status=['False muster','Alarm live','Sabotage target'][offset];
   add(4+index*3+offset,site[key],{...at,status,id:'scout-'+id+'-'+key,district:s.district,label:title+' · '+s.label},
    ()=>!s.captured&&available(),describe)
  }
  // Put the route endpoint on walkable ground in front of the prop.
  mark(0,'phone','Blue phone',site.at(-14,8.35),()=>!s.musterUsed&&s.remaining!==0,()=>g.city.forts.codes>0?
   'When quiet, spend a code to draw up to two guards to the far barrier.':
   g.city.guestbook?.coat==='worn'?
   'Crouch, gun holstered. Hold E for 2 s to spend the coat and draw one rifleman away for 12 s.':
   'Take another yard for a code. Call from here to draw sentries away.');
  mark(1,'alarm','Alarm',site.at(-12,1.9),()=>!s.muted,
   ()=>'Cut the wire quietly or shoot the red box to prevent repairs.');
  mark(2,'console',control,site.at(11,-1.5),()=>!s.sabotaged,()=>description)
 });
 const look=new Vector3(),delta=new Vector3();
 const active=()=>sights.length&&g.story.roaming&&g.mission.id==='stairs';
 const reset=()=>{poll=focus=0;selected=null};
 function clearFinishedPin(){
  const pin=g.city.pin,s=pin&&byLabel.get(pin.label);
  if(s&&!s.available()){g.city.pin=null;g.city.footpath=null}
 }
 g.bus.on('state',reset);
 g.bus.on('city:guestbook',clearFinishedPin);
 return {
  get locations(){
   if(!active())return [];
   return sights.filter(s=>(notes&s.bit)&&s.available()).map(s=>({...s.pin,summary:s.describe()}))
  },
  snapshot:()=>notes||undefined,
  restore(n){notes=Number.isInteger(n)&&n>0?n&mask:0;reset()},
  update(dt){
   if(!active()||dt<=0)return;
   if(g.city.pin)clearFinishedPin();
   if(!p.binoculars){if(selected)reset();return}
   if((poll+=dt)<.12)return;
   const elapsed=Math.min(poll,.16);poll=0;
   const eye=p.eye();
   g.camera.getWorldDirection(look);
   let pick=null,best=.99925;
   for(const s of sights){
    const d=delta.subVectors(s.aim,eye);
    if(d.lengthSq()>100**2||!s.available())continue;
    const aim=d.normalize().dot(look);
    if(aim>best){best=aim;pick=s}
   }
   if(!pick||(notes&pick.bit)||!clearSight(g,eye,pick.aim)){selected=null;focus=0;return}
   if(pick!==selected){focus=0;selected=pick}
   if((focus+=elapsed)<.65)return;
   notes|=pick.bit;
   g.ui.toast(pick.pin.label+' · Marked on M');
   if(!hinted){g.ui.subtitle('Tako',pick.describe(),3.5);hinted=true}
   g.city.requestSave?.();reset()
  }
 }
}
