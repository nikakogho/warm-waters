// Native fixture uses the live post and controlled truck trajectory,
// stepping the actual player motor, stride and hearing without advancing
// the other AI. Only the masking function changes between runs.
export async function movingEngine(){
 const g=window.__game,e=window.__screenGuard,truck=window.__screenTruck;
 const {city:c,player:p,input:i}=g,cover=c.motorCover,A=g.ai.debug;
 if(!cover||!e?.streetPost||!truck||!A.enemies.includes(e))return {pass:false,error:'missing live street setup'};
 g.bus.emit('city:patrol',{count:1,pos:e.pos.clone()});
 const wanted=c.occupation.wanted;
 const dir=truck.dir.clone().setY(0).normalize(),anchor=truck.mesh.position.clone(),start=e.pos.clone().addScaledVector(dir,-12.9);
 const initial=anchor.addScaledVector(dir,e.pos.clone().sub(anchor).dot(dir)-9);
 start.y=g.world.groundAt(start.x,start.z)+.05;
 const yaw=Math.atan2(-dir.x,-dir.z),orig=cover.masks;
 Object.assign(truck,{speed:6.5,stop:0});
 truck.mesh.position.copy(initial);
 p.teleport(start,yaw);
 g.audio.wake?.();
 await new Promise(r=>setTimeout(r,80));
 for(let n=0;n<12;n++)cover.update(.035);
 const source=cover.engines.find(o=>o.source===truck),ac=g.audio.mixer?.ac;
 let peak=0;
 if(source?.voice&&ac?.state==='running'){
  const meter=ac.createAnalyser();meter.fftSize=1024;
  source.voice.out.connect(meter);
  await new Promise(r=>setTimeout(r,240));
  const samples=new Float32Array(1024);meter.getFloatTimeDomainData(samples);
  for(const n of samples)peak=Math.max(peak,Math.abs(n));
  source.voice.out.disconnect(meter)
 }
 const run=masked=>{
  p.teleport(start,yaw);p.pitch=0;i.clear();p._.stealth.reset();
  p._.move.update(1/30);
  e.yaw=yaw;e.awareness=0;e.heard=null;
  const shots=[],dt=1/30,pre=e.awareness;
  const stop=g.bus.on('player:step',()=>shots.push({d:+p.pos.distanceTo(e.pos).toFixed(2),surface:p.surface,
   sprint:p.sprinting,covered:orig(e,p.pos),line:g.physics.lineOfSight(p.eye(),e.eye)}));
  cover.masks=masked?orig:()=>false;
  i.set('forward',true);i.set('sprint',true);
  for(let n=0;n<45&&shots.length<3;n++){
   A.t+=dt;truck.mesh.position.copy(initial).addScaledVector(dir,truck.speed*n*dt);
   cover.update(dt);p._.move.update(dt);p._.stealth.update(dt)
  }
  i.clear();stop();cover.masks=orig;
  return {steps:shots,pre,awareness:e.awareness,heard:e.heard,noise:p.noise,travel:p.pos.distanceTo(start)}
 };
 const screen=run(true),ordinary=run(false);
 return {pass:!!(wanted&&peak>0&&ordinary.heard==='step'&&ordinary.awareness>.3&&!screen.heard&&screen.awareness<.3&&
  screen.steps.length===3&&screen.steps.every(q=>q.covered&&q.sprint&&q.line)&&
  screen.noise===ordinary.noise&&Math.abs(screen.travel-ordinary.travel)<.1),
  wanted,peak,audio:ac?.state,vehicle:source?.id,speed:truck.speed,screen,ordinary}
}
