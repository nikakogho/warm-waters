// node tools/gpu.mjs tools/test-partisan-pressure.mjs [--compare]
// --compare samples the published executable, then the candidate if staged, else the worktree. Each has
// a throwaway save. Same time, player positions and staged supply-truck hit.
// CPU updates at 30 Hz after warmup. This is a local census, not a playthrough.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';

function probe(walk){
 const g=window.__game,{city:c,player:p,world:w}=g,u=w.uptown,L=c.life;
 for(let i=0;i<8;i++)g.step(.03,.03);
 if(!g.weapons.holstered)g.input.tap('holster');
 g.step(.6);
 for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
 g.step(.65);g.story.hush();
 if(!g.weapons.holstered)g.input.tap('holster');
 g.step(.5);c.weather.advance((13-c.weather.hour+24)%24);
 if(!g.story.roaming||!g.ai.isReal||!g.weapons.holstered||g.difficultyId!=='partisan')throw Error('expected holstered Partisan campaign');
 const old=g.render,rand=Math.random;
 let seed=9172;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const step=s=>g.step(s-.0001,1/30);
 const place=(line,s,o)=>{
  const [x,z]=u.along(u.lines[line],s,o),[a,b]=u.along(u.lines[line],s+6,o);
  p.teleport(new g.THREE.Vector3(x,w.groundAt(x,z)+.04,z));
  p.yaw=Math.atan2(x-a,z-b);p.pitch=0;
 };
 const samples=[];
 function count(scene,t){
  const ids=[],bands={},counts={within50:0,within100:0,clear:0,beat:0,routine:0,roof:0,post:0,depot:0,response:0,other:0,combat:0,vehicles:0};
  for(const e of g.ai.enemies){
   if(!e.alive||e.yielded||e.pos.distanceTo(p.pos)>150)continue;
   ids.push(e.id);
   const d=e.pos.distanceTo(p.pos);
   const clear=g.physics.lineOfSight(p.eye(),e.pos.clone().setY(e.pos.y+1.35));
   if(d<50)counts.within50++;
   if(d<100)counts.within100++;
   if(clear)counts.clear++;
   bands[e.id]=[Math.round(d),Number(clear)];
   const k=String(e.id).split('-')[0];
   counts[k==='watch'?'response':k==='gate'?'post':['beat','routine','roof','post','depot'].includes(k)?k:'other']++;
   if(e.state==='combat')counts.combat++
  }
  for(const a of L.traffic)if(a.extra&&a.army&&!a.away&&!a.wreck&&!a.captured&&a.mesh.position.distanceTo(p.pos)<150)counts.vehicles++;
  samples.push({scene,t,...counts,total:ids.length,heat:c.occupation.heat,dispatch:c.occupation.snapshot().dispatch,bands,ids});
 }
 const interval=(scene,seconds)=>{
  for(let t=1;t<=seconds&&p.alive!==false&&g.state==='playing';t++){
   step(1);count(scene,t)
  }
 };
 try{
  g.render=()=>{};
  // Look across the street from the Griboedov dump. Do not alert its guards.
  if(walk){
   place(5,326,-4);
   const [a,b]=u.along(u.lines[5],426,-4);
   g.input.set('forward',true);
   for(let i=0;i<360&&g.state==='playing';i++){
    if(Math.hypot(p.pos.x-a,p.pos.z-b)<.65)break;
    p.yaw=Math.atan2(p.pos.x-a,p.pos.z-b);step(.1);
    if(i%10===9)count('walk',(i+1)/10)
   }
   g.input.set('forward',false);step(.35);
   const miss=Math.hypot(p.pos.x-a,p.pos.z-b);
   if(miss>2)throw Error('Walk fell short by '+miss+' m at '+p.pos.toArray())
  }else place(5,426,-4);
  interval('supply',24);
  place(0,1300,10.3);
  // Place the real pair on its own lane about 25 m ahead, then let it drive.
  const [lead,truck]=L.traffic,road=truck.road,s=L.snapshot();
  const [x,z]=u.along(u.lines[0],1325,3.4);
  let i=0;for(let j=1;j<road.pts.length;j++){
   const d=q=>Math.hypot(q.x-x,q.z-z);
   if(d(road.pts[j])<d(road.pts[i]))i=j
  }
  for(const a of [lead,truck]){
   const q=s.traffic.find(v=>v.id===a.id);q.s=(i*road.step+(a===lead?18:0))%road.length;q.speed=6
  }
  L.restore(s);interval('approach',3);
  const before=truck.health,range=p.pos.distanceTo(truck.mesh.position);
  L.damageTraffic(truck,12,'player');
  const hit=truck.health<before&&L.alerted;
  interval('hit',14);
  return {range,hit,errors:g.errors,alive:p.alive,samples}
 }finally{Math.random=rand;g.render=old}
}
async function run(){
 const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=partisan',tag:'partisan-pressure',args:['--ww-hidden','--mute-audio']});
 try{
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
  const result=await p.evaluate(probe,process.argv.includes('--walk')),{samples,hit,range}=result;
  console.log({hit,range,alive:result.alive});
  for(const scene of ['walk','supply','approach','hit']){
   const rows=samples.filter(q=>q.scene===scene);
   if(!rows.length)continue;
   const mean=k=>+(rows.reduce((sum,q)=>sum+q[k],0)/rows.length).toFixed(2);
   console.log(scene,rows.length,'s',Object.fromEntries(Object.keys(rows[0]).slice(2,-2).map(k=>[k,mean(k)])),[...new Set(rows.flatMap(q=>q.ids))].map(id=>{
    const values=rows.flatMap(q=>q.bands[id]?[q.bands[id]]:[]);
    return [id,Math.min(...values.map(v=>v[0])),values.reduce((n,v)=>n+v[1],0)]
   }))
  }
  assert.ok(!result.errors?.length,JSON.stringify(result.errors));
  assert.ok(hit&&range<80&&samples.some(q=>q.scene==='hit'&&q.heat>0));
  assert.ok(samples.filter(q=>q.scene==='supply').length===24&&samples.some(q=>q.total>0));
 }finally{await close()}
}
if(process.argv.includes('--compare')){
 process.env.WW_PACKAGED='1';await run();
 if(existsSync('dist/Warm Water.candidate/version.txt')){
  // The package directory is resolved at module load. Keep this same
  // exclusive GPU slot for the second executable, in a fresh Node process.
  const r=spawnSync(process.execPath,[import.meta.filename],{env:{...process.env,WW_CANDIDATE:'1'},stdio:'inherit',windowsHide:true});
  assert.equal(r.status,0);
 }else{
  delete process.env.WW_PACKAGED;console.log('Worktree');await run()
 }
}else await run();
