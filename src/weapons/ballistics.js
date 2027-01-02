// Shots, projectiles, explosions, fire. All hits resolve here.
import * as THREE from 'three';
import {DEFS,THROW} from './defs.js';
import {struck} from './strike.js';
import {boltModel} from './models/crossbow.js';import {rocket} from './models/launcher.js';import {grenade,molotov,smoke} from './models/throwables.js';
import {createSmoke} from './smoke.js';
import {createFuelSlicks} from './fuel-slick.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
const PEN_GUNS=/^(ak|carbine|lmg)$/,PEN_MATS=/^(wood|glass|cloth|plaster)$/,PEN_THICK=.28,PEN_SCALE=.6;
export function createBallistics(ctx,vm,fx){
 const{bus,physics,scene}=ctx,W={};for(const k in vm.M)if(vm.M[k].isMaterial){const o=vm.M[k].clone();o.name='world-'+k;W[k]=o}
 const a=V(),b=V(),c=V(),d2=V(),q=new THREE.Quaternion(),NZ=V(0,0,-1);const gone=new Set(),pending=[],hurtT=new Map();
 const mk=f=>{const g=f();const r=g.root||g;r.visible=false;scene.add(r);r.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.renderOrder=0;m.castShadow=true}});return r};
 const smokeCloud=createSmoke(ctx,fx),slicks=createFuelSlicks(ctx,fx);
 const pools={bolt:[...Array(8)].map(()=>mk(()=>boltModel(W))),grenade:[...Array(4)].map(()=>mk(()=>grenade(W))),molotov:[...Array(3)].map(()=>mk(()=>molotov(W))),smoke:[...Array(3)].map(()=>mk(()=>smoke(W))),rocket:[...Array(2)].map(()=>mk(()=>rocket(W,true)))};const live=[],stuck=[],fires=[];
 const take=k=>{let o=pools[k].find(o=>!o.visible);if(!o){const i=stuck.findIndex(s=>s.o.userData.k===k);if(i>=0)o=stuck.splice(i,1)[0].o;else return pools[k][0]}o.userData.k=k;o.visible=true;return o};
 // --- explosive barrels: capsule test around the marker
 const barrel=(o,d,max)=>{let best=null;for(const x of ctx.world.markers?.explosives||[]){if(gone.has(x.id))continue;
   if(x.intersect){
    const distance=x.intersect(o,d,max);
    if(distance<Infinity&&(!best||distance<best.distance))best={x,distance};
    continue
   }
   a.set(x.pos.x-o.x,0,x.pos.z-o.z);const dh=Math.hypot(d.x,d.z);if(dh<1e-4)continue;const t=(a.x*d.x+a.z*d.z)/(dh*dh);if(t<0)continue;const px=o.x+d.x*t-x.pos.x,pz=o.z+d.z*t-x.pos.z,m=Math.hypot(px,pz);if(m>.40)continue;const s=t-Math.sqrt(.16-m*m)/dh,y=o.y+d.y*s-x.pos.y;if(y<-.1||y>1.1||s>max+.25||s<0)continue;if(!best||s<best.distance)best={x,distance:s}}return best};
 // Control boxes match world/interact.js and the two small units in world/shelter.js.
 // Clip by the closest solid, actor or explosive first. Shots at the siren and pole do nothing.
 const postBox=new THREE.Box3(V(-.25,1,-.53),V(.25,1.7,-.25)),wallBox=new THREE.Box3(V(-.17,1.1,-.08),V(.17,1.6,.08));
 const alarmRay=new THREE.Ray(),contact=V();
 function panel(o,d,max){
  let hit=null;
  for(const x of ctx.world.markers?.alarms||[]){
   if(ctx.world.alarmBroken?ctx.world.alarmBroken(x.id):ctx.ai.alarmDisabled?.(x.id))continue; // one with its wire cut can still be shot to pieces
   const wall=x.id==='alarmDuty'||x.id==='alarmControl',rot=-(x.yaw||0);
   alarmRay.origin.subVectors(o,x.pos).applyAxisAngle(UP,rot);
   alarmRay.direction.copy(d).applyAxisAngle(UP,rot);
   if(!alarmRay.intersectBox(wall?wallBox:postBox,contact))continue;
   const distance=alarmRay.origin.distanceTo(contact);
   if(distance<=max){max=distance;hit={panel:x,distance}}
  }
  return hit
 }
 function breakPanel(hit,o,d){
  const {id}=hit.panel,live=!ctx.ai.alarmDisabled?.(id),point=o.clone().addScaledVector(d,hit.distance);
  ctx.ai.disableAlarm(id);
  slashed(point,d,live);
  bus.emit('alarm:shot',{id,pos:point});
 }
 // sparks and noise of a control box coming apart; the city's own boxes listen for the impact
 function slashed(point,d,live=true){
  const normal=d.clone().negate();
  fx.impact(point,normal,'metal',1.6);
  bus.emit('impact',{point,normal,surface:'metal'});
  if(live)bus.emit('noise',{pos:point,radius:31,kind:'sparks'})
 }
 // The knife: same boxes, same end as a bullet, as loud.
 bus.on?.('player:strike',s=>{
  for(const x of ctx.world.markers?.alarms||[]){
   if(ctx.world.alarmBroken?.(x.id))continue;
   const wall=x.id==='alarmDuty'||x.id==='alarmControl',p=V(0,1.35,wall?0:-.27).applyAxisAngle(UP,x.yaw||0).add(x.pos);
   if(!struck(s,p)||!physics.lineOfSight(s.from,p))continue;
   const dir=p.clone().sub(s.from),distance=dir.length();
   s.hit=true;breakPanel({panel:x,distance},s.from,dir.normalize());return
  }
 });
 // --- player traps (player/traps.js registers them): {p, r, hit()}. A sphere test, so a mine lying on the wall itself still counts
 const traps=[],trap=(o,d,max)=>{let best=null;for(const t of traps){a.subVectors(t.p,o);const f=a.dot(d);if(f<=0||f>max+t.r)continue;if(a.lengthSq()-f*f<t.r*t.r&&(!best||f<best.distance))best={t,distance:Math.min(f,max)}}return best};
 const detonate=(x,by,delay=0,source)=>{if(gone.has(x.id))return;
  if(x.arm)return x.arm(by,source);
  gone.add(x.id);pending.push({t:delay,x,by})};
 const enemyAlive=()=>{const s=new Set();for(const e of ctx.ai.enemies||[])if(e.alive)s.add(e);return s};
 function hitEnemy(h,def,dir,amount,dist){const e=h.enemy;if(!e.alive)return;const before=e.health;const plate=e.armor||0,helm=e.helmet||0;const info={amount,part:h.part,point:h.point.clone(),dir:dir.clone(),weapon:def,by:'player'};ctx.ai.damage(e,info);if(info.shieldBlocked||plate>(e.armor||0)||helm>(e.helmet||0)){const normal=dir.clone().negate();fx.puffs(h.point,'metal',normal,1.5);bus.emit('impact',{point:h.point,normal,surface:'metal'})}else fx.flesh(h.point,dir);ctx.stats.hits=(ctx.stats.hits||0)+1;bus.emit('weapon:hit',{part:info.shieldBlocked?'shield':h.part,killed:!e.alive,distance:dist,amount:before-e.health});return true}
 // The vehicle damage listener needs 'car'. Tell audio when its separate
 // glass or tyre effect already owns the sound, including pane/wheel zero.
 function worldImpact(w){
  const hit={point:w.point,normal:w.normal,surface:w.surface};
  if(w.surface==='car'&&(w.pane>=0||w.wheel>=0))hit.vehicleDetail=true;
  bus.emit('impact',hit)
 }
 const B={gone,barrel,panel,slashed,live,fires,stuck,traps,smoke:smokeCloud,slicks,mats:W,mk,
  // One trigger pull of a shotgun: def.pellets rays in a cone (radians) around d. Damage is added up per enemy, so it counts as one hit
  pellets(def,o,d,m,cone){const bag={hits:new Map(),n:0,civ:false},pts=[],r=V().crossVectors(d,UP).normalize(),u=V().crossVectors(r,d),t0=Math.random()*6.283,n=def.pellets;
   for(let i=0;i<n;i++){const s=Math.sqrt((i+Math.random())/n)*Math.tan(cone),t=t0+i*2.4;pts.push(B.fire(def,o,d.clone().addScaledVector(r,Math.cos(t)*s).addScaledVector(u,Math.sin(t)*s).normalize(),m,bag).point)}
   let first=null;for(const[e,x]of bag.hits){x.h.part=Object.entries(x.parts).sort((a,b)=>b[1]-a[1])[0][0];hitEnemy(x.h,def.id,d,x.sum,x.D);const S=def.stagger;if(S&&e.alive&&x.D<S.range&&x.n>=2)e.stagger=Math.max(e.stagger||0,e.type==='heavy'?S.heavy:S.t);first||=x}
   return{points:pts,point:pts[0],enemy:first?.h.enemy,part:first?.h.part,distance:first?.D,damage:first?.sum||0,pellets:first?.n||0}},
  // Player hitscan. o: camera position, d: unit direction, m: visible muzzle position. bag: collects the hits of a pellet volley
  fire(def,o,d,m,bag){const minor=bag&&bag.n++%3>0;const w=physics.shot(o,d,def.range,def.dmg),wd=w?w.distance:def.range;let h=ctx.ai.raycast(o,d,wd);const br=barrel(o,d,wd),tr=trap(o,d,wd),civ=ctx.story?.raycastCivilian?.(o,d,wd);let D=wd;
   const box=panel(o,d,Math.min(wd,h?.distance??wd,br?.distance??wd,tr?.distance??wd,civ?.distance??wd));
   if(box){D=box.distance;h=null;breakPanel(box,o,d)}
   else if(civ&&civ.distance<=(h?h.distance:wd)&&civ.distance<=(tr?tr.distance:wd)&&civ.distance<=(br?br.distance:wd)){D=civ.distance;if(!bag?.civ)ctx.story.hurtCivilian?.(civ.civilian,'bullet');if(bag)bag.civ=true;b.copy(o).addScaledVector(d,D);fx.flesh(b,d);h=null}
   else if(tr&&tr.distance<=(h?h.distance:Infinity)&&tr.distance<=(br?br.distance:Infinity)){D=tr.distance;h=null;b.copy(o).addScaledVector(d,D);c.copy(d).negate();fx.impact(b,c,'metal');tr.t.hit()}
   else if(br&&br.distance<=(h?h.distance:Infinity)){D=Math.min(br.distance,wd);h=null;b.copy(o).addScaledVector(d,D);c.copy(d).negate();fx.impact(b,c,'metal');bus.emit('impact',{point:b.clone(),normal:c.clone(),surface:'metal'});detonate(br.x,'player',.05)}
   else if(h){D=h.distance;const[f0,f1,k]=def.falloff,t=Math.min(1,Math.max(0,(D-f0)/(f1-f0))),A=def.dmg*(1-(1-k)*t);if(!bag)hitEnemy(h,def.id,d,A,D);else{const x=bag.hits.get(h.enemy)||bag.hits.set(h.enemy,{h,D,sum:0,n:0,parts:{}}).get(h.enemy);x.sum+=A;x.n++;x.parts[h.part]=(x.parts[h.part]||0)+A}}
   else if(w){
    fx.impact(w.point,w.normal,w.surface,bag?.6:def.id==='carbine'?1.35:1);
    if(!minor)worldImpact(w);
    if(!def.suppressed||def.id!=='crossbow')slicks.ignite(w.point,1.3,'player');
    // Single-pass thin-cover penetration for rifles/carbines/LMG through thin wood, glass, cloth, or plaster (<= 0.28 m).
    if(!bag&&PEN_GUNS.test(def.id)&&PEN_MATS.test(w.surface)&&wd+PEN_THICK+.1<def.range){
     const pOut=w.point.clone().addScaledVector(d,PEN_THICK+.02);
     const rev=d.clone().negate();
     const exit=physics.raycast(pOut,rev,PEN_THICK+.01);
     if(exit){
      fx.puffs?.(exit.point,w.surface,d,1.1);
      const rem=def.range-wd-PEN_THICK-.02;
      const w2=physics.shot(pOut,d,rem,def.dmg*PEN_SCALE),d2max=w2?w2.distance:rem;
      const h2=ctx.ai.raycast(pOut,d,d2max);
      if(h2){
       const tot=wd+PEN_THICK+.02+h2.distance;
       const[f0,f1,k]=def.falloff,t=Math.min(1,Math.max(0,(tot-f0)/(f1-f0))),A=def.dmg*PEN_SCALE*(1-(1-k)*t);
       hitEnemy(h2,def.id,d,A,tot);h=h2;D=tot
      }else if(w2){
       fx.impact(w2.point,w2.normal,w2.surface,.7);D=wd+PEN_THICK+.02+d2max
      }
     }
    }
   }
   b.copy(o).addScaledVector(d,D);if(!def.suppressed&&!minor)fx.tracer(m,b,{speed:320,color:[6,3.8,1.6],len:4,width:.009});return{point:b.clone(),distance:D,enemy:h?.enemy,part:h?.part,surface:w?.surface}},
  // Launcher: leaves slowly, then the motor takes over
  rocket(def,o,d,m){const g=take('rocket');live.push({k:'rocket',o:g,def,p:o.clone().addScaledVector(d,.3),v:d.clone().multiplyScalar(24),off:m.clone().sub(o),t:0,trail:0})},
  // Crossbow bolt: flies from the eye line, converging from the visible bow. True to the bead for def.straight metres, then it falls
  bolt(def,o,d,m,smoke=false){const g=take('bolt');live.push({k:'bolt',smoke,o:g,def,p:o.clone().addScaledVector(d,.25),v:d.clone().multiplyScalar(def.projectile),off:m.clone().sub(o),t:0,trail:0,flown:.25})},
  throw(kind,o,v,m,opts){const g=take(kind),T=THROW[kind],fuse=Number.isFinite(opts?.fuse)?Math.max(.08,opts.fuse):T.fuse;live.push({k:kind,o:g,p:o.clone(),v:v.clone(),off:m?m.clone().sub(o):V(),t:0,fuse,w:V(-9-Math.random()*5,Math.random()*3,Math.random()*4),rest:0,by:'player',returned:!!opts?.returned,n:0});ctx.audio.play?.('throw');return live[live.length-1]},
  enemyFire(o,d,{damage=8,type='rifle',enemy}={}){d=c.copy(d).normalize().clone();const P=ctx.player,w=physics.shot(o,d,180,20);
   // Only the physical city drums intercept incoming rounds. Legacy
   // mission clusters keep their original player-only shot behaviour.
   const drum=ctx.city?.fuelDrums?.hit?.(o,d,w?.distance??180),wd=drum?.distance??w?.distance??180;
   const H=P.height||1.75,eye=P.eye();let hit=false;
   // closest approach between the shot and the player's body axis
   if(P.alive!==false){b.set(P.pos.x,P.pos.y+.25,P.pos.z);a.set(eye.x,Math.min(eye.y,P.pos.y+H-.12),eye.z);const u=d2.subVectors(a,b),r=V().subVectors(o,b),A1=u.dot(u),B1=u.dot(d),D1=u.dot(r),E1=d.dot(r),den=A1-B1*B1;let s=den>1e-5?(D1-B1*E1)/den:.5;s=Math.min(1,Math.max(0,s));let t=s*B1-E1;if(t>0){const px=o.x+d.x*t-(b.x+u.x*s),py=o.y+d.y*t-(b.y+u.y*s),pz=o.z+d.z*t-(b.z+u.z*s),m=Math.sqrt(px*px+py*py+pz*pz);
     if(t<wd+.2){if(m<.34){hit=true;P.damage(damage,{from:o.clone(),type:type||'bullet',enemy})}}}}
   const D=hit?Math.min(wd,o.distanceTo(eye)-.5):wd;b.copy(o).addScaledVector(d,D);const big=type==='sniper'?1.5:type==='lmg'?1.2:1;fx.tracer(o,b,{speed:type==='sniper'?340:210,len:type==='sniper'?11:6.5,width:.016*big,color:type==='sniper'?[9,4.2,1.6]:[7.5,3.2,.9]});
   fx.worldFlash(o,d,big);if(ctx.camera.position.distanceToSquared(o)<900)fx.light(d2.copy(o).addScaledVector(d,.4),16*big,.06);fx.muzzle(o,d,{light:false});
   if(!hit)trap(o,d,D)?.t.hit();
   if(!hit&&drum){
    drum.x.arm('enemy');fx.impact(o.clone().addScaledVector(d,D),d.clone().negate(),'metal')
   }else if(!hit&&w){fx.impact(w.point,w.normal,w.surface);worldImpact(w)}
   if(!hit){const t=d2.subVectors(eye,o).dot(d);if(t>1&&t<wd+1){d2.copy(o).addScaledVector(d,t);const n=d2.distanceTo(eye);if(n<2.6)bus.emit('nearmiss',{pos:d2.clone(),distance:n,from:o.clone()})}}
   bus.emit('shot',{by:'enemy',pos:o.clone(),dir:d.clone(),loudness:type==='pistol'?50:70,weapon:type,enemy});return hit},
  explode(pos,r=6,dmg=120,by){pos=pos.clone();const g=physics.raycast(a.copy(pos).setY(pos.y+.4),b.set(0,-1,0),3);by=(typeof by==='object'?by?.by:by)||(ctx.ai.ownBlast?'enemy':'player');fx.explosion(pos,r,g);slicks.ignite(pos,r*1.05,by);const was=by==='player'?enemyAlive():null;
   ctx.ai.explosion?.(pos.clone(),r,dmg);bus.emit('explosion',{pos:pos.clone(),radius:r,by});if(was){let k=0;for(const e of was)if(!e.alive)k++;if(k)bus.emit('weapon:hit',{part:'body',killed:true,count:k})}
   const P=ctx.player,e=P.eye(),D=Math.min(e.distanceTo(pos),P.pos.distanceTo(pos));if(P.alive!==false&&D<r*1.15&&(physics.lineOfSight(a.copy(pos).setY(pos.y+.5),e)||D<1.2)){const k=1-Math.max(0,D-1)/(r*1.15);P.damage(dmg*.62*Math.max(0,k),{from:pos.clone(),type:'explosion'})}
   for(const x of ctx.world.markers?.explosives||[]){if(gone.has(x.id))continue;const D=x.pos.distanceTo(pos);if(D<r*1.1)detonate(x,by,.10+D*.045+Math.random()*.08,pos)}},
  ignite(pos,normal){const g=normal.y>.4?{point:pos}:physics.raycast(a.copy(pos).addScaledVector(normal,.25),b.set(0,-1,0),12);const p=(g?g.point:pos).clone();slicks.ignite(p,THROW.molotov.radius+1.2,'player');if(fires.length>=5)fires.shift();fx.splash(pos);const f={p,t:0,dur:8.5,tick:0,pts:[],r:THROW.molotov.radius};for(let i=0;i<16;i++){const A=i*2.4,R=Math.sqrt(i/16)*f.r;a.set(p.x+Math.cos(A)*R,p.y+.7,p.z+Math.sin(A)*R);const h=physics.raycast(a,b.set(0,-1,0),2.4);if(h&&h.surface!=='water'&&physics.lineOfSight(d2.copy(p).setY(p.y+.6),a))f.pts.push(h.point)}if(!f.pts.length)f.pts.push(p.clone());fires.push(f);const h=physics.raycast(a.copy(p).setY(p.y+.4),b.set(0,-1,0),2);if(h)fx.decal(h.point,h.normal,6,f.r*1.7,null,.75);
   bus.emit('noise',{pos:p.clone(),radius:18,kind:'fire'});ctx.audio.playAt?.('impact_glass',p,{volume:1.3})},
  burn(f,dt){f.t+=dt;const k=f.t>f.dur-1.6?Math.max(0,(f.dur-f.t)/1.6):Math.min(1,f.t*4+.3);let r=dt*85*k;while(r>0){if(Math.random()<r){const p=f.pts[(Math.random()*f.pts.length)|0];a.set(p.x+(Math.random()-.5)*.8,p.y+.06,p.z+(Math.random()-.5)*.8);fx.flame(a,1.9*k+.5,1)}r-=1}if(Math.random()<dt*3.5*k){a.copy(f.p).setY(f.p.y+1.1);fx.smoke(a,.7,.10)}
   f.tick-=dt;if(f.tick<=0){f.tick=.33;const T=THROW.molotov;for(const e of ctx.ai.enemies||[])if(e.alive&&Math.abs(e.pos.y-f.p.y)<1.6&&Math.hypot(e.pos.x-f.p.x,e.pos.z-f.p.z)<f.r+.3){ctx.ai.damage(e,{amount:T.dmg,part:'body',point:e.pos.clone().setY(e.pos.y+.8),dir:V(0,1,0),weapon:'molotov',by:'player'});bus.emit('weapon:hit',{part:'body',killed:!e.alive})}
    const P=ctx.player;if(P.alive!==false&&Math.abs(P.pos.y-f.p.y)<1.4&&Math.hypot(P.pos.x-f.p.x,P.pos.z-f.p.z)<f.r)P.damage(6,{from:f.p.clone(),type:'fire'});for(const x of ctx.world.markers?.explosives||[])if(!gone.has(x.id)&&Math.hypot(x.pos.x-f.p.x,x.pos.z-f.p.z)<f.r+.2&&f.t>.8)detonate(x,'player',.1,f.p)}return f.t<f.dur},
  // trajectory preview sampler shared with the throw aim arc
  arc(o,v,out,n=26,dt=.055){const p=a.copy(o),u=d2.copy(v);let k=0,hit=null;for(;k<n;k++){out[k].copy(p);c.copy(u).multiplyScalar(dt);const l=c.length(),h=physics.raycast(p,c,l);if(h){hit=h;out[k+1<out.length?k+1:k].copy(h.point);k++;break}p.add(c);u.y-=12*dt}return{n:Math.min(k+1,out.length),hit}},
  update(dt){if(dt<=0)return;
   for(let i=pending.length-1;i>=0;i--){const x=pending[i];if((x.t-=dt)<=0){pending.splice(i,1);ctx.world.removeExplosive?.(x.x.id);B.explode(a.copy(x.x.pos).setY(x.x.pos.y+.4).clone(),6.5,150,x.by)}}
   for(let i=live.length-1;i>=0;i--){const o=live[i];o.t+=dt;const dead=o.k==='bolt'?flyBolt(o,dt):o.k==='rocket'?flyRocket(o,dt):toss(o,dt);if(dead)live.splice(i,1)}
   const P=ctx.player,canReclaim=P?.alive!==false&&ctx.weapons?.owns?.('crossbow')&&ctx.weapons?.room?.('crossbow')>0;
   for(let i=stuck.length-1;i>=0;i--){const s=stuck[i];if(s.e){if(!s.e.actor?.root?.parent){s.o.visible=false;stuck.splice(i,1);continue}}
    if((s.t+=dt)>40){s.o.visible=false;stuck.splice(i,1);continue}
    if(canReclaim&&s.t>.25&&s.o.userData.k==='bolt'){const p=s.o.position;if(Math.hypot(p.x-P.pos.x,p.z-P.pos.z)<1.65&&Math.abs(p.y-(P.pos.y+.9))<1.65&&ctx.weapons.take('crossbow',1)>0){s.o.visible=false;stuck.splice(i,1);ctx.audio?.play?.('cloth');ctx.ui?.toast?.('+1 crossbow bolt','info');bus.emit('pickup',{kind:'bolt_reclaim',id:'wall',got:{crossbow:1},pos:P.pos.clone()})}}}
   smokeCloud.update(dt);slicks.update(dt);
   let F=null,best=1e9;for(let i=fires.length-1;i>=0;i--){if(!B.burn(fires[i],dt)){fires.splice(i,1);continue}const D=fires[i].p.distanceToSquared(ctx.camera.position);if(D<best){best=D;F=fires[i]}}if(F)fx.setFire(a.copy(F.p).setY(F.p.y+.8),32*Math.min(1,F.t*3,(F.dur-F.t)/1.5));else fx.setFire(null,0)},
  reset(){for(const k in pools)for(const o of pools[k])o.visible=false;live.length=stuck.length=fires.length=pending.length=0;gone.clear();smokeCloud.reset();slicks.reset()},
  warm(on){for(const k in pools){const o=pools[k][0];o.visible=on;if(on)o.position.set(0,-900,0)}}};
 function place(o,k){const f=Math.max(0,1-o.t*4.5);o.o.position.copy(o.p).addScaledVector(o.off,f)}
 function flyRocket(o,dt){const T=o.def,s=Math.min(T.projectile,24+o.t*190),n=Math.max(1,Math.ceil(s*dt/2)),h=dt/n,boom=(p,dir,k)=>{o.o.visible=false;B.explode(p.clone().addScaledVector(dir,-k),T.radius,T.dmg,'player');return true};
  o.v.y-=1.6*dt;const dir=o.v.clone().normalize();o.v.copy(dir).multiplyScalar(s);for(let i=0;i<n;i++){const l=s*h,w=physics.raycast(o.p,dir,l),m=w?w.distance:l,x=[w,ctx.ai.raycast(o.p,dir,m),barrel(o.p,dir,m),panel(o.p,dir,m),trap(o.p,dir,m),ctx.story?.raycastCivilian?.(o.p,dir,m)].filter(Boolean).sort((a,b)=>a.distance-b.distance)[0];
   if(x){if(x.panel)breakPanel(x,o.p,dir);if(x.enemy)ctx.stats.hits=(ctx.stats.hits||0)+1;d2.copy(o.p).addScaledVector(dir,x.distance);return boom(d2,dir,.3)}
   o.p.addScaledVector(dir,l);o.trail+=l;if(o.trail>.5){o.trail%=.5;a.copy(o.p).addScaledVector(o.off,Math.max(0,1-o.t*4.5)).addScaledVector(dir,-.3);fx.trail(a,o.v)}}
  q.setFromUnitVectors(NZ,dir);o.o.quaternion.copy(q);place(o);if(o.p.y<-60){o.o.visible=false;return true}if(o.t>5)return boom(o.p,dir,0)}
 function flyBolt(o,dt){const n=Math.max(1,Math.ceil(o.v.length()*dt/3)),h=dt/n;for(let i=0;i<n;i++){if(o.flown>=o.def.straight)o.v.y-=7*h;const l=o.v.length()*h,dir=c.copy(o.v).normalize().clone(),w=o.smoke?physics.raycast(o.p,dir,l):physics.shot(o.p,dir,l),e=ctx.ai.raycast(o.p,dir,w?w.distance:l),br=barrel(o.p,dir,w?w.distance:l),tr=trap(o.p,dir,w?w.distance:l),civ=ctx.story?.raycastCivilian?.(o.p,dir,w?w.distance:l);q.setFromUnitVectors(NZ,dir);
   const box=panel(o.p,dir,Math.min(w?.distance??l,e?.distance??l,br?.distance??l,tr?.distance??l,civ?.distance??l));
   // Blunt impact stops on the first surface, never invokes destructive shot callbacks.
   o.flown+=l;
   if(o.smoke){
    const distance=Math.min(w?.distance??Infinity,e?.distance??Infinity,br?.distance??Infinity,tr?.distance??Infinity,civ?.distance??Infinity,box?.distance??Infinity);
    if(distance<=l){ctx.city.smokeBolt.impact(o.p.clone().addScaledVector(dir,Math.max(0,distance-.02)));o.o.visible=false;return true}
    o.p.addScaledVector(dir,l);continue
   }
   if(box){breakPanel(box,o.p,dir);o.o.visible=false;return true}
   if(civ&&civ.distance<=Math.min(e?.distance??l,br?.distance??l,tr?.distance??l)){ctx.story.hurtCivilian?.(civ.civilian,'bolt');o.o.visible=false;return true}if(tr&&(!e||tr.distance<e.distance)&&(!br||tr.distance<br.distance)){tr.t.hit();o.o.visible=false;return true}if(br&&(!e||br.distance<e.distance)){detonate(br.x,'player',.05);o.o.visible=false;return true}
   if(e){if(e.enemy)e.enemy.boltLoot=Math.min(2,(e.enemy.boltLoot||0)+1);hitEnemy(e,o.def.id,dir,o.def.dmg,o.p.distanceTo(ctx.camera.position));o.o.visible=false;return true}
   if(w){o.o.position.copy(w.point).addScaledVector(dir,-.27);o.o.quaternion.copy(q);fx.impact(w.point,w.normal,w.surface,.5);worldImpact(w);bus.emit('noise',{pos:w.point.clone(),radius:5,kind:'impact'});if(w.surface==='metal'||w.surface==='car'||w.surface==='glass'||w.surface==='water')o.o.visible=false;else{stuck.push({o:o.o,t:0});ctx.audio.playAt?.('impact_bolt',w.point)}return true}
   o.p.addScaledVector(dir,l)}
  o.o.quaternion.copy(q);place(o);if(o.t>4||o.p.y<-60){o.o.visible=false;return true}}
 function toss(o,dt){const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n,R=.045;for(let i=0;i<n;i++){if(o.rest<1){o.v.y-=12*h;const l=o.v.length()*h;if(l>1e-6){const dir=c.copy(o.v).normalize().clone(),w=physics.shot(o.p,dir,l+R);let e=null;if(o.k==='molotov'||o.n===0)e=ctx.ai.raycast(o.p,dir,(w?w.distance:l)+R);
     if(o.k==='molotov'&&(e||w)){const p=e?e.point:w.point;o.o.visible=false;B.ignite(p,e?UP:w.normal);return true}
     if(e&&o.n===0){o.n++;o.v.multiplyScalar(-.15);o.v.y=1}
     else if(w){const v=o.v.dot(w.normal);o.p.addScaledVector(dir,Math.max(0,w.distance-R));o.v.addScaledVector(w.normal,-v*1.42).multiplyScalar(w.surface==='grass'||w.surface==='dirt'?.62:.74);o.w.multiplyScalar(.7);if(-v>.8){o.n++;ctx.audio.playAt?.('grenade_bounce',o.p,{volume:Math.min(1,-v/8)});bus.emit('noise',{pos:o.p.clone(),radius:7,kind:'grenade'})}else if(w.normal.y>.75&&o.v.lengthSq()<.35){o.rest=1;o.v.set(0,0,0)}}
     else o.p.addScaledVector(dir,l)}}}
  if(!o.rest){const w=o.w.length();q.setFromAxisAngle(a.copy(o.w).divideScalar(w||1),w*dt);o.o.quaternion.premultiply(q)}place(o);
  if(o.k==='molotov'&&Math.random()<dt*40)fx.flame(a.copy(o.o.position).setY(o.o.position.y+.1),.55,.4);if(o.k==='grenade'&&o.t>=o.fuse){o.o.visible=false;const T=THROW.grenade;B.explode(o.p,T.radius,T.dmg,'player');return true}if(o.k==='smoke'&&o.t>=o.fuse){o.o.visible=false;const T=THROW.smoke;smokeCloud.deploy(o.p,{radius:T.radius,dur:T.dur,dense:true});return true}if(o.t>9||o.p.y<-60){o.o.visible=false;return true}}
 return B}
