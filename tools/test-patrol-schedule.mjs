// node tools/gpu.mjs tools/test-patrol-schedule.mjs [seconds]
// One disposable campaign. Stage the Stairs clear, make a normal city save,
// reload the app, then observe one Rustaveli pavement for five game minutes.
// All game systems run. Skip intermediate GPU draws and use street sightline
// criteria (visible mesh, clear line of sight and facing) for street counts.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const seconds=Number(process.argv[2]||300);
assert.ok(Number.isInteger(seconds)&&seconds>=180&&seconds<=600);
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'patrol-schedule',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
try{
 await ready();
 const save=await p.evaluate(()=>{
  const g=window.__game;
  g.step(.2);
  for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
  g.step(.65);g.story.hush();
  if(!g.weapons.holstered)g.input.tap('holster');
  g.step(10,1/20);
  for(let i=0;i<10;i++){
   if(g.city.save())return JSON.parse(localStorage.getItem('ww.city.v1')).life.patrolSchedule;
   g.step(.5)
  }
  throw Error('No quiet save at Stairs, state '+g.state+' / '+g.ai.alert)
 });
 assert.ok(save.delay>0&&save.delay<35,JSON.stringify(save));
 assert.ok(save.soloDelay>0&&Number.isInteger(save.soloNext),JSON.stringify(save));
 await p.reload();await ready();
 const loaded=await p.evaluate(()=>window.__game.city.life.snapshot().patrolSchedule);
 assert.deepEqual(loaded,save);
 const result=await p.evaluate(seconds=>{
  const g=window.__game,P=g.player,u=g.world.uptown,road=u.roads[0],life=g.city.life;
  if(!g.story.roaming)throw Error('Stairs was not restored');
  if(!g.weapons.holstered)g.input.tap('holster');
  const [x,z]=u.along(road,1300,5.4),[a,b]=u.along(road,1306,5.4);
  P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z));
  P.yaw=Math.atan2(x-a,z-b);P.pitch=.03;
  const seen=new Map(),sightings=[],departures=[],solo=[];
  let active=new Set(),peak=0,current='';
  const draw=g.render,start=g.time;
  try{
   g.render=()=>{};
   for(let i=0;i<seconds*2;i++){
    g.step(.5,1/16);
    if(g.state!=='playing')throw Error('Observation interrupted at '+i/2+'s: '+g.state);
    const t=+(g.time-start).toFixed(2),groups=new Set(),singles=new Set();
    for(const v of life.traffic){
     if(v.away||v.captured||v.i>=2&&!v.army)continue;
     const key=v.i<2?'cross-town':v.id.replace(/-\d+$/,'');
     if(/^patrol-(convoy|supply|escort)/.test(key))groups.add(key);
     if(key.startsWith('patrol-patrol'))singles.add(key);
     if(!v.mesh.visible||t-(seen.get(key)??-Infinity)<.5)continue;
     const eye=P.eye(),target=v.mesh.position.clone();target.y+=1.8;
     const dx=target.x-eye.x,dz=target.z-eye.z,d=Math.hypot(dx,dz);
     if(d>175||d>4&&-(dx*Math.sin(P.yaw)+dz*Math.cos(P.yaw))/d<.64||!g.physics.lineOfSight(eye,target))continue;
     if(t-(seen.get(key)??-Infinity)>10)sightings.push({t,key,metres:Math.round(d)});
     seen.set(key,t)
    }
    if(singles.size>1)throw Error('Concurrent solo APCs '+[...singles].join());
    const one=[...singles][0];
    if(one&&one!==current)solo.push({t,key:one});
    current=one;
    peak=Math.max(peak,groups.size);
    for(const key of groups)if(!active.has(key))departures.push({t,key});
    active=groups;
    if(i%60===0)draw.call(g,0)
   }
  }finally{g.render=draw}
  g.render(0);
  return {departures,solo,peak,sightings,errors:g.errors,holstered:g.weapons.holstered,elapsed:g.time-start}
 },seconds);
 console.log({save,loaded,...result});
 assert.deepEqual(result.errors,[]);
 assert.equal(result.peak,1);
 assert.ok(result.holstered);
 for(const [i,s] of result.solo.entries())assert.ok(i?s.t-result.solo[i-1].t>=109.5:s.t>=save.soloDelay-.5);
 assert.ok(result.departures[0].t>=save.delay-.5);
 for(let i=1;i<result.departures.length;i++)assert.ok(result.departures[i].t-result.departures[i-1].t>=79.5);
}finally{await close()}
