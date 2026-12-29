import test from 'node:test';
import assert from 'node:assert/strict';
import {createLamps,carLamps,dusk,TAIL,ROLE} from '../src/vehicles/lamps.js';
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
import * as T from 'three';
import {sedan} from '../src/vehicles/sedan.js';
import {trafficLamps,bend} from '../src/vehicles/traffic-lamps.js';
const path=(...legs)=>{const pts=[];let x=0,z=0,a=0;for(const [len,turn] of legs){a+=turn;for(let i=0;i<len;i++){pts.push({x,z});x+=Math.sin(a);z+=Math.cos(a)}}return{pts,step:1,length:pts.length}};
test('turns are announced on the right side, before they come',()=>{
 const left=path([60,0],[60,Math.PI/2]),right=path([60,0],[60,-Math.PI/2]),soft=path([60,0],[60,.2]);
 assert.equal(bend(left,20),0);assert.equal(bend(left,45),1);assert.equal(bend(right,45),-1);assert.equal(bend(soft,45),0);
 for(const kind of ['saloon','taxi','compact']){
  const m=new T.Mesh(sedan(1,kind)),l=trafficLamps(m),a={s:45,speed:8,shift:0};let seen=[0,0],flips=0,was=0;
  // local +X is the driver's left
  assert.ok(m.geometry.userData.lamps.filter(q=>q.role==='left').every(q=>q.x>0)&&m.geometry.userData.lamps.filter(q=>q.role==='head').length>=2,kind);
  for(let i=0;i<120;i++){l.sync(1/60,a,{road:left});seen[0]+=l.level[2];seen[1]+=l.level[3];if(l.level[2]!==was){was=l.level[2];flips++}}
  assert.ok(seen[0]>40&&seen[1]===0&&flips>=4,kind)
 }
});
test('brake lamps follow the speed, night lamps the daylight, a wreck is dark',()=>{
 const m=new T.Mesh(sedan(1,'taxi')),l=trafficLamps(m),road=path([400,0]),a={s:9,speed:9,shift:0},run=(n,dv=0,daylight=1)=>{for(let i=0;i<n;i++){a.speed=Math.max(0,a.speed+dv/60);l.sync(1/60,a,{road,daylight})}};
 run(60);assert.equal(l.mesh.visible,false);run(20,-5);assert.equal(l.level[1],1);run(60,3);assert.equal(l.level[1],0);
 a.speed=0;run(5);assert.equal(l.level[1],1);
 a.speed=9;run(60,0,0);assert.equal(l.level[0],1);assert.ok(l.level[1]>.2&&l.level[1]<.4);assert.equal(l.level[4],1);
 a.shift=0;for(let i=0;i<30;i++){a.shift+=.04;l.sync(1/60,a,{road})}assert.equal(l.turn,1);
 a.wreck=true;run(1);assert.equal(l.mesh.visible,false);
});

test('courier thanks override a turn twice and do not survive a wreck, exit or reload',()=>{
 const l=trafficLamps(new T.Mesh(sedan(1,'taxi'))),a={speed:8,s:4,shift:2};
 const at=dt=>{l.sync(dt,a);return [l.level[2],l.level[3]]};
 l.thanks();
 for(const [dt,want] of [[.16,1],[.29,0],[.25,1],[.29,0]])assert.deepEqual(at(dt),[want,want]);
 assert.ok(at(.23).reduce((a,b)=>a+b)<=1);
 for(const key of ['driverOut','wreck']){
  l.thanks();a[key]=true;assert.deepEqual(at(.1),[0,0]);a[key]=false;
  assert.ok(at(.05).reduce((a,b)=>a+b)<=1)
 }
 l.thanks();l.reset();assert.ok(at(.15).reduce((a,b)=>a+b)<=1)
});

test('braking adds a red glow, reversing a white lamp, and neither needs more than the rear lamps',()=>{
 const at=(l,r)=>l.level[ROLE.indexOf(r)];
 for(const k of ['sand',...Object.keys(variants)]){
  const l=createLamps(carLamps(k,variants[k]),-.62);
  l.set({head:1,rear:TAIL});assert.equal(at(l,'brake'),0,k);assert.equal(at(l,'redroad'),0);
  l.set({head:1,rear:1});assert.equal(at(l,'brake'),1);assert.equal(at(l,'redroad'),1);
  l.set({rear:1});assert.equal(at(l,'brake'),1);assert.equal(at(l,'redroad'),0,'nothing on the road by day');
  // the glow stays red after the tone curve: green and blue under a twentieth of the red
  const c=l.mesh.geometry.attributes.color;for(let i=0;i<c.count;i++)assert.ok(c.getY(i)<=c.getX(i)*.05&&c.getZ(i)<=c.getX(i)*.05,k);
  l.set({back:1});let white=0;for(let i=0;i<c.count;i++)white=Math.max(white,c.getZ(i));assert.equal(white>1,!variants[k]?.bike,k+' white lamp');
  l.set({});assert.equal(l.mesh.visible,false)
 }
});
