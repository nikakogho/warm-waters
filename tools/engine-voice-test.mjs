import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {ENGINES,engineOf,loop,blend,Gearbox} from '../src/vehicles/engine-voice.js';
import {Body,spring} from '../src/vehicles/body.js';
import {CAR,TYRE} from '../src/vehicles/tune.js';
import {variants} from '../src/vehicles/transport.js';
const V=(...a)=>new Vector3(...a),SR=22050;
const level=(y,f)=>{let a=0,b=0;for(let i=0;i<y.length;i++){a+=y[i]*Math.cos(2*Math.PI*f*i/SR);b+=y[i]*Math.sin(2*Math.PI*f*i/SR)}return Math.hypot(a,b)/y.length};
test('every loop is clean, equally loud, seamless and in tune with its revs',()=>{
 for(const [name,E] of Object.entries(ENGINES))for(const rpm of E.anchors){const y=loop(name,rpm,SR),fire=rpm/120*E.cyl;
  assert.ok(y.every(Number.isFinite));assert.ok(Math.abs(Math.sqrt(y.reduce((s,v)=>s+v*v,0)/y.length)-.2)<1e-3);assert.ok(Math.max(...y.map(Math.abs))<2,name+rpm+' peak');
  let step=0;for(let i=1;i<y.length;i++)step=Math.max(step,Math.abs(y[i]-y[i-1]));assert.ok(Math.abs(y[0]-y.at(-1))<=step,name+rpm+' seam');
  const n=y.length/SR*fire;assert.ok(Math.abs(n-Math.round(n))<.02);let on=0,off=0;for(let h=1;h<9;h++){on+=level(y,fire*h);off+=level(y,fire*(h+.37))}assert.ok(on>off*3,name+rpm+' pitch '+on/off)}
});
test('neighbouring loops cross at constant power',()=>{for(const name in ENGINES)for(let r=500;r<9000;r+=137){const m=blend(name,r);assert.ok(Math.abs(m.reduce((s,v)=>s+v*v,0)-1)<1e-9);assert.ok(m.filter(v=>v>1e-9).length<=2)}});
test('through the gears: up without hunting, down again, idle at rest, silent when off',()=>{
 for(const [name,vmax] of [['petrol',25],['petrol',31],['diesel',19],['diesel',21],['single',33]])for(const thr of [.3,1]){
  const b=new Gearbox(name,vmax),E=ENGINES[name];let v=0,shifts=0,starts=0,top=0;const go=(t,a,th,on=true)=>{for(let i=0;i<t*60;i++){v=Math.min(vmax,Math.max(0,v+a/60));b.update(1/60,v,th,on);shifts+=b.events.filter(e=>e==='shift').length;starts+=b.events.filter(e=>e==='start').length;top=Math.max(top,b.rpm)}};
  go(2,0,0);assert.ok(Math.abs(b.rpm-E.idle)<E.idle*.05);go(vmax/3,3,thr);go(4,0,thr);assert.equal(b.gear,E.tops.length,name+thr);assert.equal(shifts,E.tops.length-1,name+' hunts '+shifts);assert.ok(top<=E.red*1.01);
  go(vmax/4+1,-4,0);assert.equal(b.gear,1);assert.ok(shifts<=2*(E.tops.length-1));go(3,0,0,false);assert.ok(b.rpm<30);assert.equal(starts,1)}
 // holding any steady speed settles in one gear
 for(const name in ENGINES)for(let v=1;v<20;v+=.7)for(const thr of [0,.5,1]){const b=new Gearbox(name,20);for(let i=0;i<240;i++)b.update(1/60,v,thr,true);const g=b.gear;for(let i=0;i<240;i++){b.update(1/60,v,thr,true);assert.equal(b.gear,g,name+' hunts at '+v)}}
});
test('kinds of engine',()=>{assert.equal(engineOf(undefined),'petrol');assert.equal(engineOf(variants.sedan),'petrol');assert.equal(engineOf(variants.bus),'diesel');assert.equal(engineOf(variants.bike),'single')});
// ground with a kerb of height h at z<-20
const road=(h=0)=>({bvh:{raycastFirst:r=>{const y=r.origin.z<-20?h:0,t=(r.origin.y-y)/-r.direction.y;return {distance:t,point:r.origin.clone().addScaledVector(r.direction,t),face:{normal:V(0,1,0)},faceIndex:0}},shapecast(){}},surfaces:['stone'],surf:[0]});
const run=(kit,h,v=9)=>{const b=new Body(road(h),kit);b.place(V(0,CAR.ride,0),0);b.ridden=true;for(let i=0;i<120;i++)b.step();const y0=b.pos.y;b.vel.z=-v;let knocks=0,most=0,low=9,high=0;for(let i=0;i<600;i++){b.in.throttle=.3;b.step();if(b.knock){knocks++;most=Math.max(most,b.knock);b.knock=0}low=Math.min(low,b.pos.y-(b.pos.z<-21.5?h:0));high=Math.max(high,b.pos.y-h)}return {y0,knocks,most,low,high,b}};
test('the scouts keep their old springs to the last digit',()=>{for(const [c,u] of [[.02,.3],[.13,-1],[.25,.8]])assert.equal(spring(undefined,c,u),CAR.susp.k*c-CAR.susp.c*u)});
test('every vehicle stands at the same height and rides quietly on a flat road; a kerb is felt',()=>{
 for(const kit of [undefined,...Object.values(variants)]){const n=kit?.label||'scout',f=run(kit,0),k=run(kit,.13);
  assert.ok(Math.abs(f.y0-run(undefined,0).y0)<.012,n+' '+f.y0);assert.equal(f.knocks,0,n);assert.ok(k.knocks>=1&&k.knocks<=6,n+' '+k.knocks);assert.ok(k.most>.2&&k.most<4,n+' '+k.most);assert.ok(k.b.U.y>.95)}
});
test('braking and hills are not knocks',()=>{const b=new Body(road(),variants.sedan);b.place(V(0,CAR.ride,0),0);for(let i=0;i<240;i++){b.in.throttle=1;b.step()}for(let i=0;i<240;i++){b.in.throttle=-1;b.step()}assert.equal(b.knock,0)});
