// One Honest Frame. An extra street post owns the short work circuit.
// The camera reads the same two transforms as the visible props.
import * as T from 'three';
import {B} from '../actors/bones.js';
import {go,halt} from '../ai/move.js';
import {yawTo} from '../ai/types.js';
import {siteGuards} from './site-guards.js';
import {goodsBatch} from './goods-batch.js';

const id='frame-inspector';
function evidence(actor){
 const sleeve=goodsBatch(true),roll=goodsBatch(true);
 const tube=(b,y,r,h,c)=>b.add(new T.CylinderGeometry(r,r,h,18),0,y,0,c);
 tube(sleeve,0,.079,.168,0xfff9d5);
 for(const y of [-.074,.074])tube(sleeve,y,.081,.012,0x193e52);
 tube(sleeve,.045,.081,.012,0xe69b31);
 // A short bolt suspended horizontally by its tied canvas sling.
 const fabric=(x,r,w,c)=>roll.add(new T.CylinderGeometry(r,r,w,20),x,0,0,c,Math.PI/2);
 fabric(0,.122,.625,0xda1d29);
 for(const k of [-1,1]){
  fabric(.309*k,.123,.013,0x871229);
  fabric(.221*k,.125,.036,0xffd681);
  fabric(.319*k,.046,.014,0xa47b42);
  fabric(.328*k,.025,.005,0x261813);
  roll.box(0,.17,k*.061,.033,.176,.02,0xb58244,k*-.64)
 }
 const mat=new T.MeshBasicMaterial({vertexColors:true});
 const band=new T.Mesh(sleeve.finish(),mat),cloth=new T.Mesh(roll.finish(),mat);
 band.name='Inspection cuff';cloth.name='Seized cloth';
 cloth.rotation.y=Math.PI/2;actor.root.add(band,cloth);
 const cuff=new T.Vector3(),bolt=new T.Vector3(),wrist=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3(0,1,0);
 function pose(){
  const {X}=actor.rig,k=actor.scale||1;
  wrist.fromArray(X,B.handL*3);
  axis.fromArray(X,B.foreL*3).sub(wrist).normalize();
  band.position.copy(wrist).addScaledVector(axis,.118).multiplyScalar(k);
  band.quaternion.setFromUnitVectors(up,axis);band.scale.setScalar(k);
  cloth.position.copy(wrist).multiplyScalar(k);
  cloth.position.y-=.071*k+.24;
  band.getWorldPosition(cuff);cloth.getWorldPosition(bolt)
 }
 return {cuff,bolt,pose,show(on){
  cloth.visible=on;
  if(actor.rig?.X)pose()
 },dispose(){
  if(actor.afterPose===pose)actor.afterPose=null;
  band.removeFromParent();cloth.removeFromParent();
  band.geometry.dispose();cloth.geometry.dispose();mat.dispose()
 }}
}

export function frameInspector(g,site,s,cars){
 const {ai}=g,{tail,counter,desk}=site;
 const post={id,x:tail.x,y:tail.y,z:tail.z};
 const liberated=()=>!!g.city.territories?.liberated?.('rustaveli');
 const job=()=>s.started&&!s.departed&&!s.delivered&&!liberated();
 const guards=siteGuards(g,[post],()=>!job(),()=>{},()=>true,{
  detail:()=>[{id,type:'rifleman',pos:tail,yaw:yawTo(tail,counter)}],
  assign(m,e){e.frameInspector=true;e.chatCd=3}
 });
 let enemy=null,prop=null,leg=0,time=0,carrying=false,retry=0;
 const lost=()=>liberated()||guards.man(id).fallen;
 function ready(e){
  return e&&e.alive&&!e.yielded&&!e.held&&!e.disarmed&&!e.asleep&&!e.chat&&!e.script&&!e.egress&&
   !(e.turnT>0)&&!(e.stagger>0)&&e.state==='post'&&e.awareness<=.15&&ai.alert==='calm'&&job()
 }
 function release(){
  if(enemy?.duty===work){
   enemy.duty=null;
   if(enemy.actor.rig)enemy.actor.rig.parcelGrip=null;
   if(enemy.state==='post'&&enemy.alive&&!enemy.held){
    if(enemy.path||enemy.waiting)halt(ai.debug,enemy);
    enemy.faceYaw=null
   }
  }
  carrying=false;leg=time=0
 }
 function work(A,e,dt){
  if(!ready(e)){release();return false}
  e.chatCd=3;
  const goal=leg?counter:tail;
  if(e.waiting||e.path){
   const end=e.path?.at(-1);
   if(end&&end.distanceToSquared(goal)<.8**2&&A.paths.ok(goal.x,goal.y,goal.z))end.copy(goal);
   return
  }
  if(e.pos.distanceToSquared(goal)>.63**2){
   if(e.noPath){e.noPath=false;retry=1;release();return false}
   e.faceYaw=null;go(A,e,goal,1.12);return
  }
  time+=dt;
  const reach=leg?time>2.5:time<1.15;
  if(!leg&&time>.72)carrying=true;
  e.faceYaw=yawTo(e.pos,leg?(reach?desk:tail):(reach?site.truck:counter));
  if(e.actor.rig)e.actor.rig.parcelGrip=reach?'tailgate':'carry';
  if(time<(leg?3.2:3.45))return;
  if(leg){carrying=false;if(e.actor.rig)e.actor.rig.parcelGrip=null}
  leg=1-leg;time=0
 }
 function discard(){
  release();prop?.dispose();prop=null;enemy=null
 }
 function update(dt){
  if(!s.started&&!enemy)return;
  guards.update(dt,true);
  const current=guards.placed.get(id)||null;
  if(current!==enemy){discard();enemy=current}
  if(!enemy)return;
  const a=enemy.actor;
  if(!enemy.alive||enemy.yielded){
   release();prop?.dispose();prop=null;return
  }
  if(!prop&&a?.rig?.X&&a.root){
   prop=evidence(a);
   if(!a.afterPose)a.afterPose=prop.pose
  }
  retry=Math.max(0,retry-dt);
  if(!ready(enemy)||enemy.duty&&enemy.duty!==work)release();
  else if(!enemy.duty&&!retry&&!enemy.path&&!enemy.waiting)enemy.duty=work;
  prop?.show(carrying)
 }
 function restore(data=s.inspector){
  discard();retry=0;guards.restore(data)
 }
 function snapshot(){return s.inspector=guards.snapshot()}
 const working=()=>!!(carrying&&prop&&enemy?.duty===work&&ready(enemy));
 return {update,restore,snapshot,dispose:discard,
  get enemy(){return enemy},get working(){return working()},
  get cuff(){return working()?prop.cuff:null},get bolt(){return working()?prop.bolt:null},
  get lost(){return lost()},get waiting(){return !!(job()&&!enemy&&!lost())}
 }
}
