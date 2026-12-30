import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {streetCrowd} from '../src/city/pedestrians.js';
import {installResidents} from '../src/city/residents.js';
import {pedestrianImpact} from '../src/city/pedestrian-impact.js';
import {RAM} from '../src/vehicles/tune.js';
function fixture(){
 const hits=[],actor={root:new Group(),play(){},setMove(){},setWeaponVisible(){}};
 const body={pos:new Vector3(0,.5,-2),vel:new Vector3(0,0,RAM.kill),get speed(){return this.vel.length()}};
 const mine={body};
 const vehicles={mine,cars:[mine],driver:{post:false},inside(p,k,m){
  assert.equal(k,mine);assert.equal(m,.15);
  return Math.abs(p.x-body.pos.x)<.9+m&&Math.abs(p.z-body.pos.z)<2+m&&Math.abs(p.y-body.pos.y)<1.2
 }};
 const g={vehicles,player:{pos:body.pos,mode:'drive'},state:'playing',story:{roaming:true},mission:{id:'stairs'},
  actors:{spawn:()=>({...actor,root:new Group()})},bus:new Bus(),world:{groundAt:()=>0},nav:{path:(a,b)=>[a,b],nearest:p=>p},scene:new Group(),
  city:{weather:{hour:12}},ai:{alert:'calm'},physics:{raycast:()=>null}};
 g.bus.on('city:pedestrianImpact',e=>hits.push(e));
 return {g,actor,body,hits,mine,tick:()=>pedestrianImpact(g,actor)}
}
test('Only driven fast contact, once per overlap, including reverse',()=>{
 const {g,actor,body,hits,mine,tick}=fixture();
 tick();tick();actor.root.position.x=.2;tick();
 assert.equal(hits.length,1);assert.equal(hits[0].car,mine);assert.equal(hits[0].by,'player');
 assert.deepEqual(hits[0].point.toArray(),[0,1.1,0]);
 body.pos.z=-5;tick();body.pos.z=2;body.vel.z*=-1;tick();
 assert.equal(hits.length,2);
 g.vehicles.mine=null;tick();assert.equal(hits.length,2)
});
test('No event from a near miss, parked overlap, passing on a bridge or another driver',()=>{
 for(const scenario of ['receding','beside','above','parked','slow','gunner','unseated','hidden','wreck']){
  const {g,actor,body,hits,mine,tick}=fixture();
  if(scenario==='receding')body.vel.z*=-1;
  if(scenario==='beside')body.pos.x=1.1;
  if(scenario==='above')body.pos.y=4;
  if(scenario==='parked')body.vel.z=0;
  if(scenario==='slow')body.vel.z=RAM.kill-.01;
  if(scenario==='gunner')g.vehicles.driver.post=true;
  if(scenario==='unseated')g.player.mode='walk';
  if(scenario==='hidden')actor.root.visible=false;
  if(scenario==='wreck')mine.wreck=true;
  tick();body.vel.z=10;tick();assert.equal(hits.length,0,scenario)
 }
});
test('Existing street rigs and visible residents report genuine overlaps',()=>{
 const street=fixture();
 const update=streetCrowd(street.g,[{x:-5,z:0,dx:1,dz:0,phase:5,span:10,seed:18}]);
 update(.03);update(.03);assert.equal(street.hits.length,1);
 const home=fixture(),r=installResidents(home.g);
 const k=r.people.find(q=>q.id==='n1');
 home.body.pos.copy(k.pos);home.body.pos.z-=2;
 r.update(.03);r.update(.03);assert.equal(home.hits.length,1)
});
