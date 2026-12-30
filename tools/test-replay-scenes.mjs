// One held survey host. Exercise the director and actual replay finish
// transition, without simulating chapter play or recording campaign wins.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {missionOf} from '../src/missions/index.js';

const dir='shots/benchmark/replay-scenes';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel&replay=cups&replayFresh=1',
 tag:'replay-scenes',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.exposeFunction('saveScenes',(id,url)=>writeFileSync(dir+'/'+id+'.jpg',Buffer.from(url.split(',')[1],'base64')));
 const result=await p.evaluate(async ()=>{
  const g=window.__game,d=g.cine.director,report=[],sheet=document.createElement('canvas');
  sheet.width=1440;sheet.height=810;
  const serial=new Set(),lines=[];
  g.bus.on('dialogue',({text})=>lines.push(text));
  for(let j=0;j<6;j++)g.step(.05,1/60);
  for(const id of ['vera','rustaveli','mast','cups']){
   g.replayId=id;
   for(const mode of ['intro','outro']){
    if(mode==='intro')g.setState('playing');
    lines.length=0;g.input.clear();
    if(mode==='outro'&&id==='cups')g.city.finishReplay(id);
    else g.setState(mode);
    if(g.state!==mode)throw Error('Did not enter '+mode+' for '+id);
    const shots=[];
    for(let i=0;i<1000&&g.state===mode;i++){
     d.update(.1);
     if(g.state!==mode||serial.has(d.shot))continue;
     const s=d.shot;
     serial.add(s);shots.push(s);
     const pose=g.camera.position;
     if(!pose.toArray().every(Number.isFinite))throw Error('Nonfinite '+s);
     if(id==='cups'&&s!=='cupsBack'&&!g.world.uptown.kitchen.inside(pose.x,pose.z))throw Error('Outside kitchen '+s);
     g.camera.updateMatrixWorld(true);
     for(let n=0;n<5;n++){g.world.update(0,0);g.render(1/60)}
     const j=serial.size-1,c=g.renderer.domElement;
     sheet.getContext('2d').drawImage(c,j%4*360,Math.floor(j/4)*202,360,202);
     await window.saveScenes(s,c.toDataURL('image/jpeg',.92))
    }
    report.push({id,mode,shots,lines:lines.slice(),state:g.state})
   }
  }
  await window.saveScenes('sheet',sheet.toDataURL('image/jpeg',.93));
  return {report,errors:g.errors}
 });
 for(const {id,mode,shots,lines,state} of result.report){
  console.log(id,mode,shots.join(','),lines.length,state);
  const beats=missionOf(id).text[mode];
  assert.deepEqual(shots,beats.map(s=>s.id));
  assert.deepEqual(lines,beats.flatMap(s=>s.lines.map(l=>l.text)));
  assert.equal(state,mode==='intro'?'playing':'complete')
 }
 assert.deepEqual(result.errors,[]);
}finally{await close()}
