// Footsteps, noise and visibility. Radii in metres are what the AI hears.
const clamp=(v,a,b)=>v<a?a:v>b?b:v,SURF={metal:1.35,wood:1.2,glass:1.4,water:1.5,brick:1,stone:1,plaster:1,dirt:.8,grass:.6,snow:.7};
export function createStealth(ctx,P,move){const{THREE,bus,physics}=ctx,p=new THREE.Vector3(),s=new THREE.Vector3();let dist=0,t=0,shade=1,pulse=0,foot=0,glow=-1;
 P.makeNoise=(radius,kind,pos=P.pos)=>{if(radius<=0)return;ctx.ai?.noise?.(pos.clone(),radius,kind);if(pos===P.pos)pulse=Math.max(pulse,clamp(radius/22,0,1))};
 return{reset(){dist=t=pulse=0;shade=1;P.noise=0;P.visibility=1;P.lit=-1;P.hidden=false},
 update(dt){const moving=P.mode==='walk'&&P.grounded&&!P.sliding&&P.speed>.4;
  if(moving){const stride=P.crouched?1.35:P.sprinting?2.55:1.75;dist+=P.speed*dt;P.bobPhase+=P.speed*dt/stride*Math.PI;
   if(dist>=stride){dist-=stride;foot^=1;const m=SURF[P.surface]??1,r=(P.crouched?(P.speed>1.6?2.2:1.2):P.sprinting?14:P.carrying?7:P.speed>3.4?6:3.2)*(P.carrying&&P.crouched?1.3:1)*m;bus.emit('player:step',{surface:P.surface,speed:P.speed,crouched:P.crouched,pos:P.pos,foot});P.makeNoise(r,'step')}}
  else if(P.grounded)dist=Math.min(dist,.6);
  pulse=Math.max(0,pulse-dt*1.6);P.noise=clamp(Math.max(pulse,moving?(P.crouched?.07:P.sprinting?.62:.26)*(P.carrying?1.9:1)*(P.speed/(P.crouched?2.2:P.sprinting?7.3:4.3)):0),0,1);
  t-=dt;if(t<=0){t=.12;P.inFoliage=false;for(const z of ctx.world.markers.hideZones||[])if(P.pos.x>z.min.x&&P.pos.x<z.max.x&&P.pos.z>z.min.z&&P.pos.z<z.max.z&&P.pos.y>z.min.y-1&&P.pos.y<z.max.y+.3){P.inFoliage=true;break}
   shade=1;const sun=(ctx.world.map==='sololaki'||ctx.world.MAP?.city)&&ctx.cine?.lights?.sun||ctx.world.sun;if(sun?.isDirectionalLight){s.copy(sun.position);if(sun.target)s.sub(sun.target.position);p.copy(P.pos);p.y+=1;if(s.lengthSq()>.1&&physics.raycast(p,s,120))shade=.82}
   glow=ctx.world.lightAt?ctx.world.lightAt(P.pos):-1;
   // On the open hillside the moon silhouettes the player. Streetlights and searchlights override the moon.
   if((ctx.world.map==='sololaki'||ctx.world.MAP?.city)&&glow>=0&&!ctx.city?.chapters?.inside&&!ctx.city?.guestbook?.blackoutAt?.(P.pos)){
    const day=ctx.world.MAP?.city?(ctx.city?.weather?.daylight??1):0;
    glow=Math.max(glow,shade<1?.04+.23*day:.20+.4*day)
   }
   P.lit=glow;if(glow>=0&&ctx.city?.compoundLights?.lightAt)glow=P.lit=Math.max(glow,ctx.city.compoundLights.lightAt(P.pos));if(glow>=0&&ctx.city?.towerSearchlights?.lightAt)glow=P.lit=Math.max(glow,ctx.city.towerSearchlights.lightAt(P.pos));if(glow>=0&&ctx.city?.flares?.lightAt)glow=P.lit=Math.max(glow,ctx.city.flares.lightAt(P.pos));if(glow>=0&&ctx.torch)glow=P.lit=Math.max(glow,ctx.torch.beamAt(P.pos))}
  const low=P.crouched||P.sliding,sp=P.speed;let v=low?.5:1;v*=.85+clamp(sp/7.3,0,1)*.35;v*=shade;
  if(P.inFoliage)v*=low?(sp<.3?.12:.25):.65;if(P.mode==='climb')v*=.8;if(P.lean)v*=.8;
  if(glow>=0){v*=.5+.5*Math.min(1,glow*1.6);if(ctx.world.MAP&&glow>.9)v=Math.max(v,P.inFoliage&&low?.35:.9);if(ctx.torch?.on)v=Math.max(v,.75)} // a dark place (ai/dark.js has the ranges); one's own torch gives one away
  P.visibility+=(clamp(v,.03,1)-P.visibility)*Math.min(1,dt*6);P.hidden=P.inFoliage&&low&&sp<2.4||P.mode==='lift'&&!!P.ski?.still}}}
