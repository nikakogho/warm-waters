// Linked Mtatsminda uses the chapter loadout and placement data, but owns its
// own alarm states. Adding them to the Stairs alarm list would change its goals.
import mission from '../missions/mast.js';
import map from '../world/maps/mast.js';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {alarmUnit} from '../world/alarm-art.js';
import {struck} from '../weapons/strike.js';

export function buildMastEquipment(G,B,C,mats,scene,u){
 if(!u.mast)return;
 const {at}=u.mast;
 const make=(name,draw)=>{
  const b=new Batch({chunk:0,name});
  draw(b);
  return b.build(scene,mats)
 };
 const markers=[];
 for(const [i,p] of mission.ammo.entries()){
  const pos=at(...p),{x,y,z}=pos;
  const parts=[G.scan.put('wooden_military_crate',x,y,z,0,.95,{range:120,tint:0x9fb878})];
  for(const d of [-.3,0,.3])parts.push(G.scan.put('ammo_box',x+d,y+.44,z,d*.3,1.1,{range:60}));
  markers.push({kind:'ammo',id:'mast-ammo-'+i,pos,parts})
 }
 for(const [i,p] of mission.medkits.entries()){
  const pos=at(...p),{x,y,z}=pos;
  const parts=make('mast-medkit',b=>{
   b.box(x,y,z,.52,.36,.26,L.metal,0xe8e6dc);
   for(const side of [-1,1]){
    b.box(x,y+.14,z+side*.135,.2,.065,.01,L.cloth,0xc02818);
    b.box(x,y+.075,z+side*.135,.065,.2,.012,L.cloth,0xc02818)
   }
   b.box(x,y+.36,z,.2,.05,.05,L.metal,0x444444)
  });
  markers.push({kind:'medkit',id:'mast-medkit-'+i,pos,parts})
 }
 // Match each visible drum to one ballistics capsule.
 for(const b of mission.barrels){
  const pos=at(...b.at),{x,y,z}=pos;
  const parts=[G.scan.put('Barrel_01',x,y,z,0,1,{range:200})];
  markers.push({kind:'explosive',id:'mast-'+b.id,pos,parts})
 }
 const alarms=map.alarms.map(a=>{
  const pos=at(...a.at),{x,y,z}=pos,yaw=a.yaw;
  const panel=pos.clone().set(x-.42*Math.sin(yaw),y+1.35,z-.42*Math.cos(yaw));
  const unit=alarmUnit('post').finish(mats);
  unit.group.position.copy(pos);unit.group.rotation.y=yaw;scene.add(unit.group);
  const pole=pos.clone().set(x-.55*Math.sin(yaw),y,z-.55*Math.cos(yaw));
  C.box('metal',pole.x,y,pole.z,.18,4.4,.18,yaw);
  C.box('metal',panel.x,y+1,panel.z,.5,.7,.22,yaw);
  return {id:'mast-'+a.id,pos,panel,yaw,unit,cut:false,broken:false}
 });
 u.mast.equipment={markers,alarms}
}

