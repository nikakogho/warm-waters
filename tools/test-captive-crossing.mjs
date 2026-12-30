// node tools/gpu.mjs tools/test-captive-crossing.mjs --sim [--prolonged]
// Stage the player at the gate and then at blind run 2 frame 0046. Only
// guard updates/aggregate alert are staged. The captive, E, ADS, route,
// visibility, collision and combat freeze all use the running game.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const sim=process.argv.includes('--sim');
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1'+(sim?'&sim=1':''),tag:'captive-crossing',args:['--ww-hidden','--mute-audio']});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:300000});
 const result=await p.evaluate(prolonged=>{
  const g=window.__game,{player:p,ai,input,story,THREE:T}=g;
  if(g.state==='paused')g.setState('playing');
  ai.update=()=>{};input.fallback=true;g.settings.guide=false;
  // Sim only updates scene matrices. Weapon prewarm waits for a distinct
  // renderer frame, so tick that counter for the two missing warmup draws.
  for(let i=0;i<8;i++){
   if(g.simOnly&&i<2)g.renderer.info.render.frame++;
   g.step(1/30,1/30);
  }
  g.render=()=>g.camera.updateWorldMatrix(true,false);
  story.advance('scout');story.advance('descend');
  const c=story.civilians.find(c=>c.id==='c2');
  if(!g.world.uptown?.survey||c?.who!=='zaira'||c.state!=='held')throw Error('Expected held Zaira at survey c2');
  const path=[],prev=c.pos.clone(),events=[];
  let maxStep=0,frames=0;
  g.bus.on('captive:freed',({id})=>events.push(id));
  const step=(n=1)=>{
   for(let i=0;i<n;i++){
    g.step(1/30,1/30);frames++;
    const d=Math.hypot(c.pos.x-prev.x,c.pos.z-prev.z);
    maxStep=Math.max(maxStep,d);prev.copy(c.pos);
    if(d>.121||c.actor.root.position.distanceTo(c.pos)>.01)throw Error('Escape discontinuity '+JSON.stringify({frames,d,pos:c.pos}));
   }
  };
  const mark=label=>{
   path.push({label,frames,t:c.t,state:c.state,pos:c.pos.toArray(),player:p.pos.toArray(),ads:g.weapons.aiming,alert:ai.alert,
    weapon:g.weapons.current.id,held:input.down('aim'),busy:p.handsBusy,hidden:g.weapons.hidden,
    holstered:g.weapons.holstered,mode:p.mode,frame:g.renderer.info.render.frame,sim:g.simOnly});
  };
  const verify=(ok,msg)=>{if(!ok)throw Error(msg+' '+JSON.stringify({path,events,phase:story.phase,errors:g.errors}))};
  const door=c.pos.clone();door.x+=1.85;door.y+=.1;
  p.teleport(door,Math.PI/2);p.pitch=-.22;
  step(12);mark('gate');
  input.set('interact',true);step(59);input.set('interact',false);step();mark('E');
  verify(events.length===1&&events[0]==='c2'&&c.state==='freed'&&story.rescued.includes('c2'),'E rescue');
  p.teleport(new T.Vector3(-41.2,2.4,-16),3.13);p.pitch=0;
  if(g.weapons.holstered)input.tap('holster');
  step(24);
  while(c.t<8.8&&frames<420)step();
  mark('approach');
  verify(c.path?.length&&c.pos.z>-25&&c.pos.z<-18,'Expected actual approach');
  input.set('aim',true);
  for(let i=1;i<=3;i++){step(30);mark('ADS '+i+'s')}
  step(10);mark('hold');
  const lane=()=>{
   const eye=p.eye(),q=c.pos.clone();q.y+=1.2;
   const dir=g.camera.getWorldDirection(new T.Vector3()),x=q.x-eye.x,z=q.z-eye.z;
   return {ahead:x*dir.x+z*dir.z,side:x*dir.z-z*dir.x,visible:g.physics.lineOfSight(q,eye)&&!g.city.steam?.blocks?.(q,eye)};
  };
  const held=lane(),at=c.pos.clone();
  verify(g.weapons.aiming&&held.visible&&held.ahead<-.65&&held.ahead>-1.35&&Math.abs(held.side)<.65,'Expected Zaira behind aimed shoulder '+JSON.stringify(held));
  step(20);mark('wait');
  verify(c.pos.distanceTo(at)<.001,'Moved into the lane');
  if(prolonged){
   step(56);mark('sustained ADS');
   verify(g.weapons.aiming&&lane().ahead>.6&&c.pos.z-at.z>2,'Sustained ADS pinned Zaira');
  }else{
   ai.alert='combat';p.yaw=0;step(16);mark('hot');
   verify(c.pos.distanceTo(at)<.001&&g.weapons.aiming&&lane().ahead>.6,'Combat failed to freeze after turn');
   ai.alert='calm';step(14);mark('turned');
   verify(c.pos.z-at.z>.8&&g.weapons.aiming,'Did not resume after turn');
  }
  input.set('aim',false);
  for(let n=0;n<1100&&c.state==='freed';n++)step();
  mark('extraction');
  verify(c.state==='safe'&&!c.wounded&&events.length===1,'Expected one unharmed arrival');
  return {held,path,maxStep,events,errors:g.errors};
 },process.argv.includes('--prolonged'));
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
}finally{await close()}
