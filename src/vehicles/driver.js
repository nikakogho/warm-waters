// The player at the wheel: getting in and out, controls, first-person view, hands, pistol, small dashboard.
import * as THREE from 'three';
import {ONE_HAND} from '../weapons/defs.js';
import {CAR,HULL,ENGINE,THEFT,MOUNT,BIKE} from './tune.js';import {createGunner,gauge,cycle} from './mounted.js';import {wheelName,face} from './tyres.js';
const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=x=>{x%=TAU;return x>Math.PI?x-TAU:x<-Math.PI?x+TAU:x},damp=(k,dt)=>1-Math.exp(-k*dt);
export function createDriver(ctx,S){const{input,bus,camera}=ctx,P=ctx.player,V=()=>new THREE.Vector3(),a=V(),b=V(),q=new THREE.Quaternion(),q1=new THREE.Quaternion(),tilt=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),UP=new THREE.Vector3(0,1,0),ID=new THREE.Quaternion(),m4=new THREE.Matrix4();
 const gunner=createGunner(ctx,S),rounds=gauge();
 let post=false,car=null,yaw0=0,gun=0,out=false,seat={x:0,y:0,z:0},before='pistol',tipT=0,settle=0,idle=0,exitCd=0,kph=-1,hp=-1;
 const el=document.createElement('div');el.style.cssText='position:fixed;left:50%;bottom:4.2vh;transform:translateX(-50%);display:none;text-align:center;color:#f3e9d2;font:600 30px/1 "Warm Sans",sans-serif;text-shadow:0 1px 4px #000a;pointer-events:none;z-index:3';el.innerHTML='<span></span><small style="font-size:13px;opacity:.8"> km/h</small><small style="font-size:13px;opacity:.8"></small><div style="width:150px;height:5px;margin:7px auto 0;background:#0007;border-radius:3px"><i style="display:block;height:5px;border-radius:3px;background:#d9a441;transform-origin:0 0"></i></div>';document.body.append(el);const dot=document.createElement('div');dot.style.cssText='position:fixed;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#fff;box-shadow:0 0 3px #000;display:none;pointer-events:none;z-index:3';document.body.append(dot); // the ordinary reticle only shows on foot
 const num=el.querySelector('span'),bar=el.querySelector('i'),note=el.querySelectorAll('small')[1];let noted='';
 wrap_();
 // while driving, the walking parts of the player rest; on foot every wrapper is a plain pass-through (plus "do not stand inside a vehicle")
 function wrap_(){const _=P._;if(!_)return;const mv=_.move.update,dmg=P.damage,hd=_.hands.update,busy=Object.getOwnPropertyDescriptor(P,'handsBusy').get;_.move.update=dt=>{if(car)return ride(dt);mv.call(_.move,dt);push()};_.hands.update=dt=>car?hands(dt):hd.call(_.hands,dt);
  for(const n of['interact','gadgets','traps','combat']){const f=_[n].update;_[n].update=dt=>{if(!car)f.call(_[n],dt);else if(n==='interact')wheelPrompt(dt)}}
  P.damage=(n,i)=>dmg(car&&i?.enemy?n*(post?MOUNT.cover:car.body.kit?.cover||HULL.cover):n,i); // the tub takes part of what is shot at him
  Object.defineProperty(P,'handsBusy',{configurable:true,enumerable:true,get(){return car?!out||!P.alive:busy.call(P)}})}
 function push(){if(P.mode!=='walk')return;for(const k of S.cars){const l=S.inside(P.pos,k,.32);if(!l||P.pos.y>k.body.pos.y+.9)continue;const [w,h]=k.body.kit?.extents||[.9,2],dx=w+.32-Math.abs(l.x),dz=h+.32-Math.abs(l.z);if(dx<dz)a.copy(k.body.R).multiplyScalar(Math.sign(l.x)*dx);else a.copy(k.body.B).multiplyScalar(Math.sign(l.z)*dz);P.pos.x+=a.x;P.pos.z+=a.z;P._.move.motor.resolve(P.pos,P.height,false)}}
 const free=k=>!k.wreck&&!k.burning&&!(k.crew?.driver?.alive&&k.crew.driver.ride)&&!(k.crew?.gunner?.alive&&k.crew.gunner.ride)&&(k.body.U.y>.5||k.body.down)&&k.body.speed<4;
 // after the mission reset, which drops every added interactable. The point follows the vehicle.
 const name=k=>k.m.label||k.body.kit?.label;
 function offer(one){for(const k of one?[one]:S.cars){const add=o=>{
    const remove=P.addInteractable?.(o);
    if(k.m.temporary)k.doorOffers.push(remove)
   };
   if(k.m.temporary)k.doorOffers=[];
   k.door=k.door||V();add({kind:'vehicle',id:k.id,pos:k.door,radius:2.5,once:false,text:'Drive',enabled(){if(car||P.carrying||!free(k))return false;const t=S.theft?.(k);this.text=(t?'Steal ':k.body.down?'Lift and ride ':k.body.kit?.bike?'Ride ':'Drive ')+(name(k)||'')+(t?.cost?' · reputation -'+t.cost:'');this.text=this.text.trim();return true},onUse:()=>enter(k)});
   if(k.mount){k.stern=k.stern||V();add({kind:'vehicle',id:'gun:'+k.id,pos:k.stern,radius:2.2,once:false,text:'Take the gun',enabled(){this.text=k.mount.belt?'Take the gun':'Take the gun · empty';return !car&&!P.carrying&&free(k)},onUse:()=>enter(k,{gun:true})})}
   // a soldier at the wheel of a slow or standing car: out he comes
   const crewed=()=>k.crew?.driver?.alive&&k.crew.driver.ride;
   add({kind:'vehicle',id:'pull:'+k.id,pos:k.door,radius:2.4,once:false,hold:THEFT.crew,text:'Pull the driver out',enabled:()=>!!crewed()&&!car&&!P.carrying&&P.mode==='walk'&&!k.wreck&&k.body.speed<THEFT.crewSpeed,onUse:()=>S.crew.pulled(k)});
   // roadside repairs: at the bonnet, and beside each wheel that has gone down
   const still=()=>!car&&!P.carrying&&free(k)&&k.body.speed<.6;k.nose=k.nose||V();k.sides=k.sides||k.body.wheels.map(V);
   add({kind:'engine',id:k.id,pos:k.nose,radius:1.9,once:false,hold:ENGINE.work,text:'Patch the engine',enabled:()=>k.engine<ENGINE.rough&&still(),onUse:()=>S.fixEngine(k)});
   k.body.wheels.forEach((w,i)=>add({kind:'wheel',id:k.id+i,pos:k.sides[i],radius:1.5,once:false,hold:ENGINE.work,text:'Fix the '+wheelName(k,i).toLowerCase()+' tyre',enabled:()=>!(k.body.kit?.bike&&i%2)&&(w.leak>0||w.air<.5)&&still(),onUse:()=>S.fixWheel(k,i)}))}}
 // between the wheel and the gun, without getting out
 function swap(on){if(!car?.mount||post===on)return false;post=on;gunner.reset();out=false;gun=0;ctx.weapons.setHidden(true);seat.x=seat.y=seat.z=0;tipT=5;if(on){const m=car.view.mount;P.yaw=viewYaw()+m.rotation.y;P.pitch=m.rotation.x}else{settle=.9;P.pitch=-.08}bus.emit('vehicle:seat',{id:car.id,gun:on});return true}
 function enter(k,{gun:g=false}={}){if(car||!free(k)||P.mode!=='walk'||P.carrying)return false;car=k;if(k.off)S.ignition(k,true);k.running=k.engine!==0;k.body.ridden=true;k.by='player';k.body.wake();P.mode='drive';P.sliding=P.sprinting=false;P.vel.copy(k.body.vel);P.stepOffset=0;yaw0=viewYaw();const rel=wrap(P.yaw-yaw0);if(Math.abs(rel)>1.2)P.yaw=yaw0+Math.sign(rel)*1.2;before=ctx.weapons.current?.id||'pistol';out=false;gun=0;idle=0;exitCd=.35;tipT=7;settle=.9;seat.x=seat.y=seat.z=0;ctx.weapons.setHidden(true);P._.hands.root.visible=true;post=false;if(g)swap(true);bus.emit('vehicle:enter',{id:k.id});return true}
 const free1=p=>{for(const k of S.cars)if(S.inside(p,k,.3))return false;return true};
 // nearest standable place with nothing between it and the seat: driver's side first
 function spot(k){const B=k.body,M=P._.move.motor;const offset=B.kit?.eye[2]??.2;k.body.world(a.set(0,1.0,offset),a);const from=a.clone();for(const s of[1.35,1.8,2.4,3.2])for(const[x,z]of[[-s,offset],[s,offset],[-s,1.4],[s,1.4],[-s,-1.2],[s,-1.2],[0,1.7+s],[0,-1.7-s]]){b.copy(B.R).multiplyScalar(x).addScaledVector(B.B,z).add(B.pos);b.y=B.pos.y;const g=M.down(b.x,b.y+1.3,b.z,4.5);if(!g||Math.abs(g.face.normal.y)<.75)continue;const p=new THREE.Vector3(b.x,g.point.y+.02,b.z);if(!M.fits(p,1.78,.04)||!M.headroom(p,1.78)||!free1(p))continue;if(!ctx.physics.lineOfSight(from,a.set(p.x,p.y+1.1,p.z)))continue;return p}return null}
 function leave({force=false}={}){if(!car)return true;const k=car,v=k.body.speed,p=spot(k);if(!p&&!force){ctx.ui?.toast?.('No room to get out','warn');return false}
  const vel=k.body.vel.clone(),yaw=P.yaw;end();if(p)P._.move.teleport(p);else P._.move.teleport(k.body.pos.clone().setY(k.body.pos.y+1.2));P.yaw=yaw;P.vel.copy(vel).multiplyScalar(.5).setY(0);if(v>7)P.damage((v-7)*3.2,{type:'fall',from:P.pos.clone()});bus.emit('vehicle:leave',{id:k.id,speed:v});return true}
 function end(){const k=car;k.off=k.body.off=false;k.crank=0;car=null;post=false;rounds(null);k.running=k.body.ridden=false;k.body.in.throttle=k.body.in.steer=0;k.body.in.hand=false;P.mode='walk';P.cam=null;P.crouched=false;P.height=1.78;P._.hands.arms.left.visible=P._.hands.arms.right.visible=true;P._.hands.reset();if(before!==ctx.weapons.current?.id)ctx.weapons.select(before);el.style.display='none'}
 const viewYaw=()=>{b.set(0,0,1).applyQuaternion(car.view.root.quaternion);return Math.atan2(b.x,b.z)};
 // his weight on the seat springs: a dip after a kerb, never more than four centimetres
 let crane=0,bobY=0,bobV=0,lastY=0;function bob(k,dt){const vy=k.body.vel.y;if(dt>0){const d=Math.min(dt,.033);bobV-=cl(vy-lastY,-1.2,1.2)*.22;bobV+=(-150*bobY-15*bobV)*d;bobY=cl(bobY+bobV*d,-.04,.04)}lastY=vy}
 // follow the seat: look direction turns with the vehicle, most of its pitch and roll reaches the eyes
 function ride(dt){const k=car,R=k.view.root;if(k.body.U.y<-.2&&k.body.speed<3&&!k.body.flipT)k.body.wake();const y=viewYaw();P.yaw+=wrap(y-yaw0);yaw0=y;if(post)return man(dt,k,R,y);let rel=cl(wrap(P.yaw-y),-2.7,2.7);
  gun=input.pressed('fire')||input.down('fire')||input.down('aim')?1.6:gun-dt;const w=ctx.weapons,want=gun>0&&!P.blocked;if(want!==out){out=want;w.setHidden(!want)}if(!ONE_HAND.includes(w.current?.id)&&!w.throwing)w.select('pistol');if(w.reloading)gun=Math.max(gun,.3);
  // eyes drift back to the road when the mouse rests
  idle=input.dx||input.dy||out?0:idle+dt;if(idle>1.6&&k.body.fwd>4){rel*=Math.exp(-1.8*dt);P.pitch+=(-.06-P.pitch)*damp(1.2,dt)}if((settle-=dt)>0&&!out){const f=Math.exp(-5*dt);rel*=f;P.pitch+=(-.08-P.pitch)*(1-f)}P.yaw=y+rel;
  // lean: out over the door to shoot sideways, up over the hood to shoot forward
  const side=cl(rel/1.1,-1,1),t=out?damp(9,dt):damp(6,dt);seat.x+=((out?(side>0?-.34*side:-.24*side):-cl(k.body.steer*k.body.fwd*.012,-.07,.07))-seat.x)*t;seat.y+=((out?.10+.06*Math.abs(side):0)-seat.y)*t;seat.z+=((out?-.10*(1-Math.abs(side)):0)-seat.z)*t;
  const bike=k.body.kit?.bike;bob(k,dt);if(bike){seat.x=cl(seat.x,-.09,.09);seat.z*=.5}
  // on the motorcycle he bends over the tank to look down
  crane=bike?THREE.MathUtils.smoothstep(-P.pitch,.45,.95):0;
  const eye=k.body.kit?.eye||CAR.eye;a.set(eye[0]+seat.x,eye[1]+seat.y+bobY-.05*crane,eye[2]+seat.z-.26*crane).applyQuaternion(R.quaternion).add(R.position);
  q1.setFromAxisAngle(UP,-y);tilt.copy(R.quaternion).multiply(q1);q.copy(ID).slerp(tilt,bike?.55:.8);q1.setFromEuler(e.set(cl(P.pitch,-1.3,1.2),P.yaw,0));q.multiply(q1);e.setFromQuaternion(q);const c=P.cam||(P.cam={pos:V(),pitch:0,yaw:0,roll:0});c.pos.copy(a);c.pitch=e.x;c.yaw=e.y;c.roll=e.z;
  P.crouched=true;P.height=1.12;P.grounded=true;P.sprinting=P.sliding=false;P.speed=k.body.speed;P.vel.copy(k.body.vel);P.pos.set(a.x,a.y-1,a.z);P.surface='metal';P.inWater=false}
 // standing behind the gun: he looks where he likes, whatever the car does under him, and the gun follows his eyes within its mount
 let low=0;const tb=V(),qi=new THREE.Quaternion();
 function man(dt,k,R,y){const m=k.view.mount,aim=input.down('aim'),p=MOUNT.pivot;low+=((aim?1:0)-low)*damp(11,dt);
  qi.copy(R.quaternion).invert();tb.set(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch)).applyQuaternion(qi);
  const w=Math.atan2(-tb.x,-tb.z),v=Math.atan2(tb.y,Math.hypot(tb.x,tb.z)),rel=cl(w,-MOUNT.yaw,MOUNT.yaw),up=cl(v,...MOUNT.pitch);
  if(rel!==w||up!==v){tb.set(-Math.sin(rel)*Math.cos(up),Math.sin(up),-Math.cos(rel)*Math.cos(up)).applyQuaternion(R.quaternion);P.yaw+=wrap(Math.atan2(-tb.x,-tb.z)-P.yaw);P.pitch=Math.asin(cl(tb.y,-1,1))}
  m.rotation.y=rel;m.rotation.x=up;a.set(0,MOUNT.eye[0]+(MOUNT.eye[1]-MOUNT.eye[0])*low,MOUNT.back).applyEuler(m.rotation);a.x+=p[0];a.y+=p[1];a.z+=p[2];a.applyQuaternion(R.quaternion).add(R.position);
  const c=P.cam||(P.cam={pos:V(),pitch:0,yaw:0,roll:0});c.pos.copy(a);c.pitch=P.pitch;c.yaw=P.yaw;c.roll=0;
  P.crouched=false;P.height=1.7;P.grounded=true;P.sprinting=P.sliding=false;P.speed=k.body.speed;P.vel.copy(k.body.vel);P.pos.set(a.x,a.y-1.62,a.z);P.surface='metal';P.inWater=false}
 // hands at ten and two, turning with the wheel; with the pistol up the left one stays there, unless he reloads, throws or looks away
 // weapons read P.oneHand and then show the gun in the right hand alone
 const one=()=>!!car&&out&&P.alive&&!ctx.weapons.reloading&&!ctx.weapons.throwing;
 Object.defineProperty(P,'oneHand',{configurable:true,get:one});
 const grip=[V(),V()],fd=V(),td=V();
 function hands(dt){const H=P._.hands,A=H.arms;const single=one();H.root.visible=P.alive&&(!out||single);A.right.visible=!out;A.left.visible=true;if(!H.root.visible)return;camera.updateMatrixWorld();m4.copy(camera.matrixWorld).invert();if(post){grips(A);return}if(car.view.bars){bars(A,dt);return}const M=car.view.rim.matrixWorld;const base=car.body.steer*3.4;
  for(const i of out?[0]:[0,1]){const s=i?1:-1,arm=i?A.right:A.left;
   // hands let go and regrip past a quarter turn, so they stay on their own side
   const an=cl(base,-.75,.75),t=(i?.35:Math.PI-.35)+an-base;const g=grip[i].set(Math.cos(t)*.185,Math.sin(t)*.185,.004).applyMatrix4(M).applyMatrix4(m4);
   if(out&&(g.z>-.16||g.length()>.95)){arm.visible=false;continue}
   fd.set(-Math.cos(t)*.25,.15,-1).transformDirection(M).transformDirection(m4);td.set(-Math.sin(t)*s*-1,Math.cos(t)*s*-1,0);if(td.y<0)td.negate();td.set(-Math.cos(t)*.35+td.x*.8,Math.max(.4,td.y),.15).transformDirection(M).transformDirection(m4);
   arm.shoulder.set(.21*s,-.34,.10);arm.pos.copy(g);arm.orient(fd,td);arm.radius=.012;arm.fingers('fist',.9)}
  A.update()}
 // on the bars of a motorcycle
 let twist=0; // the right wrist drops as he opens the throttle
 function bars(A,dt){const M=car.view.bars.matrixWorld,l=car.body.kit.grip;twist+=(Math.max(0,car.body.in.throttle)-twist)*damp(9,dt);for(const i of out?[0]:[0,1]){const s=i?1:-1,arm=i?A.right:A.left,g=grip[i].set(s*l[0],l[1],l[2]).applyMatrix4(M).applyMatrix4(m4);if(out&&(g.z>-.12||g.length()>1.0)){arm.visible=false;continue}
  fd.set(s*.40,-.22+(i?.42*twist:0),-.88).transformDirection(M).transformDirection(m4);td.set(-s*.88,.1,-.47).transformDirection(M).transformDirection(m4);{const q=car.body.kit.eye;arm.shoulder.set(q[0]+seat.x+.20*s,q[1]+bobY-.27-.05*crane,q[2]+.13-.26*crane).applyMatrix4(car.view.root.matrixWorld).applyMatrix4(m4)}arm.pos.copy(g);arm.orient(fd,td);arm.radius=.0185;arm.fingers('fist',.92)}A.update()}
 function grips(A){const M=car.view.mount.matrixWorld;for(const i of[0,1]){const s=i?1:-1,arm=i?A.right:A.left,g=grip[i].set(s*MOUNT.grip[0],.03,MOUNT.grip[2]).applyMatrix4(M).applyMatrix4(m4);fd.set(-s*.35,.1,-1).transformDirection(M).transformDirection(m4);td.set(-s*.25,1,.1).transformDirection(M).transformDirection(m4);arm.visible=true;arm.shoulder.set(.23*s,-.40,.12);arm.pos.copy(g);arm.orient(fd,td);arm.radius=.016;arm.fingers('fist',.95)}A.update()}
 function wheelPrompt(dt){exitCd-=dt;P.promptText=null;if(input.pressed('interact')&&exitCd<=0){leave();return}if(car.mount&&input.pressed('crouch')){swap(!post);return}if(car.burning)ctx.ui?.prompt?.('[E] Get out, it is burning');else if(post){if((tipT-=dt)>0)ctx.ui?.prompt?.('[C] Take the wheel · [E] Get out')}else if((tipT-=dt)>0)ctx.ui?.prompt?.(car.mount&&tipT<=3.5?'[C] Take the gun':tipT>3.5&&S.lights(car).lit>0?'[E] Get out · [L] blackout · [H] horn':tipT>3.5?'[E] Get out · [Space] handbrake · [H] horn':'[X] Engine off, to roll quietly · [Mouse] Hold right to lean out')}
 // the horn is on H, which heals only on foot. One event per press; what people do about it is decided elsewhere
 let honk=null;function horn(on){if(on===!!honk)return;S.horn(on?car:honk,on);honk=on?car:null;if(on)bus.emit('vehicle:horn',{pos:car.body.pos.clone(),id:car.id})}
 return S.driver={offer,enter,leave,spot,get car(){return car},get gunOut(){return out},
  control(dt){for(const k of S.cars)if(k.door){const cab=k.m.paint==='apc'||k.m.paint==='shuttle';
   const side=cab?(a.subVectors(P.pos,k.body.pos).dot(k.body.R)<0?-1:1)*(k.body.kit.extents[0]+.24):-.55;
   k.body.world(a.set(side,-.55,k.body.kit?.eye[2]??.1),k.door);k.body.world(a.set(0,-.55,-(k.body.kit?.extents[1]||1.95)-.25),k.nose);if(k.stern)k.body.world(a.set(0,-.55,2.2),k.stern);k.body.wheels.forEach((w,i)=>k.body.world(a.set(Math.sign(w.x)*(face(k.body.kit)+.3),-.55,w.z),k.sides[i]))}if(!car){horn(false);return}const I=car.body.in,on=ctx.state==='playing'&&P.alive;if(ctx.state==='dead'&&car){const k=car;car=null;post=false;rounds(null);k.off=k.body.off=k.running=k.body.ridden=false;el.style.display='none';I.throttle=I.steer=0;return}
   const wheel=on&&!post;I.throttle=wheel?input.down('forward')-input.down('back'):0;I.steer=wheel?input.down('left')-input.down('right'):0;I.hand=wheel?input.down('jump'):post;horn(wheel&&!car.wreck&&input.down('heal'));if(wheel&&input.pressed('place')&&!car.wreck&&!S.ignition(car))ctx.ui?.toast?.('The engine does not start','warn');if(wheel&&input.pressed('torch')&&S.blackout(car)){ctx.audio?.play?.('torch_click');ctx.ui?.toast?.(car.dark?'Blackout · no lights, no brake lights':'Lights automatic','info')}if(car.burning)P.damage(3.5*dt,{type:'fire',from:car.body.pos.clone()})},
  // off the motorcycle: he flies on, it falls
  thrown(k,v){if(k!==car||!k.body.kit?.bike||v<BIKE.thrown)return false;const B=k.body,at=spot(k)||B.pos.clone().setY(B.pos.y+.6),yaw=P.yaw,vel=B.vel.clone().multiplyScalar(.4).addScaledVector(B.hitN,-Math.min(4,v*.2)).setY(2.6);end();P._.move.teleport(at);P.yaw=yaw;P.vel.copy(vel);P._.move.motor.grounded=false;B.down=1;B.wake();B.w.addScaledVector(B.B,1.8);ctx.cine?.shake?.(.7,.4);P.damage((v-BIKE.soft)*BIKE.hurt,{type:'fall',from:B.pos.clone()});bus.emit('vehicle:thrown',{id:k.id,speed:v});return true},
  crash(k,v){if(k===car&&!k.body.kit?.bike&&v>10)P.damage((v-10)*2.6,{type:'fall',from:k.body.pos.clone().addScaledVector(k.body.hitN,-3)})},
  // the vehicle exploded under him: thrown clear, and the explosion does the rest
  blown(){leave({force:true});P.damage(55,{type:'explosion',from:P.pos.clone().setY(P.pos.y-.5)})},
  hud(){rounds(car&&post&&ctx.state==='playing'?car.mount:null);const D=car&&(post||out&&!ctx.weapons.aiming)&&ctx.state==='playing'?'block':'none';if(dot.style.display!==D)dot.style.display=D;if(!car||ctx.state!=='playing'){if(el.style.display!=='none')el.style.display='none';return}el.style.display='block';const v=Math.round(Math.abs(car.body.fwd)*3.6),h=Math.round(car.health/HULL.health*50)/50;if(v!==kph)num.textContent=kph=v;const s=(car.off?' · engine off':'')+(car.dark?' · lights off':'');if(s!==noted)note.textContent=noted=s;if(h!==hp){hp=h;bar.style.transform=`scaleX(${Math.max(0,h)})`;bar.style.background=h<HULL.fire?'#d8442a':h<HULL.smoke?'#d97b2f':'#d9a441'}},
  gun(dt){if(car&&post&&ctx.state==='playing'&&P.alive)gunner.update(car,dt,input.down('fire'),input.down('aim'));for(const k of S.cars)if(k.mount&&!(post&&k===car))cycle(k.mount,dt,false)},get post(){return post},swap,
  reset(){horn(false);post=false;rounds(null);if(car){car=null;el.style.display='none'}out=false;gun=0;P.cam=null}}}
