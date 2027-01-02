// Remote mines and tripwires. Hold [X]: ghost preview, wheel or [Q] switches kind, release places, [R] cancels. [Z] sets off every mine. [E] takes a trap back.
// Also the two supply spots with the launcher and spare mines (SUPPLIES), and the mine refill at ammo crates.
import {warm} from '../core/warm.js';import {mine as mineModel,wire as wireModel,grenade as grenadeModel} from '../weapons/models/throwables.js';import {launcher as launcherModel} from '../weapons/models/launcher.js';import {Part,box} from '../weapons/geo.js';
export const TRAP={max:3,start:1,mine:{radius:6.5,dmg:240},wire:{radius:6.5,dmg:230,min:.7,max:4,height:.36,delay:.12},spikes:{max:2,start:1,width:4.2},reach:2.6,notice:{range:4.5,chance:.25,every:.25}};
// near: marker the spot is searched around (story/world markers stay untouched)
export const SUPPLIES=[{id:'launcher',near:m=>m.intel?.find(i=>i.id==='orders')?.pos||m.intel?.[0]?.pos,text:'Take the rocket launcher',n:1},{id:'mines',near:m=>m.ammoCrates?.[4]||m.ammoCrates?.[0],text:'Take the mines',n:2}];
const CALM=/^(post|patrol|return)$/,OK=0x9dffb0,NO=0xff6a4a;
export function createTraps(ctx,P,view){const{THREE,bus,input,physics,scene}=ctx,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),W=()=>ctx.weapons,ball=ctx.weapons.ball,items=[];P.mines=0;P.spikes=0;P.placing=false;
 if(!ball?.mk)return{items,spots:{},reset(){},update(){}}; // weapons on a stand-in
 const M=ball.mats,UP=V(0,1,0),NZ=V(0,0,-1),DOWN=V(0,-1,0),o=V(),d=V(),a=V(),b=V(),c=V(),q=new THREE.Quaternion(),carRay=new THREE.Raycaster(),free={mine:[],wire:[],spikes:[]};
 const lampG=new THREE.SphereGeometry(.011,10,8),lampOn=new THREE.MeshBasicMaterial({color:new THREE.Color(5,.35,.15)}),lampOff=new THREE.MeshBasicMaterial({color:0x2a0b08});
 const spikeMat=new THREE.MeshStandardMaterial({color:0xf2ad1c,roughness:.55,metalness:.35}),spikeSteel=new THREE.MeshStandardMaterial({color:0x2c3036,roughness:.45,metalness:.65}),spikeTip=new THREE.MeshStandardMaterial({color:0xc6cad4,roughness:.3,metalness:.85});
 const make={mine(){const g=ball.mk(()=>mineModel(M)),l=new THREE.Mesh(lampG,lampOff);l.position.set(0,.060,0);g.add(l);g.userData.lamp=l;return g},
  wire(){const g=new THREE.Group(),w=ball.mk(()=>wireModel(M)),n=ball.mk(()=>grenadeModel(M));w.visible=n.visible=true;n.rotation.z=.25;g.add(w,n);g.userData={w,n};g.visible=false;scene.add(g);return g},
  spikes(){const g=new THREE.Group(),W0=TRAP.spikes.width;const housing=new THREE.Mesh(new THREE.BoxGeometry(.42,.15,.48),spikeSteel);housing.position.set(-W0*.5-.22,.075,0);const lid=new THREE.Mesh(new THREE.BoxGeometry(.44,.04,.50),spikeMat);lid.position.set(-W0*.5-.22,.16,0);g.add(housing,lid);const barG=new THREE.BoxGeometry(.34,.035,.045),tipG=new THREE.ConeGeometry(.034,.14,5);for(let i=0;i<14;i++){const x=-W0*.5+(i+.5)*(W0/14);for(const s of [-1,1]){const bar=new THREE.Mesh(barG,i%2?spikeSteel:spikeMat);bar.position.set(x,.045+s*.006,0);bar.rotation.y=s*.82;g.add(bar)}const tip=new THREE.Mesh(tipG,spikeTip);tip.position.set(x,.125,0);g.add(tip)}g.visible=false;scene.add(g);return g}};
 for(let i=0;i<4;i++)free.mine.push(make.mine());free.wire.push(make.wire());free.spikes.push(make.spikes());
 const ghostM=new THREE.MeshBasicMaterial({color:OK,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide,fog:false}),ghost={};for(const k of['mine','wire','spikes']){const g=ghost[k]=make[k]();g.traverse(m=>{if(m.isMesh){m.material=ghostM;m.castShadow=false}})}warm(ctx,...Object.values(ghost));
 const KINDS=['mine','wire','spikes'];
 let kind='mine',open=false,serial=0,spotsOf=null,noticeT=0,spots=null,crate=null,gear=null,toastT=0,left={},undo=[];
 const have=k=>k==='mine'?P.mines:k==='spikes'?P.spikes:W().throwables?.grenade||0,say=(t,k='info')=>{if(toastT<=0||k!=='warn')ctx.ui?.toast?.(t,k);if(k==='warn')toastT=1.5};
 const aim=()=>{view.eye(o);d.set(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch))};
 const pose=(k,g,s)=>{if(k==='mine'){g.position.copy(s.p);g.quaternion.setFromUnitVectors(UP,s.n)}else if(k==='spikes'){g.position.copy(s.p);g.rotation.set(0,s.yaw||0,0)}else{const{w,n}=g.userData;c.subVectors(s.q,s.p);const l=c.length();w.position.copy(s.p);w.quaternion.setFromUnitVectors(NZ,c.divideScalar(l));w.scale.set(1,1,l);n.position.copy(s.p).addScaledVector(s.n,.03);n.position.y-=.02}};
 // ---- where would it go? {p,n[,q][,car,lp,ln]} or {no:reason[,p,n]}
 function spotMine(){
  aim();let h=physics.raycast(o,d,TRAP.reach),carHit=null,bestD=h?h.distance:TRAP.reach;
  // Allow attaching remote mines directly to drivable vehicles ("rolling fire-ship" ambush!).
  if(ctx.vehicles?.cars?.length){
   carRay.set(o,d);carRay.far=bestD;carRay.near=.05;
   for(const car of ctx.vehicles.cars){
    const root=car?.view?.root;
    if(!root||!root.visible||car.wreck||o.distanceToSquared(root.position)>49)continue;
    root.updateWorldMatrix(true,true);
    const hits=carRay.intersectObject(root,true);
    const ch=hits.find(x=>x.face&&x.distance<bestD);
    if(ch){
     bestD=ch.distance;carRay.far=bestD;
     const wn=ch.face.normal.clone().transformDirection(ch.object.matrixWorld).normalize();
     carHit={point:ch.point.clone(),normal:wn,surface:'car',car}
    }
   }
  }
  if(carHit)h=carHit;
  if(!h){a.copy(o).addScaledVector(d.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw)),1.3);if(!physics.raycast(o,d,1.3))h=physics.raycast(a,DOWN,2.6)}
  if(!h)return{no:'Nothing in reach'};
  const s={p:h.point.clone(),n:h.normal.clone()};
  if(h.car){
   const root=h.car.view.root;
   s.car=h.car;
   s.lp=root.worldToLocal(s.p.clone());
   s.ln=s.n.clone().applyQuaternion(root.quaternion.clone().invert()).normalize()
  }
  if(h.surface==='water')s.no='Not in the water';else if(s.n.y<-.4)s.no='Not up there';else if(items.some(i=>i.kind==='mine'&&i.at.p.distanceTo(s.p)<.3))s.no='Too close to the other one';return s
 }
 const wall=h=>h&&Math.abs(h.normal.y)<.5;
 function spotWire(){aim();let h=physics.raycast(o,d,TRAP.reach+.4);if(!wall(h)){a.set(P.pos.x,P.pos.y+TRAP.wire.height,P.pos.z);h=physics.raycast(a,b.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw)),TRAP.reach)}if(!wall(h))return{no:'Aim at a wall or a post'};
  const n=h.normal.clone().setY(0).normalize();a.copy(h.point).addScaledVector(n,.25);const g=physics.raycast(a,DOWN,2.6);if(!g)return{no:'No ground under it'};a.y=g.point.y+TRAP.wire.height;h=physics.raycast(a,b.copy(n).negate(),.7);if(!wall(h))return{no:'Aim at a wall or a post'};
  const p=h.point.clone().addScaledVector(n,.01);let no='Nothing across to tie it to (4 m at most)',best=null;a.copy(p).addScaledVector(n,.03);
  for(const t of[0,.12,-.12,.26,-.26,.42,-.42]){b.copy(n).applyAxisAngle(UP,t);const e=physics.raycast(a,b,TRAP.wire.max-.04);if(!e)continue;if(!wall(e)){no='The ground is in the way';continue}const l=e.point.distanceTo(p);if(l<TRAP.wire.min){no='Too narrow here';continue}
   c.lerpVectors(p,e.point,.5);const m=physics.raycast(c,DOWN,1.4);if(!m||c.y-m.point.y>.85){no='The ground drops away here';continue}if(!best||l<best.l)best={l,q:e.point.clone()}}
  if(!best)return{no,p,n,q:p.clone().addScaledVector(n,.6)};const s={p,n,q:best.q};if(items.some(i=>i.kind==='wire'&&i.at.p.distanceTo(p)<.4))s.no='Too close to the other one';return s}
 function spotSpikes(){
  aim();let h=physics.raycast(o,d,TRAP.reach+1.4);
  if(!h||h.normal.y<.8){a.copy(o).addScaledVector(b.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw)),2.2);h=physics.raycast(a,DOWN,3.2)}
  if(!h||h.normal.y<.8)return{no:'Aim at flat road or pavement'};
  const s={p:h.point.clone(),n:h.normal.clone(),yaw:P.yaw};
  if(h.surface==='water')s.no='Not in the water';
  else if(items.some(i=>i.kind==='spikes'&&i.at.p.distanceTo(s.p)<2.5))s.no='Too close to another strip';
  return s
 }
 const spot=()=>{const s=kind==='mine'?spotMine():kind==='spikes'?spotSpikes():spotWire();if(!have(kind))s.no=kind==='mine'?'No mines left':kind==='spikes'?'No spike strips left':'Needs a grenade';return s};
 // ---- placed traps. at: {p,n,q,yaw}; p,r,hit: what ballistics tests shots against
 function place(k,at,quiet){const g=free[k].pop()||make[k]();g.visible=true;pose(k,g,at);const i={id:'trap'+(++serial),kind:k,at,g,fuse:-1,seen:new Set(),hitCars:new Set(),r:k==='mine'?.13:k==='spikes'?.4:.09,p:at.p.clone().addScaledVector(at.n,k==='mine'?.03:.04),by:'player'};
  i.c=k==='mine'?at.p.clone().addScaledVector(at.n,.2):k==='spikes'?at.p.clone().addScaledVector(UP,.15):at.p.clone().addScaledVector(at.n,.25);i.hit=()=>k==='spikes'?remove(i):arm(i,.02);const use=k==='mine'?at.p.clone().addScaledVector(at.n,.25):k==='spikes'?at.p.clone():at.p.clone().lerp(at.q,.5),f=physics.raycast(use,DOWN,2.6);if(f)use.y=f.point.y;i.use=use;
  i.off=P.addInteractable({kind:'trap',id:i.id,pos:use,radius:k==='mine'?1.9:2.3,low:true,once:false,text:k==='mine'?'Take back the mine':k==='spikes'?'Take back spike strip':'Take down the tripwire',enabled:()=>i.fuse<0&&(k==='mine'?P.mines<TRAP.max:k==='spikes'?P.spikes<TRAP.spikes.max:W().room('grenade')>0),onUse(){remove(i);if(k==='mine')P.mines=Math.min(TRAP.max,P.mines+1);else if(k==='spikes')P.spikes=Math.min(TRAP.spikes.max,P.spikes+1);else W().take('grenade',1);ctx.audio.play?.('pickup')}});
  items.push(i);ball.traps.push(i);if(!quiet){ctx.audio.playAt?.(k==='wire'?'grenade_pin':'impact_metal',at.p,{volume:.4});P.makeNoise?.(2.5,'place');bus.emit('trap:placed',{kind:k,pos:at.p.clone()})}return i}
 function remove(i){let k=items.indexOf(i);if(k<0)return;items.splice(k,1);k=ball.traps.indexOf(i);if(k>=0)ball.traps.splice(k,1);i.off();i.g.visible=false;free[i.kind].push(i.g)}
 // Civilians are never targets: a trap with one inside its blast does nothing, whatever set it off.
 const clear=i=>{const R=TRAP[i.kind].radius;for(const x of ctx.story?.civilians||[]){a.copy(x.pos);a.y+=1.1;if(a.distanceTo(i.c)<R||x.pos.distanceTo(i.c)<R)return false}return true};
 function arm(i,t){if(i.fuse>=0||!clear(i))return false;i.fuse=t;return true}
 function detonate(){const L=items.filter(i=>i.kind==='mine');if(!L.length)return say('No mines placed','warn');ctx.audio.play?.('ui_click');let n=0,held=0;for(const i of L)if(i.fuse>=0||arm(i,.05+n*.09))n++;else held++;if(held)say('Civilians too close to the blast','warn')}
 const crossed=(i,e)=>{const A=i.at.p,B=i.at.q,x=B.x-A.x,z=B.z-A.z,t=Math.min(1,Math.max(0,((e.pos.x-A.x)*x+(e.pos.z-A.z)*z)/(x*x+z*z))),y=A.y+(B.y-A.y)*t-e.pos.y;return y>-.25&&y<1.2&&Math.hypot(e.pos.x-A.x-x*t,e.pos.z-A.z-z*t)<.34};
 function syncCarMine(i){
  const car=i.at?.car,root=car?.view?.root;
  if(!car||!root)return;
  if(car.wreck){if(i.fuse<0)arm(i,.04);return}
  root.updateWorldMatrix(true,false);
  i.at.p.copy(i.at.lp).applyMatrix4(root.matrixWorld);
  i.at.n.copy(i.at.ln).applyQuaternion(root.quaternion).normalize();
  pose('mine',i.g,i.at);
  i.p.copy(i.at.p).addScaledVector(i.at.n,.03);
  i.c.copy(i.at.p).addScaledVector(i.at.n,.2);
  i.use.copy(i.c)
 }
 function checkSpikes(i){
  const cy=Math.cos(i.at.yaw||0),sy=Math.sin(i.at.yaw||0),half=TRAP.spikes.width*.5+.45;
  const hitPos=p0=>{
   const dx=p0.x-i.at.p.x,dz=p0.z-i.at.p.z;
   if(Math.abs(p0.y-i.at.p.y)>1.8)return false;
   const along=dx*cy-dz*sy,perp=dx*sy+dz*cy;
   return Math.abs(along)<half&&Math.abs(perp)<.95
  };
  // Drivable vehicles (patrol scouts, sedans, trucks)
  for(const k of ctx.vehicles?.cars||[]){
   if(k.wreck||k.body.speed<1.2||i.hitCars.has(k)||!hitPos(k.body.pos))continue;
   i.hitCars.add(k);
   if(k.body.wheels)for(let w=0;w<k.body.wheels.length;w++)ctx.vehicles.puncture?.(k,w,6,'player');
   k.body.vel.multiplyScalar(.45);
   ctx.audio?.playAt?.('impact_metal',i.at.p,{volume:.95});
   W().fx?.impact?.(i.at.p,UP,'metal',1.6);
   bus.emit('trap:spikesTriggered',{id:i.id,vehicle:k.id,pos:i.at.p.clone()});
   remove(i);return true
  }
  // Open-world military convoy trucks/APCs: shred tyres cleanly and halt intact for hijack/delivery!
  for(const a of ctx.city?.life?.traffic||[]){
   if(a.wreck||a.captured||!a.mesh?.position||a.speed<.8||i.hitCars.has(a)||!hitPos(a.mesh.position))continue;
   i.hitCars.add(a);
   a.stop=Math.max(a.stop||0,14);a.speed=0;a.engineLimp=true;
   ctx.audio?.playAt?.('impact_metal',i.at.p,{volume:1.0});
   W().fx?.impact?.(i.at.p,UP,'metal',1.8);
   ctx.ui?.toast?.('Spike strip shredded tyres · Vehicle halted intact!','good');
   bus.emit('trap:spikesTriggered',{id:i.id,vehicle:a.id,pos:i.at.p.clone(),convoy:true});
   remove(i);return true
  }
  return false
 }
 function run(dt){for(const i of items.slice()){if(i.kind==='mine'){if(i.at.car)syncCarMine(i);i.g.userData.lamp.material=i.fuse>=0||(ctx.time+i.p.x)%1.6<.12?lampOn:lampOff}
   if(i.kind==='spikes'){checkSpikes(i);continue}
   if(i.fuse>=0){if((i.fuse-=dt)<0){if(!clear(i)){i.fuse=-1;continue}const T=TRAP[i.kind];remove(i);W().explode(i.c,T.radius,T.dmg,'player')}continue}
   if(i.kind==='wire')for(const e of ctx.ai?.enemies||[])if(e.alive&&e.state!=='surrender'&&crossed(i,e)){if(arm(i,TRAP.wire.delay))ctx.audio.playAt?.('grenade_pin',i.p);break}}
  // a calm soldier who walks up to one in the open may wonder what it is; one roll each
  if((noticeT-=dt)>0)return;noticeT=TRAP.notice.every;for(const i of items){if(i.fuse>=0||i.noticed||(ctx.world.markers.hideZones||[]).some(z=>z.containsPoint(i.p)))continue;for(const e of ctx.ai?.enemies||[]){if(!e.alive||i.seen.has(e)||!CALM.test(e.state))continue;a.subVectors(i.p,e.pos);const l=Math.hypot(a.x,a.z);if(l>TRAP.notice.range||Math.abs(a.y)>2||(-Math.sin(e.yaw)*a.x-Math.cos(e.yaw)*a.z)<l*.45)continue;
    b.copy(i.p).addScaledVector(i.at.n,.12);c.copy(e.pos);c.y+=1.62;if(!physics.lineOfSight(c,b))continue;i.seen.add(e);if(Math.random()<TRAP.notice.chance){i.noticed=true;ctx.ai.noise?.(i.p.clone(),TRAP.notice.range+1,'trap');break}}}}
 bus.on('explosion',({pos,radius=6})=>{for(const i of items){const D=i.c.distanceTo(pos);if(D<radius*1.05)arm(i,.08+D*.04)}});
 bus.on('interact',e=>{if(e.kind==='ammo'){if(P.mines<TRAP.max){P.mines++;say('+1 mine')}if(P.spikes<TRAP.spikes.max)P.spikes++}});
 bus.on('state',({state})=>{if(state!=='playing'&&state!=='paused')shut()});
 // ---- holding [X]
 const others=()=>{const k=P.placing;P.placing=false;const r=P.handsBusy||P.blocked;P.placing=k;return r};
 function shut(){if(!open)return;open=false;for(const k in ghost)ghost[k].visible=false;if(!others())W().setHidden?.(false)}
 const nextKind=(curK,dir=1)=>{const i=KINDS.indexOf(curK);return KINDS[(i+dir+KINDS.length)%KINDS.length]};
 function hold(){P.placing=open; // stays true for the frame it closes in, so [R] and the wheel do not reach the gun as well
  if(!open){if(!input.pressed('place')||others()||W().throwing)return;if(!have(kind)){const k=KINDS.find(have);if(!k)return say('No mines, grenades, or spike strips left','warn');kind=k}open=P.placing=true;W().setHidden?.(true);ctx.audio.play?.('cloth')}
  if(others()||input.pressed('reload'))return shut();if(input.wheel||input.pressed('nextWeapon')){kind=nextKind(kind,input.wheel?Math.sign(input.wheel):1);ctx.audio.play?.('weapon_switch')}
  const s=spot(),up=input.released('place');if(up||!input.down('place')){shut();if(up){if(s.no)say(s.no,'warn');else{place(kind,s);if(kind==='mine')P.mines--;else if(kind==='spikes')P.spikes--;else W().throwables.grenade--}}return}
  for(const k in ghost)ghost[k].visible=k===kind&&!!s.p;if(s.p)pose(kind,ghost[kind],s);ghostM.color.set(s.no?NO:OK);const nextK=nextKind(kind,1),label=kind==='mine'?(s.car?'Release to attach mine to vehicle':'Release to place the mine'):kind==='spikes'?'Release to lay road spike strip':'Release to set the tripwire';ctx.ui?.prompt?.('[X] '+(s.no||label)+' · wheel: '+nextK,undefined,{action:'place'})}
 // ---- supplies: a low crate a step away from an existing marker, on open walkable ground
 function find(m){const all=[...(ctx.world.markers.ammoCrates||[]),...(ctx.world.markers.medkits||[]),...(ctx.world.markers.intel||[]).map(i=>i.pos),...(ctx.world.markers.alarms||[]).map(i=>i.pos)];
  for(const r of[1.9,2.4,3,3.8,5])for(let k=0;k<16;k++){const t=k*Math.PI/8,n=ctx.nav.nearest(a.set(m.x+Math.cos(t)*r,m.y,m.z+Math.sin(t)*r),.8);if(!n||Math.abs(n.y-m.y)>.7)continue;const g=physics.raycast(b.set(n.x,n.y+.6,n.z),DOWN,1.4);if(!g||g.normal.y<.96)continue;const p=g.point.clone();if(all.some(x=>x.distanceTo(p)<1.5))continue;
   b.copy(p);b.y+=.15;if([0,1,2,3,4,5,6,7].some(j=>physics.raycast(b,c.set(Math.cos(j*.785),0,Math.sin(j*.785)),.55)))continue;if(!physics.lineOfSight(c.copy(m).setY(m.y+1.2),b.setY(p.y+.8)))continue;return p}return null}
 function supplies(){const mid=ctx.mission?.id;if(spots&&spotsOf!==mid){for(const k in spots){spots[k].group.removeFromParent();for(const r of spots[k].parts)r.removeFromParent?.()}spots=null}if(!spots){spots={};spotsOf=mid;for(const k in left)delete left[k]; // placed near this mission's own papers and crates
  const crateM=()=>{const p=new Part();p.add(box(.96,.05,.36,.004),'wood',0x8a6a42,{p:[0,.215,0]});for(const s of[-1,1]){p.add(box(.96,.19,.024,.003),'wood',0x7a5c38,{p:[0,.095,s*.165]});p.add(box(.024,.19,.33,.003),'wood',0x7a5c38,{p:[s*.465,.095,0]});for(const t of[-.3,.3])p.add(box(.05,.20,.012,.002),'steel',0x54585c,{p:[t,.10,s*.182]})}return p.build(M)};
   for(const S of SUPPLIES){const m=S.near(ctx.world.markers),p=m&&find(m);if(!p){console.warn('traps: no room for supply',S.id);continue}const g=ball.mk(crateM),L=[];g.visible=true;g.position.copy(p);g.rotation.y=Math.atan2(m.x-p.x,m.z-p.z);
    if(S.id==='launcher'){const r=launcherModel(M).root;r.traverse(x=>{if(x.isMesh){x.renderOrder=0;x.frustumCulled=true;x.castShadow=true}if(x.name==='charm')x.visible=false});r.rotation.set(0,Math.PI/2,Math.PI/2,'YXZ');r.position.set(-.02,.284,.07);g.add(r);L.push(r)}else for(let k=0;k<S.n;k++){const r=ball.mk(()=>mineModel(M));r.visible=true;r.position.set(k*.26-.13,.24,0);r.rotation.y=k*1.9;g.add(r);L.push(r)}
    spots[S.id]={pos:p,group:g,parts:L}}}
  for(const S of SUPPLIES){const s=spots[S.id];if(!s)continue;left[S.id]=S.n;show(S.id);undo.push(P.addInteractable({kind:'supply',id:S.id,pos:s.pos,radius:2.1,once:false,text:S.text,enabled:()=>left[S.id]>0&&(S.id==='launcher'||P.mines<TRAP.max),onUse(){if(S.id==='launcher'){left.launcher=0;W().give('launcher');say('Rocket launcher · [5]')}else{const n=Math.min(left.mines,TRAP.max-P.mines);left.mines-=n;P.mines+=n;say('+'+n+' mine'+(n>1?'s':''))}show(S.id);bus.emit('pickup',{kind:'supply',id:S.id,pos:s.pos.clone()})}}))}}
 const show=id=>spots[id]?.parts.forEach((r,k)=>{r.visible=k<left[id]});
 const arr=s=>({p:s.p.toArray(),n:s.n.toArray(),q:s.q?.toArray(),yaw:s.yaw}),vec=x=>V(...x);
 return{items,left,get spots(){return spots||{}},get open(){return open},get kind(){return kind},ghost,detonate,place,
  // after interact.reset(), which drops every added interactable
  reset(){for(const i of items.slice())remove(i);ball.traps.length=0;for(const f of undo)f();undo=[];open=P.placing=false;for(const k in ghost)ghost[k].visible=false;kind='mine';noticeT=toastT=0;P.mines=TRAP.start;P.spikes=TRAP.spikes.start;supplies()},
  // checkpoints (story/checkpoint.js)
  snapshot:()=>({mines:P.mines,spikes:P.spikes,left:{...left},placed:items.filter(i=>i.fuse<0).map(i=>({k:i.kind,...arr(i.at)}))}),
  restore(s){P.mines=Math.min(TRAP.max,Math.max(0,s.mines|0));if(Number.isFinite(s.spikes))P.spikes=Math.min(TRAP.spikes.max,Math.max(0,s.spikes|0));for(const k in left)if(Number.isFinite(s.left?.[k])){left[k]=s.left[k];show(k)}for(const i of items.slice())remove(i);for(const x of s.placed||[])if(TRAP[x.k])place(x.k,{p:vec(x.p),n:vec(x.n),q:x.q&&vec(x.q),yaw:x.yaw},true)},
  update(dt){toastT-=dt;if(input.pressed('detonate')&&!P.blocked)detonate();hold();run(dt)}}}
