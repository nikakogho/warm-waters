import * as T from 'three';
import {K,KNIFE,gripKnife} from '../story/cups-pose.js';
import {vakhoPhoto} from '../world/cups-photo.js';
import {CUPS} from '../story/voices/cups.js';
import {B} from '../actors/bones.js';
import {companions} from './war-force.js';

const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const yaw=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
const dialogue=['sit','truck','baker','alive','who','box','many'];

function service(h){
 const group=new T.Group(),knife=new T.Group();
 group.add(knife);
 const photo=vakhoPhoto(group),paper=h.at(4.02,-16.54,4.004);
 const flat=new T.Quaternion().setFromEuler(new T.Euler(0,h.yaw+1.3,0));
 function showPhoto(k,camera){
  photo.position.copy(paper);photo.quaternion.copy(flat);
  if(k>0){
   camera.updateMatrixWorld();
   photo.position.lerp(camera.localToWorld(new T.Vector3(0,-.025,-.27)),k);
   photo.quaternion.slerp(camera.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2)),k)
  }
 }
 const porcelain=new T.MeshStandardMaterial({color:0xefddc1}),tea=new T.MeshStandardMaterial({color:0x802e09,roughness:.2});
 const cup=new T.LatheGeometry([[0,.004],[.03,.004],[.049,.055],[.049,.074],[.045,.074],[.045,.065],[0,.065]].map(v=>new T.Vector2(...v)),24);
 const saucer=new T.CylinderGeometry(.079,.06,.008,24),drink=new T.CylinderGeometry(.045,.045,.002,24),handle=new T.TorusGeometry(.019,.004,6,18);
 for(const sign of [-1,1]){
  const set=new T.Group();group.add(set);set.position.copy(h.at(4.4,-16.5+sign*.31,4.005));set.rotation.y=h.yaw+sign*.9;
  for(const [geo,mat,x,y] of [[saucer,porcelain,0,0],[cup,porcelain,0,0],[drink,tea,0,.066],[handle,porcelain,.052,.04]]){
   const m=new T.Mesh(geo,mat);m.position.set(x,y,0);set.add(m)
  }
 }
 const blade=new T.BoxGeometry(.003,.033,.19,1,1,6),v=blade.attributes.position;
 for(let i=0;i<v.count;i++)if(v.getY(i)<0)v.setY(i,v.getY(i)+.032*Math.pow(.5-v.getZ(i)/.19,4));
 blade.computeVertexNormals();
 for(const [geo,color,y,z] of [[blade,0xdfdedb,0,-.095],[new T.BoxGeometry(.022,.026,.125),0x6b3421,-.003,.075],[new T.BoxGeometry(.024,.028,.018),0xcab583,-.003,.012]]){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.38}));m.position.set(0,y,z);knife.add(m)
 }
 const rest=h.at(3.71,-16.3,4.013),rotation=new T.Quaternion().setFromEuler(new T.Euler(0,h.yaw-Math.PI/2,Math.PI/2,'YXZ'));
 function lay(){showPhoto(0);knife.position.copy(rest);knife.quaternion.copy(rotation)}
 lay();return {showPhoto,group,knife,lay,rest,rotation}
}

