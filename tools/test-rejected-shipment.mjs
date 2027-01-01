// node tools/gpu.mjs tools/test-rejected-shipment.mjs
// Prepare the acquired crossbow and one smoke bolt, free roam at night and
// a position outside the right wall. No other movement or AI staging.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',
 tag:'reject',args:['--ww-hidden','--mute-audio']});
try{
 p.on('pageerror',e=>console.error(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,{player:p,city:c,input:i,bus}=g;
  if(!g.ready)throw Error(g.errors?.join());
  g.step(.3);g.render=()=>g.scene.updateMatrixWorld();
  const id='stairs-supply',s=c.warDepots.sites.find(q=>q.id===id),{at}=s;
  const {wait,walk,look}= (await import('/src/player/tests/ghost.js')).controls(g);
  const runs=[],round=x=>+x.toFixed(2);
  let events,logs;
  const log=key=>logs.push([key,...s.local(p.pos.x,p.pos.z).map(round),p.mode,p.crouched,p.promptText,p.lastInteract?.id,g.ai.alert]);
  function go(x,z){const q=at(x,z);walk(q.x,q.z,.2);log('walk')}
  function use(x,z,key){
   const q=at(x,z);look(q.x,q.z,-.15);wait(.08);log(key);
   if(!p.promptText?.toLowerCase().includes('stamp'))throw Error('Not offered '+key);
   i.set('interact',true);wait(1.8,()=>p.lastInteract?.id==='depot-'+id+'-'+key);i.clear();wait(.08);
   if(p.lastInteract?.id!=='depot-'+id+'-'+key)throw Error('No '+key)
  }
  const guards=()=>g.ai.enemies.filter(e=>e.depotGuard===id&&e.alive).length;
  for(const key of ['shot','ai:sighting','enemy:killed','alert','city:target'])bus.on(key,q=>{
   if(events&&events.length<25)events.push([key,q.enemyId||q.id||q.level||q.by])
  });
  for(const [offset,angle] of [[0,-.43],[1.1,-.51],[2.6,-.37]]){
   if(runs.length){
    i.clear();c.occupation.restore();g.startMission('rebel',{skipIntro:true});g.hold=true
   }
   wait(.2);const start=at(8.74,-3.84);p.teleport(new g.THREE.Vector3(start.x,start.y+.12,start.z),s.yaw);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   c.weather.restore({time:1.5});wait(.65);g.story.hush();
   if(g.weapons.holstered)i.tap('holster');wait(.55);
   g.weapons.give('crossbow');g.weapons.select('crossbow');wait(1.1);
   c.smokeBolt.restore({stocked:true});wait(.2);
   if(!p.crouched)i.tap('crouch');wait(.45+offset);
   if(g.weapons.current.id!=='crossbow'){g.weapons.select('crossbow');wait(1.1)}
   i.tap('smokeBolt');wait(.15);
   if(!c.smokeBolt.armed||p.godMode)throw Error('Smoke bolt not ready '+JSON.stringify({ready:c.smokeBolt.available,armed:c.smokeBolt.armed,god:p.godMode,mode:p.mode,holster:g.weapons.holstered,current:g.weapons.current.id,runs}));
   const count=guards();
   events=[];logs=[];
   let failure;
   try{
    go(8.1,-.77);
    const q=at(5.5,-.62);look(q.x,q.z,angle);wait(.12);
    i.set('fire',true);wait(.08);i.clear();wait(.09);
    if(!g.weapons.holstered)i.tap('holster');wait(.13);
    if(c.smokeBolt.stocked||!g.weapons.holstered)throw Error('Did not fire and stow');
    go(6.2,-.77);go(6.2,-2);use(6.65,-3.25,'stamp');
    go(6.2,-.77);go(8.1,-.77);go(8.1,-4.7);go(1.51,-4.7);go(1.51,-3.86);
    use(1.41,-3.09,'reject');
    go(1.51,-4.9);go(25,-4.9)
   }catch(e){failure=e.message}
   log('end');
   runs.push({count,failure,logs,events,offset,angle,done:c.war.done(id),state:{...c.warDepots.state(id)}});
   events=null;if(c.war.done(id))break
  }
  return {runs,errors:g.errors}
 });
 console.log(JSON.stringify(result));
 const r=result.runs.at(-1);
 assert.deepEqual(result.errors,[]);assert.ok(r.count>=3);assert(!r.failure);
 assert(r.done&&r.state.rejected&&!r.state.burnt);
 assert.deepEqual(r.events.filter(([k])=>k!=='alert'),[['shot','player'],['city:target','stairs-supply']]);
 assert(!r.events.some(([k,v])=>k==='alert'&&v==='combat'))
}finally{await close()}
