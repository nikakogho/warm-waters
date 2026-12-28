import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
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
 a[0].body.pos.set(-285,17,-117);
 a[0].body.q.setFromAxisAngle(new Vector3(1,0,0),.35);
 a[1].health=0;a[1].fire=4;
 restoreCars(restored,JSON.parse(JSON.stringify(saveCars(a))),bounds);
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
