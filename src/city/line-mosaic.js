// Hold Still. A completed impression survives a trip, a train phase does not.
import {mosaicArt} from './line-mosaic-art.js';
import {galleryPrints,galleryArt} from './line-prints.js';
const X=43;
export function lineMosaic(g,line,watch,train,s){
 const wall=line.at(X,-6.78,1),desk=line.at(10,14.66,1),crate=line.at(34,19.45,1);
 const left=line.at(X-1.48,-6.78,1),right=line.at(X+1.48,-6.78,1);
 const active=()=>!!g.city?.underLine?.active;
 const shake=()=>train.crossing(X);
 const say=text=>g.ui?.subtitle?.('Tako',text,6);
 const denied=()=>watch?.alerted?.()||g.ai?.alert==='combat'?'Break contact to work on the mosaic':'';
 const still=()=>denied()||(shake()!=='safe'?'Wait for the train to pass':'');
 const working=()=>s.started&&!s.outcome;
 const choose=()=>working()&&s.fitted&&s.rubbed;
 const mouth=g.world?.uptown?.subsurface?.mouths?.find(m=>m.id==='collector-north');
 const poses=mouth&&galleryPrints(mouth.pos);
 let art,prints;
 function clearPrints(){prints?.dispose();prints=null}
 function restore(raw){
  const complete=raw?.started===true&&raw.pieces===3&&raw.fitted===true&&raw.rubbed===true;
  s.outcome=complete&&['name','signatures'].includes(raw.outcome)?raw.outcome:'';
  s.started=raw?.started===true;
  s.pieces=s.started&&Number.isInteger(raw?.pieces)&&raw.pieces>=0&&raw.pieces<=3?raw.pieces:0;
  s.fitted=s.pieces===3&&raw?.fitted===true;
  s.rubbed=s.fitted&&raw?.rubbed===true
 }
 function snapshot(){
  const {started,pieces,fitted,rubbed,outcome}=s;
  return {started,pieces,fitted,rubbed,outcome}
 }
 function action(id,pos,text,hold,enabled,deny,apply){
  return {id:'mosaic-'+id,pos,text,hold,enabled,deny,use(){
   // Recheck the final frame in case a warning interrupted the hold.
   if(!active()||!enabled()||deny())return;
   apply()
  }}
 }
 function collect(bit){
  s.pieces|=bit;
  say(s.pieces===3?'Both halves. Back to the broken panel by the north wall.':
   bit===1?'Letters on one face. The other half is on the crate.':'The tilers signed the back. Look on the desk for the other half.')
 }
 const actions=[
  action('start',wall,'Hold Still · Read the tiler’s request',.4,()=>!s.started,()=>'',()=>{
   s.started=true;
   say('They kept our tiles in the workshop across the tracks. One on the desk, one on a crate.')
  }),
  action('desk',desk,'Take the turquoise fragment',.65,()=>working()&&!(s.pieces&1),denied,()=>collect(1)),
  action('crate',crate,'Take the amber fragment',.65,()=>working()&&!(s.pieces&2),denied,()=>collect(2)),
  action('fit',wall,'Fit both pieces under the charcoal sheet',1.4,()=>working()&&s.pieces===3&&!s.fitted,still,()=>{
   s.fitted=true;
   say('The clamps are loose. The next train will shake the charcoal into the cuts.')
  }),
  action('name',left,'Keep the place name · Cover the signatures',1.1,choose,still,()=>{
   s.outcome='name';say('Freedom Square. That’s what my father called it, whatever the map said.')
  }),
  action('signatures',right,'Keep the signatures · Cover the place name',1.1,choose,still,()=>{
   s.outcome='signatures';say('Maia, Lali, Givi. Thirty years I’ve walked past their work.')
  })
 ];
 function status(){
  if(s.outcome)return s.outcome==='name'?'Freedom Square restored':'Three signatures preserved';
  if(!s.started)return 'A broken mosaic';
  if(!s.pieces)return 'Find both fragments';
  if(s.pieces!==3)return 'One fragment recovered';
  if(!s.fitted)return 'Fit both pieces';
  return s.rubbed?'Choose the face to keep':'Wait for the train'
 }
 function target(){
  if(s.outcome)return null;
  if(!s.started)return {pos:wall,label:'Hold Still · Cracked mosaic',prompt:'North wall · Read the tiler’s request'};
  if(s.pieces!==3){
   const next=s.pieces===2||!s.pieces&&g.player.pos.distanceToSquared(desk)<g.player.pos.distanceToSquared(crate);
   return {pos:next?desk:crate,label:next?'Turquoise tile · Workshop desk':'Amber tile · Workshop crate',prompt:'South workshop · Use a marked crossing'}
  }
  const prompt=!s.fitted?'Fit both pieces between trains':!s.rubbed?'Wait on the platform for the train to press the sheet':
   'One sheet · Left for Freedom Square or right for the tilers’ names';
  return {pos:wall,label:'Hold Still · North wall',prompt}
 }
 function summary(){
  if(s.outcome)return status()+'. The finished panel remains on the north wall.';
  return target().prompt
 }
 function clearWall(){art?.dispose();art=null}
 function dispose(){clearWall();clearPrints()}
 function update(dt){
  if(!active()){dispose();return}
  if(poses&&g.scene&&globalThis.document&&poses.some(([x,y,z])=>{
   const p=g.player.pos;
   return (p.x-x)**2+(p.y-y)**2+(p.z-z)**2<50**2
  })){
   if(prints&&prints.outcome!==s.outcome)clearPrints();
   prints??=galleryArt(g.scene,poses,s.outcome)
  }else clearPrints();
  const state=shake();
  if(dt>0&&working()&&s.fitted&&!s.rubbed&&state==='blocked'){
   s.rubbed=true;g.city.requestSave?.();
   if(g.player.pos.distanceToSquared(wall)<64)say('One good sheet. The place name on the left, the signatures on the right. I can save one.')
  }
  if(g.scene&&globalThis.document&&g.player.pos.distanceToSquared(wall)<110**2){
   art??=mosaicArt(g.scene,line);
   art.update(s,state==='blocked',dt)
  }else clearWall()
 }
 restore(s);
 return {home:wall,actions,target,status,summary,snapshot,restore,update,dispose}
}
