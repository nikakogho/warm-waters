// Iveria's rear glass car. Real floor pads behind independent landing
// shutters support the walking motor and checkpoints. Only the moving
// cab is drawn over a pad. Passing another stop never slices the view.
import * as T from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';

export const liftStops=[{h:0,name:'Lobby',key:'G'},{h:64,name:'Floor 19',key:'19'},{h:72,name:'Roof',key:'R'}];
const door=i=>'metal#door-iveria-lift-'+i;
const oak=0x845638,iron=0x293133,brass=0xc79651,milk=0xffebce,linen=0xe2d4bf;
const smooth=t=>t*t*(3-2*t);
const choices=i=>[0,1,2].filter(k=>k!==i);
const plane=-7.74;
export function buildHotelLift(B,C,s){
 function wall(x,z,y,w,h,d,visible=true){
  const p=s.at(x,z,y);
  C.box('metal',p.x,p.y,p.z,w,h,d,s.yaw);
  if(visible)B.box(x,s.y+y,z,w,h,d,L.metalWorn,iron,{skip:''})
 }
 for(const k of [-1,1]){
  wall(k*2.06,-9.8,0,.28,75.4,4.4);
  wall(k*1.55,plane,0,1.26,75.4,.28);
  B.box(k*1.96,s.y,-12.015,.11,75.4,.1,L.metal,brass)
 }
 wall(0,-11.78,0,3.86,75.4,.15,false);
 wall(0,-9.8,75.4,4.4,.21,4.4);
 for(let h=0;h<75;h+=4)B.box(0,s.y+h,-11.97,4.4,.08,.06,L.metal,iron);
 for(const [i,{h}] of liftStops.entries()){
  if(h)wall(0,-9.8,h-.14,4.4,.14,4.4,false);
  const next=liftStops[i+1]?.h??75.4;
  wall(0,plane,h+2.45,1.84,next-h-2.45,.28);
  // The thin ceiling over a stopped cab prevents jumping into the shaft.
  wall(0,-9.8,h+2.77,4.4,.12,4.4,false);
  const q=s.at(0,plane,h);
  C.box(door(i),q.x,q.y,q.z,1.86,2.45,.13,s.yaw);
  B.at(0,s.y+h,-7.59,0,()=>{
   for(const k of [-1,1]){
    B.box(k*.968,0,0,.095,2.52,.12,L.metal,brass);
    B.box(k*1.08,0,0,.025,2.6,.05,L.paint,milk,{em:.54})
   }
   B.box(0,2.45,0,2.04,.11,.12,L.metal,brass);
   B.box(0,2.62,0,1.26,.05,.07,L.paint,milk,{em:.8});
   B.box(1.37,1.07,0,.24,.51,.084,L.metal,brass);
   B.box(1.37,1.165,.053,.163,.163,.039,L.metal,iron);
   B.box(1.37,1.207,.076,.078,.078,.012,L.paint,milk,{em:.95})
  })
 }
}

