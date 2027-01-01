import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {surrender} from '../src/ai/surrender.js';
import {installDailyAnswer} from '../src/city/daily-answer.js';

function fixture(time=23.9){
 const listeners={},toasts=[],keys=new Set(),v=new Vector3();
 let saves=0,question;
 const g={city:{weather:{time},requestSave(){saves++}},
  ui:{toast:text=>toasts.push(text),prompt(){}},
  stats:{},player:{mode:'walk',pitch:0,yaw:0},world:{},weapons:{},
  input:{pressed:name=>keys.has(name),down:name=>keys.has(name)},
  bus:{on(k,f){(listeners[k]??=[]).push(f)},emit(k,data){for(const f of listeners[k]||[])f(data)}}};
 const a=installDailyAnswer(g,{question:q=>question=q});
 const A={ctx:g,t:2,enemies:[],alive:1,P:{eye:new Vector3(0,1.6,0),pos:v,active:true},
  paths:{cancel(){},snap:()=>null},bodies:[],boxes:[],checkCleared(){},los:()=>true};
 const yields=surrender(A);
 function soldier(id='p1',streetPost=false){
  const e={id,type:'rifleman',streetPost,alive:true,pos:new Vector3(0,0,-1.3),health:60,
   actor:{play(){},setWeaponVisible(){}}};
  A.enemies.push(e);return e
 }
 return {a,g,A,keys,yields,soldier,toasts,get saves(){return saves},get question(){return question}}
}
test('no free checkpoint passage, no stale choice and no reward from a dead soldier',()=>{
 const f=fixture(),{a,g,yields,soldier}=f;
 const e=soldier();yields.yield(e,{gun:false});
 assert.equal(a.read().known,false);
 g.bus.emit('enemy:killed',{enemy:e});yields.gone(e);
 g.bus.emit('enemy:tied',{enemy:e});
 for(let i=0;i<3;i++){
  assert.ok(a.start());a.update();assert.equal(f.question.known,null);
  f.question.select(i);assert.equal(a.result,'wrong');a.cancel()
 }
 assert.equal(f.saves,0);
 a.start();a.update();const old=f.question;a.cancel();a.start();old.select(1);
 assert.equal(a.result,null);a.update();f.question.select(3);assert.equal(a.result,'cancelled')
});
test('real surrender then tie and U release, repeated contacts award once',()=>{
 const f=fixture(),{a,g,yields,soldier,keys,A}=f;
 const e=soldier();yields.yield(e,{gun:false});yields.tie(e);
 assert.ok(a.read().known);
 keys.add('releasePrisoner');yields.update();keys.clear();A.t+=1;
 g.input.down=()=>true;yields.update();assert.ok(e.released);
 const e2=soldier('p2');yields.yield(e2,{gun:false});yields.tie(e2);
 assert.equal(f.saves,1);
 const saved=JSON.parse(JSON.stringify(a.snapshot()));
 const other=fixture();other.a.restore(saved);assert.deepEqual(other.a.read(),a.read());
 a.start();a.update();const q=f.question;
 assert.equal(new Set(q.options).size,4);assert.ok(q.options.includes(a.read().answer));
 q.select(q.options.indexOf(a.read().answer));assert.equal(a.result,'correct');assert.equal(f.question,null);
 g.city.weather.time=24;assert.equal(a.result,'cancelled');assert.equal(a.read().known,false);
 a.restore(saved);assert.equal(a.read().known,false)
});
test('vehicle dismount survives a quiet custody reload, but never feeds the next day',()=>{
 const f=fixture(),driver=f.soldier('roadblock-driver-1',true);
 f.yields.yield(driver,{gun:false});
 const saved=f.a.snapshot();
 for(const time of [23.99,24,48]){
  const h=fixture(time),e=h.soldier(driver.id,true);
  h.a.restore(saved);assert.ok(h.yields.restorePrisoner(e,{}));
  h.yields.tie(e);assert.equal(h.a.read().known,time<24)
 }
 f.a.start();f.a.update();const stale=f.question;
 f.g.city.weather.time=24;stale.select(1);assert.equal(f.a.result,'cancelled');
 f.yields.tie(driver);assert.equal(f.a.read().known,false)
});
test('legacy and malformed receipts do not award intel',()=>{
 const {a}=fixture();
 for(const s of [undefined,null,{}, {day:0,known:'true',sources:{}},{day:1,known:true}]){
  a.restore(s);assert.deepEqual(a.read(),{day:0,known:false,answer:null})
 }
});
test('checkpoint keyboard handler accepts only the learned choice and suspends on map',()=>{
 const f=fixture(),{g,keys}=f;
 g.state='playing';
 const api=installDailyAnswer(g);
 const e=f.soldier();f.yields.yield(e,{gun:false});f.yields.tie(e);
 const q=api.ui.question;
 let frame;
 api.ui.question=value=>{if(value)frame=value;q(value)};
 api.start();api.update();
 const answer=frame.options.indexOf(api.read().answer);
 assert.ok(answer>=0);
 keys.add('checkpoint'+(answer+1));g.input.mapped=true;api.update();
 assert.equal(api.result,null);
 g.input.mapped=false;api.update();assert.equal(api.result,'correct');
 api.cancel();keys.clear();api.start();api.update();
 keys.add('checkpoint'+((frame.options.indexOf(api.read().answer)+1)%3+1));
 api.update();assert.equal(api.result,'wrong')
});
test('old untied prisoner cannot teach tomorrow, fresh surrender can',()=>{
 const f=fixture(),{a,g,soldier,yields}=f;
 const e=soldier();yields.yield(e,{gun:false});
 g.city.weather.time=24;yields.tie(e);assert.equal(a.read().known,false);
 const next=soldier('next');yields.yield(next,{gun:false});yields.tie(next);
 const word=a.read().answer;assert.ok(word);
 g.city.weather.time=48;assert.equal(a.read().known,false);
 const last=soldier('last');yields.yield(last,{gun:false});yields.tie(last);
 assert.ok(a.read().known);assert.notEqual(a.read().answer,word)
});
