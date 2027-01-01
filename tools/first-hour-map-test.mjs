import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {operations} from '../src/ui/operations-map.js';
import {directory} from '../src/ui/directory.js';
import {installWar} from '../src/city/war.js';
import {PLACES} from '../src/city/war-plan.js';
import {HINT} from '../src/city/depot-plan.js';

function fixture(t){
 let handle;
 function element(){return {style:{},append(){},insertBefore(){},querySelector:()=>({}),
  replaceChildren(){},classList:{contains:s=>s==='on',toggle(){},remove(){}},lastChild:{}}}
 globalThis.document={createElement:element};
 globalThis.addEventListener=(e,f)=>{if(e==='keydown')handle=f};
 t.after(()=>{delete globalThis.document;delete globalThis.addEventListener});
 const earned=new Set(),war=PLACES.map((s,i)=>({...s,x:100+i,z:0}));
 const depot={id:'depot',x:190,z:0,label:'Supply depot',district:'liberty',sabotaged:true};
 const yard={id:'prison',x:1,z:0,label:'Detention yard',district:'stairs'};
 const uptown={survey:true,relays:Array(4).fill([0,0]),war,forts:[yard,depot],roads:[[[0,0],[200,0]]]};
 const story={x:40,z:0,label:'The Second Winter'};
 const g={state:'playing',story:{roaming:true},mission:{id:'stairs'},THREE:{Vector3},player:{pos:new Vector3()},
  world:{uptown,groundAt:()=>0},bus:{on(){}},nav:{path:(a,b)=>[a,b]},ui:{toast(){}},
  city:{jobs:{target(){}},home:{target(){}},chapters:{nextId:'winter',locations:[story]},forts:{sites:uptown.forts},
   progression:{claimed:k=>earned.has(k)},resistance:{locations:[{...yard,id:'jam-prison'}]}}};
 const city=g.city,w=city.war=installWar(g);
 city.territories={liberated:id=>w.free(id),status:id=>({state:'occupied',war:id==='baths'?null:w.progress(id)})};
 const screen=directory(g,element());screen.draw();
 const key=(code,repeat=false)=>handle({code,repeat,preventDefault(){},stopImmediatePropagation(){}});
 const square=()=>{for(let i=0;i<3;i++)key('ArrowRight');assert.equal(screen.report.rows[screen.report.index].id,'liberty')};
 return {g,city,w,key,screen,square,earned,depot,story}
}

test('district → O finds a required local site, Enter pins it, S returns to the story',t=>{
 const {city,w,screen,key,square,story}=fixture(t);
 const lockup=w.get('liberty-lockup');lockup.x=2;w.know(lockup.id);
 square();key('KeyO');
 assert.ok(screen.field);assert.equal(screen.selected.site,'liberty-outpost-1');
 assert.match(screen.selected.summary,/red phone/);
 assert.equal(city.pin,undefined);
 key('Enter');assert.equal(city.pin.label,screen.selected.label);
 key('KeyS',true);assert.ok(screen.field);
 key('KeyS');assert.equal(screen.field,false);assert.deepEqual(city.pin,story);
 assert.equal(city.footpath.at(-1).x,story.x)
});

test('operations → district → O keeps a disabled base in scope until captured',t=>{
 const {screen,key,square,earned}=fixture(t);
 for(let k=1;k<=3;k++)earned.add('war:liberty-outpost-'+k);
 key('KeyO');assert.equal(screen.selected.incident,'jam-prison');
 square();key('KeyO');assert.equal(screen.selected.site,'depot');
 assert.equal(screen.selected.kind,'Base');assert.equal(screen.selected.status,'Disabled');
 assert.match(screen.selected.summary,/Base/);
 square();key('ArrowDown');assert.ok(!screen.report.active&&!screen.field)
});

