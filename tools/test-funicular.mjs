// Stage on the approach path once, then walk up from the street. Player damage
// enabled. No other teleports. Ride up, disembark, board again and return.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import {writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'rail',args:['--ww-hidden','--mute-audio']});
try{
 p.on('pageerror',e=>console.error(e.message));
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const result=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,F=g.city.funicular,W=g.world,I=g.input,render=g.render;
  const {controls}=await import('/src/player/tests/ghost.js');
  const {look,walk,wait}=controls(g);
  const pics={},events=[],pts=[];
  const shot=id=>{render(0);pics[id]=g.renderer.domElement.toDataURL('image/jpeg',.85).split(',')[1]};
  const assert=(pass,message)=>{if(!pass)throw Error(message+' '+JSON.stringify({at:P.pos.toArray(),hp:P.health,mode:P.mode,prompt:P.promptText,errors:g.errors}))};
  g.render=()=>{};
  try{
   g.bus.on('funicular:arrive',e=>events.push(e.station));
   const [{x,z}]=F.locations;
   P.teleport(new g.THREE.Vector3(x,W.groundAt(x,z-10)+.1,z-10),Math.PI);
   wait(1);look(x,z,.08);wait(.3);shot('station');
   const rescues=P._.move.rescues.length;
   walk(x,z,.25);
   for(const i of [0,1]){
    const here=F.locations[i],to=F.locations[1-i];
    look(x,here.z+(i?-1.8:1.8),-.25);wait(.25);
    assert(P.promptText?.includes('ride to'),'Boarding prompt');
    I.set('interact',true);wait(.75);I.clear();wait(1.1);
    assert(F.active&&!g.canTravel()&&!g.city.save(),'Unsafe state');
    wait(6);
    if(i===0){look(P.pos.x+4,P.pos.z+2,-.14);wait(.2);shot('ride')}
    else shot('downhill');
    wait(9);
    assert(F.active&&P.mode==='scene'&&Math.abs(P.pos.z-to.z)<.15,'Arrival');
    I.tap('interact');wait(1.35);
    pts.push(P.pos.toArray());
    assert(!F.active&&P.grounded&&P.mode==='walk'&&Math.hypot(P.pos.x-x,P.pos.z-to.z)<.3,'Exit');
    assert(F.snapshot().swapped===!i,'Car direction');
   }
   walk(x,z-10,.5);assert(P.alive&&P._.move.rescues.length===rescues,'Rescue');
   return {pics,pts,events,hp:P.health,errors:g.errors}
  }finally{g.render=render}
 });
 for(const [id,b] of Object.entries(result.pics))writeFileSync(join(tmpdir(),'ww-funicular-'+id+'.jpg'),Buffer.from(b,'base64'));
 delete result.pics;
 console.log(result);
 assert.deepEqual(result.events,[1,0]);assert.deepEqual(result.errors,[]);
 assert.ok(result.pts[0][1]-result.pts[1][1]>15)
}finally{await close()}
