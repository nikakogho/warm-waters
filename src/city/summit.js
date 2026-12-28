import * as T from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';

import {line,run,yaw,parkPoint,localPark,parkVisuals,gatePlate} from './summit-park.js';
export {line};
const slope=line.dy/run;
export function travel(t){
 // Trapezoidal speed profile with four seconds of acceleration and braking.
 const a=4/27;
 if(t<=0)return 0;
 if(t>=1)return 1;
 if(t<a)return t*t/(2*a*(1-a));
 if(t>1-a)return 1-travel(1-t);
 return (t-a/2)/(1-a)
}
export function carriageAt(f,side){
 return new T.Vector3(2.2*side,f*line.dy,f*run).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(new T.Vector3(line.x,line.y,line.z))
}
function track(g,car,bogies){
 const B=new Batch({chunk:0}),root=new T.Group();
 root.position.set(line.x,line.y,line.z);root.rotation.y=yaw;root.name='Mtatsminda · summit line';
 const brass=0xe1b379,iron=0x374547,wood=0x846048,cream=0xffe0b4;
 const beam=(x,y,w,h,c)=>B.beam([x,y-3*slope,-3],[x,line.dy+y+3*slope,run+3],w,h,L.metal,c);
 B.beam([0,-2-3*slope,-3],[0,line.dy-2+3*slope,run+3],9,.52,L.concrete,0x938c7f);
 for(const s of [-1,1]){
  const x=s*2.2;
  for(const i of [-1,1])beam(x+i*.67,-1.54,.12,.12,0xcccebd);
  beam(x,-1.59,.05,.05,iron);
  beam(s*4.36,-.47,.08,.08,brass);
  for(let z=0;z<run;z+=1.4){
   const y=z*slope;
   B.box(x,y-1.69,z,2.02,.24,.24,L.woodTrim,wood);
   B.box(s*4.36,y-1.75,z,.073,1.37,.073,L.metal,iron)
  }
  for(let j=0;j<72;j++){
   const z=6*j,y=z*slope,x=s*(8+4*Math.sin(j*7+s)**2),h=5+Math.sin(j*2.25+s)*2;
   const bank=d=>[s*4.4,y-1.8+slope*d,z+d];
   const edge=d=>[s*17,y-9+slope*d,z+d];
   B.quad(bank(-3*s),bank(3*s),edge(3*s),edge(-3*s),L.grass,0x667943);
   B.cyl(x,y-7,z,.17,7,5,L.bark,wood);
   B.lathe(x,y-3,z,[[1,0],[2.7,h*.4],[1.5,h*.86],[.18,h]],7,L.grass,j%2?0x53733f:0x6c8d45)
  }
 }
 // A short canopy with a city-facing observation deck at each end.
 for(const f of [0,1]){
  const z=run*f,y=line.dy*f;
  // The lower canopy ends at the axle line so the uphill carriage
  // can rise past its lip without striking the roof.
  const center=f?z:z-2,span=f?8:4;
  B.box(0,y+3.95,center,13,.38,span,L.tin,0x963b2f);
  B.box(0,y+3.8,center,13,.15,span,L.paint,cream);
  B.box(0,y-.45,z,1.83,.45,7.6,L.pavers,cream);
  for(const s of [-1,1]){
   B.box(s*5,y-.46,z,3,.46,8,L.ashlar,cream);
   for(const end of [-1,1]){
    B.cyl(s*4.95,y,center+end*span*.375,.14,3.9,8,L.metal,iron);
    B.box(s*4.95,y+3.44,center+end*span*.375,.56,.43,.56,L.ashlar,cream)
   }
   B.box(s*4.95,y+3.34,center,.44,.1,span*.55,L.glass,0xffdb88,{em:1})
  }
 }
 B.at(0,line.dy,run,0,parkVisuals);
 for(const m of B.build(null,g.world.materials,{shadow:false}))root.add(m);
 gatePlate(root);
 const cars=[car(g,-1,true),car(g,1,true)];
 bogies(g,cars,slope,1.16);
 for(const m of cars)root.add(m);
 g.scene.add(root);
 return {root,cars}
}

