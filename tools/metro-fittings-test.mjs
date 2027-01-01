import test from 'node:test';
import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {statSync} from 'node:fs';
test('one compact station dressing draw clears rail and boarding lanes',async()=>{
 const file='assets/street/platform-fittings.glb';
 const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
 const root=doc.getRoot(),nodes=root.listNodes();
 assert.match(root.getAsset().copyright,/Alex Murias.*CC BY 4.0/);
 assert.equal(nodes.length,1);
 assert.equal(root.listTextures().length,1);
 assert.deepEqual(root.listTextures()[0].getSize(),[768,512]);
 assert.ok(statSync(file).size<200000);
 const n=nodes[0],p=n.getMesh().listPrimitives()[0],v=p.getAttribute('POSITION');
 assert.ok(p.getIndices().getCount()<=4000*3);
 const groups=new Set();
 for(let i=0;i<v.getCount();i++){
  const [x,y,z]=v.getElement(i,[]).map((q,k)=>q*n.getScale()[k]+n.getTranslation()[k]);
  assert.ok(y>=0&&z>=6.10&&z<9);
  if(z<7){assert.ok(Math.abs(x-3)<.25&&y>1&&y<1.85);groups.add('cabinet')}
  else{
   assert.ok(y<1);
   const center=[-12,0,12,-10.32,13.68].find(k=>Math.abs(x-k)<(k%12?.3:1.21));
   assert.notEqual(center,undefined);groups.add(center);
  }
 }
 assert.equal(groups.size,6);
});
