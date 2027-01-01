import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuide,fieldGuide} from '../src/ui/guide.js';
import {lookReminder,urgentHud} from '../src/ui/objective-layout.js';

class El{
 attrs={};
 setAttribute(k,v){this.attrs[k]=v;if(k==='hidden')this.hidden=true}
 kids=[];
 append(...kids){this.kids.push(...kids)}
 replaceChildren(e){this.card=e;this.topic=e.attrs['data-topic']}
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

function patrol(t,known=['scout','rock','sneak']){
 const old=globalThis.localStorage;
 const saved=new Set(known);
 globalThis.localStorage={getItem:()=>JSON.stringify([...saved]),setItem:(k,v)=>JSON.parse(v).forEach(id=>saved.add(id))};
 t.after(()=>globalThis.localStorage=old);
 const g={ai:{alert:'calm'},settings:{},city:{},weapons:{grenades:3},player:{mode:'walk',mines:2}};
 let box;const guide=createGuide(g,{append:e=>box=e});
 const tick=(n,covered=false)=>{for(let i=0;i<n;i++)guide.update(.25,covered)};
 return {g,tick,saved,box}
}
test('a restored wave defers the unseen binocular page and does not reteach turning',t=>{
 const {g,box:hint,tick,saved}=patrol(t,[]);
 g.input={fallback:true,down:()=>false};
 g.story={checkpoint:{memory:{}}};
 g.ai.reinforcementsIn=20;
 const update=()=>{
  const covered=urgentHud(g.ai.alert,g.ai.reinforcementsIn,0,0,0);
  assert.equal(lookReminder(g,1,covered),'');
  tick(1,covered)
 };
 for(let i=0;i<80;i++)update();
 assert.ok(hint.hidden&&!saved.has('scout'));
 g.ai.reinforcementsIn=0;
 for(let i=0;i<8;i++)update();
 assert.ok(!hint.hidden);assert.equal(hint.topic,'scout');
 g.ai.alert='suspicious';update();assert.ok(hint.hidden);
 g.ai.alert='combat';update();assert.ok(hint.hidden&&!saved.has('scout'));
 g.ai.alert='calm';for(let i=0;i<32;i++)update();
 assert.ok(saved.has('scout'));
 for(const timers of [[1,0,0],[0,1,0],[0,0,1]])assert.ok(urgentHud('calm',null,...timers));
 g.input.fallback=false;
 assert.match(lookReminder(g,1,true),/Click/)
});
test('passing the inventory timers quietly leaves both pages unseen until actual use',t=>{
 const {g,tick,saved,box}=patrol(t);
 g.weapons.holstered=true;tick(280);
 assert.ok(box.hidden);assert.ok(!saved.has('grenade')&&!saved.has('trap'));
 g.weapons.holstered=false;g.player.crouched=true;tick(45);
 assert.ok(box.hidden);g.weapons.throwing=true;tick(1);
 assert.equal(box.topic,'grenade');assert.ok(!box.hidden);
 g.weapons.throwing=false;tick(40,true);assert.ok(box.hidden&&!saved.has('grenade'));
 tick(32);assert.ok(saved.has('grenade'));g.player.placing=true;tick(1);
 assert.equal(box.topic,'trap');assert.ok(!box.hidden)
});
test('a passive reminder interrupted by scouting cannot consume the page or leak into the search',t=>{
 const {g,tick,saved,box}=patrol(t);
 tick(156);assert.equal(box.topic,'grenade');assert.ok(!box.hidden);
 g.player.binoculars=true;tick(1);assert.ok(box.hidden);
 g.player.binoculars=false;g.city.pin={crewTip:'c2'};tick(120);
 assert.ok(box.hidden&&!saved.has('grenade')&&!saved.has('trap'));
 g.city.pin=null;g.ai.alert='suspicious';tick(4);assert.ok(box.hidden);
 g.ai.alert='calm';tick(1);assert.ok(!box.hidden);tick(32);
 assert.ok(saved.has('grenade'));tick(40);assert.equal(box.topic,'trap')
});

test('Baths weapon cue follows scouting and defers to actual input, prompts and other lessons',t=>{
 const {g,tick,saved,box}=patrol(t,['scout','rock','grenade','sneak','trap']);
 g.mission={id:'baths'};g.story={phase:'scout'};
 g.weapons.owns=id=>['ak','carbine','crossbow'].includes(id);
 tick(70);assert.ok(box.hidden);
 g.story.phase='descend';g.player.promptText='Ride the cable';tick(2);assert.ok(box.hidden);
 g.player.promptText=null;tick(1);assert.equal(box.topic,'loadout');assert.ok(!box.hidden);
 assert.equal(box.card.kids.length,2,'in-play card keeps only its heading and illustrations');
 g.weapons.aiming=true;tick(2);assert.ok(box.hidden&&!saved.has('loadout'));
 g.weapons.aiming=false;g.ai.alert='combat';tick(25);assert.ok(box.hidden&&!saved.has('loadout'));
 g.ai.alert='calm';tick(24);assert.ok(saved.has('loadout'));tick(90);assert.ok(box.hidden)
});
test('No loadout cue for an absent crossbow, and the binocular lesson still goes first',t=>{
 const {g,tick,box}=patrol(t,[]);
 g.mission={id:'baths'};g.story={phase:'clear'};
 g.weapons.owns=()=>true;tick(8);assert.equal(box.topic,'scout');
 g.weapons.owns=id=>id!=='crossbow';tick(85);assert.ok(box.hidden);
 const page=fieldGuide().kids.find(e=>e.attrs['data-topic']==='loadout');
 assert.match(page.kids[2].kids[0],/straight for 25 m.*Lead moving targets/);
 assert.deepEqual(page.kids[1].kids.map(panel=>panel.kids.slice(1).map(q=>q.kids[0])),[['2','Rifle'],['3','Carbine'],['4','Crossbow']])
});
