import test from 'node:test';
import assert from 'node:assert/strict';
import {createLamps,carLamps,dusk,TAIL} from '../src/vehicles/lamps.js';
import {variants} from '../src/vehicles/transport.js';
const sum=(l,role,spec)=>{const c=l.mesh.geometry.attributes.color.array,n=25;let i=0,s=0;for(const q of spec){const k=n;if(q.role===role)for(let j=i;j<i+k;j++)s+=c[j*3];i+=k}return s};
test('nothing is drawn until something is lit',()=>{
 const spec=carLamps('sand'),l=createLamps(spec);assert.equal(l.mesh.visible,false);
 l.set({head:1});assert.ok(l.mesh.visible&&sum(l,'head',spec)>0);assert.equal(sum(l,'rear',spec),0);
 l.set({rear:TAIL});const tail=sum(l,'rear',spec);assert.equal(sum(l,'head',spec),0);l.set({rear:1});assert.ok(sum(l,'rear',spec)>3*tail);
 l.set({});assert.equal(l.mesh.visible,false);
});
test('every vehicle has lamps in front and behind, facing outwards',()=>{
 for(const k of ['sand','green','courier',...Object.keys(variants)]){
  const s=carLamps(k,variants[k]),f=s.filter(q=>q.role==='head'),r=s.filter(q=>q.role==='rear');
  assert.ok(f.length&&r.length,k);assert.ok(f.every(q=>q.z<0&&q.dir<0)&&r.every(q=>q.z>0&&q.dir>0),k);
  const g=createLamps(s).mesh.geometry,p=g.attributes.position,i=g.index;
  // triangles face the way the lamp does
  for(let t=0;t<i.count;t+=3){const [a,b,c]=[0,1,2].map(j=>i.getX(t+j)),n=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));assert.ok(n*Math.sign(p.getZ(a))>=-1e-9,k)}
 }
});
test('two cars of a kind do not share their light',()=>{const s=carLamps('sand'),a=createLamps(s),b=createLamps(s);a.set({head:1});assert.equal(sum(b,'head',s),0);assert.equal(a.mesh.geometry.index,b.mesh.geometry.index)});
test('dark enough: none by day, full at night, in between at dusk',()=>{assert.equal(dusk(1),0);assert.equal(dusk(),0);assert.equal(dusk(0),1);assert.ok(dusk(.3)>0&&dusk(.3)<1)});
