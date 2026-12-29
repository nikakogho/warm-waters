import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,MeshStandardMaterial} from 'three';
import {Bus} from '../src/core/bus.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {mastSite} from '../src/city/mast-site.js';
import {buildMastEquipment,installMastEquipment} from '../src/city/mast-equipment.js';

function fixture(saved){
 const mast=mastSite(),B=new Batch(),C=new Colliders(),scene=new Scene(),inputs={},signals=[],bus=new Bus();
 const player={mode:'walk',grounded:true,medkits:1,maxMedkits:2,addInteractable:i=>inputs[i.id]=i};
 const G={scan:{put:()=>({visible:true})}},mats={opaque:new MeshStandardMaterial()};
 buildMastEquipment(G,B,C,mats,scene,{mast});
 const enemy={id:'mast-path',pos:mast.at(30,51),mastGuard:true,alive:true};
 const g={player,bus,world:{uptown:{mast},markers:{explosives:[]}},ai:{enemies:[enemy]},story:{roaming:true},
  mission:{id:'stairs'},ui:{toast(){}},physics:{lineOfSight:()=>true},weapons:{ball:{gone:new Set()},addAmmo(){this.loaded=(this.loaded||0)+1}},
  city:{chapters:{mast:{guards:{signal:(...args)=>signals.push(args)}}}}};
 const equipment=installMastEquipment(g);
 if(saved)equipment.restore(saved);
 g.weapons.ball.gone.clear();
 bus.emit('reset');
 const sighting=(pos=mast.at(30,32))=>bus.emit('ai:sighting',{enemyId:enemy.id,target:pos.toArray()});
 return {g,inputs,sighting,signals,bus,mast,equipment,enemy,B,C,scene}
}

test('linked equipment uses two shootable boxes, real explosives and finite supplies on each side',()=>{
 const {g,inputs,bus,mast,equipment,C}=fixture();
 assert.equal(C.s.metal.length,4*12*9);
 assert.equal(inputs['mast-medkit-1'].pos.y,mast.at(0,0,70).y);
 assert.equal(equipment.markers.length,10);
 bus.emit('reset');
 assert.equal(g.world.markers.explosives.length,2);
 const ammo=inputs['mast-ammo-0'],kit=inputs['mast-medkit-0'];
 ammo.onUse();ammo.onUse();kit.onUse();
 assert.equal(g.weapons.loaded,1);
 assert.equal(kit.enabled(),false);
 assert.equal(inputs['mast-medkit-1'].enabled(),false);
 g.weapons.ball.gone.add('mast-service');
 equipment.update(.1);
 const next=fixture(equipment.snapshot());
 assert.equal(next.inputs['mast-ammo-0'].enabled(),false);
 assert.equal(next.inputs['mast-medkit-0'].enabled(),false);
 assert.equal(next.inputs['mast-medkit-1'].enabled(),true);
 assert.ok(next.g.weapons.ball.gone.has('mast-service'));
 for(const m of next.equipment.markers)assert.ok(m.parts.every(q=>q.visible===!m.used));
 assert.deepEqual(next.equipment.snapshot(),equipment.snapshot())
});
test('stop a witness or shoot the panel before the call goes out, without affecting the other alarm',()=>{
 const {enemy,sighting,equipment,bus,inputs,signals}=fixture();
 sighting();enemy.held=true;equipment.update(4);
 assert.equal(equipment.raised,false);
 enemy.held=false;sighting();equipment.update(3);
 const point=equipment.alarms[0].panel;
 bus.emit('impact',{point,surface:'metal',by:'rock'});
 bus.emit('impact',{point,surface:'stone'});
 assert.equal(equipment.cuts,0);
 bus.emit('impact',{point,surface:'metal'});
 equipment.update(1);
 assert.equal(signals.length,0);
 assert.equal(equipment.cuts,1);
 assert.equal(inputs['mast-yard'].enabled(),false);
 inputs['mast-gate'].onUse();
 assert.equal(equipment.cuts,2);
 assert.equal(fixture(equipment.snapshot()).equipment.cuts,2)
});
test('only a completed, unjammed local call redirects guards, once, to the last sighting',()=>{
 const {g,mast,equipment,sighting,signals,bus}=fixture();
 const last=mast.at(18,40),events=[];
 bus.on('city:fortAlarm',msg=>events.push(msg));
 bus.on('alarm:triggered',()=>assert.fail('Stairs alarm'));
 g.city.forts={offline:()=>true};
 sighting(last);equipment.update(4);
 assert.equal(signals.length,0);
 g.city.forts.offline=()=>false;
 sighting(last);equipment.update(3);assert.equal(events.length,0);
 equipment.update(.6);sighting(last);equipment.update(4);
 assert.equal(events.length,1);
 assert.equal(signals.length,1);
 assert.ok(signals[0][0].equals(last));
 assert.equal(events[0].district,'mast');
 assert.equal(fixture(equipment.snapshot()).equipment.raised,true);
 bus.emit('explosion',{pos:equipment.alarms[0].panel,radius:2});
 assert.equal(equipment.cuts,1);assert.equal(equipment.raised,true)
});
test('a cut alarm goes dark, a slashed or shot one is a wreck, also after loading',()=>{
 const {g,bus,equipment,inputs}=fixture(),[yard,gate]=equipment.alarms;
 g.weapons.ball.slashed=point=>bus.emit('impact',{point,surface:'metal'});
 assert.ok(yard.unit.lit>0&&gate.unit.lit>0);
 inputs['mast-yard'].onUse();
 assert.equal(yard.unit.lit,0);assert.ok(!yard.unit.broken);
 const s={from:gate.panel.clone().add(gate.pos.clone().sub(gate.panel).setY(0).normalize()),hit:false};
 s.dir=gate.panel.clone().sub(s.from).setY(0).normalize();
 bus.emit('player:strike',s);
 assert.ok(s.hit&&gate.cut&&gate.broken&&gate.unit.broken);assert.equal(gate.unit.lit,0);
 bus.emit('impact',{point:yard.panel,surface:'metal'});
 assert.ok(yard.unit.broken,'one with its wire cut can still be shot to pieces');assert.equal(equipment.cuts,2);
 const next=fixture(equipment.snapshot()).equipment;
 assert.ok(next.alarms.every(a=>a.cut&&a.unit.broken&&!a.unit.lit));
 const old=equipment.snapshot();delete old.broken;
 assert.ok(fixture(old).equipment.alarms.every(a=>a.cut&&!a.unit.broken))
});
