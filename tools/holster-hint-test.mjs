import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponHint,fieldGuide,createGuide} from '../src/ui/guide.js';

test('the holster reminder uses a spare ammo line only during calm city play on foot',()=>{
 const ctx={city:{occupation:{},life:{}},ai:{alert:'calm'},mission:{id:'baths'}};
 const w={},p={alive:true,mode:'walk'},gun={mag:4,reserve:5};
 const hint=()=>weaponHint(ctx,w,p,gun);
 assert.equal(hint(),'[0] Holster');ctx.mission.id='stairs';assert.equal(hint(),'[0] Holster');
 for(const [o,k,v] of [[ctx,'city',null],[ctx.ai,'alert','combat'],[ctx.city.occupation,'wanted',true],
  [ctx.city.life,'alerted',true],[w,'holstered',true],[w,'aiming',true],[w,'hidden',true],[w,'throwing',true],
  [p,'handsBusy',true],[p,'binoculars',true],[p,'mode','drive'],[p,'alive',false],[ctx,'input',{down:()=>true}]]){
  const old=o[k];o[k]=v;assert.equal(hint(),'',k);o[k]=old
 }
 gun.mag=0;assert.equal(hint(),'Press R');gun.reserve=0;assert.equal(hint(),'Empty');
 w.reloading=true;assert.equal(hint(),'Reloading')
});
test('the illustrated public street advice stays in the reference book',()=>{
 class Node {
  kids=[];
  append(child){this.kids.push(child)}
  setAttribute(k,v){this[k]=v}
  replaceChildren(row){this.topic=row['data-topic']}
 }
 globalThis.document={createElement:()=>new Node()};
 try{
  const page=fieldGuide().kids.find(row=>row['data-topic']==='holster');
  assert.equal(page.kids[1].kids.length,3);
  for(const word of ['0','ID checks','restricted','search'])assert.ok(page.kids[2].kids[0].includes(word));
  const root=new Node(),guide=createGuide({mission:{id:'stairs'},city:{},ai:{alert:'calm'},story:{roaming:true},
   settings:{},weapons:{},player:{mode:'walk',alive:true}},root);
  for(let i=0;i<200;i++){guide.update(.25,false);assert.notEqual(root.kids[0].topic,'holster')}
 }finally{delete globalThis.document}
});
test('the first alarm box nearby is explained once, a dead one never',()=>{
 class Node{kids=[];append(child){this.kids.push(child)}setAttribute(k,v){this[k]=v}replaceChildren(row){this.topic=row['data-topic']}}
 globalThis.document={createElement:()=>new Node()};const saved=globalThis.localStorage;
 const show=dead=>{const root=new Node(),far=v=>({distanceToSquared:()=>v**2});
  const guide=createGuide({mission:{id:'baths'},city:{},ai:{alert:'calm',alarmDisabled:()=>dead},story:{},settings:{},weapons:{},world:{markers:{alarms:[{id:'a',pos:{}}]}},
   player:{mode:'walk',alive:true,pos:far(9)}},root);let shown=false;for(let i=0;i<40;i++){guide.update(.25,false);shown||=root.kids[0].topic==='alarm'}return shown};
 try{assert.equal(show(true),false);assert.equal(show(false),true)}finally{delete globalThis.document;if(saved)globalThis.localStorage=saved}
});
test('the drop onto a soldier is explained the first time an edge offers it',()=>{
 class Node{kids=[];append(child){this.kids.push(child)}setAttribute(k,v){this[k]=v}replaceChildren(row){this.topic=row['data-topic']}}
 globalThis.document={createElement:()=>new Node()};const saved=globalThis.localStorage;
 const show=(above,grounded)=>{const root=new Node(),guide=createGuide({mission:{id:'baths'},city:{},ai:{alert:'calm'},story:{},settings:{},weapons:{},
   player:{mode:'walk',alive:true,grounded,_:{combat:{above}}}},root);let shown=false;for(let i=0;i<40;i++){guide.update(.25,false);shown||=root.kids[0].topic==='drop'}return shown};
 try{assert.equal(show(false,true),false);assert.equal(show(true,false),false);assert.equal(show(true,true),true)}finally{delete globalThis.document;if(saved)globalThis.localStorage=saved}
});
