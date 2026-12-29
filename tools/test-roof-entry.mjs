// A single staged approach per building. Normal interaction, movement and fall damage.
// Disable enemy decisions to isolate traversal of the real collision surfaces.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'roof-entry',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,I=g.input;
  if(g.errors.length)throw Error(g.errors.join());
  const {controls}=await import('/src/player/tests/ghost.js');
  const {wait,walk,look}=controls(g,1/60),render=g.render;
  g.step(.4);g.ai.update=()=>{};g.render=()=>{};
  const shots={},checks=[],rescue=P._.move.rescues.length;
  function capture(id){
   for(let i=0;i<4;i++)render(.016);
   shots[id]=g.renderer.domElement.toDataURL('image/jpeg',.84).split(',')[1]
  }
  function climb(k,up){
   wait(.6);
   const prompt=P.promptText,key=up?'forward':'back',dest=up?k.top:k.bottom;
   I.tap('interact');wait(.16);
   if(P.mode!=='climb')throw Error('No climb '+k.roofSite+' '+prompt+' '+P.pos.toArray()+' '+JSON.stringify(k));
   I.set(key,true);wait(9,()=>P.mode!=='climb');I.set(key,false);wait(.55);
   if(P.mode!=='walk'||!P.grounded||P.pos.distanceTo(dest)>.18)throw Error('Landing '+P.pos.toArray()+' expected '+dest.toArray());
   checks.push([k.roofSite,key,...P.pos.toArray().map(v=>+v.toFixed(2))])
  }
  for(const id of ['prison','barracks']){
   const [a,b]=g.world.markers.climbs.filter(c=>c.roofSite===id);
   const site=g.world.uptown.forts.find(t=>t.id===id);
   const start=a.bottom.clone().addScaledVector(a.normal,2.5);
   P.teleport(start,Math.atan2(a.normal.x,a.normal.z));P.pitch=.62;wait(.5);
   const hp=P.health;
   capture(id+'-street');
   walk(a.bottom.x,a.bottom.z);
   for(const [from,to] of [[a,b],[b,a]]){
    climb(from,true);
    if(id==='prison')walk(-580,-280);
    walk(to.top.x,to.top.z);
    if(to===b){look(site.x,site.z,-.47);wait(.4);capture(id+'-overlook')}
    climb(to,false)
   }
   if(P.health!==hp)throw Error('Damage '+id)
  }
  if(rescue!==P._.move.rescues.length)throw Error('Rescued');
  return {shots,checks,errors:g.errors}
 });
 mkdirSync('shots/milestones',{recursive:true});
 for(const [id,image] of Object.entries(result.shots))writeFileSync('shots/milestones/roof-'+id+'.jpg',Buffer.from(image,'base64'));
 assert.equal(result.checks.length,8);assert.deepEqual(result.errors,[]);console.log(result.checks);
}finally{await close()}
