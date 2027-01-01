// Delivery 38. +Z faces the avenue. The shell owns all solids, including
// two plinths, the sales desk and a parked family saloon.
import * as T from 'three';
import {goodsBatch} from './goods-batch.js';
import {sedan} from '../vehicles/sedan.js';
import {Civilians} from '../story/civilians.js';

const ink=0x102e35,oak=0xa8623b,ivory=0xf6ebd6,gold=0xd59a48,red=0xad2924,blue=0x244c7d;
const half=Math.PI/2;
function prints(){
 const sheet=globalThis.document?.createElement('canvas');
 if(!sheet)return;
 sheet.width=1024;sheet.height=768;
 const a=sheet.getContext('2d');
 if(!a?.fillText)return;
 const rect=(color,...args)=>{a.fillStyle=color;a.fillRect(...args)};
 const oval=(color,x,y,w,h)=>{a.fillStyle=color;a.beginPath();a.ellipse(x,y,w,h,0,0,Math.PI*2);a.fill()};
 const type=(s,x,y,size,width,color='#fff3d7')=>{
  a.fillStyle=color;a.font='bold '+size+'px sans-serif';a.textAlign='center';a.fillText(s,x,y,width)
 };
 const dark='#123037',cream='#fff3d7',honey='#ffc068',rust='#b83027';
 rect(cream,0,0,1024,768);
 rect(dark,0,0,1024,128);rect(honey,0,12,1024,4);rect(honey,0,112,1024,4);
 type('ავტოსალონი',317,86,78,550);type('DELIVERY',699,79,35,148);
 rect(honey,795,0,168,128);type('38',879,101,107,150,dark);
 const labels=[
  ['38','რიგი',dark],['ГРАНИТ','АВТОПАРК',dark],['გასასვლელი','SERVICE','#17675a'],['!','ALARM',rust],
  ['01','RED  /  CLOTH',rust],['02','BLUE  /  LEATHER','#214674'],['✓','READY','#146454'],['39','რიგი',dark]
 ];
 labels.forEach(([top,bottom,bg],i)=>{
  const x=i%4*256,y=128+Math.floor(i/4)*160;
  rect(bg,x,y,256,160);type(top,x+128,y+98,99,227,honey);
  type(bottom,x+128,y+139,30,226)
 });
 // Four dated handover prints. The same officer returns for the last three.
 for(let i=0;i<4;i++){
  a.save();a.translate(i*256,448);
  const paint=['#b24532','#d5c9ad','#355d54','#333c4b'][i];
  rect('#ffefd3',0,0,256,256);rect(['#d9aa82','#81aaa7','#b3ccd2','#d6a583'][i],9,9,238,192);
  rect('#597073',9,89,238,56);rect('#968676',9,145,238,57);
  for(let j=0;j<7;j++)rect('#36535a',14+j*34,96,28,37);
  oval('#473f39',139,179,101,10);
  a.fillStyle=paint;a.beginPath();a.moveTo(22,170);a.lineTo(24,137);a.lineTo(70,124);
  a.lineTo(96,93);a.lineTo(169,93);a.lineTo(196,125);a.lineTo(227,139);a.lineTo(231,170);a.fill();
  rect('#203442',99,98,67,24);rect('#fff6db',25,141,21,8);
  for(const x of [65,189]){oval('#21232a',x,166,20,20);oval('#d9d0b8',x,166,12,12)}
  for(const x of [102,144]){
   const officer=x===144&&i>0,suit=officer?'#445137':x===102?'#18374a':'#933a32';
   oval('#3a3531',x,190,18,4);rect('#222933',x-12,139,10,51);rect('#222933',x+2,139,10,51);
   rect(suit,x-17,90,34,57);oval('#372c28',x,73,14,18);oval('#e8bb99',x,78,11,15);
   if(officer){rect(suit,x-16,60,32,10);rect('#222b31',x-16,69,34,4);rect(honey,x-2,62,5,5);rect(honey,x-12,100,9,4)}
   rect(suit,x-20,111,40,10)
  }
  rect(honey,118,116,10,8);type(['2018','04 / 03','04 / 04','04 / 05'][i],128,240,26,194,dark);a.restore()
 }
 const t=new T.CanvasTexture(sheet);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return t
}

