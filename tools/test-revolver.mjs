// Real arms counter, controls, cartridges and HUD. Funds, advancement, player
// position, frozen AI and invulnerability are staged in a disposable game profile.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'six',args:['--ww-hidden','--mute-audio']});
const dir='shots/milestones';
try{
 mkdirSync(dir,{recursive:true});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 const sale=await p.evaluate(()=>{
  const g=window.__game,{city:c,weapons:w,player:P}=g;
  g.step(.75);
  const old=w.snapshot(),s=c.shops.locations.find(s=>s.id==='arms');
  c.progression.award('baths:rescue:c0',{xp:900,cash:1000});
  P.teleport(new g.THREE.Vector3(s.x,g.world.groundAt(s.x,s.z)+.1,s.z+s.dir*1.65),s.dir>0?0:Math.PI);
  P.pitch=-.13;g.step(.55);g.input.tap('interact');g.step(.05);
  const items=[...document.querySelectorAll('#wwShop section button')];
  return {initial:old.found.some(q=>q.id==='revolver'),state:g.state,price:c.progression.cash,index:items.findIndex(q=>q.textContent.includes('Revolver')),errors:g.errors}
 });
 console.log(sale);
 assert.equal(sale.initial,false);assert.equal(sale.state,'shopping');assert.ok(sale.index>=0);
 for(let i=0;i<sale.index;i++)await p.keyboard.press('ArrowDown');
 await p.keyboard.press('Enter');await p.keyboard.press('Enter');await p.keyboard.press('Escape');
 const {image,...r}=await p.evaluate(()=>{
  const g=window.__game,w=g.weapons,I=g.input,P=g.player;
  const draw=g.render;g.render=()=>{};
  P.godMode=true;g.ai.update=()=>{};P.yaw+=Math.PI;
  const tick=t=>g.step(t,1/60),tap=(key,t)=>{I.tap(key);tick(t)};
  const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=720;const ctx=sheet.getContext('2d');
  const pose=i=>{draw(1/60);ctx.drawImage(g.renderer.domElement,(i%2)*640,(i>>1)*360,640,360)};
  const events=[];
  for(const name of ['shot','weapon:shell','weapon:cylinder'])g.bus.on(name,e=>{if(e.id==='revolver'||e.weapon==='revolver')events.push(name)});
  tick(.85);
  if(w.holstered)tap('holster',.55);
  P.pitch=.08;tick(.3);
  const id=w.current.id;
  if(id!=='revolver')throw Error('Wrong weapon '+id);
  const ammo=()=>[w.current.mag,w.current.reserve];
  const start=ammo();
  pose(0);I.set('aim',true);tick(.6);pose(1);I.set('aim',false);tick(.4);
  P.pitch=.75;
  for(let i=0;i<6;i++)tap('fire',.48);
  const empty=ammo();
  P.pitch=.08;tap('reload',.5);pose(2);tick(.2);pose(3);
  const before=ammo();tick(.17);const inserted=ammo();
  P.pitch=.75;tap('fire',.53);const interrupted=ammo();
  tap('reload',4.1);const full=ammo();
  const saved=w.snapshot();
  const state=[g.state,P.alive,P.mode,P.handsBusy,g.input.enabled,w.slots.map(q=>q.id)];
  const switches=[];
  g.bus.on('weapon:switch',e=>switches.push(e.id));
  tap('slot1',.9);const other=w.current.id;
  tap('slot1',.9);const back=w.current.id;
  w.reset();w.restore(saved);tick(1);
  g.render=draw;
  return {state,switches,start,empty,before,inserted,interrupted,full,other,back,resume:[w.current.id,...ammo()],events,cash:g.city.progression.cash,errors:g.errors,image:sheet.toDataURL('image/jpeg',.92).split(',')[1]}
 });
 console.log(r);writeFileSync(dir+'/revolver.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(r.errors,[]);assert.equal(sale.price-r.cash,630);
 assert.deepEqual(r.start,[6,12]);assert.deepEqual(r.empty,[0,12]);assert.deepEqual(r.before,r.empty);
 assert.deepEqual(r.inserted,[1,11]);assert.deepEqual(r.interrupted,[0,11]);assert.deepEqual(r.full,[6,5]);
 assert.equal(r.events.filter(x=>x==='shot').length,7);
 assert.equal(r.events.filter(x=>x==='weapon:cylinder').length,2);
 assert.equal(r.events.filter(x=>x==='weapon:shell').length,7);
 assert.equal(r.other,'pistol');assert.equal(r.back,'revolver');assert.deepEqual(r.resume,['revolver',6,5])
}finally{await close()}
