import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installHijack} from '../src/vehicles/hijack.js';
import {installCapture,retire} from '../src/city/capture.js';
import {saveCars,restoreCars} from '../src/city/garage.js';
import {create,HULL} from '../src/vehicles/index.js';
import {Body} from '../src/vehicles/body.js';
import {variants} from '../src/vehicles/transport.js';

function fixture(){
 const bus=new Bus(),events=[],offers=new Set();
 bus.onError=e=>{throw Error(e)};
 const player={alive:true,mode:'walk',pos:new Vector3(),addInteractable(d){offers.add(d);return ()=>offers.delete(d)}};
 const traffic=['apc','truck','apc','truck'].map((army,i)=>{
  const mesh=new Group();mesh.position.set(i*70,5,9);mesh.rotation.y=.83;
  return {i,id:i<2?'boulevard-'+army:'patrol-x-'+i,mesh,army,extra:i>=2,away:false,wreck:false,driverOut:true,crew:{empty:true},speed:0,max:300,health:168,blind:1}
 });
 const g={bus,player,world:{uptown:{survey:true}},city:{life:{traffic}},ai:{enemies:[],alert:'calm'},state:'playing',story:{roaming:true}};
 const S=g.vehicles=create(g);
 S.driver={enter(k){events.push(['enter',k.id]);return true}};
 S.adopt=m=>{
  const body=new Body({},variants[m.paint]);body.place(m.pos,m.yaw);
  const k={body,id:m.id,m,view:{root:new Group()}};S.cars.push(k);return k
 };
 const capture=g.city.life.capture=installCapture(g,traffic,{manifest:[]},()=>{},{
  available:t=>!t.away&&!t.captured,take(t){events.push(['retire',t.id]);retire(t)}
 });
 bus.on('vehicle:seized',e=>events.push(['seized',e.id]));
 const H=g.city.hijack=installHijack(g);
 bus.emit('reset');H.update(.1);
 return {g,H,S,bus,events,offers,traffic,player,capture}
}

for(const [i,kind] of [[2,'apc'],[3,'shuttle']])test(kind+' retires once before entry and never becomes a saved vehicle',()=>{
 const {g,H,S,bus,events,offers,traffic,capture}=fixture(),t=traffic[i];
 const source=t.mesh.position.clone(),id='patrol-ride-'+kind;
 const use=[...offers].find(d=>d.id==='take-'+t.id);
 assert.ok(capture.canTake(t)&&use.enabled());
 assert.match(use.text,/Temporary .*until reload/);assert.deepEqual(use.pos,H.door(t));
 assert.ok(use.onUse());const [k]=S.cars;
 assert.deepEqual(events,[['retire',t.id],['seized',id],['enter',id]]);
 assert.equal(k.id,id);assert.equal(k.m.temporary,true);assert.equal(k.m.paint,kind);
 assert.ok(k.body.pos.equals(source));assert.equal(k.health,HULL.health*.56);assert.equal(k.blind,1);
 assert.ok(k.body.B.clone().negate().dot(new Vector3(0,0,1).applyQuaternion(t.mesh.quaternion))>.999);
 assert.ok(!use.enabled()&&!use.onUse());assert.equal(H.temporary(traffic[5-i]),false);
 assert.deepEqual(saveCars(S.cars),[]);assert.equal(H.snapshot(),null);
 k.health=11;k.body.pos.x+=9;k.wreck=true;
 S.reset();bus.emit('reset');H.update(.1);
 assert.equal(k.health,11);assert.ok(k.wreck);assert.equal(k.body.pos.x,source.x+9);
 assert.equal([...offers].filter(d=>d.id==='take-'+t.id).length,1);
 assert.equal(H.temporary(traffic[5-i]),false);
 const forged=[{id,health:HULL.health,rot:[0,0,0,1],at:[0,0,0]}];
 restoreCars(S.cars,forged);assert.equal(k.health,11);
 H.restore({survey:true,cars:forged});bus.emit('reset');
 assert.equal(S.cars.length,0);assert.ok(H.temporary(traffic[5-i]));
 assert.equal(g.city.hijack.snapshot(),null)
});

test('eligibility is rechecked at use and a failed handoff rolls back the new hull',()=>{
 const {H,S,offers,traffic,player,capture,events}=fixture(),t=traffic[2];
 const door=[...offers].find(d=>d.id==='take-'+t.id);
 for(const props of [{wreck:true},{speed:.21},{health:89},{driverOut:false},{crew:{empty:false}},{away:true}]){
  const prev={...t};Object.assign(t,props);
  assert.ok(!door.enabled()&&!door.onUse());Object.assign(t,prev)
 }
 t.health=90;assert.ok(door.enabled());
 player.handsBusy=true;assert.ok(!door.enabled()&&!door.onUse());player.handsBusy=false;
 player.mode='drive';assert.ok(!door.onUse());player.mode='walk';
 capture.takeTemporary=()=>false;
 assert.equal(H.seizeTemporary(t),null);assert.equal(S.cars.length,0);assert.deepEqual(events,[])
});