export function installSummit(g,{car,bogies,runningGear}){
 const p=g.player,site=g.world.uptown.chapters.mast;
 const locations=[{x:site[0],z:site[1],label:'Mtatsminda · Funicular'}];
 let ride=null,model=null,platform=false;
 function clear(){
  ride?.sound?.stop();ride=null;
  if(model)model.root.visible=false;
  g.ui.prompt(null)
 }
 // The ticket booth and boarding apron are separated by a closed arcade.
 function curtain(){g.ui.fade?.(1,.001)?.then(()=>g.ui.fade(0,.45))}
 function board(continueTrip){
  if(ride||p.mode!=='walk'||!p.grounded||p.handsBusy)return;
  if(g.city.activities?.snapshot().active){g.ui.toast('Finish your request before riding','warn');return}
  if(!g.canTravel()||!g.city.save()){g.ui.toast('Wait for a quiet moment on foot','warn');return}
  if(!p._.move.setCrouch(false))return;
  model??=track(g,car,bogies);
  model.root.visible=true;
  ride={start:p.pos.clone(),yaw:p.yaw,pitch:p.pitch,t:0,down:false,continueTrip,sound:runningGear(g.audio?.mixer,run)};
  p.mode='scene';p.vel.set(0,0,0);p.sprinting=false;p.grounded=false;p.speed=0;
  p.yaw=yaw;p.pitch=-.175;
  curtain();g.bus.emit('funicular:board',{station:0});
  place(0)
 }
 function place(t){
  for(const [i,m] of model.cars.entries()){
   const f=i?1-t:t;
   m.position.set(i?2.2:-2.2,f*line.dy,f*run)
  }
  const pos=model.cars[0].position;
  p.pos.copy(pos);p.pos.x+=.42;p.pos.z+=.12;
  p.pos.applyAxisAngle(axis,yaw).add(model.root.position)
 }
 const axis=new T.Vector3(0,1,0);
 function leave(enter){
  const {start,yaw,pitch,continueTrip}=ride;
  curtain();clear();p.teleport(start,yaw);p.pitch=pitch;p.grounded=true;
  if(!enter)g.bus.emit('funicular:arrive',{station:0});
  if(enter)continueTrip();else g.city.requestSave()
 }
 function update(dt){
  if(!ride||dt<=0||g.state!=='playing')return;
  const r=ride;
  if(r.t<27){
   r.t=Math.min(27,r.t+dt);
   if(r.t>1.5&&g.input.pressed('jump'))r.t=27;
   const t=r.t/27;
   place(r.down?1-travel(t):travel(t));
   r.sound?.tick(t);
   g.ui.prompt((r.down?'Lower station':'Mtatsminda')+'  ·  '+Math.ceil(27-r.t)+' s    [Space] Skip ride');
   if(t<1)return;
   r.sound?.stop();r.sound=null;
   if(r.down)return leave(false);
   curtain();
   p.teleport(parkPoint(0,7,.05),yaw+Math.PI);p.pitch=-.1;
   g.bus.emit('funicular:arrive',{station:1});
   g.ui.toast(r.continueTrip?'Walk to the tower gate':'Summit gardens · Return to the station to descend','good');
   return
  }
  const [x,z]=localPark(p.pos);
  if(Math.abs(x)>18.5||z<3.5||z>42.5||p.pos.y<line.y+line.dy-1){
   p.teleport(parkPoint(0,7,.05),yaw+Math.PI);return
  }
  const gate=Math.abs(x)<4&&z>34,station=Math.abs(x)<6&&z<9;
  g.ui.prompt(gate?r.continueTrip?'[E] Start tower operation':'Tower access restricted':
    station?'[E] Ride down to the city':null);
  if(!g.input.pressed('interact')||!p.grounded||p.handsBusy||p.mode!=='walk')return;
  if(gate&&r.continueTrip){
   if(g.recorder?.busy){g.ui.toast('Stop recording before leaving the city','warn');return}
   return leave(true)
  }
  if(station&&p._.move.setCrouch(false)){
   curtain();p.mode='scene';p.vel.set(0,0,0);p.sprinting=false;p.grounded=false;p.speed=0;
   p.yaw=yaw;p.pitch=-.175;
   r.down=true;r.t=0;r.sound=runningGear(g.audio?.mixer,run);place(1)
  }
 }
 g.bus.on('reset',()=>{if(ride)clear()});
 g.bus.on('state',({state})=>{if(ride&&['dead','menu','complete'].includes(state))clear()});
 return {board,locations,get active(){return !!ride},update,
  snapshot:()=>({swapped:platform}),restore(s){platform=!!s?.swapped}}
}
