import {installGoods,goodsMaterial} from './shop-goods.js';
import {shopRoom,clockHands,roomClock} from './shop-room.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {locationsFor} from './shop-sites.js';
import {createMarket} from './shop-market.js';
import {createCounterPanel} from './shop-ui.js';

function storefront(g,s,material){
 const inside=s.yaw!==undefined;
 const root=new T.Group(),sign=document.createElement('canvas');
 const y=g.world.groundAt(s.x,s.z);
 root.position.set(s.x,y,s.z);root.rotation.y=s.yaw??(s.dir>0?0:Math.PI);
 const nx=Math.sin(root.rotation.y),nz=Math.cos(root.rotation.y);
 root.name='Counter · '+s.name;g.scene.add(root);
 sign.width=768;sign.height=inside?384:192;
 const a=sign.getContext('2d');
 a.fillStyle=s.color;a.fillRect(0,0,768,192);
 a.strokeStyle=a.fillStyle='#fff2cd';a.lineWidth=4;a.strokeRect(9,9,750,174);
 a.textAlign='center';a.font='bold 76px sans-serif';a.fillText(s.ka,384,95,704);
 a.font='600 45px Warm Sans, sans-serif';const title=inside&&s.id==='arms'?'Workshop':inside&&s.id==='house'?'The blue key':s.label;
 a.fillText(title.toUpperCase(),384,156,702);
 const texture=new T.CanvasTexture(sign);texture.colorSpace=T.SRGBColorSpace;
 const front=new T.PlaneGeometry(4.12,inside ? .72 : 1.03);
 front.translate(0,inside?2.85:3.01,inside?2.82:.33);
 const signs=[front];
 if(inside){
  // The two back boards and street sign use one draw and one texture.
  const notices={
   house:['THE BLUE KEY','Leave a note','Rest here','IN THE DRAWER','Field dressings','Spare rounds'],
   bread:['FROM THE OVEN','Shoti   5','Khachapuri   13','FLOUR DELIVERY','Leave empty sacks','by the counter'],
   med:['FIRST AID','Dressings   35','Wound care','NIGHT WINDOW','Please come in','We are here'],
   car:['GIORGI','Body repairs','Wreck recovery','COLLECTION','Bring your keys','One car per bay'],
   arms:['WORKSHOP','Parts and tools','Repairs','AFTER HOURS','Ask for the','old catalogue']
  }[s.id];
  const uv=front.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,.5+.5*uv.getY(i));
  for(let i=0;i<2;i++){
   const left=i*384;
   a.fillStyle='#543821';a.fillRect(left,192,384,192);
   a.fillStyle='#233732';a.fillRect(left+8,200,368,176);
   a.strokeStyle='#b5a477';a.lineWidth=1;a.strokeRect(left+14,206,356,164);
   for(let j=0;j<3;j++){
    a.font=j?'italic 32px Georgia':'bold 25px sans-serif';
    a.fillStyle=j?'#f5edd7':'#e7be77';
    a.fillText(notices[i*3+j],left+192,248+46*j,335)
   }
   const panel=new T.PlaneGeometry(1.54,.77);
   panel.translate((i?1:-1)*1.24,1.98,-1.24);
   const tex=panel.attributes.uv;
   for(let k=0;k<tex.count;k++)tex.setXY(k,.5*(i+tex.getX(k)),.5*tex.getY(k));
   signs.push(panel)
  }
 }
 root.add(new T.Mesh(mergeGeometries(signs),new T.MeshBasicMaterial({map:texture})));
 // Bake the static woodwork and wares into a single vertex-coloured draw.
 const pieces=[];
 function box(x,y,z,w,h,d,color,rx=0,rz=0){
  const shape=new T.BoxGeometry(w,h,d),c=new T.Color(color);
  shape.rotateX(rx);shape.rotateZ(rz);shape.translate(x,y,z);
  const rgb=new T.BufferAttribute(new Float32Array(shape.attributes.position.count*3),3);
  for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,c.r,c.g,c.b);
  shape.setAttribute('color',rgb);pieces.push(shape)
 }
 const cream='#fff0c7',wood='#825130',ink='#332925';
 if(inside)shopRoom(box,s);
 else box(0,1.15,-1.32,4.04,3.28,.16,ink);
 box(0,.31,inside?-.24:-.66,4,1.37,inside ? .55 : 1.32,wood);
 box(0,1,-.22,4.12,.09,.62,'#dcab78');
 for(let i=-7;i<=7;i++)box(i*.26,.36,0,.24,1.1,.08,i%2?s.color:wood);
 box(0,.22,.04,4.02,.1,.07,cream);
 if(!inside)for(const side of [-1,1])box(side*1.98,1.73,-.07,.1,1.45,.13,wood);
 if(!inside)for(let j=0;j<15;j++){
  const color=j%2?s.color:cream;
  box((j-7)*.278,2.48,-.56,.28,.055,1.92,color,.19);
  box((j-7)*.278,2.22,.38,.28,.17,.05,color)
 }
 const updateGoods=installGoods(root,s.id,inside,material);
 if(inside)clockHands(box);
 const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));
 mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);root.visible=false;
 const clock=inside?roomClock(mesh.geometry):null;
 let actor;
 function show(distance2){
  const near=distance2<94**2;
  if(near)updateGoods(distance2);
  root.visible=near;
  if(near&&clock)clock(g.city.weather.hour);
  if(near&&!actor){
   actor=g.actors.spawn('civilian',{id:'clerk-'+s.id,variant:s.variant});
   actor.root.position.set(s.x-.79*nx,y,s.z-.79*nz);actor.setWeaponVisible(false);actor.play('idle')
  }
  if(actor){
   actor.root.visible=near;
   if(near){
    const f=actor.root.position,p=g.player.pos;
    actor.root.rotation.y=Math.atan2(f.x-p.x,f.z-p.z)
   }
  }
 }
 return {show,pos:new T.Vector3(s.x+.18*nx,y,s.z+.18*nz)}
}
function insideCounter(s,p){
 const dx=p.x-s.x,dz=p.z-s.z,sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
 const forward=dx*sn+dz*cs;
 return forward>.12&&forward<2.52&&Math.abs(dx*cs-dz*sn)<2.1
}
export function installShops(g){
 const market=createMarket(g);
 // Keep a visiting dealer's offers on this panel visit only. The city
 // market still owns the regular stalls and their shared locker.
 const panel=createCounterPanel(g,{
  offers:site=>(site.market??market).offers(site),
  trade:(site,key)=>(site.market??market).trade(site,key)
 });
 const locations=locationsFor(g.world.uptown);
 const material=goodsMaterial();
 const stalls=locations.map(site=>({...storefront(g,site,material),site}));
 const p=g.player;
 g.bus.on('reset',()=>{
  for(const {site,pos} of stalls)p.addInteractable({
   kind:'shop',id:site.id,pos,once:false,low:true,radius:2.65,text:'Visit '+site.label,
   enabled:()=> !g.city.home?.atCounter?.(site.id)&&(site.yaw===undefined||insideCounter(site,p.pos))&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.binoculars,
   onUse(){
    if(g.city.home?.atCounter?.(site.id))return;
    if(!g.canTravel()||g.city.occupation?.wanted){g.ui.toast('Lose your pursuers before trading','warn');return}
    panel.enter(site);
   }
  })
 });
 return {locations,get open(){return panel.open},snapshot:market.snapshot,restore:market.restore,
  openCounter(site,customMarket){
   if(panel.open||g.state!=='playing')return false;
   panel.enter({...site,market:customMarket});
   return panel.open
  },
  update(dt){
   if(dt<=0)return;
   for(const {show,pos} of stalls)show(pos.distanceToSquared(p.pos))
  }}
}