export function installMastEquipment(g){
 const {player:p,world,bus,ai}=g,{markers,alarms}=world.uptown.mast.equipment;
 const drums=markers.filter(m=>m.kind==='explosive');
 const active=()=>g.mission.id==='stairs'&&g.story.roaming;
 const gone=()=>g.weapons.ball.gone;
 const save=()=>g.city.requestSave?.();
 const show=(parts,on)=>{for(const q of parts)q.visible=on};
 function silence(a){
  a.call=null;a.siren?.stop?.(.3);a.siren=null;a.time=0;
  a.unit.smash(a.broken);a.unit.glow(a.cut?0:.8)
 }
 function cut(a){
  if(a.cut||!active())return;
  a.cut=true;silence(a);save();
  g.audio?.playAt?.('wire_cut',a.pos);
  g.ui.toast('Alarm cut · '+alarms.filter(q=>q.cut).length+' / 2','good')
 }
 // Shot, blown up or slashed: cut for good, and it shows.
 function wreck(a){
  if(a.broken||!active())return;
  a.broken=true;
  if(a.cut){silence(a);save()}else cut(a)
 }
 function take(m){
  if(m.used||!active())return;
  if(m.kind==='medkit'){
   if(p.medkits>=p.maxMedkits)return;
   p.medkits++
  }else{
   g.weapons.addAmmo();p.rocks=5
  }
  m.used=true;show(m.parts,false);save();
  g.audio?.play?.('ui_confirm');
  g.ui.toast(m.kind==='ammo'?'Ammunition restocked':'Bandages taken','good')
 }
 function sync(){
  for(const d of drums){
   if(d.used)gone().add(d.id);else gone().delete(d.id)
  }
  for(const m of markers)show(m.parts,!m.used)
 }
 bus.on('reset',()=>{
  for(const a of alarms)silence(a);
  if(g.mission.id!=='stairs')return;
  // Use the real shot, bolt, grenade and fire chain. Keep these out of
  // other layouts and avoid a second copy when resuming the same level.
  for(const {id,pos} of drums){
   const list=world.markers.explosives;
   if(!list.some(q=>q.id===id))list.push({id,pos})
  }
  sync();
  const ready=()=>active()&&p.mode==='walk'&&p.grounded&&!p.handsBusy;
  for(const a of alarms)p.addInteractable({kind:'mast',id:a.id,pos:a.pos,once:false,
   text:'Cut the alarm wire',hold:1.6/(g.city.progression?.has('wire')?1.3:1),
   enabled:()=>ready()&&!a.cut,onUse:()=>cut(a)});
  for(const m of markers)if(m.kind!=='explosive'){
   p.addInteractable({kind:'mast',id:m.id,pos:m.pos,once:false,
    text:m.kind==='ammo'?'Take ammunition':'Take bandages',
    enabled:()=>ready()&&!m.used&&(m.kind!=='medkit'||p.medkits<p.maxMedkits),onUse:()=>take(m)})
  }
 });
 bus.on('player:strike',s=>{
  if(!active())return;
  for(const a of alarms){
   if(a.broken||!struck(s,a.panel)||!g.physics.lineOfSight(s.from,a.panel.clone().lerp(s.from,.4)))continue;
   s.hit=true;g.weapons.ball.slashed(a.panel.clone().lerp(s.from,.2),s.dir)
  }
 });
 bus.on('impact',({point,surface,by})=>{
  if(!active()||!point||surface!=='metal'||by==='rock')return;
  for(const a of alarms)if(point.distanceToSquared(a.panel)<.45**2)wreck(a)
 });
 bus.on('explosion',({pos,radius})=>{
  if(!active()||!pos)return;
  for(const a of alarms){
   const d=pos.distanceTo(a.panel);
   if(d<Math.min(4,radius)&&(d<.7||g.physics.lineOfSight(pos,a.panel.clone().lerp(pos,.65/d))))wreck(a)
  }
 });
 bus.on('ai:sighting',({enemyId,target})=>{
  if(!active()||!enemyId?.startsWith('mast-')||!Array.isArray(target))return;
  const e=ai.enemies.find(e=>e.id===enemyId&&e.mastGuard);
  if(!e)return;
  for(const a of alarms){
   if(a.cut||a.sent||a.call||e.pos.distanceToSquared(a.pos)>95**2)continue;
   a.call={e,lastSeen:e.pos.clone().fromArray(target),delay:3.5};
   g.ui.toast('Mtatsminda · Guard calling for help','warn')
  }
 });
 function report(a,dt){
  const {e,lastSeen}=a.call;
  if(!e.alive||e.held||e.yielded||!ai.enemies.includes(e)){a.call=null;return}
  if((a.call.delay-=dt)>0)return;
  a.call=null;
  if(g.city.forts?.offline('radio')||g.city.resistance?.jammed?.('mast')){
   g.ui.toast('No reply on the guard channel','good');return
  }
  a.sent=true;a.time=13;
  a.siren=g.audio?.playAt?.('siren',a.pos,{fade:.5});
  g.city.chapters.mast.guards.signal(lastSeen,a.pos);
  bus.emit('city:fortAlarm',{id:a.id,district:'mast',pos:a.pos.clone()});
  g.ui.toast('Alarm sent · Mtatsminda','warn');save()
 }
 return {
  markers,alarms,get raised(){return alarms.some(a=>a.sent)},get cuts(){return alarms.filter(a=>a.cut).length},
  snapshot:()=>({used:markers.filter(m=>m.used).map(m=>m.id),cut:alarms.filter(a=>a.cut).map(a=>a.id),sent:alarms.filter(a=>a.sent).map(a=>a.id),broken:alarms.filter(a=>a.broken).map(a=>a.id)}),
  restore(s){
   const has=(key,id)=>Array.isArray(s?.[key])&&s[key].includes(id);
   for(const a of alarms){a.cut=has('cut',a.id);a.sent=has('sent',a.id);a.broken=has('broken',a.id);silence(a)}
   for(const m of markers)m.used=has('used',m.id);
   sync()
  },
  update(dt){
   if(!active())return;
   for(const d of drums)if(!d.used&&gone().has(d.id)){
    d.used=true;show(d.parts,false);save()
   }
   for(const a of alarms){
    if(a.call)report(a,dt);
    if(a.time>0){
     if((a.time-=dt)<=0)silence(a);
     else a.unit.glow(Math.sin(a.time*9)>0?5:.4)
    }
   }
  }
 }
}
