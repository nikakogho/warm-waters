// Needle Co-op and the newspaper. The controller owns delivery, the negative
// and the durable s.shop record. Neither service resolves a mission objective.
import * as T from 'three';
import {goodsBatch} from './goods-batch.js';
import {frameJPEG} from './frame-camera.js';

const PRICE=28;
export function frameShop(g,site,s){
 const {city:c,player:p}=g;
 const day=()=>Math.floor(c.weather.time/24);
 const roaming=()=>g.mission.id==='stairs'&&g.story.roaming&&!g.replayId&&!g.metro?.active&&
  !c.chapters?.running&&!c.chapters?.inside;
 const ready=pos=>roaming()&&g.state==='playing'&&p.alive&&p.grounded&&p.mode==='walk'&&!p.handsBusy&&
  !p.healing&&!p.blocked&&!p.carrying&&!p.binoculars&&!g.vehicles?.mine&&p.pos.distanceToSquared(pos)<1.85**2;
 const quiet=()=>g.ai.alert==='calm'&&!c.life?.alerted&&!c.occupation?.wanted&&!c.occupation?.inspection?.active;
 const supply=()=>s.delivered==='truck'||s.delivered==='roll';
 function status(){
  if(!s.shop.claimed)return 'First dressing free';
  if(s.delivered==='roll')return 'Last offcut used';
  return s.shop.lastDay>=day()?'More cloth tomorrow':'Field dressing · ₾'+PRICE
 }
 function denial(){
  if(!quiet())return 'Return when the street is quiet';
  if(s.shop.claimed&&(s.delivered!=='truck'||s.shop.lastDay>=day()))return status();
  if(p.medkits>=p.maxMedkits)return 'Pouch full';
  if(s.shop.claimed&&c.progression.cash<PRICE)return 'Need ₾'+PRICE+' for thread and gauze';
  return null
 }
 function report(){
  const q=site.gate;
  if(c.war?.active?!c.war.holds(q,q.district):c.territories?.liberated(q.district))return 'Checkpoint liberated';
  const staffed=c.occupation?.inspection?.checkpoint?.staffed(q);
  return staffed==null?'No report from the gate':staffed?'Checkpoint staffed · expect an inspection':'Checkpoint unstaffed · patrols may return'
 }
 let stitches=0;
 function sew(){
  if(!supply()||!ready(site.service)||denial())return;
  if(s.shop.claimed&&!c.progression.spend(PRICE))return;
  s.shop.claimed=true;s.shop.lastDay=day();
  p.medkits++;stitches=1.4;
  g.audio?.play?.('pickup');
  g.ui?.toast?.('Dali sewed a dressing · '+p.medkits+' / '+p.maxMedkits,'good');
  c.requestSave?.()
 }
 const off=[];
 function bind(){
  for(const remove of off.splice(0))remove?.();
  off.push(p.addInteractable({id:'frame-sew',kind:'frameShop',pos:site.service,radius:1.85,hold:1.65,once:false,
   enabled(){
    if(!supply()||!ready(site.service))return false;
    this.text='Sew field dressing · '+(s.shop.claimed?'₾'+PRICE:'free');this.deny=denial();return true
   },
   onUse:sew
  }));
  off.push(p.addInteractable({id:'frame-audit',kind:'frameShop',pos:site.audit,radius:1.85,hold:.4,once:false,
   text:'Read the latest gate report',enabled:()=>s.published&&ready(site.audit),
   onUse(){if(s.published&&ready(site.audit))g.ui?.subtitle?.('Press desk',report(),5)}
  }))
 }
 bind();g.bus.on('reset',bind);
 const mounts=new Map();
 function restore(){
  for(const art of mounts.values())art.dispose();
  mounts.clear();stitches=0
 }
 function update(dt){
  if(g.simOnly||!globalThis.document||!g.scene)return;
  stitches=Math.max(0,stitches-dt);
  for(const id of ['intro','press','audit','shop','service']){
   const pos=site[id],near=pos&&p.pos.distanceToSquared(pos)<48**2&&roaming()&&
    (id!=='audit'||s.published)&&(id!=='service'||supply());
   const key=id==='shop'||id==='service'?s.delivered:id==='press'?s.published:true;
   let art=mounts.get(id);
   if(art&&(!near||key!==art.key)){art.dispose();mounts.delete(id);art=null}
   if(!near)continue;
   if(!art){
    const yaw=id==='intro'?site.introYaw:id==='press'||id==='audit'?site.pressYaw:site.shopYaw;
    art=stall(g,id,pos,yaw,key,s);mounts.set(id,art)
   }
   art.animate?.(stitches)
  }
 }
 return {update,restore,get locations(){
  if(!roaming())return [];
  const rows=[];
  function add(id,pos,label,status,summary){
   rows.push({id:'frame-'+id,x:pos.x,z:pos.z,district:site.gate.district,label,status,summary})
  }
  if(supply())add('sew',site.service,'Needle Co-op',status(),s.delivered==='truck'?
   'Dali sews one dressing each day. First free, then ₾28.':'One rescued roll gives Dali enough spare cloth for one free dressing.');
  if(s.published)add('audit',site.audit,'Press desk','Gate reports','Read the latest staffing report at the newspaper table.');
  return rows
 }}
}

