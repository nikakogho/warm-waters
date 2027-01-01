// Exercise the actual menu button callbacks without booting a renderer.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createScreens} from '../src/ui/screens.js';
import {missionOf} from '../src/missions/index.js';
import {replayIds,replayRoute,isHostedReplay} from '../src/core/replay-route.js';

function node(tag){
 return {tag,dataset:{},children:[],classList:{toggle(){},add(){},remove(){}},focus(){},addEventListener(k,v){this["on"+k]=v},querySelector(){},setAttribute(k,v){this[k]=k==='checked'?true:v},
  append(...values){this.children.push(...values)},remove(){},get firstChild(){return this.children[0]},
  get text(){return this.textContent??this.children.map(v=>v?.text??v).join('')},
  all(){return [this,...this.children.flatMap(v=>v?.all?.()??[])]}}
}
const title='app://game/index.html';
function sameRoute(actual,expected){
 actual.searchParams.sort();expected.searchParams.sort();
 assert.equal(actual.href,expected.href)
}
function screen(id,survey=true){
 const root=node(),routes=[],reads=[],saved=new Map(),calls=[],goals=[];
 const url=id?replayRoute(title,id,'partisan',{survey}):new URL(title);
 globalThis.location={href:url.href,search:url.search,replace:url=>routes.push(new URL(url))};
 globalThis.window={};globalThis.addEventListener=()=>{};
 globalThis.document={createElement:node,addEventListener(){}};
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem(k){reads.push(k);return saved.get(k)??null},
  setItem(){assert.fail('Unexpected write')},removeItem(){assert.fail('Unexpected erase')}
 }});
 const hosted=isHostedReplay(id,survey);
 const g={input:{},bus:{on(){}},mission:missionOf(url.searchParams.get('mission')||'baths'),
  city:hosted?{chapters:{target:()=>({label:'Replay order'})}}:id==='baths'||id==='stairs'?{}:null,
  stats:{},difficultyId:'partisan',settings:{},story:{checkpoint:{latest:()=>null},results:{
   goals:id=>{goals.push(id);return []},best:()=>null}},startMission:(...args)=>calls.push(args)};
 const ui=createScreens(g,root,{save(){}},{});
 const current=()=>root.firstChild.children.at(-1);
 const button=label=>current().all().find(v=>v.tag==='button'&&v.text.startsWith(label));
 const click=label=>{const b=button(label);assert.ok(b,label+' absent from '+current().text);b.onclick()};
 return {ui,g,show:ui.show,click,button,current,reads,saved,calls,goals,route:()=>routes.pop()}
}

for(const survey of [true,false])for(const [i,id] of replayIds.entries()){
 test((survey?'Full ':'Compact ')+id+' preserves replay identity on pause, death, restart, retry and Next',()=>{
  const {show,click,button,current,reads,calls,goals,route}=screen(id,survey);
  show('loading');show('pause');
  assert.doesNotMatch(current().text,/Save campaign|Reload campaign|Return to city|Districts/);
  if(isHostedReplay(id,survey))assert.match(current().text,/Replay order/);
  click('Restart the mission');click('Restart?');
  sameRoute(route(),replayRoute(title,id,'partisan',{survey,skipIntro:true}));
  show('dead');assert.ok(!button('Last checkpoint'));click('Restart mission');
  sameRoute(route(),replayRoute(title,id,'partisan',{survey,skipIntro:true}));
  click('Quit to menu');assert.equal(route().href,title);
  show('complete');
  if(isHostedReplay(id,survey))assert.match(current().text,/Mission complete/);
  else assert.equal(goals.at(-1),id);
  const m=missionOf(id);
  assert.ok(current().text.includes(m.won?.[0]||m.title));
  click('Main menu');assert.equal(route().href,title);
  click('Play again');click('Rebel');
  sameRoute(route(),replayRoute(title,id,'rebel',{survey}));
  show('complete');
  if(i+1<replayIds.length){
   click('Next mission');
   sameRoute(route(),replayRoute(title,replayIds[i+1],'partisan',{survey}))
  }else assert.ok(!button('Next mission'));
  assert.deepEqual(calls,[]);
  assert.ok(reads.every(k=>k.startsWith('ww.replay.')),reads.join())
 })
}
test('Title defaults to Full-scale, mirrors Compact and honors the map switch',()=>{
 for(const [savedLayout,manual] of [[null,false],[false,false],[true,false],[true,true],[false,true]]){
  const {saved,show,click,current,route}=screen();
  if(savedLayout!==null)saved.set('ww.city.v1',JSON.stringify({mission:'baths',difficulty:'rebel',survey:savedLayout}));
  show('menu');click('Start the mission');click(missionOf('vera').title);
  const options=current().all().filter(v=>v.name==='set-replay-map');
  const full=savedLayout??true;
  assert.equal(options.find(v=>v.checked).value,String(full));
  if(manual)options.find(v=>!v.checked).onchange();
  click('Rebel');
  sameRoute(route(),replayRoute(title,'vera','rebel',{survey:manual?!full:full}))
 }
});

