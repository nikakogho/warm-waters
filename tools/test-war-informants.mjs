// The neighbour with the phone: he calls when he sees a gun, stops when he is spoken to alone, and the map shows what is left.
// node tools/gpu.mjs tools/test-war-informants.mjs      Pictures: shots/war/informant-*.jpg, map-*.jpg
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
fs.mkdirSync('shots/war',{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'wari',args:['--ww-hidden','--mute-audio']});
try{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const r=await p.evaluate(async()=>{const g=__game,P=g.player,W=g.city.war,F=g.city.warInformants,V=(...a)=>new g.THREE.Vector3(...a),o={list:[],pics:{}},I=g.input;
  const real=g.render,step=(t,d=1/30)=>{g.render=()=>{};g.step(t,d);g.render=real};
  const snap=n=>{for(let i=0;i<4;i++)g.step(1/60,1/60);o.pics[n]=g.renderer.domElement.toDataURL('image/jpeg',.8).split(',')[1]};
  for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);step(.65);g.story.hush();P.godMode=true;step(1);if(!g.weapons.holstered)I.tap('holster');step(1);
  g.city.weather.advance((13-g.city.weather.hour+24)%24);
  const clear=()=>{for(const e of [...g.ai.enemies])if(e.streetPost&&e.pos.distanceTo(P.pos)<45){e.pos.x+=400;e.eye.x+=400}};
  for(const q of F.list){const k=q.spots[0];const [x,z]=g.world.uptown.along(q.line,k.s-52,q.off);P.teleport(V(x,g.world.groundAt(x,z)+.05,z));P.yaw=Math.atan2(-(k.x-x),-(k.z-z));P.pitch=0;step(1.4);
   const e={id:q.id,there:!!q.actor,place:q.place&&q.spots.findIndex(s=>s.s===q.place.s)};o.list.push(e);if(!q.actor)continue;
   const a=q.actor.root.position,f=V(a.x+Math.sin(q.place.yaw)*-1.6,a.y+.05,a.z+Math.cos(q.place.yaw)*-1.6);e.street=g.world.uptown.distance(a.x,a.z);
   const n=V(2*0+a.x-Math.sin(q.place.yaw)*3,a.y+.05,a.z-Math.cos(q.place.yaw)*3);P.teleport(n);P.yaw=Math.atan2(-(a.x-n.x),-(a.z-n.z));P.pitch=-.06;step(.3);snap('informant-'+q.id);
   if(q.i===0){// with a gun in his hands: a call
    clear();I.tap('holster');step(1.2);o.drawn=g.weapons.holstered;let t=0;for(;t<9&&!g.city.occupation.wanted;t+=.2){step(.2);clear()}o.call=[+t.toFixed(1),g.city.occupation.wanted,W.known(q.id)];I.tap('holster');step(1);g.city.occupation.restore(null)}
   P.teleport(V(a.x-Math.sin(q.place.yaw)*1.5,a.y+.05,a.z-Math.cos(q.place.yaw)*1.5));P.yaw=Math.atan2(-(a.x-P.pos.x),-(a.z-P.pos.z));P.pitch=0;const cash=g.city.progression.cash;
   g.city.progression.award('test-'+q.i,{cash:100});clear();step(.3);e.prompt=P.promptText;I.set('interact',true);for(let i=0;i<10;i++){clear();step(.1)}I.set('interact',false);for(let i=0;i<92;i++){clear();step(.1)}
   e.done=W.done(q.id);e.paid=g.city.progression.cash-cash;e.known=W.list(q.district).every(t=>W.known(t.id));step(3);e.walks=q.actor?+q.actor.root.position.distanceTo(q.place.pos).toFixed(1):'gone'}
  o.map=(await import('./src/ui/operations-map.js')).operations(g.city).map(q=>[q.label,q.status]);
  const main=g.world.uptown.roads[0],[x,z]=g.world.uptown.along(main,700,5);P.teleport(V(x,g.world.groundAt(x,z)+.05,z));step(1);o.errors=g.errors;return o});
 for(const [n,d] of Object.entries(r.pics))fs.writeFileSync('shots/war/'+n+'.jpg',Buffer.from(d,'base64'));delete r.pics;console.log(JSON.stringify(r,null,1));
 await p.evaluate(()=>{const g=__game;g.input.tap('map');for(let i=0;i<4;i++)g.step(.1)});await p.waitForTimeout(500);
 await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight');await p.evaluate(()=>{for(let i=0;i<4;i++)__game.step(.1)});await p.waitForTimeout(300);await p.screenshot({path:'shots/war/map-district.jpg',type:'jpeg',quality:85});
 await p.keyboard.press('KeyO');await p.evaluate(()=>{for(let i=0;i<4;i++)__game.step(.1)});await p.waitForTimeout(300);await p.screenshot({path:'shots/war/map-targets.jpg',type:'jpeg',quality:85});
 assert.deepEqual(r.errors,[]);assert.ok(r.list.every(e=>e.there&&e.done&&e.known),'all');assert.deepEqual(r.call.slice(1),[true,true])
}finally{await close()}
