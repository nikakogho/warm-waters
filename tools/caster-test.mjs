import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,DirectionalLight,Frustum,Matrix4,Mesh,MeshBasicMaterial,OrthographicCamera,PerspectiveCamera,Scene,Vector3} from 'three';
import {Scans} from '../src/world/scans.js';
import {StaticMapLayer} from '../src/world/static-scene.js';
import {createCascades} from '../src/cine/csm.js';

function lightVolume(){
 const sh=createCascades(new DirectionalLight()).shadow;
 return sh.getFrustum().setFromProjectionMatrix(new OrthographicCamera(-1,1,1,-1,.1,90).projectionMatrix)
}

test('narrow cascades skip only static tiles beyond the wind envelope',()=>{
 const light=lightVolume(),scene=new Scene(),layer=new StaticMapLayer(scene);
 const tile=x=>{
  const g=new BoxGeometry(1,1,60).translate(x,0,-32);
  g.computeBoundingBox();
  const m=new Mesh(g);m.matrixAutoUpdate=false;layer.add(m);
  return m
 };
 const far=tile(5),edge=tile(1.75);
 scene.updateMatrixWorld();
 assert.ok(Frustum.prototype.intersectsObject.call(light,far));
 assert.equal(light.intersectsObject(far),false);
 assert.equal(light.intersectsObject(edge),true);
 scene.position.x=-5;scene.updateMatrixWorld();
 assert.equal(light.intersectsObject(far),true);
 // A shutter can swing into view. It is never a world-space baked tile.
 scene.position.x=0;scene.add(far);scene.updateMatrixWorld();
 assert.equal(light.intersectsObject(far),true)
});

test('an offscreen scan still casts toward the viewer and packing follows lifts, visibility and LOD',async()=>{
 const scene=new Scene(),layer=new StaticMapLayer(scene),camera=new PerspectiveCamera(75);
 const settings={quality:'high'};
 const props={loadAll:async()=>[{parts:[{name:'tree',material:new MeshBasicMaterial(),
  lods:[1,.9,.75].map(s=>new BoxGeometry(s,1,s))}]}]};
 const s=new Scans({camera,settings,props});
 const tree=s.put('tree',0,0,-22,.4,1,{shadow:true,range:200});
 const other=s.put('tree',40,0,-22,0,1,{shadow:true,range:200});
 other.visible=false;
 await s.finish(layer);
 for(let i=0;i<3;i++)s.update();
 const parts=s.sets[0].meshes.flat();
 assert.ok(parts.every(m=>!m.frustumCulled));
 camera.rotation.y=Math.PI;camera.updateMatrixWorld();
 s.update();scene.updateMatrixWorld();
 const m=parts.find(m=>m.visible),light=lightVolume();
 const view=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 assert.ok(m.frustumCulled&&m.castShadow&&light.intersectsObject(m));
 assert.equal(view.intersectsObject(m),false);
 tree.lift(10);s.update();
 assert.equal(light.intersectsObject(m),false);
 tree.visible=false;other.visible=true;s.update();
 assert.ok(m.boundingSphere.containsPoint(new Vector3(40,0,-22)));
 assert.equal(light.intersectsObject(m),false);
 for(const quality of ['low','medium','high','ultra']){
  settings.quality=quality;
  for(const x of [39.7,34,5]){
   camera.position.set(x,0,-22);camera.updateMatrixWorld();s.update();
   const visible=parts.filter(q=>q.visible);
   assert.equal(visible.length,1);assert.equal(visible[0].count,1);
   assert.ok(visible[0].boundingSphere.containsPoint(new Vector3(40,0,-22)))
  }
 }
 other.visible=false;s.update();assert.ok(parts.every(m=>!m.visible))
});
