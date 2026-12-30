// Staged garrison losses, normal capture and E pickup. CPU tests cover
// the full idle timer. Render both states at the same street/box viewpoints.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel',tag:'picket-aid',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const data=await p.evaluate(()=>{
  const g=window.__game,P=g.player,O=g.city.warOutposts,I=g.input,render=g.render,images={};
  const step=t=>{g.render=()=>{};try{g.step(t,1/60)}finally{g.render=render}};
  const id='stairs-outpost-1',s=O.posts.find(q=>q.id===id).site;
  const art=g.outpostArt.groups.get(id);
  const shot=(name,q,t)=>{
   for(let i=0;i<12;i++){
    g.world.update(.016,.016);
    g.camera.position.set(q.x,q.y+1.61,q.z);g.camera.lookAt(t.x,t.y,t.z);g.camera.updateMatrixWorld(true);g.render(1/60)
   }
   const c=document.createElement('canvas');c.width=1280;c.height=720;
   c.getContext('2d').drawImage(g.renderer.domElement,0,0,1280,720);
   images[name]=c.toDataURL('image/jpeg',.92).split(',')[1]
  };
  const street=label=>shot(label,s.P(-1.6,11),s.board);
  const box=label=>shot(label,s.P(3.7,-1.5),s.crate);
  const show=()=>[art.group.visible,art.home.visible,art.aid.visible,art.stock.visible];
  O.restore({posts:{[id]:{h:Array(6).fill(0)}}});
  step(.4);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
  g.story.hush();if(!g.weapons.holstered)I.tap('holster');
  g.city.weather.advance((13-g.city.weather.hour+24)%24);
  const stage=q=>{P.teleport(q.clone().setY(q.y+.06));step(.65)};
  stage(s.P(0,9));street('occupied');
  const before=show(),taken=O.capture(id);step(3);
  street('stocked');const stocked=show();
  shot('threshold',s.P(0,4.8),s.P(2.7,-2.3,.77));
  stage(s.P(3.7,-1.5));const c=s.crate;
  P.yaw=Math.atan2(P.pos.x-c.x,P.pos.z-c.z);P.pitch=Math.atan2(c.y+.32-P.eye().y,Math.hypot(c.x-P.pos.x,c.z-P.pos.z));step(.4);
  box('chest');P.medkits=0;const prompt=P.promptText;
  I.tap('interact');step(.25);box('empty');street('depleted');const empty=show();
  const state=O.snapshot();O.restore(JSON.parse(JSON.stringify(state)));step(.8);
  return {images,before,taken,stocked,prompt,empty,reloaded:show(),received:P.medkits,timer:state.posts[id]?.r,errors:g.errors}
 });
 mkdirSync('shots/picket-aid',{recursive:true});
 for(const [k,v] of Object.entries(data.images))writeFileSync('shots/picket-aid/'+k+'.jpg',Buffer.from(v,'base64'));
 delete data.images;console.log(data);
 assert.deepEqual(data.errors,[]);assert.ok(data.taken);
 assert.deepEqual(data.before,[true,false,false,true]);
 assert.deepEqual(data.stocked,[true,true,true,true]);
 assert.deepEqual(data.empty,[true,true,false,false]);
 assert.deepEqual(data.reloaded,data.empty);assert.equal(data.received,1);
 assert.ok(data.timer>238&&data.timer<=240)
}finally{await close()}
