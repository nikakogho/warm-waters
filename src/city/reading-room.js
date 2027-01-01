import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {activityBlock} from './activity-access.js';
import {lure} from './post-features.js';

const receipt='reading-room',gold=0xf8bc3a,paper=0xffedc5,ink=0x162a2d;
// Same brass stripe on the public box, returns chute and card drawer.
// Three independently hidden objects. No physics parts or new textures.
function furniture(scene,slot,chute,index){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74});
 function make(pos,yaw,parts){
  const list=parts.map(([x,y,z,w,h,d,color])=>{
   const geo=new T.BoxGeometry(w,h,d).translate(x,y,z),rgb=new T.Color(color),array=new Float32Array(72);
   for(let i=0;i<72;i+=3)rgb.toArray(array,i);
   geo.setAttribute('color',new T.BufferAttribute(array,3));return geo
  });
  const m=new T.Mesh(mergeGeometries(list),mat);m.position.copy(pos);m.rotation.y=yaw;
  m.receiveShadow=true;scene.add(m);return m
 }
 const box=make(slot,3.0,[
  [0,.36,0,.085,1.12,.085,ink],[0,.04,0,.26,.14,.22,ink],
  [0,1.17,0,.54,.66,.25,0x246462],[0,1.5,0,.61,.048,.32,gold],
  [0,1.35,.128,.42,.072,.01,ink],[0,1.4,.15,.46,.026,.07,gold],
  [0,1.08,.13,.29,.25,.012,paper],[0,1.15,.138,.22,.023,.008,ink],
  [0,1.08,.138,.19,.011,.008,ink],[0,1.04,.138,.19,.011,.008,ink],
  [.1,.98,.14,.056,.055,.014,0xaa402a]
 ]);
 const handle=make(chute,Math.PI-.071,[
  [0,1.19,-.12,.54,.45,.25,0x295553],[0,1.27,.009,.46,.108,.022,ink],
  [0,1.14,.027,.44,.15,.04,gold],[0,1.14,.071,.22,.04,.065,ink]
 ]);
 const drawer=make(index,-.07,[
  [0,1.17,-.07,.45,.32,.18,0x974a29],[0,1.17,.03,.475,.32,.032,gold],
  [0,1.22,.05,.29,.098,.01,paper],[0,1.22,.06,.21,.017,.012,ink],
  [0,1.11,.072,.18,.035,.07,ink]
 ]);
 return (available,active,carrying)=>{
  box.visible=available||active;drawer.visible=active&&!carrying;handle.visible=active
 }
}

