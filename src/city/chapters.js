import * as T from 'three';
import {trips,nextTrip,tripName,tripKey} from './trips.js';

// Blue route boards are physical rendezvous points, each with a short hold to
// keep a passing driver or a player trying to open a door from leaving town.
function board(g,t){
 const pos=new T.Vector3(t.x,g.world.groundAt(t.x,t.z),t.z);
 const root=new T.Group();
 root.name='Departure · '+t.id;
 root.position.copy(pos);
 const c=document.createElement('canvas');c.width=512;c.height=256;
 const a=c.getContext('2d');
 a.fillStyle='#183947';a.fillRect(0,0,512,256);
 a.fillStyle='#ffbd56';a.fillRect(0,0,512,12);
 a.fillStyle='#c7f0e2';a.textAlign='center';
 a.font='bold 27px sans-serif';a.fillText('0'+(3+trips.findIndex(q=>q.id===t.id))+'   /   თბილისი',256,63);
 a.font='bold 50px sans-serif';a.fillText(t.ka,256,138,475);
 a.fillStyle='#fff6dd';a.font='bold 42px sans-serif';a.fillText(tripName(t),256,206,478);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const post=new T.Mesh(new T.BoxGeometry(.06,1.55,.06),new T.MeshStandardMaterial({color:0x4b5050}));
 post.position.y=.775;
 const sign=new T.Mesh(new T.PlaneGeometry(1.38,.69),new T.MeshBasicMaterial({map:tex}));
 sign.position.y=1.65;
 const rear=sign.clone();rear.rotation.y=Math.PI;
 root.rotation.y=['rustaveli','mast'].includes(t.id)?Math.PI/2:0;
 root.add(post,sign,rear);root.visible=false;g.scene.add(root);
 return {pos,root}
}
export function installChapters(g){
 const boards=trips.map(t=>{
  const [x,z]=g.world.uptown?.chapters?.[t.id]||[t.x,t.z];
  const at={...t,x,z};return {...at,...board(g,at)}
 });
 const dist=t=>Math.hypot(g.player.pos.x-t.x,g.player.pos.z-t.z);
 let done=[],pending=null,away=null,saveTimer=0,conduct=[];
 const current=()=>g.mission.id==='stairs'&&g.story.roaming&&!away?boards.find(t=>!done.includes(t.id)):null;
 function go(t){
  if(t!==current())return;
  if(g.recorder?.busy){g.ui.toast('Stop recording before leaving the city','warn');return}
  away=t.id;
  if(!g.city.save()){
   away=null;g.ui.toast('Wait for the search to end before leaving','warn');return
  }
  g.city.reloading=true;
  const url=new URL(location.href),q=url.searchParams;
  q.delete('city');q.delete('cityNew');q.delete('auto');q.delete('entrance');
  q.set('mission',t.id);q.set('trip',t.id);q.set('diff',g.difficultyId);
  location.replace(url)
 }
 g.bus.on('reset',()=>{
  for(const t of boards)g.player.addInteractable({
   kind:'departure',id:t.id,once:false,pos:t.pos,radius:2.65,hold:1.2,
   text:t.action+' · '+tripName(t),enabled:()=>current()===t&&g.player.grounded&&g.player.mode==='walk',
   onUse:()=>go(t)
  })
 });
 if(new URLSearchParams(location.search).get('cityNew')==='1'){
  for(const t of trips)localStorage.removeItem(tripKey(t.id))
 }
 function target(){
  const t=current();if(!t)return null;
  // Keep local side operations usable while a dispatch is waiting elsewhere.
  const side=g.city.jobs.target()||g.city.home.target();
  if(side&&dist(side)<10&&dist(t)>2.65)return null;
  return {x:t.x,z:t.z,label:tripName(t)+' · '+t.label}
 }
 return {
  get locations(){const t=current();return t?[{x:t.x,z:t.z,label:tripName(t)}]:[]},
  target,snapshot:()=>({done:[...done],pending,away,...(conduct.length?{conduct}:{})}),
  restore(s){
   done=trips.filter(t=>s?.done?.includes(t.id)).map(t=>t.id);
   pending=done.includes(s?.pending)?s.pending:null;
   conduct=pending&&Array.isArray(s.conduct)?s.conduct.slice(0,96):[];
   away=null
  },
  update(dt){
   if(g.state!=='playing'||!(dt>0))return;
   if(pending&&g.city.progression){
    const id=pending,account=g.city.progression,xp=account.xp,cash=account.cash;
    const district=({winter:'liberty',cups:'stairs'})[id]||id;
    const paid=account.award('mission:'+id,{xp:750,cash:210,rep:6,district,influence:45});
    if(conduct.length)g.bus.emit('city:fieldReport',{id,district,conduct});
    pending=null;conduct=[];saveTimer=.45;
    if(paid)g.ui.toast(tripName({id})+' complete · +'+(account.xp-xp)+' XP · +'+(account.cash-cash)+' ₾','good')
   }
   if(saveTimer>0&&(saveTimer-=dt)<=0&&!g.city.save())saveTimer=2;
   const active=current();
   for(const t of boards){
    t.root.visible=t===active&&dist(t)<85;
   }
  }
 }
}