function furnishings(g,site){
 const room=new T.Group();room.name='Delivery 38';room.position.copy(site.at(0,0));room.rotation.y=site.yaw;
 const map=prints(),props=goodsBatch(true),labels=goodsBatch(true),{box}=props;
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.68});
 const print=new T.MeshBasicMaterial({map:map??null,vertexColors:true});
 function tile(batch,x,y,z,w,h,id,yaw=0){
  const panel=new T.PlaneGeometry(w,h),uv=panel.attributes.uv;
  const [l,t,r,b]=id<0?[0,0,1024,128]:id<8?[id%4*256,128+Math.floor(id/4)*160,256,160]:[(id-8)*256,448,256,256];
  for(let i=0;i<4;i++)uv.setXY(i,(l+3+(r-6)*uv.getX(i))/1024,1-(t+3+(b-6)*(1-uv.getY(i)))/768);
  batch.add(panel,x,y,z,0xffffff,0,yaw,0,true)
 }
 const panel=(...args)=>tile(labels,...args);
 const mesh=(geo,mat,name)=>{
  const m=new T.Mesh(geo,mat);m.name=name;m.receiveShadow=true;room.add(m);return m
 };
 box(-2,5.1,-16.4,21.8,1.55,.16,ink);
 panel(-2,5.1,-16.307,12.1,1.48,-1);
 for(const x of [-10.6,6.6])for(let j=0;j<3;j++)box(x,.26*j+4.84,-16.306,3.95,.052,.022,gold);
 // Portraits climb the gallery stairs.
 for(let j=0;j<4;j++){
  const z=-20-j*1.95,y=2.35+j*.68;
  box(9.77,y,z,.11,1.57,1.57,oak);box(9.7,y,z,.04,1.5,1.5,gold);
  panel(9.673,y,z,1.42,1.42,8+j,-half)
 }
 // Fluted counter and brass kick strip, receipts, screen, ceramic cup.
 box(-10,.51,-22,1.97,.91,.77,ink);box(-10,.963,-22,2,.074,.8,ivory);
 for(let i=0;i<25;i++)box(-10.945+.079*i,.53,-21.604,.045,.81,.035,oak);
 box(-10,.102,-21.602,2,.08,.05,gold);
 box(-10.51,1.025,-22,.39,.05,.21,ink);box(-10.51,1.18,-22,.055,.32,.055,ink);
 box(-10.51,1.37,-22,.55,.35,.057,ink);box(-10.51,1.37,-22.032,.51,.31,.013,blue);
 box(-9.83,1.027,-21.92,.32,.05,.37,ivory,0,.18);
 for(let i=0;i<5;i++)box(-9.84,1.055,-21.99+.038*i,.19,.005,.006,ink,0,.18);
 props.vessel(-9.32,1,-22.04,[[0,0],[.044,0],[.055,.126],[.046,.126],[.042,.11],[0,.11]],ivory);
 props.ring(-9.262,1.067,-22.04,.033,.009,ivory,0);
 for(const p of [site.blue,site.invoice]){
  const [x,z]=site.local(p);
  box(x,.06,z,.64,.12,.64,ink);box(x,.55,z,.45,.93,.45,oak);
  box(x,1.04,z,.65,.12,.65,ink);
  box(x,1.34,z,.64,.48,.05,gold);
  panel(x,1.34,z+.03,.61,.43,p===site.blue?5:1);
  panel(x,1.34,z-.03,.61,.43,p===site.blue?5:1,Math.PI);
  if(p===site.blue)for(let j=0;j<4;j++)box(x-.21+j*.14,1.12,z+.17,.126,.033,.189,[blue,0x182740,0x42658e,0x6487a3][j]);
  else box(x,1.114,z+.157,.35,.025,.23,ivory)
 }
 box(-13.72,1.57,-26,.13,1.85,1.4,ink);panel(-13.64,1.92,-26,1.27,.79,4,half);
 for(let i=0;i<7;i++)box(-13.63,1.18,-26.52+i*.17,.062,.54,.15,i%2?red:0x842629);
 box(-11.6,2.66,-32.83,2,1.26,.33,gold);
 panel(-11.6,2.66,-32.66,1.9,1.16,0);
 box(4,1.45,-17.06,.15,2.55,.19,ink);
 box(4,2.05,-17.18,.93,.61,.12,ivory);
 panel(4,2.05,-17.245,.88,.56,3,Math.PI);
 box(4,1.4,-17.18,.31,.35,.15,gold);
 props.vessel(4,1.4,-17.25,[[.097,0],[.097,.074],[.082,.086],[0,.086]],red,16,-half);
 box(0,3.995,-17.607,2.66,.57,.04,ink);
 panel(0,3.995,-17.63,2.53,.51,2,Math.PI);
 // Removable stamps sit on the cards.
 const stamp=(x,y,z,yaw=0,id=6,w=.47,h=.29)=>{
  const b=goodsBatch(true);tile(b,x,y,z,w,h,id,yaw);return mesh(b.finish(),print,'Collection stamp')
 };
 const first=stamp(-13.59,1.15,-26,half),second=stamp(6,1.18,-25.955),next=stamp(-11.6,2.66,-32.62,0,7,1.91,1.17);
 const body=sedan(0xd7b376,'saloon'),car=mesh(body,body.userData.material?.clone()??solid,'Customer 38');
 const [x,z]=site.local(site.family);
 car.position.set(x,0,z);car.castShadow=true;
 body.computeBoundingBox();
 const roof=body.boundingBox.max.y;
 for(const k of [-1,1]){
  props.ring(x+k*.129,roof+.1,z,.139,.034,red,0);
  box(x+k*.112,roof+.01,z+.231,.087,.019,.48,red,0,k*.33)
 }
 box(x,roof+.084,z,.156,.14,.14,red);
 mesh(props.finish(),solid,'Sales furniture');mesh(labels.finish(),print,'Dealer enamel and delivery photographs');
 g.scene.add(room);
 const fob=goodsBatch(true);
 fob.ring(0,-.034,0,.039,.006,gold,0);
 fob.box(0,-.112,0,.068,.092,.029,red);fob.box(0,-.18,0,.023,.062,.016,ivory);
 const key=new T.Mesh(fob.finish(),solid);key.name='Customer 38 keys';g.scene.add(key);
 return {key,update(s){first.visible=s.tags>=1;second.visible=s.tags>=2;next.visible=!!s.delivered},
  dispose(){
   room.removeFromParent();key.removeFromParent();key.geometry.dispose();
   for(const child of room.children)child.geometry.dispose();
   if(car.material!==solid)car.material.dispose();solid.dispose();print.dispose();map?.dispose()
  }}
}