function supplyReplay(saved,id,survey){
 const host=isHostedReplay(id,survey),base='ww.replay.v1:'+(survey?'survey:':'compact:')+id+':';
 const cp={v:1,difficulty:'story',mission:host?'stairs':id,story:{time:81},player:{pos:[4,1,8]},weapons:{},enemies:[]};
 saved.set(base+'savedAt','123');
 saved.set(base+(host?'ww.city.v1':'warm-water-checkpoint:'+id),JSON.stringify(host?{survey,mission:'stairs',checkpoint:cp}:cp));
}
test('Continue selects the saved replay layout even when the campaign is different',()=>{
 for(const [id,survey] of [['cups',true],['baths',false],['winter',true],['mast',false]]){
  const {show,saved,click,route,button}=screen();
  saved.set('ww.city.v1',JSON.stringify({mission:'baths',difficulty:'rebel',survey:!survey}));
  supplyReplay(saved,id,survey);show('menu');
  assert.ok(button('Continue mission').text.includes(missionOf(id).title));
  click('Continue mission');
  sameRoute(route(),replayRoute(title,id,'story',{survey,continueRun:true}))
 }
});
test('Hosted death only offers an isolated checkpoint for this chapter',()=>{
 const {show,saved,click,route,button,g}=screen('cups');
 g.story.checkpoint.memory={mission:'stairs'};
 supplyReplay(saved,'vera',true);show('dead');
 assert.ok(!button('Last checkpoint'));
 supplyReplay(saved,'cups',true);show('dead');click('Last checkpoint');
 sameRoute(route(),replayRoute(title,'cups','story',{continueRun:true}))
});
test('Legacy checkpoints stay identifiable and use their original loader',()=>{
 const {show,click,g,button,calls}=screen();
 const cp={mission:'baths',difficulty:'rebel',story:{time:42}};
 g.story.checkpoint.latest=()=>cp;show('menu');
 assert.match(button('Continue mission').text,/Legacy/);click('Continue mission');
 assert.deepEqual(calls,[['rebel',{from:cp}]])
});
test('Opening control starts or skips the film once on a real user gesture',()=>{
 for(const id of ['cups','baths'])for(const film of [true,false]){
  const {show,click,g,button}=screen(id,true);
  const host=id==='cups'?g.city:g;
  host.replayOpening=true;
  let locks=0;g.input.lock=()=>locks++;g.setState=s=>g.state=s;
  show('pause');assert.ok(button('Begin mission'));assert.ok(button('Skip opening'));
  click(film?'Begin mission':'Skip opening');
  assert.equal(g.state,film?'intro':'playing');
  assert.equal(locks,film?1:0);assert.equal(host.replayOpening,false);
  show('pause');assert.ok(button('Resume'));assert.ok(!button('Skip opening'))
 }
});
test('City geometry on the two street missions keeps ordinary replay checkpoints',()=>{
 for(const id of ['baths','stairs']){
  const {show,g,click,calls}=screen(id);
  const cp={mission:id,difficulty:'rebel'};
  g.story.checkpoint.memory=cp;show('dead');click('Last checkpoint');
  assert.deepEqual(calls,[['rebel',{from:cp}]])
 }
});
test('Replay scores displayed at title match the selected map and ignore legacy records',()=>{
 const {show,click,current,saved}=screen();
 const record=rank=>JSON.stringify({v:1,best:{rebel:{rank,time:40}}});
 saved.set('warm-water-results:baths',record('C'));
 saved.set('ww.replay.v1:survey:baths:warm-water-results:baths',record('S'));
 saved.set('ww.replay.v1:compact:baths:warm-water-results:baths',record('A'));
 show('menu');click('Start the mission');click('Warm Water');
 assert.match(current().text,/Best rank S/);
 current().all().find(v=>v.name==='set-replay-map'&&v.value==='false').onchange();
 assert.match(current().text,/Best rank A/)
});

