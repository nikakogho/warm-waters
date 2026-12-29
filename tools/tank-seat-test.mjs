import {EventEmitter} from 'node:events';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {tankSeat} from '../src/vehicles/tank-seat.js';
import {createView} from '../src/player/view.js';
import {createHealth} from '../src/player/health.js';

function rig(){
 const v=()=>new THREE.Vector3(),keys=new Set(),root=new THREE.Group();
 const p={pos:v(),vel:v(),alive:true,grounded:true,mode:'walk',health:100,maxHealth:100,
  teleport(q,yaw){this.pos.copy(q);this.yaw=yaw;this.vel.set(0,0,0)}};
 const weapons={viewRoot:{visible:true},setHidden(on){this.hidden=on}};
 const g={player:p,THREE,settings:{fov:75},camera:new THREE.PerspectiveCamera(75),state:'playing',weapons,bus:new EventEmitter(),
  setState(state){g.state=state;g.bus.emit('state',{state})},
  input:{pressed:k=>keys.has(k),down:k=>keys.has(k),dx:0,dy:0},
  physics:{raycast:()=>null,lineOfSight:()=>true}};
 const motor={down:()=>({point:v(),face:{normal:v().set(0,1,0)}}),fits:()=>true,headroom:()=>true};
 const move={motor},view=createView(g,p,move);
 p._={move,view,hands:{root:{visible:true},reset(){weapons.setHidden(false)}}};
 createHealth(g,p,view);view.reset();
 const seat=tankSeat(g,root);
 return {g,p,root,seat,keys,motor,view}
}

test('tank chase obeys mouse, zoom, wall occlusion and the transformed hull',()=>{
 const {g,p,root,seat,keys,view}=rig();
 root.rotation.y=Math.PI/2;assert.ok(seat.enter());
 assert.equal(p.mode,'drive');assert.equal(g.weapons.hidden,true);assert.equal(g.weapons.viewRoot.visible,false);
 assert.ok(Math.abs(seat.direction.length()-1)<1e-6&&seat.direction.x>.97);
 assert.ok(g.camera.position.x< -8);
 root.position.set(17,2,3);g.input.dx=100;view.look(.05);
 seat.update(.05,7);assert.ok(p.pos.equals(root.position));assert.ok(Math.abs(p.vel.x-7)<1e-6);
 assert.ok(Math.abs(seat.direction.z)>.15);
 keys.add('aim');seat.update(.5,0);assert.ok(g.camera.fov<40);
 keys.clear();g.physics.raycast=()=>({distance:1.25});seat.update(.5,0);
 assert.ok(g.camera.position.distanceTo(root.position)<3.5);
 assert.ok(seat.leave());assert.equal(p.cam,null);assert.ok(Math.abs(g.camera.fov-75)<1e-5);
 assert.equal(g.weapons.hidden,false)
});
test('exit waits for a stop and a free side with ground and a clear path',()=>{
 const {seat,keys,motor,p,g}=rig();keys.add('interact');seat.enter();seat.update(.2,0);assert.ok(seat.seated);
 seat.update(.2,6);assert.ok(seat.seated);
 motor.headroom=()=>false;seat.update(.1,0);assert.ok(seat.seated);
 motor.headroom=()=>true;g.physics.lineOfSight=(_from,to)=>to.x>0;
 seat.update(.1,0);assert.ok(!seat.seated);assert.equal(p.pos.x,2.55);assert.equal(p.mode,'walk')
});
test('armor mitigates bullets and blasts, fatal hits dismount and reset leaves spawn untouched',()=>{
 const {g,p,seat,motor}=rig();seat.enter();p.damage(25,{enemy:{}});p.damage(50,{type:'explosion'});
 assert.equal(p.health,85);p.damage(5,{type:'fire'});assert.equal(p.health,80);
 motor.fits=()=>false;p.damage(500,{type:'bullet'});
 assert.equal(g.state,'dead');assert.ok(!seat.seated&&p.pos.y>1.9);assert.equal(g.weapons.hidden,true);
 const second=rig();second.seat.enter();second.p.pos.x=200;second.g.bus.emit('reset');
 assert.ok(!second.seat.seated);assert.equal(second.p.pos.x,200)
});
