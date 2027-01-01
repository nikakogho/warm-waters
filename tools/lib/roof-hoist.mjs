// Reuse the world stair fixture so the lift checks the real facade,
// approach and roof without rebuilding another copy of the city.
import assert from 'node:assert/strict';
import {MeshBasicMaterial,Scene} from 'three';
import {Bus} from '../../src/core/bus.js';
import {hear} from '../../src/ai/perception.js';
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
 assert.equal(prompts.size,4);
 const root=g.scene.children[0];
 const cradle=root.getObjectByName('cradle');
 assert.ok(cradle);
 const pail=root.getObjectByName('Scrap pail'),hits=[];
 const lower=prompts.get('hoist-pail-0'),upper=prompts.get('hoist-pail-1');
 assert.ok(lower.enabled()&&upper.enabled()&&pail);
 const oldNoise=p.makeNoise;
 p.makeNoise=(r,kind,pos)=>{hits.push({r,kind,pos:pos.clone()})};
 for(const lever of [lower,upper]){
  assert.ok(motor.fits(lever.pos,1.8));
  const start=lever.pos.clone();
  p.pos.copy(start);p.crouched=true;
  lever.onUse();
  assert.ok(!lift.active&&lift.decoy.busy&&!prompts.get('facade-0').enabled());
  const n=hits.length;
  lift.update(2);const raised=cradle.position.y;
  assert.ok(raised>3.2);
  g.state='paused';lift.update(12);assert.equal(cradle.position.y,raised);g.state='playing';
  assert.equal(n,hits.length);
  p.pos.copy(site.s.path[1]);
  for(let k=0;k<850;k++)lift.update(1/60);
  assert.ok(!lift.decoy.busy&&lift.decoy.spent&&!upper.enabled());
  assert.ok(p.pos.equals(site.s.path[1])&&p.crouched&&p.grounded&&p.mode==='walk');
  assert.equal(n+1,hits.length);
  const {r,kind,pos}=hits.at(-1);
  assert.equal(kind,'rock');assert.equal(r,32);
  assert.ok(pail.getWorldPosition(pos.clone()).distanceTo(pos)<.001);
  assert.ok(Math.abs(motor.down(pos.x,pos.y+.25,pos.z,.5).point.y-pos.y)<.01);
  assert.ok(lower.enabled());assert.match(lower.text,/Reel/);
  p.pos.copy(lower.pos);lower.onUse();lift.update(2);
  assert.ok(upper.enabled()&&!lift.decoy.spent);
  assert.equal(n+1,hits.length)
 }
 // The actual occupied depot has a line of hearing and a screened guard.
 // A combatant ignores this lure even when looking in the right direction.
 const depot=u.depots.find(q=>q.id==='rustaveli-lockup');
 const {pos,r,kind}=hits[0];
 const men=depot.men.map(({pos})=>{
  const eye=pos.clone();eye.y+=1.5;
  return {pos,eye,state:'patrol',alive:true,awareness:0,stim:pos.clone(),streetPost:true}
 });
 const ai={ctx:{player:p},running:true,apart:()=>false,los:(a,b)=>ph.lineOfSight(a,b),enemies:men,t:4};
 hear(ai,pos,r,kind);
 assert.ok(men.some(e=>e.curious&&e.stim.equals(pos)));
 assert.ok(men.some(e=>e.eye.distanceTo(pos)<r&&e.awareness===0));
 for(const e of men){e.curious=false;e.state='combat'}
 ai.t++;hear(ai,pos,r,kind);assert.ok(!men.some(e=>e.curious));
 for(const action of ['reset','dead','menu','complete']){
  prompts.get('hoist-pail-0').onUse();lift.update(2);
  if(action==='reset')bus.emit('reset');else bus.emit('state',{state:action});
  assert.ok(!lift.decoy.busy&&Math.abs(cradle.position.y-3.2)<.001);
  lift.update(15);assert.equal(hits.length,2)
 }
 p.makeNoise=oldNoise;p.pos.copy(stops[0]);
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
  assert.equal(prompts.size,4);
  assert.equal(g.scene.children.length,1)
 }
}
