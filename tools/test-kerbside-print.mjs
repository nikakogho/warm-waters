// node tools/gpu.mjs tools/test-kerbside-print.mjs [--before]
// Fixed HUD comparisons for the courier and the Wrong Desk payphone.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe(edition){
 const g=window.__game,{city:c,input:i,player:p,world:w}=g;
 const {wait}=(await import('/src/player/tests/ghost.js')).controls(g);
 const {along}=await import('/src/city/survey-sites.js');
 const point=(s,o,h=0)=>{
  const [x,z]=along(w.uptown.roads[0],s,o);
  return new g.THREE.Vector3(x,w.groundAt(x,z)+h,z)
 };
 const draw=g.render,views=[];
 async function frame(name,s,o,to,offset,h=1.3){
  const start=point(s,o,.06),target=point(to,offset,h);
  p.teleport(start,Math.atan2(start.x-target.x,start.z-target.z));wait(.65);
  const d=target.sub(p.eye());
  p.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));wait(.16);
  for(let j=0;j<5;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.printShot(name);
  const group=s>1600?'Evening papers':'Tailor · deliveries';
  const visible=g.scene.getObjectByName(group)?.visible;
  if(edition==='after'&&!visible)throw Error('Missing '+group+' in '+name);
  views.push({name,visible,prompt:p.promptText,alert:g.ai.alert,offset:+start.distanceTo(p.pos).toFixed(2)})
 }
 try{
  wait(.5);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');wait(7);
  c.smuggling.restore({phase:'delivered'});
  await frame('kerb',1663,-5.5,1660,-12);
  if(!g.scene.getObjectByName('Natia · Carbon Copy'))throw Error('Missing courier');
  await frame('courier',1659,-9.7,1661,-13);
  await frame('avenue',1660,3,1660,-12);
  c.chapters.restore({done:['winter','cups','vera'],avenue:{running:true,bits:1,roster:{}}});
  wait(.6);
  if(!c.chapters.avenue.running)throw Error('Missing Last Dispatch');
  await frame('phone',1572,-10,1574,-13);
  await frame('approach',1578,-7,1574,-13);
  return {views,errors:g.errors}
 }finally{i.clear();g.render=draw}
}
const edition=process.argv.includes('--before')?'before':'after';
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'kerbside-print',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('printShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/print-'+edition+'-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe,edition);
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
