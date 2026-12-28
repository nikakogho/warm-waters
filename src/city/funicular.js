import {installSummit} from './summit.js';
// Two counterbalanced cars share one journey parameter. The central platform
// reaches either car so no call button or teleporting empty stock is required.
import * as T from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';

const X=-431,LOW=-449,HIGH=-344,RUN=HIGH-LOW,LANE=2.65;
const steel=0x34433f,red=0xb22e1f,cream=0xffe7b5,brass=0xe4a141;
const mix=(a,b,t)=>a+(b-a)*t, V=(...p)=>new T.Vector3(...p);
const ease=t=>t*t*(3-2*t);
function alignment(y){
 const a=y(X,LOW),b=y(X,HIGH);
 // Straight grade above the entire graded hillside, including the shoulder at
 // the top. Keep wheel contact and the boarding edges on the same datum.
 let lift=0;
 for(let i=0;i<=RUN;i++)for(const s of [-1,1])
  lift=Math.max(lift,y(X+LANE*s,LOW+i)-mix(a,b,i/RUN));
 const rail=z=>a+lift+.22+(z-LOW)*(b-a)/RUN;
 return {rail,deck:z=>rail(z)+.98};
}
export function buildFunicular(B,C,y){
 const {rail,deck}=alignment(y);
 for(const side of [-1,1]){
  const x=X+side*LANE;
  const beam=(u,r,w,h,c,l=L.metal)=>B.beam([u,rail(LOW-3)+r,LOW-3],[u,rail(HIGH+3)+r,HIGH+3],w,h,l,c);
  beam(x,-.34,2,.25,0x897e72,L.concrete);
  beam(x,-.048,.038,.04,steel);
  for(const s of [-1,1])beam(x+s*.67,-.043,.105,.1,0xa4a9ac);
  for(let z=LOW-3;z<=HIGH+3;z+=.85)B.box(x,rail(z)-.25,z,1.89,.15,.18,L.woodTrim,0x735342);
  // Fences keep the live line clear. Rails, ties and the central haul cable
  // follow the slope continuously, even where the ground falls away.
  const edge=x+side*1.52;
  for(let z=LOW-3;z<=HIGH+3;z+=3){
   const base=y(edge,z);
   B.box(edge,base-.3,z,.088,rail(z)-base+1.7,.088,L.metal,steel);
   if(rail(z)-base>.4)B.box(x,base-.9,z,1.2,rail(z)-base+.56,.7,L.ashlar,0x888174)
  }
  for(const h of [.22,.68,1.13,1.4])beam(edge,h,.055,.063,steel);
  C.walls('metal',[[edge,LOW-3],[edge,HIGH+3]],(u,z)=>y(u,z)-.25,(u,z)=>rail(z)+1.4);
  C.walls('metal',[[x-side*1.3,LOW+2.5],[x-side*1.3,HIGH-2.5]],(u,z)=>y(u,z)-.25,(u,z)=>rail(z)+1.24);
  beam(x-side*1.3,1.17,.06,.075,steel)
 }
 for(const z of [LOW,HIGH]){
  const h=deck(z),d=z===LOW?-1:1;
  const a=z+2.5*d,b=z+7.5*d,lo=y(X,b)+.025;
  B.box(X,h-3,z,2.68,3,5,L.ashlar,0xc3aa87);
  C.box('stone',X,h-3,z,2.68,3,5);
  const ramp=[[X-1.34,h,a],[X+1.34,h,a],[X+1.34,lo,b],[X-1.34,lo,b]];
  if(d===1)ramp.reverse();
  B.quad(...ramp,L.planks,0xbd9672);C.quad('wood',...ramp);
  for(const s of [-1,1]){
   const x=X+s*1.22;
   B.box(x,h,z,.11,.025,5,L.paint,brass);
   B.beam([x,h+1,a],[x,lo+1,b],.055,.065,steel);
   for(let k=0;k<=4;k++)B.box(x,mix(h,lo,k/4)-.22,mix(a,b,k/4),.062,1.24,.062,L.metal,steel);
   for(const j of [-1,1]){
    const px=X+s*4.28,pz=z+j*2.5,base=y(px,pz)-.25;
    B.box(px,base,pz,.2,h+3.27-base,.2,L.metal,steel);
    C.box('metal',px,base,pz,.2,h+3.27-base,.2);
    B.box(px,base,pz,.49,1,.49,L.brick,0x95492f);
    B.beam([px,h+2.1,pz],[px-s*1.16,h+3.24,pz],.13,.13,L.metal,steel);
    B.box(px-s*2.7,h+3,pz,.96,.14,.21,L.glass,cream,{em:1});
   }
   B.box(X+s*LANE,h-.28,z+d*2.6,2.88,.63,.28,L.metal,red);
   C.box('metal',X+s*LANE,h-3,z+d*2.6,2.88,3.36,.28);
   B.box(X+s*LANE,h-1.36,z+d*2.6,2.94,1.1,.26,L.ashlar,0x948473);
   B.box(X+s*LANE,h+3.13,z,3.3,.11,6,L.planks,0x836443,{skip:''})
  }
  B.box(X,h+3.23,z,9.32,.31,6.14,L.metal,steel,{skip:''});
  B.box(X,h+3.54,z,9.54,.14,6.36,L.tin,red);
  B.box(X,h,z-d*1.8,.42,1.22,.33,L.paint,steel);
  B.box(X,h+1.22,z-d*1.8,.48,.22,.38,L.paint,brass);
  B.box(X,h+1.23,z-d*1.58,.2,.11,.04,L.glass,cream,{em:1});
  C.box('metal',X,h,z-d*1.8,.42,1.42,.33)
 }
}
function car(g,s,panoramic=false){
 const root=new T.Group(),body=new Batch({chunk:0}),colour=s===1?red:0x177174;
 // A rising roofline clears the uphill sightline on the steeper park line.
 if(panoramic)body.M=(x,y,z)=>[x,y+(y>2 ? .204*(z+2.43) : 0),z];
 const box=(x,y,z,w,h,d,c,l=L.paint,em=0)=>body.box(x,y,z,w,h,d,l,c,{skip:'',em});
 box(0,-.16,0,2.33,.16,4.7,0x997046,L.planks);
 box(0,2.45,0,2.47,.15,4.86,colour);box(0,2.4,0,2.29,.05,4.56,cream);
 box(0,2.35,0,.23,.05,3.24,cream,L.glass,1);
 for(const i of [-1,1]){
  box(0,0,i*2.28,2.34,.85,.13,colour);box(0,.85,i*2.28,2.34,.085,.14,brass);
  box(0,2.18,i*2.28,2.34,.28,.13,cream);
  box(0,.93,i*2.28,.065,1.25,.07,cream);
  box(0,-.27,i*2.36,2.39,.19,.17,steel,L.metal);
  for(const j of [-1,1]){
   box(i*1.1,0,j*2.26,.14,2.45,.14,cream);
   box(i*.83,.43,j*2.36,.22,.17,.04,cream,L.glass,1);
   box(i*.67,-.29,j*1.56,.17,.17,.29,steel,L.metal)
  }
  box(-s*1.1,0,i*1.46,.14,.92,1.62,colour);
  box(-s*1.1,0,i*.67,.14,2.45,.09,cream);
  box(0,.36,i*1.86,1.91,.11,.5,0x743829,L.woodTrim);
  box(0,.47,i*2.08,1.91,.45,.11,0x945c3e,L.woodTrim);
  box(0,.04,i*1.86,1.65,.32,.27,steel);
  if(i===s)box(i*.99,1.16,0,.04,.04,4.45,brass,L.metal)
 }
 box(s*1.1,0,0,.12,.9,4.48,colour);
 box(s*1.1,.89,0,.13,.07,4.48,brass);
 for(let i=-1;i<=1;i++)box(s*1.1,.96,i*1.1,.08,1.45,.08,cream);
 for(const m of body.build(null,g.world.materials)){m.matrixAutoUpdate=true;root.add(m)}
 g.scene.add(root);return root
}
function stationSign(g,index,y){
 const c=document.createElement('canvas');c.width=1024;c.height=144;
 const pen=c.getContext('2d');
 pen.fillStyle='#123530';pen.fillRect(0,0,c.width,c.height);
 pen.strokeStyle='#ffcb7e';pen.lineWidth=4;pen.strokeRect(7,7,1010,130);
 pen.textAlign='center';pen.fillStyle='#fbead2';pen.font='bold 53px sans-serif';
 pen.fillText(index?'ქალაქი   •   CITY':'მთაწმინდა   •   MTATSMINDA',512,65);
 pen.font='bold 34px sans-serif';pen.fillStyle='#ffd277';pen.fillText('ფუნიკულიორი     /     FUNICULAR',512,114);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(6.1,.86),new T.MeshBasicMaterial({map}));
 m.position.set(X,y+2.91,index?HIGH+3.22:LOW-3.22);m.rotation.y=index?0:Math.PI;
 g.scene.add(m)
}
function bogies(g,cars,rise,depth=.69){
 const tyre=new T.CylinderGeometry(.29,.29,.15,12).rotateZ(Math.PI/2);
 const iron=new T.MeshStandardMaterial({color:0x3c403c,roughness:.69});
 const frame=new T.BoxGeometry(1.28,.27,3.73),spring=new T.BoxGeometry(.17,1.18,.24);
 for(const root of cars){
  const bed=new T.Mesh(frame,iron);
  bed.rotation.x=-Math.atan(rise);bed.position.y=.08-depth;root.add(bed);
  for(const side of [-1,1])for(const z of [-1.53,1.53]){
   const wheel=new T.Mesh(tyre,iron),post=new T.Mesh(spring,iron);
   wheel.position.set(side*.67,-depth+rise*z,z);
   post.position.set(side*.48,wheel.position.y*.5,z);post.scale.y=-wheel.position.y/1.18;
   root.add(wheel,post)
  }
 }
}
// Band-limited wheel noise and periodic impacts at each six-metre rail joint.
// The game mixer handles pause, recording and the player's volume setting.
function runningGear(mixer,length=RUN){
 const ac=mixer?.ac;
 if(!ac)return;
 const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
 const buffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),samples=buffer.getChannelData(0);
 let seed=24651;
 for(let i=0;i<samples.length;i++){
  seed=(1664525*seed+1013904223)>>>0;samples[i]=seed/2147483648-1
 }
 filter.type='lowpass';filter.Q.value=2;gain.gain.value=0;
 source.buffer=buffer;source.loop=true;
 source.connect(filter).connect(gain).connect(mixer.sfx);source.start();
 let last=-1;
 return {tick(t){
  const speed=4*t*(1-t),joint=Math.floor(length*ease(t)/6);
  const level=.23*speed,now=ac.currentTime;
  filter.frequency.setTargetAtTime(90+235*speed,now,.07);
  if(joint!==last){
   last=joint;gain.gain.setValueAtTime(level*1.9,now)
  }
  gain.gain.setTargetAtTime(level,now,.05)
 },stop(){
  gain.gain.setTargetAtTime(0,ac.currentTime,.025);
  source.stop(ac.currentTime+.14)
 }}
}
export function installFunicular(g){
 if(g.world.uptown?.survey)return installSummit(g,{car,bogies,runningGear});
 const p=g.player,y=g.world.groundAt,{deck}=alignment(y);
 const cars=[car(g,-1),car(g,1)];
 bogies(g,cars,(deck(HIGH)-deck(LOW))/RUN);
 const locations=[{x:X,z:LOW,label:'Funicular · Lower station'},{x:X,z:HIGH,label:'Funicular · Mtatsminda'}];
 locations.forEach(({z},i)=>stationSign(g,i,deck(z)));
 let swapped=false,ride=null;
 const cabin=i=>cars[i^Number(swapped)];
 function place(t){
  for(const i of [0,1]){
   const z=mix(LOW,HIGH,i?1-t:t);
   cabin(i).position.set(X+LANE*((i^Number(swapped))*2-1),deck(z),z)
  }
 }
 function offer(){
  for(const [i,{z}] of locations.entries()){
   p.addInteractable({kind:'funicular',id:'station-'+i,pos:V(X,deck(z),z+(i?-1.8:1.8)),
    radius:2.85,hold:.55,once:false,text:'Ride to '+(i?'lower station':'Mtatsminda'),
    enabled:()=>!ride&&p.grounded&&!p.handsBusy&&p.mode==='walk'&&!p.sliding,
    onUse:()=>{
     if(!g.canTravel()){g.ui.toast('Wait until the street is quiet','warn');return}
     if(!p._.move.setCrouch(false))return;
     ride={i,t:0,start:p.pos.clone(),yaw:p.yaw,pitch:p.pitch,sound:runningGear(g.audio?.mixer)};
     p.mode='scene';p.sprinting=false;p.vel.set(0,0,0);p.speed=0;p.grounded=false;
     g.bus.emit('funicular:board',{station:i});
     g.ui.toast('Funicular  ·  '+(i?'Lower station':'Mtatsminda'))
    }})
  }
 }
 g.bus.on('reset',()=>{ride?.sound?.stop();ride=null;offer();place(0)});
 g.bus.on('state',({state})=>{
  if(ride&&['dead','menu','complete'].includes(state)){ride.sound?.stop();ride=null;place(0)}
 });
 place(0);
 // Ordinary scene mode keeps the head free to look around while feet ride
 // the carriage. The player remains part of the simulation while seated.
 function update(dt){
  if(!ride||dt<=0||g.state!=='playing')return;
  const {i,start,yaw,pitch}=ride,t=ride.t+=dt;
  const dest=locations[1-i],car=cabin(i),end=V(X,deck(dest.z),dest.z);
  const elapsed=Math.min(1,Math.max(0,(t-1.2)/15));
  place(ease(elapsed));
  if(ride.sound){
   ride.sound.tick(elapsed);
   if(elapsed>=1){ride.sound.stop();ride.sound=null}
  }
  if(t<1.2){
   const u=ease(t/1.2),delta=(i?0:Math.PI)-yaw;
   // Step in line with the door before moving across the platform gap.
   p.pos.lerpVectors(start,car.position,ease(Math.max(0,(t-.45)/.75)));
   p.pos.z=mix(start.z,car.position.z,ease(Math.min(1,t/.55)));
   p.yaw=yaw+Math.atan2(Math.sin(delta),Math.cos(delta))*u;
   p.pitch=mix(pitch,i?-.24:.08,u)
  }else if(t<16.2){
   p.pos.copy(car.position);
   p.pos.y+=Math.sin(t*17)*.008*Math.sin(Math.PI*elapsed)
  }else{
   if(!ride.exit&&g.input.pressed('interact'))ride.exit=t;
   if(!ride.exit){p.pos.copy(car.position);g.ui.prompt('[E] Leave funicular');return}
   const u=ease(Math.min(1,(t-ride.exit)/.95));
   p.pos.lerpVectors(car.position,end,u);
   if(u>=1){
    swapped=!swapped;ride=null;place(0);
    p.teleport(end,i?0:Math.PI);p.pitch=-.1;
    g.ui.prompt(null);g.bus.emit('funicular:arrive',{station:1-i});
    g.ui.toast(dest.label,'good')
   }
  }
 }
 return {locations,get active(){return !!ride},update,
  snapshot:()=>({swapped}),restore(s){swapped=!!s?.swapped;place(0)}}
}
