import test from 'node:test';
import assert from 'node:assert/strict';
import {front} from '../src/world/facade.js';
import {Batch} from '../src/world/batch.js';
import {trim} from '../src/city/frontage-trim.js';
import {L} from '../src/world/textures.js';

test('the packed wall seed leaves the same empty bays in CPU trim and float32 facade masks',()=>{
 for(let seed=0;seed<255;seed++){
  const p=front(seed,3.2,1);
  for(let floor=0;floor<6;floor++){
   let blanks=0;
   for(let bay=0;bay<17;bay++){
    const x=Math.fround(bay*7+floor*13+seed*5+.5);
    const empty=x-17*Math.floor(Math.fround(x/17))<1;
    assert.equal(p.blank(bay,floor),empty);
    if(empty)blanks++
   }
   assert.equal(blanks,1)
  }
 }
});

test('arched shopfront caps fit occupied first-floor bays inside the existing stone batch',()=>{
 const b=new Batch(),caps=[],quad=b.quad;
 b.quad=function(a,u,c,d,layer,...rest){
  if(layer===L.ashlar&&a[2]===.006&&c[2]===.17)caps.push([a,u,c,d]);
  return quad.call(this,a,u,c,d,layer,...rest)
 };
 const width=21,bays=7;
 let seen=0;
 for(let seed=0;seed<255;seed+=5){
  caps.length=0;
  const p=front(seed,Math.floor(25.5*width/bays)/25.5,1);
  b.with(1,()=>trim(b,width,2,bays,seed,true,6.4,1,seed,()=>({type:1})));
  const expected=[];
  if(p.hood&&3.2+p.y1+p.tw+.16<6.4-.37)
   for(let i=0;i<bays;i++)if(!p.blank(i,1))expected.push((i+.5)*width/bays-width/2);
  assert.deepEqual(caps.map(([a,u])=>(a[0]+u[0])/2),expected);
  seen+=caps.length
 }
 assert.ok(seen>50);
 assert.ok([...b.b.keys()].every(k=>k.includes('|1|')))
});