// The sales aisle and alcove never cross the driving lane or guard walk.
// Only progress along these paths is saved.
const people=[
 ['Saleswoman',1,3,-10.5,-23.1,-11,-29.7,-10.42,-31.8],
 ['Customer 38',4,4,-11.96,-30.2,-11.96,-30.2,-11.85,-31.8],
 ['Customer',3,8,-12.79,-29.35,-12.79,-29.35,-12.9,-31.65]
];
const face=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
const fraction=x=>Number.isFinite(x)?T.MathUtils.clamp(x,0,1):0;
export function showroomArt(g,site,s){
 const paths=people.map(([,,,x,z,u,v,m,o])=>[site.at(x,z),site.at(u,v),site.at(m,o)]);
 const right=new T.Vector3(),left=new T.Vector3(),from=new T.Vector3();
 let set,cast=[],roster;
 function clear(){
  for(const q of cast){
   const i=roster.indexOf(q);
   if(i>=0)roster.splice(i,1);
   q.offAid?.();if(!q.actor.gone)q.actor.dispose()
  }
  roster=null;cast=[]
 }
 function dispose(){clear();set?.dispose();set=null}
 function spawn(a){
  roster=g.story.civilians;
  cast=people.map(([who,variant,outfit],i)=>{
   const id='showroom-38-'+i,actor=g.actors.spawn('civilian',{id,variant,outfit});
   actor.setWeaponVisible(false);actor.root.name=who;
   const pos=actor.root.position.copy(paths[i][0]);
   const q={id,who,actor,pos,home:paths[i][0],state:'safe',yaw:site.yaw,path:[]};
   roster.push(q);return q
  });
  // Story's ray, blast and aid rules use this roster. If streamed out
  // while wounded, recreate the same aid prompt when returning.
  if(a.wounds?.length){
   const aid=new Civilians(g,()=>{});
   aid.list=roster;aid.restoreWounds(a.wounds.filter(id=>cast.some(q=>q.id===id)))
  }
 }
 function update(dt){
  const dist=g.player.pos.distanceToSquared(site.counter);
  if(dist>180**2){if(set)dispose();return}
  set??=furnishings(g,site);set.update(s);
  if(dist>110**2||!g.story?.civilians||!g.actors?.spawn||!g.story.roaming||g.replayId||g.city?.chapters?.running){
   if(cast.length)clear();set.key.visible=false;return
  }
  const a=s.art??={};
  if(roster!==g.story.civilians||cast.some(q=>q.actor.gone||!roster.includes(q))){
   clear();spawn(a)
  }
  const [seller,buyer]=cast;
  if(!a.wounds||cast.some(q=>!!q.wounded!==a.wounds.includes(q.id))){
   a.wounds=cast.filter(q=>q.wounded).map(q=>q.id)
  }
  const active=s.handover&&!s.alarm&&!a.wounds.length;
  const len=paths[0][0].distanceTo(paths[0][1]);
  a.walk=s.delivered?1:fraction(fraction(a.walk)+(active?dt*1.55/len:0));
  const retreat=a.retreat??=[0,0,0];
  for(let i=0;i<cast.length;i++){
   const q=cast[i],[start,end,safe]=paths[i];
   from.lerpVectors(start,end,a.walk);
   const d=from.distanceTo(safe);
   const running=s.alarm&&!q.wounded&&retreat[i]<1;
   retreat[i]=fraction(fraction(retreat[i])+(running?dt*3.1/d:0));
   q.pos.lerpVectors(from,safe,retreat[i]);
   const walking=i===0&&active&&a.walk<1;
   const look=running?safe:walking?end:i===0?(a.walk===1?buyer.pos:site.counter):seller.pos;
   q.actor.root.rotation.y=q.yaw=face(q.pos,look);
   q.actor.setMove(running?3.1:walking?1.55:0,0,q.wounded||s.alarm&&!running)
  }
  if(active&&a.walk===1&&!s.delivered&&seller.pos.distanceTo(buyer.pos)<1.25){
   if(!a.pass){seller.actor.play('point');buyer.actor.play('talk')}
   a.pass=fraction(fraction(a.pass)+dt/1.1);
   if(a.pass===1){
    s.delivered=true;
    if(dist<25**2)g.ui?.subtitle?.('Customer 38','Two winters. I can finally take the bus timetable off the fridge.',5);
    g.city?.requestSave?.()
   }
  }
  // Follow the actual wrist transforms, including while walking or hiding.
  set.key.visible=!!(s.handover||s.delivered);
  if(set.key.visible){
   seller.actor.hand(false,right);buyer.actor.hand(true,left);
   const t=s.delivered?1:s.alarm?0:fraction(a.pass);
   set.key.position.lerpVectors(right,left,t);set.key.position.y+=.16*Math.sin(t*Math.PI);
   set.key.rotation.y=site.yaw
  }
 }
 return {update,restore:dispose,dispose}
}
