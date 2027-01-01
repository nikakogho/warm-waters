// Each enamel mark stays at the same offset when a train changes direction.
// A recording starts on the leading coach, never halfway through a consist.
const marks=['Circle','Triangle','Square'],x=-35;
const complete=s=>s.trace.every(Boolean);
const weights=loaded=>marks.map((_,i)=>i===loaded?27:18);
const valid=i=>Number.isInteger(i)&&i>=0&&i<3;
export function countJob(g,line,watch,train,s,draw){
 const points={scale:line.at(x,8.2),printer:line.at(-24,20),buttons:marks.map((_,i)=>line.at(-49.2+2.2*i,-6.62))};
 const {scale,printer,buttons}=points,home=buttons[1];
 const hint=m=>g.ui.toast(m),say=m=>g.ui.subtitle('Weigh clerk',m,7);
 const save=()=>g.city.requestSave?.();
 let prev,art;
 function cancel(){
  prev=null;
  if(!complete(s))s.trace.fill(0)
 }
 function restore(data){
  s.loaded=valid(data?.loaded)?data.loaded:-1;
  s.started=s.loaded!==-1;
  s.read=s.started||!!data?.read;
  const expected=weights(s.loaded);
  const ready=s.started&&expected.every((v,i)=>v===data?.trace?.[i]);
  s.trace=ready?expected:[0,0,0];
  s.printed=ready&&data.printed===true;
  s.outcome=s.printed&&data.outcome==='inspection'?'inspection':'';
  s.armed=s.started&&!ready&&data?.armed===true;
  prev=null;art?.restore()
 }
 restore();art=draw(g,line,s,points);
 function snapshot(){
  return {loaded:s.loaded,trace:complete(s)?s.trace.slice():[0,0,0],armed:s.armed,
   printed:s.printed,read:s.read,outcome:s.outcome}
 }
 function record(){
  const t=train.state;
  const near=g.player.pos.distanceToSquared(scale)<5**2;
  if(!s.armed||!g.city.underLine?.active||!near||!t?.active||t.phase!=='moving'||!g.player.alive)return cancel();
  const {direction:d,center:c,pass}=t;
  if(!prev||prev.d!==d||prev.pass!==pass||(c-prev.c)*d<0)cancel();
  const last=prev;prev={d,c,pass};
  if(!last)return;
  for(let n=0;n<3;n++){
   const i=d>0?2-n:n,offset=(i-1)*18;
   if((last.c+offset-x)*d>=0||(c+offset-x)*d<0)continue;
   if(n&&!s.trace[i+d])continue;
   s.trace[i]=i===s.loaded?27:18;
   g.audio?.playAt?.('ui_confirm',scale);
   if(complete(s)){
    s.armed=false;save();hint('Trace ready · Collect the strip at the back of the weigh room')
   }else hint(marks[i]+' · '+s.trace[i]+' t')
  }
 }
 const report=()=>marks.map((name,i)=>name+' '+s.trace[i]+' t').join(' · ');
 const clear=()=>watch?.alerted?.()?'Lose the patrol before using the equipment':'';
 const actions=[
  {id:'count-order',pos:home,text:'Read the EMPTY declaration',hold:.3,enabled:()=>!s.read,
   use(){
    s.read=true;
    say('Three coaches at eighteen tonnes each. Again. The repair crew never came home. Check the scale across the tracks.');
    hint('West weigh room · Cross at the ramp when clear')
   }},
  {id:'count-arm',pos:scale,text:'Arm the weigh recorder',hold:1.1,enabled:()=>!s.armed&&!complete(s),deny:clear,
   use(){
    if(!s.started)s.loaded=Math.floor(Math.random()*3);
    s.started=s.read=s.armed=true;cancel();
    say('The slip says all three weigh eighteen tonnes empty. Stay by the scale for a complete pass.')
   }},
  {id:'count-print',pos:printer,text:'Print the three coach weights',hold:1.1,
   enabled:()=>complete(s)&&!s.printed,deny:clear,
   use(){s.printed=true;say(report());hint('North inspection board · Select the coach above 18 t')}},
  ...marks.map((mark,i)=>({id:'count-'+mark.toLowerCase(),pos:buttons[i],text:'Order inspection · '+mark,hold:.9,
   enabled:()=>s.printed&&!s.outcome,deny:clear,
   use(){
    if(i!==s.loaded){
     s.printed=false;s.trace.fill(0);cancel();
     say(mark+' reads empty. They kept the strip. Arm the recorder again for fresh evidence.');return
    }
    s.outcome='inspection';
    say(mark+' weighed twenty-seven tonnes. The empty declaration is struck out. Inspection ordered.');
    hint('The Count Is Wrong · '+mark+' marked for inspection')
   }}))
 ];
 function target(){
  if(s.outcome)return null;
  if(!s.read)return {pos:home,label:'The Count Is Wrong · Read the declaration'};
  if(s.printed)return {pos:home,label:'Inspect the overloaded coach · North wall',prompt:report()};
  if(complete(s))return {pos:printer,label:'Collect the strip · Rear printer',prompt:report()};
  if(!s.armed)return {pos:scale,label:'West weigh room · Arm the recorder'};
  const near=g.player.pos.distanceToSquared(scale)<25;
  return {pos:scale,label:near?'Stay near the scale · Wait for a full pass':'Return to the scale for a full pass',
   prompt:s.trace.some(Boolean)?marks.map((m,i)=>m+' '+(s.trace[i]||'–')).join(' · '):'Empty weight 18 t · Stay within 5 m'}
 }
 function status(){
  return s.outcome?marks[s.loaded]+' marked':s.printed?'Strip collected':complete(s)?'Ready to print':s.armed?'Recording':'Declared empty'
 }
 return {actions,home,snapshot,restore,target,status,
  summary:()=>s.outcome?'The inspection order replaces the empty declaration.':target().prompt||target().label,
  update(dt){if(dt>0)record();art.update(dt)},dispose(){art.dispose?.()}}
}
