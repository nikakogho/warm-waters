const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lag=(v,to,k,dt)=>to+(v-to)*Math.exp(-k*dt);

// Only a departure interaction can launch a flight. Normal jumps and falls
// never acquire a chute. Flight uses the same solid capsule as locomotion.
export function createFlight(g,p){
 const m=p._.move.motor,input=g.input;
 let phase='',time=0,heading=0,speed=0,sink=0,bank=0,opening=0,altitude=0,wind,bound,deployY,signal=false;
 const send=phase=>g.bus.emit('player:flight',{phase,pos:p.pos});
 function stop(){
  if(!phase)return;
  phase='';bound=null;opening=altitude=bank=0;wind?.stop?.(.18);wind=null;
  if(p.mode==='flight')p.mode='walk'
 }
 const api={
  get active(){return !!phase},
  get chute(){return phase==='chute'},
  get inflation(){return opening},
  get heading(){return heading},
  get bank(){return bank},
  get altitude(){return altitude},
  get hint(){
   const h=Number.isFinite(altitude)?' · '+Math.max(0,Math.round(altitude))+' m':'';
   if(time<.5)return 'Push off · Look towards the landing';
   if(api.chute)return (opening<1?'Opening…':'A/D turn · W glide · S brake')+h;
   return (signal?'[Space] OPEN PARACHUTE':'A/D turn · W dive · Wait for the signal')+h
  },
  reset:stop,mastRoute:null,
  launch(yaw,route={}){
   const mast=g.mission?.id==='mast'&&g.story.stage?.id==='out'&&p.pos.y>68&&p.pos.x< -4;
   const balcony=route===api.mastRoute&&route.enabled();
   const roam=p.pos.y>300&&g.world.uptown?.survey&&g.story?.roaming&&!g.city?.chapters?.running&&!g.city?.chapters?.inside&&!g.metro?.active;
   if(!Number.isFinite(yaw)||!(mast||roam||balcony)||g.state!=='playing'||!p.alive||p.handsBusy||!p.grounded||p.mode!=='walk'||p.sliding||!m.fits(p.pos,3.34))return false;
   g.input.clear?.();p._.move.setCrouch(false);p.sprinting=p.grounded=m.grounded=m.over=false;
   p.mode='flight';p.yaw=heading=yaw;p.pitch=-.3;p.stepOffset=p.speed=0;
   p.vel.set(0,8,0);p.setHands();
   bound=balcony?route.bound:null;signal=false;deployY=route.deployY;phase='launch';time=opening=speed=bank=altitude=0;sink=-8;
   wind=g.audio?.play?.('wind',{volume:.64,fade:.5});send('launch');return true
  },
  update(dt){
   if(!phase||g.state!=='playing'||dt<=0)return;
   const axis=input.axis();
   if(phase==='suit'&&input.pressed('jump')){
    phase='chute';g.audio?.play?.('flag_cloth',{volume:1.1})?.stop?.(.85);
    g.cine?.shake?.(.22,.33);send('chute')
   }
   const steps=Math.ceil(dt*60);
   for(let i=0;i<steps&&phase;i++)step(dt/steps,axis);
   if(!phase)return;
   const h=m.down(p.pos.x,p.pos.y+.2,p.pos.z,500);
   altitude=h?Math.max(0,p.pos.y-h.point.y):Infinity;
   // Give the player a single cue at the agreed release window. The
   // surveyed terrain has voids, so use the route datum for the signal.
   if(!signal&&phase==='suit'&&time>.55&&(Number.isFinite(deployY)?p.pos.y<=deployY:altitude<=42)){
    signal=true;g.audio?.play?.('ui_confirm',{volume:.84})
   }
   const look=clamp(Math.atan2(Math.sin(p.yaw-heading),Math.cos(p.yaw-heading)),-1.35,1.35);
   p.yaw=heading+look
  }
 };
 function step(dt,axis){
  const b=g.world.bounds;
  time+=dt;
  // Jump over the rail before taking air. The launch deck is 70 m high.
  if(phase==='launch'){
   sink+=19*dt;
   if(time>=.23){speed=12;phase='suit'}
  }else{
   const dive=Math.max(0,axis.y),brake=Math.max(0,-axis.y);
   if(api.chute)opening=Math.min(1,opening+dt/.86);
   const lift=opening*opening*(3-2*opening);
   bank=lag(bank,-axis.x,4,dt);
   const turn=bank*dt*(.7+.46*lift);
   heading+=turn;p.yaw+=turn;
   // Banking trades lift for turn rate. Inflation adds drag over time,
   // so pulling the handle just before impact cannot arrest the descent.
   const trim=(22.5+8*dive-5*brake)*(1-lift)+(5+3*dive-3.9*brake)*lift;
   const fall=(6.65+7*dive-.95*brake)*(1-lift)+(3.55+.8*dive-1.05*brake)*lift;
   speed=lag(speed,trim,1.25+3.8*lift,dt);
   sink=lag(sink,fall+bank*bank*(2.6-lift),2.7+2.6*lift,dt)
  }
  p.speed=speed;
  p.vel.set(-Math.sin(heading)*speed,-sink,-Math.cos(heading)*speed);
  bound?.(p.pos,p.vel);
  m.move(p.pos,p.vel,p.height,dt,true);
  const edge=p.pos.x<b.min.x+1.2||p.pos.x>b.max.x-1.2||p.pos.z<b.min.z+1.2||p.pos.z>b.max.z-1.2;
  if(edge){
   p.pos.x=clamp(p.pos.x,b.min.x+1.2,b.max.x-1.2);
   p.pos.z=clamp(p.pos.z,b.min.z+1.2,b.max.z-1.2);
  }
  if((m.hitWall||edge)&&opening>.8&&!m.grounded&&p.pos.y>b.min.y-2){
   speed=0;return
  }
  if(!m.grounded&&!m.hitWall&&!edge&&p.pos.y>b.min.y-2)return;
  const crash=!m.grounded||opening<.72||speed>10||sink>8;
  const impact=Math.hypot(speed,sink);
  stop();p.grounded=m.grounded;p.surface=m.s.surface;p.vel.set(0,0,0);p.speed=0;
  p.landDip=clamp(impact/12,.16,1);p.setHands();p.makeNoise(crash?22:10,'land');
  send(crash?'crash':'land');g.bus.emit('player:land',{pos:p.pos,speed:impact,surface:p.surface});
  if(crash)p.damage(1000,{type:'fall',from:p.pos.clone()})
 }
 return api
}
