import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {districtAt} from './occupation.js';
import {equipped} from './grid.js';

// Flush service hatches sit outside the tyre track and pedestrian pairs.
export function recesses(u){
 return (u.lanes||[]).map(({points,label},seed)=>{
  let best=Infinity,at;
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[a,b]=points[i],d=Math.hypot(a-x,b-z);
   if(d<7)continue;
   for(const sign of [1,-1]){
    const nx=(b-z)*sign/d,nz=(x-a)*sign/d;
    const p={x:(x+a)/2+nx*7.55,z:(z+b)/2+nz*7.55};
    if(u.distance(p.x,p.z)<12.95)continue;
    const slope=Math.abs(u.ground(p.x+.5,p.z)-u.ground(p.x-.5,p.z))+Math.abs(u.ground(p.x,p.z+.5)-u.ground(p.x,p.z-.5));
    const score=Math.abs(i-points.length/2)+20*slope;
    if(score>=best)continue;
    best=score;at={...p,seed,nx,nz,label,key:'cache:'+label,district:districtAt(p,true)}
   }
  }
  return at
 }).filter(Boolean)
}
export function pick(seed,skilled){
 let pins=0,t=0;
 return {
  get pins(){return pins},get center(){return [.35,.68,.47,.73,.28][(seed+pins*2)%5]},
  get width(){return skilled?.16:.11},get cursor(){return 1-Math.abs(1-t%2)},
  tick(dt){t+=dt*(skilled?.87:1.12)},
  press(){
   const hit=Math.abs(this.cursor-this.center)<=this.width;
   t=0;
   if(!hit){pins=0;return 'jam'}
   return ++pins===3?'open':'next'
  }
 }
}
function hatch(){
 const pieces=[];
 const put=(x,y,z,w,h,d,color,turn=0)=>{
  const q=new T.BoxGeometry(w,h,d).rotateY(turn).translate(x,y,z);
  const c=new T.Color(color),rgb=new Float32Array(q.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  q.setAttribute('color',new T.BufferAttribute(rgb,3));pieces.push(q)
 };
 put(0,-.04,0,.88,.13,.68,0x312e29);
 put(0,.026,0,.81,.02,.605,0x556b61);
 for(let i=-3;i<=3;i++){
  put(i*.092,.04,0,.019,.01,.46,0x263934);
  for(const z of [-.24,.24])put(i*.092,.043,z,.026,.014,.026,0x938568)
 }
 put(0,.057,0,.31,.035,.24,0x223934);
 for(const i of [-1,1])put(.051*i,.078,0,.035,.01,.18,0xf9c14e,-i*.61);
 put(0,.077,.02,.032,.012,.1,0xf9c14e);
 return new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,roughness:.78}))
}
export function installCaches(g){
 const u=g.world.uptown,spots=recesses(u);
 if(!spots.length)return {};
 const w=g.city.progression,p=g.player,cleared=s=>g.city.territories.liberated(s.district);
 // A route can cross several streets. Keep route IDs stable for receipts.
 const street=s=>u.streetName?.(s.x,s.z)||s.label;
 const lid=hatch(),panel=document.createElement('aside');
 panel.id='cache-panel';
 panel.style.cssText='position:fixed;top:22%;left:50%;transform:translateX(-50%);color:#ffefcf;background:#0c2629ef;padding:14px 20px;width:min(420px,75vw);font:600 16px/1.5 system-ui;white-space:pre-line;z-index:5;pointer-events:none';
 panel.innerHTML='<b></b><div style="height:14px;background:#526365;position:relative;margin-top:10px"><span style="position:absolute;height:100%;background:#eda949"></span><i style="position:absolute;height:155%;top:-27%;background:white;width:4px"></i></div>';
 panel.hidden=true;document.body.append(panel);
 const [text,zone,cursor]=panel.querySelectorAll('b,span,i');
 let active=null,lock=null,skipOrder=false;
 function stop(){active=null;lock=null;panel.hidden=true}
 function hint(){
  text.textContent='Latch '+(lock.pins+1)+' / 3    ·    Tap E inside the amber band';
  zone.style.left=100*(lock.center-lock.width)+'%';zone.style.width=200*lock.width+'%'
 }
 function loot(s,send=false){
  // The receipt may already have returned from a checkpoint. Never send
  // twice. supply() rechecks capacity and only mutates in memory.
  if(w.claimed(s.key))return stop();
  if(send&&!g.city.resistance?.supply?.(s.district)){
   g.ui.toast('Crew cannot take another tool · E to keep the supplies','warn');return
  }
  stop();
  if(!w.award(s.key,{xp:55,cash:send?0:45,district:s.district,influence:4}))return;
  const can=!send&&p.medkits<p.maxMedkits;
  if(can)p.medkits++;
  g.ui.toast(street(s)+(send?' · Crew received 1 tool':' · Cache recovered'+(can?' · +1 dressing':'')),'good');
  g.audio.play?.('ui_confirm');g.city.requestSave()
 }
 function opened(s){
  if(!g.city.resistance?.canSupply?.(s.district))return loot(s);
  active=s;lock=null;skipOrder=true;
  panel.hidden=false;zone.parentElement.hidden=true;
  const cash=w.has('runner')?54:45;
  text.textContent='[E] Keep ₾'+cash+(p.medkits<p.maxMedkits?' + 1 dressing':'')+
   '\n[Y] Send 1 tool to the local crew\nBoth earn 55 XP and district influence.'
 }
 function giveOrder(s){
  // Surrender and questioning run before city updates. A nearby courier
  // can also accept a manifest on held Y after this update.
  const check=g.city.roadInspections?.active;
  const papers=check?.parcel&&g.weapons?.holstered&&g.city.occupation?.papers?.available();
  if(g.weapons?.aiming||g.input.down('aim')||g.ai?.enemies?.some(e=>
   e.yielded&&e.tied&&p.pos.distanceToSquared(e.pos)<=2.25**2||
   papers&&e.id===check.observer&&p.pos.distanceToSquared(e.pos)<25)){
   g.ui.toast('Y in use · Lower your aim or move clear of the guard','warn');return
  }
  loot(s,true)
 }
 function use(s){
  if(w.claimed(s.key)||g.input.down('fire'))return;
  if(active===s&&!lock)return loot(s);
  if(cleared(s))return opened(s);
  if(!equipped(w)){g.ui.toast('Learn Quick hands, get tools or liberate the district','warn');return}
  if(active!==s){
   active=s;lock=pick(s.seed,w.has('wire'));hint();zone.parentElement.hidden=false;panel.hidden=false;return
  }
  const result=lock.press();
  if(result==='open')return opened(s);
  if(result==='jam'){p.makeNoise(19,'metal');g.ui.toast('Latch slipped · Nearby guards can hear you','warn')}
  else g.audio.play?.('ui_page');
  hint()
 }
 for(const s of spots){
  const {x,z}=s,y=u.ground(x,z);
  const mesh=lid.clone();mesh.name='Drop · '+s.label;mesh.visible=false;
  mesh.position.set(x,y,z);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(u.ground(x-.5,z)-u.ground(x+.5,z),1,u.ground(x,z-.5)-u.ground(x,z+.5)).normalize());
  g.scene.add(mesh);s.mesh=mesh;
 }
 g.bus.on('reset',()=>{
  stop();
  for(const s of spots)p.addInteractable({id:s.key,kind:'cache',text:'Resistance cache',pos:s.mesh.position,once:false,radius:2.45,low:true,
   enabled:()=>!w.claimed(s.key)&&p.mode==='walk'&&p.grounded&&!p.handsBusy,
   onUse:()=>use(s)})
 });
 g.bus.on('state',({state})=>{if(state!=='playing')stop()});
 function markSupply(id){
  const s=spots.filter(q=>(id===undefined||q.district===id)&&!w.claimed(q.key)&&!w.claimed('tip:'+q.label))
   .sort((a,b)=>p.pos.distanceToSquared(a.mesh.position)-p.pos.distanceToSquared(b.mesh.position))[0];
  if(s&&w.award('tip:'+s.label,{}))return street(s)
 }
 g.bus.on('enemy:questioned',()=>{
  const label=markSupply();
  if(label)g.ui.toast('Cache marked on M · '+label,'good')
 });
 return {spots,markSupply,get choosing(){return !!active&&!lock},known:s=>cleared(s)||w.claimed('tip:'+s.label),update(dt){
  if(dt<=0)return;
  for(const s of spots){
   const d=p.pos.distanceToSquared(s.mesh.position);
   s.mesh.visible=d<65**2&&!w.claimed(s.key);
   if(s===active&&(d>2.45**2||w.claimed(s.key)||!p.alive||p.blocked||p.binoculars||p.carrying||p.handsBusy||p.mode!=='walk'||!p.grounded||g.input.down('fire')))stop()
  }
  if(lock){lock.tick(dt);cursor.style.left=100*lock.cursor+'%'}
  else if(active&&!skipOrder&&g.input.pressed('order'))giveOrder(active);
  skipOrder=false
 }}
}
