import {open} from './lib/open.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&survey=1&hold=1',tag:'lights',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,{player:P,input:I,city:c,world:w}=g;
  if(g.errors.length)return {errors:g.errors};
  const V=g.THREE.Vector3;
  const pic=()=>{g.render(.033);return g.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1]};
  g.step(.4);g.step(.04);if(!g.weapons.holstered)I.tap('holster');g.step(.6);
  c.weather.advance(22-c.weather.hour);
  c.progression.award('tools:utility',{});
  const lamps=w.uptown.streetLamps,points=c.grid.locations;
  const rows=[];
  for(const q of points){
   const l=lamps.find(([x,y,z])=>Math.hypot(x-q.x,z-q.z)<.4);
   const x=q.x+Math.sin(l.yaw)*1.65,z=q.z+Math.cos(l.yaw)*1.65;
   P.teleport(new V(x,w.groundAt(x,z)+.08,z),l.yaw);P.pitch=-.2;g.step(.5);
   rows.push([q.label,P.promptText])
  }
  const light=()=>w.lightAt(P.pos);
  const before=light(),on=pic();
  I.set('interact',true);g.step(2.05);I.set('interact',false);g.step(.5);
  const after=light(),off=pic(),dark=lamps.filter(l=>l.off).length;
  const snap=c.grid.snapshot();c.grid.restore([]);g.step(.3);const reset=light();
  c.grid.restore(snap);g.step(.3);const restored=light();
  c.weather.advance(.9);g.step(.3);
  return {rows,before,after,dark,reset,restored,end:light(),errors:g.errors,on,off}
 });
 const {on,off,...summary}=result;console.log(summary);
 if(on)for(const [id,data] of Object.entries({on,off}))writeFileSync('shots/milestones/grid-'+id+'.jpg',Buffer.from(data,'base64'));
 assert.deepEqual(result.errors,[]);assert.equal(result.rows.length,5);
 for(const [,s] of result.rows)assert.match(s,/street lights/i);
 assert.ok(result.dark>0&&result.before>result.after&&result.restored===result.after&&result.end>result.after)
}finally{await close()}
