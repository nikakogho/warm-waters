import {open} from './lib/open.mjs';
import {propFilter} from './lib/package-props.mjs';
import {layouts} from './lib/nav-index.mjs';
import assert from 'node:assert/strict';

// One private profile, nine independent level loads. Observe the actual asset
// requests including aliases and LODs, rather than inferring names from maps.
const {p,close}=await open({page:'?hold=1',tag:'scans',args:['--ww-hidden','--mute-audio']});
const all=new Set(),errors=[],keep=propFilter('src');
try{
 p.on('console',m=>{if(/^scan missing|^prop |^material |^matlib /i.test(m.text()))errors.push(m.text().slice(0,180))});
 p.on('requestfailed',r=>{if(/\/assets\/(props|materials)\//.test(r.url()))errors.push(r.url())});
 p.on('pageerror',e=>errors.push(String(e).slice(0,180)));
 const files=new Set();
 p.on('response',r=>{
  if(r.url().includes('/assets/materials/')&&!r.ok())errors.push(r.url()+' '+r.status());
  const name=r.url().split('/assets/props/')[1];
  if(!name)return;
  if(!r.ok())errors.push(name+' '+r.status());
  if(!keep('props/'+name))errors.push('will omit '+name);
  files.add(name)
 });
 for(const id of layouts){
  files.clear();
  const m=id==='city'?'baths&city=1':id==='survey'?'baths&city=1&survey=1':id+'&legacy=1';
  await p.goto('app://game/index.html?mission='+m+'&hold=1');
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
  const data=await p.evaluate(()=>{
   const g=window.__game;
   return {map:g.world.uptown?.survey?'survey':g.world.MAP?.city?'city':g.mission.id,errors:g.errors,groups:g.world.scans.groups.size}
  });
  const ids=new Set([...files].map(s=>s.split('.')[0]));
  console.log(id,data.groups,'groups',files.size,'files',ids.size,'models');
  assert.equal(data.map,id);assert.deepEqual(data.errors,[]);
  if(data.groups)assert.ok(ids.size,'no prop responses');
  for(const key of ids)all.add(key)
 }
 console.log('All layouts',all.size,[...all].sort().join(','));
 assert.deepEqual(errors,[])
}finally{await close()}
