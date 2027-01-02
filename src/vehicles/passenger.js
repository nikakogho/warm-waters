// Somebody rides along with Tako: beside her in a car, behind her on the motorcycle.
//   S.canBoard(car,actor,{far})      null, or why not: 'seat' 'actor' 'wreck' 'fire' 'taken' 'aboard' 'crew' 'over' 'moving' 'rider' 'far'
//   S.board(car,actor,{who,far})     true when he sits. car: an entry of S.cars or its id. far: skip the distance check (loading a save)
//   S.alight(car,{force})            true when he stands outside. Refuses while the car rolls or without room; force always works
//   S.passenger(car), S.riding(actor)   {actor,who,car,leaving} or null, the car or null
// vehicle:board {id,who,actor}, vehicle:alight {id,who,actor,why,pos}; why: 'asked' 'left' 'far' 'thrown' 'wreck' 'reset' 'removed' 'gone'.
// The actor belongs to the caller, who must not move or pose him while he rides. Nothing here spawns, hurts or saves anybody.
import * as THREE from 'three';
import {B} from '../actors/bones.js';
import {I} from '../actors/poses.js';
import {CAR} from './tune.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v,damp=(k,dt)=>1-Math.exp(-k*dt),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Vehicle axes, heights above the ground. hip: hip joint; floor: under his soles; tip and bend: hips and spine, + leans back;
// feet and hands: [right,left]; knee and lift: how far the knees point outwards and up; roll: of the hands. duck: the same while Tako fires across him.
const SIT={tip:.20,bend:-.10,knee:-.10,lift:1,roll:-.7,flex:.15,curl:.35,duck:{tip:-.62,bend:-.80,head:.1}};
export const SEATS={
 saloon:{...SIT,tip:.15,bend:-.06,hip:[.38,.70,.13],floor:.60,feet:[[.47,.60,-.60],[.30,.60,-.58]],hands:[[.48,.87,-.13],[.28,.87,-.12]]},
 executive:{...SIT,hip:[.37,.59,.06],floor:.29,feet:[[.48,.29,-.61],[.27,.29,-.59]],hands:[[.48,.74,-.24],[.27,.74,-.24]]},
 offroader:{...SIT,hip:[.34,1.055,.017],floor:.698,feet:[[.44,.698,-.575],[.24,.698,-.55]],hands:[[.45,1.22,-.24],[.23,1.22,-.24]]},
 van:{...SIT,low:true,hip:[.397,.86,-.924],floor:.50,feet:[[.418,.51,-1.495],[.235,.51,-1.50]],hands:[[.53,1.04,-1.2],[.33,1.04,-1.2]]},
 crossover:{...SIT,hip:[.37,.62,.02],floor:.35,feet:[[.47,.35,-.576],[.27,.35,-.56]],hands:[[.48,.795,-.26],[.26,.795,-.26]]},
 estate:{...SIT,hip:[.37,.62,-.19],floor:.38,feet:[[.47,.38,-.792],[.27,.38,-.772]],hands:[[.48,.795,-.46],[.26,.795,-.46]]},
 goblin:{...SIT,low:true,hip:[.285,.275,.125],floor:.16,feet:[[.385,.16,-.57],[.185,.16,-.55]],hands:[[.385,.48,-.17],[.185,.48,-.17]],tip:.36},
 exotic:{...SIT,low:true,booster:.015,hip:[.36,.239,.135],floor:.17,feet:[[.46,.17,-.58],[.26,.17,-.55]],hands:[[.46,.46,-.18],[.26,.46,-.18]],tip:.36},
 coupe:{...SIT,low:true,hip:[.38,.30,.236],floor:.18,feet:[[.48,.18,-.49],[.28,.18,-.47]],hands:[[.49,.51,-.08],[.27,.51,-.07]]},
 hatch:{...SIT,hip:[.39,.77,.12],floor:.63,feet:[[.48,.63,-.68],[.31,.63,-.66]],hands:[[.49,.93,-.14],[.29,.93,-.13]]},
 tall:{...SIT,hip:[.38,1.12,-.80],floor:.61,feet:[[.47,.61,-1.42],[.30,.61,-1.40]],hands:[[.48,1.32,-1.06],[.28,1.32,-1.05]]},
 scout:{...SIT,hip:[.38,.85,.30],floor:.545,feet:[[.47,.545,-.36],[.30,.545,-.34]],hands:[[.48,1.00,.04],[.28,1.00,.05]]},
 shuttle:{...SIT,tip:.08,hip:[.51,1.86,-1.50],floor:1.38,feet:[[.61,1.38,-2.00],[.43,1.38,-1.98]],hands:[[.61,2.02,-1.74],[.41,2.02,-1.73]]},
 bike:{hip:[0,.99,.67],floor:.40,tip:-.06,bend:-.14,knee:1.1,roll:.1,flex:-.1,curl:.6,feet:[[.27,.40,.47],[-.27,.40,.47]],hands:[[.21,1.10,.42],[-.21,1.10,.42]],behind:true}
};
const SCOUTS=['sand','green','courier'];
export function seatOf(car){
 if(car?.m?.temporary)return null;
 const kit=car?.body?.kit;
 if(!kit)return SCOUTS.includes(car?.m?.paint??'sand')?SEATS.scout:null;
 const style=car.view?.style;
 if(style==='executive'||style==='coupe'||style==='exotic'||style==='goblin'||style==='crossover'||style==='estate'||style==='van'||style==='offroader')return SEATS[style];
 if(kit.military)return SEATS[kit.military]||null;
 return kit.bike?SEATS.bike:kit.hatch?SEATS.hatch:kit.tall?SEATS.tall:SEATS.saloon
}
export const RIDE={near:7,still:1,roll:1.5,apart:60}; // metres to the door; speeds for getting in and out; Tako is gone for good

