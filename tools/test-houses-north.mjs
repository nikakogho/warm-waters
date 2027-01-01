// The four open homes of Rustaveli and Vera in the running game, in one launch: pictures outside and inside by day and night, a walk
// through each with the real keys (street door, rooms, back door, yard, pavement), the rooms wrecked and found so after a save and a
// reload, what can be seen of the posts from the windows, and the patrols near them walking their rounds.
// node --no-warnings tools/gpu.mjs tools/test-houses-north.mjs [look,walk,wreck,sight,rounds]     pictures: shots/houses-north/
import {open} from './lib/open.mjs';import {tools} from './lib/post-page.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const parts=(process.argv[2]||'look,walk,wreck,sight,rounds').split(','),dir='shots/houses-north';fs.mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel',tag:'houses-north',args:['--ww-hidden','--mute-audio']});
const run=(fn,...a)=>p.evaluate(`(${fn})(...${JSON.stringify(a)})`);let failed=false;
const start=async()=>{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});await p.evaluate(`window.__t=(${tools})();0`)};
const save=s=>{for(const [k,v] of Object.entries(s))fs.writeFileSync(`${dir}/${k}.jpg`,Buffer.from(v,'base64'))};
const part=async(name,fn)=>{if(!parts.includes(name))return;try{await fn()}catch(e){failed=true;console.log('FAIL '+name+' '+String(e.stack||e).slice(0,900))}};
// views in the house's own frame: from u,d,height above the floor, to u,d,height
const VIEWS={30667:{front:[14,-11,1.9,8,0,2],yard:[22.5,15,2.6,14,8,1.4],in:[1,1,1.7,8,7.5,1],in2:[11.2,1,1.7,18.6,5.5,1.5],detail:[16.9,3.4,1.65,18.8,4.6,1.6]},
 35914:{front:[-1,-11,1.9,9,0,2],yard:[-4,14,2.4,4,6,1.4],in:[14,.9,1.7,3,5,1.4],in2:[1,5,1.7,13,3,1.4],detail:[5.6,4.4,1.7,3.4,2.2,1.9]},
 39731:{front:[13,-10,1.9,5,0,2],yard:[15,17,2.6,8,10,1.4],in:[1,1.2,1.7,9,8,1.1],in2:[4.2,9.6,1.7,9,2.6,1.6],detail:[8.4,5,1.7,10.2,3.2,1.5]},
 28699:{front:[13,-10,1.9,5,0,2],yard:[15,15,2.6,8,8,1.4],in:[11.2,1.2,1.7,2,6,1],in2:[1.2,1,1.7,10,7,1],detail:[2.6,3.6,1.6,.7,4.6,1]}};
const look=(VIEWS,tag,names)=>{const {g,P,V,step,shot,shots,u}=__t,out=[];for(const k in shots)delete shots[k];P.godMode=true;
 for(const s of u.northHomes){const q=VIEWS[s.plan.id],at=(a,d,h)=>{const [x,z]=s.at(a,d);return V(x,s.floor+h,z)};
  const [mx,mz]=s.at(s.plan.front.doors[0],-2.5);P.teleport(V(mx,__t.H(mx,mz)+.05,mz));step(1.2,1/30);g.story.hush();
  for(const n of names){const v=q[n],a=at(...v.slice(0,3)),b=at(...v.slice(3));shot(s.plan.id+'-'+n+tag,()=>{g.camera.position.copy(a);g.camera.lookAt(b);g.camera.updateMatrixWorld(true)})}
  out.push([s.plan.name,g.renderer.info.render.triangles])}
 return {shots,out,errors:g.errors.map(String)}};