export function installReadingRoom(g){
 const {city:c,player:p,bus,world}=g;
 const door=world.breakables?.doors?.get('house-1221-door-1')?.pos;
 const side=world.breakables?.doors?.get('house-1221-door-0')?.pos;
 if(!door||!side||g.replayId)return {locations:[]};
 const slot=new T.Vector3(-462.8,world.groundAt(-462.8,-126.1),-126.1);
 const chute=door.clone().add(new T.Vector3(-1.68,0,-.39));
 const street=door.clone().add(new T.Vector3(-.12,0,1.85));
 street.y=world.groundAt(street.x,street.z);
 const index=new T.Vector3(-467.62,door.y,-84.71);
 const show=furniture(g.scene,slot,chute,index);
 let stage='open',used=false,seen=false,notice=false,near=false;
 const active=()=>stage==='search'||stage==='carrying';
 const stairs=()=>g.mission.id==='stairs';
 const offer=()=>stairs()&&stage==='open'&&!g.story.roaming&&!c.progression.claimed('mission:stairs');
 const hot=()=>c.occupation?.wanted||g.ai.alert==='combat'||c.life?.alerted;
 const free=()=>stairs()&&!c.chapters?.running&&!c.activities?.summary?.()&&!c.deadLetter?.active&&
  !c.extraction?.active&&!c.fatherRide?.active&&!c.occupation?.inspection?.active&&!g.metro?.active;
 const walking=()=>p.alive&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.carrying;
 const save=()=>c.requestSave?.();
 const inside=()=>p.pos.z<chute.z-.07+(p.pos.x-chute.x)*.071;
 const guard=()=>g.ai.enemies.find(e=>e.id==='upper');
 const art=()=>show(offer(),stairs()&&active(),stage==='carrying');
 function unpin(){if(c.pin?.readingRoom){c.pin=null;c.footpath=null}}
 function set(next){unpin();stage=next;art();save()}
 function mark(){if(active()&&!seen){seen=true;save()}}
 bus.on('ai:sighting',mark);
 bus.on('enemy:killed',({enemy})=>{if(['upper','stairs1'].includes(enemy?.id))mark()});
 bus.on('reset',()=>{
  near=notice=false;
  function add(id,pos,text,hold,when,run){
   const enabled=()=>walking()&&free()&&when();
   p.addInteractable({kind:'readingRoom',id,pos,text,hold,once:false,radius:1.95,enabled,
    onUse(){if(enabled()&&p.pos.distanceToSquared(pos)<4.5)run()}})
  }
  add('overdue',slot,'Accept Overdue · Recover the reader index',.85,
   ()=>offer()&&!hot()&&!activityBlock(g,p.pos),()=>{
    seen=['upper','stairs1'].some(id=>g.ai.enemies.some(e=>e.id===id&&!e.alive));
    set('search');g.audio?.play?.('ui_page');
    g.ui.subtitle('Lela','They’re checking who borrowed our books. Fifty metres uphill. Keep right of the patrol, then look for the steps to the west door.',7);
    g.ui.toast('Overdue · Gold drawer in the reading room · Bonus if unseen')
   });
  add('chute',chute,'Rattle returns chute · Distract the sentry',.35,
   ()=>active()&&!used&&inside()&&!hot()&&guard()?.alive,()=>{
    const e=guard();
    if(e.curious||!lure([{e}],street,16)){g.ui.toast('Sentry busy or out of earshot');return}
    used=true;art();save();g.audio?.playAt?.('impact_metal',chute,{volume:.8});
    g.ui.toast('Sentry checking the front door · Slip out the side')
   });
  add('index',index,'Take the reader index',.9,
   ()=>stage==='search'&&p.pos.z>index.z+.08,()=>{
    set('carrying');g.audio?.play?.('ui_page');
    g.ui.toast('Overdue · Return downhill to the gold-topped box')
   });
  add('return',slot,'Post the reader index',.65,()=>stage==='carrying',()=>{
   if(hot()){g.ui.toast('Lose the patrol before posting the index');return}
   const xp=seen?115:210;
   unpin();stage='done';art();
   if(c.progression.award(receipt,{xp,cash:seen?35:65,district:'stairs'})){
    g.ui.toast('Overdue · '+(seen?'':'Unseen · ')+xp+' XP','good');
    g.ui.subtitle('Lela','Just shelves of books now. No names.',4)
   }
   save()
  })
 });
 return {
  slot,index,chute,street,
  get locations(){
   if(!free())return [];
   const point=(q,label,summary)=>[{x:q.x,z:q.z,label,summary,readingRoom:true,status:'Overdue'}];
   if(offer())return point(slot,'Overdue · Book box','Recover the names of readers before the patrol takes them. Extra pay for getting them out unseen.');
   if(stage==='search')return point(side,'Reading room · West door','Find the gold drawer on the shelves opposite the long entrance. The returns chute can draw its sentry closer.');
   if(stage==='carrying')return point(slot,'Post the reader index','Return to the gold-topped box on the lower overlook. Lose any pursuit first.');
   return []
  },
  snapshot:()=>({stage,seen,used}),
  restore(s){
   stage=c.progression.claimed(receipt)?'done':['search','carrying','done'].includes(s?.stage)?s.stage:'open';
   seen=!!s?.seen;used=!!s?.used;art()
  },
  update(){
   art();if(!stairs()||stage==='done'||stage==='open'&&!offer()){unpin();return}
   if(offer()&&!notice&&walking()&&p.pos.distanceToSquared(slot)<7**2&&free()&&!hot()){
    notice=true;g.ui.toast('Optional · Gold-topped book box just ahead on the verge')
   }
   if(active()&&hot())mark();
   if(stage==='search'&&!near&&p.pos.distanceToSquared(index)<10**2&&free()){
    near=true;g.ui.subtitle('Lela','Gold drawer on the bookshelves. Rattle the chute by the front door if you need a diversion.',6)
   }
  }
 }
}
