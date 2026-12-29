import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?mission=rustaveli&hold=1',tag:'recent',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 await p.evaluate(()=>{
  const g=window.__game;
  g.startMission('rebel',{skipIntro:true});g.hold=true;g.step(.6);
  for(let i=0;i<20;i++)g.ui.subtitle('Courier','Message '+i);
  g.ui.toast('Camera post cleared');
  g.ui.subtitle('Natia','Blue Four');
  g.step(7);g.setState('paused');
 });
 await p.locator('button').filter({hasText:'Recent messages'}).first().click({timeout:8000});
 const feed=p.locator('.paper.recent');
 const contents=await feed.innerText();
 assert.match(contents,/Natia/);
 assert.ok(contents.indexOf('Blue Four')>=0&&contents.indexOf('Blue Four')<contents.indexOf('Camera post'));
 await p.waitForTimeout(350);
 await p.screenshot({path:'shots/milestones/recent.jpg'});
 assert.equal(await feed.locator('..').evaluate(el=>el===document.activeElement&&el.scrollHeight>el.clientHeight),true);
 await p.keyboard.press('End');
 await p.waitForFunction(()=>document.querySelector('.paper.recent').parentElement.scrollTop>0,null,{timeout:3000});
 await p.keyboard.press('Escape');
 await p.locator('[data-name=pause]').waitFor({timeout:5000});
 console.log('Recent messages passed');
}finally{await close()}
