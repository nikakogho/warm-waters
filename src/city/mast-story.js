import mission from '../missions/mast.js';
import {dispatchChest} from './avenue.js';
import {installMastGlide} from './mast-glide.js';
import {installMastGuards} from './mast-guards.js';
import {installMastEquipment} from './mast-equipment.js';

// Reuse the authored climb and dialogue. Only geographic anchors change.
// A player may reach a higher landing without walking through a lower marker.
export function installMastStory(g,finish){
 const hill=g.world.uptown.mast,p=g.player,guards=installMastGuards(g),equipment=installMastEquipment(g);
 const steps=mission.objectives.map(o=>({...o,pos:hill.at(...(o.at==='exit'?mission.exit:o.at))}));
 const [base,,,relay,out]=steps;
 let running=false,done=false,step=base,box,elapsed=0,closing=-1;
 const enabled=()=>running&&step===out;
 installMastGlide(g,enabled);
 const ready=()=>p.grounded&&p.alive&&!p.handsBusy&&p.mode==='walk';
 const say=id=>g.ui.subtitle('Tako',mission.radio[id].v[0][0][1],4);
 function pin(){
  const {x,y,z}=p.pos;
  if(y<290){
   const [a,b]=g.world.uptown.chapters.mast;
   return {x:a,z:b,label:'Return to the lower funicular station'}
  }
  if(x> -2084&&z> -758.3)return {x:-2078,z:-758,label:'Tower service stairs'};
  // A descent or a checkpoint below the balcony should point back to a
  // reachable ladder without resetting the mission or giving a second radio.
  const climb=y-base.pos.y;
  const level=climb<22?0:climb<45?1:climb<69?2:3;
  const goal=step===out?out:steps[Math.min(steps.indexOf(step),level)];
  if(goal!==step&&p.pos.distanceToSquared(goal.pos)<goal.r*goal.r)
   return {x:goal.pos.x,z:goal.pos.z,label:'Climb the yellow ladder · E then W'};
  return {x:goal.pos.x,z:goal.pos.z,label:goal===out&&climb<64?'Meet the operator under the wheel':goal.text}
 }
 function advance(next){
  if(g.city.pin?.label===step.text){g.city.pin=null;g.city.footpath=null}
  step=next;g.city.requestSave()
 }
 function take(){
  if(!running||step===out||!ready())return;
  advance(out);if(box)box.visible=false;
  say('relay');g.bus.emit('pickup',{kind:'radio',id:'relay'})
 }
 function deliver(){
  if(!enabled()||!ready())return;
  if(g.ai.alert!=='calm'||g.city.occupation.wanted||g.city.life.alerted){
   g.ui.toast('Lose the patrol before calling the operator','warn');return
  }
  running=false;done=true;closing=0;
  finish();
  // Hosted replay uses the skippable film for both operator lines.
  if(g.replayId==='mast'){closing=-1;return}
  const line=mission.text.outro[0].lines[0];
  g.ui.subtitle(line.speaker,line.text,line.seconds)
 }
 g.bus.on('reset',()=>{
  // Campaign restoration precedes the engine reset. Keep objective and roster.
  closing=-1;
  guards.reset();if(box)box.visible=false;
  p.addInteractable({kind:'radio',id:'relay',once:false,pos:relay.pos,radius:2.25,hold:1.1,
   text:'Take the relay radio',enabled:()=>running&&step!==out&&ready(),onUse:take});
  p.addInteractable({kind:'mast',id:'operator',once:false,pos:out.pos,radius:5,hold:.8,
   text:'Call the wheel operator',enabled:()=>enabled()&&ready(),onUse:deliver})
 });
 return {
  guards,equipment,get running(){return running},get phase(){return running?step.id:null},
  start(){
   if(running||done)return;
   running=true;step=base;elapsed=0;g.city.pin=null;g.city.footpath=null;
   g.city.requestSave();
   g.ui.subtitle('Tako','The other radio is on the tower. Bring it to the man who runs the wheel.',5.2)
  },
  target:()=>running?pin():null,locations:()=>running?[pin()]:[],
  snapshot:()=>({running,phase:step.id,elapsed,guards:guards.snapshot(),equipment:equipment.snapshot()}),
  restore(s,complete){
   done=!!complete;running=!done&&s?.running===true;closing=-1;
   step=steps.find(o=>o.id===s?.phase)||base;
   elapsed=Number.isFinite(s?.elapsed)?Math.max(0,s.elapsed):0;
   if(box)box.visible=false;
   guards.restore(s?.guards);equipment.restore(s?.equipment)
  },
  update(dt){
   guards.update(dt,running,done);equipment.update(dt);
   if(closing>=0&&(closing+=dt)>=4.9){
    const line=mission.text.outro[0].lines[1];
    g.ui.subtitle(line.speaker,line.text,line.seconds);closing=-1
   }
   if(!running)return;
   elapsed+=dt;
   if(elapsed-dt<5.5&&elapsed>=5.5&&step===base)say('start');
   if(step===out)return;
   const near=p.pos.distanceToSquared(relay.pos)<85**2;
   if(near&&!box){
    box=dispatchChest(true);box.position.copy(relay.pos);box.rotation.y=-Math.PI/2;g.scene.add(box)
   }
   if(box)box.visible=near;
   if(!ready())return;
   for(let j=2;j>=steps.indexOf(step);j--){
    const s=steps[j];
    if(p.pos.distanceToSquared(s.pos)>s.r*s.r)continue;
    advance(steps[j+1]);say(s.say);break
   }
  }
 }
}
