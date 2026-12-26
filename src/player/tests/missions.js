// Missions as data: the hidden test mission next to the real one. Menu, placements, objectives, saves and results per mission, old saves, and nothing left behind when switching. Puts stored data back at the end.
import {missions,missionOf,visible} from '../../missions/index.js';
export async function run(g){const{THREE,input,player:P,ai,weapons:W,story:S,world,bus}=g,cp=S.checkpoint,res=S.results,m=world.markers,out=[],draw=g.render,kept={...localStorage},hid=missionOf('test');g.render=()=>{};
 const V=(x,y,z)=>new THREE.Vector3(x,y,z),step=s=>{for(let t=0;t<s-1e-6;t+=1/60)g.step(.008,1/60)},log=(n,ok,x)=>out.push((ok?'ok   ':'FAIL ')+n+(x===undefined?'':' '+JSON.stringify(x)));
 const dom=s=>[...document.querySelectorAll('.screens '+s)],press=t=>{const b=dom('button').find(b=>b.textContent.includes(t));b?.click();return!!b},shown=t=>dom('.screen').some(e=>e.textContent.includes(t));
 const has=k=>localStorage.getItem(k)!==null,CK='warm-water-checkpoint:',RK='warm-water-results:',wipe=()=>{cp.clear(true);res.clear(true)};
 const start=(mission,d='rebel')=>{g.startMission(d,{skipIntro:true,mission});P.godMode=true},kill=e=>ai.kill(e,{by:'player',weapon:'ak',part:'body'}),living=()=>ai.enemies.filter(e=>e.alive),r2=v=>v.toArray().map(x=>+x.toFixed(2)).join();
 const calm=()=>{ai.debug.joins.length=0;for(const e of ai.enemies)e.awareness=0};
 // everything a mission puts into the world, as text
 const props=()=>g.scene.children.filter(o=>/^(fuel|medkit|intel)$/.test(o.name)&&o.visible).map(o=>o.name+r2(o.position)).sort().join(' '),scans=()=>[...world.scans.groups].filter(([k])=>/Barrel_01|military_crate|ammo_box|wooden_crate_02/.test(k)).map(([k,v])=>k+v.items.filter(i=>i.on).length).join(' ');
 const actors=()=>g.scene.children.filter(o=>o.name.startsWith('actor:')).length;
 const print=()=>({mission:g.mission.id,start:r2(P.pos)+' '+P.yaw.toFixed(2),enemies:ai.enemies.map(e=>[e.id,e.type,r2(e.pos),e.route.length,e.health]).join(' '),alert:ai.alert+ai.alarmRaised+ai.reinforcementsPending,props:props(),scans:scans(),actors:actors(),bodies:ai.bodies.length,
  marks:['alarms','cages','intel','explosives'].map(k=>m[k].map(x=>x.id).join()).join(' '),waves:m.reinforcementSpawns.length,cut:m.alarms.filter(a=>ai.alarmDisabled(a.id)).length,captives:S.civilians.map(c=>c.who+c.state).join(),use:P._.interact.list.map(i=>i.kind+i.id).join()+P._.interact.used.size,
  gear:W.slots.map(s=>s.id+s.mag+'/'+s.reserve).join()+JSON.stringify(W.throwables)+[P.medkits,P.rocks,P.mines,P.health].join(),traps:P._.traps.items.length+W.ball.traps.length,loot:P._.loot.items.length,gone:W.ball.gone.size,tagged:P.tagged.length,phase:S.phase,papers:S.collected.length,flag:S.canRaiseFlag,stats:[g.stats.kills,g.stats.shots,g.stats.alarms,g.stats.rank].join(),text:S.data.mission.name,save:!!cp.memory});
 const same=(a,b)=>Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])).map(k=>[k,a[k],b[k]].map(x=>String(x).slice(0,90)));
 const mess=()=>{ // leave as much behind as possible
  const L=living();P.tag(L[0]);ai.disableAlarm(m.alarms[0].id);if(m.cages[0])bus.emit('interact',{kind:'cage',id:m.cages[0].id,pos:m.cages[0].pos});bus.emit('pickup',{kind:'intel',id:m.intel[0].id});bus.emit('pickup',{kind:'ammo',id:'ammo0',index:0});W.explode(m.explosives[0].pos.clone().setY(m.explosives[0].pos.y+.4),2,10,'player');
  kill(L[1]);P._.traps.place('mine',{p:P.pos.clone(),n:V(0,1,0)});ai.debug.raised=true;ai.debug.pending.push({t:ai.debug.t,count:2});W.give('launcher');W.throwables.grenade=3;P.medkits=4;step(1.5)};
 try{wipe();
  log('registry',new Set(missions.map(x=>x.id)).size===missions.length&&visible().map(x=>x.id).join().startsWith('baths,stairs')&&hid.hidden,missions.map(x=>x.id));
  // ---- menu
  start('baths');g.reset();g.setState('menu');press('Start the mission');{const c=dom('.card').map(b=>b.textContent);log('every visible mission, the baths first',g.ui.screen==='missions'&&c.length===visible().length&&/Warm Water/.test(c[0])&&/The Stairs/.test(c[1])&&!shown('Test mission'),c)}press('Warm Water');log('its briefing',g.ui.screen==='difficulty'&&shown('garrison has shut'),g.ui.screen);
  hid.hidden=false;g.ui.show('menu');press('Start the mission');const cards=dom('.card').length;log('one more joins the choice',g.ui.screen==='missions'&&cards===visible().length,cards);press('Test mission');log('its own briefing and goals',g.ui.screen==='difficulty'&&shown('For the tests.')&&dom('.goals li').length===1);
  press('Rebel');log('starts the chosen one, no intro',g.mission===hid&&g.state==='playing',[g.mission.id,g.state]);g.reset();g.setState('menu');press('Start the mission');press('Warm Water');press('Rebel');log('and the other, with intro',g.mission.id==='baths'&&g.state==='intro',[g.mission.id,g.state]);hid.hidden=true;
  // ---- placements
  start('baths');const A0=print();log('first mission as designed',ai.enemies.length===15&&m.alarms.length===2&&S.civilians.length===3&&W.slots.length===4&&S.phase==='scout',[ai.enemies.length,W.slots.length]);step(.3);log('its objectives',S.objectives.map(o=>o.id).join()==='scout,undetected',S.objectives.map(o=>o.text));
  mess();start('test');const B0=print();log('test mission: own placements',B0.enemies.split(' ').length===3&&B0.marks==='alarmSouth  t-paper t-fuel'&&S.civilians.length===0&&P.pos.distanceTo(m.playerSpawn.pos)<.5&&Math.abs(P.pos.x+45)<1,[B0.marks,B0.start]);
  log('test mission: own gear',W.slots.map(s=>s.id).join()==='pistol,crossbow'&&W.throwables.grenade===1&&!W.throwables.molotov&&P.medkits===1&&P.rocks===2&&P.mines===0,B0.gear);step(1);log('first weapon in hand',W.current.id==='crossbow',W.current.id);
  log('its objectives',S.objectives.map(o=>o.id).join()==='clear,alarms,intel'&&/3 left/.test(S.objectives[0].text),S.objectives.map(o=>o.text));log('only its props',B0.props.split(' ').length===2&&/fuel-9.8/.test(B0.props)&&/intel-45.6/.test(B0.props),B0.props);
  // ---- back and forth
  mess();start('baths');log('back: nothing left',!same(A0,print()).length,same(A0,print()));mess();step(2);start('test');log('again: nothing left',!same(B0,print()).length,same(B0,print()));
  {const n=()=>[g.scene.children.length,[...bus.m.values()].reduce((a,l)=>a+l.size,0)];for(const k of['baths','test'])start(k);const a=n();for(let i=0;i<3;i++)for(const k of['baths','test']){start(k);step(.2)}log('no growth after 6 switches',a[1]>50&&n().join()===a.join(),[a,n()])}
  // ---- saves of both, side by side
  wipe();start('baths');step(.3);for(const e of ai.enemies.slice(0,3))P.tag(e);step(2);calm();step(1.5);const s1=cp.memory;log('first mission saves',s1?.mission==='baths'&&has(CK+'baths')&&!has(CK+'test'),s1?.why);
  start('test');log('its save stays out of the other mission',!cp.memory&&!cp.read()&&cp.latest()?.mission==='baths');P.teleport(m.playerSpawn.pos.clone());step(.3);
  for(const e of living())kill(e);step(3);calm();step(2);const s2=cp.memory;log('cleared: next objective',S.phase==='leave'&&S.objectives.find(o=>o.id==='leave')?.pos?.distanceTo(m.extraction.pos)<.1&&!S.canRaiseFlag,S.objectives.map(o=>[o.id,o.state]));
  log('test mission saves',s2?.mission==='test'&&s2.why==='cleared'&&JSON.stringify(cp.read('baths'))===JSON.stringify(s1),s2?.why);log('hidden mission is never offered',cp.latest()?.mission==='baths');
  g.startMission('rebel',{from:JSON.parse(JSON.stringify(s1))});log('a save brings its mission',g.mission.id==='baths'&&S.phase==='descend'&&ai.enemies.length===15&&W.slots.length===4&&g.state==='playing',[g.mission.id,S.phase,ai.enemies.length]);
  g.startMission('rebel',{from:JSON.parse(JSON.stringify(s2))});P.godMode=true;step(.5);log('and back',g.mission===hid&&S.phase==='leave'&&!ai.enemies.length&&W.slots.length===2&&g.stats.kills===3,[g.mission.id,S.phase,g.stats.kills]);
  // ---- the end
  P.teleport(m.extraction.pos.clone().add(V(0,.1,0)));step(1.2);log('ends when the last objective is done',g.state==='complete'&&S.objectives.every(o=>o.state!=='active')&&shown('Test mission: done'),[g.state,S.objectives.map(o=>[o.id,o.state])]);
  log('result under its own name',!!res.best('rebel')&&!res.best('rebel','baths')&&has(RK+'test')&&!has(RK+'baths')&&!has(CK+'test')&&has(CK+'baths')&&res.goal('ghost'),[g.stats.rank,g.stats.record]);
  g.reset();g.setState('menu');press('Continue');log('Continue loads the real mission',g.mission.id==='baths'&&g.state==='playing'&&S.phase==='descend',[g.mission.id,S.phase]);
  // ---- data written before missions existed
  {wipe();const old=JSON.parse(JSON.stringify(s1));old.mission='abanotubani';delete old.story.wiped;localStorage.setItem('warm-water-checkpoint-1',JSON.stringify(old));localStorage.setItem('warm-water-results-1','{"v":1,"best":{"rebel":{"rank":"A","time":700,"ghost":true}},"goals":{"ghost":true,"fast":true}}');cp.migrate();res.migrate();
   log('old save becomes the first mission\'s',cp.read('baths')?.mission==='baths'&&cp.latest()?.mission==='baths'&&!has('warm-water-checkpoint-1'));log('old results too',res.best('rebel','baths')?.rank==='A'&&res.goal('fast','baths')&&!res.best('rebel','test')&&!has('warm-water-results-1'),res.best('rebel','baths'));
   start('test');g.startMission('rebel',{from:cp.latest()});log('old save loads',g.mission.id==='baths'&&S.phase==='descend'&&g.state==='playing',S.phase);
   wipe();localStorage.setItem('warm-water-checkpoint-1','{oops');localStorage.setItem('warm-water-results-1','null');cp.migrate();res.migrate();log('damaged old data is dropped',!cp.latest()&&!res.any&&!has('warm-water-checkpoint-1')&&!has('warm-water-results-1'))}
  // ---- collecting as main objectives, done out of order: everybody is dead before the first one is finished
  {const keep=[hid.objectives,hid.side];hid.objectives=[{id:'intel',type:'intel',text:'Take the paper'},{id:'alarms',type:'alarms',text:'Cut it'},{id:'clear',type:'clear',text:'Clear'}];hid.side={};try{start('test');step(.3);bus.emit('alarm:triggered',{id:m.alarms[0].id,pos:m.alarms[0].pos});for(const e of living())kill(e);step(3);log('waits for the paper',S.phase==='intel'&&S.cleared&&g.state==='playing',S.objectives.map(o=>[o.id,o.state]));
    bus.emit('interact',{kind:'intel',id:m.intel[0].id});log('then the alarm, even after it rang',S.phase==='alarms'&&S.objectives.find(o=>o.id==='alarms')?.state==='active',S.phase);ai.disableAlarm(m.alarms[0].id);log('nobody left: that wins it',g.state==='complete'&&S.objectives.length===3&&S.objectives.every(o=>o.state==='done'),[g.state,S.objectives.map(o=>[o.id,o.state])])}finally{[hid.objectives,hid.side]=keep}}
  start('test');start('baths');log('clean at the end',!same(A0,print()).length,same(A0,print()));
 }catch(e){log('crashed',false,e.stack.slice(0,300))}
 finally{hid.hidden=true;g.render=draw;for(const k of Object.keys(localStorage))if(!(k in kept))localStorage.removeItem(k);for(const k in kept)localStorage.setItem(k,kept[k]);res.reload();if(g.mission.id!=='baths')start('baths')}
 out.push('errors '+g.errors.length);return out}
