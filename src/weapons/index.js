// Weapons system: player arsenal state machine + public combat API. See defs.js for tuning.
import {fireGuard} from './fire-guard.js';
import * as THREE from 'three';
import {DEFS,ORDER,SLOTS,ONE_HAND,ATTACH,THROW,ANIM} from './defs.js';
import {createViewModel} from './viewmodel.js';import {DRESS} from './mats.js';import {createFx} from './fx.js';import {createBallistics} from './ballistics.js';import {createScope} from './scope.js';import {createFinds} from './finds.js';
const D2R=Math.PI/180;
export function create(ctx){
 const{bus,input,camera,scene}=ctx,V=()=>new THREE.Vector3(),vm=createViewModel(ctx),fx=createFx(ctx,vm.M),ball=createBallistics(ctx,vm,fx),scope=createScope(ctx);
 // all: every weapon there is; slots: the ones the player owns, in ORDER; eff: their numbers with the attachments in att (id -> [attachment])
 const all=ORDER.map(k=>{const d=DEFS[k];return{id:k,name:d.name,ka:d.ka,mag:d.mag,reserve:d.reserve,magSize:d.mag,auto:d.auto,suppressed:!!d.suppressed}});
 const THROW_ORDER=['grenade','molotov','smoke'];
 const eff={...DEFS},att={},detached={},last=[];const slots=all.filter(s=>!DEFS[s.id].found);let cur=slots[0],next=null,draw=1,cd=0,act=null,cyc=0,hidden=false,bloom=0,shotI=0,sinceShot=9,thr=null,buffer=0,kind='grenade',swayT=0,sx=0,sy=0,breath=1,emptyT=0,rec=[0,0],warmF=0,warm=0,ammoAt=-1;const stock={grenade:0,molotov:0,smoke:0};
 const guard=fireGuard(ctx);
 const o=V(),d=V(),m=V(),t1=V(),t2=V(),right=V(),up=V(),arcPts=[...Array(28)].map(V);
 // throw arc: dotted line + landing ring
 const ag=new THREE.BufferGeometry();ag.setAttribute('position',new THREE.BufferAttribute(new Float32Array(28*3),3));const arc=new THREE.Points(ag,new THREE.PointsMaterial({color:new THREE.Color(1.7,1.25,.7),size:.07,transparent:true,opacity:.85,depthWrite:false}));arc.frustumCulled=false;arc.visible=false;const ring=new THREE.Mesh(new THREE.RingGeometry(.22,.28,32),new THREE.MeshBasicMaterial({color:new THREE.Color(1.7,1.2,.6),transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));ring.visible=false;scene.add(arc,ring);
 const def=()=>eff[cur.id],busyHands=()=>!!ctx.player.handsBusy||ctx.player.mode==='grapple';
 const W={dress:on=>{DRESS.vmDress.value=on?1:0},holstered:false,slots,fx,viewRoot:vm.root,vm,ball,smoke:ball.smoke,slicks:ball.slicks,aiming:false,zoom:1,scope:null,spread:0,reloading:false,throwing:false,get cooking(){return thr?.cooking?{active:true,fuse:Math.max(0,thr.cook)}:null},get current(){return cur},get throwables(){return stock},get throwable(){return kind},get grenades(){return stock[kind]},get hidden(){return hidden},
  groups:SLOTS,def:id=>eff[id],
  // attachments: W.attach('ak','suppressor'), W.has('ak','suppressor'); detach/toggleSuppressor allows field screw/unscrew of owned suppressors
  attach(id,a){if(!ATTACH[a]?.fits[id]||W.has(id,a))return false;const di=detached[id]?.indexOf(a);if(di>=0)detached[id].splice(di,1);att[id].push(a);refit(id);bus.emit('weapon:attach',{id,attachment:a});return true},
  detach(id,a){const i=att[id]?.indexOf(a);if(i==null||i<0)return false;att[id].splice(i,1);(detached[id]||=[]).push(a);refit(id);bus.emit('weapon:detach',{id,attachment:a});return true},
  has:(id,a)=>!!att[id]?.includes(a),
  ownsAttach:(id,a)=>!!(att[id]?.includes(a)||detached[id]?.includes(a)),
  toggleSuppressor(id=cur.id){
   if(W.has(id,'suppressor')){
    W.detach(id,'suppressor');ctx.audio.play?.('weapon_switch');
    ctx.ui.toast?.('Suppressor unscrewed · Full power, loud','info');return 'off'
   }
   if(detached[id]?.includes('suppressor')){
    W.attach(id,'suppressor');ctx.audio.play?.('weapon_switch');
    ctx.ui.toast?.('Suppressor fitted · Quiet','good');return 'on'
   }
   return null
  },
  attachments:id=>[...att[id]||[]],
  fitFor(a){const f=Object.keys(ATTACH[a]?.fits||{}).filter(id=>!W.ownsAttach(id,a));return f.includes(cur.id)?cur.id:f.find(id=>W.owns(id))||f[0]||null},
  fit(a,id=W.fitFor(a)){return id&&W.attach(id,a)?id:null},
  // n: rounds that come with it (a dead soldier's gun); without it a full load
  give(id,n){if(id in stock){stock[id]=Math.min(THROW[id].max,stock[id]+1);return}const s=all.find(s=>s.id===id);if(!s)return;if(W.owns(id))s.reserve=Math.min(DEFS[id].maxReserve,s.reserve+(n??DEFS[id].crate));else{s.mag=Math.min(s.magSize,n??s.magSize);s.reserve=n===undefined?DEFS[id].reserve:Math.min(DEFS[id].maxReserve,n-s.mag);own(s)}W.select(id)},
  owns:id=>slots.some(s=>s.id===id),
  // n: rounds for the current weapon; no argument: ammo crate, tops up everything
  addAmmo(n){if(typeof n==='number'){cur.reserve=Math.min(def().maxReserve,cur.reserve+n);return}ammoAt=ctx.time;for(const s of slots)s.reserve=Math.max(s.reserve,Math.min(DEFS[s.id].maxReserve,s.reserve+DEFS[s.id].crate));for(const k in stock)stock[k]=Math.max(stock[k],THROW[k].n)},
  // looting: how many rounds (or throwables) of this kind still fit, and adding up to n of them; returns how many went in
  room(id){if(id in stock)return Math.max(0,THROW[id].max-stock[id]);const s=slots.find(s=>s.id===id);return s?Math.max(0,DEFS[id].maxReserve-s.reserve):0},
  take(id,n){n=Math.min(n,W.room(id));if(n>0){if(id in stock)stock[id]+=n;else slots.find(s=>s.id===id).reserve+=n}return n},
  select(id){const s=slots.find(s=>s.id===id);if(!s||s===(next||cur)||thr)return;if(s===cur){next=null;return}next=s;cancel();bus.emit('weapon:switch',{id:s.id})},
  // checkpoints (story/checkpoint.js) already keep the ordinary slots; this adds the found ones, attachments and finds. Older saves lack the last two
  snapshot:()=>({holstered:W.holstered,found:slots.filter(s=>DEFS[s.id].found).map(s=>({id:s.id,mag:s.mag,reserve:s.reserve})),current:cur.id,attach:Object.fromEntries(Object.entries(att).filter(([,l])=>l.length).map(([k,l])=>[k,[...l]])),detached:Object.fromEntries(Object.entries(detached).filter(([,l])=>l.length).map(([k,l])=>[k,[...l]])),finds:finds.snapshot()}),
  restore(x){W.holstered=!!ctx.city&&x.holstered===true;for(const s of all){att[s.id]=(x.attach?.[s.id]||[]).filter(a=>ATTACH[a]?.fits[s.id]);detached[s.id]=(x.detached?.[s.id]||[]).filter(a=>ATTACH[a]?.fits[s.id]&&!att[s.id].includes(a));refit(s.id)}finds.restore(x.finds);for(const f of x.found||[]){const s=all.find(s=>s.id===f.id);if(!s)continue;if(!W.owns(s.id))own(s);s.mag=Math.min(s.magSize,Math.max(0,f.mag|0));s.reserve=Math.min(DEFS[s.id].maxReserve,Math.max(0,f.reserve|0))}if(DEFS[x.current]?.found)W.select(x.current)},
  setHidden(b){hidden=!!b;if(b){W.aiming=false;endThrow()}},
  enemyFire:(o,d,i)=>ball.enemyFire(o,d,i),explode:(p,r,dmg,by)=>ball.explode(p,r,dmg,by),reload:()=>reload(),
  init(){fx.setLit(new THREE.Color(.8,.74,.68))},
  reset(){guard.reset();W.holstered=false;ball.reset();fx.clear();vm.reset();slots.length=0;slots.push(...all.filter(s=>!DEFS[s.id].found));all.forEach(s=>{att[s.id]=[];detached[s.id]=[];refit(s.id);s.mag=DEFS[s.id].mag;s.reserve=DEFS[s.id].reserve;s.rack=false});last.length=0;for(const k of THROW_ORDER)stock[k]=THROW[k].n;kind='grenade';cur=slots[0];next=null;draw=0;act=null;thr=null;cd=cyc=bloom=shotI=buffer=0;act_stop=false;hidden=false;breath=1;rec[0]=rec[1]=0;arc.visible=ring.visible=false;vm.select(cur.id);sync()},
  update(){},
  // Runs after the player has placed the camera and before cinematics adds shake.
  lateUpdate(dt,raw){if(warm<3)return prewarm();
   const playing=ctx.state==='playing',vis=(playing||ctx.state==='paused')&&!hidden;if(dt>0&&(playing||ctx.state==='dead'||ctx.state==='outro')){ball.update(dt)}fx.update(dt);if(!playing&&ctx.state!=='paused'){vm.root.visible=false;scope.update(0);W.aiming=false;W.scope=null;arc.visible=ring.visible=false;return}
   camera.updateMatrixWorld();const P=ctx.player;if(playing&&dt>0)logic(dt,P);
   if(hidden||W.holstered)draw=Math.max(0,draw-dt/.18);
   const full=cur.id==='carbine'&&vm.aim>.93&&W.aiming;W.scope=full?DEFS.carbine.zoom:null;scope.update(full&&!ctx.ui.isReal?1:0,sx,sy);
   vm.root.visible=playing||ctx.state==='paused'?!(full||((hidden||W.holstered)&&draw<=0)):false;
   const T=thr;vm.update(dt,{aiming:W.aiming,sprinting:!!P.sprinting||(P.sprinting===undefined&&input.down('sprint')&&P.vel.x**2+P.vel.z**2>25),speed:P.ski?.active?0:Math.hypot(P.vel.x,P.vel.z),crouched:P.crouched,grounded:P.grounded,vy:P.vel.y,bobPhase:P.bobPhase,draw,action:act,rounds:cur.mag,cylinderCycle:cyc,empty:cur.mag===0,loaded:cur.mag>0,cyc:cyc>0?1-cyc:0,fire:sinceShot<.09,yaw:P.yaw,pitch:P.pitch,throw:T?{k:T.k,kind,swing:T.swing,released:T.done,t:T.t}:null});
   if(T&&kind==='molotov'&&!T.done&&T.k>.4&&dt>0){const h=vm.thr.molotov;t1.set(...h.wick).applyQuaternion(h.root.quaternion).add(h.root.position);vm.rootToWorld(t1,t2);if(Math.random()<dt*45)fx.P(t2.x,t2.y,t2.z,(Math.random()-.5)*.06,.35+Math.random()*.3,(Math.random()-.5)*.06,.16+Math.random()*.14,.013,.006,2.4,1.7,1,.9,.5,15,0,0,.03+Math.random()*.025)}}};
 function refit(id){const s=all.find(s=>s.id===id),D={...DEFS[id]};for(const a of att[id])Object.assign(D,ATTACH[a].fits[id]);eff[id]=D;s.magSize=D.mag;s.suppressed=!!D.suppressed;if(s.mag>D.mag){s.reserve=Math.min(D.maxReserve,s.reserve+s.mag-D.mag);s.mag=D.mag}vm.fit(id,att[id],D)}
 const own=s=>{slots.push(s);slots.sort((a,b)=>ORDER.indexOf(a.id)-ORDER.indexOf(b.id))};
 // number key i: the gun of that group used last, then round the group
 function slotKey(i){const g=SLOTS[i].filter(W.owns),k=g.indexOf((next||cur).id);if(g.length)W.select(k>=0?g[(k+1)%g.length]:g.includes(last[i])?last[i]:g[0])}
 function sync(){W.reloading=!!act&&act.kind!=='cycle';W.throwing=!!thr}
 function cancel(){if(act&&act.kind==='cycle')cur.rack=true;act=null}
 function startAct(k,dur){act={kind:k,t:0,dur,done:false}}
 function reload(){const D=def();if(act||next||thr||cur.mag>=cur.magSize||cur.reserve<=0||draw<1)return;const A=ANIM[cur.id];if(D.byRound){if(D.scope)cur.rack=false;startAct('open',A.open.dur)}else if(cur.id==='crossbow')startAct('tac',D.reload.tac);else startAct(cur.mag===0?'empty':'tac',cur.mag===0?D.reload.empty:D.reload.tac);W.aiming=false;bus.emit('weapon:reload',{id:cur.id,empty:cur.mag===0,duration:D.byRound?A.open.dur+A.close.dur+(Math.min(cur.magSize-cur.mag,cur.reserve))*D.perRound:act.dur})}
 function fill(n){n=Math.min(n,cur.reserve,cur.magSize-cur.mag);cur.mag+=n;cur.reserve-=n}
 function runAct(dt){if(!act)return;const p=act.t/act.dur;act.t+=dt;const q=act.t/act.dur,T=ANIM[cur.id][act.kind];for(const[t,e]of T.ev||[])if(p<t&&q>=t){if(e==='latch'){bus.emit('weapon:cylinder',{id:cur.id,open:false});continue}if(e==='pump'){bus.emit('weapon:pump',{id:cur.id});continue}fill(e==='in1'?1:99);if(e==='in1')bus.emit('weapon:shell',{id:cur.id});vm.springs.kp.v+=.5;vm.springs.kz.v-=.12}
  if(act.kind==='cycle'&&p<.4&&q>=.4)eject();if(q<1)return;const k=act.kind;act=null;
  if(k==='open')startAct(buffer>0&&cur.mag>0?'close':'round',buffer>0&&cur.mag>0?ANIM[cur.id].close.dur:def().perRound);else if(k==='round')cur.mag<cur.magSize&&cur.reserve>0&&!act_stop?startAct('round',def().perRound):(startAct('close',ANIM[cur.id].close.dur),act_stop=false);}
 let act_stop=false;
 function eject(){const D=def();if(!D.casing)return;camera.matrixWorld.extractBasis(right,up,t2);vm.toWorld(vm.models[cur.id].eject,m);t1.copy(right).multiplyScalar(1.5+Math.random()*.9).addScaledVector(up,1.3+Math.random()*.8).addScaledVector(t2,.15+Math.random()*.5).add(ctx.player.vel);fx.casing(m,t1,D.casing)}
 function currentSpread(P){const D=def(),a=vm.aim,sk=P.ski?.active,sp=sk?P.ski.spreadK:Math.min(1,Math.hypot(P.vel.x,P.vel.z)/5);const air=P.grounded===false&&P.mode!=='lift'?1.6:0;return((D.hipSpread*(P.crouched?.72:1)+D.moveSpread*sp+air+bloom)*(1-a)+(D.adsSpread+bloom*.16+D.moveSpread*.22*sp+air)*a)*D2R}
 function shoot(P){const D=def();cur.mag--;cd=Math.max(cd,-.02)+D.rate;cyc=1;sinceShot=0;ctx.stats.shots=(ctx.stats.shots||0)+1;camera.getWorldPosition(o);camera.getWorldDirection(d);const sp=currentSpread(P),a=Math.random()*6.283,r=Math.sqrt(Math.random())*Math.tan(sp);camera.matrixWorld.extractBasis(right,up,t2);d.addScaledVector(right,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r).normalize();vm.toWorld(vm.models[cur.id].muzzle,m);
  const smoke=cur.id==='crossbow'&&ctx.city?.smokeBolt?.consume?.()===true;
  bus.emit('shot',{by:'player',pos:o.clone(),dir:d.clone(),loudness:D.loud,weapon:cur.id,suppressed:!!D.suppressed});W.lastShot=D.pellets?{...ball.pellets(D,o,d,m,(D.cone[0]+(D.cone[1]-D.cone[0])*vm.aim)*D2R),dir:d.clone()}:D.projectile?(ball[cur.id==='launcher'?'rocket':'bolt'](D,o,d,m,smoke),{dir:d.clone()}):{...ball.fire(D,o,d,m),dir:d.clone()};
  if(cur.id==='launcher'){fx.backblast(vm.toWorld(vm.models.launcher.rear,V.back||=V()).addScaledVector(d,-.25),d);ctx.cine?.shake?.(.45,.35)}
  fx.muzzle(m,d,{suppressed:D.suppressed,big:D.big||1,light:false});if(!D.suppressed){t1.copy(m).addScaledVector(d,.35).addScaledVector(up,.22);fx.light(t1,D.big?13:7,.06)}
  vm.kick();const R=D.recoil[Math.min(shotI,D.recoil.length-1-(shotI>=D.recoil.length?(shotI%4):0))],k=(P.crouched?.82:1)*(1-vm.aim*.12);rec[0]+=R[0]*D2R*k;rec[1]+=(R[1]+(Math.random()-.5)*.12)*D2R*k;shotI++;bloom=Math.min(D.hipSpread*1.6,bloom+D.bloom);if(D.casing&&!D.manual)eject();if(D.manual){if(cur.mag>0)startAct('cycle',D.cycle);else cur.rack=true}}
 function nextThrow(curK,dir=1){const i=THROW_ORDER.indexOf(curK);for(let step=1;step<THROW_ORDER.length;step++){const k=THROW_ORDER[(i+dir*step+THROW_ORDER.length*2)%THROW_ORDER.length];if(stock[k]>0)return k}return null}
 function setArcColor(r,g,b){arc.material.color.setRGB(r,g,b);ring.material.color.setRGB(r,g,b)}
 function startThrow(){if(!THROW_ORDER.some(k=>stock[k]>0)){ctx.ui.toast?.('Nothing left to throw','warn');return}if(!stock[kind])kind=THROW_ORDER.find(k=>stock[k]>0)||'grenade';cancel();W.aiming=false;setArcColor(1.7,1.25,.7);thr={t:0,k:0,swing:0,rel:false,done:false,cooking:false,cook:THROW.grenade.fuse,tickAt:0};ctx.audio.play?.(kind==='molotov'?'cloth':'grenade_pin')}
 function endThrow(){if(thr?.cooking)ctx.ui?.prompt?.(null);thr=null;arc.visible=ring.visible=false;setArcColor(1.7,1.25,.7)}
 function throwVel(out){camera.getWorldDirection(d);const T=THROW[kind];return out.copy(d).multiplyScalar(T.speed).add(t2.set(0,2.6,0)).addScaledVector(ctx.player.vel,.5)}
 function runThrow(dt,busy){const T=thr;T.t+=dt;if(!T.done)T.k=Math.min(1,T.k+dt/.2);const held=input.down('grenade');
  if(!T.rel&&!T.cooking&&(busy||input.pressed('reload')))return endThrow();
  if(!T.rel&&!T.cooking&&(input.wheel||input.pressed('nextWeapon'))){const dir=input.wheel?Math.sign(input.wheel):1,k=nextThrow(kind,dir);if(k){kind=k;T.t=.05;ctx.audio.play?.('weapon_switch')}}
  camera.getWorldPosition(o);camera.matrixWorld.extractBasis(right,up,t1);m.copy(o).addScaledVector(right,.16).addScaledVector(up,-.04).addScaledVector(t1,-.35);if(ctx.physics.raycast(o,t2.copy(m).sub(o),.5))m.copy(o);
  // Optional grenade cooking: tap RMB while holding [G] to pull the pin and cook the fuse.
  if(!T.rel&&kind==='grenade'&&!T.cooking&&T.t>.1&&input.pressed('aim')){
   T.cooking=true;T.cook=THROW.grenade.fuse;T.tickAt=T.cook-.5;
   ctx.audio.play?.('grenade_pin');bus.emit('grenade:cook',{fuse:T.cook})
  }
  if(T.cooking&&!T.done){
   T.cook-=dt;
   if(T.cook<=T.tickAt){T.tickAt-=T.cook<1.1?.25:.5;ctx.audio.play?.('torch_click',{volume:.45})}
   const hot=Math.max(0,Math.min(1,1-T.cook/THROW.grenade.fuse)),pulse=T.cook<1.2?(Math.sin(T.t*28)>0?1.35:.75):1;
   setArcColor((1.7+.6*hot)*pulse,(1.25-1.0*hot)*pulse,(.7-.55*hot)*pulse);
   if(!T.rel)ctx.ui?.prompt?.('Cooking grenade · '+Math.max(0,T.cook).toFixed(1)+'s');
   if(T.cook<=0){stock.grenade=Math.max(0,stock.grenade-1);endThrow();ball.explode(m.clone(),THROW.grenade.radius,THROW.grenade.dmg,'player');return}
  }
  if(!T.rel&&T.t>.24){const v=throwVel(V.tmp||=V()),r=ball.arc(m,v,arcPts);const p=ag.attributes.position;for(let i=0;i<28;i++){const q=arcPts[Math.min(i,r.n-1)];p.setXYZ(i,q.x,q.y,q.z)}p.needsUpdate=true;ag.setDrawRange(3,Math.max(0,r.n-3));arc.visible=true;ring.visible=!!r.hit;if(r.hit){ring.position.copy(r.hit.point).addScaledVector(r.hit.normal,.03);ring.quaternion.setFromUnitVectors(t1.set(0,0,1),r.hit.normal)}}
  if(!T.rel&&T.t>.2&&!held){T.rel=true;arc.visible=ring.visible=false;if(T.cooking)ctx.ui?.prompt?.(null);bus.emit('player:throw',{kind,pos:ctx.player.pos,cooked:T.cooking})}
  if(T.rel){T.swing=Math.min(1,T.swing+dt/.24);if(!T.done&&T.swing>.55){T.done=true;stock[kind]--;W.lastThrown=ball.throw(kind,m,throwVel(V.tmp||=V()),null,T.cooking?{fuse:Math.max(.08,T.cook)}:undefined);vm.springs.kz.v-=.3}if(T.done){T.k-=dt/.3;if(T.k<=0){endThrow();if(!stock[kind]){const k=nextThrow(kind,1);if(k)kind=k}}}}}
 function logic(dt,P){
  const D=def(),occupied=busyHands()||hidden||P.alive===false;
  // Intentional carry state survives binoculars, healing and vehicle changes.
  if(ctx.city&&!occupied&&!thr){
   if(input.pressed('holster')){
    W.holstered=!W.holstered;buffer=0;next=null;
    ctx.ui.toast?.(W.holstered?'Weapon stowed  ·  [0] Draw weapon':'Weapon drawn');
    ctx.audio.play?.('weapon_switch')
   }else if(W.holstered&&(input.wheel||input.pressed('nextWeapon')||input.pressed('aim')||input.pressed('fire')||input.pressed('grenade')||!ctx.city?.trespass?.asking&&SLOTS.some((_,i)=>input.pressed('slot'+(i+1)))))W.holstered=false
  }
  const busy=occupied||W.holstered;cd-=dt;cyc=Math.max(0,cyc-dt/(D.auto?Math.min(.085,D.rate*.9):.11));sinceShot+=dt;buffer-=dt;emptyT-=dt;bloom*=Math.exp(-dt*(sinceShot>.12?7:1.2));if(sinceShot>.28)shotI=0;
  // Mid-zipline one-hand shooting: click/hold LMB or RMB while zipping to draw a one-handed sidearm (left hand stays on trolley).
  if(P.mode==='zip'){
   if(input.pressed('fire')||input.down('fire')||input.down('aim')){P.zipGunT=1.6;P.zipGun=true}
   else if((P.zipGunT=(P.zipGunT||0)-dt)<=0)P.zipGun=false;
   if(P.zipGun&&!ONE_HAND.includes((next||cur).id)&&!thr){const side=ONE_HAND.find(W.owns);if(side)W.select(side)}
  }else if(P.zipGun){P.zipGun=false;P.zipGunT=0}
  // recoil is fed to the view over a few frames so it reads as a push, not a jump
  if(rec[0]||rec[1]){const k=1-Math.exp(-dt*38),p=rec[0]*k,y=rec[1]*k;rec[0]-=p;rec[1]-=y;P.addRecoil?.(p,y);if(Math.abs(rec[0])<1e-5)rec[0]=rec[1]=0}
  if(!busy){if(!ctx.city?.trespass?.asking)for(let i=0;i<SLOTS.length;i++)if(input.pressed('slot'+(i+1)))slotKey(i);if(!thr&&(input.wheel||input.pressed('nextWeapon'))){const i=slots.indexOf(next||cur),k=input.wheel?Math.sign(input.wheel):1;W.select(slots[(i+k+slots.length)%slots.length].id)}}
  if(cur.id==='crossbow'&&!busy&&!next&&input.pressed('smokeBolt')&&ctx.city?.smokeBolt?.toggle){
   buffer=0;ctx.city.smokeBolt.toggle()
  }else if(input.pressed('fire'))buffer=Math.max(buffer,.16);
  if(input.pressed('reload')&&!busy&&!thr)reload();if(input.pressed('grenade')&&!busy&&!thr&&!next)startThrow();
  if(input.pressed('suppressor')&&!busy&&!thr&&!next&&!act)W.toggleSuppressor();
  if(thr)runThrow(dt,busy);
  // draw / holster
  if(next){draw=Math.max(0,draw-dt/(D.drawT*.5));if(draw<=0){cur=next;next=null;last[SLOTS.findIndex(g=>g.includes(cur.id))]=cur.id;shotI=0;bloom=0;vm.select(cur.id)}}else if(!hidden&&!W.holstered&&draw<1)draw=Math.min(1,draw+dt/def().drawT);
  if(busy&&act&&act.kind!=='cycle')act=null;runAct(dt);
  const can=!busy&&!thr&&!next&&draw>=1,wantAim=input.down('aim')&&!busy&&!thr&&!next&&draw>.6&&!(act&&act.kind!=='cycle')&&P.mode!=='climb';if(wantAim&&!W.aiming){ctx.audio.play?.('aim_in');P.stopSprint?.()}if(!wantAim&&W.aiming)ctx.audio.play?.('aim_out');W.aiming=wantAim;W.zoom=wantAim?(D.scope?(vm.aim>.93?D.zoom:1.25):D.zoom):1;
  // scope sway; hold Sprint to hold breath
  const steady=D.scope&&vm.aim>.9&&input.down('sprint')&&breath>0;breath=Math.max(0,Math.min(1,breath+(steady?-dt/3.5:dt/5)));W.breath=breath;const amp=D.scope&&wantAim?vm.aim*(steady?.12:P.crouched?.5:1)*.0028:0;swayT+=dt;const nx=amp*(Math.sin(swayT*.9)+.45*Math.sin(swayT*2.1+1)),ny=amp*(Math.cos(swayT*.7)*.8+.35*Math.sin(swayT*2.7));if(P.pitch!==undefined&&(amp||sx||sy)){P.yaw+=nx-sx;P.pitch+=ny-sy}sx=nx;sy=ny;
  // trigger
  let trig=D.auto?input.down('fire')||buffer>0:buffer>0;
  if(guard.update(dt,can,trig,D.range)){trig=false;buffer=0}
  if(trig&&!busy&&!thr){if(P.sprinting)P.stopSprint?.();if(act&&D.byRound&&act.kind!=='cycle'&&cur.mag>0&&input.pressed('fire')){if(D.scope)act_stop=act.kind==='round'||act_stop;else{if(act.kind!=='close')startAct('close',ANIM[cur.id].close.dur);buffer=1}} // the shotgun drops what it is doing and fires
   if(act&&act.kind==='tac'&&cur.id!=='crossbow'&&cur.mag>0&&input.pressed('fire')&&act.t<act.dur*.13)act=null}
  if(can&&!act&&cd<=0){if(cur.rack&&D.manual&&(D.scope||cur.mag>0)){cur.rack=false;startAct('cycle',D.cycle)}else if(trig){if(cur.mag>0){buffer=0;shoot(P)}else if(emptyT<=0){buffer=0;emptyT=.35;bus.emit('weapon:empty',{id:cur.id});vm.springs.kp.v+=.25;if(cur.reserve>0)reload();else{const s=slots.find(s=>s.mag>0||s.reserve>0);if(s&&s!==cur)W.select(s.id)}}}else if(cur.id==='crossbow'&&cur.mag===0&&sinceShot>.45&&cur.reserve>0)reload()}
  W.spread=currentSpread(P)+(D.pellets?D.cone[0]*D2R*.8:0);sync()}
 // First frames: draw everything once, off-screen, so programs and textures exist before the first shot.
 function prewarm(){const f=ctx.renderer.info.render.frame;if(warm){if(f===warmF)return;warm=3}else{warm=1;warmF=f}const on=warm<3;vm.VM.vmHide.value=on?1:0;vm.root.visible=on;for(const k in vm.models){vm.models[k].root.visible=on;for(const p of Object.values(vm.models[k].parts))p.visible=true;for(const a of Object.values(vm.models[k].att||{}))a.visible=on}for(const k in vm.thr)vm.thr[k].root.visible=on;vm.flash.visible=on;ball.warm(on);arc.visible=ring.visible=on;arc.position.y=ring.position.y=on?-900:0;ring.frustumCulled=!on;if(on){fx.warm();scope.warm(true)}else{scope.warm(false);for(const s of all)refit(s.id);vm.select(cur.id)}}
 bus.on('interact',e=>{if(e.kind==='ammo'&&ammoAt!==ctx.time)W.addAmmo()});
 bus.on('player:land',e=>vm.land(e.speed||4));
 bus.on('ready',()=>{const c=new THREE.Color(0,0,0);scene.traverse(l=>{if(!l.isLight||!l.visible)return;if(l.isDirectionalLight)c.add(l.color.clone().multiplyScalar(l.intensity*.42/Math.PI));else if(l.isHemisphereLight)c.add(l.color.clone().lerp(l.groundColor,.4).multiplyScalar(l.intensity/Math.PI));else if(l.isAmbientLight)c.add(l.color.clone().multiplyScalar(l.intensity/Math.PI))});const L=Math.max(c.r,c.g,c.b);if(L<.45){c.r+=.45-L*.6;c.g+=.42-L*.6;c.b+=.4-L*.6}fx.setLit(c)});
 for(const s of all){att[s.id]=[];detached[s.id]=[]}const finds=W.finds=createFinds(ctx,W,ball);vm.select('pistol');return W}
