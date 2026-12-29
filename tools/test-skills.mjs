import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',args:['--ww-hidden','--mute-audio'],tag:'skills-probe'});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const r=await p.evaluate(async()=>{
  const g=window.__game,c=g.city,a=c.progression,P=g.player,w=g.weapons;
  g.step(.6);
  const render=g.render;g.render=()=>{};
  a.award('training',{xp:6000,cash:300});
  for(const id of ['soft','roll','medic','brace','bargain','runner'])if(!a.learn(id))throw Error(id);
  // Stage the purchase and depleted inventory. Use real number keys and actions.
  const {createMarket}=await import('/src/city/shop-market.js');
  w.current.reserve=0;P.medkits=0;
  const trade=createMarket(g).trade({id:'arms'},'pouch');
  const key=n=>{
   const code='Digit'+n;
   for(const type of ['keydown','keyup']){
    window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
    g.step(.1)
   }
  };
  key(7);
  const ammo=w.current.reserve,kit=P.medkits;
  let noise=0;g.bus.on('noise',e=>{if(e.kind==='rock'&&e.radius===31)noise++});
  key(6);const planted=!!c.skills.snapshot().decoy;
  key(6);g.step(3.5);
  // Stage a witness beside a real target to exercise the game's LOS and tag system.
  const e=g.ai.enemies.find(e=>e.alive&&!e.tagged&&!e.script&&!e.yielded);
  const temp={actor:{},pos:e.pos.clone(),fear:0};
  temp.pos.x+=.5;
  const old=P.pos.clone();P.pos.copy(temp.pos);c.residents.people.push(temp);
  const before=a.cash;
  g.input.tap('lookout');c.skills.update(.01);g.input.clear();
  c.residents.people.pop();P.pos.copy(old);
  const tagged=P.tagged.length,paid=before-a.cash;
  g.render=render;
  return {trade,ammo,kit,noise,planted,tagged,paid,errors:g.errors}
 });
 console.log(r);
 assert.deepEqual(r.errors,[]);assert.ok(r.trade&&r.ammo>0&&r.kit===1&&r.planted&&r.noise===3);
 assert.ok(r.tagged>=1&&r.tagged<=3&&r.paid===50);
 await p.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyI',bubbles:true,cancelable:true})));
 mkdirSync('shots/milestones',{recursive:true});
 await p.screenshot({path:'shots/milestones/skills.jpg'});
}finally{await close()}
