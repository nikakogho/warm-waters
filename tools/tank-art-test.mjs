import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildTank,TANK,lowest} from '../src/vehicles/tank-art.js';
const box=(o,skip)=>{o.updateWorldMatrix(true,true);const b=new T.Box3(),v=new T.Vector3(),m=new T.Matrix4();o.traverse(q=>{if(!q.isMesh||skip?.(q))return;const p=q.geometry.attributes.position;for(let i=0;i<(q.isInstancedMesh?q.count:1);i++){m.copy(q.matrixWorld);if(q.isInstancedMesh){const k=new T.Matrix4();q.getMatrixAt(i,k);m.multiply(k)}for(let j=0;j<p.count;j++)b.expandByPoint(v.fromBufferAttribute(p,j).applyMatrix4(m))}});return b};
const tris=g=>(g.index?g.index.count:g.attributes.position.count)/3;
test('size, origin and budget as agreed',()=>{
 const t=buildTank(),h=box(t.root,q=>/turret|gun/.test(q.name));console.log('hull',h.min.toArray().map(v=>+v.toFixed(2)),h.max.toArray().map(v=>+v.toFixed(2)));
 assert.ok(Math.abs(h.max.z-h.min.z-7)<.16&&Math.abs(h.max.z+h.min.z)<.12);assert.ok(Math.abs(h.max.x-h.min.x-3.6)<.03&&Math.abs(h.max.x+h.min.x)<.01);assert.ok(Math.abs(h.min.y)<.03,'stands on the road '+h.min.y);
 // everything on the roof but the aerial and the wind sensor
 const g=t.turret.geometry.attributes.position;let top=0;for(let i=0;i<g.count;i++)if(g.getZ(i)>-.7)top=Math.max(top,g.getY(i));assert.ok(Math.abs(top+TANK.ring[1]-TANK.top)<.05,'top '+(top+TANK.ring[1]));
 let n=0,draws=0;const mats=new Set();t.root.traverse(q=>{if(q.isMesh){draws++;mats.add(q.material);n+=tris(q.geometry)*(q.isInstancedMesh?q.count:1);assert.ok([...q.geometry.attributes.position.array].every(Number.isFinite))}});console.log('triangles',n,'draws',draws);
 assert.equal(draws,7);assert.equal(mats.size,1);assert.ok(n<33500,String(n))
});
test('turret turns left for +y, the gun rises for -x, the muzzle is the tip and looks out of the bore',()=>{
 const t=buildTank(),p=new T.Vector3(),d=new T.Vector3(),at=()=>{t.root.updateWorldMatrix(true,true);t.muzzle.getWorldPosition(p);t.muzzle.getWorldDirection(d)};
 at();const g=box(t.barrel);assert.ok(Math.abs(g.max.z-p.z)<.02&&d.z>.999&&Math.abs(p.x)<1e-6,String([g.max.z,p.z]));
 t.barrel.rotation.x=-.2;at();assert.ok(p.y>2.2&&d.y>.19);t.barrel.rotation.x=0;t.turret.rotation.y=Math.PI/2;at();assert.ok(p.x>5&&d.x>.99);t.root.position.set(10,2,3);at();assert.ok(p.x>15)
});
test('the gun clears the deck all the way round at its lowest',()=>{
 const t=buildTank(),hull=t.root.children.find(q=>q.name==='Tank hull');hull.material.side=T.DoubleSide;
 const o=new T.Vector3(),e=new T.Vector3();for(let i=0;i<72;i++){t.turret.rotation.y=i/72*Math.PI*2;t.barrel.rotation.x=lowest(t.turret.rotation.y);t.root.updateWorldMatrix(true,true);o.set(0,-.12,.9);t.barrel.localToWorld(o);t.muzzle.getWorldPosition(e);e.y-=.12;const l=e.distanceTo(o);assert.equal(new T.Raycaster(o,e.sub(o).normalize(),0,l).intersectObject(hull).length,0,'at '+i*5)}
});
test('nearly all faces look outwards, the few thin sheets are drawn from both sides',()=>{
 const t=buildTank();t.root.updateWorldMatrix(true,true);
 // from any side the first thing met is a front face
 const all=[];t.root.traverse(q=>{if(q.isMesh&&!q.isInstancedMesh)all.push(q)});const m=all[0].material;m.side=T.DoubleSide;let bad=0,seen=0;
 for(let i=0;i<900;i++){const a=i*2.399963,y=.7+(i%30)/30*2,o=new T.Vector3(Math.cos(a)*12,y+3,Math.sin(a)*12),to=new T.Vector3(Math.sin(i)*1.2,y*.8,Math.cos(i*1.7)*3),d=to.sub(o).normalize(),h=new T.Raycaster(o,d).intersectObjects(all,false)[0];if(!h)continue;seen++;if(h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(d)>1e-6)bad++}
 assert.ok(seen>400);assert.ok(bad<=seen*.06,bad+' of '+seen)
});
test('tracks and wheels: rolled together, separately, and a full lap closes',()=>{
 const t=buildTank(),w=t.root.children.find(q=>q.name==='Tank wheels'),l=t.root.children.find(q=>q.name==='Tank tracks'),v=w.instanceMatrix.version,m=new T.Matrix4(),z=i=>{l.getMatrixAt(i,m);return m.elements[14]},y=i=>{l.getMatrixAt(i,m);return m.elements[13]};
 t.roll(0,0);assert.equal(w.instanceMatrix.version,v,'standing costs nothing');
 let low=0;for(let i=0;i<l.count/2;i++)if(y(i)<.06&&Math.abs(z(i))<1.2)low=i;const a=z(low),b=z(low+l.count/2);t.roll(.1,0);assert.ok(Math.abs(z(low)-(a-.1))<.01,'the lower run stays where it lies on the road');assert.equal(z(low+l.count/2),b);
 const x=buildTank().root.children.find(q=>q.name==='Tank tracks');x.getMatrixAt(low,m);assert.ok(Math.abs(m.elements[14]-a)<1e-6,'two tanks do not share their tracks')
});
test('the interlock keypad is the first thing met from behind, at a reachable height, on the centre line',()=>{
 const t=buildTank();t.root.updateWorldMatrix(true,true);const [x,y,z]=TANK.keypad;
 for(const dx of [-.15,0,.15]){const h=new T.Raycaster(new T.Vector3(x+dx,y,-6),new T.Vector3(0,0,1)).intersectObject(t.root,true)[0];assert.ok(h&&Math.abs(h.point.z-z)<.12,String(h?.point.z))}
 assert.ok(y>.5&&y<1.2&&x===0)
});