function piece(materials,draw){
 const b=new Batch({chunk:0});draw(b);
 const mesh=b.build(null,materials,{shadow:false})[0];mesh.matrixAutoUpdate=true;
 return mesh
}
function makeLift(g,s){
 const mats=g.world.materials,root=new T.Group(),car=new T.Group();
 root.name='Iveria · panoramic lift';root.position.copy(s.at(0,0));root.rotation.y=s.yaw;
 root.add(car);g.scene.add(root);
 car.add(piece(mats,b=>{
  function box(x,y,z,w,h,d,tint,layer=L.metal,em=0){
   b.box(x,y,z,w,h,d,layer,tint,{skip:'',em})
  }
  box(0,-.125,-9.8,3.8,.13,3.83,iron);
  box(0,.005,-9.8,3.45,.005,3.47,0x77604e,L.ashlar);
  box(0,2.65,-9.8,3.84,.085,3.86,iron);
  box(0,2.624,-9.8,2.33,.025,2.31,linen,L.paint);
  box(0,0,-11.67,3.8,.78,.12,oak,L.planks);
  box(0,.75,-11.61,3.8,.067,.064,brass);
  box(0,.9,-11.47,3.67,.047,.051,brass);
  box(0,.92,-11.54,1.18,.65,.12,iron);
  for(const k of [-1,1]){
   box(k*1.51,0,-7.895,1.16,2.65,.096,oak,L.planks);
   box(k*.969,0,-7.94,.07,2.45,.043,brass);
   for(let j=0;j<5;j++)box(k*1.86,0,-8.28-.75*j,.11,2.65,.728,oak,L.planks);
   for(const h of [.17,.95,2.41])box(k*1.785,h,-9.81,.055,.041,3.65,brass);
   for(const z of [-8.36,-9.8,-11.24])box(k*1.722,.91,z,.18,.085,.075,iron);
   box(k*1.63,.955,-9.8,.064,.064,3.4,brass);
   box(k*1.29,2.59,-9.8,.12,.038,2.8,milk,L.paint,.94);
   box(0,2.59,-9.8+k*1.3,2.42,.038,.12,milk,L.paint,.94);
   box(k*1.58,.01,-9.8,.029,.005,3.24,brass);
   box(0,.01,-9.8+k*1.61,3.18,.005,.029,brass);
   box(k*1.18,.78,-11.65,.05,1.9,.055,brass);
   box(k*.54,.92,-11.47,.029,.65,.028,brass);
   box(k*.32,1.045,-11.46,.305,.257,.065,brass);
   box(k*.32,1.075,-11.418,.242,.197,.04,iron)
  }
  box(0,2.45,-7.89,1.91,.2,.11,brass)
 }));
 const glass=new T.Mesh(new T.PlaneGeometry(3.8,1.9),new T.MeshBasicMaterial({color:0x92bec6,
  transparent:true,opacity:.105,side:T.DoubleSide,depthWrite:false}));
 glass.position.set(0,1.72,-11.684);car.add(glass);
 const leaf=piece(mats,b=>{
  b.box(0,0,0,.92,2.45,.073,L.metal,0x968876,{skip:''});
  for(const x of [-.393,.393])b.box(x,.06,0,.023,2.34,.081,L.metal,brass);
  for(const y of [.16,2.26])b.box(0,y,0,.81,.032,.081,L.metal,brass)
 });
 function pair(parent,h,z){
  const panels=[leaf.clone(),leaf.clone()];parent.add(...panels);
  return t=>panels.forEach((m,i)=>m.position.set((2*i-1)*(.46+.945*t),h,z))
 }
 const doors=liftStops.map(({h})=>pair(root,h,plane)),inner=pair(car,0,-7.842);
 landingDisplay(root);
 const sign=buttonDisplay(car);
 return {root,car,doors,inner,sign}
}