// Holds the rig of one actor in a seat. The pose is solved around a still point, so speed never reaches his feet;
// limbs go to fixed places in the vehicle whatever his size. release() gives the rig back as it was.
export function hold(actor,seat){
 const r=actor.rig,s=actor.scale||1,names=['update','solve','ik','skirts'],own=names.map(n=>Object.hasOwn(r,n)?r[n]:null);
 const update=r.update.bind(r),solve=r.solve.bind(r),ik=r.ik.bind(r),was={vis:r.weaponVis,mode:r.mode,aim:r.aimOn,target:r.target};
 const still={position:new THREE.Vector3(),rotation:{y:0}},flat=(x,y)=>y,aim=new THREE.Vector3(),q=new THREE.Quaternion();
 // Short riders sit on the thicker part of the shallow supercar cushion.
 const [hx,height,hz]=seat.hip,hy=height+(s<.965?(seat.booster??0):0);
 const at=p=>[(p[0]-hx)/s,(p[1]-seat.floor)/s,(p[2]-hz)/s],feet=seat.feet.map(at),hands=seat.hands.map(at);
 // knees up, not apart, with the legs stretched out; a long skirt would balloon, so those stay low
 const lift=(r.spec?.lap&&!seat.low?Math.min(0,seat.lift):seat.lift)||0;
 // beside her he may talk with his hands; behind her he holds on
 const talking=()=>!!r.clip&&!seat.behind&&o.duck<.1;
 const armed=()=>!o.turret&&!seat.behind&&o.duck<.1&&o.shoot>.1;
 const o={duck:0,sway:0,nod:0,shoot:0,turret:false,turretIk:null,release(){
  names.forEach((n,i)=>{if(own[i])r[n]=own[i];else delete r[n]});
  r.resetStride();r.setMode(was.mode);r.weaponVis=was.vis;r.aimOn=was.aim;r.target=was.target
 }};
 r.resetStride();r.weaponVis=false;r.setMode('sit');r.aimOn=false;r.target=null;
 // In the low bucket seat the coat's back hem folds beneath the thighs.
 if(seat.low)r.skirts=()=>{r.set(B.skirtF,1.53,0,0);r.set(B.skirtB,1.55,0,0)};
 r.update=(dt,root,ground,lite)=>{
  still.rotation.y=o.turret?root.rotation.y:0;
  const t=r.target;if(t)r.target=o.turret?aim.copy(t).sub(root.position):aim.copy(t).sub(root.position).applyQuaternion(q.copy(root.quaternion).invert());
  update(dt,still,flat,true);r.target=t
 };
 r.solve=(...a)=>{
  if(o.turret)return solve(...a);
  const P=r.P,d=o.duck,D=seat.duck,mix=n=>D?seat[n]+(D[n]-seat[n])*d:seat[n],tip=mix('tip'),bend=mix('bend')+o.nod+.010*Math.sin(r.t*1.6),sh=armed()?o.shoot:0;
  P[I.hx]=P[I.hz]=P[I.hry]=P[I.hrz]=0;P[I.hy]=(hy-seat.floor)/s-.97;P[I.hrx]=tip;P[I.sx]=bend;P[I.sz]=o.sway+.22*sh;P[I.fr]=P[I.fl]=1;
  if(!talking()&&!sh){
   P[I.hdx]=-(tip+bend)*(1-d)*.85+(D?.head||0)*d;P[I.hdz]=-o.sway*.6;P[I.wr]=P[I.wl]=0;
   P[I.rroll]=seat.roll;P[I.lroll]=-seat.roll;P[I.rflex]=P[I.lflex]=seat.flex;P[I.rcurl]=P[I.lcurl]=seat.curl
  }
  P[I.frx]=feet[0][0];P[I.fry]=feet[0][1];P[I.frz]=feet[0][2];P[I.flx]=feet[1][0];P[I.fly]=feet[1][1];P[I.flz]=feet[1][2];P[I.frp]=P[I.flp]=seat.behind?0:.35;
  return solve(...a)
 };
 r.ik=(j,mid,l1,l2,x,y,z,kx,ky,kz,sgn)=>{
  if(o.turret)return o.turretIk?o.turretIk(ik,j,mid,l1,l2,x,y,z,kx,ky,kz,sgn):ik(j,mid,l1,l2,x,y,z,kx,ky,kz,sgn);
  const right=j===B.armR||j===B.thighR;
  if(j===B.thighR||j===B.thighL){kx+=(right?1:-1)*seat.knee;ky+=lift}
  else if(!talking()&&!armed())[x,y,z]=hands[right?0:1];
  return ik(j,mid,l1,l2,x,y,z,kx,ky,kz,sgn)
 };
 return o
}

