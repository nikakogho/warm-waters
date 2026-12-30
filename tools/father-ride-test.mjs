import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {installFatherRide} from '../src/city/father-ride.js';
const start=new V(-879,0,-343),home=new V(-125,0,-29);
function fixture(){
 const earned=new Set(),events={},cast=new Set(),lines=[];
 const body={pos:start.clone().add(new V(-4,0,0)),speed:0,U:new V(0,1,0),R:new V(1,0,0),B:new V(0,0,1),world:(v,o)=>o.copy(v).add(body.pos)};
 const k={id:'square-taxi',body},p={pos:body.pos.clone(),mode:'drive',alive:true};
 let occupant;
 const f={cars:[k],mine:k,inside:()=>false,canBoard:q=>q===k&&!occupant?null:'seat',
  board(q,actor,{who}){assert.equal(who,'otar');assert.equal(q,k);occupant=actor;return true},
  riding:actor=>actor===occupant?k:null,
  alight(q,opts){if(this.blocked&&!opts?.force)return false;assert.equal(q,k);
   const actor=occupant;occupant=null;actor.root.position.copy(q.body.pos).add(new V(1.5,0,0));
   events['vehicle:alight']({actor,pos:actor.root.position.clone(),why:f.mine?'asked':'left'});return true}};
 const c={progression:{claimed:key=>earned.has(key),award(key){assert.ok(!earned.has(key));earned.add(key)}},
  life:{},occupation:{},chapters:{},smuggling:{}};
 const g={city:c,player:p,vehicles:f,mission:{id:'stairs'},story:{roaming:true},bus:{on:(k,v)=>events[k]=v},
  actors:{spawn(_,opts){
   assert.equal(opts.look,'otarwell');const actor={root:{position:new V(),rotation:{}},setMove(){},play(){},setWeaponVisible(){},dispose(){cast.delete(actor)}};
   cast.add(actor);return actor
  }},ai:{alert:'calm'},physics:{lineOfSight:()=>true},nav:{path:(a,b)=>[a,b]},
  ui:{subtitle:(a,b)=>lines.push([a,b]),toast(){}},world:{uptown:{courtyards:[{id:'lermontovi',points:[start]}]},groundAt:()=>0}};
 const r=installFatherRide(g);
 const step=(n=1)=>{for(let j=0;j<n;j++)r.update(.1)};
 const horn=()=>events['vehicle:horn']({id:k.id});
 function free(){earned.add('baths:rescue:c0');step()}
 function board(){free();horn();step(50);assert.ok(r.active&&occupant);assert.equal(cast.size,1)}
 return {g,r,c,k,p,f,cast,lines,earned,events,step,horn,free,board,occupied:()=>!!occupant}
}
test('Only a rescued father and a quiet, stopped invitation start boarding',()=>{
 const {g,c,k,r,cast,free,horn,step}=fixture();
 step();assert.deepEqual(r.locations,[]);assert.equal(cast.size,0);
 c.chapters.running=true;free();assert.equal(cast.size,0);
 c.chapters.running=false;c.smuggling.phase='loaded';step();assert.equal(cast.size,0);
 c.smuggling.phase='ready';c.prisons={active:true};step();assert.equal(cast.size,0);
 c.prisons.active=false;step();assert.equal(cast.size,1);
 g.ai.alert='combat';horn();step(30);assert.ok(!r.active);
 g.ai.alert='calm';k.body.speed=5;horn();step(30);assert.ok(!r.active);
 k.body.speed=0;horn();step(4);k.body.speed=6;step(50);assert.ok(!r.active);
 assert.equal(cast.size,1)
});
test('Otar declines a temporary patrol truck even on resume',()=>{
 const {r,k,free,step,horn,occupied}=fixture();
 k.id='patrol-ride-shuttle';k.m={temporary:true,taken:true};
 free();horn();step(50);assert.ok(!r.active&&!occupied());
 r.restore({id:k.id,at:k.body.pos.toArray()});step();assert.ok(!r.active&&!occupied())
});
test('Parked car can be restored after the garage, never to a different car',()=>{
 const {r,p,f,k,board,events,step,occupied}=fixture();
 board();f.mine=null;p.mode='walk';f.alight(f.cars[0]);step();const s=r.snapshot();
 r.restore(s);events.reset();assert.ok(!occupied());step();assert.ok(r.active&&!occupied());
 r.restore({...s,id:'other'});step();assert.ok(!occupied());
 r.restore(s);k.wreck=true;step();assert.ok(!occupied())
});
test('A parked passenger waits for the driver, then leaves out of sight',()=>{
 const {p,f,c,r,board,step,occupied}=fixture();
 board();f.mine=null;p.mode='walk';f.alight(f.cars[0]);step(90);assert.ok(r.active&&!occupied());
 assert.match(r.target().label,/Return/);
 p.pos.x+=42;step();assert.ok(!occupied()&&!r.active&&!c.pin);
 assert.equal(r.locations[0].label,'Otar · Lermontovi')
});
test('A quiet doorstep pays once. The old road gets local turns after the junction',()=>{
 const {p,c,k,g,r,earned,step,board,lines,cast}=fixture();
 board();assert.equal(c.pin,r.target());
 const drive=(x,z)=>{k.body.pos.set(x,0,z);p.pos.copy(k.body.pos);step()};
 drive(-404,-180);assert.equal(c.pin,null);assert.ok(r.target().z>-180);
 k.body.speed=4;drive(home.x,home.z);assert.ok(r.active);
 k.body.speed=0;g.ai.alert='combat';step(6);assert.ok(r.active);
 g.ai.alert='calm';g.vehicles.blocked=true;step();assert.ok(r.active);
 g.vehicles.blocked=false;step(70);
 assert.equal(cast.size,1);assert.equal(lines.at(-1)[0],'Otar');
 assert.ok(earned.has('ride:otar')&&!r.active);assert.deepEqual(r.locations,[]);
 drive(start.x,start.z);assert.equal(cast.size,0)
});
test('The same father returns to the same taxi after a dismount. A wreck cannot pay',()=>{
 const {r,p,k,f,cast,earned,step,board,horn,occupied}=fixture();
 board();f.mine=null;p.mode='walk';f.alight(k);step();
 assert.equal(cast.size,1);assert.match(r.locations[0].label,/Waiting/);
 f.mine=k;p.mode='drive';horn();step(10);
 assert.ok(r.active&&occupied());assert.equal(cast.size,1);
 k.wreck=true;step();assert.ok(!occupied()&&!r.active);
 assert.equal(cast.size,1);assert.ok(!earned.has('ride:otar'))
});
test('The cold tap story requires travel and pauses under fire',()=>{
 const {p,g,k,board,step,lines}=fixture();board();
 step(150);assert.equal(lines.length,2);
 g.ai.alert='combat';
 for(let i=0;i<100;i++){p.pos.x++;k.body.pos.x++;step()}
 assert.equal(lines.length,2);g.ai.alert='calm';step(170);
 assert.deepEqual(lines.slice(2).map(([who])=>who),['Tako','Otar','Tako','Otar'])
});
test('Step from the real passenger exit when nav snaps the start into the car margin',()=>{
 const {g,p,k,f,cast,step,board}=fixture();board();
 k.body.pos.copy(home);p.pos.copy(home);
 g.nav.path=(a,b)=>[a.clone().add(new V(.35,0,-.16)),b];
 f.inside=q=>q.z<home.z+1;
 step(65);
 const [man]=cast;
 assert.ok(man.root.position.distanceTo(home)>6)
});

test('A new lift waits for the picket but Otar can reboard during an existing trip',()=>{
 const {g,r,free,horn,step,f,k,occupied}=fixture();
 let held=true;
 g.world.uptown.forts=[{...start,id:'test',label:'Picket',inside:()=>held}];
 free();assert.match(r.prompt().prompt,/Picket/);horn();step(50);
 assert.equal(occupied(),false);
 held=false;horn();step(50);assert.ok(occupied());
 f.alight(k);held=true;horn();step(50);assert.ok(occupied())
});
