import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {turretSight} from '../src/city/life.js';
test('carrier tracks only sighted positions and clears old aim',()=>{
 const optic=turretSight(),car=new Vector3();
 let visible=true,rays=0;
 const p={pos:new Vector3(24,0,0),eye:()=>p.pos.clone().setY(1.6)};
 const step=(active=true)=>optic.update(.12,active,car,p,{lineOfSight(){rays++;return visible}});
 assert.equal(step(false),null);assert.equal(rays,0);
 assert.equal(step().x,24);
 visible=false;p.pos.x=40;
 assert.equal(step().x,24);assert.equal(optic.visible,false);
 for(let i=0;i<16;i++)step();
 assert.equal(step(),null);
 visible=true;p.hidden=true;assert.equal(step(),null);
 p.hidden=false;assert.equal(step().x,40);
 optic.reset();p.pos.x=110;assert.equal(step(),null)
});

test('a carrier holds its last sighting through smoke without tracking the driver inside it',()=>{
 const optic=turretSight(),car=new Vector3();
 const p={pos:new Vector3(12,0,0),eye:()=>p.pos.clone().setY(1.6)};
 let covered=false;
 const step=()=>optic.update(.11,true,car,p,{lineOfSight:()=>true},{blocks:()=>covered});
 assert.equal(step().x,12);
 covered=true;p.pos.x=24;
 assert.equal(step().x,12);assert.equal(optic.visible,false);
 for(let i=0;i<18;i++)step();
 assert.equal(step(),null);
 covered=false;assert.equal(step().x,24);assert.ok(optic.visible)
});
