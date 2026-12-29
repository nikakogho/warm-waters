import {wrongDesk} from '../story/wrong-desk.js';
import {clearSight} from './street-sight.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {dispatchCover} from './dispatch-cover.js';
import {companions} from './war-force.js';
import {yawTo,wrap} from '../ai/types.js';
import {text} from '../story/rustaveli.js';
import {along} from './survey-sites.js';
import {portals,pointAt} from '../metro/entrances.js';

// The street edition of Last Dispatch uses the player's current loadout.
// The authored standalone chapter remains available for replay and Compact.
export function fieldSites(u){
 const line=u.roads[0],at=(m,o)=>{
  const [x,z]=along(line,m,o);return new T.Vector3(x,u.ground(x,z),z)
 };
 const rows=[[2045,-1,'Take the carbon copy'],[1530,1,'Take the duplicate'],[1104,-1,'Disconnect the radio']].map(([m,s,label],i)=>{
  const pos=at(m,12.8*s),dir=at(m,0).sub(pos);
  const guards=[[-14,s,'rifleman'],[8,s,i===0?'officer':'heavy'],[3,-s,'rifleman']].map(([offset,side,type],j)=>{
   const q=at(m+offset,10.8*side),d=pos.clone().sub(q);
   return {id:'dispatch-'+i+'-'+j,type,pos:q,yaw:Math.atan2(-d.x,-d.z),
    patrol:j===0?[at(m-17,10.8*s),at(m+16,10.8*s)]:[]}
  });
  return {label,pos,cover:i?at(m-25,10.8*s):null,yaw:Math.atan2(dir.x,dir.z),guards}
 });
 const [x,z]=pointAt(portals[1],3);
 return [...rows,{label:'Escape to Rustaveli Metro',pos:new T.Vector3(x,u.ground(x,z),z),guards:[]}]
}
export function dispatchChest(radio){
 const parts=[];
 function block(x,y,z,w,h,d,color){
  const q=new T.BoxGeometry(w,h,d).translate(x,y,z),n=q.attributes.position.count;
  const c=new T.Color(color),rgb=new Float32Array(n*3);
  for(let i=0;i<n;i++)c.toArray(rgb,3*i);
  q.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(q)
 }
 block(0,.28,0,.61,.58,.42,0x536048);
 for(const y of [.04,.49,.56])block(0,y,0,.65,.04,.45,0x262d27);
 for(const x of [-.24,.24])block(x,.48,.234,.052,.14,.035,0xbdb297);
 if(radio){
  block(0,.69,0,.42,.24,.3,0x202b29);block(-.091,.73,.154,.16,.07,.02,0x9fae7a);
  block(.17,1,-.08,.013,.65,.013,0x2f3132);
  for(let j=0;j<5;j++)block(.1,.62+j*.033,.16,.14,.012,.016,0x69716b)
 }else{
  block(0,.608,0,.39,.048,.31,0xb18144);
  block(.015,.638,0,.29,.014,.25,0xeee8ce);
  for(let j=0;j<6;j++)block(-.01,.647,-.08+j*.027,.2,.003,.008,0x4b5362);
  block(.125,.65,.09,.046,.005,.031,0xb43628)
 }
 block(0,.32,.216,.29,.102,.015,0xd5ad54);
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.81}));
 mesh.visible=false;return mesh
}
export function installAvenue(g,finish){
 const sites=fieldSites(g.world.uptown),p=g.player;
 let resumePosts=false;
 let running=false,bits=0,roster={},clock=0,alerted=false,warned=false;
 const active=i=>running&&(i<2?!(bits&(1<<i)):i===2?bits===3:bits===7);
 const support=dispatchCover(g,sites,active);
 const knowsDesk=()=>active(1)&&(bits===1||!!g.city?.extraction?.unlisted);
 const phone=wrongDesk(g,true,knowsDesk,()=>running);
 const deskLabel='Blue Four · Optional call';
 const canCall=()=>knowsDesk()&&!phone.snapshot();
 const models=[];
 const next=()=>sites.findIndex((_,i)=>active(i));
 const point=i=>({label:sites[i].label,x:sites[i].pos.x,z:sites[i].pos.z});
 function hide(){for(const m of models)m.visible=false}
 function collect(i){
  if(!active(i))return;
  const c=g.city;
  if(i===3){
   if(c.occupation.wanted||g.ai.alert!=='calm'||c.life.alerted){g.ui.toast('Break contact before leaving the list','warn');return}
   support.reset();phone.cancel();running=false;hide();finish();c.requestSave();return
  }
  bits|=1<<i;if(models[i])models[i].visible=false;
  if(c.pin?.label===sites[i].label){c.pin=null;c.footpath=null}
  p.makeNoise(i===2?19:6,'metal');
  for(const e of g.ai.enemies){
   if(!e.alive||!e.streetPost||e.yielded||e.pos.distanceToSquared(p.pos)>22**2)continue;
   // Hearing the latch can turn a sentry around. It doesn't mean he saw
   // who opened it. Use the same outer viewing arcs as ordinary perception.
   if(e.asleep||e.held)continue;
   const yaw=Math.abs(wrap(yawTo(e.pos,p.pos)-e.yaw));
   if(yaw>=(e.state==='combat'||e.state==='search'?1.6:1.25)||!clearSight(g,e.eye,p.eye()))continue;
   g.ai.challengePost(e.id,p.pos);g.bus.emit('ai:sighting',{enemyId:e.id,target:p.pos.toArray()});break
  }
  c.requestSave();
  if(i<2)g.ui.note(text.notes[i]);
  else g.ui.subtitle('Tako','Back to the Metro. Lose them before you hand over the names.',5)
 }
 g.bus.on('reset',()=>{
  resumePosts=running;
  support.reset();phone.cancel();
  for(const [i,s] of sites.entries())p.addInteractable({id:'avenue-'+i,kind:'dispatch',once:false,pos:s.pos,
   text:i===3?'Hand over the list':s.label,radius:i===3?3:2.35,hold:i===2?2.2:1.1,
   enabled:()=>active(i)&&p.grounded&&p.mode==='walk'&&!p.handsBusy,onUse:()=>collect(i)})
  phone.register()
 });
 const detail=sites.flatMap(s=>s.guards),more=companions(g,detail);
 g.bus.on('enemy:killed',({enemy})=>{
  if(enemy?.dispatchGuard){roster[enemy.id]=0;g.city.requestSave()}
 });
 function patrol(){
  const loading=resumePosts;resumePosts=false;
  for(const s of [...detail,...more(running?g.city.war?.force?.('rustaveli'):2)]){
   const e=g.ai.enemies.find(a=>a.id===s.id);
   if(e){
    if(!running&&e.alive&&e.pos.distanceToSquared(p.pos)>110**2&&!g.physics.lineOfSight(p.eye(),e.eye))g.ai.withdrawPost(e);
    continue
   }
   if(!running||roster[s.id]<=0)continue;
   const d=p.pos.distanceToSquared(s.pos);
   // Restore saved survivors before the first playable frame, even across
   // an open street. Keep the immediate safety radius and live pop-in check.
   if(d<26**2||!(loading&&roster[s.id]>0)&&d<95**2&&g.physics.lineOfSight(p.eye(),s.pos.clone().setY(s.pos.y+1.6)))continue;
   const guard=g.ai.placePost(s);
   if(guard){guard.dispatchGuard=true;if(roster[s.id]>0)guard.health=Math.min(guard.health,roster[s.id])}
  }
 }
 return {
  sites,phone:phone.site,casualty(id,hp){roster[id]=hp},health:id=>roster[id],get running(){return running},
  start(){
   if(running)return;
   running=true;clock=0;
   if(!g.city.save()){running=false;g.ui.toast('Wait for the search to end before starting','warn');return}
   g.city.pin=null;g.city.footpath=null;
   g.ui.subtitle('Tako','Two copies of the list. Get both, then take the radio. Their cordons are closed to everyone.',7)
  },
  target:()=>running?point(next()):null,
  locations(){
   const list=sites.flatMap((s,i)=>active(i)?[point(i)]:[]);
   if(canCall()){
    const {x,z}=phone.site.pos;
    list.push({x,z,label:deskLabel,summary:'Ask the dispatch watchman to countersign at the crossing. One call.'})
   }
   return list
  },
  snapshot(){
   for(const e of g.ai.enemies)if(e.dispatchGuard)roster[e.id]=e.yielded?-1:e.alive?e.health:0;
   return {running,bits,roster:{...roster},called:phone.snapshot()}
  },
  restore(s){support.reset();phone.restore(s?.called);running=!!s?.running;bits=[0,1,2,3,7].includes(s?.bits)?s.bits:0;roster={...s?.roster};clock=0;hide()},
  update(dt){
   support.update(dt);phone.update(dt);
   if(g.city.pin?.label===deskLabel&&!canCall()){g.city.pin=null;g.city.footpath=null}
   if((clock-=dt)>0)return;
   clock=.4;
   if(!running&&!alerted)return;
   patrol();
   if(!running){alerted=g.ai.enemies.some(e=>e.dispatchGuard&&e.alive);return}
   alerted=true;
   const nearby=detail.some(s=>s.pos.distanceToSquared(p.pos)<43**2);
   if(nearby&&!warned)g.ui.toast('Dispatch cordon · Guards will challenge even unarmed visitors','warn');
   warned=nearby;
   if(!models.length)for(let i=0;i<3;i++){
    const m=dispatchChest(i===2);m.position.copy(sites[i].pos);m.rotation.y=sites[i].yaw;
    models.push(m);g.scene.add(m)
   }
   for(const [i,m] of models.entries())m.visible=active(i)&&m.position.distanceToSquared(p.pos)<100**2
  }
 }
}
