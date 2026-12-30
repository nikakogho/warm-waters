// The cradle belongs to the Mast motor yard. Never register a fleet car or
// serialize the driver. The deck is a single level slab inside the perimeter.
import {Box3,Matrix4,Vector3,MathUtils,Ray} from 'three';
import {tankSeat} from '../vehicles/tank-seat.js';
import {walkerArt} from './base-walker-art.js';

const bounds=new Box3(new Vector3(-1.43,.14,-1.82),new Vector3(1.43,2.35,1.82));
const {clamp}=MathUtils;
export function installBaseWalker(g){
 const {city:c,player:p,bus,physics:ph,input:I}=g;
 const s=g.world?.uptown?.survey&&!g.replayId&&g.world.uptown.bases?.find(t=>t.district==='mast');
 if(!s){
  let archive;
  return {snapshot:()=>archive,restore:data=>{archive=data}}
 }
 const art=walkerArt(g),{root}=art,seat=tankSeat(g,root,'walker'),pos=root.position;
 root.visible=false;g.scene.add(root);
 const start=s.at(8,-6),heading=s.yaw+Math.PI/2,gate=s.at(0,27);
 const rear=new Vector3(),service=new Vector3(),front=new Vector3(),fwd=new Vector3();
 const next=new Vector3(),matrix=new Matrix4(),eye=new Vector3(),point=new Vector3();
 const legs=[-1,0,1].map(()=>({pos:new Vector3(),radius:1.19,height:2.35}));
 // Let the parked cab give real cover too. Only the occupied, powered
 // machine consumes armor. Shots underneath still pass between the legs.
 const cab=new Box3(new Vector3(-1,.83,-1.46),new Vector3(1,2.23,1.46));
 const ray=new Ray(),localHit=new Vector3(),rot=new Matrix4(),inv=new Matrix4(),marks=new WeakSet();
 const prior=g.vehicles.raycast;
 g.vehicles.raycast=function(o,d,max=500){
  const other=prior.call(this,o,d,max),limit=other?.distance??max;
  if(!root.visible||o.distanceToSquared(pos)>(limit+3)**2)return other;
  ray.origin.copy(o).sub(pos).applyMatrix4(inv);
  ray.direction.copy(d).transformDirection(inv);
  if(cab.containsPoint(ray.origin)||!ray.intersectBox(cab,localHit))return other;
  const distance=localHit.distanceTo(ray.origin);
  if(distance>=limit)return other;
  const hit=localHit.clone().applyMatrix4(rot).add(pos);
  const normal=new Vector3();
  if(Math.abs(localHit.x)>.9999)normal.x=Math.sign(localHit.x);
  else if(Math.abs(localHit.z)>1.4599)normal.z=Math.sign(localHit.z);
  else normal.y=localHit.y>1?1:-1;
  marks.add(hit);
  return {point:hit,distance,normal:normal.transformDirection(rot),surface:'metal'}
 };
 bus.on('impact',({point})=>{if(marks.has(point))damage(6)});
 const old=ph.walkCylinders,combined=[];
 ph.walkCylinders=()=>{
  const list=old?.call(ph);
  if(!root.visible||seat.seated||pos.distanceToSquared(p.pos)>64)return list;
  if(!list?.length)return legs;
  combined.length=0;combined.push(...list,...legs);return combined
 };
 const live=()=>g.mission.id==='stairs'&&g.story.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const unlocked=()=>!!s.state?.taken;
 const say=(line,kind)=>g.ui.toast(line,kind);
 const save=()=>c.requestSave?.();
 let hp,smokes,speed,ram,cloud,hum,warn,phase;
 function sync(){
  rot.makeRotationY(root.rotation.y);inv.makeRotationY(-root.rotation.y);
  fwd.set(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y));
  rear.copy(pos).addScaledVector(fwd,-1.9);
  service.set(-fwd.z*1.5,0,fwd.x*1.5).add(pos);
  for(let i=0;i<3;i++)legs[i].pos.copy(pos).addScaledVector(fwd,(i-1)*.64)
 }
 function fits(at,yaw,parked=false){
  const [x,z]=s.local(at.x,at.z);
  if(Math.abs(x)>51.5||Math.abs(z)>51.5)return false;
  matrix.makeRotationY(yaw).setPosition(at);
  if(ph.bvh?.intersectsBox(bounds,matrix))return false;
  if(parked||at===pos)return true;
  for(const k of g.vehicles?.cars||[]){
   const q=k.body;
   if(Math.abs(q.pos.y-at.y)>3||q.pos.distanceToSquared(at)>64)continue;
   const [w,l]=q.kit?.extents??[1,2.2];
   const dx=at.x-q.pos.x,dz=at.z-q.pos.z;
   if(Math.abs(dx*q.B.x+dz*q.B.z)<l+2&&Math.abs(dx*q.B.z-dz*q.B.x)<w+2&&at.distanceToSquared(q.pos)<pos.distanceToSquared(q.pos))return false
  }
  // Troops approaching the stopped machine can block a stride, not a retreat.
  for(const e of g.ai.enemies)if(e.alive&&!e.ride&&e.pos.distanceToSquared(at)<2.1**2&&
   e.pos.distanceToSquared(at)<e.pos.distanceToSquared(pos))return false;
  return true
 }
 function condition(){
  art.damaged?.(hp<=30);art.disable?.(!hp)
 }
 function stop(){
  if(seat.seated)seat.leave(true);
  speed=0
 }
 function restore(data){
  stop();root.visible=false;
  hp=Number.isInteger(data?.hp)?clamp(data.hp,0,100):100;
  smokes=Number.isInteger(data?.smokes)?clamp(data.smokes,0,2):2;
  speed=ram=cloud=hum=warn=phase=0;
  pos.copy(start);root.rotation.y=heading;
  if(Array.isArray(data?.pos)&&data.pos.length===3&&data.pos.every(Number.isFinite)&&Number.isFinite(data.yaw)){
   next.fromArray(data.pos);next.y=s.y;
   if(fits(next,data.yaw,true)){pos.copy(next);root.rotation.y=data.yaw}
  }
  sync();condition()
 }
 function snapshot(){
  return {pos:pos.toArray(),yaw:root.rotation.y,hp,smokes}
 }
 const ready=()=>root.visible&&live()&&!seat.seated&&!g.vehicles?.mine&&p.mode==='walk'&&p.alive&&p.grounded&&!p.handsBusy;
 function board(){
  if(!ready()||!hp||p.pos.distanceToSquared(rear)>2.3**2)return;
  if(!unlocked())return say('Find the walker codes in the Mast vault','warn');
  if(!seat.enter())return;
  speed=0;say('Engineering walker · W/S stride · A/D pivot · Space brake')
 }
 const shop=()=>ready()&&unlocked()&&s.state.captured&&(hp<100||smokes<2)&&g.ai.alert==='calm'&&!c.occupation?.wanted;
 function repair(){
  if(!shop()||p.pos.distanceToSquared(service)>2.3**2)return;
  if(!c.progression.spend(120))return say('Need ₾120','warn');
  hp=100;smokes=2;condition();save();say('Walker serviced · Two smoke canisters','good')
 }
 bus.on('reset',()=>{
  speed=0;
  p.addInteractable({id:'walker',kind:'fort',pos:rear,radius:2.2,hold:.9,once:false,
   text:'Board engineering walker',enabled(){
    this.text=!unlocked()?'Check walker controls':!hp?'Inspect disabled walker':'Board engineering walker';
    return ready()
   },onUse:()=>{
    if(!hp&&ready())say(s.state.captured?'Service the walker at its side panel':'Capture the base to repair the walker','warn');
    else board()
   }});
  p.addInteractable({id:'walker-service',kind:'fort',pos:service,radius:2.2,hold:1.6,once:false,
   text:'Repair walker and refill smoke · ₾120',enabled:shop,onUse:repair})
 });
 bus.on('vehicle:leave',({id})=>{
  if(id!=='walker')return;
  speed=0;g.ui.prompt?.(null);art.step(0,0,0);save()
 });
 function damage(amount){
  if(!hp||!seat.seated||!live())return;
  const before=hp;hp=Math.max(0,hp-amount);
  if(!hp){
   stop();say('Walker disabled · Get to cover','warn')
  }else if(before>30&&hp<=30)say('Hydraulics failing · Break sight','warn');
  if(!hp||before>30&&hp<=30)condition()
 }
 bus.on('player:damaged',e=>{
  if(e.type!=='explosion'&&(e.enemy||e.type==='bullet'))damage(e.type==='sniper'?15:6)
 });
 bus.on('explosion',e=>{
  if(!seat.seated||!e.pos||!(e.radius>0))return;
  point.copy(pos);point.y+=1.2;
  if(e.pos.distanceToSquared(point)<(e.radius+1)**2&&ph.lineOfSight(e.pos,point))damage(55)
 });
 function advance(dt){
  const turn=(Number(!!I.down('left'))-Number(!!I.down('right')))*1.45,yaw=root.rotation.y+turn*dt;
  const rotate=turn&&fits(pos,yaw);
  if(rotate)root.rotation.y=yaw;
  const goal=I.down('jump')?0:I.down('forward')?4.5:I.down('back')?-2.5:0;
  const accel=(goal?5:12)*dt;
  speed+=clamp(goal-speed,-accel,accel);
  if(speed){
   next.set(Math.sin(root.rotation.y)*speed*dt,0,Math.cos(root.rotation.y)*speed*dt).add(pos);
   if(fits(next,root.rotation.y))pos.copy(next);
   else{
    speed=0;
    if(warn<=0&&Math.abs(s.local(next.x,next.z)[1])>51.5){
     warn=4;say('Walker range ends at the perimeter','warn')
    }
   }
  }
  sync();art.step(dt,speed,rotate?turn:0);
  phase+=dt*(Math.abs(speed)+(rotate?Math.abs(turn)*1.12:0));
  if(phase>=.71){
   phase-=.71;g.audio?.playAt?.('step_metal',pos,{pitch:.56,volume:.54})
  }
  if((speed||rotate)&&(hum-=dt)<=0){
   hum=.85;g.ai.noise?.(pos,34,'engine')
  }
 }
 function strike(){
  ram=1.8;art.ram?.();
  front.copy(pos).addScaledVector(fwd,2.85);eye.copy(pos);eye.y+=1.1;
  g.audio?.playAt?.('impact_metal',front,{pitch:.58,volume:1.4});
  g.ai.noise?.(pos,55,'metal');
  const [x,z]=s.local(front.x,front.z);
  if(!s.state.open?.[2]&&Math.abs(x)<2.95&&Math.abs(z-27)<1.3&&Math.abs(fwd.dot(point.subVectors(gate,pos)))>1.4){
   c.bases.breach(s,2)
  }
  for(const e of g.ai.enemies){
   if(!e.alive||e.ride||e.held||e.yielded||e.tied||e.pos.distanceToSquared(front)>1.65**2)continue;
   point.copy(e.pos);point.y+=1;
   if(!ph.lineOfSight(eye,point))continue;
   g.ai.damage(e,{amount:70,by:'player',part:'body',weapon:'vehicle',point:point.clone(),dir:fwd.clone()});
   if(e.alive)e.stagger=Math.max(e.stagger||0,.85)
  }
 }
 function update(dt){
  if(dt<=0)return;
  root.visible=live()&&(seat.seated||pos.distanceToSquared(p.pos)<145**2);
  ram=Math.max(0,ram-dt);cloud=Math.max(0,cloud-dt);warn-=dt;
  if(!seat.seated)return;
  if(!root.visible||!hp||!p.alive||!unlocked())return stop();
  advance(Math.min(dt,.05));
  seat.update(dt,speed);if(!seat.seated)return;
  if(I.pressed('fire')&&!ram)strike();
  if(I.pressed('grenade')&&!cloud&&smokes&&c.steam?.screen(pos)){
   smokes--;cloud=5;save()
  }
  g.ui.prompt?.('[E] Exit · Hull '+hp+'% · [LMB] '+(ram?'Cycle '+ram.toFixed(1)+'s':'Ram')+
   ' · [G] Smoke ×'+smokes+(smokes&&cloud?' ('+Math.ceil(cloud)+' s)':''),null,{notice:true})
 }
 restore();
 return {update,restore,snapshot,root,rear,get hp(){return hp},get smokes(){return smokes},
  get seated(){return seat.seated},get available(){return !!hp&&unlocked()}}
}
