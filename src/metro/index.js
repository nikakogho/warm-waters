// The travel simulation owns the camera and inputs only while on the platform
// or train. Keep the outdoor mission intact until a transfer is confirmed.
import * as T from 'three';
import {portals,pointAt} from './entrances.js';
import {sign,doorSign,railway} from './railway.js';
import {stairY} from './commuters.js';
import {missionOf} from '../missions/index.js';

const line=[
 {id:'stairs',en:'Liberty Square',ka:'თავისუფლების მოედანი',at:[-461,-130],angle:-2.13},
 {id:'rustaveli',en:'Rustaveli',ka:'რუსთაველი',at:[-152.6,-114.2],angle:1.02}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fade=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const mix=(a,b,x)=>a+(b-a)*x;
const blank=()=>{};
function pointTo(yaw,dx,dz){
 const lateral=Math.cos(yaw)*dx-Math.sin(yaw)*dz;
 const ahead=-Math.sin(yaw)*dx-Math.cos(yaw)*dz;
 return Math.abs(ahead)>Math.abs(lateral)?(ahead>0?'↑':'↓'):(lateral>0?'→':'←')
}

function traction(m){
 if(!m?.ac)return {sound:blank,stop:blank};
 const a=m.ac,noise=a.createBufferSource(),buffer=a.createBuffer(1,a.sampleRate*2,a.sampleRate);
 const samples=buffer.getChannelData(0);let seed=0x3827;
 for(let i=0;i<samples.length;i++){seed=(1664525*seed+1013904223)>>>0;samples[i]=seed/2147483648-1}
 noise.buffer=buffer;noise.loop=true;
 const rumble=a.createBiquadFilter(),air=a.createBiquadFilter(),motor=a.createOscillator();
 motor.type='triangle';air.type='bandpass';air.frequency.value=2500;air.Q.value=.6;
 const level=()=>{const g=a.createGain();g.gain.value=0;g.connect(m.sfx);return g};
 const r=level(),h=level(),v=level();noise.connect(rumble).connect(r);noise.connect(air).connect(h);motor.connect(v);
 noise.start();motor.start();
 let prev='';
 return {
  sound(speed,hiss,paused){
   const key=Math.round(speed*40)+'/'+Math.round(hiss*18)+'/'+paused;if(prev===key)return;prev=key;
   const set=(param,n)=>param.setTargetAtTime(n,a.currentTime,.07);
   set(rumble.frequency,175+speed*260);set(motor.frequency,44+speed*167);
   set(r.gain,paused?0:.08+speed*.5);set(v.gain,paused?0:.006+speed*.029);set(h.gain,paused?0:.12*hiss);
  },
  stop(){noise.stop();motor.stop();for(const g of [r,h,v])g.disconnect()}
 };
}
function display(from,to){
 const el=document.createElement('div');
 el.style.cssText='position:fixed;inset:0;z-index:9;pointer-events:none;font:600 1rem var(--font);color:#fff7e5;background:linear-gradient(180deg,#07111780,transparent 22%,transparent 69%,#06151bcc)';
 const label=document.createElement('div'),route=document.createElement('div'),help=document.createElement('div');
 label.style.cssText='position:absolute;top:5vh;left:4vw;background:#102631ea;border-left:.45rem solid #e4553c;padding:.77rem 1.2rem;font-size:.77rem;letter-spacing:.16rem;color:#ffbd8d';
 label.textContent='M1   /   თბილისის მეტრო';
 route.style.cssText='font-size:1.15rem;letter-spacing:normal;color:#fff6db;margin-top:.24rem';route.textContent=from.en+'   →   '+to.en;label.append(route);
 help.style.cssText='position:absolute;bottom:7vh;left:50%;transform:translateX(-50%);width:max-content;max-width:92vw;background:#102631ee;text-align:center;padding:.75rem 1.15rem;line-height:1.7;white-space:pre-line';
 el.append(label,help);document.body.append(el);
 return {el,show(t){if(help.textContent!==t)help.textContent=t}};
}

export function installMetro(ctx){
 const city=!!ctx.world.MAP?.city;
 const a=city?0:line.findIndex(s=>s.id===ctx.mission.id);
 if(a<0||!ctx.player.addInteractable||!ctx.world.groundAt||!missionOf(line[1-a].id)||!ctx.world.isReal)return;
 if(city&&!ctx.world.uptown)return;
 const {input:I,player:P,renderer:R}=ctx;
 // Each surveyed door has a street-facing normal. Compact stops face east.
 const stops=line.map((s,i)=>{
  const door=city&&ctx.world.uptown.survey?portals[i]:null;
  // The compact parliament post at -407 and its relief at -382 have
  // a 10 m no-travel radius. Keep both the sign and exit between them.
  const [sx,sz]=door?pointAt(door,.55):city?[-312,i?-394:-321]:s.at;
  const pos=new T.Vector3(sx,city||i===a?ctx.world.groundAt(sx,sz):0,sz);
  if(door)doorSign(ctx.scene,door,ctx.world.groundAt(door.x,door.z),s);
  else if(city||i===a){
   const marker=new T.Group();
   marker.position.copy(pos);marker.rotation.y=city?Math.PI/2:s.angle;sign(marker,s);ctx.scene.add(marker);
  }
  return {...s,pos,door};
 });
 let from=stops[a],to=stops[1-a];
 const cam=new T.PerspectiveCamera(71,1,.035,120);cam.rotation.order='YXZ';
 const root=document.getElementById('ui');
 // Keep both striped jambs visible until the player commits to the crossing.
 const landing=18.25;
 let side=0,opening=0,exitCool=0,blockCool=0;
 let stage='',t=0,rail,ui,sound,x,z,yaw,pitch,startX,startZ,startYaw;
 function go(next){stage=next;t=0;ctx.bus.emit('metro:phase',{stage,from:from.id,to:to.id})}
 function leave(viaStairs=false){
  if(!stage)return;
  rail?.releaseFittings?.();
  if(viaStairs&&from?.door&&P?.teleport){
   const [sx,sz]=pointAt(from.door,-.95);
   const sy=ctx.world.groundAt(sx,sz);
   P.teleport(new T.Vector3(sx,sy,sz),from.door.yaw);P.pitch=0;
   exitCool=1.8
  }
  stage='';I.clear();sound.stop();ui.el.remove();root.style.display='';ctx.audio.applySettings?.();
 }
 function enter(i,viaStairs=false){
  if(stage||ctx.state!=='playing'||!P.alive)return;
  if(!(ctx.canTravel?.()??ctx.story.checkpoint.quiet(true))){
   if(blockCool<=0){ctx.ui.toast?.('Return when the streets are quiet');blockCool=2.5}
   return
  }
  openStation(i,false,viaStairs)
 }
 function openStation(i,returning,viaStairs=false){
  from=stops[i];to=stops[1-i];
  side=(returning||ctx.city?.underLine?.available(from.id))?(i?-1:1):0;opening=0;
  rail??=railway(stops[0],stops[1],ctx.actors);
  rail.depart(i,side);ui=display(from,to);
  ctx.audio.stopAll?.();sound=traction(ctx.audio.mixer);root.style.display='none';
  if(returning){
   x=side*landing;z=4.5;yaw=side*Math.PI/2;pitch=-.03;
   rail.train.position.x=0;rail.open(1);I.clear();go('wait');return
  }
  if(viaStairs){
   x=-6.95;z=15.0;yaw=0;pitch=-.18;
  }else{
   x=-2.6;z=5.65;yaw=-.52;pitch=-.03;
  }
  rail.train.position.x=-51;rail.open(0);I.clear();go('approach');
 }
 function returnFromLine(id){
  const i=stops.findIndex(s=>s.id===id),door=stops[i]?.door;
  if(stage||!door||!ctx.city?.underLine||ctx.state!=='playing'||!P.alive)return false;
  const [sx,sz]=pointAt(door,2.35);
  P.teleport(new T.Vector3(sx,ctx.world.groundAt(sx,sz),sz),door.yaw-Math.PI);P.pitch=0;
  openStation(i,true);return true
 }
 function setup(){
  leave();
  for(const i of city?[0,1]:[a])P.addInteractable({id:city?'metro-'+i:'metro',kind:'metro',text:'Enter metro for '+stops[1-i].en,hold:.55,once:false,low:true,pos:stops[i].pos,
   radius:3.7,enabled:()=>!stage&&ctx.state==='playing'&&P.mode==='walk'&&P.grounded&&!P.handsBusy&&!P.binoculars&&ctx.ai.alert==='calm',onUse:()=>enter(i)});
 }
 ctx.bus.on('reset',setup);setup();
 ctx.bus.on('state',({state})=>{
  if(!stage)return;
  if(state!=='paused'&&state!=='playing')return leave();
  const pause=state==='paused';ui.el.hidden=pause;root.style.display=pause?'':'none';
  if(pause)sound.sound(0,0,true);
 });
 function render(){
  if(!stage)return;
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
  R.setRenderTarget(null);R.clear();if(rail.present?.()!==false)R.render(rail.scene,cam);
 }
 function tick(dt,draw){
  if(exitCool>0)exitCool=Math.max(0,exitCool-dt);
  if(blockCool>0)blockCool=Math.max(0,blockCool-dt);
  // Seamless street-stair entry: walking down the open vestibule steps enters the metro automatically.
  if(!stage){
   if(ctx.state==='playing'&&P.alive&&P.mode==='walk'&&!P.handsBusy&&!P.binoculars&&exitCool<=0&&P.pos){
    for(let i=0;i<stops.length;i++){
     const door=stops[i].door;
     if(!door)continue;
     const dx=P.pos.x-door.x,dz=P.pos.z-door.z;
     if(dx*dx+dz*dz>81)continue;
     const fwd=dx*Math.sin(door.yaw)+dz*Math.cos(door.yaw);
     const lat=dx*Math.cos(door.yaw)-dz*Math.sin(door.yaw);
     if(Math.abs(lat)<1.65&&fwd<-2.1&&fwd>-4.2){
      if(ctx.ai?.alert&&ctx.ai.alert!=='calm'){
       if(blockCool<=0){ctx.ui.toast?.('Lose pursuers before entering the metro');blockCool=2.5}
      }else enter(i,true);
      break
     }
    }
   }
   return false
  }
  if(ctx.state!=='playing')return false;
  t+=dt;
  const use=I.pressed('interact'),back=I.pressed('reload'),pos=rail.train.position;
  let speed=0,hiss=0,walk=0;
  if(stage!=='board'&&stage!=='alight'&&stage!=='service'){
   const sens=.002*(ctx.settings.sensitivity||1);
   yaw-=I.dx*sens;pitch=clamp(pitch-I.dy*sens*(ctx.settings.invertY?-1:1),-1.33,1.33);
  }
  if(stage==='approach'||stage==='wait'){
   if(back){leave(false);I.endFrame();return true}
   const k=I.axis(),d=dt*3.4;walk=Math.hypot(k.x,k.y);
   const nx=x+d*(Math.cos(yaw)*k.x-Math.sin(yaw)*k.y);
   const nz=z-d*(Math.sin(yaw)*k.x+Math.cos(yaw)*k.y);
   const inStairMouth=nx>=-7.55&&nx<=-4.45;
   if(z>6.35){
    x=clamp(nx,-7.5,-4.5);
    // Real escalator conveyor velocity: right lane (x >= -6) rides UP (+z), left lane (x < -6) rides DOWN (-z).
    const conv=z>9.35&&z<16.3?(x>=-6?1.05:-1.05)*dt:0;
    z=clamp(nz+conv,2.14,16.4)
   }else{
    x=clamp(nx,side<0?-landing:-16,side>0?landing:16);
    z=clamp(nz,2.14,inStairMouth?16.4:6.15)
   }
   // Riding up the Tbilisi Metro UP escalator returns seamlessly to the street vestibule.
   if(z>=15.8&&x>=-7.6&&x<=-4.4){leave(true);I.endFrame();return true}
   const reach=side&&x*side>=17.85&&Math.abs(z-4.5)<1.3&&-side*Math.sin(yaw)>.56;
   const dx=20*side-x,dz=4.5-z;
   const hint=side?'\n'+pointTo(yaw,dx,dz)+'   Track access    ·    '+Math.ceil(Math.hypot(dx,dz))+' m':'';
   if(stage==='approach'){
    const u=clamp(t/5,0,1);speed=(1-u)*.88;pos.x=-51*(1-u)**2;hiss=Math.sin(Math.PI*clamp(t-5,0,1));
    rail.open(fade(t-5));ui.show('Train arriving   ·   WASD  Walk     Exit escalator / R  Street'+hint);
    if(t>=6)go('wait');
   }else{
    const near=Math.abs(x)<=3.2&&z<=6.2;
    ui.show((near?'[E]  Board for '+to.en:pointTo(yaw,-x,0)+'   Walk to the centre car')+'     Exit escalator / [R]  Street'+(city?hint:'\nTravel saves your place here and starts or resumes the next district.'));
    if(use&&near){startX=x;startZ=z;startYaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));go('board')}
   }
   if(reach){
    if(use||opening&&I.down('interact'))opening+=dt;else opening=0;
    ui.show('[E] Hold for track access   ·   Live tracks'+(opening?'   '+Math.min(100,Math.floor(opening*150))+'%':''));
    if(opening>=2/3){
     startX=x;startZ=z;startYaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));opening=0;go('service')
    }
   }else opening=0
  }else if(stage==='service'){
   const u=fade(t/.75);
   x=mix(startX,20.68*side,u);z=mix(startZ,4.5,u);walk=1;
   yaw=mix(startYaw,-side*Math.PI/2,u);pitch*=Math.exp(-dt*6);
   ui.show('Mind the tracks');
   if(t>=.75){
    if(ctx.city.underLine.enter(from.id)){leave();I.endFrame();return false}
    x=side*landing;pos.x=0;rail.open(1);go('wait')
   }
  }else if(stage==='board'){
   const approach=fade(t/1.2),cross=fade((t-1.2)/1.4),turn=fade((t-2.3)/1.3);
   x=mix(startX,0,approach);z=mix(mix(startZ,2.45,approach),0,cross);
   yaw=mix(startYaw,0,approach)+Math.PI*turn;pitch*=Math.exp(-dt*6);walk=1-turn;
   ui.show('Mind the gap');rail.open(1-fade(t-2.65));hiss=Math.sin(Math.PI*clamp(t-2.65,0,1));
   if(t>=3.7)go('ride');
  }else if(stage==='ride'){
   const u=clamp(t/13,0,1);speed=u*(1-u)*4;
   pos.x=rail.distance*fade(u);x=pos.x+.043*Math.sin(t*8)*speed;
   rail.open(fade(t-13));hiss=Math.sin(Math.PI*clamp(t-13,0,1));
   ui.show((u>.78?'Arriving at ':'Next stop   ·   ')+to.en+'     /     '+to.ka);
   if(t>=14)go('arrived');
  }else if(stage==='arrived'){
   if(!city&&ctx.recorder?.busy)ui.show(ctx.recorder.recording?'[F8]  Stop recording before changing districts':'Saving recording…');
   else ui.show('[E]  Exit at '+to.en);
   if(use&&(city||!ctx.recorder?.busy)){startYaw=Math.atan2(Math.sin(yaw-Math.PI),Math.cos(yaw-Math.PI));go('alight')}
  }else if(stage==='alight'){
   // Step off the coach, angle into the grand marble exit stairs at x = -6, and climb smoothly toward the street.
   const uStep=fade((t-.35)/2.25);
   const uTurn=fade((t-.45)/1.0);
   x=mix(rail.distance,rail.distance-6,uTurn);
   z=15.6*uStep;
   yaw=Math.PI+startYaw*(1-fade(t/.45))+.26*Math.sin(Math.PI*uTurn);
   pitch=mix(pitch,.14,clamp(dt*3,0,1));walk=1;
   ui.show(to.ka+'   /   '+to.en);
   if(city&&t>=2.7){
    const [sx,sz]=to.door?pointAt(to.door,-.85):[to.pos.x+1.8,to.pos.z];
    const sy=ctx.world.groundAt(sx,sz);
    P.teleport(new T.Vector3(sx,sy,sz),to.door?.yaw??Math.PI/2);P.pitch=0;
    exitCool=1.8;
    leave(false);I.endFrame();
    ctx.city?.requestSave?.();
    ctx.bus.emit('metro:arrive',{from:from.id,to:to.id});
    ctx.journal?.mark('metro',{from:from.id,to:to.id});
    return false;
   }
   if(t>=2.7&&ctx.recorder?.busy){ui.show('Finish recording with F8 before changing districts');t=2.7}
   else if(t>=2.7){go('loading');ui.show('Opening '+to.en+'…');sound.sound(0,0,true);
    try{if(ctx.travel(to.id,'metro')===false){leave();return false}}catch(e){leave();throw e}
    I.endFrame();return true;
   }
  }
  if(stage!=='loading')sound.sound(speed,hiss,false);
  const localX=x>rail.distance*.5?x-rail.distance:x;
  rail.update?.(dt,{stage,speed,px:localX,pz:z});
  const baseY=stairY(z,localX);
  cam.position.set(x,baseY+1.58+.027*walk*Math.sin(t*11)+.009*speed*Math.sin(t*23),z);
  cam.rotation.set(pitch,yaw,speed*.004*Math.sin(t*5),'YXZ');
  I.endFrame();if(draw)render();return true;
 }
 ctx.metro={returnFromLine,get active(){return !!stage},get phase(){return stage},pos:stops[a].pos,stops:city?stops:[stops[a]],tick,render};
}
