// View the kerb in the same camera as play. No save, no debug overlays.
import {open} from './lib/open.mjs';
import {crossings,streetFixtures} from '../src/city/pavement.js';
import {makeSurvey} from '../src/city/ribbon.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {roads,distance}=makeSurvey(JSON.parse(fs.readFileSync('src/world/tbilisi-route.json')));
const spots=crossings(roads),bench=streetFixtures(roads,distance).find(a=>a.kind==='bench'&&a.s>1150);
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'pavement',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const {errors,image,lights}=await p.evaluate(({spots,bench})=>{
  const g=window.__game;
  const canvas=document.createElement('canvas'),view=g.renderer.domElement,w=650,h=Math.round(w*view.height/view.width);
  canvas.width=w*2;canvas.height=h*4;
  const c=canvas.getContext('2d');
  g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');
  g.step(.3);
  function shot(i,x,z,tx,tz,pitch){
   g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.02,z),Math.atan2(x-tx,z-tz));
   g.player.pitch=pitch;g.step(.7,1/60);g.cine.post.cut=true;g.render(1/60);
   c.drawImage(view,i%2*w,Math.floor(i/2)*h,w,h)
  }
  for(const [i,[s,t,o,n,pitch]] of [[1116,-10,11,4,-.04],[2170,-8,3,0,-.1],[604,-12,-11,-7,-.06],[1217,-7,14.75,14,.235],[576,-4,11,0,-.21]].entries()){
   const {x,z,dx,dz}=spots.find(a=>a.s===s);
   shot(i,x+dx*t-dz*o,z+dz*t+dx*o,x-dz*n,z+dx*n,pitch)
  }
  const {x,z,yaw}=bench;
  shot(5,x+Math.sin(yaw)*4,z+Math.cos(yaw)*4,x,z,-.2);
  g.city.weather.restore({time:23.5});
  for(const [i,s] of [1217,2170].entries()){
   const {x,z,dx,dz}=spots.find(a=>a.s===s);
   shot(i+6,x-7*dx-12*dz,z-7*dz+12*dx,x-14*dz,z+14*dx,.04)
  }
  return {image:canvas.toDataURL('image/jpeg',.91).split(',')[1],errors:g.errors,lights:g.world.uptown.streetLamps.length}
 },{spots,bench});
 console.log({errors,lights});
 fs.mkdirSync('shots/milestones',{recursive:true});
 fs.writeFileSync('shots/milestones/pavement.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(errors,[]);assert.ok(lights>100)
}finally{await close()}
