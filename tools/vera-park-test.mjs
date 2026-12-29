import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {Box3,Vector3} from 'three';
import {Nav} from '../src/core/nav.js';
import {buildVeraPark} from '../src/city/vera-park.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {along} from '../src/city/survey-sites.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';

test('Vera Park leaves the turnout and shelter approach clear with a walkable shaded loop',async()=>{
 const u=makeSurvey(JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 u.ground=roadHeight;
 u.navWhere=(x,z)=>u.distance(x,z)<18;
 const B=new Batch(),C=new Colliders(),ph=new Physics(),road=u.roads[0];
 buildVeraPark(B,C,u);
 const [X,Z]=road.at(-1),[a,b]=road.at(-2),yaw=Math.atan2(a-X,b-Z);
 const at=(x,z)=>[X+x*Math.cos(yaw)+z*Math.sin(yaw),Z-x*Math.sin(yaw)+z*Math.cos(yaw)];
 for(const q of Object.values(C.s))for(let i=0;i<q.length;i+=3){
  const d=u.distance(q[i],q[i+2]);
  assert.ok(d>18&&d<33,'park prop outside lawn '+d)
 }
 const corner=(x,z)=>[x,roadHeight(x,z),z];
 for(let x=-1920;x< -1850;x+=6)for(let z=-2250;z< -2180;z+=6)
  C.quad('grass',corner(x,z+6),corner(x+6,z+6),corner(x+6,z),corner(x,z));
 ph.build(C.build());
 function clear([x,z]){
  const p=new Vector3(x,roadHeight(x,z)+.02,z),hit=ph.depenetrate(p,.36,1.85);
  assert.ok(!hit.wall&&!hit.ceil,JSON.stringify([x,z]));
  assert.equal(u.veraResume(x,z),null)
 }
 for(let x=-14;x<=14;x++)for(let z=-14;z<=14;z++)if(x*x+z*z<=14**2)clear(at(x,z));
 for(let i=2895;i<=2907;i++)clear(along(road,i,-11));
 for(let z=-13;z>=-22;z-=.25)for(const x of [-1,0,1])clear(at(x,z));
 for(let j=0;j<128;j++)clear(at(7*Math.sin(j*Math.PI/64),-26+4*Math.cos(j*Math.PI/64)));
 for(const [x,z] of [[0,-26],[3.42,-19],[-4.2,-26],[6,-19],[2.35,-20.3]])clear(u.veraResume(...at(x,z)));
 const nav=new Nav(ph);
 await nav.build(new Box3(new Vector3(-1915,0,-2240),new Vector3(-1860,30,-2195)),{where:u.navWhere});
 const point=(x,z)=>new Vector3(...corner(...at(x,z)));
 assert.ok(nav.path(point(0,0),point(0,-30))?.length>1);
 const vertices=[...B.b.values()].reduce((n,v)=>n+v.v,0);
 assert.ok(vertices>3000&&vertices<20000,'park vertices '+vertices)
});
