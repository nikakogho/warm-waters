import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {installFieldRadio} from '../src/city/field-radio.js';

function rig(){
 const bus=new EventEmitter(),rows=[];
 const g={state:'playing',story:{roaming:true},city:{chapters:{}},player:{},bus,ui:{},voice:{}};
 const view={covered:false,busy:()=>view.covered,show(q){view.live=q;rows.push(q)},clear(){view.live=null}};
 const radio=installFieldRadio(g,view);
 return {rows,view,g,emit:(key,data)=>bus.emit('city:'+key,data),tick:radio.update,reset:radio.restore}
}
test('five sites report real events once and a capture replaces pending sabotage',()=>{
 for(const id of ['prison','depot','fuel','barracks','radio']){
  const {emit,tick,rows,g}=rig();
  tick(600);assert.equal(rows.length,0);
  g.ui.coversGuide=true;emit('fortSabotaged',{id});tick(.2);emit('fortCaptured',{id});tick(1);
  assert.equal(rows.length,0);
  g.ui.coversGuide=false;tick(.25);tick(30);
  assert.equal(rows.length,1);assert.match(rows[0].speaker,/Lela/);
  emit('fortSabotaged',{id});tick(.25);
  assert.match(rows[1].speaker,/Belsky/);
 }
});
test('Lela passes on Gigo’s signature only if his brother spoke before the records were taken',()=>{
 const {emit,tick,rows,g,reset,view}=rig();
 const done=new Set(['liberty-informant']);
 g.city.war={done:id=>done.has(id)};
 view.covered=true;
 emit('fortCaptured',{id:'prison'});
 done.add('stairs-informant');
 view.covered=false;tick(.25);
 assert.match(rows[0].text,/Prison transfers/);
 reset();emit('fortSabotaged',{id:'prison'});tick(.25);
 assert.doesNotMatch(rows[1].text,/Gigo/);
 reset();emit('fortCaptured',{id:'prison'});tick(.25);
 assert.match(rows[2].speaker,/Lela/);
 assert.match(rows[2].text,/Gigo signed for his coat before the transfer.*tell his brother/);
 reset();tick(60);assert.equal(rows.length,3)
});
test('a false order preempts chatter, expires during dialogue and never marks a truck itself',()=>{
 const {emit,tick,rows,view,g}=rig();
 emit('reliefSent',{serial:1,manifest:[{},{}]});tick(.1);
 assert.match(view.live.text,/Two men/);
 emit('resistance',{kind:'halt',district:'liberty',text:'Stop order.'});tick(.1);
 assert.equal(view.live.text,'Stop order.');
 assert.equal(g.city.pin,undefined);
 g.voice.live=1;tick(.3);assert.equal(view.live,null);
 emit('resistance',{kind:'jam',district:'mast',text:'Channel out.'});tick(.2);
 g.voice.live=0;tick(1.1);tick(30);assert.equal(rows.length,2);
});
test('unloading or losing the truck invalidates pending intercepts',()=>{
 const {emit,tick,rows}=rig();
 emit('reliefSent',{manifest:[{}]});emit('reliefLanded',{});tick(.2);
 assert.equal(rows.length,0);
 emit('reliefSent',{manifest:[{},{}]});emit('reliefLost',{lost:[{}]});tick(.2);
 assert.equal(rows.length,1);assert.match(rows[0].text,/still aboard/);
});
test('scene, bunker, mission and map suppression plus restore cleanup',()=>{
 const {emit,tick,rows,g,view,reset}=rig();
 const hint=()=>{emit('shift',{night:true});tick(.3)};
 g.story.roaming=false;hint();g.story.roaming=true;
 g.player.mode='scene';hint();g.player.mode='walk';
 g.city.chapters.inside=true;hint();g.city.chapters.inside=false;
 view.covered=true;hint();reset();
 view.covered=false;tick(1);assert.equal(rows.length,0);
 hint();assert.ok(view.live);g.bus.emit('state',{state:'paused'});assert.equal(view.live,null);
});
test('bursts coalesce into one watch report and respect quiet time',()=>{
 const {emit,tick,rows}=rig();
 for(let i=0;i<10;i++)emit('shift',{night:true});tick(.2);
 emit('postWithdrawn',{});tick(11);assert.equal(rows.length,1);
 tick(3);assert.equal(rows.length,2);tick(60);assert.equal(rows.length,2)
});
test('reports account for depot closure and query the last load only at transmission',()=>{
 const {emit,tick,rows,g,reset}=rig();
 g.city.forts={offline:id=>id==='depot'};
 emit('fortCaptured',{id:'barracks'});tick(.25);
 assert.match(rows[0].text,/depot out/);
 reset();g.ui.coversGuide=true;
 emit('fortCaptured',{id:'depot'});tick(3);
 g.city.posts={delivery:()=>({count:1})};g.ui.coversGuide=false;
 tick(.25);assert.match(rows[1].text,/last load/);
 reset();emit('fortCaptured',{id:'depot'});g.city.posts.delivery=()=>null;tick(.25);
 assert.doesNotMatch(rows[2].text,/last load/)
});
test('unloading ends the temporary lorry report even if time remains',()=>{
 const {emit,tick,view}=rig();
 emit('resistance',{kind:'halt',district:'vera',text:'Marked for 25 s.'});tick(.2);
 assert.ok(view.live);emit('reliefLanded',{});assert.equal(view.live,null)
});
