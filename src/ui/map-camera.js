// Logical canvas pixels, independent of the backing texture's device scale.
// The keyboard presets track their subject until the first manual gesture.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function scaleBar(metres){
 const decade=10**Math.floor(Math.log10(metres));
 return (metres>=5*decade?5:metres>=2*decade?2:1)*decade
}

export function mapCamera(canvas,{change,click,hover}){
 let preset=null,view=null,w,h,k,fit,maxK,manual=false,drag=null,hot=false;
 const cursor=()=>{canvas.style.cursor=!view?'':drag?.moved?'grabbing':hot?'pointer':'grab'};
 const world=(x,y)=>({x:view.x+(x-w/2)/k,z:view.z+(y-h/2)/k});
 const project=(x,z)=>({x:w/2+(x-view.x)*k,y:h/2+(z-view.z)*k});
 function constrain(x,z,scale){
  k=clamp(scale,fit,maxK);
  // Preserve the pointer anchor in the overview's letterboxed margins,
  // then trim that padding as we zoom to avoid panning into empty space.
  const sheet=preset.sheet.view;
  const reach=(size,pixels)=>Math.max(0,Math.min((pixels/fit-pixels/k)/2,size/2-.3*pixels/k));
  const dx=reach(sheet.w,w),dz=reach(sheet.h,h);
  view={x:clamp(x,sheet.x-dx,sheet.x+dx),z:clamp(z,sheet.z-dz,sheet.z+dz),w:w/k,h:h/k}
 }
 function follow(){
  const q=preset.center;
  if(q){
   k=Math.min(w/258,h/235);
   view={x:q.x,z:q.z,w:258,h:235}
  }else{
   k=fit;view={...preset.sheet.view}
  }
 }
 function release(){
  const id=drag?.id;drag=null;
  if(id!=null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  cursor()
 }
 function leave(){
  if(hot){hot=false;cursor()}
  hover?.(null)
 }
 function disable(){
  if(!view)return;
  manual=false;preset=view=null;release();leave()
 }
 function frame({sheet,w:width,h:height,center=null,focus=0,mode='street',token,reframe}){
  const reset=!preset||preset.sheet!==sheet||preset.focus!==focus||preset.mode!==mode||preset.reframe!==reframe||
   (focus===1&&token!==preset.token);
  const ratio=manual?k/fit:1;
  if(reset){manual=false;release();if(view)leave()}
  preset={sheet,center,focus,mode,token,reframe};
  w=width;h=height;
  fit=Math.min(w/sheet.view.w,h/sheet.view.h);
  maxK=Math.max(fit,Math.min(w,h)/68);
  if(manual)constrain(view.x,view.z,ratio*fit);
  else follow();
  if(reset)cursor();
  // Match the street sheet's close-detail threshold without treating
  // Compact overview as a close-up on a smaller screen.
  const detail=k>fit*1.001&&Math.max(w,h)/k<960;
  return {view,k,detail,scale:scaleBar(.22*w/k),world,project}
 }
 function home(){
  if(!view)return;
  manual=false;release();leave();follow();change()
 }
 function zoom(factor,x=w/2,y=h/2){
  if(!view||drag||!Number.isFinite(factor)||factor<=0)return;
  const next=clamp(k*factor,fit,maxK);
  if(next===k)return;
  const p=world(x,y);
  manual=true;constrain(p.x-(x-w/2)/next,p.z-(y-h/2)/next,next);
  leave();change()
 }
 function point(e){
  const r=canvas.getBoundingClientRect();
  if(!r.width||!r.height)return null;
  return {x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height}
 }
 const inside=p=>p&&p.x>=0&&p.x<w&&p.y>=0&&p.y<h;
 canvas.addEventListener('wheel',e=>{
  if(!view)return;
  e.preventDefault();e.stopPropagation();
  const p=point(e);if(!inside(p)||!e.deltaY)return;
  const delta=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?h:1);
  zoom(Math.exp(clamp(-delta*.0025,-.6,.6)),p.x,p.y)
 },{passive:false});
 canvas.addEventListener('pointerdown',e=>{
  if(!view||drag||e.button!==0||e.isPrimary===false)return;
  const p=point(e);if(!inside(p))return;
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,...p,anchor:world(p.x,p.y),moved:false}
 });
 function pan(p){
  if(!drag.moved){
   if(Math.hypot(p.x-drag.x,p.y-drag.y)<5)return;
   drag.moved=true;manual=true;leave();cursor()
  }
  constrain(drag.anchor.x-(p.x-w/2)/k,drag.anchor.z-(p.y-h/2)/k,k);
  change()
 }
 canvas.addEventListener('pointermove',e=>{
  if(!view||e.isPrimary===false)return;
  const p=point(e);if(!p)return;
  if(!drag)hover?.(p.x,p.y);
  else if(drag.id===e.pointerId)pan(p)
 });
 canvas.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return;
  const p=point(e);
  if(p)pan(p);
  const tap=!drag.moved&&inside(p);
  release();
  if(tap)click?.(p.x,p.y)
 });
 const cancel=e=>{if(drag?.id===e.pointerId){release();leave()}};
 canvas.addEventListener('pointercancel',cancel);
 canvas.addEventListener('lostpointercapture',cancel);
 canvas.addEventListener('pointerleave',()=>{if(view&&!drag)leave()});
 return {frame,home,zoom,disable,reset:disable,setHover(active){
  if(hot!==!!active){hot=!!active;cursor()}
 }}
}
