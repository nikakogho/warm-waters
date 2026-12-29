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
 B.at(0,line.dy,run,0,b=>{
  parkVisuals(b,g.world.uptown.cityMast);
  for(let i=0;i<9;i++)b.box(10+i*.55,1.23,4.15,.55,.16,.14,L.paint,i%2?0xfff6cc:0xff6616)
 });
 for(const m of B.build(null,g.world.materials,{shadow:false}))root.add(m);
 gatePlate(root,g.world.uptown.cityMast);
 const cars=[car(g,-1,true),car(g,1,true)];
 bogies(g,cars,slope,1.16);
 for(const m of cars)root.add(m);
 g.scene.add(root);
 return {root,cars}
}

export function installSummit(g,{car,bogies,runningGear}){
 const p=g.player,u=g.world.uptown,site=u.chapters.mast,linked=!!u.cityMast;
 const locations=[{x:site[0],z:site[1],label:'Mtatsminda · Funicular'}];
 const upper=parkPoint(0,7);
 const up={...locations[0],label:'Ride up · Lower station'};
 const down={x:upper.x,z:upper.z,label:'Ride down · Upper station'};
 if(linked)locations.push({...down,label:'Funicular · Upper station'});
 // The pin stays on its final destination. Only the current leg changes.
 function nextStop(goal){
  if(!linked)return goal;
  const high=u.mast.inside(goal.x,goal.z)||(goal.x===upper.x&&goal.z===upper.z);
  return p.pos.y>=290?(high?goal:down):(high?up:goal)
 }
 let ride=null,model=null,platform=false,descent=null,returnPose=null;
 // The terrace has a five-metre invisible retaining wall. Step onto the
 // outside of its rail only when committing to a launch. Preserve the
 // original station return point in case of a safe but inaccessible landing.
 function depart(){
  const original=p.pos.clone(),edge=parkPoint(12,3.2);
  p.pos.copy(edge);
  if(!p.flight.launch(Math.atan2(edge.x+1469,edge.z+795),{deployY:220})){
   p.pos.copy(original);return
  }
  descent=ride.start;
  clear()
 }
 g.bus.on('player:flight',({phase,pos})=>{
  if(!descent||!['land','crash'].includes(phase))return;
  const safe=descent;descent=null;
  if(phase==='crash')return;
  const u=g.world.uptown,street=g.nav.nearest(pos,3);
  const road=new T.Vector3(-1469,g.world.groundAt(-1469,-795),-795);
  if(u.distance(pos.x,pos.z)>17||!street||pos.distanceToSquared(street)>2.25||
     !g.nav.path(pos,road,{maxNodes:10000})){
   curtain();p.teleport(safe,yaw);
   g.ui.toast('Outside the perimeter · Returned to the lower station','warn')
  }else g.ui.toast('Back on the streets','good');
  g.bus.emit('summit:land');
  g.city.requestSave()
 });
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
  if(linked)returnPose=[...ride.start.toArray(),p.yaw,p.pitch];
  p.mode='scene';p.vel.set(0,0,0);p.sprinting=false;p.grounded=false;p.speed=0;
  p.yaw=yaw;p.pitch=-.175;
  curtain();g.bus.emit('funicular:board',{station:0});
  place(0)
 }
 function parkCars(t){
  for(const [i,m] of model.cars.entries()){
   const f=i?1-t:t;
   m.position.set(i?2.2:-2.2,f*line.dy,f*run)
  }
 }
 function place(t){
  parkCars(t);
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
  if(dt<=0||g.state!=='playing')return;
  // A save can now resume anywhere on the summit. Rebuild only the parked
  // car and scenery. Never repeat a mission start or move the player.
  if(!ride&&linked&&p.mode==='walk'&&p.pos.y>300&&p.pos.x< -2030&&
     (u.mast?.inside(p.pos.x,p.pos.z)||p.pos.x> -2090&&p.pos.z> -770&&p.pos.z< -717)){
   model??=track(g,car,bogies);
   model.root.visible=true;parkCars(1);
   const [x,y,z,angle,pitch]=returnPose||[site[0],g.world.groundAt(...site)+.05,site[1],yaw,0];
   ride={t:27,start:new T.Vector3(x,y,z),yaw:angle,pitch}
  }
  if(!ride)return;
  const r=ride;
  if(r.t<27){
   r.t=Math.min(27,r.t+dt);
   if(r.t>1.5&&g.input.pressed('jump'))r.t=27;
   const t=r.t/27;
   place(r.down?1-travel(t):travel(t));
   r.sound?.tick(t);
   g.ui.prompt((r.down?'Lower station':'Mtatsminda')+'  ·  '+Math.ceil(27-r.t)+' s'+(r.t>1.5?'    [Space] Skip ride':''));
   if(t<1)return;
   r.sound?.stop();r.sound=null;
   if(r.down)return leave(false);
   curtain();
   p.teleport(parkPoint(0,7,.05),yaw+Math.PI);p.pitch=-.1;
   g.bus.emit('funicular:arrive',{station:1});
   if(linked){
    g.ui.toast(r.continueTrip||g.city.chapters?.running?'Tower stairs on the right past the gardens':'Tower stairs on the right · Wingsuit at the striped rail on the left','good');
    r.continueTrip?.();r.continueTrip=null;
    g.city.requestSave();return
   }
   g.ui.toast(r.continueTrip?'Tower gate ahead · Wingsuit at the striped rail on your left':'Summit gardens · Wingsuit at the striped rail on your left','good');
   return
  }
  const [x,z]=localPark(p.pos);
  if(Math.abs(x)>18.5||z<3.5||z>42.5||p.pos.y<line.y+line.dy-1){
   if(linked){
    if(p.pos.y<290||p.pos.x> -1950)clear();
    return
   }
   p.teleport(parkPoint(0,7,.05),yaw+Math.PI);return
  }
  const gate=Math.abs(x)<4&&z>34,station=Math.abs(x)<6&&z<9;
  const canFly=p.flight&&g.story?.roaming&&!g.city.chapters?.running&&!g.city.chapters?.inside;
  const launch=canFly&&x>9&&x<16.5&&z<8;
  if(launch){
   g.ui.prompt('[E] Wingsuit to the city · Space opens the parachute');
   if(g.input.pressed('interact')&&p.grounded&&!p.handsBusy&&p.mode==='walk')depart();
   return
  }
  g.ui.prompt(gate?linked?'Tower service stairs along the garden rail  →':r.continueTrip?'[E] Start tower operation':'Tower access restricted':
    station?'[E] Ride down'+(canFly?' · Wingsuit beside the striped rail':''):null);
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
 g.bus.on('reset',()=>{descent=null;if(ride)clear()});
 g.bus.on('state',({state})=>{if(['dead','menu','complete'].includes(state)){descent=null;if(ride)clear()}});
 return {board,locations,nextStop,get active(){return !!ride&&(!linked||ride.t<27)},update,
  snapshot:()=>({swapped:platform,...(linked&&returnPose?{returnPose}:{})}),
  restore(s){
   platform=!!s?.swapped;
   const a=s?.returnPose;
   returnPose=linked&&Array.isArray(a)&&a.length===5&&a.every(Number.isFinite)&&
    Math.hypot(a[0]-site[0],a[2]-site[1])<4?a:null
  }}
}