export function createPassengers(ctx,S){
 const V=()=>new THREE.Vector3(),a=V(),b=V(),c=V(),list=[];
 const find=car=>typeof car==='string'?S.cars.find(k=>k.id===car):car,of=k=>list.find(r=>r.car===k)||null;
 const mounted=k=>['driver','gunner'].some(s=>k.crew?.[s]?.alive&&k.crew[s].ride);
 function canBoard(car,actor,{far=false}={}){
  const k=find(car),seat=k&&S.cars.includes(k)&&seatOf(k);
  if(!seat)return 'seat';
  if(!actor?.rig||!actor.root||actor.dead||actor.gone)return 'actor';
  if(k.wreck)return 'wreck';
  if(k.burning)return 'fire';
  if(of(k))return 'taken';
  if(list.some(r=>r.actor===actor))return 'aboard';
  if(mounted(k))return 'crew';
  if(k.body.down||k.body.U.y<.5)return 'over';
  if(k.body.speed>RIDE.still)return 'moving';
  if(seat.behind&&S.mine!==k)return 'rider';
  return !far&&actor.root.position.distanceTo(k.body.pos)>RIDE.near?'far':null
 }
 function board(car,actor,opts={}){
  if(canBoard(car,actor,opts))return false;
  const k=find(car),seat=seatOf(k),r={actor,who:opts.who??actor.key??'',car:k,seat,leaving:'',wait:0,pose:hold(actor,seat),fwd:k.body.fwd};
  list.push(r);actor.root.visible=true;settle(r);
  ctx.bus.emit('vehicle:board',{id:k.id,who:r.who,actor});return true
 }
 // into the seat, with the car as it is drawn in this frame
 function settle(r){
  const R=r.car.view.root,s=r.seat,root=r.actor.root;
  root.position.set(s.hip[0],s.floor-CAR.ride,s.hip[2]).applyQuaternion(R.quaternion).add(R.position);root.quaternion.copy(R.quaternion)
 }
 function clear(p,self){
  for(const k of S.cars)if(S.inside(p,k,.3))return false;
  for(const {mesh:m} of ctx.city?.life?.traffic||[])if(m?.visible&&Math.hypot(m.position.x-p.x,m.position.z-p.z)<2.6&&Math.abs(m.position.y-p.y)<2)return false;
  if(!S.mine&&ctx.player.pos.distanceToSquared(p)<.49)return false;
  for(const o of ctx.actors?.list||[])if(o!==self&&!o.dead&&o.root.visible&&o.root.position.distanceToSquared(p)<.3)return false;
  return true
 }
 // his own door first, then the back, then her side, then the front. Same tests as for Tako: flat ground, height to stand, nothing in between
 function spot(r,wide=0){
  const Q=r.car.body,M=ctx.player._?.move?.motor;if(!M)return null;
  const z0=r.seat.hip[2],[ex,ez]=Q.kit?.extents||[.9,2],from=Q.world(a.set(0,Q.kit?.military?1.6:1,z0),V());
  for(const m of [.5,.9,1.5,2.3]){const s=m+wide;
   for(const [x,z] of [[ex+s,z0],[ex+s,z0+1],[ex+s,z0-1],[0,ez+s],[-ex-s,z0+1],[-ex-s,z0],[-ex-s,z0-1],[0,-ez-s]]){
    c.copy(Q.B).setY(0).normalize();b.set(c.z,0,-c.x).multiplyScalar(x).addScaledVector(c,z).add(Q.pos);
    const g=M.down(b.x,Q.pos.y+1.3,b.z,4.5);if(!g||Math.abs(g.face.normal.y)<.75)continue;
    const p=new THREE.Vector3(b.x,g.point.y+.02,b.z);
    if(M.fits(p,1.78,.04)&&M.headroom(p,1.78)&&clear(p,r.actor)&&ctx.physics.lineOfSight(from,a.set(p.x,p.y+1.1,p.z)))return p
   }}
  return null
 }
 // the last resort is where Tako stands, then the ground under the car: never inside a wall
 function last(r){
  const P=ctx.player,Q=r.car.body.pos;if(!S.mine&&P.alive&&P.pos.distanceToSquared(Q)<64)return P.pos.clone();
  const g=ctx.physics.groundAt?.(Q.x,Q.z,Q.y+1);return V().set(Q.x,g?g.point.y:Q.y-CAR.ride,Q.z)
 }
 function out(r,why,p){
  const {actor,car:k}=r,root=actor.root;list.splice(list.indexOf(r),1);r.pose.release();
  if(p){a.copy(p).sub(k.body.pos);root.position.copy(p);root.rotation.set(0,Math.atan2(-a.x,-a.z),0)}
  ctx.bus.emit('vehicle:alight',{id:k.id,who:r.who,actor,why,pos:root.position.clone()});return true
 }
 const drop=(r,why,wide=0)=>out(r,why,r.actor.dead||r.actor.gone?null:wide&&spot(r,wide)||spot(r)||last(r));
 function alight(car,{force=false}={}){
  const r=of(find(car));if(!r)return false;if(force)return drop(r,'asked');if(r.car.body.speed>RIDE.roll)return false;
  const p=spot(r);return p?out(r,'asked',p):false
 }
 function tick(r,dt){
  const k=r.car,P=ctx.player,mine=S.mine===k,o=r.pose;
  if(r.actor.dead||r.actor.gone)return out(r,'gone',null);
  if(!S.cars.includes(k))return drop(r,'removed');
  if(k.wreck)return drop(r,'wreck',1.2);
  if(r.seat.behind&&k.body.down)return drop(r,'thrown');
  // Tako has left: he follows as soon as the car stands and there is room, and does not wait for ever
  if(mine)r.leaving='';else if(!r.leaving&&P.pos.distanceTo(k.body.pos)>RIDE.apart)r.leaving='far';
  if(r.leaving&&k.body.speed<RIDE.roll){
   const p=spot(r);if(p)return out(r,r.leaving,p);
   if((r.wait+=dt)>4)return drop(r,r.leaving)
  }else r.wait=0;
  if(!o.turret)settle(r);
  // thrown about a little, and out of the line of fire
  const f=k.body.fwd,acc=cl((f-r.fwd)/dt,-14,14),m=r.seat.behind?.3:1;r.fwd=f;
  o.nod+=(cl(acc*.012,-.13,.07)*m-o.nod)*damp(7,dt);
  o.sway+=(cl(-f*k.body.w.dot(k.body.U)*.012,-.10,.10)*m-o.sway)*damp(6,dt);
  let duck=0;
  if(mine&&r.seat.duck&&S.driver.gunOut&&!S.driver.post){a.set(0,0,1).applyQuaternion(k.view.root.quaternion);duck=wrap(P.yaw-Math.atan2(a.x,a.z))<-.4?1:0}
  o.duck+=(duck-o.duck)*damp(duck?16:5,dt)
 }
 const on=(e,f)=>ctx.bus.on(e,({id})=>{const r=list.find(q=>q.car.id===id);if(r)f(r)});
 on('vehicle:leave',r=>{r.leaving='left'});on('vehicle:thrown',r=>drop(r,'thrown'));on('vehicle:destroyed',r=>drop(r,'wreck',1.2));
 return {list,canBoard,board,alight,spot,passenger:car=>of(find(car)),riding:actor=>list.find(r=>r.actor===actor)?.car||null,
  clear(k,why){const r=of(k);if(r)drop(r,why)},
  update(dt){for(let i=list.length;i--;)tick(list[i],dt)},
  reset(){while(list.length)drop(list[0],'reset')}}
}
