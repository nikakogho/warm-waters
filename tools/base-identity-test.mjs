import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Batch} from '../src/world/batch.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {baseSites} from '../src/city/base-sites.js';
import {buildBaseIdentity} from '../src/city/base-identity.js';

test('All six emblems face outward above the rail and stay clear of the gate and reader',()=>{
 const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 u.ground=roadHeight;
 const shapes=new Set();
 for(const t of baseSites(u)){
  const B=new Batch({chunk:0});
  buildBaseIdentity(B,{bases:[t]});
  assert.deepEqual([...B.b.keys()],['opaque|0|0,0']);
  const buf=[...B.b.values()][0],icon=[];
  assert.ok(buf.v<=80,'at most 40 triangles per site');
  for(let i=0;i<buf.v*3;i+=3){
   const [x,z]=t.local(buf.p[i],buf.p[i+2]),y=buf.p[i+1]-t.y;
   assert.ok(x>=-10.17&&x<=-7.03&&y>1.4&&y<4.5&&z>54.26&&z<54.46,t.id);
   if(z<54.41)continue;
   assert.ok(buf.n[i]*Math.sin(t.yaw)+buf.n[i+2]*Math.cos(t.yaw)>124,t.id);
   icon.push([Math.round(x*100),Math.round(y*100)])
  }
  assert.ok(icon.length>=8);
  shapes.add(JSON.stringify(icon))
 }
 assert.equal(shapes.size,6)
});
