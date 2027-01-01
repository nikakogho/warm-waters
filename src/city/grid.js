import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {surveyPosts} from './survey-posts.js';
import {postDistrict} from './territories.js';

// A clock hour is 120 seconds of play. Resting at home also advances repairs.
const outage=.75,reset=3;
const labels={square:'Freedom Square',parliament:'Parliament',camera:'Rustaveli',park:'Vera Park',hill:'Funicular'};
export const equipped=wallet=>wallet.claimed('tools:utility')||wallet.has('wire');
const within=(q,x,z)=>(x-q.x)**2+(z-q.z)**2<125**2;
export function breakerPrompt(name,daylight){
 return 'Cut '+name+' street lights · 90 s'+(daylight<.16?'':' · Too bright to slip past')
}
export function circuits(roads,lamps){
 const used=new Set(),rows=[];
 for(const q of surveyPosts(roads).approaches){
  // Choose an upstream lamp on a walkable pavement. Keep the post inside
  // the switched radius and require enough space to approach unseen.
  let best=Infinity,chosen;
  for(const lamp of lamps){
   if(lamp.overhead)continue;
   const x=lamp[0]-q.x,z=lamp[2]-q.z,d=Math.hypot(x,z);
   if(used.has(lamp)||d>105||d<37)continue;
   const cost=Math.abs(d-72)+Math.abs(x*q.dz-z*q.dx)*.1+(x*q.dx+z*q.dz>0?20:0);
   if(cost<best){best=cost;chosen=lamp}
  }
  if(!chosen)continue;
  used.add(chosen);
  const [x,y,z]=chosen;
  const yaw=chosen.yaw??Math.atan2(q.x-x,q.z-z);
  const pos=new T.Vector3(x+.29*Math.sin(yaw),y-4.42,z+.29*Math.cos(yaw));
  const group=lamps.filter(a=>within(q,a[0],a[2]));
  rows.push({x:q.x,z:q.z,id:q.post,name:labels[q.post],pos,yaw,group,until:0,ready:0})
 }
 return rows
}
export function switchboard(rows,external){
 let dirty=true,mask=0;
 const ext=r=>!!external?.(r);
 const dark=(r,now)=>r.until>now||ext(r);
 const refresh=now=>{
  let next=0;
  for(let i=0;i<rows.length;i++){
   const r=rows[i];
   if(r.until&&now>=r.until){r.until=0;dirty=true}
   if(ext(r))next|=1<<i
  }
  if(next!==mask){mask=next;dirty=true}
  if(!dirty)return false;
  for(const r of rows)for(const a of r.group)a.off=false;
  for(const r of rows)if(dark(r,now))for(const a of r.group)a.off=true;
  dirty=false;return true
 };
 return {refresh,darkAt:(pos,now)=>rows.some(r=>dark(r,now)&&within(r,pos.x,pos.z)),cut(r,now){
  if(!rows.includes(r)||r.ready>now)return false;
  r.until=now+outage;r.ready=now+reset;dirty=true;refresh(now);return true
 },snapshot:()=>rows.map(({id,until,ready})=>({id,until,ready})),
 restore(saved,now){
  for(const row of rows){
   const q=Array.isArray(saved)&&saved.find(a=>a?.id===row.id);
   const valid=(v,max)=>Number.isFinite(v)&&v>now&&v<=now+max?v:0;
   row.until=valid(q?.until,outage);row.ready=Math.max(row.until,valid(q?.ready,reset))
  }
  dirty=true;refresh(now)
 }}
}
export function cabinet(){
 const parts=[];
 const part=(x,y,z,w,h,d,paint,t=0)=>{
  const a=new T.BoxGeometry(w,h,d).rotateZ(t).translate(x,y,z),c=new T.Color(paint);
  const v=new Float32Array(a.attributes.position.count*3);
  for(let i=0;i<v.length;i+=3)c.toArray(v,i);
  a.setAttribute('color',new T.BufferAttribute(v,3));parts.push(a)
 };
 part(0,1.18,-.12,.51,.73,.22,0x324043);
 part(0,1.18,0,.47,.68,.045,0xe9a231);
 part(0,1.56,-.09,.57,.045,.32,0x26363a);
 for(const x of [-.19,.19])for(const y of [.91,1.45])part(x,y,.03,.025,.025,.02,0x493a26);
 for(let i=0;i<4;i++)part(0,1.39+i*.029,.028,.24,.012,.014,0x403126);
 part(-.015,1.25,.033,.042,.175,.02,0x271f18,-.47);
 part(0,1.18,.035,.115,.038,.02,0x271f18);
 part(.015,1.11,.033,.042,.175,.02,0x271f18,-.47);
 part(.135,1.18,.05,.04,.22,.055,0x363633);
 return new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.73}))
}
export function installGrid(g){
 const u=g.world.uptown,lamps=u.streetLamps,rows=u.survey?circuits(u.roads,lamps):[];
 const dim=r=>!!g.city.subsurfaceHijack?.blackoutActive?.(postDistrict(r.id));
 const switches=switchboard(rows,dim),now=()=>g.city.weather.time,p=g.player,w=g.city.progression;
 let other=[];
 // Preserve timers in a compact-city save without allocating a model there.
 if(!rows.length)return {locations:[],snapshot:()=>other,restore:s=>{other=Array.isArray(s)?s:[]}};
 const model=cabinet(),lens=new T.PlaneGeometry(.19,.052);
 const live=new T.MeshBasicMaterial({color:0xfff3ab}),dead=new T.MeshBasicMaterial({color:0x241e18});
 for(const r of rows){
  const box=model.clone(),led=new T.Mesh(lens,live);
  led.position.set(0,.94,.033);box.add(led);box.position.copy(r.pos);box.rotation.y=r.yaw;
  box.visible=false;box.name='Street supply · '+r.name;g.scene.add(box);r.box=box;r.led=led
 }
 function use(r){
  if(!equipped(w)){g.ui.toast('Learn Quick hands, search a convoy wreck or buy tools at the garage','warn');return}
  if(!switches.cut(r,now()))return;
  g.audio.play?.('radio_off');p.makeNoise(12,'metal');
  g.ui.toast(r.name+' · Street lights cut for 90 seconds','good');
  w.award('grid:'+r.id,{xp:45,district:postDistrict(r.id),influence:3});
  g.city.requestSave()
 }
 g.bus.on('reset',()=>{
  for(const r of rows)p.addInteractable({id:'grid-'+r.id,kind:'breaker',pos:r.pos,once:false,
   hold:1.7,radius:2.25,enabled(){
    const light=g.city.weather.daylight;
    if(!p.grounded||p.mode!=='walk'||p.handsBusy||now()<r.ready||light>=.55)return false;
    this.text=breakerPrompt(r.name,light);return true
   },
   onUse:()=>use(r)})
 });
 return {
  outAt(post){return rows.some(r=>r.id===post&&(r.until>now()||dim(r)))},
  darkAt(pos){return switches.darkAt(pos,now())},
  get locations(){return rows.map(r=>({x:r.pos.x,z:r.pos.z,label:r.name+(r.until>now()?' · Dark '+Math.ceil((r.until-now())*120)+'s':r.ready>now()?' · Resetting':' · Night switch')}))},
  snapshot:switches.snapshot,restore:s=>switches.restore(s,now()),
  update(dt){
   if(dt<=0)return;
   switches.refresh(now());
   for(const r of rows){
    r.box.visible=p.pos.distanceToSquared(r.pos)<75**2;
    if(r.box.visible)r.led.material=r.until>now()||dim(r)?dead:live
   }
  }
 }
}
