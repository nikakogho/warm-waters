import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Physics} from '../src/core/physics.js';
import {Motor} from '../src/player/motor.js';
import {Rig} from '../src/actors/rig.js';
import {B,NB} from '../src/actors/bones.js';
import {Body} from '../src/vehicles/body.js';
import {variants} from '../src/vehicles/transport.js';
import {CAR} from '../src/vehicles/tune.js';
import {createPassengers,seatOf,hold,SEATS} from '../src/vehicles/passenger.js';
const V=(...a)=>new T.Vector3(...a),KINDS=['sand','green','courier','sedan','taxi','compact','bus','truck','shuttle','bike'];
const box=(x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d));m.position.set(x,y,z);return m};
function person(scale=1){const root=new T.Group(),rig=new Rig({scale},new Float32Array(NB*16));root.rotation.order='YXZ';return {root,rig,scale,key:'someone',pose(dt=1/60){rig.dt=dt;rig.update(dt,root,(x,y)=>y,true)}}}
const joint=(a,b)=>V(...a.rig.X.slice(b*3,b*3+3)).multiplyScalar(a.scale).applyQuaternion(a.root.quaternion).add(a.root.position);
function place(paint='sedan',walls=[],at=V()){
 const physics=new Physics();physics.build([box(0,-.5,0,200,1,200),...walls]);
 const subs={},events=[],bus={on:(e,f)=>(subs[e]??=[]).push(f),emit:(e,d)=>{events.push([e,d]);for(const f of subs[e]||[])f(d)}};
 const player={pos:V(-30,0,0),alive:true,yaw:0,_:{move:{motor:new Motor(physics)}}},ctx={bus,physics,player,actors:{list:new Set()}},S={cars:[],mine:null,driver:{gunOut:false,post:false}};
 S.inside=(p,k,m=0)=>{const b=k.body.local(p,V()),[x,z]=k.body.kit?.extents||[.9,2];return Math.abs(b.x)<x+m&&Math.abs(b.z)<z+m&&b.y>-1.2&&b.y<1.6?b:null};
 const add=(id,paint,pos)=>{const k={id,m:{paint},body:new Body(physics,variants[paint]),view:{root:new T.Group()},wreck:false,burning:false};k.body.place(pos.clone().setY(CAR.ride),0);k.sync=()=>k.body.pose(1,k.view.root.position,k.view.root.quaternion);k.body.p0.copy(k.body.pos);k.sync();S.cars.push(k);return k};
 const car=add('car',paint,at),R=createPassengers(ctx,S),man=person();man.root.position.set(at.x+1.6,0,at.z);
 return {R,S,ctx,bus,events,car,man,add,player,last:()=>events.at(-1)[1],run(t){for(let i=0;i<t*60;i++)R.update(1/60)}}
}
test('a seat in every kind, none in the carrier',()=>{
 for(const p of KINDS)assert.ok(seatOf({m:{paint:p},body:{kit:variants[p]}}),p);
 assert.equal(seatOf({m:{paint:'apc'},body:{kit:variants.apc}}),null);assert.equal(seatOf(null)?.behind,undefined)
});
test('temporary patrol vehicles cannot board passengers even via a saved seat',()=>{
 for(const paint of ['shuttle','apc']){
  const {R,car,man}=place(paint);car.m.taken=car.m.temporary=true;
  assert.equal(R.canBoard(car,man),'seat');
  assert.equal(R.board(car.id,man,{far:true}),false)
 }
});
test('tall and short people keep hips, hands and soles in the same places, under the roof and inside the doors',()=>{
 for(const p of KINDS){const kit=variants[p],seat=seatOf({m:{paint:p},body:{kit}});
  for(const s of [.89,1,1.05]){const a=person(s);hold(a,seat);a.root.position.set(seat.hip[0],seat.floor,seat.hip[2]);for(let i=0;i<30;i++)a.pose();
   assert.ok(joint(a,B.hips).distanceTo(V(...seat.hip))<.02,p+' hip');
   for(const [i,b] of [B.handR,B.handL].entries())assert.ok(joint(a,b).distanceTo(V(...seat.hands[i]))<.03,p+s+' hand '+joint(a,b).toArray());
   for(const [i,b] of [B.footR,B.footL].entries()){const f=joint(a,b),q=seat.feet[i];assert.ok(Math.hypot(f.x-q[0],f.z-q[2])<.13&&f.y>q[1]&&f.y<q[1]+.2,p+s+' foot '+f.toArray())}
   const top=joint(a,B.head).y+.22*s;if(kit&&!kit.bike)assert.ok(top<kit.roof-.06,p+s+' roof '+top);
   // the headrest and the backrest of the saloon and taxi, coachwork.js; shoulders are about .13 thick behind the joint
   if(p==='sedan'||p==='taxi'){assert.ok(top<kit.roof-.12,p+s+' hair '+top);const b=joint(a,B.armR);assert.ok(b.z+.13*s<kit.eye[2]+.26,p+s+' shoulder '+b.z)}
   if(!seat.behind)for(let b=0;b<NB;b++)if(b!==B.weapon&&b!==B.mag){const x=joint(a,b).x;assert.ok(x>.02&&x<(kit?.extents[0]??.9)-.05,p+s+' joint '+b+' at '+x)}
  }}
});
test('refusals',()=>{
 const w=place(),{R,S,car,man}=w,why=(...a)=>R.canBoard(...a);
 assert.equal(why('nobody',man),'seat');assert.equal(why(car,null),'actor');assert.equal(why(car,{...man,dead:true}),'actor');
 car.wreck=true;assert.equal(why(car,man),'wreck');car.wreck=false;car.burning=true;assert.equal(why(car,man),'fire');car.burning=false;
 car.crew={driver:{alive:true,ride:{}}};assert.equal(why(car,man),'crew');car.crew=null;
 car.body.vel.z=-3;assert.equal(why(car,man),'moving');assert.equal(R.board(car,man),false);car.body.vel.z=0;
 man.root.position.x=40;assert.equal(why(car,man),'far');assert.equal(why(car,man,{far:true}),null);man.root.position.x=1.6;
 assert.ok(R.board('car',man,{who:'otar'}));assert.equal(why(car,person()),'taken');const b=w.add('two','taxi',V(6,0,0));assert.equal(why(b,man),'aboard');
 const m=place('bike');assert.equal(m.R.canBoard(m.car,m.man),'rider');m.S.mine=m.car;assert.equal(m.R.canBoard(m.car,m.man),null);m.car.body.down=1;assert.equal(m.R.canBoard(m.car,m.man),'over');
 assert.deepEqual([R.passenger(car).who,R.riding(man)===car,R.riding(person())],['otar',true,null])
});
test('he goes with the car, tilt and all, and speed does not reach his limbs',()=>{
 const w=place(),{R,S,car,man}=w;S.mine=car;R.board(car,man);w.run(.5);for(let i=0;i<30;i++)man.pose();
 const local=b=>car.view.root.worldToLocal(joint(man,b));car.view.root.updateMatrixWorld();const before=[B.head,B.handR,B.footL].map(local);
 car.body.pos.set(50,3,-20);car.body.q.setFromEuler(new T.Euler(.25,1.1,-.3));car.body.axes();car.sync();car.view.root.updateMatrixWorld();R.update(1/60);man.pose();
 [B.head,B.handR,B.footL].map(local).forEach((p,i)=>assert.ok(p.distanceTo(before[i])<.03,i+' moved '+p.distanceTo(before[i])))
});
test('out through his own door, else elsewhere, else not at all until forced',()=>{
 let w=place();w.R.board(w.car,w.man);w.car.body.vel.z=-5;assert.equal(w.R.alight(w.car),false);w.car.body.vel.z=0;assert.ok(w.R.alight(w.car));
 let p=w.man.root.position;assert.ok(p.x>1.2&&p.x<2&&Math.abs(p.y)<.05,p.toArray());assert.equal(w.last().why,'asked');assert.equal(w.R.passenger(w.car),null);assert.equal(w.R.alight(w.car),false);
 w=place('sedan',[box(1.2,1,0,.3,2,30)]);w.R.board(w.car,w.man);assert.ok(w.R.alight(w.car));assert.ok(w.man.root.position.x<.7,'wall '+w.man.root.position.toArray());
 // another car stands at his door
 w=place();w.add('b','sedan',V(2.1,0,0));w.R.board(w.car,w.man);assert.ok(w.R.alight(w.car));assert.ok(!w.S.cars.some(k=>w.S.inside(w.man.root.position,k,.25)));
 // walled in on all sides, no roof needed
 const pen=[box(1.2,1,0,.3,2,8),box(-1.2,1,0,.3,2,8),box(0,1,2.6,3,2,.3),box(0,1,-2.6,3,2,.3)];
 w=place('sedan',pen);w.R.board(w.car,w.man);assert.equal(w.R.alight(w.car),false);assert.ok(w.R.passenger(w.car));w.player.pos.set(3,0,0);assert.ok(w.R.alight(w.car,{force:true}));assert.ok(w.man.root.position.distanceTo(w.player.pos)<.1)
});
test('Tako leaves, he follows when the car stands',()=>{
 const w=place();w.S.mine=w.car;w.R.board(w.car,w.man);w.run(1);assert.ok(w.R.passenger(w.car));
 w.car.body.vel.z=-6;w.S.mine=null;w.player.pos.set(-1.6,0,0);w.bus.emit('vehicle:leave',{id:'car'});w.run(1);assert.ok(w.R.passenger(w.car));w.car.body.vel.z=0;w.run(.1);
 assert.equal(w.last().why,'left');assert.ok(w.man.root.position.distanceTo(w.player.pos)>.7);
 const q=place();q.R.board(q.car,q.man);q.run(1);assert.ok(q.R.passenger(q.car));q.player.pos.set(90,0,0);q.run(.1);assert.equal(q.last().why,'far')
});
test('wreck, fall, reset, removal and death',()=>{
 for(const [why,f] of [['wreck',w=>{w.car.wreck=true;w.bus.emit('vehicle:destroyed',{id:'car'})}],['thrown',w=>w.bus.emit('vehicle:thrown',{id:'car'})],['reset',w=>w.R.reset()],['reset',w=>w.R.clear(w.car,'reset')],['removed',w=>w.S.cars.length=0],['gone',w=>w.man.dead=true]]){
  const w=place();w.S.mine=w.car;w.R.board(w.car,w.man);const own=Object.keys(w.man.rig).filter(k=>['update','solve','ik'].includes(k));assert.equal(own.length,3);f(w);w.run(.05);
  assert.equal(w.R.list.length,0,why);assert.deepEqual(w.events.filter(e=>e[0]==='vehicle:alight').map(e=>e[1].why),[why]);assert.ok(!Object.hasOwn(w.man.rig,'update'));
  if(why!=='gone'){assert.ok(Math.abs(w.man.root.position.y)<.05,why);assert.equal(w.man.root.rotation.x+w.man.root.rotation.z,0)}
  if(why==='wreck')assert.ok(w.man.root.position.distanceTo(w.car.body.pos)>2.2)}
});
test('the rig comes back as it was',()=>{
 const w=place(),r=w.man.rig,mine=r.update.bind(r),look=V(1,2,3);r.update=mine;r.setMode('bound');r.weaponVis=true;r.target=look;w.R.board(w.car,w.man);assert.equal(r.mode,'sit');w.R.alight(w.car);
 assert.equal(r.update,mine);assert.ok(!Object.hasOwn(r,'solve'));assert.deepEqual([r.mode,r.weaponVis,r.target===look],['bound',true,true]);
 for(let i=0;i<60;i++)w.man.pose();assert.ok(Math.abs(joint(w.man,B.hips).y-.97)<.06)
});
test('he bends below the window only while Tako fires across him',()=>{
 const w=place();w.S.mine=w.car;w.R.board(w.car,w.man);const head=()=>{w.run(.6);for(let i=0;i<40;i++)w.man.pose();return joint(w.man,B.head).y};
 const up=head();w.S.driver.gunOut=true;w.player.yaw=.9;assert.ok(Math.abs(head()-up)<.03);w.player.yaw=-1.2;const low=head();assert.ok(low<1.1&&low<up-.25,up+' '+low);w.S.driver.gunOut=false;assert.ok(Math.abs(head()-up)<.03)
});
