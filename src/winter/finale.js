// In front of the gallery. Lyutov speaks, four soldiers raise their rifles and nobody fires. Shoot him then, and it is over: they lay the rifles down and dig, without a word.
// Wait, and his own two men fight while the piste machine pushes snow into the door. step: idle stand speech window fight silence dig
import * as THREE from 'three';
import {go,halt} from '../ai/move.js';import {yawTo,rnd} from '../ai/types.js';import {shoot} from '../ai/fire.js';import {speak} from '../story/speak.js';import {WINTER as W} from '../story/voices/winter.js';import {DOOR} from './land.js';import {createMachine} from './machine.js';
const NAME={lyutov:'Colonel Lyutov',ostrovoy:'Captain Ostrovoy'},ROW=[[-273,184.6],[-268.5,186.2],[-264,187.2],[-259.5,188]],BACK=[[-262,199.5],[-257,200],[-252,199.5],[-247,199]],SECT=[[-255,178.5],[-252,190.5]],START=[-248.5,184],PATH=[START,[-264,177],[-281,163],[-299,157.6]],SPEED={story:1.25,rebel:1,partisan:.8};
export function createFinale(ctx,S){const{ground,sound}=S,V=(x,z)=>new THREE.Vector3(x,ground(x,z),z),M=createMachine(ctx,ground),door=V(DOOR.x,DOOR.z).setY(DOOR.y+1.4),v=new THREE.Vector3(),q=new THREE.Vector3(),dif=()=>SPEED[ctx.difficultyId]||1;
 const len=PATH.slice(1).reduce((a,p,i)=>a+Math.hypot(p[0]-PATH[i][0],p[1]-PATH[i][1]),0),along=(d,o)=>{for(let i=1;i<PATH.length;i++){const a=PATH[i-1],b=PATH[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=l||i===PATH.length-1){const k=Math.min(1,d/l);o.x=a[0]+(b[0]-a[0])*k;o.z=a[1]+(b[1]-a[1])*k;o.yaw=Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]));return o}d-=l}};
 const shovels=[0,1,2,3].map(()=>{const g=new THREE.Group(),w=new THREE.MeshStandardMaterial({color:0x8a6a44,roughness:.8}),k=new THREE.MeshStandardMaterial({color:0x4a4e50,roughness:.5,metalness:.5}),a=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1.15,8),w),b=new THREE.Mesh(new THREE.BoxGeometry(.24,.30,.02),k);b.position.y=-.70;a.castShadow=b.castShadow=true;g.add(a,b);g.visible=false;ctx.scene.add(g);return g});
 // the way in, once it is dug: a dark hole lying on the snow of the door
 const hole=(()=>{const n=DOOR.n,P=[],I=[],R=9,Q=30,at=(b,a)=>{const x=DOOR.x+n[0]*a-n[1]*b,z=DOOR.z+n[1]*a+n[0]*b;P.push(x+n[0]*.14,ground(x,z)+.07,z+n[1]*.14)};for(let r=0;r<=R;r++)for(let i=0;i<=Q;i++){const f=i/Q*Math.PI*2,k=r/R*(1+.10*Math.sin(f*3+1)+.06*Math.sin(f*7));at(Math.cos(f)*.95*k,.62+Math.sin(f)*.62*k);if(r&&i){const p=r*(Q+1)+i,o=p-Q-1;I.push(o-1,p-1,o,o,p-1,p)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x07080a,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));m.name='dug';m.visible=false;ctx.scene.add(m);return m})();
 let row=[],sect=[],boss=null,driver=null,t=0,todo=[],prog=0,mv=0,lean=0,leanT=0,dead4=false,snowT=0,rang=0;const F={step:'idle',M,shovels,hole,get row(){return row},get section(){return sect},get boss(){return boss},get driver(){return driver},get progress(){return prog},get allDead(){return row.every(e=>!e.alive)},
  reset(){F.step='idle';row=[];sect=[];boss=driver=null;todo=[];t=prog=mv=lean=leanT=0;M.root.visible=hole.visible=false;for(const s of shovels)s.visible=false},
  // everybody in place, waiting for the slope to come down
  stand(){if(F.step!=='idle')return;F.step='stand';const A=ctx.ai.debug,mk=(id,type,p,yaw,look)=>{const e=A.make({id,type,yaw,look},V(...p),true);e.reinf=true;return e},face=p=>Math.atan2(-(DOOR.x-p[0]),-(DOOR.z-p[1]));M.root.visible=true;M.put(...START,yawTo({x:START[0],z:START[1]},{x:PATH[1][0],z:PATH[1][1]}));
   row=ROW.map((p,i)=>{const e=mk('row'+i,'rifleman',p,face(p));e.i=i;e.script=rowDo;return e});sect=SECT.map((p,i)=>{const e=mk('sect'+i,'rifleman',p,face(p),'section');e.i=i;e.script=hold;return e});
   driver=mk('driver','rifleman',START,0);driver.ghost=true;driver.actor.play('sit');driver.actor.setWeaponVisible(false);driver.actor.rig.seat=.44;driver.script=seated;boss=mk('lyutov','officer',START,0,'lyutov');boss.ghost=true;boss.script=ruler;boss.health=1;boss.shield=()=>F.step==='fight'&&lean<.5;boss.actor.setWeaponVisible(false);for(const e of[...row,...sect,driver,boss])e.finale=true;ride(0)},
  // quick: a second try, straight to the order
  begin(quick){F.stand();if(!boss.alive)return silence();F.step='speech';t=0;ctx.story.hush();const b=boss;
   const order=()=>{sound.ring(.35);const r=line('oRifles',b);later(r+.3,()=>{for(const e of row)later(rnd(0,.5),()=>e.actor.play('aim'));for(const e of sect)e.actor.play('aim')});later(r+1.6,()=>{sound.ring(1);boss.actor.play('point');line('oNote',b);F.step='window';t=0;later(2.6,()=>row[2].actor.play('lower'));later(4.2,()=>row[0].actor.play('lower'));later(5.4,()=>row[1].actor.play('lower'));later(8*0+6.4,()=>row[3].actor.play('lower'));later({story:12,rebel:8,partisan:6}[ctx.difficultyId]||8,()=>{const s=line('oMyself',b);later(s,fight)})})};
   if(quick)later(3,order);else later(.8,()=>{boss.actor.play('talk');later(line('oEvening',b)+.7,order)})},
  update(dt){if(F.step==='idle')return;for(let i=todo.length-1;i>=0;i--)if((todo[i][0]-=dt)<=0){const f=todo[i][1];todo.splice(i,1);f()}t+=dt;push();
   if(F.step==='fight'){const stop=!driver.alive;mv+=((stop?0:1)-mv)*Math.min(1,dt*1.5);const T={story:120,rebel:90,partisan:75}[ctx.difficultyId]||90,p0=prog;prog=Math.min(1,prog+dt*mv/T);if(p0<.5&&prog>=.5)ctx.story.cue('catClose');
    leanT-=dt;if(leanT<=0){leanT=leanT<-50?6:lean>.5?rnd(6,8):3.4;F.out=!F.out}lean+=((F.out?1:0)-lean)*Math.min(1,dt*5);ride(dt);
    if(stop&&mv<.05&&!F.down){F.down=true;boss.ghost=false;boss.script=null;boss.shield=null;boss.actor.setWeaponVisible(true);const p=ctx.ai.debug.paths.snap(boss.pos,new THREE.Vector3(),12);if(p){boss.pos.copy(p);boss.gy=p.y}wake(boss)}
    if(prog>=1)ctx.story.lose('door')}
   else if(F.step!=='silence'&&F.step!=='dig')ride(dt);
   sound.rumble(0,F.step==='idle'?0:Math.max(0,1-Math.hypot(ctx.player.pos.x-M.x,ctx.player.pos.z-M.z)/90)*(F.step==='fight'?.4+.6*mv:.22))}};
 const later=(s,f)=>todo.push([s,f]),line=(id,e,o)=>{const n=NAME[W[id].who],s=speak(ctx,W[id],n,{follow:e,pos:e.pos,...o}).seconds;ctx.bus.emit('dialogue',{speaker:n,text:W[id].en,seconds:s,channel:'live'});return s},wake=e=>{const A=ctx.ai.debug;e.mem.pos.copy(ctx.player.pos);e.mem.t=A.t;e.mem.known=true;A.engage(e)};
 const live=()=>ctx.story.phase==='lyutov'||ctx.story.phase==='dig';
 // ---- what each of them does while the script has him
 const stay=(e,yaw)=>{e.path=null;e.speedWant=0;e.stagger-=0;e.faceYaw=yaw};
 function hold(e){stay(e,yawTo(e.pos,door));e.actor.aimAt(F.step==='window'?door:null);return true}
 function rowDo(e,dt){if(e.stagger>0)e.stagger-=dt;if(e.job==='walk'){if(e.arrived&&!e.waiting){e.job='there';if(F.step==='dig'||F.step==='silence')e.actor.play('dig')}else{e.faceYaw=null;return true}}
  if(e.job==='there'){stay(e,F.step==='dig'||F.step==='silence'?yawTo(e.pos,door):yawTo(e.pos,M.root.position));if(F.step==='dig'||F.step==='silence'){const s=shovels[e.i],a=e.actor.hand(false,v),b=e.actor.hand(true,q);s.visible=true;s.position.copy(b).lerp(a,.35);s.quaternion.setFromUnitVectors(UP,a.sub(b).normalize());if((snowT-=dt)<0){snowT=.5;S.weather.burst(q.copy(e.pos).add(v.set(rnd(-.8,.8),.3,rnd(-.8,.8))),.18)}}return true}
  stay(e,yawTo(e.pos,F.step==='silence'?{x:e.pos.x-3,z:e.pos.z-1}:door));e.actor.aimAt(F.step==='window'?door:null);return true}
 const UP=new THREE.Vector3(0,1,0);
 function seated(e){const p=M.at(-.45,1.05,-.75,v);e.pos.copy(p);e.yaw=M.yaw;e.actor.root.rotation.y=e.yaw;e.eye.copy(p).y+=1.1;return true}
 function ruler(e,dt){const p=M.at(1.98+lean*.55,1.06,-.5-lean*.3,v);e.pos.copy(p);e.gy=p.y;const P=ctx.player;e.yaw=yawTo(e.pos,F.step==='fight'?P.pos:F.step==='window'?row[1]?.pos||door:P.pos);e.actor.root.rotation.y=e.yaw;e.actor.setMove(0,0,F.step==='fight'&&lean<.5);e.eye.copy(p).y+=1.64;
  if(F.step==='fight'){e.actor.setWeaponVisible(lean>.3);e.actor.aimAt(lean>.3?ctx.ai.debug.P.chest:null);if(lean>.8&&(e.fireT=(e.fireT??.8)-dt)<=0){e.fireT=.55;if(ctx.ai.debug.los(e.eye,ctx.ai.debug.P.chest))shoot(ctx.ai.debug,e,{hit:Math.random()<.16*(ctx.difficulty.enemyAccuracy||1),damage:10})}}return true}
 function ride(){along(prog*len,M);const y=M.yaw;let d=Math.atan2(Math.sin(y-(F.yaw??y)),Math.cos(y-(F.yaw??y)));F.yaw=(F.yaw??y)+d*.03;M.put(M.x,M.z,F.yaw)}
 // nobody stands inside the machine
 function push(){const p=ctx.player.pos,s=Math.sin(M.yaw),c=Math.cos(M.yaw),dx=p.x-M.x,dz=p.z-M.z,a=dx*c-dz*s,b=dx*s+dz*c;if(Math.abs(a)<2.5&&b>-4&&b<2.9){const k=(a<0?-2.5:2.5)-a;p.x+=c*k;p.z-=s*k}}
 function fight(){if(F.step!=='window'&&F.step!=='speech')return;F.step='fight';todo.length=0;t=0;F.down=F.out=false;leanT=4;lean=0;const D=ctx.difficulty;boss.health=boss.maxHealth=160*(D.enemyHealth||1);
  for(const e of sect)if(e.alive){e.script=null;wake(e)}for(const e of row)if(e.alive){e.actor.play('lower');e.actor.aimAt(null);later(rnd(.2,1.2),()=>walk(e,BACK[e.i],1.4))}}
 const walk=(e,p,s)=>{if(!e.alive)return;e.job='walk';e.actor.aimAt(null);go(ctx.ai.debug,e,V(...p),s)};
 function silence(){if(F.step==='silence'||F.step==='dig')return;const early=F.step;F.step='silence';todo.length=0;mv=0;sound.ring(.8);ctx.story.hush();ctx.voice?.stopAll?.();ctx.ui.clearSubtitles?.();const at=boss.pos.clone();
  for(const e of row)if(e.alive){halt(ctx.ai.debug,e);e.job='';e.actor.play('lower');e.actor.aimAt(null)}
  for(const e of sect)if(e.alive){e.script=flee;e.actor.aimAt(null);halt(ctx.ai.debug,e);e.state='post';e.awareness=0;e.token=0;e.actor.play('lower');later(rnd(1.5,2.5),()=>go(ctx.ai.debug,e,V(-136,216.5),4.3))}
  if(driver.alive)driver.actor.play('surrender');const s0=4;later(s0,()=>{const n=line('oStands',boss,{follow:null,pos:at,radio:true});later(n+3.4,()=>line('oHello',boss,{follow:null,pos:at,radio:true}))});
  const T=[[-.6,-3.4],[0,-2.1],[0,2.1],[-.6,3.5]],n=DOOR.n;row.forEach((e,i)=>{if(!e.alive)return;later(2.2+i*.7,()=>{e.actor.setWeaponVisible(false);ctx.audio?.play?.('drop')});later(5.5+i*.6,()=>{const[a,b]=T[i];walk(e,[DOOR.x+n[0]*(2.6+a)-n[1]*b,DOOR.z+n[1]*(2.6+a)+n[0]*b],2.5)})});
  later(6.2,()=>{F.step='dig';F.onQuiet?.()})}
 function flee(e){if(e.arrived&&!e.waiting)stay(e,e.yaw);else e.faceYaw=null;if(e.pos.x>-143){e.actor.root.visible=false;e.alive=false;ctx.ai.debug.alive--}return true}
 ctx.bus.on('enemy:killed',({enemy:e})=>{if(!e.finale)return;if(e===boss){if(live())silence();return}ctx.stats.others=(ctx.stats.others||0);if(row.includes(e)){if(F.step==='silence'||F.step==='dig'){if(live())ctx.story.lose('yield');return}if(live())ctx.story.cue('lineShot')}});
 ctx.bus.on('enemy:hit',({enemy:e,killed})=>{if(!e?.finale||killed)return;if(row.includes(e)&&(F.step==='silence'||F.step==='dig')&&live())return ctx.story.lose('yield');if(live()&&(F.step==='window'||F.step==='speech'))fight()});
 ctx.bus.on('enemy:killed',({enemy:e})=>{if(e?.finale&&e!==boss&&live()&&(F.step==='window'||F.step==='speech'))fight()});
 F.silence=silence;F.fight=fight;return F}
