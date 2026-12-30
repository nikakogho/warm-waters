import test from 'node:test';
import assert from 'node:assert/strict';
import {lowBeam,glazing} from '../src/vehicles/coachwork.js';
import {variants} from '../src/vehicles/transport.js';
import {Box3,Vector3,Mesh,Scene,Raycaster} from 'three';
import {Body} from '../src/vehicles/body.js';
import {buildCar} from '../src/vehicles/model.js';
import {PARKING,saveCars,restoreCars} from '../src/city/garage.js';

const bounds=new Box3(new Vector3(-497,-20,-575),new Vector3(120,110,165));
function cars(){
 return PARKING.map(([id,paint,x,z,tx,tz])=>{
  const body=new Body({});
  body.place(new Vector3(x,3,z),Math.atan2(x-tx,z-tz));
  const view=buildCar({},paint);
  for(const a of Object.values(view.body.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  return {id,view,body,health:230,by:'enemy'}
 })
}
test('parking, damage, tilt and wreck survive a shuffled JSON round trip',()=>{
 const a=cars(),restored=cars().reverse(),b=a.map(k=>restored.find(r=>r.id===k.id));
 a[0].body.wheels[2].leak=.5;
 a[0].engine=0;a[0].spare=0;
 a[2].view.windows.break(1);
 a[0].body.pos.set(-285,17,-117);
 a[0].body.q.setFromAxisAngle(new Vector3(1,0,0),.35);
 a[1].health=0;a[1].fire=4;
 restoreCars(restored,JSON.parse(JSON.stringify(saveCars(a))),bounds);
 assert.deepEqual(b[0].body.wheels.map(w=>w.air),[1,1,0,1]);
 assert.equal(b[0].engine,0);assert.equal(b[0].body.power,0);assert.equal(b[0].spare,0);
 assert.equal(b[2].view.windows.panes[1].broken,true);
 assert.equal(b[1].wreck,true);assert.equal(b[1].fire,4);
 assert.equal(b[1].body.dead,true);assert.equal(b[1].view.rim.visible,false);
 assert.equal(b[0].health,230);assert.equal(b[0].by,'enemy');
 assert.ok(a[0].body.q.angleTo(b[0].view.root.quaternion)<.00001);
 assert.ok(a[0].body.pos.equals(b[0].view.root.position))
});
test('corrupt and out of map data cannot move the car',()=>{
 const a=cars(),s=saveCars(a),start=a[0].body.pos.clone();
 s[0].at[0]=999;restoreCars(a,s,bounds);assert.ok(start.equals(a[0].body.pos));
 s[0].at[0]=-290;s[0].rot=[0,0,0,0];restoreCars(a,s,bounds);
 assert.ok(start.equals(a[0].body.pos))
});

test('the four added vehicles retain factory positions when loading legacy three-car saves',()=>{
 const a=cars(),b=cars();
 const old=saveCars(a).filter(s=>['baths-scout','gomi-runabout','vera-scout'].includes(s.id));
 assert.equal(a.length,7);assert.equal(a[0].id,'baths-scout');assert.equal(a.at(-1).id,'vera-scout');
 for(const k of b)k.health=320;
 restoreCars(b,old,bounds);
 for(const k of b)assert.equal(k.health,old.some(s=>s.id===k.id)?230:320);
});

test('dipped beam tracks the actual nose and only lights the street after dusk',()=>{
 const scene=new Scene(),update=lowBeam(scene),lamp=scene.children[0];
 const car=cars()[0];
 car.view.root.position.set(100,2,-80);
 car.view.root.rotation.y=Math.PI/2;
 update(car,1);assert.equal(lamp.intensity,0);
 update(car,0);assert.ok(lamp.intensity>0);
 assert.ok(lamp.target.position.x<lamp.position.x&&lamp.position.x<100);
 assert.ok(lamp.target.position.y<lamp.position.y);
 update(null,0);assert.equal(lamp.intensity,0);
 assert.equal(scene.children.length,2)
});
test('windscreens are visible from the street and clear when driving',()=>{
 for(const [key,kit] of Object.entries(variants)){if(kit.bike)continue;
  const pane=new Mesh(glazing(key,kit)),eye=new Vector3(...kit.eye);
  const front=new Raycaster(eye,new Vector3(0,0,-1));
  assert.equal(front.intersectObject(pane).length,0,key);
  const street=new Raycaster(eye.setZ(-4),new Vector3(0,0,1));
  assert.equal(street.intersectObject(pane).length,1,key);
 }
});

test('legacy gate collisions send a vehicle back to its own bay without repairing it',()=>{
 const live=cars(),bay=live[0].body.pos.clone(),saved=saveCars(live,5);
 saved[0].at=[-361,12,-210];saved[0].health=33;
 const u={courtResume:(x,z)=>x===-361&&z===-210?[0,0]:null};
 restoreCars(live,saved,bounds,u);
 assert.ok(bay.equals(live[0].body.pos));assert.equal(live[0].health,33);
 saved[0].layout=6;restoreCars(live,saved,bounds,u);
 assert.deepEqual(live[0].body.pos.toArray(),saved[0].at)
});

test('pre-bypass parked hulls are checked at the saved rotation and keep their damage',()=>{
 const live=cars(),car=live[0],bay=car.body.pos.clone(),saved=saveCars(live,8);
 const v=saved[0];v.health=37;v.at=[-365,12,-231];v.rot=[0,Math.SQRT1_2,0,Math.SQRT1_2];
 const survey={bypassBlocked:(x,y,z,r)=>x+r>-363.6};
 restoreCars(live,saved.slice(0,1),bounds,survey);
 assert.ok(bay.equals(car.body.pos));assert.equal(car.health,37);
 v.rot=[0,0,0,1];restoreCars(live,saved.slice(0,1),bounds,survey);
 assert.deepEqual(car.body.pos.toArray(),v.at);
 v.layout=9;v.at[0]=-362;restoreCars(live,saved.slice(0,1),bounds,survey);
 assert.deepEqual(car.body.pos.toArray(),v.at)
});

test('a parked bumper overlapping a new service wall returns to its bay once',()=>{
 const live=cars(),bay=live[0].body.pos.clone(),saved=saveCars(live,9).slice(0,1);
 const v=saved[0];v.health=27;v.at=[-365,12,-231];v.rot=[0,Math.SQRT1_2,0,Math.SQRT1_2];
 const survey={serviceResume:(x,y,z,r)=>x+r>-363.6?[0,0]:null};
 restoreCars(live,saved,bounds,survey);
 assert.ok(bay.equals(live[0].body.pos));assert.equal(live[0].health,27);
 v.layout=10;restoreCars(live,saved,bounds,survey);
 assert.deepEqual(live[0].body.pos.toArray(),v.at)
});

test('a former riverbed save reparks only the stranded car and preserves damage on a second reload',()=>{
 const live=cars(),bay=live[0].body.pos.clone(),saved=saveCars(live,10).slice(0,1);
 const v=saved[0];v.health=71;v.at=[70,-9,-160];v.rot=[0,0,0,1];
 const survey={quay:{blocked:(x,z)=>x>0&&z< -140,original:()=>-9.62}};
 for(const [layout,y,z] of [[11,-9,-160],[10,-2,-160],[10,-15,-160],[9,-9,-120]]){
  v.layout=layout;v.at=[70,y,z];restoreCars(live,saved,bounds,survey);
  assert.deepEqual(live[0].body.pos.toArray(),v.at)
 }
 const fresh=cars();
 v.layout=10;v.at=[70,-9,-160];restoreCars(fresh,saved,bounds,survey);
 assert.ok(bay.equals(fresh[0].body.pos));assert.equal(fresh[0].health,71);
 const second=cars();
 restoreCars(second,saveCars(fresh,11).slice(0,1),bounds,survey);
 assert.ok(bay.equals(second[0].body.pos));assert.equal(second[0].health,71);
 const wheel=live[0].body.wheels[0],single=cars();
 survey.quay.blocked=(x,z)=>Math.abs(x-70-wheel.x)<.01&&Math.abs(z+160-wheel.z)<.01;
 restoreCars(single,saved,bounds,survey);
 assert.ok(bay.equals(single[0].body.pos))
});
