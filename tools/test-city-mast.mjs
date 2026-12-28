// node tools/gpu.mjs tools/test-city-mast.mjs
// Capture the skyline, then stage once at the road. Follow normal movement inputs to reach all three decks.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'cityMast',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const shot=await p.evaluate(()=>{
  const g=window.__game,p=g.player;
  g.step(1,1/60);
  const [x,z]=g.world.uptown.locations.mast;
  p.teleport(new g.THREE.Vector3(-312,g.world.groundAt(-312,-286)+.01,-286),Math.atan2(-312-x,-286-z));
  p.pitch=.48;g.step(.5,1/60);
  for(let j=0;j<6;j++)g.render(1/60);
  const liberty=g.renderer.domElement.toDataURL('image/jpeg',.85).split(',')[1];
  p.teleport(new g.THREE.Vector3(-456,40.01,-313),Math.PI/2);
  p.pitch=.36;g.step(.5,1/60);
  for(let j=0;j<6;j++)g.render(1/60);
  return {liberty,road:g.renderer.domElement.toDataURL('image/jpeg',.85).split(',')[1]}
 });
 fs.mkdirSync('shots/milestones',{recursive:true});
 for(const [name,image] of Object.entries(shot))fs.writeFileSync('shots/milestones/mast-'+name+'.jpg',Buffer.from(image,'base64'));
 const result=await p.evaluate(async()=>{
  const g=window.__game,p=g.player,i=g.input,{controls}=await import('/src/player/tests/ghost.js');
  const {wait,walk}=controls(g),render=g.render,points=[],rescues=p._.move.rescues.length;
  function climb(y){
   wait(.6);i.tap('interact');wait(.15);
   if(p.mode!=='climb')throw Error('No ladder at '+p.pos.toArray()+' '+p.promptText);
   i.set('forward',true);wait(13,()=>p.mode!=='climb');i.set('forward',false);wait(.4);
   points.push(p.pos.toArray());
   if(!p.grounded||Math.abs(p.pos.y-y)>.1)throw Error('Landing '+y+' missed at '+p.pos.toArray());
  }
  try{
   g.render=()=>{};
   walk(-473.5,-313);walk(-474,-305);walk(-483,-304.9);climb(63);
   walk(-478.2,-308);walk(-478,-318);climb(86);
   walk(-480,-321);walk(-492,-321);walk(-493.2,-318);climb(110);
   return {points,hp:p.health,rescues:p._.move.rescues.length-rescues,errors:g.errors}
  }catch(e){throw Error(e.message+' at '+p.pos.toArray()+' '+p.mode+' '+JSON.stringify(points))}
  finally{g.render=render;i.clear()}
 });
 console.log(result);
 assert.ok(result.hp>0);assert.equal(result.rescues,0);assert.deepEqual(result.errors,[]);
 // Simulate the corresponding save from the old layout, after the ascent.
 const resumed=await p.evaluate(()=>{
  const g=window.__game,cp=g.story.checkpoint,s=cp.snapshot('district transfer');
  if(s.cityLayout!==2)throw Error('Missing city layout marker');
  delete s.cityLayout;
  s.player.pos[0]+=30;s.player.pos[2]+=50;
  if(!cp.resume(s))throw Error('Rejected old checkpoint');
  g.step(.5,1/30);
  return {point:g.player.pos.toArray(),grounded:g.player.grounded,errors:g.errors}
 });
 console.log('Old mast checkpoint',resumed);
 assert.ok(resumed.grounded);
 assert.ok(resumed.point.every((x,i)=>Math.abs(x-result.points[2][i])<.1));
 assert.deepEqual(resumed.errors,[]);
}finally{await close()}
