import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {lineMosaic} from '../src/city/line-mosaic.js';
const line={at:(x,z,h=1)=>new Vector3(x,h,z)};
function fixture(){
 let saves=0;
 const g={city:{underLine:{active:true},requestSave(){saves++}},player:{alive:true,pos:line.at(43,-5.5)}};
 const train={phase:'safe',crossing(x){assert.equal(x,43);return this.phase}};
 const watch={alerted(){return !!this.seen}};
 const s={},job=lineMosaic(g,line,watch,train,s);
 const use=(...ids)=>{for(const id of ids)job.actions.find(a=>a.id==='mosaic-'+id).use()};
 return {s,job,use,g,train,watch,get saves(){return saves}}
}
for(const choice of ['name','signatures'])test('Hold Still · '+choice+' persists, other choice and repeat use denied',()=>{
 const f=fixture(),{job,use,g,s,train,watch}=f;
 const [one,two]=choice==='name'?['crate','desk']:['desk','crate'];
 assert.ok(job.target().pos.equals(job.home));
 use(one);assert.equal(s.pieces,0);
 use('start',one,one);assert.equal(s.pieces,one==='desk'?1:2);
 const partial=JSON.parse(JSON.stringify(job.snapshot()));
 job.restore();job.restore(partial);
 watch.seen=true;use(two);assert.equal(s.pieces,partial.pieces);
 watch.seen=false;use(two);assert.equal(s.pieces,3);
 train.phase='warning';use('fit');assert.equal(s.fitted,false);
 train.phase='safe';use('fit',choice);assert.equal(s.outcome,'');
 assert.equal(s.fitted,true);
 train.phase='blocked';g.city.underLine.active=false;job.update(1);
 assert.equal(s.rubbed,false);
 g.city.underLine.active=true;job.update(0);assert.equal(s.rubbed,false);
 job.update(.1);job.update(.1);assert.equal(f.saves,1);
 use(choice);assert.equal(s.outcome,'');
 train.phase='safe';watch.seen=true;use(choice);assert.equal(s.outcome,'');
 watch.seen=false;use(choice);assert.equal(s.outcome,choice);
 const saved=JSON.parse(JSON.stringify(job.snapshot()));
 job.restore(saved);use('name','signatures','fit','start');assert.equal(s.outcome,choice);
 assert.equal(job.target(),null);assert.deepEqual(job.snapshot(),saved)
});
test('pre-line saves and partial data never fake a passing train',()=>{
 const {job,s}=fixture();
 for(const raw of [undefined,null,{},{outcome:"signatures"},{started:true,pieces:7,rubbed:true},{pieces:3,fitted:true,outcome:'other'}]){
  job.restore(raw);assert.equal(s.outcome,'');assert.equal(s.rubbed,false);
  assert.ok(job.target().pos)
 }
});
test('wall redraws on stage changes only, collected fragments disappear and scene resources release',()=>{
 const {job,g,use,train}=fixture(),painted=[];
 const pen={fillText(t){painted.push(t)}};
 for(const k of ['fillRect','beginPath','lineTo','arc','closePath','fill','save','translate','scale','restore'])pen[k]=()=>{};
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>pen})};
 try{
  g.scene=new Scene();job.update(.1);
  const root=g.scene.getObjectByName('Hold Still'),panel=root.getObjectByName('Mosaic');
  let released=0;panel.material.map.addEventListener('dispose',()=>released++);
  const tiles=root.children.filter(c=>c.name==='Ceramic fragment');
  const initial=painted.length;job.update(.1);assert.equal(painted.length,initial);
  use('start','desk');job.update(.1);assert.deepEqual(tiles.map(k=>k.visible),[false,true]);
  use('crate','fit');job.update(.1);assert.ok(painted.includes('WAIT FOR THE TRAIN'));
  train.phase='blocked';job.update(.2);assert.ok(painted.includes('SIGNATURES  →'));
  train.phase='safe';use('signatures');job.update(.1);
  assert.ok(painted.includes('მაია   ·   ლალი   ·   გივი'));
  g.city.underLine.active=false;job.update(.1);assert.equal(g.scene.children.length,0);assert.equal(released,1);
  g.city.underLine.active=true;job.update(.1);assert.ok(g.scene.getObjectByName('Mosaic'));
  job.dispose();assert.equal(g.scene.children.length,0)
 }finally{if(previous)globalThis.document=previous;else delete globalThis.document}
});
