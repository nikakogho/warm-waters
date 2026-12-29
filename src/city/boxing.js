import {civilianStart} from './civilian-start.js';
import * as T from 'three';
import {face} from '../world/arch.js';
import {ccw} from '../world/buildings.js';

const receipt='chala:first-bout';
export function firstPurse(book){
 return book.award(receipt,{cash:45,xp:85,district:'baths',influence:3,rep:1})
}
export function canSpar(g){
 const p=g.player,c=g.city;
 const job=c.activities?.snapshot?.();
 return g.state==='playing'&&g.story.roaming&&p.mode==='walk'&&p.grounded&&p.alive&&!p.handsBusy&&
  !c.chapters?.running&&!c.occupation?.wanted&&!c.life?.alerted&&g.ai.alert==='calm'&&
  !(job?.remaining>0||job?.print?.left>0)&&g.canTravel()
}

// Match bath 600's door jambs in landmarks.js, including the original bay count.
export function clubDoor(G){
 const P=ccw(G.by(600).poly);
 const wall=P.map((a,i)=>face(a,P[(i+1)%P.length])).sort((a,b)=>{
  const d=f=>{const [x,z]=f.at(f.len*.5);return Math.hypot(x-42,z+1)};
  return d(a)-d(b)
 })[0];
 const u=1.5*wall.len/Math.floor(wall.len/3.1);
 const [x,z]=wall.at(u,.55),[a,b]=wall.at(u-1.05,.1);
 const y=G.heightAt(x,z);
 return {x,z,y,a,b,yaw:wall.ry}
}
function plaque(scene,{a,b,y,yaw}){
 const cv=document.createElement('canvas');cv.width=384;cv.height=512;
 const c=cv.getContext('2d');
 c.fillStyle='#182d32';c.fillRect(0,0,384,512);c.strokeStyle='#e2b980';c.lineWidth=9;c.strokeRect(13,13,358,486);
 c.fillStyle='#ebcb9f';c.textAlign='center';c.font='bold 31px system-ui';c.fillText('აბანოთუბანი',192,65);
 c.fillStyle='#bd4935';c.beginPath();c.arc(192,189,100,0,7);c.fill();
 c.fillStyle='#ffedd0';c.font='bold 60px Georgia';c.fillText('III',192,207);
 c.font='bold 49px system-ui';c.fillText('ჭალა',192,347);
 c.font='bold 34px Georgia';c.fillText('CLUB CHALA',192,398);
 c.font='bold 27px system-ui';c.fillText('↓   BOXING   •   1 MIN',192,465);
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const plate=new T.Mesh(new T.BoxGeometry(.57,.76,.04),new T.MeshStandardMaterial({map,roughness:.72}));
 plate.name='Club Chala · cellar sign';plate.rotation.y=yaw;plate.position.set(a,y+1.4,b);scene.add(plate)
}
export function installBoxing(g){
 if(!g.world.uptown?.survey||!g.world.geo?.by)return {};
 const door=clubDoor(g.world.geo),{x,z,y}=door;
 const pos=new T.Vector3(x,y,z);
 if(!g.simOnly)plaque(g.scene,door);
 let active=false,bout=null;
 async function visit(){
  if(active)return;
  if(!canSpar(g)){g.ui.toast('Return in free roam after you lose your pursuers and finish timed work','warn');return}
  active=true;g.input.clear();g.setState('shopping');
  try{
   const {spar}=await import('./boxing-visit.js');
   if(g.state==='shopping')await spar(g,g.city.progression.claimed(receipt),()=>firstPurse(g.city.progression),b=>{bout=b})
  }catch(e){
   console.error('Club Chala',e);g.ui.toast('The club is closed','warn')
  }finally{
   active=false;
   if(g.state==='shopping'){g.input.clear();g.setState('playing');g.city.requestSave()}
  }
 }
 g.bus.on('reset',()=>g.player.addInteractable(civilianStart(g,{kind:'club',id:'boxing',once:false,text:'Club Chala · Go down to the ring',pos,radius:2.65,
  enabled:()=>g.story.roaming&&g.player.mode==='walk'&&g.player.grounded&&!g.city.chapters?.running,onUse:visit})));
 return {locations:[{x,z,label:'Club Chala · Boxing cellar'}],get active(){return active},get bout(){return bout}}
}

