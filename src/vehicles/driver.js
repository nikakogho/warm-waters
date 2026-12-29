// The player at the wheel: getting in and out, controls, first-person view, hands, pistol, small dashboard.
import * as THREE from 'three';
import {CAR,HULL,ENGINE,THEFT} from './tune.js';import {WHERE,face} from './tyres.js';
const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=x=>{x%=TAU;return x>Math.PI?x-TAU:x<-Math.PI?x+TAU:x},damp=(k,dt)=>1-Math.exp(-k*dt);
const ONE=['pistol','smg']; // guns for one hand
export function createDriver(ctx,S){const{input,bus,camera}=ctx,P=ctx.player,V=()=>new THREE.Vector3(),a=V(),b=V(),q=new THREE.Quaternion(),q1=new THREE.Quaternion(),tilt=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),UP=new THREE.Vector3(0,1,0),ID=new THREE.Quaternion(),m4=new THREE.Matrix4();
 let car=null,yaw0=0,gun=0,out=false,seat={x:0,y:0,z:0},before='pistol',tipT=0,settle=0,idle=0,exitCd=0,kph=-1,hp=-1;
 const el=document.createElement('div');el.style.cssText='position:fixed;left:50%;bottom:4.2vh;transform:translateX(-50%);display:none;text-align:center;color:#f3e9d2;font:600 30px/1 "Warm Sans",sans-serif;text-shadow:0 1px 4px #000a;pointer-events:none;z-index:3';el.innerHTML='<span></span><small style="font-size:13px;opacity:.8"> km/h</small><div style="width:150px;height:5px;margin:7px auto 0;background:#0007;border-radius:3px"><i style="display:block;height:5px;border-radius:3px;background:#d9a441;transform-origin:0 0"></i></div>';document.body.append(el);const dot=document.createElement('div');dot.style.cssText='position:fixed;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#fff;box-shadow:0 0 3px #000;display:none;pointer-events:none;z-index:3';document.body.append(dot); // the ordinary reticle only shows on foot
 const num=el.querySelector('span'),bar=el.querySelector('i');
 wrap_();
 // while driving, the walking parts of the player rest; on foot every wrapper is a plain pass-through (plus "do not stand inside a vehicle")
 function wrap_(){const _=P._;if(!_)return;const mv=_.move.update,dmg=P.damage,hd=_.hands.update,busy=Object.getOwnPropertyDescriptor(P,'handsBusy').get;_.move.update=dt=>{if(car)return ride(dt);mv.call(_.move,dt);push()};_.hands.update=dt=>car?hands(dt):hd.call(_.hands,dt);
  for(const n of['interact','gadgets','traps','combat']){const f=_[n].update;_[n].update=dt=>{if(!car)f.call(_[n],dt);else if(n==='interact')wheelPrompt(dt)}}
  P.damage=(n,i)=>dmg(car&&i?.enemy?n*HULL.cover:n,i); // the tub takes part of what is shot at him
  Object.defineProperty(P,'handsBusy',{configurable:true,enumerable:true,get(){return car?!out||!P.alive:busy.call(P)}})}
 function push(){if(P.mode!=='walk')return;for(const k of S.cars){const l=S.inside(P.pos,k,.32);if(!l||P.pos.y>k.body.pos.y+.9)continue;const [w,h]=k.body.kit?.extents||[.9,2],dx=w+.32-Math.abs(l.x),dz=h+.32-Math.abs(l.z);if(dx<dz)a.copy(k.body.R).multiplyScalar(Math.sign(l.x)*dx);else a.copy(k.body.B).multiplyScalar(Math.sign(l.z)*dz);P.pos.x+=a.x;P.pos.z+=a.z;P._.move.motor.resolve(P.pos,P.height,false)}}
 const free=k=>!k.wreck&&!k.burning&&!(k.crew?.driver?.alive&&k.crew.driver.ride)&&!(k.crew?.gunner?.alive&&k.crew.gunner.ride)&&k.body.U.y>.5&&k.body.speed<4;
 // after the mission reset, which drops every added interactable. The point follows the vehicle.
 const name=k=>k.m.label||k.body.kit?.label;
 function offer(one){for(const k of one?[one]:S.cars){k.door=k.door||V();P.addInteractable?.({kind:'vehicle',id:k.id,pos:k.door,radius:2.5,once:false,text:'Drive',enabled(){if(car||P.carrying||!free(k))return false;const t=S.theft?.(k);this.text=(t?'Steal ':'Drive ')+(name(k)||'')+(t?.cost?' · reputation -'+t.cost:'');this.text=this.text.trim();return true},onUse:()=>enter(k)});
   // a soldier at the wheel of a slow or standing car: out he comes
   const crewed=()=>k.crew?.driver?.alive&&k.crew.driver.ride;
   P.addInteractable?.({kind:'vehicle',id:'pull:'+k.id,pos:k.door,radius:2.4,once:false,hold:THEFT.crew,text:'Pull the driver out',enabled:()=>!!crewed()&&!car&&!P.carrying&&P.mode==='walk'&&!k.wreck&&k.body.speed<THEFT.crewSpeed,onUse:()=>S.crew.pulled(k)});
   // roadside repairs: at the bonnet, and beside each wheel that has gone down
   const still=()=>!car&&!P.carrying&&free(k)&&k.body.speed<.6;k.nose=k.nose||V();k.sides=k.sides||k.body.wheels.map(V);
   P.addInteractable?.({kind:'engine',id:k.id,pos:k.nose,radius:1.9,once:false,hold:ENGINE.work,text:'Patch the engine',enabled:()=>k.engine<ENGINE.rough&&still(),onUse:()=>S.fixEngine(k)});
   k.body.wheels.forEach((w,i)=>P.addInteractable?.({kind:'wheel',id:k.id+i,pos:k.sides[i],radius:1.5,once:false,hold:ENGINE.work,text:'Fix the '+WHERE[i].toLowerCase()+' tyre',enabled:()=>(w.leak>0||w.air<.5)&&still(),onUse:()=>S.fixWheel(k,i)}))}}
 function enter(k){if(car||!free(k)||P.mode!=='walk'||P.carrying)return false;car=k;k.running=true;k.by='player';k.body.wake();P.mode='drive';P.sliding=P.sprinting=false;P.vel.copy(k.body.vel);P.stepOffset=0;yaw0=viewYaw();const rel=wrap(P.yaw-yaw0);if(Math.abs(rel)>1.2)P.yaw=yaw0+Math.sign(rel)*1.2;before=ctx.weapons.current?.id||'pistol';out=false;gun=0;idle=0;exitCd=.35;tipT=7;settle=.9;seat.x=seat.y=seat.z=0;ctx.weapons.setHidden(true);P._.hands.root.visible=true;bus.emit('vehicle:enter',{id:k.id});return true}
 const free1=p=>{for(const k of S.cars)if(S.inside(p,k,.3))return false;return true};
 // nearest standable place with nothing between it and the seat: driver's side first
 function spot(k){const B=k.body,M=P._.move.motor;const offset=B.kit?.eye[2]??.2;k.body.world(a.set(0,1.0,offset),a);const from=a.clone();for(const s of[1.35,1.8,2.4,3.2])for(const[x,z]of[[-s,offset],[s,offset],[-s,1.4],[s,1.4],[-s,-1.2],[s,-1.2],[0,1.7+s],[0,-1.7-s]]){b.copy(B.R).multiplyScalar(x).addScaledVector(B.B,z).add(B.pos);b.y=B.pos.y;const g=M.down(b.x,b.y+1.3,b.z,4.5);if(!g||Math.abs(g.face.normal.y)<.75)continue;const p=new THREE.Vector3(b.x,g.point.y+.02,b.z);if(!M.fits(p,1.78,.04)||!M.headroom(p,1.78)||!free1(p))continue;if(!ctx.physics.lineOfSight(from,a.set(p.x,p.y+1.1,p.z)))continue;return p}return null}
 function leave({force=false}={}){if(!car)return true;const k=car,v=k.body.speed,p=spot(k);if(!p&&!force){ctx.ui?.toast?.('No room to get out','warn');return false}
  const vel=k.body.vel.clone(),yaw=P.yaw;end();if(p)P._.move.teleport(p);else P._.move.teleport(k.body.pos.clone().setY(k.body.pos.y+1.2));P.yaw=yaw;P.vel.copy(vel).multiplyScalar(.5).setY(0);if(v>7)P.damage((v-7)*3.2,{type:'fall',from:P.pos.clone()});bus.emit('vehicle:leave',{id:k.id,speed:v});return true}
 function end(){const k=car;car=null;k.running=false;k.body.in.throttle=k.body.in.steer=0;k.body.in.hand=false;P.mode='walk';P.cam=null;P.crouched=false;P.height=1.78;P._.hands.arms.left.visible=P._.hands.arms.right.visible=true;P._.hands.reset();if(before!==ctx.weapons.current?.id)ctx.weapons.select(before);el.style.display='none'}
 const viewYaw=()=>{b.set(0,0,1).applyQuaternion(car.view.root.quaternion);return Math.atan2(b.x,b.z)};
 // follow the seat: look direction turns with the vehicle, most of its pitch and roll reaches the eyes
 function ride(dt){const k=car,R=k.view.root;if(k.body.U.y<-.2&&k.body.speed<3&&!k.body.flipT)k.body.wake();const y=viewYaw();P.yaw+=wrap(y-yaw0);yaw0=y;let rel=cl(wrap(P.yaw-y),-2.7,2.7);
  gun=input.pressed('fire')||input.down('fire')||input.down('aim')?1.6:gun-dt;const w=ctx.weapons,want=gun>0&&!P.blocked;if(want!==out){out=want;w.setHidden(!want)}if(!ONE.includes(w.current?.id)&&!w.throwing)w.select('pistol');if(w.reloading)gun=Math.max(gun,.3);
  // eyes drift back to the road when the mouse rests
  idle=input.dx||input.dy||out?0:idle+dt;if(idle>1.6&&k.body.fwd>4){rel*=Math.exp(-1.8*dt);P.pitch+=(-.06-P.pitch)*damp(1.2,dt)}if((settle-=dt)>0&&!out){const f=Math.exp(-5*dt);rel*=f;P.pitch+=(-.08-P.pitch)*(1-f)}P.yaw=y+rel;
  // lean: out over the door to shoot sideways, up over the hood to shoot forward
  const side=cl(rel/1.1,-1,1),t=out?damp(9,dt):damp(6,dt);seat.x+=((out?(side>0?-.34*side:-.24*side):-cl(k.body.steer*k.body.fwd*.012,-.07,.07))-seat.x)*t;seat.y+=((out?.10+.06*Math.abs(side):0)-seat.y)*t;seat.z+=((out?-.10*(1-Math.abs(side)):0)-seat.z)*t;
  const eye=k.body.kit?.eye||CAR.eye;a.set(eye[0]+seat.x,eye[1]+seat.y,eye[2]+seat.z).applyQuaternion(R.quaternion).add(R.position);
  q1.setFromAxisAngle(UP,-y);tilt.copy(R.quaternion).multiply(q1);q.copy(ID).slerp(tilt,.8);q1.setFromEuler(e.set(cl(P.pitch,-1.3,1.2),P.yaw,0));q.multiply(q1);e.setFromQuaternion(q);const c=P.cam||(P.cam={pos:V(),pitch:0,yaw:0,roll:0});c.pos.copy(a);c.pitch=e.x;c.yaw=e.y;c.roll=e.z;
  P.crouched=true;P.height=1.12;P.grounded=true;P.sprinting=P.sliding=false;P.speed=k.body.speed;P.vel.copy(k.body.vel);P.pos.set(a.x,a.y-1,a.z);P.surface='metal';P.inWater=false}
 // hands at ten and two, turning with the wheel; with the pistol up the left one stays there, unless he reloads, throws or looks away
 // weapons read P.oneHand and then show the gun in the right hand alone
 const one=()=>!!car&&out&&P.alive&&!ctx.weapons.reloading&&!ctx.weapons.throwing;
 Object.defineProperty(P,'oneHand',{configurable:true,get:one});
 const grip=[V(),V()],fd=V(),td=V();
 function hands(dt){const H=P._.hands,A=H.arms;const single=one();H.root.visible=P.alive&&(!out||single);A.right.visible=!out;A.left.visible=true;if(!H.root.visible)return;camera.updateMatrixWorld();m4.copy(camera.matrixWorld).invert();const M=car.view.rim.matrixWorld;const base=car.body.steer*3.4;
  for(const i of out?[0]:[0,1]){const s=i?1:-1,arm=i?A.right:A.left;
   // hands let go and regrip past a quarter turn, so they stay on their own side
   const an=cl(base,-.75,.75),t=(i?.35:Math.PI-.35)+an-base;const g=grip[i].set(Math.cos(t)*.185,Math.sin(t)*.185,.004).applyMatrix4(M).applyMatrix4(m4);
   if(out&&(g.z>-.16||g.length()>.95)){arm.visible=false;continue}
   fd.set(-Math.cos(t)*.25,.15,-1).transformDirection(M).transformDirection(m4);td.set(-Math.sin(t)*s*-1,Math.cos(t)*s*-1,0);if(td.y<0)td.negate();td.set(-Math.cos(t)*.35+td.x*.8,Math.max(.4,td.y),.15).transformDirection(M).transformDirection(m4);
   arm.shoulder.set(.21*s,-.34,.10);arm.pos.copy(g);arm.orient(fd,td);arm.radius=.012;arm.fingers('fist',.9)}
  A.update()}
 function wheelPrompt(dt){exitCd-=dt;P.promptText=null;if(input.pressed('interact')&&exitCd<=0){leave();return}if(car.burning)ctx.ui?.prompt?.('[E] Get out, it is burning');else if((tipT-=dt)>0)ctx.ui?.prompt?.(tipT>3.5?'[E] Get out Â· [Space] handbrake':'[Mouse] Hold right to lean out with the pistol')}
 return S.driver={offer,enter,leave,spot,get car(){return car},get gunOut(){return out},
  control(dt){for(const k of S.cars)if(k.door){k.body.world(a.set(-.55,-.55,k.body.kit?.eye[2]??.1),k.door);k.body.world(a.set(0,-.55,-(k.body.kit?.extents[1]||1.95)-.25),k.nose);k.body.wheels.forEach((w,i)=>k.body.world(a.set(Math.sign(w.x)*(face(k.body.kit)+.3),-.55,w.z),k.sides[i]))}if(!car)return;const I=car.body.in,on=ctx.state==='playing'&&P.alive;if(ctx.state==='dead'&&car){const k=car;car=null;k.running=false;el.style.display='none';I.throttle=I.steer=0;return}
   I.throttle=on?input.down('forward')-input.down('back'):0;I.steer=on?input.down('left')-input.down('right'):0;I.hand=on&&input.down('jump');if(car.burning)P.damage(3.5*dt,{type:'fire',from:car.body.pos.clone()})},
  crash(k,v){if(k===car&&v>10)P.damage((v-10)*2.6,{type:'fall',from:k.body.pos.clone().addScaledVector(k.body.hitN,-3)})},
  // the vehicle exploded under him: thrown clear, and the explosion does the rest
  blown(){leave({force:true});P.damage(55,{type:'explosion',from:P.pos.clone().setY(P.pos.y-.5)})},
  hud(){const D=car&&out&&!ctx.weapons.aiming&&ctx.state==='playing'?'block':'none';if(dot.style.display!==D)dot.style.display=D;if(!car||ctx.state!=='playing'){if(el.style.display!=='none')el.style.display='none';return}el.style.display='block';const v=Math.round(Math.abs(car.body.fwd)*3.6),h=Math.round(car.health/HULL.health*50)/50;if(v!==kph)num.textContent=kph=v;if(h!==hp){hp=h;bar.style.transform=`scaleX(${Math.max(0,h)})`;bar.style.background=h<HULL.fire?'#d8442a':h<HULL.smoke?'#d97b2f':'#d9a441'}},
  reset(){if(car){car=null;el.style.display='none'}out=false;gun=0;P.cam=null}}}
