// node --no-warnings tools/mast-pressure.mjs [seeds=4]
// Real summit mesh, AI, hearing, stealth and patrol paths. Interpolate player
// waypoints at 30 Hz, with approximate flight/ladder timings and fixed lighting.
// This measures exposure rather than motor traversal or a victory probability.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {DIFFICULTY} from '../src/core/difficulty.js';
import {installMastGuards} from '../src/city/mast-guards.js';
import {installOccupation} from '../src/city/occupation.js';
import {createStealth} from '../src/player/stealth.js';
import {summitFixture} from './lib/mast-nav.mjs';

const {scene,nav,ph,mast,navAreas}=await summitFixture();
const origin=mast.at(0,0);
const local=v=>v.clone().sub(origin).toArray().map(n=>+n.toFixed(1));
const gradient=()=>({addColorStop(){}});
globalThis.document={getElementById(){},createElement:()=>({getContext:()=>({
 createRadialGradient:gradient,createLinearGradient:gradient,fillRect(){}
})})};

function trial(route,seed,night,forceYield=false){
 const delay=seed*1.5%17,dt=1/30;
 Math.random=()=>((seed=1664525*seed+1013904223>>>0)/2**32);
 const p={speed:0,alive:false,mode:'walk',grounded:true,pos:mast.at(...route[0]),vel:new THREE.Vector3(),
  tagged:[],eye(){return this.pos.clone().setY(this.pos.y+(this.crouched?1.07:1.65))}};
 const g={stats:{},ui:{},player:p,THREE,scene,nav,physics:ph,bus:new Bus(),
  actors:{spawn:()=>({rig:{},setWeaponVisible(){},root:new THREE.Group(),play(){},setMove(){}})},
  difficulty:DIFFICULTY.rebel,story:{roaming:true},mission:{id:'stairs'},weapons:{holstered:true},
  world:{groundAt:mast.ground,MAP:{city:true},lightAt:()=>night?.2:-1,markers:{},navAreas,uptown:{mast,survey:true}},
  city:{weather:{daylight:night?0:1}},state:'playing'};
 g.bus.onError=e=>{throw e};
 const ai=g.ai=create(g);ai.init();ai.reset();
 const guards=installMastGuards(g);g.city.chapters={mast:{guards}};
 const occ=g.city.occupation=installOccupation(g),stealth=createStealth(g,p,{});
 stealth.reset();
 let seen;
 g.bus.on('ai:sighting',({enemyId})=>{seen??={enemyId,at:local(p.pos)}});
 function advance(){
  guards.update(dt,true,false);stealth.update(dt);ai.update(dt);occ.update(dt)
 }
 // Vary initial patrol phase while no player is in view.
 for(let t=0;t<1.2+delay;t+=dt)advance();
 p.alive=true;
 assert.ok(ai.enemies.length>0,'missing guards');
 for(const [x,z,h=0,v=2.1,mode='crouch',hold=0] of route.slice(1)){
  const at=mast.at(x,z,h),start=p.pos.clone(),frames=Math.ceil((hold||at.distanceTo(start)/v)/dt);
  p.crouched=mode==='crouch';p.mode=p.crouched?'walk':mode;p.grounded=p.mode==='walk';
  p.speed=hold?0:v;p.vel.subVectors(at,start).normalize().multiplyScalar(p.speed);
  for(let j=1;j<=frames;j++){
   p.pos.lerpVectors(start,at,j/frames);
   if(mode==='climb'&&j%5===0)p.makeNoise(3,'step');
   advance();
   assert.ok(Number.isFinite(p.visibility));
   if(!seen)continue;
   if(!forceYield)return seen.enemyId;
   // Isolate alert recovery from combat. Force surrender before a call
   // completes, including the heavy who normally cannot be intimidated.
   for(const e of ai.enemies)ai.debug.yields.yield(e);
   for(let k=1;k<=90;k++){
    advance();
    if(!occ.wanted&&ai.alert==='calm')return {...seen,calmSeconds:k*dt,spared:g.stats.spared}
   }
   assert.fail('Alert stuck after all sentries gave up')
  }
 }
 return ai.alert
}

function follow(points){
 const route=[points[0]];
 for(let i=1;i<points.length;i++){
  const path=nav.path(mast.at(...points[i-1]),mast.at(...points[i]));
  for(const point of path.slice(1)){
   const [x,,z]=local(point);
   route.push([x,z])
  }
 }
 return route
}
const climb=[[3,9.75,23,3.3,'climb'],[7,7,23],[7,-3,23],[8.6,-3,23],[8.6,-3,46,3.3,'climb'],
 [6,-6,46],[-6,-6,46],[-7.6,-3,46],[-7.6,-3,70,3.3,'climb'],[-5.8,-.5,70],[-5.8,-.5,70,2,'walk',1.4]];
const wheel=[-316,26,0,0,'crouch',1.2];
const center=[[-227,18],[-243,16],[-266,18],[-282,20],[-300,23],[-315,25.5],wheel];
const south=[...follow([[-227,18],[-234,55],[-338,55],[-338,24],[-316,26]]),wheel];
const flank=[...follow([[65,89],[52,88],[-35,74],[-33,25],[-16,15],[-3,15],[3,9.75]]),...climb];
const runs={
 ladder:[[3,9.75],[3,9.75,0,2,'walk',1.4],...climb],
 cableLanding:[[-194,16,10],[-227,18,0,24,'zip'],[-227,18,0,0,'walk',1]],
 chuteLanding:[[-177,12,9],[-195,12,0,6,'parachute'],[-195,12,0,0,'walk',1]],
 center,south,
 cableRoute:[...flank,[-6.5,3,70],[-227,18,0,18,'zip'],[-227,18,0,0,'walk',1],...south.slice(1)],
 glideRoute:[...flank,[-6.1,.75,70],[-100,6,35,24,'flight'],[-195,12,0,8,'parachute'],[-195,12,0,0,'walk',1],...south]
};
const n=Number(process.argv[2]??4);
assert.ok(Number.isInteger(n)&&n>=1);
for(const night of [false,true])for(const [name,route] of Object.entries(runs)){
 const counts={};
 for(let seed=1;seed<=n;seed++){
  const result=trial(route,seed,night);
  counts[result]=(counts[result]||0)+1
 }
 console.log(night?'night':'day',name,counts)
}
const recovery=trial(center,1,false,true);
assert.equal(recovery.spared,6);
console.log('Forced fair surrender',recovery);