// One atlas and one draw for the landing names.
function landingDisplay(root){
 if(!globalThis.document?.createElement)return;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;
 const ctx=canvas.getContext('2d');
 if(!ctx?.fillText)return;
 ctx.fillStyle='#14202a';ctx.fillRect(0,0,512,384);
 ctx.fillStyle='#ffdb9c';ctx.font='bold 49px sans-serif';ctx.textAlign='center';
 const xyz=[],uv=[];
 for(const [i,{h}] of liftStops.entries()){
  ctx.fillText(['G   /   LOBBY','19   /   SUITES','R   /   ROOF'][i],256,128*i+82);
  for(const [x,y] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   xyz.push((x-.5)*1.44,h+2.71+y*.36,-7.576);
   uv.push(x,1-(i+1-y)/3)
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 root.add(new T.Mesh(geo,new T.MeshBasicMaterial({map,toneMapped:false})))
}

function buttonDisplay(car){
 if(!globalThis.document?.createElement)return ()=>{};
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=260;
 const ctx=canvas.getContext('2d');
 if(!ctx?.strokeRect)return ()=>{};
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;
 const panel=new T.Mesh(new T.PlaneGeometry(1.024,.52),new T.MeshBasicMaterial({map,toneMapped:false}));
 panel.position.set(0,1.247,-11.389);car.add(panel);
 let last;
 return (i,to)=>{
  if(last===i+':'+to)return;
  last=i+':'+to;ctx.fillStyle='#101a20';ctx.fillRect(0,0,512,260);
  ctx.fillStyle='#f6ddab';ctx.font='bold 38px sans-serif';ctx.textAlign='center';
  ctx.fillText(to==null?'IVERIA   /   '+liftStops[i].name.toUpperCase():'TO   '+liftStops[to].name.toUpperCase(),256,56);
  for(const [j,k] of choices(i).entries()){
   const x=j?414:98;
   ctx.strokeStyle=ctx.fillStyle=k===to?'#fff8d7':'#d7aa67';
   ctx.lineWidth=4;ctx.strokeRect(x-81,89,162,147);
   ctx.font='bold 60px sans-serif';ctx.fillText(liftStops[k].key,x,183);
   ctx.font='bold 24px sans-serif';ctx.fillText(liftStops[k].name.toUpperCase(),x,119)
  }
  map.needsUpdate=true
 }
}

const OPEN=.87;
export function installHotelLift(g){
 const s=g.world.uptown?.iveria;
 if(!s)return {active:false};
 const p=g.player,levels=liftStops.map(v=>v.h);
 let model,from=0,to=0,phase='open',y=0,t=0,rider=false,duration=0,restoreCab=true,near=false;
 const off=[];
 const local=()=>s.local(p.pos.x,p.pos.z);
 function clear(i){
  const [x,z]=local();
  if(!rider&&Math.abs(p.pos.y-s.y-levels[i])<2.8&&Math.abs(x)<2.18&&z<-7.2&&z>-12.3)return false;
  return !g.ai?.enemies?.some(e=>{
   if(!e.alive||!e.pos||Math.abs(e.pos.y-s.y-levels[i])>2.6)return false;
   const [a,b]=s.local(e.pos.x,e.pos.z);
   return Math.abs(a)<2.18&&b<-7.2&&b>-12.3
  })
 }
 function inside(i){
  const [x,z]=local();
  return Math.abs(x)<1.92&&z<-8.18&&z>-11.8&&Math.abs(p.pos.y-s.y-levels[i])<.45
 }
 function pose(){
  const fraction=phase==='open'?1:phase==='closing'?1-smooth(t/OPEN):phase==='opening'?smooth(t/OPEN):0;
  model.car.position.y=y;
  model.doors.forEach((set,i)=>set(i===from?fraction:0));
  model.inner(fraction);model.sign(from,phase==='open'?null:to)
 }
 function land(i){
  y=levels[i];from=to=i;phase='open';t=0;
  for(let k=0;k<3;k++)g.physics.setPart(door(k),k!==i);
  if(rider){
   p.pos.y=s.y+y;p.vel.set(0,0,0);
   if(p.mode==='scene'){p.mode='walk';p.grounded=true}
   rider=false;g.city.requestSave?.()
  }
 }
 function depart(i,aboard){
  rider=aboard;
  if(!clear(from)){
   rider=false;g.ui?.toast?.('Lift door obstructed','warn');return
  }
  if(rider){
   p.mode='scene';p.grounded=false;p.sprinting=false;p.speed=0;p.vel.set(0,0,0);
   g.ui?.toast?.('Riding to '+liftStops[i].name+' · look around')
  }
  to=i;t=0;phase='closing';duration=1.4+Math.abs(levels[from]-levels[to])/7;
  g.physics.setPart(door(from),true)
 }
 function advance(dt){
  if(phase==='open')return;
  t+=dt;
  if(phase==='closing'){
   if(t>=OPEN){phase='moving';t=0}
  }else if(phase==='moving'){
   const u=Math.min(1,t/duration);
   // 0.8 s quadratic starts and stops, constant speed between.
   const a=.8/duration;
   const v=(u<a?u*u/(2*a):u>1-a?1-a-(1-u)**2/(2*a):u-a/2)/(1-a);
   y=levels[from]+(levels[to]-levels[from])*v;
   if(rider){p.pos.y=s.y+y;p.vel.set(0,0,0)}
   if(u>=1){from=to;phase='opening';t=0}
  }else if(t>=OPEN){
   const aboard=rider;land(to);
   if(aboard||near)g.audio?.playAt?.('ui_confirm',s.at(0,-7.5,y+1.5));
   if(aboard)g.ui?.toast?.(liftStops[from].name+' · turn around to exit','good')
  }
 }
 function usable(){
  return p.alive&&p.mode==='walk'&&p.grounded&&!p.sliding&&!p.handsBusy&&!p.carrying&&
   !g.vehicles?.mine&&!g.metro?.active&&!g.city.chapters?.inside&&!g.story?.talking&&!p.blocked
 }
 function escort(){
  return g.city.secondKey?.active||g.city.honestFrame?.active||g.city.prisons?.active||g.city.extraction?.active||g.city.fatherRide?.active
 }
 function add(i,key,pos,radius,ready,use){
  const valid=()=>usable()&&Math.abs(p.pos.y-s.y-levels[i])<.45&&p.pos.distanceToSquared(pos)<radius**2;
  off.push(p.addInteractable({id:'iveria-'+i+'-'+key,kind:'lift-panel',pos,radius,once:false,
   enabled(){this.deny=null;return valid()&&ready(this)},
   onUse(){if(this.enabled()&&!this.deny)use()}
  }))
 }
 function connect(){
  for(const [i,h] of levels.entries()){
   add(i,'call',s.at(1.37,-7.45,h+.26),2.1,item=>{
    if(local()[1]<-7.62||phase==='open'&&from===i)return false;
    item.text='Call lift · '+liftStops[i].name;
    if(phase!=='open')item.deny=to===i?'Lift arriving':'Lift in use';
    return true
   },()=>depart(i,false));
   for(const [j,k] of choices(i).entries()){
    add(i,'to-'+k,s.at(j?.32:-.32,-11.39,h+.23),3.72,item=>{
     if(phase!=='open'||from!==i||!inside(i))return false;
     const [x,z]=local(),angle=p.yaw-s.yaw;
     if(Math.cos(angle)<.05||Number(x-(z+11.39)*Math.tan(angle)>0)!==j)return false;
     if(escort())item.deny='Finish the escort before using the lift';
     item.text='Ride to '+liftStops[k].name+' · aim left or right';
     return true
    },()=>depart(k,true))
   }
  }
 }
 function reset(){
  while(off.length)off.pop()();
  if(rider&&p.mode==='scene')p.mode='walk';
  rider=false;near=false;restoreCab=true;phase='open';from=to=0;t=y=0;
  if(model)model.root.visible=false;
  for(let i=0;i<3;i++)g.physics.setPart(door(i),true)
 }
 g.bus.on('reset',reset);
 function update(dt){
  const d=(p.pos.x-s.x)**2+(p.pos.z-s.z)**2;
  if(!rider&&phase==='open'&&d>145**2){
   if(near){while(off.length)off.pop()();near=false;model.root.visible=false}
   return
  }
  if(near&&phase==='open'&&!restoreCab)return;
  if(!near){
   model??=makeLift(g,s);near=true;model.root.visible=true;
   connect()
  }
  if(restoreCab){
   const [x,z]=local();
   const i=Math.abs(x)<2.16&&z<-7.15&&z>-12.3?levels.findIndex(h=>Math.abs(s.y+h-p.pos.y)<2.6):-1;
   land(i<0?0:i);restoreCab=false
  }
  if(rider&&(!p.alive||p.mode!=='scene'))rider=false;
  advance(dt);pose()
 }
 return {update,restore:reset,get active(){return rider},get state(){return {from,to,phase,y,rider}}}
}
