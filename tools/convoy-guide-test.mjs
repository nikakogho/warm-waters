import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuide,fieldGuide} from '../src/ui/guide.js';

class El{
 attrs={};
 setAttribute(k,v){this.attrs[k]=v;if(k==='hidden')this.hidden=true}
 kids=[];
 append(...kids){this.kids.push(...kids)}
 replaceChildren(e){this.topic=e.attrs['data-topic']}
}
globalThis.document={createElement:()=>new El()};
globalThis.localStorage={getItem:()=>'["scout"]',setItem(){}};
function fixture(){
 let box;
 const g={mission:{id:'stairs'},world:{uptown:{survey:true}},story:{roaming:true},
  ai:{alert:'calm'},weapons:{},settings:{},player:{binoculars:true,mode:'walk',unarmed:true}};
 const guide=createGuide(g,{append:e=>box=e});
 const look=(a,n)=>{for(let i=0;i<n;i++){guide.observe(a);guide.update(.16,false)}};
 guide.update(2,false);
 return {look,g,box,lower(){g.player.binoculars=false;guide.update(.3,false)}}
}
test('only a steady observation prompts on lowering binoculars',()=>{
 const truck={crew:{}};
 const f=fixture();f.look(truck,4);f.look(null,1);f.look(truck,4);f.lower();assert.ok(f.box.hidden);
 const q=fixture();q.look(truck,5);assert.ok(q.box.hidden);q.lower();assert.equal(q.box.topic,'roadblock');
 const r=fixture();r.look({crew:{driverOutside:true}},6);r.lower();assert.equal(r.box.topic,'capture')
});
test('an interrupted look, wreck, or story encounter never prompts',()=>{
 for(const scenario of ['combat','wreck','chapter']){
  const f=fixture();
  f.g.city={chapters:{running:scenario==='chapter'}};
  f.look({wreck:scenario==='wreck'},7);
  if(scenario==='combat')f.g.ai.alert='combat';
  f.lower();f.g.ai.alert='calm';f.lower();assert.ok(f.box.hidden)
 }
});

test('the field guide illustrates both courier options without an extra HUD popup',()=>{
 const pages=fieldGuide().kids;
 for(const id of ['rattle','lift']){
  const page=pages.find(el=>el.attrs?.['data-topic']===id);
  assert.equal(page.kids[1].kids.length,3)
 }
});
