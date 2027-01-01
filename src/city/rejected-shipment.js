import {Mesh,BoxGeometry,MeshStandardMaterial,BufferAttribute,Color,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Two faces of one paper receipt. The crossed seal only appears once
// the stamp lands. Share geometry between lots, including both print sides.
function receipt(rejected){
 const parts=[];
 const line=(w,h,y,colour,z=0,angle=0)=>{
  const piece=new BoxGeometry(w,h,.004).rotateZ(angle).translate(0,y,z);
  const tint=new Color(colour),rgb=new Float32Array(3*piece.attributes.position.count);
  for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
  piece.setAttribute('color',new BufferAttribute(rgb,3));parts.push(piece)
 };
 line(.36,.23,0,0xe3ce91);
 line(.29,.027,.071,0x3f3433,.005);
 for(let j=0;j<4;j++)line(j===3?.18:.27,.011,.027-.032*j,0x696354,.005);
 if(rejected)for(const k of [-1,1])line(.34,.035,0,0xab2419,.011,k*.53);
 const sheet=mergeGeometries(parts);
 for(const p of parts)p.dispose();
 return sheet
}

// The desk has a charge in the centre and a dispatch form to its right.
// The depot remembers a rejected delivery only after a clean withdrawal.
// Never serialize the attempt: loading cannot finish a half-forged order.
const ends={stairs:[1.41,-1],rustaveli:[.59,1],vera:[2.23,-1],mast:[1.41,1]};
export function rejectedShipment(g,sites,of,over,finish){
 const {player:p,city:c,bus}=g;
 const card=receipt(false),closed=receipt(true),ink=new MeshStandardMaterial({vertexColors:true,roughness:.95});
 const markers=new Map(),text=t=>g.ui.toast(t),point=(s,x,z)=>new Vector3().copy(s.at(x,z));
 let job=null;
 for(const s of sites)if(s.kind==='supply'){
  const [x,side]=ends[s.district],z=-2.1+side*.768;
  const m=new Mesh(card,ink);m.name='Dispatch slip';
  m.position.copy(point(s,x,z));m.position.y=s.stack.y-.22;m.rotation.y=s.yaw+(side<0?Math.PI:0);
  s.group.add(m);markers.set(s,m)
 }
 function sync(s){
  const m=markers.get(s);if(!m)return;
  m.visible=!of(s).burnt;
  m.geometry=of(s).rejected||job?.s===s&&job.marked?closed:card
 }
 function reset(){
  job=null;for(const s of markers.keys())sync(s)
 }
 // A rock turns sentries suspicious without exposing the player. Positive
 // identification aborts immediately, even during the delay before a shout.
 const calm=()=>p.alive&&p.mode==='walk'&&g.weapons.holstered&&!p.carrying&&
  g.ai.alert!=='combat'&&!c.occupation?.wanted&&!c.life?.alerted&&!c.chapters?.running&&
  !c.prisons?.active&&!c.deadLetter?.active&&!c.extraction?.active&&!c.fatherRide?.active&&
  !c.activities?.summary?.()&&!['loaded','across'].includes(c.smuggling?.phase)&&!g.metro?.active&&!g.replayId;
 const clean=s=>!over(s)&&!of(s).burnt&&of(s).charge==='hut'&&calm();
 function abort(){
  if(!job)return;
  reset();text('Stamp lost · Try the hut again or take the charge')
 }
 bus.on('ai:sighting',abort);
 bus.on('shot',e=>{if(e.by==='player')abort()});
 bus.on('enemy:killed',e=>{if(e.by==='player')abort()});
 function offers(s,add){
  const desk=point(s,6.65,-3.25),[x,side]=ends[s.district],label=point(s,x,-2.1+side*.99);
  desk.y=s.charge.y;
  const inside=()=>{
   const [a,b]=s.local(p.pos.x,p.pos.z);
   return a>4.9&&a<7.3&&b< -1.36&&b> -2.98
  };
  const stamp=()=>!job&&p.crouched&&clean(s)&&inside();
  const near=q=>p.grounded&&!p.handsBusy&&p.pos.distanceToSquared(q)<1.65**2;
  add('stamp',{kind:'depot',pos:desk,radius:1.65,hold:1.05,text:'Take inspection stamp · Stand for charge',
   enabled:stamp,onUse(){
    if(!stamp()||!near(desk))return;
    job={s,marked:false};g.audio?.play?.('ui_page');
    text('Stamp the '+(side<0?'rear':'street')+' face of the crates under the net · Stay unseen')
   }});
  const canMark=()=>job?.s===s&&!job.marked&&clean(s)&&side*(s.local(p.pos.x,p.pos.z)[1]+2.1)>.95;
  add('reject',{kind:'depot',pos:label,radius:1.65,hold:1.55,text:'Stamp shipment unfit · Stay unseen',
   enabled:canMark,onUse(){
    if(!canMark()||!near(label))return;
    job.marked=true;sync(s);g.audio?.play?.('ui_confirm');
    text('Rejected · Slip away 24 m on foot with weapon stowed')
   }});
  return ()=>job?.s===s||stamp()
 }
 function update(live){
  if(!job)return;
  const {s,marked}=job,d=(p.pos.x-s.x)**2+(p.pos.z-s.z)**2;
  if(!live||!clean(s)||d>36**2||Math.abs(p.pos.y-s.y)>7)return abort();
  if(!marked||!p.grounded||d<24**2)return;
  of(s).rejected=true;of(s).charge='gone';job=null;sync(s);finish(s)
 }
 return {reset,offers,update,sync}
}
