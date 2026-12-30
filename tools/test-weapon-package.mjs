// WW_PACKAGED=1 WW_CANDIDATE=1 node tools/gpu.mjs tools/test-weapon-package.mjs
// Run on the staged unpacked release. An empty request list alone is not a pass.
import {open,root} from './lib/open.mjs';
import {packageDir} from './lib/package-location.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

assert.equal(process.env.WW_PACKAGED,'1','Run against a packaged build');
const folder=join(root,packageDir,'resources/app');
const omitted=JSON.parse(readFileSync(join(folder,'package.json'))).build.files
 .filter(s=>s.startsWith('!src/weapons/tex/')).map(s=>s.slice(1));
assert.equal(omitted.length,21);
for(const name of omitted)assert.ok(!existsSync(join(folder,name)),name+' still packaged');

const {p,app,close}=await open({page:'?hold=1',tag:'weapon-pack',args:['--ww-hidden','--mute-audio']});
try{
 // Start observation before reloading, including failed and swallowed client requests.
 await app.evaluate(({session})=>{
  globalThis.weaponUrls=[];
  session.defaultSession.webRequest.onBeforeRequest((details,cb)=>{
   const path=decodeURIComponent(new URL(details.url).pathname).toLowerCase();
   if(path.includes('/src/weapons/'))globalThis.weaponUrls.push(path);
   cb({});
  });
 });
 const failures=[],requests=[];
 p.on('request',r=>{
  const path=decodeURIComponent(new URL(r.url()).pathname).toLowerCase();
  if(path.includes('/src/weapons/'))requests.push(path);
 });
 p.on('pageerror',e=>failures.push(String(e)));
 await p.goto('app://game/index.html?mission=baths&auto=1&hold=1');
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const data=await p.evaluate(async()=>{
  const g=window.__game,W=g.weapons,I=g.input,P=g.player;
  P.godMode=true;
  // Freeze patrols so nearby hostiles cannot interrupt the shooting sequence.
  g.ai.update=()=>{};
  const shots=[],throws=[],effects={impacts:0,blasts:0,fires:0};
  g.bus.on('shot',e=>{if(e.by==='player')shots.push(e.weapon)});
  g.bus.on('impact',()=>effects.impacts++);
  g.bus.on('explosion',()=>effects.blasts++);
  g.bus.on('noise',e=>{if(e.kind==='fire')effects.fires++});
  // Weapon prewarm advances once per rendered frame, not per simulation tick.
  for(let frame=0;frame<5;frame++)g.step(1/30);
  const ids=W.groups.flat();
  for(const id of ids){
   W.give(id);g.step(1.6);
   if(W.current.id!==id)throw Error('Failed to draw '+id+' in '+g.state);
   P.pitch=-.65;g.step(.1);I.tap('fire');g.step(.03);g.step(.35);
  }
  const before=effects.blasts;
  g.bus.on('player:throw',e=>throws.push(e.kind));
  W.throwables.grenade=W.throwables.molotov=1;
  for(let i=0;i<2;i++){
   P.pitch=-.42;I.tap('grenade');g.step(.5);g.step(.65);g.step(2.5);g.step(.4);
  }
  await new Promise(done=>setTimeout(done,400));
  return {ids,shots,throws,effects,grenadeBlasts:effects.blasts-before,errors:g.errors};
 });
 const urls=[...new Set(requests.concat(await app.evaluate(()=>globalThis.weaponUrls)))];
 console.log(data,urls.length,'weapon requests');
 assert.ok(urls.some(s=>s.endsWith('/weapons/index.js')),'Missing request sentinel');
 assert.deepEqual(urls.filter(s=>omitted.some(name=>s.endsWith('/'+name))),[]);
 assert.deepEqual(data.errors,[]);assert.deepEqual(failures,[]);
 assert.deepEqual(data.shots,data.ids);
 assert.deepEqual(data.throws,['grenade','molotov']);
 assert.ok(data.effects.impacts>0&&data.grenadeBlasts>0&&data.effects.fires>0,'Missing weapon effects');
}finally{await close()}
