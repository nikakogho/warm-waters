// node tools/gpu.mjs tools/test-baths-sight.mjs
// Recreate two recorded rifle sightlines. Position/yaw rounded in the blind
// report; pitch was not logged. Keep the live ADS camera and weapon frozen
// while comparing the old unfiltered HUD policy to the aiming policy.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=baths&hold=1&auto=1',tag:'baths-sight',args:['--ww-hidden','--mute-audio']});
const out=process.argv.includes('--mirza')?'shots/benchmark/mirza':'shots/benchmark/baths-sight';
const errors=[];p.on('pageerror',e=>errors.push(e.message));
try{
 mkdirSync(out,{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:300000});
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForTimeout(450);
 await p.evaluate(()=>{
  const g=window.__game;
  if(g.state==='paused')g.setState('playing');
  g.ai.update=()=>{};
  g.input.fallback=true;g.settings.guide=false;
  g.step(.3);g.story.advance('scout');g.story.advance('descend');
  g.weapons.select('ak');g.step(1.2);
  g.story.hush()
 });
 for(const [frame,x,y,z,yaw] of [['0102',-24.6,-1.8,-72.3,-27.97],['0110',-22.2,-1.6,-64.2,-28.07]]){
  const scene=await p.evaluate(({x,y,z,yaw})=>{
   const g=window.__game;
   g.player.teleport(new g.THREE.Vector3(x,y+.1,z),yaw);g.player.pitch=.07;
   g.input.set('aim',true);g.step(1,1/60);
   for(let i=0;i<3;i++)g.render(1/60);
   return {phase:g.story.phase,ads:g.weapons.aiming,weapon:g.weapons.current.id,players:g.player.pos.toArray(),errors:g.errors}
  },{x,y,z,yaw});
  console.log(frame,scene);
  assert.equal(scene.phase,'clear');assert.ok(scene.ads);assert.equal(scene.weapon,'ak');assert.deepEqual(scene.errors,[]);
  const counts=[];
  for(const mode of ['before','after']){
   const info=await p.evaluate(mode=>{
    const g=window.__game;
    const aim=g.weapons.aiming;
    try{
     g.weapons.aiming=mode==='after';g.ui.lateUpdate(.016,.016)
    }finally{g.weapons.aiming=aim}
    const on=e=>Number(e.style.opacity)>0;
    const goals=[...document.querySelectorAll('.mk.obj')].filter(on);
    const covers=e=>{
     const b=e.getBoundingClientRect();
     return b.width>0&&b.height>0&&b.right>innerWidth/2-65&&b.left<innerWidth/2+65&&b.bottom>innerHeight/2-65&&b.top<innerHeight/2+65
    };
    return {overlap:goals.filter(e=>[...e.querySelectorAll('.chip,.lbl')].some(covers)).map(e=>e.textContent),
     compass:[...document.querySelectorAll('.pip.goal')].filter(on).length,size:[innerWidth,innerHeight]}
   },mode);
   console.log(mode,info);counts.push(info);
   await p.waitForTimeout(350);
   const shot=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(95).toString('base64'));
   writeFileSync(out+'/'+frame+'-'+mode+'.jpg',Buffer.from(shot,'base64'))
  }
  assert.deepEqual(counts[0].size,[1280,720]);
  assert.ok(counts[0].overlap.length,'Control should obscure sight');
  assert.deepEqual(counts[1].overlap,[]);
  assert.ok(counts[0].compass>0);assert.equal(counts[1].compass,counts[0].compass)
 }
 assert.deepEqual(errors,[])
}finally{await close()}
