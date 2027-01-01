// One Honest Frame uses the existing B glass. The finder owns no input:
// read the same interact edge as the street, whose prompts stop during B.
import {h,text} from '../ui/dom.js';
import {frameSight} from './frame-sight.js';

const labels={cuff:'Cuff',bolt:'Red bolt',tail:'Tailboard'};
const advice={blocked:'Move clear of cover',edge:'Widen the view',behind:'Turn towards the lorry',
 distance:'Move closer or zoom in',turn:'Wait for a turn',absent:'Wait for the red bolt'};

// Saved photos can be displayed by the press and stall. Never load arbitrary
// URLs from a save. Bound the JPEG before inspecting the encoded payload.
export function frameJPEG(photo){
 const raw=photo?.jpeg;
 return typeof raw==='string'&&raw.length<=128000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(raw)?raw:null
}

function contact(g,marks){
 const source=g.renderer?.domElement;
 if(!source?.width||!source.height||!g.render||g.simOnly||!globalThis.document)return null;
 const canvas=document.createElement('canvas');
 const scale=Math.min(1,400/Math.max(source.width,source.height));
 canvas.width=Math.max(1,Math.round(source.width*scale));
 canvas.height=Math.max(1,Math.round(source.height*scale));
 const ctx=canvas.getContext('2d');
 if(!ctx)return null;
 // The ordinary frame renders *after* city.update. Flush only on a good
 // exposure, before a guard can move or the WebGL buffer is discarded.
 g.render(0);
 try{
  ctx.drawImage(source,0,0,canvas.width,canvas.height);
  // An unavailable drawing buffer can yield a black or transparent read
  // without throwing. Reject that frame before spending the photograph.
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let lit=false;
  for(let i=0;i<pixels.length;i+=4){
   if(pixels[i+3]&&(pixels[i]||pixels[i+1]||pixels[i+2])){lit=true;break}
  }
  if(!lit)return null;
  const jpeg=canvas.toDataURL('image/jpeg',.82);
  return {jpeg,marks:marks.map(({id,x,y})=>({id,x,y}))}
 }catch{return null}
}

function finder(){
 const host=globalThis.document?.querySelector?.('.hud .optic.bino');
 if(!host)return;
 const status=h('div',{style:'position:absolute;top:68%;left:50%;transform:translateX(-50%);background:#161310e8;padding:.32em .75em;white-space:nowrap;font-weight:700;font-size:.88rem'});
 const ticks=Object.fromEntries(Object.keys(labels).map(id=>[id,h('span',{
  style:'position:absolute;transform:translate(-50%,-50%);padding:.13em .4em;font-size:.77rem;font-weight:700;white-space:nowrap;background:#100f0de8;border-left:.22em solid currentColor'
 })]));
 const image=h('img',{alt:'One Honest Frame · contact print',style:'display:block;max-width:100%;max-height:29vh;margin:auto'});
 const print=h('div',{class:'frame-print',style:'position:absolute;left:10%;top:38%;max-width:27%;padding:.45rem;background:#f3e4c6;color:#251b18;text-shadow:none;transform:rotate(-2deg);font-size:.8rem;font-weight:700;text-align:center'},
  image,h('div',{style:'padding-top:.4em'},'01  /  ONE HONEST FRAME'));
 print.hidden=true;
 const root=h('div',{class:'frame-finder','aria-hidden':'true'},status,Object.values(ticks),print);
 host.append(root);
 return {root,status,print,image,ticks}
}

// Clamp the three labels to the visible binocular lobes. Missing anchors
// have stable slots, so no guessed world position ever reveals a hidden man.
function draw(view,reading,working,note){
 const {status,ticks}=view;
 const w=innerWidth,h=innerHeight,unit=Math.min(w/1600,h/900);
 const ok=working&&reading?.ok;
 for(const [i,id] of Object.keys(labels).entries()){
  const m=reading?.marks.find(q=>q.id===id),tick=ticks[id];
  const shown=working&&m?.visible;
  const dx=[-445,0,445][i],dy=[-205,-235,-205][i];
  tick.style.left=w/2+unit*dx+'px';tick.style.top=h/2+unit*dy+'px';
  tick.style.color=shown?'#9df2df':'#ffd19c';
  const edge=m?.reason==='edge'||m?.reason==='behind';
  text(tick,(shown?'✓ ':edge?'✕ ':'· ')+labels[id]);
 }
 status.style.color=ok&&!note?'#9df2df':'#fff0da';
 text(status,note||(ok?'[E] Expose · One Honest Frame':
  working?advice[reading?.reason]||'Frame all three together':'Wait for the inspector to lift the bolt'))
}

export function frameCamera(g,site,s,cars,inspector,onExpose){
 const sample=frameSight(g,cars,inspector);
 let view,reading=null,printTime=0,notice=0,note='';
 function dispose(){
  view?.root.remove();view=null;reading=null;printTime=notice=0;note=''
 }
 function update(dt,enabled=true){
  const p=g.player;
  if(!enabled||g.replayId||!s.started||s.departed||!p?.alive||p.mode!=='walk'||!p.binoculars||
    p.pos.distanceToSquared(site.truck)>75**2||s.negative&&!printTime){
   if(view||reading||printTime||notice)dispose();
   return
  }
  if(!(dt>0))return;
  if(printTime>0){
   printTime=Math.max(0,printTime-dt);
   if(!printTime)dispose();
   return
  }
  view??=finder();
  const working=!!inspector.working;
  reading=working?sample():null;
  if(notice>0&&(notice-=dt)<=0)note='';
  if(g.input.pressed('interact')){
   if(working&&reading.ok){
    const photo=contact(g,reading.marks);
    if(frameJPEG(photo)){
     s.photo=photo;
     printTime=5;
     if(view){
      view.image.src=photo.jpeg;view.print.hidden=false;
      for(const tick of Object.values(view.ticks))tick.hidden=true;
      view.status.style.color='#9df2df';
      text(view.status,'Negative ready · Publication is optional')
     }
     onExpose();
     return
    }
    note='Print unavailable · Try again'
   }else note=(working?advice[reading.reason]||'Frame all three':'Wait for the red bolt')+' · No film used';
   notice=.8
  }
  if(view)draw(view,reading,working,note)
 }
 return {update,restore:dispose,dispose,get reading(){return reading}}
}