test('Difficulty focus ignores a stationary pointer until a deliberate mouse move',()=>{
 const {show,click,button}=screen();
 show('menu');click('New campaign');click('Full-scale streets');
 const story=button('Story'),rebel=button('Rebel');
 assert.ok('data-focus' in rebel&&!('data-focus' in story));
 document.activeElement=rebel;
 story.focus=()=>document.activeElement=story;
 for(const [pointerType,movementX] of [['mouse',0],['touch',10],['pen',4]]){
  story.onpointermove({currentTarget:story,pointerType,movementX,movementY:0});
  assert.equal(document.activeElement,rebel)
 }
 story.onpointermove({currentTarget:story,pointerType:'mouse',movementX:1,movementY:0});
 assert.equal(document.activeElement,story)
});

test('Campaign gear reads current unlocks and toggles optics in place',()=>{
 const {g,show,button,click,current}=screen();
 let on=true;
 g.world={uptown:{survey:true}};
 g.city={prototypes:{gear:()=>[
  {id:'stairs',name:'Thermal goggles',known:true,status:on?'Night only':'Off',hint:'B at night',
   action:on?'Switch off':'Switch on',run:()=>{on=!on}},
  {id:'mast',name:'Walker',known:false,status:'Locked',hint:'Extract at Mast',action:'Drive',run:()=>assert.fail()}
 ]}};
 show('pause');click('Gear · 1 / 2');
 assert.match(current().text,/Thermal gogglesNight onlyB at night/);
 assert.match(current().text,/WalkerLockedExtract at Mast/);
 assert.ok(!button('Drive'));
 const toggle=button('Switch off');
 click('Switch off');
 assert.equal(button('Switch on'),toggle);
 assert.match(current().text,/Thermal gogglesOff/);
 click('Back');click('Gear');click('Switch on');assert.equal(on,true);
 g.city.prototypes.gear=()=>[];
 show('pause');assert.ok(!button('Gear'))
});

test('Gear pins use the actual walker and a captured lab in free roam only',async()=>{
 const {gearTarget}=await import('../src/ui/gear.js');
 const g={player:{pos:{x:0,z:0}},story:{roaming:true},city:{prototypes:{has:id=>id==='baths'},walker:{rear:{x:22,z:12}},bases:{sites:[
  {label:'Occupied',captured:false,lab:{x:0,z:1}},
  {id:'baths',label:'Pulse Lab',captured:true,lab:{x:80,z:0}},
  {id:'vera',label:'Hospital',captured:true,lab:{x:50,z:0},at:(x,z)=>({x:x+50,z})}
 ]}}};
 const pin=(id,known=true)=>gearTarget(g,{known,id});
 assert.equal(pin('mast',false),undefined);
 assert.deepEqual(pin('mast'),{x:22,z:12,label:'Walker'});
 assert.deepEqual(pin('baths'),{x:80,z:0,label:'Lab · Pulse Lab'});
 assert.deepEqual(pin('vera'),{x:30.75,z:-42,label:'Side bench · Hospital'});
 g.story.roaming=false;
 assert.equal(pin('mast'),undefined)
});

test('Pause dossiers reveal one site at a time from Gear or Field guide',()=>{
 const {g,show,click,current,button}=screen();
 g.world={uptown:{survey:true}};
 g.city={prototypes:{gear:()=>[{name:'Thermal scope',known:false}]}};
 for(const source of ['Gear','Field guide']){
  show('pause');click(source);click('Base & prison dossiers');
  const cards=current().all().filter(v=>v.tag==='article');
  assert.equal(cards.length,12);
  assert.ok(cards.every(c=>c.children[1].hidden));
  for(const card of cards){
   const [toggle,body]=card.children;
   toggle.onclick();
   assert.equal(toggle['aria-expanded'],'true');
   assert.equal(cards.filter(c=>!c.children[1].hidden).length,1);
   assert.match(body.text,/wall [0-9]+ m left/);
   assert.match(body.text,/hold E|Hold E/);
   toggle.onclick();assert.ok(body.hidden)
  }
  click('Prison · Permit Office');assert.match(cards[5].children[1].text,/amber departures/);
  click('Back');assert.ok(button('Base & prison dossiers'));click('Back');assert.ok(button('Resume'))
 }
 g.world.uptown.survey=false;show('pause');click('Field guide');assert.ok(!button('Base & prison dossiers'))
});