test('no hidden detours or unrelated reports when only the story remains',t=>{
 const {screen,key,square,city,earned,story}=fixture(t);
 for(let k=1;k<=3;k++)earned.add('war:liberty-outpost-'+k);
 earned.add('fort:depot');
 square();key('KeyO');assert.ok(screen.report.active);assert.equal(city.pin,undefined);
 key('KeyS');assert.ok(!screen.report.active);assert.deepEqual(city.pin,story)
});

test('once discovered the optional depot uses the same directions as the street',t=>{
 const {screen,key,w,earned}=fixture(t);
 for(const id of ['stairs-outpost-1','stairs-outpost-2'])earned.add('war:'+id);
 earned.add('fort:prison');w.know('stairs-supply');
 key('ArrowRight');key('ArrowRight');key('KeyO');
 assert.equal(screen.selected.site,'stairs-supply');
 assert.ok(screen.selected.summary.startsWith(HINT.supply));assert.doesNotMatch(screen.selected.summary,/tap/)
});

for(const [state,expected] of [[{muted:true,called:true},'Line cut'],[{called:true},'Call made']]){
 test('Operations remembers '+expected+' instead of proposing phone scouting',t=>{
  const {city,screen,key,square}=fixture(t);
  city.warOutposts={state:()=>state};
  square();key('KeyO');
  assert.ok(screen.selected.summary.startsWith(expected));
  assert.doesNotMatch(screen.selected.summary,/Scout/);
  assert.match(screen.selected.summary,/change the flag/)
 })
}
test('an answered call can explain the diversion without revealing unscouted posts',t=>{
 const {city,screen,key,square}=fixture(t);
 const m={now:'unknown'};
 city.warOutposts={posts:[{id:'liberty-outpost-1',men:[m]}]};
 square();key('KeyO');
 assert.doesNotMatch(screen.selected.summary,/Sent backup/);
 m.now='liberty-outpost-2';
 const note=operations(city).find(o=>o.site==='liberty-outpost-1').summary;
 assert.match(note,/Sent backup/);
 assert.doesNotMatch(note,/liberty-outpost-2/)
});

test('C pins only the cable landmark on request and a waiting captive has priority',t=>{
 const {city,g,screen,key}=fixture(t);
 g.mission.id='baths';g.story.roaming=false;
 city.activities={lead:()=>({x:37,z:0,label:'Cable landing',crewTip:'c2'})};
 screen.draw();assert.equal(city.pin,undefined);key('KeyC');
 assert.equal(city.pin.crewTip,'c2');assert.equal(city.pin.label,'Cable landing');
 city.lastCall={locations:[{x:41,z:0,label:'Courtyard'}]};
 screen.draw();key('KeyC');assert.equal(city.pin.label,'Courtyard');
 assert.equal(city.pin.crewTip,undefined)
});

test('F previews earned shortcuts in sequence without moving the existing pin',t=>{
 const {city,g,screen,key,earned}=fixture(t);
 g.world.uptown.courtyards=['lermontovi','besiki','kiacheli'].map((id,i)=>({id,points:[{x:i+50,z:1},{x:i+51,z:1}]}));
 earned.add('baths:rescue:c0');earned.add('baths:rescue:c2');
 const pin=city.pin={x:70,z:1,label:'My stop'};screen.draw();
 key('KeyF');assert.match(screen.selected.label,/Lermontovi/);
 key('KeyF',true);assert.match(screen.selected.label,/Lermontovi/);
 key('KeyF');assert.match(screen.selected.label,/Kiacheli/);assert.equal(city.pin,pin);
 key('KeyF');assert.match(screen.selected.label,/Lermontovi/);
 key('Enter');assert.equal(city.pin.escape.length,2);
 key('Backspace');assert.equal(city.pin,null);assert.equal(city.footpath,null)
});

