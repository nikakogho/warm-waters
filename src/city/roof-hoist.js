// A two-stop facade hoist. The adjacent stair remains open to guards.
// Idle cradle parks overhead, never a permanent floor or a ladder link.
import {Group,Vector3} from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {pailRig} from './hoist-pail.js';
import {Motor} from '../player/motor.js';

const smooth=x=>x*x*(3-2*x),X=4.6,Z=2.45;
export function hoistStops(u,ph){
 const s=u?.walkups?.find(t=>t.id===45395);
 if(!s)return;
 const ground=(x,z)=>{
  const p=s.at(x,z);
  p.y=u.ground(p.x,p.z);
  return p
 };
 const street=ground(X,4.65),roof=s.at(X,-1.5,s.roof-s.y);
 const bottom=ground(X,Z),top=bottom.clone();
 for(const x of [-1.15,1.15])for(const z of [-.9,.9])
  bottom.y=Math.max(bottom.y,ground(X+x,Z+z).y);
 bottom.y+=.18;top.y=s.roof+.48;
 const stops=[street,roof],deck=[bottom,top];
 // Test the swept cradle footprint as well as both walk-off paths.
 const down=new Vector3(0,-1,0),motor=new Motor(ph);
 for(const p of stops){
  const floor=ph.raycast(p.clone().setY(p.y+.7),down,1.25);
  if(!floor||Math.abs(floor.point.y-p.y)>.25)return;
  p.y=floor.point.y
 }
 for(const x of [-1.15,0,1.15])for(const z of [-.9,0,.9]){
  const a=s.at(X+x,Z+z).setY(top.y+2.4);
  if(ph.raycast(a,down,a.y-bottom.y+.08))return
 }
 const at=new Vector3();
 for(let i=0;i<2;i++)for(let j=0;j<=24;j++){
  const p=at.lerpVectors(stops[i],deck[i],j/24);
  if(!motor.fits(p,1.8))return
 }
 return {s,stops,deck}
}

function structure(g,{s,stops,deck}){
 const steel=0x3c454a,orange=0xbf4c29,yellow=0xf2bc44;
 const fixed=new Batch({chunk:0}),car=new Batch({chunk:0}),bridge=new Batch({chunk:0});
 const h=deck[1].y-deck[0].y,root=new Group(),cage=new Group(),lip=new Group();
 root.name='facade-hoist';cage.name='cradle';
 root.position.copy(deck[0]);root.rotation.y=s.yaw;
 for(const side of [-1,1]){
  const a=side*1.22;
  fixed.box(a,0,0,.13,h+2.8,.16,L.metalWorn,steel);
  fixed.box(a*.94,0,.04,.038,h+2.8,.085,L.metal,0xc4b9a4);
  for(let y=2.5;y<h+2;y+=s.rise){
   fixed.box(a,y,-Z/2,.115,.14,Z,L.metalWorn,steel);
   fixed.beam([a,y-.7,-Z],[a,y,-.6],.075,.075,L.metalWorn,steel)
  }
  fixed.box(a,h+2.65,-Z/2,.21,.25,Z+.35,L.paint,orange);
  fixed.box(a*.45,h+2.33,0,.85,.48,.63,L.metalWorn,steel,{skip:''});
  fixed.box(a*.91,.2,0,.027,h+2.18,.027,L.metal,steel);
  for(const z of [-.84,.84])car.box(side*1.08,0,z,.09,2.24,.09,L.paint,orange);
  for(const y of [.42,.82,1.08])car.box(side*1.08,y,0,.07,.06,1.75,L.paint,yellow);
  car.beam([side*1.08,0,-.83],[side*1.08,1.08,.83],.055,.06,L.paint,orange);
  car.box(side*1.08,-.08,0,.21,2.32,.31,L.metalWorn,steel,{skip:''});
  const y=stops[side===1?1:0].y-deck[0].y,z=side===1?-Z-.8:1.92;
  fixed.box(.77,y,z,.13,1.19,.13,L.metalWorn,steel);
  fixed.box(.77,y+.98,z,.34,.45,.23,L.paint,yellow);
  fixed.box(.77,y+1.15,z-side*.12,.14,.12,.055,L.glass,0xaafa87,{em:.8})
 }
 fixed.box(0,h+2.62,0,2.74,.25,.27,L.paint,orange,{skip:''});
 car.box(0,-.15,0,2.3,.15,1.86,L.metalWorn,steel,{skip:''});
 car.box(0,2.22,0,2.37,.1,1.96,L.corrugated,orange,{skip:''});
 for(const z of [-.925,.925])for(let i=0;i<14;i++)
  car.box((i-6.5)*.16,-.14,z,.16,.14,.024,L.paint,i%2?yellow:steel);
 bridge.box(0,-.1,-1.48,1.36,.1,2.96,L.metalWorn,0x968e7d,{skip:''});
 for(const x of [-.64,.64])bridge.box(x,.001,-1.48,.085,.01,2.96,L.paint,yellow);
 for(const [batch,parent] of [[fixed,root],[car,cage],[bridge,lip]])
  for(const mesh of batch.build(null,g.world.materials))parent.add(mesh);
 root.add(cage);cage.add(lip);lip.position.z=-.9;
 g.scene.add(root);
 return {root,cage,lip}
}

