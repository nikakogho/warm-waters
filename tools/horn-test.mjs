import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {streetHorn} from '../src/city/life.js';
import test from 'node:test';
import assert from 'node:assert/strict';

test('An imminent crossing yields once to the horn, without stopping parallel or military traffic',()=>{
 const car=(i,x,z=0)=>({i,dir:new Vector3(1,0,0),speed:10,mesh:{position:new Vector3(x,0,z)}});
 const traffic=[car(0,-10),car(1,-10),car(2,-10),car(3,-10,-10),car(4,3)];
 const g={bus:new Bus(),vehicles:{mine:{body:{vel:new Vector3(0,0,10)}}}};
 const heard=[],pos=new Vector3(0,0,-10);
 g.bus.on('noise',e=>heard.push(e));
 const tick=streetHorn(g,traffic);
 const horn=()=>g.bus.emit('vehicle:horn',{pos});
 horn();assert.deepEqual(traffic.map(c=>c.stop||0),[0,0,1.25,0,0]);
 tick(.5);horn();assert.deepEqual(heard,[{pos,radius:31,kind:'horn'}]);
 tick(6);traffic[2].stop=0;traffic[2].mesh.position.y=6;
 horn();assert.equal(traffic[2].stop,0);assert.equal(heard.length,2)
});
