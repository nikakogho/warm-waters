import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1&survey=1',tag:'title',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:160000});
 const cash=await p.evaluate(()=>{
  const g=window.__game,c=g.city,s=c.shops.locations.find(q=>q.id==='car'),a=s.yaw??(s.dir>0?0:Math.PI);
  g.step(1);c.progression.award('test-title',{cash:900,xp:1600});
  g.vehicles.cars.find(v=>v.id==='liberty-saloon').health=208;
  g.player.teleport(new g.THREE.Vector3(s.x+1.65*Math.sin(a),g.world.groundAt(s.x,s.z)+.1,s.z+1.65*Math.cos(a)),a);
  g.player.pitch=-.13;g.step(.45);g.input.tap('interact');g.step(.05);
  return c.progression.cash
 });
 const buy=p.getByRole('button',{name:/Buy.*Liberty saloon/i});
 console.log(await buy.innerText({timeout:5000}));
 await buy.click({timeout:5000});await p.keyboard.press('Escape');
 const state=await p.evaluate(()=>{
  const g=window.__game;g.step(.2);
  return {cash:g.city.progression.cash,titles:JSON.parse(localStorage.getItem('ww.city.v1'))?.shops?.titles,car:g.vehicles.cars.filter(v=>v.id==='liberty-saloon').map(v=>v.health),errors:g.errors}
 });
 console.log(state);assert.equal(state.cash,cash-360);assert.deepEqual(state.car,[208]);assert.deepEqual(state.titles,['liberty-saloon']);assert.deepEqual(state.errors,[]);
}finally{await close()}
