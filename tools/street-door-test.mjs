// The door kit knows the doors that the frontages paint, and a door goes through its states.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from 'three';
globalThis.location={search:'?city=1'};
const {buildFrontage}=await import('../src/city/frontage.js'),{L}=await import('../src/world/textures.js'),{Batch,Colliders}=await import('../src/world/batch.js');
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js'),{doorPlaces,streetDoors,swing}=await import('../src/city/street-door.js'),{Bus}=await import('../src/core/bus.js');
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
test('every painted front door is in the list, at its place, width and height, looking at the street',()=>{
 const B=new Batch(),m=new T.MeshBasicMaterial(),painted=[],quad=B.quad;
 B.quad=function(p,q,t,u,layer,...o){if(layer===L.door){const a=this.M(...p),b=this.M(...q),c=this.M((p[0]+q[0])/2,p[1],p[2]+1);painted.push({x:(a[0]+b[0])/2,z:(a[2]+b[2])/2,y:a[1]-.02,w:Math.hypot(b[0]-a[0],b[2]-a[2]),top:t[1],nx:c[0]-(a[0]+b[0])/2,nz:c[2]-(a[2]+b[2])/2})}return quad.call(this,p,q,t,u,layer,...o)};
 const u={ground:roadHeight};buildFrontage({},B,new Colliders(),{opaque:m,cutout:m,farWall:m},new T.Scene(),data,u);
 const places=doorPlaces({ground:roadHeight,distance:makeSurvey(data).distance});assert.equal(places.length,painted.length);assert.ok(places.filter(q=>!q.shop).length>100);
 for(const [i,q] of places.entries()){const p=painted[i];
  assert.ok(Math.hypot(p.x-q.x-.05*Math.sin(q.yaw),p.z-q.z-.05*Math.cos(q.yaw))<.02&&Math.abs(p.y-q.y)<.02,q.id);
  assert.ok(Math.abs(p.w-q.w)<.01&&Math.abs(p.top-q.h)<.05,q.id);assert.ok(p.nx*Math.sin(q.yaw)+p.nz*Math.cos(q.yaw)>.99,q.id)}
});
test('a door opens, shuts, is broken in, and only four stand open at once',()=>{
 const g={bus:new Bus(),scene:new T.Scene(),city:{},time:0},kit=streetDoors(g),place={x:0,y:0,z:0,yaw:0,w:1.4,h:2.4,leaves:2,color:0x884422};
 const run=s=>{for(let i=0;i<s*30;i++){g.time+=1/30;kit.update(1/30);kit.update(1/30)}};
 const d=kit.take(place);assert.ok(d.shut&&!d.mesh.visible);d.knock();d.knock(true);d.open(.5);run(.25);assert.ok(d.openness>.2&&d.openness<.9&&d.mesh.visible);run(1);assert.equal(d.openness,1);
 d.close(.5);run(1);assert.ok(d.shut&&!d.mesh.visible);d.smash();run(2);assert.ok(d.broken&&d.openness>.9);
 const o=d.out(2,1);assert.ok(Math.abs(o.z-2)<1e-9&&Math.abs(o.x-1)<1e-9);
 const more=[1,2,3].map(()=>kit.take(place));assert.ok(more.every(Boolean));assert.equal(kit.take(place),null);
 assert.equal(streetDoors(g),kit);g.bus.emit('reset');assert.equal(kit.busy,0);assert.ok(!d.mesh.visible);assert.ok(kit.take(place));
 let top=0;for(let t=0;t<3;t+=.01)top=Math.max(top,swing(t));assert.ok(top<1.51&&swing(3)>1.4)
});
