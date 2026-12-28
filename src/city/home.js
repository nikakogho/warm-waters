import {locationsFor} from './shop-sites.js';
// A physical ledger and bakery receipt. First-person throughout, no scene mode or camera cuts.
import * as T from 'three';
const V=(...p)=>new T.Vector3(...p);
const nan=V(-349,11.38,-214.2),book=V(-351,10.87,-213.9),box=V(-357.8,8.52,-211.3);
const names=['The print shop','The bath laundry'];
const leaves=[book.clone().add(V(-.21,0,0)),book.clone().add(V(.21,0,0))];

const tasks=['Meet Nanuli inside','Read the kitchen ledger','Find today’s receipt in the cellar','Match both numbers in the ledger','Give Nanuli the address'];
const verbs=['Speak to Nanuli','Open the ledger','Read the bread receipt','','Tell Nanuli'];
const intro=[
 ['Nanuli','You read out Mzia and Dato. Did anybody answer?'],
 ['Tako','Only the baker. He said he fed them both.'],
 ['Nanuli','He keeps numbers now, no names. His book is on the table.']
];
const goodbye=[
 ['Tako','The bath laundry. They both signed for bread this morning.'],
 ['Nanuli','Both? Let me see.'],
 ['Tako','Here. See how Dato makes his four?'],
 ['Nanuli','He learned it from me. Give me the radio. Their mother’s still up.']
];

function paperwork(scene){
 const root=new T.Group(),unit=new T.BoxGeometry();
 root.name='Homecoming · the baker’s book';root.visible=false;scene.add(root);
 function solid(at,w,h,d,color){
  const m=new T.Mesh(unit,new T.MeshStandardMaterial({color,roughness:.8}));
  m.position.copy(at);m.scale.set(w,h,d);root.add(m);return m
 }
 function sheet(at,w,d,title,lines,ink){
  const c=document.createElement('canvas');c.width=512;c.height=640;
  const a=c.getContext('2d');a.fillStyle='#f6e0b3';a.fillRect(0,0,512,640);
  a.fillStyle='#71452b24';
  for(let i=0;i<900;i++)a.fillRect(i*337%512,i*i*19%640,1+(i%4),2);
  a.fillStyle=ink;a.font='bold 33px Georgia';a.fillText(title,32,66,450);
  a.fillRect(30,89,452,5);a.fillStyle='#8570617a';
  for(let i=0;i<7;i++)a.fillRect(28,177+i*68,455,2);
  a.fillRect(102,95,2,500);a.font='italic 37px Georgia';a.fillStyle='#1e3d51';
  lines.forEach((s,i)=>a.fillText(s,36,164+i*68,430));
  a.translate(340,495);a.rotate(-.13);a.strokeStyle=a.fillStyle=ink;a.lineWidth=4;
  a.strokeRect(-108,-43,215,68);a.font='bold 30px Segoe UI';a.fillText('პური',-50,0);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const page=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map,roughness:1,emissiveMap:map,emissive:0x28221a}));
  page.position.copy(at);page.rotation.set(-Math.PI/2,Math.PI,0,'YXZ');root.add(page);
 }
 solid(V(book.x,10.813,book.z),.88,.026,.56,0x613721);
 for(const [i,p] of leaves.entries()){
  solid(V(p.x,10.842,p.z),.408,.034,.51,0xd2bd9a);
  sheet(V(p.x,10.86,p.z),.406,.506,names[i],i?['14    1  loaf','29    2  loaves','33    1  loaf']:['19    1  loaf','24    2  loaves','29    1  loaf'],i?'#26574a':'#9e3928')
 }
 solid(V(book.x,10.865,book.z),.015,.009,.61,0xb83927);
 solid(V(box.x,8.476,box.z),.33,.03,.406,0x755337);
 sheet(V(box.x,8.492,box.z),.312,.39,'06:10   /   TODAY',['14     Dato','29     Mzia','        Paid'], '#993426');
 const pencil=solid(V(-351.57,10.81,-213.98),.018,.018,.26,0xc77328);pencil.rotation.y=.39;
 const bookmark=solid(V(-350.79,10.869,-214.14),.34,.005,.012,0x387349);bookmark.visible=false;
 return {root,bookmark}
}

