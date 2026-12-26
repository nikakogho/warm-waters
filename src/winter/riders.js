// Soldiers on skis. They follow the piste behind the player, shoot in short bursts while they glide, and turn off where they are told to. Kinematic: ai/index.js only asks them once a frame (e.script).
import * as THREE from 'three';
import {shoot} from '../ai/fire.js';import {yawTo,rnd,clamp} from '../ai/types.js';
export function createRiders(ctx,S){const list=[],{at,ground,along,tracks}=S,g=new THREE.BoxGeometry(.085,.02,1.72),m=new THREE.MeshStandardMaterial({color:0x8a2c22,roughness:.4}),v=new THREE.Vector3();let n=0;
 const drop=e=>{const A=ctx.ai.debug,i=A.enemies.indexOf(e);if(i>=0){A.enemies.splice(i,1);if(e.alive)A.alive--}e.alive=false;e.actor.dispose();const k=list.indexOf(e);if(k>=0)list.splice(k,1)};
 // back: metres behind s; off: where along the piste they turn away; aim: chance of a hit
 function add(s,back,off,aim,side=1){const A=ctx.ai.debug,s0=Math.max(4,s-back),p=at(s0),e=A.make({id:'ski'+n++,type:'rifleman',surrender:0,yaw:Math.atan2(-p.dx,-p.dz)},new THREE.Vector3(p.x,p.y,p.z),true);e.ghost=true;Object.assign(e,{rs:s0,ru:side*p.w*.35,rv:9,side,off,fireT:rnd(2.2,3.4),shots2:0,gone:0,last:null});e.health=e.maxHealth*=.7;
  e.skis=[-1,1].map(q=>{const b=new THREE.Mesh(g,m);b.position.set(q*.13,.015,-.1);b.castShadow=true;e.actor.root.add(b);return b});e.actor.play('aim');e.script=ride;list.push(e);place(e,0,0);return e}
 function place(e,dt,du){const q=at(e.rs),f=e.rs-Math.round(e.rs),x=q.x+q.dx*f-q.dz*e.ru,z=q.z+q.dz*f+q.dx*e.ru,y=ground(x,z);if(e.last){const d=Math.hypot(x-e.last[0],z-e.last[1]);if(d>.4){for(const s of[-.12,.12])tracks.add(e.last[0]-q.dz*s,e.last[1]+q.dx*s,x-q.dz*s,z+q.dx*s,{w:.06,depth:.6,berm:.4,who:'soldier'});e.last=[x,z]}}else e.last=[x,z];
  e.pos.set(x,y,z);e.gy=y;e.yaw=Math.atan2(-q.dx,-q.dz)-clamp(du*.05,-.5,.5);e.actor.root.rotation.y=e.yaw;e.actor.root.rotation.z=clamp(-du*.03,-.3,.3);e.actor.setMove(0,0,true);e.eye.set(x,y+1.25,z)}
 function ride(e,dt){const A=ctx.ai.debug,P=ctx.player,k=along(P.pos.x,P.pos.z,e.ps??null,40);e.ps=k.s;const gap=k.s-e.rs;let du;
  if(e.rs>e.off||gap<-12||gap>160){e.gone+=dt;e.rv*=Math.exp(-dt*.5);du=e.side*7;e.actor.aimAt(null);if(e.gone>5){drop(e);return true}}
  else{const want=clamp(P.speed+(gap-(19+e.n%3*5))*.4,3,25);e.rv+=clamp(want-e.rv,-9*dt,6*dt);const w=at(e.rs).w*.62,tu=clamp(e.side*w*.55+Math.sin(ctx.time*.9+e.n*2)*w*.5,-w,w);du=clamp((tu-e.ru)*1.2,-6,6);
   e.actor.aimAt(A.P.chest);e.fireT-=dt;if(e.stagger>0){e.stagger-=dt;e.fireT=Math.max(e.fireT,.5)}if(e.fireT<=0&&P.alive&&gap>4&&gap<75&&A.los(e.eye,A.P.chest)){e.shots2||=2+(Math.random()*2|0);shoot(A,e,{hit:Math.random()<e.aim*(gap<30?1:.5)*(1-Math.min(.5,P.speed*.02)),damage:7});e.fireT=--e.shots2>0?.14:rnd(1.6,3)}}
  e.rs+=e.rv*dt;e.ru+=du*dt;place(e,dt,du);if(e.rv>7&&Math.random()<dt*20)S.weather?.spray(e.pos.x,e.pos.y+.02,e.pos.z,Math.sign(du||1)*.5,.2,.2,.35,v.set(0,0,0),.4,dt);return true}
 return{list,add(s,back,off,aim,side){const e=add(s,back,off,aim,side);e.aim=aim;return e},clear(){for(const e of list.slice())drop(e)},forget(){list.length=0;n=0},drop}}
