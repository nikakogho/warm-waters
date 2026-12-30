// Reuse the world stair fixture so the lift checks the real facade,
// approach and roof without rebuilding another copy of the city.
import assert from 'node:assert/strict';
import {MeshBasicMaterial,Scene} from 'three';
import {Bus} from '../../src/core/bus.js';
import {Motor} from '../../src/player/motor.js';
import {installRoofHoist,hoistStops} from '../../src/city/roof-hoist.js';

export function testRoofHoist(u,ph){
 const site=hoistStops(u,ph);
 assert.ok(site,'hoist shaft or landing blocked at 45395');
 const {stops,deck}=site,motor=new Motor(ph),bus=new Bus(),m=new MeshBasicMaterial();
 const prompts=new Map(),noise=[];
 const p={alive:true,grounded:true,mode:'walk',pos:stops[0].clone(),vel:stops[0].clone().setScalar(0),
  _:{move:{setCrouch:()=>true}},
  makeNoise(r){noise.push(r)},
  addInteractable(q){prompts.set(q.id,q);return ()=>prompts.delete(q.id)},
  teleport(q){this.pos.copy(q);this.mode='walk';this.grounded=true}
 };
 const g={player:p,physics:ph,bus,state:'playing',scene:new Scene(),world:{uptown:u,materials:{opaque:m,cutout:m}}};
 const lift=installRoofHoist(g);
 bus.emit('reset',{});
 assert.equal(prompts.size,2);
 const root=g.scene.children[0];
 const cradle=root.getObjectByName('cradle');
 assert.ok(cradle);
 for(const i of [0,1]){
  const button=prompts.get('facade-'+i);
  assert.ok(button.enabled());
  button.onUse();
  assert.ok(lift.active&&!button.enabled());
  let halfway=false;
  for(let frame=0;frame<1600&&lift.active;frame++){
   const last=p.pos.clone();
   lift.update(1/60);
   assert.ok(p.pos.distanceTo(last)<.17,'discontinuous lift ride');
   assert.ok(motor.fits(p.pos,1.8),'rider intersects facade at '+p.pos.toArray());
   if(p.pos.y>deck[0].y+2&&p.pos.y<deck[1].y-2){
    halfway=true;
    assert.equal(p.mode,'scene');assert.equal(p.grounded,false);
    assert.ok(Math.abs(cradle.position.y+deck[0].y-p.pos.y)<.01)
   }
  }
  assert.ok(halfway&&!lift.active&&p.grounded&&p.mode==='walk');
  assert.ok(p.pos.distanceTo(stops[1-i])<.02);
 }
 assert.ok(noise.filter(r=>r>=15).length>=4);
 for(const action of ['reset','dead','menu']){
  prompts.get('facade-0').onUse();
  lift.update(4);
  assert.ok(lift.active);
  const before=p.pos.clone();
  g.state='paused';lift.update(2);assert.ok(p.pos.equals(before));g.state='playing';
  if(action==='reset')bus.emit('reset',{});
  else{
   p.alive=action!=='dead';
   bus.emit('state',{state:action});
   if(!p.alive){
    assert.ok(!p.alive&&p.pos.equals(before),'death must not revive or move the rider');
    p.alive=true;p.teleport(stops[0]);bus.emit('reset',{})
   }
  }
  assert.ok(!lift.active&&p.pos.equals(stops[0])&&p.mode==='walk');
  assert.equal(prompts.size,2);
  assert.equal(g.scene.children.length,1)
 }
}