// The surveyed layout has no kitchen cellar. Reuse the same physical pages
// and save phases at the Blue Key and the bakery, in each counter's frame.
function counterScene(g,props){
 const shops=locationsFor(g.world.uptown);
 const house=shops.find(s=>s.id==='house'),bread=shops.find(s=>s.id==='bread');
 const local=(s,x,y,z)=>V(x,y,z).applyAxisAngle(V(0,1,0),s.yaw)
  .add(V(s.x,g.world.groundAt(s.x,s.z),s.z));
 const page=local(house,0,1.118,-.22),slip=local(bread,0,1.13,-.22);
 const friend=local(house,1.34,1.38,1.38);
 friend.y=g.world.groundAt(friend.x,friend.z)+1.38;
 const up=V(0,1,0),receipt=new T.Group();
 receipt.visible=false;g.scene.add(receipt);
 for(const part of props.root.children.slice()){
  const isSlip=part.position.distanceTo(box)<1;
  const yaw=(isSlip?bread:house).yaw+Math.PI;
  part.position.sub(isSlip?box:book).applyAxisAngle(up,yaw).add(isSlip?slip:page);
  part.rotateOnWorldAxis(up,yaw);
  if(isSlip)receipt.add(part)
 }
 return {receipt,nan:friend,book:page,box:slip,leaves:leaves.map(q=>q.clone().sub(book).applyAxisAngle(up,house.yaw+Math.PI).add(page)),
  inside(s,p){
   const dx=p.x-s.x,dz=p.z-s.z,sn=Math.sin(s.yaw),cs=Math.cos(s.yaw),z=dx*sn+dz*cs;
   return z>.12&&z<2.57&&Math.abs(dx*cs-dz*sn)<2.07&&Math.abs(p.y-g.world.groundAt(s.x,s.z))<.6
  },house,bread}
}
const kitchen={nan,book,box,leaves};
export function installHome(g){
 const p=g.player,props=paperwork(g.scene),aim=V(),diff=V();
 const street=g.world.uptown?.survey?counterScene(g,props):null;
 const {nan,book,box,leaves}=street||kitchen,stations=[nan,book,box,book,nan];
 const labels=street?['Meet Nanuli at the Blue Key','Read the safehouse ledger','Collect the receipt at the bakery','Match the numbers at the Blue Key','Give Nanuli the address']:tasks;
 const opening=street?[...intro.slice(0,2),['Nanuli','He keeps numbers now, no names. I left his ledger on the counter.']]:intro;
 let phase=0,npc,prompt,saveIn=0,chat=[],wait=0,lock=0;
 const distance=q=>Math.hypot(q.x-p.pos.x,q.z-p.pos.z);
 function meet(){
  if(npc&&!npc.gone)return;
  npc=g.actors.spawn('civilian',{look:'nanuli',id:'city-nanuli'});
  npc.root.position.set(nan.x,nan.y-1.38,nan.z);npc.root.rotation.y=1.9;npc.setWeaponVisible(false);npc.play('idle');
  // Register with the existing civilian protection, blast checks and actor lifecycle.
  g.story.civilians.push({id:'city-nanuli',who:'nanuli',state:'safe',actor:npc,pos:npc.root.position})
 }
 function speak([speaker,text]){
  const seconds=Math.min(5.5,1.7+text.length*.048);
  g.ui.subtitle(speaker,text,seconds);
  g.bus.emit('dialogue',{speaker,text,channel:'talk',seconds});
  if(speaker==='Nanuli')npc.play('talk');
  return seconds
 }
 function advance(){
  phase++;prompt=undefined;lock=.45;saveIn=.5;
  g.bus.emit('city:home',{phase,complete:phase===5});
  if(phase===1){chat=opening.slice();wait=0}
  if(phase===2)g.ui.note({title:'Bread rounds',author:'Two deliveries today',body:'The print shop  ·  19, 24, 29\nThe bath laundry  ·  14, 29, 33\n\n'+(street?'Signed receipts stay at the bakery near Freedom Square.':'Signed receipts go in the cellar. Keep them dry.')});
  if(phase===3)g.ui.note({title:'06:10  /  Today',author:'Delivery receipt',body:'14   Dato  ·  one loaf\n29   Mzia  ·  two loaves\n\nBoth collected at the same stop. Paid in full.'});
  if(phase===4){props.bookmark.visible=true;g.audio.play?.('ui_page');speak(['Tako','The laundry. Of course. The boilers would still be warm.'])}
  if(phase===5){chat=goodbye.slice();wait=0;g.ui.toast('Homecoming  ·  Both accounted for','good')}
 }
 function update(dt){
  if(dt<=0||g.state!=='playing')return;
  if(saveIn>0&&(saveIn-=dt)<=0&&g.city.save()===false)saveIn=4;
  prompt=undefined;lock=Math.max(0,lock-dt);
  const d=distance(nan);
  props.root.visible=d<42;
  if(street)street.receipt.visible=distance(box)<42;
  if(d>=42&&(!street||!street.receipt.visible))return;
  if(d<42)meet();
  const inside=(street?street.inside(street.house,p.pos):p.pos.z>-218.45&&p.pos.z<-209.7&&Math.abs(p.pos.y-10)<.48)&&p.grounded&&p.mode==='walk';
  const sees=inside&&d<5&&g.physics.lineOfSight(p.eye(),nan);
  const yaw=sees?Math.atan2(nan.x-p.pos.x,nan.z-p.pos.z):1.9;
  if(npc&&d<42){
   const delta=yaw-npc.root.rotation.y;
   npc.root.rotation.y+=T.MathUtils.clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-3*dt,3*dt);
  }
  if(chat.length&&sees&&(wait-=dt)<=0){wait=speak(chat.shift())+.15}
  const q=stations[phase];
  if(!q||chat.length||lock||distance(q)>(q===nan?2.8:1.8))return;
  if(q===box?(street?!street.inside(street.bread,p.pos):Math.abs(p.pos.y-7.6)>.42)||!p.grounded||p.mode!=='walk':!inside)return;
  if(!g.physics.lineOfSight(p.eye(),q)||p.handsBusy||p.blocked||g.input.down('fire'))return;
  g.camera.getWorldDirection(aim);
  const focus=point=>aim.dot(diff.subVectors(point,p.eye()).normalize());
  const threshold=q===nan ? .48 : street ? .92 : .62;
  if(focus(q)<threshold||street&&q!==nan&&aim.y>-.16){prompt=q===nan?'Face Nanuli':q===box?'Look at the receipt':'Look down at the ledger';return}
  const choice=phase===3?(focus(leaves[1])>focus(leaves[0])?1:0):null;
  prompt='[E]  '+(choice===null?verbs[phase]:names[choice]+'  ·  '+(choice?'14, 29, 33':'19, 24, 29'));
  if(!g.input.pressed('interact'))return;
  if(choice===0){lock=1.2;speak(['Tako','Twenty-nine is here, but not fourteen. Try the other page.']);return}
  advance()
 }
 return {update,atCounter:id=>!!street&&g.story.roaming&&g.mission.id==='stairs'&&!g.city.jobs.target()&&
   (id==='house'&&(chat.length||lock>0||phase!==2&&prompt?.startsWith('[E]'))||
    id==='bread'&&(lock>0||phase===2&&prompt?.startsWith('[E]'))),
  target:()=>phase===5?null:{x:stations[phase].x,z:stations[phase].z,label:'Homecoming · '+labels[phase],prompt},
  snapshot:()=>({phase,remaining:chat.length}),
  restore(s){
   phase=Number.isInteger(s?.phase)&&s.phase>=0&&s.phase<=5?s.phase:0;
   props.bookmark.visible=phase>=4;
   const script=phase===1?opening:phase===5?goodbye:[];
   chat=Number.isInteger(s?.remaining)&&s.remaining>0?script.slice(-s.remaining):[];
   wait=saveIn=lock=0;prompt=undefined
  }}
}
