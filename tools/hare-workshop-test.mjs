import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installTwoHares} from '../src/city/two-hares.js';
import {HOMES,homeFrame} from '../src/city/houses-north.js';
import {buildings} from '../src/world/frontage-data.js';

test('Puppet maker pins only earned prints, releases them and returns to the same bench from a save',()=>{
 const plan=HOMES.find(h=>h.id===30667);
 const poly=buildings.find(([id,,,p])=>id===plan.id&&p[0][0]===plan.first)[3];
 const {at,local}=homeFrame({poly,plan});
 const s={plan,floor:39,at};
 const player={pos:new Vector3(),mode:'walk'},[x,z]=at(16,4.3);
 player.pos.set(x,39,z);
 const g={world:{uptown:{survey:true,northHomes:[s],iveria:{at:(x,z,y=0)=>new Vector3(x,y,z)}}},
  player,mission:{id:'stairs'},scene:new Scene(),story:{roaming:true},bus:new Bus(),city:{chapters:{}}};
 const api=installTwoHares(g),draw=()=>{api.update(1/30);return g.scene.getObjectByName('Two Hares workshop')};
 assert.equal(draw(),undefined);assert.equal(api.locations.length,1);
 api.restore({solo:true});assert.equal(draw().children.length,1);assert.match(draw().children[0].name,/Star Catcher/);
 const door=api.locations[1];assert.deepEqual([door.x,door.z],at(5.2,-1.25));
 api.restore({pair:true});assert.equal(draw().children.length,1);assert.match(draw().children[0].name,/Together/);
 api.restore({pair:true,solo:true});const both=draw();assert.equal(both.children.length,2);
 assert.equal(both,draw());both.updateMatrixWorld(true);
 let disposed=0;
 for(const m of both.children){
  assert.equal(m.geometry.index.count,12);
  for(const o of [m.geometry,m.material])o.addEventListener('dispose',()=>disposed++);
  for(let i=0;i<8;i++){
   const p=new Vector3().fromBufferAttribute(m.geometry.attributes.position,i).applyMatrix4(m.matrixWorld);
   const [u,d]=local(p.x,p.z);
   assert.ok(u>=17.2&&u<=18&&Math.abs(d-4.3)<.95&&p.y>=39.79&&p.y<40.2)
  }
 }
 const saved=api.snapshot();
 player.pos.x+=55;assert.equal(draw(),undefined);assert.equal(disposed,4);
 api.restore();assert.equal(api.locations.length,1);player.pos.x=x;
 api.restore(saved);assert.equal(draw().children.length,2);assert.deepEqual(api.locations[1].label,door.label);
 g.city.chapters.running=true;assert.equal(draw(),undefined);assert.deepEqual(api.locations,[]);
 g.city.chapters.running=false;assert.equal(draw().children.length,2);
 api.restore({});assert.equal(draw(),undefined)
});