try{
 await start();await run(()=>__t.begin(13));
 await part('look',async()=>{
  const d=await run(look,VIEWS,'',['front','yard','in','in2','detail']);save(d.shots);console.log('look',JSON.stringify(d.out));assert.deepEqual(d.errors,[]);
  await run(()=>__t.hour(23));const n=await run(look,VIEWS,'-night',['front','in']);save(n.shots);await run(()=>__t.hour(13))});
 await part('walk',async()=>{
  const r=await run(()=>{const {g,P,V,H,I,step,go,aim,u,ai}=__t,out=[],W=g.world;P.godMode=false;
   const INNER={30667:[[5.2,1.4],[6.4,3.1],[11.6,3.1],[14.6,7]],35914:[[10.6,1.3],[9.6,5],[4.4,5.1],[3.6,5.6]],39731:[[3.4,1.3],[4.7,6.2],[8,9.6]],28699:[[3.6,1.3],[5.3,5.6],[8.4,7.3]]};
   const door=(s,k)=>{const d=W.breakables.doors.get('house-'+s.plan.id+'-door-'+k);if(!d.open){aim(d.pos.x,P.eye().y-.3,d.pos.z);step(.3);const said=P.promptText;I.tap('interact');step(.9);return [said,d.open]}return ['open already',true]};
   for(const s of u.northHomes){W.breakables.reset();const row={name:s.plan.name},pt=([a,d])=>{const [x,z]=s.at(a,d);return {x,z}},f=s.plan.front.doors[0],a=pt([f,-2.6]);
    P.teleport(V(a.x,H(a.x,a.z)+.05,a.z));step(.4);row.approach=go(pt([f,-1.12]),.14);row.front=door(s,0);const list=INNER[s.plan.id];row.rooms=list.map(q=>go(pt(q)));row.inside=+(P.pos.y-s.floor).toFixed(2);
    const d=s.doors[1],[x,z]=d.f.at(d.u,-1.16);row.threshold=go({x,z},.15);row.back=door(s,1);row.yard=s.way.slice(1).map(([x,z])=>go({x,z}));row.pavement=+u.distance(P.pos.x,P.pos.z).toFixed(1);
    row.again=[...s.way].reverse().slice(1).map(([x,z])=>go({x,z},.5)).every(Boolean)&&go(pt(list.at(-1)));row.alive=P.alive;row.alert=ai.alert;out.push(row)}
   return out});
  assert.equal(r.length,4);for(const q of r)console.log('walk',JSON.stringify(q));for(const q of r){assert.ok(q.approach&&q.threshold&&q.alive,q.name);assert.ok(q.front[1]&&q.back[1]&&q.rooms.every(Boolean)&&q.yard.every(Boolean)&&q.again&&q.pavement<15.5,q.name)}});
 await part('sight',async()=>{
  const r=await run(()=>{const {g,V,P,H,step,u,ai}=__t,out=[],ph=g.physics;
   for(const s of u.northHomes){const c=s.at(s.span[1]/2,-14);P.teleport(V(c[0],H(...c)+.05,c[1]));for(let i=0;i<8;i++){P.yaw+=1.3;step(.45,1/30)}
    const near=ai.enemies.filter(e=>e.alive&&Math.hypot(e.pos.x-c[0],e.pos.z-c[1])<130),eyes=[];
    for(const q of g.world.glass.list.filter(q=>q.part.startsWith('glass#'+s.plan.id+'.')))eyes.push([q.part.split('#')[1],V(q.pos.x-q.n.x*.7,s.floor+1.62,q.pos.z-q.n.z*.7),V(q.pos.x-q.n.x*.7+q.n.x*2,s.floor+1.62,q.pos.z-q.n.z*.7+q.n.z*2)]);
    const all=[...g.world.glass.list].map(q=>q.part);for(const k of all)ph.setPart(k,false);
    const posts=[...(u.war||[]),...(u.forts||[]),...(u.prisons||[]),...(u.bases||[])].map(q=>({id:q.id||q.kind,x:q.x??q.pos?.x,z:q.z??q.pos?.z})).filter(q=>Math.hypot(q.x-c[0],q.z-c[1])<170);
    const seen={},mast={};for(const [id,a] of eyes){for(const e of near)if(ph.lineOfSight(a,e.eye))(seen[id]??=[]).push(e.id+' '+Math.round(a.distanceTo(e.pos)));for(const q of posts)if(ph.lineOfSight(a,V(q.x,H(q.x,q.z)+2.2,q.z)))(mast[id]??=[]).push(q.id)}
    for(const k of all)ph.setPart(k,true);out.push([s.plan.name,{near:near.length,seen,posts:posts.map(q=>q.id),centreInView:mast}])}
   return out});for(const q of r)console.log('sight',JSON.stringify(q))});
 await part('rounds',async()=>{
  const r=await run(()=>{const {g,V,P,H,step,u,ai}=__t,out=[];
   for(const s of u.northHomes){g.ai.reset();g.bus.emit('reset');const c=s.at(s.span[1]/2,-60),road=u.roads.flat().concat(u.lanes?.flatMap(l=>l.points||[])||[]).map(q=>[...q,Math.hypot(q[0]-s.at(5,0)[0],q[1]-s.at(5,0)[1])]).filter(q=>q[2]>45&&q[2]<95).sort((a,b)=>a[2]-b[2])[0]||c;
    P.teleport(V(road[0],H(road[0],road[1])+.05,road[1]));P.godMode=true;step(1,1/30);
    const walkers=ai.enemies.filter(e=>e.alive&&e.route?.length>1&&Math.hypot(e.pos.x-s.at(5,0)[0],e.pos.z-s.at(5,0)[1])<140),was=walkers.map(e=>({e,ri:e.ri,x:e.pos.x,z:e.pos.z,m:0,legs:new Set([e.ri]),in:false}));
    const stuck=ai.stats?.stuck;for(let i=0;i<900;i++){step(.13,1/30);for(const w of was){w.m+=Math.hypot(w.e.pos.x-w.x,w.e.pos.z-w.z);w.x=w.e.pos.x;w.z=w.e.pos.z;w.legs.add(w.e.ri);const [a,d]=s.local(w.x,w.z);if(a>0&&a<s.span[1]&&d>0&&d<s.depth)w.in=true}}
    out.push([s.plan.name,{player:road.map(Math.round),stuck:(ai.stats?.stuck??0)-(stuck??0),walkers:was.map(w=>[w.e.id,w.e.state,Math.round(w.m)+' m',w.legs.size+'/'+w.e.route.length,w.in])}])}
   return out});for(const q of r){console.log('rounds',JSON.stringify(q));assert.ok(q[1].walkers.every(w=>!w[4]),'a patrol went indoors')}});
 await part('wreck',async()=>{
  const before=await run(()=>{const {g,P,V,H,step,shot,shots,u,ai}=__t,W=g.world,br=W.breakables;P.godMode=true;for(const k in shots)delete shots[k];ai.reset();g.bus.emit('reset');W.reset();
   const r=[];for(const s of u.northHomes){const key='house-'+s.plan.id+'-',mine=br.items.filter(i=>i.id.startsWith(key)),[x,z]=s.at(s.plan.front.doors[0],1.6);
    P.teleport(V(x,s.floor+.05,z));step(.5);for(const i of mine)if(i.kind!=='bench')br.hurt(i,500);for(const q of W.glass.list)if(q.part.startsWith('glass#'+s.plan.id+'.'))W.glass.smash(q.part,q.pos);step(2.5,1/30);
    r.push([s.plan.name,mine.length,mine.filter(i=>i.broken).length])}
   return r});
  const v=await run(look,VIEWS,'-wrecked',['front','in']);save(v.shots);console.log('wrecked',JSON.stringify(before));
  const saved=await run(()=>{const {g,P,V,step,u}=__t,s=u.northHomes[3],[x,z]=s.at(5.3,5.6);P.teleport(V(x,s.floor+.05,z));step(2,1/30);const ok=g.city.save();
   return {ok,at:P.pos.toArray(),snap:g.world.snapshot(),stored:Object.keys(localStorage).filter(k=>/check/.test(k))}});
  console.log('saved',saved.ok,saved.stored.join(),saved.snap.broken.gone.length,saved.snap.panes.length);
  await p.reload();await start();
  const after=await run(()=>{const {g,P,step,u}=__t;for(let i=0;i<6;i++)g.step(.03,.03);step(1);return {at:P.pos.toArray(),floor:u.northHomes[3].floor,snap:g.world.snapshot(),state:g.state}});
  const north=l=>l.filter(k=>/(30667|35914|39731|28699)/.test(k)).sort();
  console.log('restored',after.state,JSON.stringify(after.at),north(after.snap.broken.gone).length,north(after.snap.panes).length);
  assert.deepEqual(north(after.snap.broken.gone),north(saved.snap.broken.gone));assert.deepEqual(north(after.snap.panes),north(saved.snap.panes));
  assert.ok(Math.hypot(after.at[0]-saved.at[0],after.at[2]-saved.at[2])<.6&&Math.abs(after.at[1]-after.floor)<.2,'he wakes in the same room')});
 const e=await run(()=>__game.errors.map(String));assert.deepEqual(e,[])
}catch(e){failed=true;console.error(e)}finally{await close();process.exitCode=failed?1:0}
