// Coordinates are logical canvas pixels. The backing resolution and page
// scaling are handled by mapCamera, never by a second projection here.
import {mapCamera} from './map-camera.js';
import {h,text} from './dom.js';
import {locked,button} from './map-actions.js';
import {inside} from '../world/geo.js';
import {surveyAreas,compactAreas} from './sector-fill.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const key=q=>q.transport!=null?'truck:'+q.transport:q.parcel!=null?'parcel:'+q.parcel:
 q.kind+'|'+q.label+'|'+q.x+'|'+q.z;

// Use only the roads that are actually part of the game. The surrounding
// atlas contains many more roads, rivers and sealed suburbs. Even on a road
// insist on a nearby walkable node at street level, not a roof or tunnel.
export function streetPin(g,at,k){
 const w=g.world,u=w.uptown;
 if(!g.city||!u||!g.nav?.nearest||!Number.isFinite(at.x+at.z)||!(k>0))return;
 let d2=clamp(14/k,5,24)**2,point;
 function check(line,old=false){
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[a,b]=line[i],dx=a-x,dz=b-z;
   const t=clamp(((at.x-x)*dx+(at.z-z)*dz)/(dx*dx+dz*dz||1),0,1);
   const X=x+dx*t,Z=z+dz*t,d=(at.x-X)**2+(at.z-Z)**2;
   if(d>=d2||old&&(Z< -180||Z>164||X< -497||X>120))continue;
   point={x:X,z:Z};d2=d
  }
 }
 for(const line of u.lines||u.roads||[])check(line);
 if(at.z> -204)for(const r of w.geo?.geo?.roads||[])check(r.pts,true);
 if(!point)return;
 const y=w.groundAt(point.x,point.z);
 if(!Number.isFinite(y))return;
 const n=g.nav.nearest({...point,y},2);
 if(!n||n.blocked||n.link||Math.abs(n.y-y)>1.5||Math.hypot(n.x-point.x,n.z-point.z)>2.25)return;
 return {x:n.x,z:n.z,label:'Street waypoint',custom:true}
}

export function targets(hits,x,y){
 const result=[],seen=new Set();
 for(let i=hits.length-1;i>=0;i--){
  const t=hits[i];
  if(Math.abs(x-t.x)>t.w/2||Math.abs(y-t.y)>t.h/2)continue;
  if(!seen.has(t.q)){seen.add(t.q);result.push(t)}
 }
 return result
}

export function mapPointer(g,board,big,index,dirty){
 const hits=[],tip=h('div',{class:'map-hover'}),menu=h('div',{class:'map-choice'}),bar=h('div',{class:'map-zoom'});
 let frame,chosen='',mode='',unit=16;
 const camera=mapCamera(big.c,{click,hover,change(){hide();dirty()}});
 board.append(tip,menu,bar);tip.hidden=menu.hidden=bar.hidden=true;
 for(const [id,title,label] of [['in','Zoom in','+'],['out','Zoom out','−'],['home','Show whole map','Fit']]){
  const btn=button(label,()=>{hide();if(id==='home'){index.overview();camera.home()}else camera.zoom(id==='in'?1.65:1/1.65)});
  btn.title=title;btn.setAttribute('aria-label',title);btn.dataset.action=id;
  bar.append(btn)
 }
 const hide=()=>{tip.hidden=menu.hidden=true;camera.setHover(false)};
 big.c.addEventListener('contextmenu',e=>{
  if(!frame||index.atlas||!g.city)return;
  e.preventDefault();hide();
  if(!g.city.pin)return;
  g.city.pin=null;g.city.footpath=null;chosen='';
  index.draw();dirty()
 });
 board.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&e.target!==big.c)hide()});
 board.addEventListener('wheel',e=>{if(!menu.contains(e.target))hide()},{passive:true});
 function place(el,x,y){
  el.hidden=false;
  const W=el.offsetWidth,H=el.offsetHeight,d=unit;
  el.style.left=big.c.offsetLeft+clamp(x+W+d<big.w?x+d:x-W-d,0,big.w-W)+'px';
  el.style.top=big.c.offsetTop+clamp(y-H/2,0,big.h-H)+'px'
 }
 function show(msg,x,y){text(tip,msg);place(tip,x,y)}
 function matches(x,y){
  const list=targets(hits,x,y);
  if(!list.length&&mode==='control'){
   const p=frame.world(x,y),areas=g.world.uptown?.survey?surveyAreas:compactAreas;
   const q=index.report.rows.find(r=>areas[r.id]&&inside(areas[r.id],p.x,p.z));
   if(q)list.push({q,kind:'District'})
  }
  return list
 }
 function hover(x,y){
  if(!frame||x==null||!menu.hidden){tip.hidden=true;return}
  const list=matches(x,y);
  camera.setHover(!!list.length);
  if(!list.length){tip.hidden=true;return}
  const {q,kind}=list[0];
  const armed=key(q)===chosen&&index.selected&&key(index.selected)===chosen;
  show(list.length>1?list.length+' nearby · Choose':q.label+' · '+(kind==='District'?q.state:locked(q)?'Locked':armed?'Pin':kind),x,y)
 }
 function choose(item,x,y){
  const {q,kind}=item;hide();
  if(kind==='District')index.report.select(q.id);
  else if(kind==='Objective')show(q.label,x,y);
  else if(kind==='Vehicle')index.pin(q);
  else{
   // The directory refreshes while open. Resolve to the current entry
   // before selection so a departed truck cannot become a stale pin.
   const id=key(q),live=index.points.find(p=>key(p)===id);
   if(!live)return;
   if(chosen===id&&index.selected&&key(index.selected)===id){
    if(locked(live))show('Locked',x,y);else index.pin(live)
   }
   else {chosen=id;index.select(live)}
  }
  dirty()
 }
 function click(x,y){
  if(!frame||index.atlas||!g.city)return;
  hide();
  const found=matches(x,y);
  if(found.length===1)return choose(found[0],x,y);
  if(found.length){
   menu.replaceChildren(...found.map(t=>button(t.q.label+' · '+t.kind,()=>choose(t,x,y))));
   place(menu,x,y);return
  }
  if(mode==='control')return;
  const point=streetPin(g,frame.world(x,y),frame.k);
  if(!point){show('Choose a reachable street',x,y);return}
  chosen='';if(index.pin(point)!==false)show('Street waypoint set',x,y);dirty()
 }
 function hit(q,x,y,w=unit*1.8,h=w,kind=q.kind){
  x+=big.w/2;y+=big.h/2;
  if(x+w/2<0||x-w/2>big.w||y+h/2<0||y-h/2>big.h)return;
  hits.push({q,x,y,w,h,kind})
 }
 function disable(){
  if(!frame)return;
  frame=null;hits.length=0;chosen='';bar.hidden=true;hide();camera.disable()
 }
 // Inspection is derived only from visible, painted markers.
 board._hitTest=()=>hits.map(({q,...t})=>({...t,label:q.label}));
 return {hit,disable,get detail(){return !!frame?.detail},
  start(sheet,center,u){
   unit=u;hits.length=0;bar.hidden=false;
   const next=index.report.active?'control':index.field?'field':'street';
   if(mode!==next){mode=next;hide();chosen=''}
   frame=camera.frame({sheet,w:big.w,h:big.h,center,focus:index.focus,mode,reframe:index.reframe,token:index.selected&&key(index.selected)});
   return frame
  }}
}
