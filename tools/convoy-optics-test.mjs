import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Mesh,Vector3} from 'three';
import {convoyScope,readHull} from '../src/city/convoy-optics.js';
const mesh=z=>{const m=new Mesh(new BoxGeometry(2,2,4));m.position.z=z;return m};
test('range readout stops at a wall, smoke or intervening vehicle',()=>{
 const a={i:0,mesh:mesh(-30),crew:{}},taxi={i:2,mesh:mesh(-20)};
 const g={city:{life:{traffic:[a,taxi],turretReady:true}},vehicles:{cars:[]}};
 const scope=convoyScope(),scan=(depth=200)=>scope(g,new Vector3(),new Vector3(0,0,-1),depth);
 assert.equal(scan(),null);taxi.mesh.visible=false;
 assert.deepEqual(scan(),{distance:28,target:a,label:'Carrier · Crew aboard'});
 assert.equal(scan(24),null);
 g.city.steam={blocks:()=>true};assert.equal(scan(),null);delete g.city.steam;
 g.vehicles.cars.push({body:{pos:new Vector3(0,0,-12)},view:{root:mesh(-12)}});
 assert.equal(scan(),null);g.vehicles.cars=[];
 a.captured=true;assert.equal(scan(),null);a.captured=false;
 a.mesh.position.z=-140;assert.equal(scan(),null)
});
test('cargo, driver safety and wrecks take priority over empty cab',()=>{
 const life={capture:{canTake:()=>true}},a={i:1,crew:{empty:true},health:100,max:200};
 const read=()=>readHull(a,life,{});
 assert.match(read(),/E at either cab door/);
 a.crew.driverOutside=true;assert.match(read(),/Secure/);
 life.transport={manifest:[{}]};assert.match(read(),/Troops/);
 a.wreck=true;assert.match(read(),/Wreck/)
});

test('live relief count and counterfire update the scope without hiding an offline gun',()=>{
 const t={manifest:[{},{}]},life={transport:t,turretReady:true},a={i:1};
 const read=()=>readHull(a,life,null,{spikes:true});
 assert.match(read(),/2 riders/);
 t.arrived=true;t.manifest.pop();assert.match(read(),/Unloading · 1 rider$/);
 t.manifest.pop();assert.doesNotMatch(read(),/rider/);
 a.i=0;assert.match(read(),/spikes/);
 life.answeringFire=true;assert.match(read(),/engaging resistance/);
 life.turretReady=false;assert.match(read(),/offline/)
});

test('known post appears only for live passengers and follows unloading',()=>{
 const t={manifest:[{},{}]},a={i:1},read=()=>readHull(a,{transport:t},null,null,{destination:()=> 'Parliament'});
 assert.match(read(),/2 riders → Parliament/);
 t.arrived=true;t.manifest.pop();assert.match(read(),/1 rider unloading at Parliament/);
 a.wreck=true;assert.doesNotMatch(read(),/Parliament/);
 a.wreck=false;t.manifest.pop();assert.doesNotMatch(read(),/Parliament/)
});
