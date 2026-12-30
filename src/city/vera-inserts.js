import {vera} from '../story/vera.js';

// Same fractions as the sealed-room sequence in veraplay. In the city the
// player remains vulnerable, so the views never take the camera or controls.
const looks=[.392,.535,.862].map((at,i)=>({at,...vera['watch'+(i+1)][0]}));

function picture(){
 const view=document.createElement('div');
 view.className='vera-listeners';
 view.style.cssText='position:absolute;right:2.5%;top:36%;width:min(23vw,36vh,360px);aspect-ratio:16/9;pointer-events:none;box-shadow:0 3px 16px #100c09aa;outline:1px solid #f9e7ce66';
 const frames=new Map();
 for(const {id} of looks){
  const stills=(id==='verastair'?[0]:[0,2]).map(n=>{
   const img=new Image();
   img.alt='';img.src='assets/cine/'+id+n+'.webp';
   img.style.cssText='position:absolute;inset:0;width:100%;transition:opacity .45s';
   return img
  });
  frames.set(id,stills)
 }
 return (id,second)=>{
  if(!id){view.remove();return}
  const pair=frames.get(id);
  if(pair[1])pair[1].style.opacity=second?'1':'0';
  if(view.firstChild!==pair[0])view.replaceChildren(...pair);
  if(!view.isConnected)document.querySelector('#ui .hud')?.append(view)
 }
}

export function veraInserts(g,tape,inside,show=picture()){
 let visible=null,blocked=null,lastHit=-Infinity,second=false;
 function hide(){
  if(visible)show(null);
  visible=null
 }
 g.bus.on('state',({state})=>{if(state!=='playing')hide()});
 g.bus.on('broadcast:end',hide);
 g.bus.on('reset',hide);
 g.bus.on('broadcast:start',()=>{blocked=null;lastHit=-Infinity;hide()});
 g.bus.on('player:damaged',()=>{
  if(tape.playing){lastHit=tape.time;hide()}
 });
 function update(){
  if(!tape.playing||!tape.duration||g.state!=='playing'||!inside())return hide();
  const t=tape.time,D=tape.duration;
  const cue=looks.find(v=>t>=v.at*D&&t<v.at*D+v.seconds);
  if(!cue||cue===blocked)return hide();
  const p=g.player;
  if(!p.alive||t-lastHit<6||g.ai.alert!=='calm'||g.ai.enemies.some(e=>
   e.shelterGuard&&e.alive&&!e.yielded&&(e.sees>0||g.physics.lineOfSight(p.eye(),e.eye)))){
   blocked=cue;return hide()
  }
  const next=t-cue.at*D>cue.seconds*.44;
  if(visible!==cue||second!==next){visible=cue;second=next;show(cue.id,next)}
 }
 return {update}
}
