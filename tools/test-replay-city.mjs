// node tools/gpu.mjs tools/test-replay-city.mjs
// Native simulation, one disposable profile per pair. Compare map data, not frame pixels.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';

async function probe(p,id,replay){
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 const result=await p.evaluate(async()=>{
  const g=window.__game;
  if(g.errors.length)return {errors:g.errors};
  const {world:w,physics:ph,nav,player:P,story:S}=g;
  const {hashParts}=await import('/src/core/baked.js');
  const {packNav}=await import('/src/core/nav-bake.js');
  const readyMs=Math.round(performance.now());
  const resident=g.scene.getObjectByName('resident-map'),pieces=[];
  resident.traverse(m=>{
   if(m.geometry)pieces.push([m.name,m.geometry.attributes.position.array,m.geometry.index?.array,m.instanceMatrix?.array])
  });
  const skyline=[];
  g.scene.traverse(m=>{
   if(m.geometry&&/^(w:(ground|far-|river|stream)|far-(city|terrain|water))/.test(m.name))
    skyline.push([m.name,m.geometry.attributes.position.array,m.geometry.index?.array])
  });
  const cells=w.stream.cells.map(({id,x,z,lod})=>[id,x,z,lod]);
  // Preserve baked solids separately from runtime part masks.
  const solid=ph.geometry.attributes.position.array.slice(),off=[];
  for(const [key,part] of ph.parts){
   if(part.on)continue;
   solid.set(part.keep,9*part.first);off.push(key)
  }
  const round=arr=>Int32Array.from(arr,v=>Math.round(v*1000));
  const detail=await Promise.all(pieces.map(async ([name,v,i])=>[name,await hashParts(v,i),await hashParts(round(v),i)]));
  const map={
   bounds:[w.bounds.min.toArray(),w.bounds.max.toArray()],
   meshes:pieces.length,tris:w.geo.stats.tris,vertices:await hashParts(detail.map(([k,h])=>[k,h])),
   distant:w.geo.farTris,skylineMeshes:skyline.length,skyline:await hashParts(...skyline.flat()),
   cells:cells.length,index:await hashParts(cells),colliders:w.colliders.length,
   faces:ph.surf.length,mask:await hashParts(off),collision:await hashParts(solid,ph.surfaces,new Uint32Array(ph.surf)),
   nodes:nav.nodes.length,graph:await hashParts(nav.b,nav.cell,packNav(nav)),
   guards:await hashParts(w.markers.enemySpawns.map(e=>[e.id,e.pos.toArray(),e.type])),
   spawn:P.pos.toArray(),yaw:P.yaw
  };
  const initial={campaign:!!g.city,id:g.mission.id,replay:g.replayId??null,city:!!w.MAP.city,survey:!!w.uptown.survey,state:g.state};
  g.step(.55);
  const prompt=()=>S.objectives.find(o=>o.id===S.phase&&o.state==='active'&&!o.optional)?.text;
  const firstText=prompt();
  const first=S.phase,baths=g.mission.id==='baths',cp=S.checkpoint;
  // A non-default position in a valid campaign checkpoint catches accidental resume.
  let save;
  if(!g.replayId){
   const checkpoint=cp.snapshot('district transfer');
   if(!cp.valid(checkpoint))throw Error('invalid campaign setup');
   checkpoint.player.pos[0]+=2;
   save={mission:g.mission.id,difficulty:g.difficultyId,survey:true,checkpoint};
  }
  // Stage at the edge of the reach trigger and walk through normally. No story.advance().
  const origin=baths?P.pos.clone():new g.THREE.Vector3(-377,48,-70);
  // Use a walkable radial line on the overlook or long roof, avoiding an edge
  // where the player might fall through the trigger before taking a step.
  let at,yaw;
  for(let k=0;k<48&&!at;k++){
   const theta=(k%2?1:-1)*Math.ceil(k/2)*Math.PI/24;
   const dx=Math.cos(theta),dz=Math.sin(theta),r=baths?36:-11;
   const x=origin.x+dx*r,z=origin.z+dz*r;
   const n=nav.nearest(new g.THREE.Vector3(x,baths?w.groundAt(x,z):48,z),1);
   if(!n||!baths&&n.y<44)continue;
   const flat=[0,1,2,3,4].every(i=>{
    const q=new g.THREE.Vector3(n.x+dx*i,n.y,n.z+dz*i);
    const j=nav.nearest(q,1);
    return j&&Math.abs(n.y-j.y)<.65&&q.distanceTo(j)<.95
   });
   if(flat){at=n;yaw=Math.atan2(-dx,-dz)}
  }
  if(!at)throw Error('No approach to '+first);
  P.teleport(new g.THREE.Vector3(at.x,at.y+.06,at.z),yaw);
  g.input.set('forward',true);g.step(1);g.input.clear();g.step(.6);
  const action={first,firstText,text:prompt(),after:S.phase,from:[at.x,at.y,at.z],to:P.pos.toArray()};
  if(g.replayId){
   const {latestReplay}=await import('/src/core/replay-storage.js');
   if(cp.read()?.player?.pos?.[0]===map.spawn[0]+2)throw Error('Imported campaign position');
   if(g.city.save())throw Error('Campaign save enabled');
   const saved=cp.save('isolation probe');
   if(!saved||latestReplay()?.story?.phase!==S.phase)throw Error('Replay checkpoint unavailable');
   g.setState('paused');
   window.dispatchEvent(new Event('pagehide'));
  }
  return {map,initial,action,save,readyMs,errors:g.errors,detail,off}
 });
 assert.deepEqual(result.errors,[]);
 const {map,initial,action,readyMs}=result;
 console.log(id,replay?'replay':'campaign',{readyMs,initial,action,map});
 assert.deepEqual(initial,{campaign:true,id,replay:replay?id:null,city:true,survey:true,state:'playing'});
 assert.ok(map.meshes>0&&map.distant>0&&map.skylineMeshes>0&&map.faces>0&&map.cells>0&&map.nodes>0);
 assert.equal(action.first,id==='baths'?'scout':'roof');
 assert.equal(action.after,id==='baths'?'descend':'scout');
 assert.ok(action.firstText&&action.text&&action.firstText!==action.text);
 assert.ok(Math.hypot(action.to[0]-action.from[0],action.to[2]-action.from[2])>.75,'walk forward');
 return result
}
function diff(a,b){
 const matches=b.detail.filter(([,h],i)=>h!==a.detail[i][1]);
 const quant=b.detail.filter(([,,h],i)=>h!==a.detail[i][2]);
 const on=a.off.filter(k=>!b.off.includes(k)),off=b.off.filter(k=>!a.off.includes(k));
 console.log('changed',matches.length,matches.slice(0,6).map(([k])=>k),'mm',quant.length,quant.slice(0,6).map(([k])=>k),
  'now on',on.length,[...new Set(on.map(k=>k.split('-').slice(0,3).join('-')))].slice(0,8),'now off',off.length,off.slice(0,5))
}
for(const id of ['baths','stairs']){
 const url='?mission='+id+'&auto=1&hold=1&sim=1';
 const {p,close}=await open({page:url+'&city=1&survey=1',tag:'replay-city',args:['--ww-hidden','--mute-audio']});
 try{
  const campaign=await probe(p,id,false);
  let repeat;
  if(id==='baths'){
   await p.goto(new URL(url+'&city=1&survey=1&cityNew=1',p.url()).href);
   repeat=await probe(p,id,false);
   diff(campaign,repeat)
  }
  // Seed on the new document, after campaign pagehide and before replay startup.
  const sentinels={'ww.city.v1':JSON.stringify(campaign.save),'warm-water-city-last-checkpoint':'winter',
   'warm-water-last-checkpoint':'winter',['warm-water-checkpoint:'+id]:'legacy',
   ['warm-water-city-checkpoint:'+id]:JSON.stringify(campaign.save.checkpoint)};
  await p.addInitScript(data=>{for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)},sentinels);
  await p.goto(new URL(url,p.url()).href);
  const replay=await probe(p,id,true);
  const intact=await p.evaluate(data=>Object.entries(data).filter(([k,v])=>localStorage.getItem(k)!==v).map(([k])=>k),sentinels);
  assert.deepEqual(intact,[],'changed campaign saves');
  diff(campaign,replay);
  assert.deepEqual(replay.map,campaign.map);
  assert.equal(replay.action.firstText,campaign.action.firstText);
  assert.equal(replay.action.text,campaign.action.text);
  console.log(id,'matched city map, mission transition and campaign isolation');
 }catch(error){console.error(id,error);process.exitCode=1}finally{await close()}
}
