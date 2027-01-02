import {dashboard} from './instruments.js';
// Vehicles. The world lists them in markers.vehicles [{id,paint,pos,yaw,crew:{driver,gunner} (enemy ids)}] and gives world.road {pts,width}; without markers nothing here runs.
// Everything else is reached through ctx: no other folder is edited. The points where this wraps a method of another system are all in hook() and driver.js wrap().
import * as THREE from 'three';
import {CAR,HULL,RAM,STEP,TYRE,ENGINE,GLASS,BIKE,crashNoise} from './tune.js';import {PANE} from './windows.js';import {hatchLamps} from './hatch.js';import {drivenLamps} from './lada.js';import {militaryLamps} from './military.js';import {createLamps,carLamps,dusk,dim,TAIL} from './lamps.js';import {lensHit,sideOf,breakHead,named,working,headsOf,BOTH} from './headlights.js';import {bay,fresh,strain,run,patch,fixWheel,ignition,hum} from './engine.js';import {wheelName,wheelHit,puncture,leak,mend} from './tyres.js';import {Body,collide} from './body.js';import {buildCar} from './model.js';import {createSound} from './sound.js';import {createDriver} from './driver.js';import {armed,freshGun} from './mounted.js';import {createCrew} from './crew.js';import {createPassengers} from './passenger.js';
import {variants} from './transport.js';
import {driveProfile} from './profiles.js';
export * from './tune.js';
export function create(ctx){const{bus,physics,scene}=ctx,V=()=>new THREE.Vector3(),a=V(),b=V(),c=V(),d=V(),cars=[],sound=createSound(ctx),iq=new THREE.Quaternion();let acc=0,rays='',lastHit=null,lastWheel=-1,lastPane=-1,lastHead=0,lastAt=V(),weapon='',shotDmg=0,driver=null,crew=null,riders=null,hooked=false;
 const instruments=dashboard();
 const S={cars,acc:0,alpha:0,get mine(){return driver?.car||null},
  init(){hook();driver=S.driver=createDriver(ctx,S);crew=S.crew=createCrew(ctx,S);riders=createPassengers(ctx,S);
   for(const m of ctx.world.markers.vehicles||[])build(m)},
  // one more car while the game runs, or the same one again at another place
  adopt(m){let k=cars.find(c=>c.id===m.id);const add=!k;if(add)k=build(m);else{riders.clear(k,'reset');Object.assign(k.m,m)}place(k);if(add)driver.offer(k);return k},
  reset(){
   acc=0;riders?.reset();driver?.reset();crew?.reset();sound.hush(cars);
   // A live handoff resets the other cars from their saved states. The
   // patrol ride has no save record, so leave its pose and wear alone.
   for(const k of cars){
    if(!k.m.temporary){place(k);continue}
    k.running=k.body.ridden=k.body.in.hand=false;k.body.in.throttle=k.body.in.steer=0
   }
  },
  releaseTemporary(k){
   if(!k.m.temporary)return;
   if(driver?.car===k)driver.reset();
   riders?.clear(k,'reset');sound.hush([k])
  },
  // a companion in the other seat, see passenger.js
  canBoard:(k,actor,o)=>riders.canBoard(k,actor,o),board:(k,actor,o)=>riders.board(k,actor,o),alight:(k,o)=>riders.alight(k,o),passenger:k=>riders?.passenger(k)||null,riding:actor=>riders?.riding(actor)||null,
  // before the player and the soldiers of this frame
  update(dt){shotDmg=0;const wet=ctx.city?.weather?.wet||0;if(dt>0){crew.drive(dt);driver.control(dt);acc+=dt;let n=0;while(acc>=STEP&&n++<12){acc-=STEP;for(const k of cars){k.body.wet=wet;k.body.step(STEP)}for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)collide(cars[i].body,cars[j].body)}if(n>12)acc=0;S.alpha=acc/STEP;for(const k of cars){k.view.sync(k.body,S.alpha);shine(k);leak(k,dt);if(run(k,dt)&&driver.car===k)ctx.ui?.toast?.('The engine cuts out','warn');wear(k,dt);ram(k)}if(riders.list.length)riders.update(dt)}
   dim(ctx.city?.weather?.daylight);instruments(driver.car);sound.update(cars,driver.car,dt);driver.hud(dt)},
  damage(k,n,by='player'){if(k.wreck||!(n>0))return;k.health-=n/(k.body.profile?.armor||1);k.by=by;if(k.health<=0)blow(k)},
  // A hole in one tyre. The driver hears about it once per wheel.
  puncture(k,i,rate,by='player'){if(!puncture(k,i,rate))return false;const w=k.body.wheels[i];k.body.world(a.set(w.x,w.y,w.z),a);sound.burst(a);for(let n=0;n<7;n++)ctx.weapons.fx.P(a.x,a.y,a.z,(Math.random()-.5)*2,Math.random(),(Math.random()-.5)*2,.35+Math.random()*.4,.05,.28,.6,.58,.54,.3,0,Math.random()*4|0,-.05,2,0,0,.1);if(driver?.car===k)ctx.ui?.toast?.(wheelName(k,i)+' tyre punctured','warn');bus.emit('vehicle:tyre',{id:k.id,wheel:i,by,pos:a.clone()});return true},
  // garage work: everything mechanical, not the hull
  mendTyres(k){mend(k)},
  overhaul(k){mend(k);fresh(k);k.view.windows?.mend();k.blind=0;shine(k)},
  // one pane falls out; at: world point of the blow, or its middle
  smash(k,i,at,by='player'){const w=k.view.windows;if(k.wreck||!w?.break(i))return false;const v=w.panes[i],p=at?.clone()||k.view.root.localToWorld(V().set(...[0,1,2].map(j=>v.q.reduce((s,x)=>s+x[j]/4,0)))),R=Math.random;
   a.set(...v.n).applyQuaternion(k.view.root.quaternion);for(let n=0;n<26;n++)ctx.weapons.fx.P(p.x+(R()-.5)*.5,p.y+(R()-.5)*.35,p.z+(R()-.5)*.5,k.body.vel.x*.6+a.x*R()*1.6+(R()-.5)*1.4,R()*1.3,k.body.vel.z*.6+a.z*R()*1.6+(R()-.5)*1.4,.45+R()*.5,.012,.004,.72,.86,.9,.85,0,R()*4|0,9.5,.6,.02+R()*.02);
   sound.glass(p);ctx.ai.noise?.(p.clone(),16,'glass');bus.emit('vehicle:window',{id:k.id,pane:i,name:PANE[i],by,pos:p});return true},
  // headlights: mask 1 left, 2 right. Glass and a small noise; the shot itself is reported by the gun
  breakHead(k,mask,by='player'){if(k.wreck)return 0;const lost=breakHead(k,mask);if(!lost)return 0;
   for(const l of headsOf(k.lampSpec))if(sideOf(l)&lost){const p=k.view.root.localToWorld(V().set(l.x,l.y,l.z)),R=Math.random;a.set(0,0,l.dir).applyQuaternion(k.view.root.quaternion);
    for(let n=0;n<12;n++)ctx.weapons.fx.P(p.x,p.y,p.z,k.body.vel.x*.6+a.x*R()*1.8+(R()-.5)*1.3,R()*1.2,k.body.vel.z*.6+a.z*R()*1.8+(R()-.5)*1.3,.4+R()*.4,.01,.003,.8,.88,.9,.85,0,R()*4|0,9.5,.6,.015+R()*.015);
    sound.glass(p);ctx.ai.noise?.(p.clone(),10,'glass')}
   shine(k);if(driver?.car===k)ctx.ui?.toast?.(named(lost)+(k.blind===BOTH&&lost!==BOTH?' out · no light ahead':' out'),'warn');bus.emit('vehicle:headlight',{id:k.id,lost,blind:k.blind,by,pos:k.body.pos.clone()});return lost},
  strain(k,n,by='player'){const s=strain(k,n);if(!s)return;if(s==='dead')k.running=false;if(driver?.car===k)ctx.ui?.toast?.(s==='dead'?'Engine dead · get out and open the bonnet':s==='stall'?'The engine is failing':'Engine damaged','warn');bus.emit('vehicle:engine',{id:k.id,state:s,by})},
  // roadside work, offered by driver.js
  fixEngine(k){if(!patch(k))return false;ctx.ui?.toast?.('Engine patched up','good');bus.emit('vehicle:fixed',{id:k.id,part:'engine'});return true},
  fixWheel(k,i){const how=fixWheel(k,i);if(!how)return false;ctx.ui?.toast?.(how==='spare'?'Spare wheel fitted':'Tyre patched · it will hold','good');bus.emit('vehicle:fixed',{id:k.id,part:'wheel',wheel:i,how});return true},
  // run weapon code that is not part of the weapon system, with the vehicles in the way of its bullets
  fire(f){const was=rays;rays='lateUpdate';try{return f()}finally{rays=was}},
  horn(k,on){sound.horn(k,on)},
  // the key: engine off and on. hum: how far the vehicle is heard, in metres
  hum,ignition(k,on=!!k?.off){if(!k||!ignition(k,on))return false;bus.emit('vehicle:ignition',{id:k.id,on,pos:k.body.pos.clone(),speed:k.body.speed});return true},
  // head is what the headlights still give, lit the level of the switch
  // the lamps of one car: automatic after dark, or a blackout he chose. lit, brake and back (reverse gear) are 0..1, what can be seen from outside
  lights(k){const m=!!k&&!k.wreck&&(k===driver.car||k.running);return{mode:k?.dark?'blackout':'auto',lit:m&&!k.dark?dusk(ctx.city?.weather?.daylight):0,head:m&&!k.dark?dusk(ctx.city?.weather?.daylight)*working(k.blind):0,brake:m&&!k.dark&&braking(k)?1:0,back:m&&!k.dark&&reversing(k)?1:0}},
  blackout(k,on=!k.dark){if(!k||k.wreck||!!k.dark===on)return false;k.dark=on;bus.emit('vehicle:lights',{id:k.id,pos:k.body.pos.clone(),...S.lights(k)});return true},
  shove(k,j,at){k.body.impulse(j,at||a.set(0,0,0))},
  // ray against the tubs of the vehicles, for bullets
  raycast(o,dir,max){const l=dir.length()||1;let best=null,bt=max;for(const k of cars){const before=best;if(o.distanceToSquared(k.body.pos)>(max+4)**2)continue;const q=k.view.root;iq.copy(q.quaternion).invert();c.copy(o).sub(q.position).applyQuaternion(iq);const B=k.body.kit?.cabin||CAR.cabin;if(c.x>B[0]&&c.x<B[3]&&c.y>B[1]&&c.y<B[4]&&c.z>B[2]&&c.z<B[5])continue;d.copy(dir).divideScalar(l).applyQuaternion(iq);
    const wh=wheelHit(k.body,c,d,bt);if(wh){bt=wh.t;best={point:o.clone().addScaledVector(dir,bt/l),normal:V().set(...wh.n).applyQuaternion(q.quaternion),distance:bt,surface:'car',car:k,wheel:wh.i}}
    // glass before the cabin box: an intact pane takes the bullet, an empty frame lets it through
    const pane=k.wreck?null:k.view.windows?.cross(c,d);
    for(const [n0,x] of (k.body.kit?.box||CAR.box).entries()){if(n0&&pane)continue;let t0=0,t1=bt,ax=-1,sg=0;for(let i=0;i<3&&t0<=t1;i++){const p=c.getComponent(i),v=d.getComponent(i);if(Math.abs(v)<1e-7){if(p<x[i]||p>x[i+3])t0=1e9;continue}let u=(x[i]-p)/v,w=(x[i+3]-p)/v,s=-1;if(u>w){[u,w]=[w,u];s=1}if(u>t0){t0=u;ax=i;sg=s}t1=Math.min(t1,w)}
     if(ax<0||t0>t1||t0>=bt)continue;bt=t0;const n=V();n.setComponent(ax,sg);best={point:o.clone().addScaledVector(dir,t0/l),normal:n.applyQuaternion(q.quaternion),distance:t0,surface:'car',car:k}}
    if(pane&&!pane.broken&&pane.t<bt){bt=pane.t;best={point:o.clone().addScaledVector(dir,bt/l),normal:V().set(...pane.n).applyQuaternion(q.quaternion),distance:bt,surface:'car',car:k,pane:pane.i}}
    if(best!==before&&best.wheel===undefined&&best.pane===undefined&&!k.wreck&&k.blind!==BOTH){const s=lensHit(k.lampSpec,c,d,bt);if(s)best.head=sideOf(s)}}return best},
  inside(p,k,m=0){a.copy(p);k.body.local(a,b);const kit=k.body.kit,[x,z]=kit?.extents||[.9,2];return Math.abs(b.x)<x+m&&b.z>-(kit?z:1.95)-m&&b.z<z+m&&b.y>-1.2&&b.y<(kit?kit.roof-CAR.ride:1.6)?b:null}};
 const braking=k=>{const B=k.body;return B.in.hand&&k===driver.car&&!driver.post||B.in.throttle<0&&B.fwd>.6||B.in.throttle>0&&B.fwd<-.6};
 // in reverse: pulling back, or still rolling that way with the engine on and nothing pressed
 const reversing=k=>{const B=k.body,I=B.in;return !B.kit?.bike&&!k.off&&!B.dead&&!I.hand&&(I.throttle<0&&B.fwd<=.6||!I.throttle&&B.fwd<-.6)};
 function shine(k){const l=S.lights(k);k.lamps.set({blind:k.blind,head:l.lit,rear:Math.max(l.brake,l.lit*TAIL),back:l.back})}
 function build(m){const view=buildCar(ctx,m.paint,m.color,m.id,m.streetBody);scene.add(view.root);const spec=view.modernLights??(view.lada?drivenLamps():variants[m.paint]?.military?militaryLamps(m.paint):variants[m.paint]?.hatch?hatchLamps():carLamps(m.paint,variants[m.paint]));const k={id:m.id,m,view,body:new Body(physics,driveProfile(m.paint,view.style)),health:HULL.health,running:false,wreck:false,burning:false,smokeT:0,crashT:0,ram:new Map(),spin:0,by:'player',mount:armed(m.paint)?freshGun():null,dark:false,blind:0,lampSpec:spec,lamps:createLamps(spec,-CAR.ride)};view.root.add(k.lamps.mesh);cars.push(k);return k}
 function place(k){mend(k);fresh(k);if(k.mount){Object.assign(k.mount,freshGun());k.view.mount.rotation.set(0,0,0)}k.view.windows?.mend();const g=physics.groundAt(k.m.pos.x,k.m.pos.z,k.m.pos.y+2);a.copy(k.m.pos).setY((g?g.point.y:k.m.pos.y)+CAR.ride);k.body.dead=false;k.body.place(a,k.m.yaw);k.body.flips=0;Object.assign(k,{dark:false,blind:0,health:HULL.health,running:false,wreck:false,burning:false,smokeT:0,crashT:0});k.ram.clear();k.view.burn(false);k.view.sync(k.body,1);shine(k)}
 // ---- weapons see vehicles: only while weapon code runs, so that nobody walks on, or takes cover behind, a wall that drives away
 function hook(){if(hooked)return;hooked=true;const rc=physics.raycast,W=ctx.weapons;
  physics.raycast=(o,dir,max=500)=>{const h=rc.call(physics,o,dir,max);if(!rays||(dir.x===0&&dir.z===0))return h;const k=S.raycast(o,dir,h?h.distance:max);if(k){lastHit=k.car;lastWheel=k.wheel??-1;lastPane=k.pane??-1;lastHead=k.head||0;lastAt.copy(k.point)}return k||h};
  for(const n of['lateUpdate','enemyFire']){const f=W[n].bind(W);W[n]=(...x)=>{if(n==='enemyFire')crew?.aim(x);rays=n;try{return f(...x)}finally{rays='';if(n==='lateUpdate'&&x[0]>0)driver?.gun(x[0])}}}
  const fi=W.fx.impact;W.fx.impact=(p,n,s,k)=>{if(s!=='car')return fi(p,n,s,k);if(lastPane>=0)return;const P=W.fx.P,R=Math.random;for(let i=0;i<11;i++){const v=2+R()*5;P(p.x,p.y,p.z,n.x*v+(R()-.5)*v,n.y*v+(R()-.3)*v,n.z*v+(R()-.5)*v,.12+R()*.24,.004,.001,6,3.2,1.1,1,1,7,9,1.5,.03+R()*.05)}P(p.x,p.y,p.z,0,.2,0,.7,.05,.3,.5,.48,.45,.35,0,1,-.1,2)};
  bus.on('shot',e=>{const own=e.by==='player'&&driver.car;if(own&&own.view.windows&&e.pos&&e.dir){iq.copy(own.view.root.quaternion).invert();c.copy(e.pos).sub(own.view.root.position).applyQuaternion(iq);d.copy(e.dir).normalize().applyQuaternion(iq);const w=own.view.windows.cross(c,d,1e9,true);if(w)S.smash(own,w.i,b.copy(e.dir).normalize().multiplyScalar(w.t).add(e.pos).clone())}weapon=e.by==='player'?e.weapon:'';shotDmg=e.by==='player'?HULL.bullet[e.weapon]||0:0});
  bus.on('impact',e=>{if(e.surface==='car'&&lastHit){const foe=rays==='enemyFire',rubber=lastWheel>=0;if(lastPane>=0){S.smash(lastHit,lastPane,lastAt,foe?'enemy':'player');lastHit=null;lastPane=-1;return}if(lastHead){S.breakHead(lastHit,lastHead,foe?'enemy':'player');lastHead=0}if(rubber&&(!foe||Math.random()<TYRE.enemy))S.puncture(lastHit,lastWheel,TYRE.rate[weapon],foe?'enemy':'player');if(!rubber&&lastHit.body.local(lastAt,c).z<bay(lastHit.body.kit)&&(!foe||Math.random()<ENGINE.enemy))S.strain(lastHit,(foe?HULL.bullet.enemy:shotDmg||HULL.bullet.crossbow)/(ENGINE.hp*(lastHit.body.profile?.armor||1)),foe?'enemy':'player');S.damage(lastHit,(rubber?TYRE.hull:1)*(foe?HULL.bullet.enemy:shotDmg||HULL.bullet.crossbow)*(lastHit.burning?HULL.burnt:1)*(lastHit.custom?.bullbar?.62:1),foe?'enemy':'player')}lastHit=null});
  bus.on('explosion',({pos,radius=6,by})=>{for(const k of cars){const D=Math.max(0,k.body.pos.distanceTo(pos)-1.1),R=radius*1.15;if(D>R)continue;const q=1-D/R;a.copy(k.body.pos).sub(pos);a.y=Math.max(a.y,0)+.9;a.normalize().multiplyScalar(HULL.push*q*CAR.mass);b.set((Math.random()-.5)*1.2,-.1,(Math.random()-.5)*1.6);a.multiplyScalar(k.body.mk);k.body.impulse(a.clone(),b.clone(),.7);if(k.body.kit?.bike)driver.car===k?driver.thrown(k,BIKE.thrown):topple(k);if(!k.wreck)for(const [i,w] of k.body.wheels.entries())if(k.body.world(c.set(w.x,w.y,w.z),c).distanceTo(pos)<R*(1-TYRE.blast))S.puncture(k,i,3,by||'player');if(!k.wreck&&k.view.windows)for(const [i,v] of k.view.windows.panes.entries()){c.set(...v.q[0]).add(d.set(...v.q[2])).multiplyScalar(.5);if(k.body.world(c,c).distanceTo(pos)<radius*GLASS.blast)S.smash(k,i,null,by||'player')}if(!k.wreck&&k.blind!==BOTH)for(const l of headsOf(k.lampSpec))if(k.body.world(c.set(l.x,l.y,l.z),c).distanceTo(pos)<radius*GLASS.blast)S.breakHead(k,sideOf(l),by||'player');if(!k.wreck)S.damage(k,HULL.scale*q*(radius>7.5?HULL.rocket:1),by||'player')}});
  bus.on('reset',()=>{driver.offer();crew.mount()});bus.on('enemy:killed',({enemy})=>crew.killed(enemy))}
 function blow(k){if(k.wreck)return;k.wreck=true;k.off=false;k.health=0;k.burning=false;k.running=false;k.body.dead=true;const p=k.body.pos.clone();p.y+=.2;crew.blown(k);if(driver.car===k)driver.blown();k.view.burn(true);k.fire=9;a.set((Math.random()-.5)*2,7.5,(Math.random()-.5)*2).multiplyScalar(CAR.mass*k.body.mk*.7);k.body.impulse(a.clone(),b.set(.5*(Math.random()-.5),0,.6*(Math.random()-.5)).clone(),.8);ctx.weapons.explode(p,HULL.blast.r,HULL.blast.dmg,k.by);bus.emit('vehicle:destroyed',{id:k.id,pos:p,by:k.by})}
 // smoke, then fire, then the end; crash damage; tyre dust
 function wear(k,dt){const B=k.body,fx=ctx.weapons.fx,h=k.health/HULL.health;k.crashT-=dt;
  if(B.hitV>1.5){const v=B.hitV;if(k.crashT<=0){k.crashT=.25;if(v>GLASS.crash&&k.view.windows){const z=B.hitN.dot(B.B),x=B.hitN.dot(B.R);S.smash(k,Math.abs(z)>Math.abs(x)?z>0?0:2:x>0?3:1)}sound.thud(B.pos,v);const[v0,per]=HULL.crash;if(v>v0){const arm=k.custom?.bullbar?.55:1;if(B.hitN.dot(B.B)>.5)S.strain(k,(v-v0)*ENGINE.crash*arm,driver.car===k?'player':'enemy');S.damage(k,(v-v0)*per*arm,driver.car===k?'player':'enemy');driver.crash(k,v)}if(B.kit?.bike)driver.car===k?driver.thrown(k,v):v>BIKE.knock&&topple(k);if(v>3&&driver.car===k)ctx.cine?.shake?.(Math.min(.6,v*.045),.25);if(v>3){fx.impact(a.copy(B.pos).addScaledVector(B.hitN,-1).clone(),B.hitN.clone(),'car');ctx.ai.noise?.(B.pos.clone(),crashNoise(v),'crash')}}B.hitV=0}
  if(!k.wreck&&h<HULL.fire&&!k.burning){k.burning=true;ctx.weapons?.slicks?.spill?.(B.pos,B.B,{id:'car:'+k.id,length:6.5});if(driver.car===k)ctx.ui?.toast?.('Fire! Get out','warn')}
  if(k.burning){S.damage(k,HULL.burn*dt,k.by);if(k.wreck)return}
  B.world(a.set(0,.5,-1.15),a);if(k.wreck&&(k.fire-=dt)>0||k.burning){if(Math.random()<dt*30)fx.flame(b.copy(a).add(c.set((Math.random()-.5)*.7,-.1,(Math.random()-.5)*.6)),1.1,1)}
  // steam from a hurt engine, white and thin beside the dark hull smoke
  if(!k.wreck&&!k.burning&&k.engine<ENGINE.rough&&Math.random()<dt*(k.engine<ENGINE.stall?16:7)){B.world(b.set((Math.random()-.5)*.7,.42,bay(B.kit)-.25),b);fx.P(b.x,b.y,b.z,B.vel.x*.25,.7+Math.random()*.7,B.vel.z*.25,.9+Math.random()*.8,.12,.8,.78,.8,.82,.2,0,Math.random()*4|0,-.04,1.1,0,Math.random()-.5,.1)}
  if(h<HULL.smoke){k.smokeT-=dt;if(k.smokeT<=0){const hot=k.burning||k.wreck;k.smokeT=k.wreck&&k.fire<0?.5:hot?.09:.05+.35*h;fx.smoke(a,hot?.8:.45,hot?.07:.45);if(hot&&(!k.wreck||k.fire>0))ctx.weapons?.smoke?.deploy?.(a,{id:'veh:'+k.id,radius:4.8,dur:4.0,dense:false})}}
  // a bare rim on a hard road throws sparks
  for(const w of B.wheels)if(w.ground&&w.air<.05&&B.speed>5&&w.surface!=='dirt'&&w.surface!=='grass'&&Math.random()<dt*Math.min(30,B.speed*2))fx.P(w.p.x,w.p.y+.03,w.p.z,-B.vel.x*.3+(Math.random()-.5)*2,.6+Math.random()*1.6,-B.vel.z*.3+(Math.random()-.5)*2,.15+Math.random()*.2,.004,.001,6,3.2,1.1,1,1,7,9,1.5,.03);
  for(const w of B.wheels)if(w.ground){const loose=w.surface==='dirt'||w.surface==='grass',q=Math.min(1,w.slip*2.2)+(loose?Math.min(.35,B.speed*.014):0);if(q>.12&&Math.random()<dt*22*q){const z=loose?[.5,.42,.31]:[.62,.6,.57];fx.P(w.p.x,w.p.y+.1,w.p.z,-B.vel.x*.08+(Math.random()-.5),.3+Math.random()*.6,-B.vel.z*.08+(Math.random()-.5),1+Math.random(),.2,1+Math.random()*.7,...z,.22*Math.min(1,q+.3),0,Math.random()*4|0,-.05,1.4,0,Math.random()-.5,.12)}}}
 // a parked motorcycle falls over
 function topple(k){const B=k.body;if(B.down||k.wreck)return;B.down=1;B.wake();B.w.addScaledVector(B.B,(B.hitN.dot(B.R)>0?-1:1)*1.6)}
 // people in the way
 function ram(k){const v=k.body.speed;if(v<RAM.min)return;for(const[e,t]of k.ram)if(ctx.time-t>.8)k.ram.delete(e);const by=driver.car===k?'player':'enemy';
  for(const e of ctx.ai.enemies||[]){if(!e.alive||e.ride||k.ram.has(e)||e.pos.distanceToSquared(k.body.pos)>9||!S.inside(e.pos,k,.3))continue;k.ram.set(e,ctx.time);a.copy(k.body.vel).setY(0);const dir=a.clone().normalize();if(b.copy(e.pos).sub(k.body.pos).dot(dir)<-.2)continue;
   ctx.ai.damage(e,{amount:v*(v<RAM.kill?6:RAM.per)*(k.custom?.bullbar?1.45:1),part:'body',point:e.pos.clone().setY(e.pos.y+.9),dir,weapon:'vehicle',by});sound.thud(e.pos,4+v*.4);k.body.vel.multiplyScalar(k.body.kit?.bike?.8:.96);if(!e.alive)S.fling(e,c.copy(k.body.vel).multiplyScalar(.95).setY(RAM.lift+v*.07));else{const s=b.copy(e.pos).sub(k.body.pos).dot(k.body.R)>=0?1:-1,p=e.pos.clone().addScaledVector(k.body.R,s*1.1);if(ctx.ai.debug?.paths?.ok(p.x,p.y,p.z)){e.pos.x=p.x;e.pos.z=p.z}}}
  const P=ctx.player;if(driver.car!==k&&!driver.car&&P.alive&&!k.ram.has(P)&&S.inside(P.pos,k,.3)){k.ram.set(P,ctx.time);P.damage((v-RAM.min)*RAM.player,{from:k.body.pos.clone(),type:'vehicle'});P.vel.copy(k.body.vel).multiplyScalar(.7);P.vel.y=3.5;P._.move.motor.grounded=false}}
 // hand a velocity to a fresh ragdoll (it remembers speed as "previous position")
 S.fling=(e,v)=>{const r=e.actor?.rag;if(!r)return;for(let i=0;i<r.n;i++){r.q[i*3]-=v.x/60;r.q[i*3+1]-=v.y/60*(i<9?1:.75);r.q[i*3+2]-=v.z/60}};
 return S}
