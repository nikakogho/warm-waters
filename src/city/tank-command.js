import {Vector3,Quaternion,MathUtils} from 'three';
import {lowest,TANK} from '../vehicles/tank-art.js';
import {tankSeat} from '../vehicles/tank-seat.js';
import {tankMotion} from '../vehicles/tank-motion.js';
import {tankSight} from '../ui/tank-sight.js';

const FULL=6,clamp=MathUtils.clamp;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function readRide(s){
 if(!s||!Array.isArray(s.pos)||s.pos.length!==3||!s.pos.every(n=>Number.isFinite(n)&&Math.abs(n)<20000)||
    !Number.isFinite(s.yaw)||!Number.isInteger(s.shells)||s.shells<0||s.shells>FULL)return null;
 return {pos:s.pos.slice(),yaw:wrap(s.yaw),shells:s.shells,reload:clamp(Number(s.reload)||0,0,5)}
}

// A single captured hull stays where it was left. Crew seats, transient sight
// data and an in-flight shell never travel through the campaign checkpoint.
export function tankCommand(g,art,solid,home,rear,vehicles){
 const {root,turret,barrel,muzzle,roll}=art,{input:I,physics,city,player,bus,weapons:w}=g;
 const seat=tankSeat(g,root),motion=tankMotion(g,root,roll);
 const local=new Vector3(),inverse=new Quaternion();
 const tip=new Vector3(),dir=new Vector3(),breech=new Vector3(),point=new Vector3(),yaxis=new Vector3(0,1,0);
 let hud,ride=false,shells=FULL,reload=0,notice=0,shell=null,scan=0,block=false,hum=0;
 const save=()=>city.requestSave?.();
 function parked(){
  rear.set(0,TANK.keypad[1],TANK.keypad[2]-.25).applyAxisAngle(yaxis,root.rotation.y).add(root.position);
  solid.update()
 }
 bus.on('vehicle:leave',({id})=>{if(id==='tank')hud?.hide()});
 bus.on('reset',()=>hud?.hide());
 function stop(){
  if(seat.seated)seat.leave(true);
  hud?.hide()
 }
 function restore(data){
  stop();shell=null;const s=readRide(data);ride=!!s;
  shells=s?.shells??FULL;reload=s?.reload??0;scan=notice=hum=0;
  if(s){root.position.fromArray(s.pos);root.rotation.y=s.yaw;if(physics.bvh)motion.reset();parked()}
 }
 function board(){
  if(!seat.enter())return false;
  if(!ride){turret.rotation.y=0;barrel.rotation.x=0}
  ride=true;motion.reset();hud??=tankSight(g);scan=notice=0;
  g.ui.toast('T-90A · W/S drive · A/D turn · Mouse aims','good');
  save();return true
 }
 function trace(o,d,range){
  const world=physics.raycast(o,d,range),car=vehicles(o,d,world?.distance??range);
  return g.ai.raycast(o,d,car?.distance??world?.distance??range)??car??world
 }
 function fly(dt){
  if(!shell)return;
  const {pos,dir}=shell,step=Math.min(shell.left,dt*105),h=trace(pos,dir,step);
  pos.addScaledVector(dir,h?.distance??step);
  if(h){
   const at=pos.clone().addScaledVector(dir,-.14);shell=null;
   w.explode(at,8,310,'player')
  }else if((shell.left-=step)<=0)shell=null
 }
 function gun(dt,hp){
  // Aim in the tilted hull frame on hills and across kerbs.
  const d=local.copy(seat.direction).applyQuaternion(inverse.copy(root.quaternion).invert());
  const yaw=Math.atan2(d.x,d.z);
  turret.rotation.y+=clamp(wrap(yaw-turret.rotation.y),-1.65*dt,1.65*dt);
  const pitch=clamp(-Math.asin(clamp(d.y,-1,1)),TANK.pitch[0],lowest(turret.rotation.y));
  barrel.rotation.x+=clamp(pitch-barrel.rotation.x,-dt,dt);
  const fire=I.pressed('fire')||I.down('fire');
  if((scan-=dt)<=0||fire&&shells&&reload<=0){
   scan=.06;muzzle.getWorldPosition(tip);muzzle.getWorldDirection(dir);
   barrel.getWorldPosition(breech);
   const h=trace(tip,dir,280);
   point.copy(tip).addScaledVector(dir,h?.distance??280);
   block=!physics.lineOfSight(breech,tip)||!!vehicles(breech,dir,tip.distanceTo(breech));
  }
  if(fire&&reload<=0){
   if(block||!shells){
    if(notice<=0){notice=3;g.ui.toast(block?'Barrel obstructed':'Empty · Resupply at the liberated Garrison','warn')}
   }else{
    shells--;reload=4.6;
    shell={pos:tip.clone(),dir:dir.clone(),left:280};
    w.fx.worldFlash(tip,dir,3);w.fx.tracer(tip,point,{speed:105,width:.07,len:3});
    bus.emit('shot',{by:'player',pos:tip.clone(),dir:dir.clone(),weapon:'launcher',loudness:160,suppressed:false});
    bus.emit('tank:fire',{by:'player',pos:tip.clone(),target:point.clone()});
    save()
   }
  }
  hud.update(motion.speed,hp,shells,reload,point,block)
 }
 function update(dt,hp,live){
  reload=Math.max(0,reload-dt);notice-=dt;
  if(!live){shell=null;if(seat.seated)stop();return}
  fly(dt);
  if(!seat.seated)return;
  if(!hp||!player.alive){stop();return}
  const brake=I.down('jump');
  motion.update(dt,Number(!!I.down('forward'))-Number(!!I.down('back')),Number(!!I.down('right'))-Number(!!I.down('left')),brake);
  parked();
  seat.update(dt,motion.speed);
  if(!seat.seated){hud.hide();motion.reset();save();return}
  if(Math.abs(motion.speed)>1&&(hum-=dt)<=0){hum=1;g.ai.noise?.(root.position.clone(),34,'engine')}
  gun(dt,hp)
 }
 function prompts(allowed){
  const ready=()=>allowed()&&!seat.seated&&player.mode==='walk'&&player.grounded&&!player.carrying&&!player.handsBusy;
  player.addInteractable({id:'tank-board',kind:'vehicle',pos:rear,radius:2.15,hold:1.1,once:false,
   text:'Take command · T-90A',enabled:ready,onUse:()=>{if(ready())board()}});
  // Restock from the flag instead of competing with boarding at the rear.
  const supply=()=>ride&&shells<FULL&&city.forts.has('barracks')&&!city.occupation?.wanted&&
   g.ai.alert==='calm'&&ready()&&home.flag.distanceToSquared(root.position)<35**2;
  player.addInteractable({id:'tank-rearm',kind:'fort',pos:home.flag,radius:2.6,hold:1.6,once:false,
   text:'Restock tank · ₾120',enabled:supply,onUse:()=>{
    if(!supply())return;
    if(!city.progression.spend(120))return g.ui.toast('Need ₾120','warn');
    shells=FULL;g.ui.toast('Tank restocked · 6 shells','good');save()
   }})
 }
 return {restore,update,prompts,stop,get seated(){return seat.seated},get claimed(){return ride},
  snapshot:()=>ride?{pos:root.position.toArray(),yaw:root.rotation.y,shells,reload}:undefined}
}