export function installKitchen(g,finish){
 const p=g.player,h=g.world.uptown.kitchen,w=new T.Vector3(),reach=h.at(3.15,-16.5,3.2),lunge=h.at(2,-15.82,3.2);
 let running=false,done=false,stage='approach',t=0,nan,props,roster={},clock=0;
 let more,line,wait,dodge,cuts,round,bar,elapsed;
 const phase=id=>{stage=id;t=0};
 const say=(id,o)=>g.voice.say(CUPS[id],o??(CUPS[id].who==='nanuli'?{pos:nan.root.position,follow:{pos:nan.root.position,actor:nan}}:{})).seconds;
 const homes=[h.door,h.lower,h.at(5,-8),h.at(0,-2)];
 function guards(){
  const men=homes.map((pos,i)=>({id:'kitchen-'+i,pos,yaw:h.yaw,type:i===2?'officer':'rifleman',patrol:[pos,h.lower],from:h.cellar[i]}));
  more??=companions(g,men.map(m=>({...m,patrol:[]})));
  for(const s of [...men,...more(g.city.war?.force?.('cups'))]){
   const {id}=s;
   if(g.ai.enemies.some(e=>e.id===id)||roster[id]<=0)continue;
   const e=g.ai.placePost(s,s.from);
   if(e){e.kitchenGuard=true;if(roster[id]>0)e.health=Math.min(e.health,roster[id])}
  }
 }
 function hands({go,poses,cur,arms,E,camera}){
  if(stage!=='bar'){const k=E(9);go('left','guard',k,0,-.03);go('right','open',k,0,-.03);return true}
  const k=E(20);camera.updateMatrixWorld();
  for(const [sd,q]of[['right',.10],['left',.17]]){
   const W=poses.get('grab'+sd),c=cur[sd],R=arms[sd];
   camera.worldToLocal(nan.world(B.foreR,0,-q-.04,0,w));w.z+=.045;w.x+=sd==='right'?.03:-.03;
   c.p.lerp(w,k);c.q.slerp(W.q,k);R.pos.copy(c.p);R.quat.copy(c.q);R.fingers(W.g,k)
  }
  return true
 }
 function begin(){
  if(!nan||g.city.occupation?.wanted||g.ai.alert!=='calm'){g.ui.toast('Lose the patrol before sitting down','warn');return}
  p._.move.setCrouch(false);p.mode='scene';p.blocked=true;p.unarmed=true;p.setHands();
  p.vel.set(0,0,0);p.speed=0;p.sprinting=false;p.scene={hands:null};
  p.cam={pos:g.camera.position.clone(),yaw:p.yaw,pitch:p.pitch,roll:0};
  line=dodge=cuts=round=elapsed=0;wait=.6;phase('tea')
 }
 function release(){
  if(p.mode!=='scene'||!p.cam)return;
  p.yaw=p.cam.yaw;p.pitch=p.cam.pitch;p.cam=null;p.blocked=false;p.scene=null;p.mode='walk';p.unarmed=false;p.setHands();
  p._.move.motor.grounded=p.grounded=true;g.ui.prompt(null)
 }
 function scene(dt){
  t+=dt;
  const n=nan.root.position,c=p.cam,k=1-Math.exp(-dt*8),hold=g.settings.struggleHold;
  if(stage==='tea'){
   if((wait-=dt)<=0){
    if(line<dialogue.length)wait=say(dialogue[line++])+.45;
    else{phase('reach');nan.play('cupsKnife');nan.setMove(1,0)}
   }
  }else if(stage==='reach'){
   n.lerpVectors(h.nan,reach,smooth(t/.95));K.reach=smooth((t-.76)/.6);K.close=smooth((t-1.23)/.34);
   if(t>.92)nan.setMove(0,0);
   if(t>1.57){phase('draw');p.scene.hands=hands;nan.setMove(-1,0)}
  }else if(stage==='draw'){
   n.lerpVectors(reach,h.nan,smooth(t/.94));K.reach=1-smooth(t/.58);
   if(t>.94){phase('wind');nan.setMove(0,0)}
  }else if(stage==='wind'){
   K.back=smooth(t/KNIFE.wind);
   dodge=T.MathUtils.clamp(dodge+g.input.axis().x*dt*2,-.56,.56);
   g.ui.prompt('[A / D] Step aside');
   if(t>=KNIFE.wind){g.audio?.playAt?.('melee_swing',n);phase('lunge')}
  }else if(stage==='lunge'){
   K.thrust=smooth(t/KNIFE.lunge);K.back=1-K.thrust;n.lerpVectors(h.nan,lunge,K.thrust);
   if(t>=KNIFE.lunge){
    if(Math.abs(dodge)<.36){
     ++cuts;g.audio?.playAt?.('melee_hit',p.pos);p.damage(KNIFE.dmg*(g.difficulty?.enemyDamage??1),{type:'knife',from:n.clone()});c.roll=.08;phase('reset')
    }else phase('open')
   }
  }else if(stage==='open'){
   g.ui.prompt('[F] Catch her wrist',1-t/KNIFE.open,{action:'melee',hold:true});
   if(g.input.pressed('melee')||hold&&g.input.down('melee')){phase('bar');bar=.34}
   else if(t>=KNIFE.open)phase('reset')
  }else if(stage==='bar'){
   K.held=smooth(t/.24);K.thrust=1-K.held;
   bar+=(hold&&g.input.down('melee')?.62*dt:g.input.pressed('melee')?.115:0)-.24*dt;
   K.push=bar;g.ui.prompt(hold?'Hold [F] to push back':'Tap [F] to push back',bar,{action:'melee',hold:true});
   if(bar>=1){++round;wait=say(['son','otar','yes'][round-1]);phase('reset')}
   else if(bar<=0)phase('reset')
  }else if(stage==='reset'){
   const ease=smooth(t/.7),relax=Math.exp(-8*dt);
   K.held*=relax;K.thrust*=relax;dodge*=relax;
   n.lerpVectors(lunge,h.nan,ease);g.ui.prompt(null);
   if(t>Math.max(.85,wait)){dodge=K.held=K.thrust=wait=0;phase(round===3?'drop':'wind')}
  }else if(stage==='drop'){
   if(t>1){
    phase('photo');p.scene.hands=null;nan.play('cupsSpent');props.lay();
    g.ui.subtitle('Tako','Vakho. Today’s paper. A son for a plumber.',4)
   }
  }else if(stage==='photo'){
   props.showPhoto(smooth(t/.7)*smooth((4.5-t)/.7),g.camera);
   if(t>=4.5){
    release();phase('escape');guards();say('surrounded',{pa:true,pos:h.lower});
    g.city.requestSave();return
   }
  }
  if(!p.alive)return;
  if(p.scene.hands&&((elapsed+=dt)>KNIFE.limit||cuts>=KNIFE.cuts)){
   release();p.damage(9999,{type:'knife',from:n.clone()});return
  }
  const take=stage==='reach'||stage==='draw'&&t<.3;
  nan.root.rotation.y=turn(nan.root.rotation.y,yaw(n,take?props.rest:p.pos),k);
  if(stage==='reach'&&t>1.33||!['tea','reach','photo'].includes(stage)){
   const f=stage==='reach'?smooth((t-1.33)/.24):stage==='drop'?1-smooth(t):1;
   gripKnife(nan,props.knife,props.rotation,f);props.knife.position.lerp(props.rest,1-f)
  }
  p.pos.lerp(w.copy(h.stand).addScaledVector(wRight,dodge),k);
  c.pos.lerp(w.copy(p.pos).setY(p.pos.y+1.62),k);
  // At arm's length the wrist is below the centre of the view. Follow
  // the thrust down, keeping the raised forearm visible during the catch.
  const pitch=p.scene.hands?-.25-.31*Math.max(K.thrust,K.held,stage==='bar'?1:0):-.09;
  c.yaw=turn(c.yaw,yaw(p.pos,n),k);c.pitch+=(pitch-c.pitch)*k;c.roll*=1-k
 }
 const wRight=h.at(3,-15,3.2).sub(h.stand);
 const clear=()=>!g.city.occupation?.wanted&&g.ai.alert==='calm';
 const point=(v,label)=>({x:v.x,z:v.z,label});
 function target(){
  if(!running)return null;
  if(stage==='escape')return point(h.street,clear()?'Escape the house · Reach the street':'Break contact · Lose the patrol');
  if(stage!=='approach')return point(h.nan,'Disarm Nanuli');
  return p.pos.y<h.door.y-1?point(h.lower,'Climb the courtyard stairs'):point(h.stand,'Meet Nanuli · Upstairs kitchen')
 }
 g.bus.on('reset',()=>{
  p.addInteractable({id:'kitchen-table',kind:'tea',once:false,pos:h.nan,radius:2.5,hold:.5,text:'Have tea with Nanuli',
   enabled:()=>running&&stage==='approach'&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&p.pos.distanceTo(h.stand)<1.2,onUse:begin});
  p.addInteractable({id:'kitchen-note',kind:'tea',once:false,pos:h.table,radius:2.3,hold:.3,text:'Look at Vakho’s photograph',
   enabled:()=>done&&p.mode==='walk'&&p.grounded&&Math.abs(p.pos.y-h.nan.y)<.4,
   onUse:()=>g.ui.subtitle('Belsky',CUPS.b5.en+' '+CUPS.b6.en,7)})
 });
 g.bus.on('enemy:killed',({enemy})=>{if(enemy?.kitchenGuard){roster[enemy.id]=0;g.city.requestSave()}});
 return {
  get running(){return running},get stage(){return stage},target,
  locations:()=>running?[target()]:[],
  replayTable(){
   if(!props){props=service(h);g.scene.add(props.group)}
   props.lay();props.group.visible=true
  },
  start(){
   if(running||done)return;
   running=true;phase('approach');
   if(!g.city.save()){running=false;g.ui.toast('Wait for the search to end before starting','warn');return}
   g.city.pin=null;g.city.footpath=null;say('call',{radio:true})
  },
  snapshot(){
   for(const e of g.ai.enemies)if(e.kitchenGuard)roster[e.id]=e.alive&&!e.yielded?e.health:0;
   return {running,escape:stage==='escape',roster:{...roster}}
  },
  restore(s,completed){
   if(running&&!['approach','escape'].includes(stage))release();
   nan?.dispose();nan=null;props?.lay();Object.keys(K).forEach(key=>K[key]=0);
   running=!!s?.running&&!completed;done=completed;roster={...s?.roster};clock=0;
   phase(s?.escape?'escape':'approach')
  },
  update(dt){
   const d=p.pos.distanceToSquared(h.nan);
   if(props)props.group.visible=d<36**2;
   else if(d<36**2){props=service(h);g.scene.add(props.group)}
   if(!running){
    if(nan&&d>45**2){nan.dispose();nan=null}
    if(done&&(clock-=dt)<=0){
     clock=2;for(const e of g.ai.enemies)if(e.kitchenGuard&&e.alive&&e.pos.distanceToSquared(p.pos)>110**2&&!g.physics.lineOfSight(p.eye(),e.eye))g.ai.withdrawPost(e)
    }
    return
   }
   if(!nan&&d<45**2){
    nan=g.actors.spawn('civilian',{look:'nanuli'});nan.root.position.copy(h.nan);
    nan.root.rotation.y=yaw(h.nan,h.stand);nan.play(stage==='escape'?'cupsSpent':'talk')
   }
   if(stage==='escape'){
    if((clock-=dt)<=0){
     clock=.6;guards();
     if(!h.inside(p.pos.x,p.pos.z)&&(d>30**2||p.pos.distanceToSquared(h.street)<5**2)&&clear()){
      running=false;done=true;finish();g.city.requestSave()
     }
    }
   }else if(stage!=='approach'&&p.mode==='scene'&&dt>0)scene(dt)
  }
 }
}
