import {clearSight} from './street-sight.js';
import * as T from 'three';
import {DEFS} from '../weapons/defs.js';

// Each second rank grants a field action. Reuse old skill receipts, including
// saves earned before field actions existed. No second wallet or unlock tree.
export const actions=[
 {key:'6',action:'lure',rank:'roll',name:'Tin decoy',how:'Plant on foot for ₾20. Trigger within 90 m, even while driving. Draw a guard off a courier.'},
 {key:'7',action:'reserveKit',rank:'brace',name:'Reserve pouch',how:'Open a spare magazine and dressing. Buy at the workshop for ₾75.'},
 {key:'8',action:'lookout',rank:'runner',name:'Street watch',how:'Pay ₾50 to mark guards seen by nearby locals. Panic silences them.'}
];
const validGun=id=>typeof id==='string'&&Object.hasOwn(DEFS,id)&&id!=='launcher';
const wait=(n,cap)=>Number.isFinite(n)?Math.max(0,Math.min(cap,n)):0;
export function installSkills(g){
 const p=g.player,c=g.city,w=g.weapons,a=c.progression;
 const survey=!!g.world.uptown?.survey;
 let at=null,mesh=null,charge=0,signal=0,pulses=0,next=0,pouch=null;
 const toast=(text,warn=false)=>g.ui.toast(text,warn?'warn':'good');
 const save=()=>c.requestSave?.();
 function show(){
  if(!at){if(mesh)mesh.visible=false;return}
  if(!g.scene)return;
  if(!mesh){
   // Single small mesh allocated only on first use. Brass tin with a red lid.
   const geo=new T.CylinderGeometry(.06,.06,.16,10),v=geo.attributes.position,colors=[];
   for(let i=0;i<v.count;i++)colors.push(...(v.getY(i)>.075?[.83,.065,.017]:[.57,.44,.22]));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true}));
   mesh.name='Tin decoy';g.scene.add(mesh)
  }
  mesh.position.copy(at);mesh.visible=true
 }
 function rattle(){
  // Match a thrown rock. The impact listener checks who heard this
  // exact pulse, so the hearing update has to happen first.
  g.bus.emit('noise',{kind:'rock',radius:31,pos:at.clone()});
  g.bus.emit('impact',{by:'rock',point:at.clone(),surface:'metal'});
  next=1.6;
  if(--pulses===0){at=null;show();save()}
 }
 function lure(){
  if(pulses)return;
  if(at){
   if(at.distanceToSquared(p.pos)>90**2){
    at=null;show();save();toast('Out of range · Decoy abandoned',true);return
   }
   pulses=3;charge=45;rattle();toast('Tin rattling · 3 pulses');save();return
  }
  if(charge>0)return toast('Next decoy in '+Math.ceil(charge)+'s',true);
  if(!a.spend(20))return toast('Decoy needs ₾20',true);
  at=p.pos.clone();at.y+=.085;show();save();
  toast('Decoy planted · [6] Trigger within 90 m')
 }
 function reserve(){
  if(!pouch)return toast('Buy a reserve pouch at the workshop',true);
  const ammo=w.take(pouch.id,pouch.rounds);
  pouch.rounds-=ammo;
  const kit=pouch.kit&&p.medkits<p.maxMedkits;
  if(kit){p.medkits++;pouch.kit=false}
  if(!kit&&!ammo)return toast('No room · Pouch kept intact',true);
  if(!pouch.kit&&!pouch.rounds)pouch=null;
  g.audio?.play?.('pickup_ammo');save();
  toast([ammo?'+'+ammo+' rounds':'',kit?'+1 dressing':'',pouch?'[7] Remainder saved':''].filter(Boolean).join(' · '))
 }
 function lookout(){
  if(signal>0)return toast('Street watch busy · '+Math.ceil(signal)+'s',true);
  if(a.cash<50)return toast('Lookouts need ₾50',true);
  if(c.chapters?.inside)return toast('No street signal underground',true);
  // Physical observers. Closed shutters, curfew, combat and crossfire can
  // all remove a source. Bound raycasts even during a crowded encounter.
  const from=[];
  for(const q of c.residents?.people||[]){
   if(!q.actor||q.fear||q.pos.distanceToSquared(p.pos)>65**2)continue;
   const pos=q.pos.clone();pos.y+=1.52;from.push(pos)
  }
  // The same street crowds that feed courier contacts can witness a post.
  // Use one viewpoint per group. Never project abstract offscreen walkers.
  for(const q of c.life?.walkers||[]){
   const root=q.actors?.[0]?.root;
   if(!root?.visible||q.fear||root.position.distanceToSquared(p.pos)>65**2)continue;
   const pos=root.position.clone();pos.y+=1.52;from.push(pos)
  }
  for(const s of c.forts?.sites||[]){
   if(!s.captured||Math.hypot(s.x-p.pos.x,s.z-p.pos.z)>100)continue;
   from.push(new T.Vector3(s.x,g.world.groundAt(s.x,s.z)+2,s.z))
  }
  if(!from.length)return toast('No calm neighbours or friendly posts nearby',true);
  const seen=[];let rays=0;
  for(const e of g.ai.enemies){
   if(!e.alive||e.yielded||e.script||e.tagged||e.shelterGuard||!e.eye)continue;
   for(const eye of from){
    if(eye.distanceToSquared(e.eye)>70**2)continue;
    rays++;
    if(clearSight(g,eye,e.eye)){seen.push(e);break}
    if(rays>=24)break
   }
   if(seen.length===3||rays>=24)break
  }
  if(!seen.length)return toast('No new sightings · No charge',true);
  if(!a.spend(50))return;
  for(const e of seen)p.tag(e);
  signal=90;save();toast('Street watch · '+seen.length+' marked')
 }
 const use=[lure,reserve,lookout];
 function status(i){
  if(i===0)return at?pulses?'Rattling':'Planted · '+Math.round(at.distanceTo(p.pos))+' m':charge>0?Math.ceil(charge)+'s':'₾20';
  if(i===1)return !pouch?'Empty':(pouch.rounds?pouch.id.toUpperCase()+' × '+pouch.rounds:'')+(pouch.kit?' + kit':'');
  return signal>0?Math.ceil(signal)+'s':'₾50'
 }
 return {
  canDivert(carPos){
   return !!at&&!pulses&&at.distanceToSquared(p.pos)<=90**2&&at.distanceToSquared(carPos)>4**2
  },
  status,get packed(){return !!pouch},
  pack(id){
   if(!validGun(id)||pouch||!a.has('brace')||!w.owns(id))return false;
   pouch={id,rounds:DEFS[id].mag,kit:true};save();return true
  },
  update(dt){
   if(dt<=0||g.state!=='playing')return;
   if(signal>0)signal=Math.max(0,signal-dt);
   if(charge>0)charge=Math.max(0,charge-dt);
   if(pulses&&(next-=dt)<=0)rattle();
   for(let i=0;i<actions.length;i++){
    const k=actions[i];if(!g.input.pressed(k.action))continue;
    const remote=i===0&&p.mode==='drive'&&at&&!pulses&&g.vehicles?.mine&&!g.vehicles.driver?.post;
    if(!p.alive||(!remote&&p.mode!=='walk')||g.metro?.active||c.funicular?.active||
       globalThis.document?.querySelector('#ui.map-open'))return;
    if(!a.has(k.rank))return toast('Learn rank two in the fieldbook · [I]',true);
    if(remote){
     if(at.distanceToSquared(p.pos)>90**2)return toast('Decoy out of range · Move within 90 m',true);
     lure();return
    }
    if(!p.grounded||p.handsBusy||p.healing>0||w.throwing||w.reloading)return toast('Get on solid ground with hands free',true);
    use[i]();return
   }
  },
  snapshot:()=>({pouch:pouch&&{...pouch},signal,charge,decoy:!pulses&&at?{survey,pos:at.toArray()}:null}),
  restore(s){
   signal=wait(s?.signal,90);charge=wait(s?.charge,45);pulses=0;
   const q=s?.pouch;
   pouch=q&&validGun(q.id)&&a.has('brace')?{id:q.id,rounds:Math.floor(wait(q.rounds,DEFS[q.id].mag)),kit:q.kit===true}:null;
   if(pouch&&!pouch.kit&&!pouch.rounds)pouch=null;
   const d=s?.decoy;
   at=d&&d.survey===survey&&a.has('roll')&&Array.isArray(d.pos)&&d.pos.length===3&&d.pos.every(Number.isFinite)?new T.Vector3(...d.pos):null;
   show()
  }
 }
}
