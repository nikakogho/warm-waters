import {tankCommand} from './tank-command.js';
import {Vector3,Raycaster,MathUtils} from 'three';
import {buildTank,lowest,TANK} from '../vehicles/tank-art.js';
import {tankSolid} from './tank-solid.js';
import {clearSight} from './street-sight.js';

const axis=TANK.ring[1]+TANK.trunnion[1];
const clamp=MathUtils.clamp,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function blastLoss(local,radius){
 if(!(radius>0))return 0;
 const side=Math.max(0,Math.abs(local.x)-1.8),end=Math.max(0,Math.abs(local.z)-3.5);
 const d=Math.hypot(side,end,Math.max(0,local.y-TANK.top,-local.y));
 const power=radius>=7.5?165:72;
 return Math.ceil(power*(local.z< -2?1.45:local.z>2?.62:1)*Math.max(0,1-d/radius))
}
export function installTank(g){
 const f=g.world.uptown?.forts?.find(q=>q.id==='barracks');
 if(!f||!g.world.uptown.survey){
  let archive;return {snapshot:()=>archive,restore:s=>{archive=s}}
 }
 const {player:p,city,bus,weapons:w}=g,art=buildTank(),{root,turret,muzzle,barrel,roll}=art;
 const forts=city.forts,solid=tankSolid(g,root,TANK),ray=new Raycaster(),rear=new Vector3(),eye=new Vector3(),aim=new Vector3(),tip=new Vector3();
 const heading=f.yaw+Math.PI/2,site=forts.sites.find(q=>q.id==='barracks');
 const live=()=>g.story.roaming&&g.mission.id==='stairs'&&!city.chapters?.inside&&!g.metro?.active;
 const active=()=>hp>0&&!disabled&&!site.captured;
 let hp,x,disabled,sign,alert,scan,seen,lock,reload,warn,smoke,round;
 root.visible=false;root.rotation.y=heading;g.scene.add(root);
 const prior=g.vehicles.raycast,driver=tankCommand(g,art,solid,f,rear,prior.bind(g.vehicles));
 const save=()=>city.requestSave?.();
 function place(next){
  root.position.copy(next);rear.copy(f.at(x+TANK.keypad[2]-.25,10.45,TANK.keypad[1]));solid.update()
 }
 function restore(s){
  hp=Number.isFinite(s?.hp)?clamp(s.hp,0,300):300;
  disabled=!!s?.disabled;x=Number.isFinite(s?.x)?clamp(s.x,5,13):9;
  sign=1;seen=false;alert=scan=lock=reload=warn=smoke=0;round=null;
  turret.rotation.y=-Math.PI/2;barrel.rotation.x=active()?-.025:.085;
  root.rotation.set(0,heading,0);place(f.at(x,10.45));root.visible=false;
  driver.restore(disabled?s?.ride:null)
 }
 restore();
 const alarm=()=>{if(active())alert=18};
 bus.on('city:fortAlarm',e=>{if(e.id==='barracks')alarm()});
 bus.on('shot',e=>{
  if(e.by==='player'&&root.visible&&!e.suppressed&&e.pos?.distanceToSquared(root.position)<65**2)alarm()
 });
 bus.on('reset',()=>{
  if(g.mission.id!=='stairs')return;
  driver.prompts(()=>root.visible&&disabled&&hp>0);
  p.addInteractable({id:'tank-interlock',kind:'fort',pos:rear,once:false,radius:2.1,hold:2.4,
   text:'Use armor codes · Shut down tank',enabled:()=>root.visible&&active()&&forts.armorCodes&&p.mode==='walk'&&p.grounded&&!p.handsBusy,
   onUse:()=>{if(!active()||!forts.armorCodes)return;disabled=true;barrel.rotation.x=Math.min(.075,lowest(turret.rotation.y));
    g.ui.toast('Tank shut down · Hold E again at the rear to board','good');save()}})
 });
 function hit(o,d,max){
  if(!root.visible||o.distanceToSquared(root.position)>(max+7)**2)return null;
  ray.set(o,d);
  // Reject stray rays before visiting the track and wheel instances.
  if(ray.ray.distanceSqToPoint(root.position)>49)return null;
  ray.far=max;ray.near=.005;root.updateWorldMatrix(true,true);
  return ray.intersectObject(root,true)[0]
 }
 const marks=new WeakSet();
 g.vehicles.raycast=function(o,d,max=500){
  const other=prior.call(this,o,d,max),h=hit(o,d,other?.distance??max);
  if(!h)return other;
  marks.add(h.point);
  return {distance:h.distance,point:h.point,normal:h.face.normal.clone().transformDirection(h.object.matrixWorld),surface:'metal'}
 };
 bus.on('impact',({point})=>{
  if(!marks.has(point))return;
  if(driver.seated&&hp){
   // Small arms wear down captured armor during prolonged exposure.
   hp=Math.max(0,hp-1);
   if(!hp){driver.stop();smoke=0;g.ui.toast('Tank knocked out','warn');save()}
   return
  }
  if(!active())return;
  alarm();
  if(warn<=0){warn=6;g.ui.toast('Armored · Use explosives or steal the codes','warn')}
 });
 bus.on('explosion',({pos,radius,by})=>{
  if(!root.visible||!hp||!(radius>0)||pos.distanceToSquared(root.position)>(radius+5)**2)return;
  const center=root.position.clone();center.y+=1.2;
  if(!g.physics.lineOfSight(pos.clone().lerp(center,.06),center))return;
  const loss=blastLoss(root.worldToLocal(pos.clone()),radius);
  if(!loss)return;
  hp=Math.max(0,hp-loss);alarm();
  if(!hp){if(driver.seated)driver.stop();barrel.rotation.x=Math.min(.085,lowest(turret.rotation.y));smoke=0;w.fx.explosion(center,5);g.ui.toast('Garrison tank destroyed','good')}
  else if(by==='player')g.ui.toast('Tank armor · '+Math.ceil(hp/3)+'%','warn');
  save()
 });
 function update(dt){
  if(dt<=0)return;
  if(round&&(round.left-=dt)<=0){
   const impact=round.pos;round=null;
   if(live()){
    const ai=g.ai.debug,prior=ai.ownBlast;
    try{ai.ownBlast=true;w.explode(impact,6,172,'enemy')}finally{ai.ownBlast=prior}
   }
  }
  const distance=p.pos.distanceToSquared(root.position);
  root.visible=distance<175**2&&live();
  if(driver.claimed)driver.update(dt,hp,root.visible);
  if(!root.visible){seen=false;lock=alert=0;return}
  if(hp<120&&(smoke-=dt)<=0){smoke=.32;eye.copy(root.position);eye.y+=TANK.deck+.1;w.fx.smoke(eye,1.2,.6)}
  if(!active())return;
  if(distance>105**2){seen=false;lock=0;alert=Math.max(0,alert-dt);return}
  alert-=dt;warn-=dt;reload-=dt;
  const enemy=alert>0||site.alarmRaised||forts.restricted('barracks',p.pos);
  if(!enemy&&hp>110&&distance<80**2&&p.pos.distanceToSquared(rear)>3.6**2){
   const nx=clamp(x+sign*dt*1.45,5,13),next=f.at(nx,10.45);
   if(!solid.blocked(next)){roll(nx-x,nx-x);x=nx;place(next)}
   if(x===5||x===13)sign=x===5?1:-1
  }
  if((scan-=dt)<=0){
   scan=.12;eye.copy(root.position);eye.y+=TANK.top-.4;
   const target=p.eye(),bearing=Math.atan2(target.x-eye.x,target.z-eye.z);
   seen=enemy&&!p.hidden&&p.alive!==false&&distance<82**2&&
    (alert>0||site.alarmRaised||Math.abs(wrap(bearing-heading-turret.rotation.y))<.86)&&clearSight(g,eye,target);
   if(seen)aim.copy(target)
  }
  const dx=aim.x-root.position.x,dz=aim.z-root.position.z,r=Math.hypot(dx,dz);
  const turn=wrap((seen?Math.atan2(dx,dz)-heading:-Math.PI/2)-turret.rotation.y);
  turret.rotation.y+=clamp(turn,-1.22*dt,1.22*dt);
  const pitch=seen?Math.atan2(root.position.y+axis-aim.y,r):-.025;
  barrel.rotation.x=clamp(pitch,TANK.pitch[0],lowest(turret.rotation.y));
  if(!seen||Math.abs(turn)>.06||reload>0||r<16||Math.abs(pitch-barrel.rotation.x)>.018){lock=0;return}
  if(lock===0)g.ui.toast('Tank taking aim · Break sight','warn');
  if((lock+=dt)<1.18)return;
  muzzle.getWorldPosition(tip);
  eye.copy(root.position);eye.y+=axis;
  if(!g.physics.lineOfSight(eye,tip)||!clearSight(g,tip,aim)||g.ai.enemies.some(e=>e.alive&&e.pos.distanceToSquared(aim)<7**2)){
   lock=0;reload=.6;return
  }
  const dir=aim.clone().sub(tip).normalize(),time=tip.distanceTo(aim)/94;
  w.fx.worldFlash(tip,dir,3);w.fx.tracer(tip,aim,{speed:94,width:.07,len:3});
  g.audio?.playAt?.('shot_lmg',tip,{pitch:.55,volume:1.5});
  round={pos:aim.clone(),left:time};reload=5.5;lock=0;
  bus.emit('tank:fire',{pos:tip.clone(),target:aim.clone()})
 }
 return {root,update,restore,get interlock(){return rear},get seated(){return driver.seated},get active(){return active()},snapshot:()=>({hp,x,disabled,...(driver.claimed?{ride:driver.snapshot()}:{})}),
  scan(o,d,max){const h=hit(o,d,max);if(!h||city.steam?.blocks?.(o,h.point))return null;
   return {distance:h.distance,label:!hp?'Tank · Wreck':disabled?'T-90A · Board at rear':!active()?'Tank · Secured':'Tank · '+Math.ceil(hp/3)+'% · '+(forts.armorCodes?'Use rear interlock':'Blast the rear armor')}}
 }
}
