// node tools/gpu.mjs tools/test-roof-ladders.mjs
// Append --sample for two street and two roof transfers from layout 15.
// Every ladder added after the first two buildings: up with W, down with S, by the normal prompt and keys.
// Enemy decisions are off. The player is placed near each foot and at each viewpoint, never on a ladder.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const sample=process.argv.includes('--sample')?['off-9508','off-5862','off-61059','off-53816']:null;
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'roof-ladders',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(async sample=>{
  const g=window.__game,P=g.player,I=g.input;
  if(g.errors.length)throw Error(g.errors.join());
  const {controls}=await import('/src/player/tests/ghost.js');
  const {inside}=await import('/src/world/geo.js');
  const {wait,walk,look}=controls(g,1/60),render=g.render,V=(...a)=>new g.THREE.Vector3(...a);
  g.step(.4);g.ai.update=()=>{};g.render=()=>{};
  if(!g.weapons.holstered)I.tap('holster');wait(.6);
  const u=g.world.uptown,shots={},checks=[],failed=[],views=[],rescue=P._.move.rescues.length,hp=P.health;
  const ladders=g.world.markers.climbs.filter(c=>c.roofSite&&(!sample||sample.includes(c.roofSite))&&!['prison','barracks'].includes(c.roofSite));
  async function capture(id,to){
   const d=to.clone().sub(P.eye());P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));wait(.35);
   for(let i=0;i<14;i++){render(.016);await new Promise(r=>setTimeout(r,60))}
   render(.016);   // the picture has to be read in the same task as the last frame
   views.push([id,P.pos.toArray().map(v=>+v.toFixed(1)),+d.length().toFixed(0)]);
   shots[id]=g.renderer.domElement.toDataURL('image/jpeg',.86).split(',')[1]
  }
  const put=at=>{P.teleport(at,0);wait(.7);if(Math.hypot(P.pos.x-at.x,P.pos.z-at.z)>.6||Math.abs(P.pos.y-at.y)>1)failed.push('viewpoint moved '+P.pos.toArray()+' from '+at.toArray())};
  function climb(k,up){
   wait(.6);
   const prompt=P.promptText,key=up?'forward':'back',dest=up?k.top:k.bottom,t=g.time;
   I.tap('interact');wait(.16);
   if(P.mode!=='climb')throw Error('no climb '+k.roofSite+' "'+prompt+'" '+P.pos.toArray());
   I.set(key,true);wait(14,()=>P.mode!=='climb');I.set(key,false);wait(.55);
   if(P.mode!=='walk'||!P.grounded||P.pos.distanceTo(dest)>.2)throw Error('landing '+P.pos.toArray()+' expected '+dest.toArray());
   checks.push([k.roofSite,key,prompt,+(g.time-t).toFixed(1)])
  }
  // out metres from the wall, side metres along it, standing on whatever the foot stands on
  const beside=(k,out,side,roof)=>{const q=V(k.bottom.x+k.normal.x*out+k.normal.z*side,k.bottom.y,k.bottom.z+k.normal.z*out-k.normal.x*side);if(!roof)q.y=u.ground(q.x,q.z);q.y+=.05;return q};
  for(const k of ladders){
   const id=k.roofSite,onRoof=u.footprintsSurvey.some(q=>inside(q[3],k.bottom.x,k.bottom.z));
   try{
    // the farthest clear spot that sees the foot and the middle of the ladder
    const mid=k.hold.clone().setY((k.bottom.y+k.top.y)/2),low=k.hold.clone().setY(k.bottom.y+1);
    const spot=(onRoof?[4,3,2.2,1.6]:[9,7,5,3.5]).flatMap(o=>[-.5,.5,-.2,.2].map(s=>beside(k,o,o*s,onRoof))).find(q=>{
     if(!Number.isFinite(q.y)||!onRoof&&u.footprintsSurvey.some(f=>inside(f[3],q.x,q.z)))return false;
     const eye=q.clone().setY(q.y+1.65),h=g.physics.raycast(eye,V(0,-1,0),2.2);
     if(!h||Math.abs(h.point.y-q.y)>.25)return false;
     return [mid,low].every(t=>{const d=t.clone().sub(eye),l=d.length();return !g.physics.raycast(eye,d.normalize(),l-.1)})});
    if(!spot)failed.push('no view of '+id);
    else{put(spot);await capture(id+'-foot',k.bottom.clone().setY(k.bottom.y+Math.min(mid.y-k.bottom.y,spot.distanceTo(k.bottom)*.7)))}
    put(beside(k,2,0,onRoof));walk(k.bottom.x,k.bottom.z);
    climb(k,true);
    const back=k.top.clone().addScaledVector(k.normal,['off-1326','off-53827'].includes(id)?-1:-2.2);
    walk(back.x,back.z);await capture(id+'-top',k.top.clone().addScaledVector(k.normal,1).setY(k.top.y+.5));
    walk(k.top.x,k.top.z);climb(k,false)
   }catch(e){failed.push(id+': '+e.message)}
  }
  // From the parapet toward the army place each of the two roofs overlooks
  const base=u.bases.find(b=>b.id==='rustaveli'),nearest=(poly,x,z)=>{
   let best=[1e9];for(let i=0;i<poly.length;i++){const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length],l=(c-a)**2+(d-b)**2;
    const t=Math.max(.02,Math.min(.98,((x-a)*(c-a)+(z-b)*(d-b))/l)),X=a+(c-a)*t,Z=b+(d-b)*t,q=Math.hypot(X-x,Z-z),s=Math.sqrt(l);
    if(q<best[0])best=[q,X-(b-d)/s*.8,Z-(c-a)/s*.8]}return best};
  const spots=[['rustaveli',12415,'base',base.x??base.pos?.x,base.z??base.pos?.z],['rustaveli',12415,'picket',-891,-866],['vera',29047,'mast',-1777,-1848]];
  if(!sample)for(const [id,seed,name,x,z] of spots){
   const k=ladders.find(c=>c.roofSite===id),[,X,Z]=nearest(u.footprintsSurvey.find(q=>q[0]===seed)[3],x,z);
   put(V(X,k.top.y+.05,Z));await capture(id+'-view-'+name,V(x,(u.ground(x,z)??k.bottom.y)+3,z))
  }
  return {shots,ladders:ladders.length,checks,views,failed,hurt:hp-P.health,rescues:P._.move.rescues.length-rescue,errors:g.errors}
 },sample);
 mkdirSync('shots/milestones',{recursive:true});
 for(const [id,image] of Object.entries(result.shots))writeFileSync('shots/milestones/ladder-'+id+'.jpg',Buffer.from(image,'base64'));
 delete result.shots;console.log(JSON.stringify(result,null,1));
 assert.deepEqual(result.failed,[]);assert.deepEqual(result.errors,[]);
 const expected=sample?.length??47;
 assert.equal(result.ladders,expected);assert.equal(result.checks.length,expected*2);assert.equal(result.hurt,0);assert.equal(result.rescues,0)
}finally{await close()}
