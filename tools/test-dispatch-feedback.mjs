// Stage one note, an alert and two hits. The death screen runs in the
// real application but this probe makes no claim about combat balance.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {p,app,close}=await open({page:'?mission=rustaveli&hold=1',tag:'dispatch-feedback',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const stats=await p.evaluate(()=>{
  const g=window.__game;
  g.startMission('rebel',{skipIntro:true});g.hold=true;g.step(.6,1/60);
  const P=g.player,P0=P.pos.clone();P.godMode=false;P.yaw=0;
  P.damage(79,{type:'pistol',from:P0.clone().setX(P0.x+2)});
  g.ui.lateUpdate(.016,.016);
  const kit=!!document.querySelector('.kit.needed');
  const note=()=>!!document.querySelector('.note.on');
  g.ai.alert='calm';g.ui.note({title:'Dispatch list',body:'Test'});g.ui.update(.1,.1);
  const shown=note();
  g.ai.alert='combat';g.ui.update(.1,.1);
  const hidden=!note()&&document.querySelector('.toasts').textContent.includes('Paper kept');
  g.ai.alert='calm';for(let i=0;i<22;i++)g.ui.update(.1,.1);
  const returned=note();
  P.damage(200,{type:'rifle',from:P0.clone().setZ(P0.z+14)});
  for(let i=0;i<22;i++)g.ui.update(.1,.1);
  return {kit,shown,hidden,returned,cause:document.querySelector('.dead .cause')?.textContent,errors:g.errors}
 });
 console.log(stats);
 await p.waitForTimeout(950);
 const data=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:960}).toJPEG(90).toString('base64'));
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/fatal-hit.jpg',Buffer.from(data,'base64'));
 assert.deepEqual(stats,{kit:true,shown:true,hidden:true,returned:true,cause:'Rifle · 14 m · behind you',errors:[]})
}finally{await close()}