const paper=0xead5aa,red=0xb3372a,wood=0x794d35,ink=0x172b2b,brass=0xe3a547,green=0x176251;
const copy={
 intro:['ONE HONEST FRAME','GRANIT  /  INVENTORY 41','EMPTY','Photo wanted','White cuff  +  red cloth  +  tailboard','PRESS     •     NEEDLE CO-OP'],
 press:['პრესა   /   PRESS','PHOTOGRAPH DESK','NEGATIVES','Slip the film into the slot','One Honest Frame','RUSTAVELI   /   CITY EDITION'],
 audit:['GATE REPORTS','FIELD NOTES     /     41','ON DUTY?','Today’s checkpoint watch','Reports from the street','PRESS   •   READER TABLE'],
 shop:['ატელიე   /   NEEDLE CO-OP','DALI     /     MACHINIST','CLOTH NEEDED','Our rolls are on that lorry','Bring what you can carry','RUSTAVELI   /   WORKROOM'],
 service:['კერვა   /   SEWING','DALI     /     MACHINIST','DRESSINGS','First dressing free','One a day   /   ₾28 after the first','NEEDLE CO-OP']
};
function notice(id,key,s){
 const canvas=document.createElement('canvas');canvas.width=896;canvas.height=512;
 const ctx=canvas.getContext('2d'),sewing=id==='shop'||id==='service',published=id==='press'&&key;
 const rows=[...copy[id]],accent=sewing?'#166150':'#8f3227',dark='#1a2a2b',cream='#f7e5c4';
 if(id==='shop'&&key)rows.splice(2,3,'OPEN',key==='roll'?'One roll saved':'Cloth returned','Dressings at the sewing machine');
 if(id==='service'&&key==='roll')rows[4]='One roll   /   One dressing';
 if(published)rows.splice(1,4,'INVENTORY 41    /    SPECIAL EDITION','THE LOAD','Cloth on the empty lorry','Photograph supplied by a reader');
 function box(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function text(str,x,y,size,color,width=810){
  ctx.fillStyle=color;ctx.textAlign='center';ctx.font='bold '+size+'px "Warm Sans", sans-serif';ctx.fillText(str,x,y,width)
 }
 box(0,0,896,512,cream);box(0,0,896,102,accent);box(24,179,848,4,dark);box(24,438,848,4,dark);
 text(rows[0],448,74,62,cream);
 text(rows[1],448,160,40,dark);
 const cx=published?652:448,w=published?400:800;
 text(rows[2],cx,276,88,accent,w);text(rows[3],cx,350,46,dark,w);
 text(rows[4],cx,411,40,dark,w);text(rows[5],448,491,33,dark);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const uri=published&&frameJPEG(s.photo);
 let image;
 if(uri&&globalThis.Image){
  image=new Image();
  image.onload=()=>{
   const {naturalWidth:w,naturalHeight:h}=image;
   if(!w||!h||w>400||h>400)return;
   const k=Math.min(392/w,224/h);
   ctx.drawImage(image,234-w*k/2,310-h*k/2,w*k,h*k);texture.needsUpdate=true
  };
  image.src=uri
 }
 return {texture,dispose(){if(image)image.onload=null;texture.dispose()}}
}

function stall(g,id,pos,yaw,key,s){
 const root=new T.Group(),b=goodsBatch(true),paint=new T.MeshBasicMaterial({vertexColors:true});
 root.name='One Honest Frame • '+id;root.rotation.y=yaw;root.position.copy(pos);
 const tint=id==='service'||id==='shop'?green:ink;
 const sign=notice(id,key,s),print=new T.MeshBasicMaterial({map:sign.texture});
 const board=new T.Mesh(new T.PlaneGeometry(1.6,.914),print);
 board.position.set(0,1.756,-.189);root.add(board);
 b.box(0,1.756,-.228,1.68,1,.068,wood);
 for(const side of [-1,1]){
  b.box(.77*side,1.04,-.24,.064,2.4,.07,ink);
  b.box(.77*side,.02,0,.12,.065,.64,ink);
  b.box(.77*side,2.29,-.126,.064,.07,.48,brass)
 }
 b.box(0,2.335,-.105,1.795,.035,.426,tint);
 const cloth=(x,y,h,color)=>{
  b.vessel(x,y,-.023,[[0,0],[.094,0],[.094,h],[0,h]],color);
  b.ring(x,y+h-.09,-.023,.095,.009,brass);
  b.ring(x,y+h,-.023,.03,.009,wood)
 };
 let animate;
 if(id!=='intro'){
  b.box(0,.42,0,1.53,.83,.5,tint);
  b.box(0,.846,0,1.74,.068,.63,wood);
  b.box(0,.775,.257,1.53,.021,.018,brass);
  for(let j=0;j<15;j++)b.box(.1*(j-7),.375,.254,.017,.68,.013,ink)
 }
 if(id==='press'){
  b.box(0,1.038,0,.73,.313,.4,red);
  b.box(0,1.064,.204,.55,.07,.015,ink);
  b.box(0,1.114,.226,.6,.028,.095,brass);
  for(let i=0;i<3;i++)b.box(.56,.908+.06*i,.057,.304,.054,.35,paper,0,.08*i)
 }else if(id==='audit'){
  for(let i=0;i<5;i++){
   b.box(-.47,.903+.043*i,.05,.427,.04,.34,paper,0,.024*i);
   b.box(-.47,.903+.043*i,.226,.057,.04,.042,red)
  }
  b.box(.24,.928,.062,.72,.096,.41,ink);
  for(let j=0;j<3;j++)for(let i=0;i<9;i++)b.box(.028+.055*i,.986,.03+.066*j,.04,.02,.035,paper);
  b.box(.24,1.027,-.05,.69,.115,.07,ink);
  b.box(.24,1.145,-.057,.47,.2,.012,paper)
 }else if(id==='shop'){
  if(key){
   for(let i=0;i<(key==='truck'?5:1);i++)cloth(-.62+.22*i,.88,.393+.06*Math.cos(i),[red,paper,green,brass,red][i]);
   for(let i=0;i<3;i++)b.box(.587,.92+i*.08,.065,.31,.073,.342,i%2?red:paper)
  }else for(let i=0;i<4;i++)b.box(0,.918+i*.065,.05,.63,.056,.38,wood)
 }
 else if(id==='service'){
  // Enamel machine, flywheel, thread spool, feed plate and a moving needle.
  b.box(0,.908,.065,.79,.055,.364,ink);
  b.box(.22,1.072,.036,.16,.283,.164,ink);
  b.box(0,1.183,.036,.598,.128,.164,ink);
  b.box(0,1.183,.12,.48,.018,.012,brass);
  b.box(-.232,1.117,.036,.123,.17,.139,ink);
  b.box(-.232,.939,.117,.365,.012,.323,paper);
  b.box(-.24,.949,.117,.025,.008,.323,red);
  b.ring(.316,1.134,.147,.105,.016,brass,0);
  b.vessel(.013,1.25,.04,[[0,0],[.042,0],[.042,.073],[0,.073]],red);
  cloth(-.633,.88,.355,red);
  for(let j=0;j<3;j++)b.box(.628,.921+.079*j,.05,.237,.076,.302,paper);
  const needle=new T.Mesh(new T.BoxGeometry(.012,.093,.012),new T.MeshBasicMaterial({color:0xe4dcb7}));
  needle.position.set(-.232,1.004,.068);root.add(needle);
  animate=t=>{needle.position.y=1.004+.012*Math.sin(42*t)}
 }
 root.add(new T.Mesh(b.finish(),paint));g.scene.add(root);
 return {key,animate,dispose(){
  root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});sign.dispose()
 }}
}