export function installRoofHoist(g){
 const u=g.world.uptown,p=g.player;
 if(!u?.walkups?.some(t=>t.id===45395))return {};
 let site,art,ride,travel,park,pail;
 const targets=[];
 function place(y,extension=0){
  art.cage.position.y=y-site.deck[0].y;
  art.lip.visible=extension>0;
  art.lip.scale.z=extension;
  if(pail&&!pail.busy)pail.ready()
 }
 function stop(){
  ride=null;
  if(site&&art)place(park);
  pail?.reset()
 }
 function arrive(){
  const i=1-ride.from;
  p.teleport(site.stops[i]);
  p.makeNoise(19,'land');
  g.audio?.playAt?.('impact_metal',p.pos,{volume:1,pitch:.7});
  ride=null
 }
 function begin(i){
  if(ride||pail.busy||!p.alive||p.mode!=='walk'||!p.grounded||!p._.move.setCrouch(false))return;
  const motor=new Motor(g.physics),target=site.stops[i],at=new Vector3();
  for(let k=0;k<=10;k++)if(!motor.fits(at.lerpVectors(p.pos,target,k/10),1.8))return;
  ride={from:i,t:0,origin:p.pos.clone(),y:art.cage.position.y+site.deck[0].y};
  ride.call=.6+Math.abs(ride.y-site.deck[i].y)/7;
  p.mode='scene';p.vel.set(0,0,0);p.grounded=false;p.sprinting=false;p.speed=0;
  p.makeNoise(30,'land');
  g.audio?.playAt?.('impact_metal',p.pos,{volume:1,pitch:.65})
 }
 function setup(){
  if(ride&&p.alive&&p.mode==='scene')p.teleport(site.stops[ride.from]);
  stop();
  for(const remove of targets.splice(0))remove();
  site=hoistStops(u,g.physics);
  if(art)art.root.visible=!!site;
  if(!site)return;
  travel=(site.deck[1].y-site.deck[0].y)/4.8;
  park=site.deck[0].y+3.2;
  art??=structure(g,site);
  place(park);
  pail??=pailRig(g,site,art,place);
  pail.reset();
  pail.register(targets,()=>!!ride);
  site.stops.forEach((pos,i)=>targets.push(p.addInteractable({
   id:'facade-'+i,kind:'hoist',pos,radius:1.45,hold:.55,once:false,
   text:(i?'Ride noisy hoist to street':'Ride noisy hoist to roof')+' · Blue lever for decoy',
   enabled:()=>!ride&&!pail.busy&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.sliding,
   onUse:()=>begin(i)
  })))
 }
 g.bus.on('reset',setup);
 g.bus.on('state',({state})=>{
  if(!ride&&!pail?.busy||!['dead','menu','complete'].includes(state))return;
  if(ride&&state!=='dead'&&p.alive&&p.mode==='scene')p.teleport(site.stops[ride.from]);
  stop()
 });
 function update(dt){
  if(!site||!dt||g.state!=='playing')return;
  art.root.visible=p.pos.distanceToSquared(site.deck[0])<180*180;
  if(!ride&&pail.busy){pail.update(dt);return}
  if(!ride){
   // Return the empty cradle to its rack, clear of both footpaths.
   const delta=3.2-art.cage.position.y;
   if(Math.abs(delta)>1e-5)place(site.deck[0].y+art.cage.position.y+Math.sign(delta)*Math.min(Math.abs(delta),dt*3));
   return
  }
  if(!p.alive||p.mode!=='scene'){stop();return}
  const {from:i,origin,y,call}=ride,j=1-i,t=ride.t+=dt;
  const {deck,stops}=site;
  const board=i?1.45:1,run=call+board,out=run+travel,exit=j?1.45:1;
  if(t<call){
   p.pos.lerpVectors(origin,stops[i],smooth(Math.min(1,t/.55)));
   place(y+(deck[i].y-y)*smooth(t/call))
  }else if(t<run){
   const k=(t-call)/board;
   place(deck[i].y,i?Math.min(1,k*6):0);
   p.pos.lerpVectors(stops[i],deck[i],smooth(Math.max(0,(k-.2)/.8)))
  }else if(t<out){
   p.pos.lerpVectors(deck[i],deck[j],smooth((t-run)/travel));
   place(p.pos.y)
  }else if(t<out+exit){
   const k=(t-out)/exit;
   place(deck[j].y,j?Math.min(1,k*6):0);
   p.pos.lerpVectors(deck[j],stops[j],smooth(Math.max(0,(k-.2)/.8)))
  }else{
   place(deck[j].y);
   arrive()
  }
 }
 return {update,get active(){return !!ride},get decoy(){return pail}}
}