test('I cycles prison addresses in the street index, pins both ends via the ramp, and skips operations',t=>{
 const {g,city,screen,key}=fixture(t);
 const lot=(id,x)=>({id,inside:(a,b)=>Math.abs(a-x)<=32&&Math.abs(b-100)<=32,
  local:(a,b)=>[a-x,b-100],approach:new Vector3(x,0,162)});
 const u=g.world.uptown;
 u.prisons=[lot('stairs',10),lot('baths',140)];
 u.prisonAccess={ground:(x,z)=>z===130?10:undefined};
 city.prisons={locations:u.prisons.map(s=>({x:s.approach.x,z:130,id:s.id,label:s.id,status:'Prison',summary:'Exit'}))};
 screen.draw();key('KeyI');assert.equal(screen.selected.prison,'stairs');
 key('KeyI',true);assert.equal(screen.selected.prison,'stairs');
 key('KeyI');assert.equal(screen.selected.prison,'baths');
 key('KeyI');assert.equal(screen.selected.prison,'stairs');
 key('Enter');
 assert.equal(city.pin.prison,'stairs');
 assert.deepEqual(city.footpath.at(-2),u.prisons[0].approach);
 assert.equal(city.footpath.at(-1).y,10);
 g.player.pos.set(10,10,100);
 key('KeyI');key('Enter');assert.equal(city.pin.prison,'baths');
 assert.deepEqual(city.footpath[1],u.prisons[0].approach);
 assert.deepEqual(city.footpath.at(-2),u.prisons[1].approach);
 key('KeyO');assert.ok(screen.field);key('KeyI');
 assert.ok(screen.field);assert.equal(screen.selected.prison,undefined)
});

test('B on the open map cycles army bases separately from I and connects via the ramp',t=>{
 const {city,key,g,screen}=fixture(t);
 const s={id:'liberty',half:56,inside:(x,z)=>Math.abs(x-100)<=56&&Math.abs(z-100)<=56,
  local:(x,z)=>[x-100,z-100],approach:new Vector3(100,0,200)};
 g.world.uptown.bases=[s];
 g.world.uptown.baseAccess={ground:(x,z)=>z===160?30:undefined};
 city.bases={locations:[{id:s.id,x:100,z:160,label:'Recovery Works',status:'Army base',summary:'Winch'}]};
 city.prisons={locations:[{id:'stairs',x:0,z:10,label:'Shoe Factory'}]};
 screen.draw();key('KeyB');assert.equal(screen.selected.base,s.id);
 key('KeyB');assert.equal(screen.selected.base,s.id);
 key('Enter');assert.equal(city.pin.base,s.id);
 assert.deepEqual(city.footpath.at(-2),s.approach);assert.equal(city.footpath.at(-1).y,30);
 key('KeyI');assert.equal(screen.selected.prison,'stairs')
});

test('F cycles both tunnel street entrances after The Stairs, with the lock state and direction',t=>{
 const {g,city,screen,key}=fixture(t);
 g.world.uptown.subsurface={mouths:[{district:'stairs',pos:new Vector3(10,3,-330)},{district:'liberty',pos:new Vector3(12,4,-516)}]};
 g.world.uptown.subsurface.mouths.push(
  {id:'relay-liberty',district:'liberty',pos:new Vector3(-801,22,-648)},
  {id:'relay-rustaveli',district:'rustaveli',pos:new Vector3(-909,24,-822)},
  {id:'clinic-vera',district:'vera',pos:new Vector3(-1689,34,-1776)});
 city.tunnels={isOpen:()=>false};
 screen.draw();key('KeyF');assert.match(screen.selected.summary,/north bolt/);
 key('KeyF');assert.match(screen.selected.summary,/Unbolt/);
 key('Enter');assert.equal(city.pin.z,-517);
 key('KeyF');assert.match(screen.selected.summary,/Recovery Works/);key('Enter');assert.equal(city.pin.z,-647);
 key('KeyF');assert.match(screen.selected.summary,/clinic records/);key('Enter');assert.equal(city.pin.z,-823);
 key('KeyF');assert.match(screen.selected.label,/West Clinic/);assert.match(screen.selected.summary,/long gallery/);key('Enter');assert.equal(city.pin.z,-1777);
 city.tunnels.isOpen=()=>true;screen.draw();key('KeyF');assert.equal(screen.selected.status,'Tunnel open')
});
