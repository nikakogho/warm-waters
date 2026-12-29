// A blue field telephone at the rear of the long house, or on the opposite
// pavement in the full city. One desk reference, one actual duty change.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {patrolDetail} from '../city/muster.js';
import {along} from '../city/survey-sites.js';
import {yawTo} from '../ai/types.js';

function telephone(){
 const parts=[],ink=0x222523,blue=0x134d82,steel=0x748486,cream=0xffebbb;
 const part=(q,tint)=>{
  const c=new T.Color(tint),rgb=new Float32Array(q.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  q.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(q)
 };
 const box=(x,y,z,w,h,d,k,r)=>part((r?mergeVertices(new RoundedBoxGeometry(w,h,d,1,r)):new T.BoxGeometry(w,h,d)).translate(x,y,z),k);
 const drum=(x,y,z,r,h,k)=>part(new T.CylinderGeometry(r,r,h,16).rotateX(Math.PI/2).translate(x,y,z),k);
 const wire=(points,r,k)=>part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),18,r,7,false),k);
 box(0,0,0,.39,.19,.32,ink);box(0,.48,0,.16,.93,.14,steel);
 box(0,1.16,0,.51,.71,.29,0x152733,.029);box(0,1.16,.145,.48,.68,.04,blue,.012);
 box(0,1.55,.031,.58,.065,.45,blue,.013);box(0,1.51,.22,.55,.086,.036,blue);
 box(0,1.51,.24,.14,.018,.01,cream);
 for(const side of [-1,1])box(.07*side,1.497,.24,.043,.04,.01,cream);
 // A cast rotary dial and a curved Bakelite handset in steel forks.
 drum(.074,1.16,.18,.118,.03,ink);drum(.074,1.16,.201,.108,.014,steel);
 drum(.074,1.16,.212,.05,.012,cream);
 for(let i=0;i<10;i++){
  const a=i*.51-.55;drum(.074+.082*Math.cos(a),1.16+.082*Math.sin(a),.21,.016,.007,ink)
 }
 box(.075,1.36,.169,.19,.062,.01,cream);
 for(const x of [-.209,.209])for(const y of [.847,1.47])drum(x,y,.17,.009,.008,steel);
 // Painted line number on the cream exchange plate.
 box(.086,1.36,.176,.005,.047,.002,ink);
 box(.064,1.368,.176,.005,.026,.002,ink);
 box(.079,1.354,.176,.034,.005,.002,ink);
 for(const y of [1.03,1.34]){
  box(-.137,y-.04,.201,.112,.023,.078,steel);
  drum(-.137,y,.234,.059,.074,ink);drum(-.137,y,.269,.066,.019,0x191c1c)
 }
 wire([[-.137,1.03,.24],[-.137,1.12,.288],[-.137,1.26,.288],[-.137,1.34,.24]],.025,ink);
 wire([[-.14,1.02,.231],[-.216,.775,.211],[-.18,.61,.173],[.01,.63,.158],[.119,.835,.121]],.009,ink);
 const body=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.66}));
 const lamp=new T.Mesh(new T.SphereGeometry(.025,8,6),new T.MeshBasicMaterial({color:0xffb430}));
 body.name='Wrong desk · Telephone';lamp.position.set(.158,.893,.179);body.add(lamp);
 return body
}
export function deskSite(g,city){
 const point=([x,z])=>new T.Vector3(x,city?g.world.uptown.ground(x,z):g.world.groundAt(x,z),z);
 if(!city)return {pos:point([32.1,-21.4]),yaw:-2.56,guard:'dispatchGuard',
  goal:point([35.5,3.5]),face:point([18,2])};
 const at=(m,o)=>point(along(g.world.uptown.roads[0],m,o));
 const pos=at(1574,-13),toward=at(1574,0);
 return {pos,yaw:Math.atan2(toward.x-pos.x,toward.z-pos.z),guard:'dispatch-1-0',
  goal:at(1556,10.8),face:at(1586,11)}
}
export function wrongDesk(g,city,open,present=open){
 const site=deskSite(g,city),{pos,goal,face}=site,p=g.player;
 let spent=false,shown=false,phone,job,guard;
 const ready=()=>open()&&!spent;
 function cancel(){job?.release();job=guard=null}
 function call(){
  if(!ready())return;
  const e=g.ai.enemies.find(q=>q.id===site.guard);
  if(g.ai.alert!=='calm'||g.city?.occupation?.wanted||g.city?.life?.alerted){
   g.ui.toast('Dispatch is searching for you. Wait for the all clear.','warn');return
  }
  if(!e?.alive||e.held||e.asleep||e.yielded||e.disarmed||e.duty||e.script||e.chat||e.egress||
    e.turnT>0||e.awareness>.15||!['post','patrol'].includes(e.state)||e.pos.distanceToSquared(goal)>55**2){
   g.ui.toast('No answer. You still have the reference.');return
  }
  guard=e;spent=true;
  job=patrolDetail(e,goal,yawTo(goal,face),14);
  g.audio?.playAt?.('ui_confirm',pos,{volume:.5});
  g.ui.subtitle('Tako',city?'Blue four. Send your runner up the avenue to sign for the list.':'Blue four. Send your runner to the road by the long house. He needs to sign.',5);
  e.actor?.play?.('talk');g.city?.requestSave?.()
 }
 function register(){
  p.addInteractable({id:'wrong-desk',kind:'dispatch',pos,once:false,hold:1.35,radius:2.25,
   text:'Send the dispatch guard away · One call',onUse:call,
   enabled:()=>ready()&&p.mode==='walk'&&p.grounded&&!p.handsBusy})
 }
 function update(dt){
  if(job&&(g.ai.alert!=='calm'||!g.ai.enemies.includes(guard)||guard.disarmed||!job.update(dt)))cancel();
  const d=pos.distanceToSquared(p.pos);
  if(d>48**2||!present()){if(phone)phone.visible=false;return}
  if(!phone){phone=telephone();phone.position.copy(pos);phone.rotation.y=site.yaw;g.scene.add(phone)}
  phone.visible=true;phone.children[0].visible=ready();
  if(ready()&&!shown&&d<26**2&&g.ai.alert==='calm'){
   shown=true;g.ui.toast(city?'Blue four · Use the blue phone across from dispatch':'Blue four · Blue phone behind the long house')
  }
 }
 return {site,register,update,cancel,snapshot:()=>spent,restore(value){
  cancel();spent=value===true;shown=false;if(phone)phone.visible=false
 }}
}
export function dispatchScript(g,story){
 const on=()=>g.mission.id==='rustaveli';
 const desk=wrongDesk(g,false,()=>on()&&story.phase==='intel'&&story.collected.some(n=>n.id==='carbon'),on);
 g.bus.on('reset',()=>{if(on())desk.register()});
 return {reset:()=>desk.restore(false),snapshot:()=>({called:desk.snapshot()}),restore:s=>desk.restore(s?.called),update:desk.update,site:desk.site}
}
