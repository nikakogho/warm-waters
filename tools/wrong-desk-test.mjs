import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {dispatchScript} from '../src/story/wrong-desk.js';
import {installAvenue} from '../src/city/avenue.js';
function setup(city=false){
 const calls=[],story={phase:'intel',collected:[]},bus=new Bus();
 const g={story,bus,mission:{id:city?'stairs':'rustaveli'},scene:new Scene(),physics:{lineOfSight:()=>false},
  world:{groundAt:()=>0,uptown:{roads:[[[0,0],[0,-3000]]],ground:()=>0}},
  player:{pos:new Vector3(),eye:()=>new Vector3(),mode:'walk',grounded:true,addInteractable:i=>calls.push(i)},
  ai:{alert:'calm',enemies:[],placePost(s){const e={...s,alive:true,state:'post',health:80};this.enemies.push(e);return e}},
  city:city?{save:()=>true,occupation:{},life:{},requestSave(){}}:undefined,
  ui:{toast(){},subtitle(){}}};
 const op=city?installAvenue(g,()=>{}):dispatchScript(g,story);bus.emit('reset');
 const site=city?op.phone:op.site;
 const action=calls.find(a=>a.id==='wrong-desk');
 const guard={id:site.guard,pos:site.goal.clone().add(new Vector3(12,0,0)),alive:true,state:city?'post':'patrol'};
 g.ai.enemies.push(guard);g.player.pos.copy(site.pos);
 return {op,g,guard,action}
}
test('Standalone, the clerk’s reference only helps before taking the duplicate',()=>{
 const {g,op,action,guard}=setup();
 assert.ok(!action.enabled());action.onUse();assert.ok(!guard.duty);
 g.story.collected.push({id:'carbon'});assert.ok(action.enabled());
 g.story.phase='radios';assert.ok(!action.enabled());action.onUse();assert.ok(!guard.duty);
 op.restore({called:true});g.story.phase='intel';assert.ok(!action.enabled());
 op.reset();assert.ok(action.enabled())
});
test('The real sentry must be free to answer. A challenge interrupts the order and spends the call',()=>{
 for(const city of [false,true]){
  const {g,op,guard,action}=setup(city);
  if(city)op.restore({running:true,bits:1});else g.story.collected.push({id:'carbon'});
  const other=()=>{};
  guard.duty=other;action.onUse();assert.equal(guard.duty,other);assert.ok(action.enabled());
  guard.duty=null;
  for(const k of ['yielded','held','disarmed','asleep','chat','script']){
   guard[k]=true;action.onUse();assert.ok(!guard.duty&&action.enabled());guard[k]=false
  }
  g.ai.alert='combat';action.onUse();assert.ok(!guard.duty&&action.enabled());
  g.ai.alert='calm';action.onUse();assert.ok(guard.duty&&!action.enabled());
  g.ai.alert='combat';op.update(.2);assert.ok(!guard.duty);
  const save=op.snapshot();assert.equal(save.called,true);op.restore(save);
  g.ai.alert='calm';action.onUse();assert.ok(!guard.duty&&!action.enabled())
 }
});
test('City, no free call before the chapter or when the duplicate is gone',()=>{
 const {op,action}=setup(true);
 assert.ok(!action.enabled());
 for(const bits of [0,1,2,3,7]){op.restore({running:true,bits});assert.equal(action.enabled(),bits===1)}
});
test('The handset remains on the stand when the light goes out. Two meshes at close range',()=>{
 const {op,g,action}=setup();op.update(.1);
 const phone=g.scene.children[0],bulb=phone.children[0];
 assert.ok(phone.visible&&!bulb.visible);
 assert.ok(phone.geometry.index.count<7500);
 g.story.collected.push({id:'carbon'});op.update(.1);assert.ok(bulb.visible);
 action.onUse();op.update(.1);assert.ok(!bulb.visible&&phone.visible);
 g.player.pos.x+=60;op.update(.1);assert.ok(!phone.visible)
});

test('An unlisted courier supplies the reference before either list, once only',()=>{
 const {op,g,action}=setup(true);
 g.city.extraction={unlisted:false};op.restore({running:true,bits:0});
 const reference=()=>op.locations().find(p=>p.label.includes('Blue Four'));
 assert.ok(!reference()&&!action.enabled());
 g.city.extraction.unlisted=true;
 assert.ok(reference()&&action.enabled());
 g.city.pin=reference();action.onUse();op.update(.1);
 assert.equal(g.city.pin,null);assert.ok(!reference());
 op.restore({...op.snapshot(),bits:1});assert.ok(!action.enabled());
 op.restore({running:true,bits:2});assert.ok(!reference()&&!action.enabled())
});
