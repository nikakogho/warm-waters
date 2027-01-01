import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene,Vector3} from 'three';
import {countJob} from '../src/city/line-count.js';
import {lineVisit} from '../src/city/line-visit.js';
import {createLineTrain} from '../src/city/line-train.js';

function setup(){
 const line={at:(x,z,y=1)=>new Vector3(x,y,z)},events=[],actions=new Set(),claims=[];
 const g={state:'playing',physics:{},scene:new Scene(),player:{pos:line.at(-35,9),alive:true,mode:'walk',grounded:true,
  addInteractable(i){actions.add(i);return ()=>actions.delete(i)}},
  ui:{subtitle:(name,m)=>events.push(m),toast:m=>events.push(m)},bus:{on:()=>()=>{}},
  city:{underLine:{active:true},progression:{claimed:key=>claims.includes(key),award:key=>claims.push(key)}}};
 const train=createLineTrain(g,line,()=>({root:new Group(),update(){},dispose(){}}));
 const watch={high:false,alerted(){return this.high}};
 const art=()=>({restore(){},update(){}});
 const empty=()=>({actions:[],snapshot:()=>({}),...art()});
 const j=lineVisit(g,line,watch,train,(...args)=>countJob(...args,art),empty);
 function wait(t){
  for(let k=0;k<Math.round(t*30);k++){train.update(1/30);j.update(1/30)}
 }
 wait(.1);
 function action(id){
  const a=[...actions].find(o=>o.id==='count-'+id);
  if(!a)return false;
  g.player.pos.copy(a.pos);
  if(!a.enabled()||a.deny)return false;
  a.onUse();return true
 }
 const read=()=>j.snapshot().count;
 const reset=(data={})=>j.restore({count:data});
 return {g,train,j,read,reset,events,actions,claims,watch,action,wait}
}
for(const direction of [1,-1])for(const loaded of [0,1,2]){
 test('physical pass, coach '+loaded+' in direction '+direction,()=>{
  const {g,train,j,read,reset,action,claims,wait}=setup();
  if(direction<0)wait(28.2);
  reset({loaded});assert.equal(train.state.direction,direction);
  assert.ok(!action('print'));assert.ok(action('arm'));
  wait(direction===1?14:21);
  const expected=[18,18,18];expected[loaded]=27;
  assert.deepEqual(read().trace,expected);
  reset(read());assert.ok(action('print'));
  const answer=['circle','triangle','square'][loaded];
  assert.ok(action(answer));assert.equal(read().outcome,'inspection');
  reset(read());assert.equal(action(answer),false);
  g.city.underLine.active=false;j.update(.1);g.city.underLine.active=true;j.update(.1);
  assert.equal(read().outcome,'inspection');assert.deepEqual(claims,['line:count'])
 })
}
test('mid-pass arming, retreat, alert, retry and fresh evidence after rejection',()=>{
 const {g,events,read,reset,action,watch,claims,wait}=setup();
 watch.high=true;assert.equal(action('arm'),false);watch.high=false;
 wait(10);assert.ok(action('arm'));wait(5);assert.deepEqual(read().trace,[0,0,0]);
 const loaded=read().loaded;
 wait(27);g.city.underLine.active=false;wait(5);reset(read());
 assert.deepEqual(read().trace,[0,0,0]);g.city.underLine.active=true;
 wait(30);assert.equal(read().loaded,loaded);
 assert.ok(action('print'));assert.ok(action(['triangle','square','circle'][loaded]));
 assert.equal(read().printed,false);assert.equal(read().armed,false);assert.deepEqual(read().trace,[0,0,0]);
 assert.ok(!action('circle'));assert.equal(claims.length,0);assert.match(events.at(-1),/fresh evidence/);
 assert.ok(action('arm'));assert.equal(read().loaded,loaded)
})

