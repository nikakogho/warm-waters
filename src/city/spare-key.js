import {Mesh,MeshStandardMaterial} from 'three';
import {goodsBatch} from './goods-batch.js';

// Two hooks, one ring. Use the same physical red thread and keys in either
// outcome, a little below eye level on the plaster inside each arch.
function fittings(keys){
 const {box,ring,finish}=goodsBatch(false),brass=0xd6a254,red=0xd33925;
 if(!keys){
  box(0,0,0,.34,.39,.047,0x593324);
  box(0,0,.025,.30,.35,.018,0x22655e);
  for(const x of [-.12,.12])for(const y of [-.145,.145])box(x,y,.037,.016,.016,.009,brass);
  box(0,.09,.069,.02,.02,.084,brass);
  box(0,.105,.11,.02,.04,.02,brass);
  // A worn chalk stencil of a key.
  ring(-.063,-.052,.04,.034,.007,0xeee2b4,0);
  box(.025,-.052,.04,.12,.013,.012,0xeee2b4);
  for(const x of [.047,.077])box(x,-.068,.04,.012,.026,.012,0xeee2b4)
 }else{
  ring(0,.051,.069,.05,.007,0xffd990,0);
  for(let i=-1;i<=1;i++){
   const x=i*.045,y=i===0?-.015:.008,c=i===-1?0xbcc7cf:brass;
   ring(x,y,.073,.021,.006,c,0);
   box(x,y-.085,.073,.012,.138,.012,c);
   for(const h of [.147,.123])box(x+.012,y-h,.073,.027,.012,.012,c)
  }
  box(.016,.031,.093,.106,.021,.011,red,0,0,.38);
  box(.074,.023,.093,.022,.076,.011,red,0,0,.64)
 }
 return finish()
}

export function installSpareKey(g){
 const c=g.city,p=g.player,court=g.world.uptown?.courtyards?.find(q=>q.id==='lermontovi');
 // No spatial data crosses layouts. Compact keeps Maia's unfinished request.
 let offered=false;
 const persistence={snapshot:()=>offered,restore:q=>{offered=q===true}};
 if(!court||!g.world.uptown.survey)return persistence;
 const {at,start,end,yaw}=court,host=at(start+3.4,-1.6);
 const hooks=[at(start,1.805),at(end,-1.805)],ids=['keys:gate','keys:maia'];
 const outcome=()=>ids.findIndex(id=>c.progression.claimed(id));
 let woman,plaques,ring,waved=false,fear=0,delay=0,placed=false;
 function furnish(){
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.69}),wood=fittings(false);
  plaques=hooks.map((q,i)=>{
   const m=new Mesh(wood,material);
   m.position.copy(q);m.position.y+=1.39;m.rotation.y=yaw+(i?1:-1)*Math.PI/2;
   m.name=i?'Maia · Inner gate':'Maia · Street gate';g.scene.add(m);return m
  });
  ring=new Mesh(fittings(true),material);ring.name='Sololaki · Red thread';g.scene.add(ring)
 }
 function display(i){
  ring.visible=i>=0;
  if(i>=0){ring.position.copy(plaques[i].position);ring.rotation.copy(plaques[i].rotation)}
 }
 function hide(){
  woman?.dispose();woman=null;waved=placed=false;
  if(plaques){for(const m of plaques)m.visible=false;ring.visible=false}
 }
 const quiet=()=>g.ai.alert==='calm'&&!c.life?.alerted&&!c.occupation?.wanted&&fear<=0;
 const here=()=>g.mission.id==='stairs'&&g.story.roaming&&c.territories.liberated('stairs');
 const free=()=>here()&&quiet()&&!c.chapters?.running&&!c.extraction?.active&&!c.fatherRide?.active&&
  !c.activities?.summary?.()&&!g.metro?.active&&p.alive&&p.mode==='walk'&&p.grounded&&!p.handsBusy;
 function say(who,line){
  delay=5.5;
  if(who==='Maia')woman.play('talk');
  g.ui.subtitle(who,line,delay)
 }
 function talk(){
  const choice=outcome();
  if(placed)return say('Maia',choice?'I’ll sit up a little longer. I’ve put the kettle on.':'I’ll leave the light on over the gate.');
  if(choice===0)return say('Maia','They’re home. I heard them try all three keys. The third one turned.');
  if(choice===1)return say('Maia','A man came asking for the ring. He knew the colour of the thread. I let him in.');
  if(offered)return say('Maia','The street gate if they come late. The far arch if you want me to check who takes them.');
  offered=true;c.requestSave?.();
  say('Maia','Red thread. These are the Gelashvilis’ keys. Near arch so they can get in tonight? Or the far arch, where I can watch them?')
 }
 function hang(i){
  if(!offered||outcome()>=0||!free())return;
  placed=true;offered=false;display(i);
  c.progression.award(ids[i],{xp:45,rep:1,district:'stairs'});
  say('Tako',i?'I’ll leave them inside. Ask what colour the thread is before you hand them over.':
   'Here, under the red rug. Nobody should have to knock on their own gate.');
  c.requestSave?.()
 }
 function scare(pos,radius){
  if(woman&&pos?.distanceToSquared(host)<radius**2){
   if(fear<=0)woman.play('panic');
   fear=9
  }
 }
 g.bus.on('shot',e=>scare(e.pos,e.suppressed?8:35));
 g.bus.on('explosion',e=>scare(e.pos,55));
 g.bus.on('reset',()=>{
  hide();fear=delay=0;
  p.addInteractable({kind:'neighbour',id:'key-maia',text:'Talk to Maia',pos:host,once:false,radius:2.6,
   enabled:()=>!!woman&&delay<=0&&free(),onUse:talk});
  hooks.forEach((pos,i)=>p.addInteractable({kind:'errand',id:ids[i],pos,once:false,radius:2.4,hold:.7,
   text:i?'Leave keys in Maia’s care':'Hang keys for late arrivals',
   enabled:()=>offered&&!!woman&&delay<=0&&outcome()<0&&free(),onUse:()=>hang(i)}))
 });
 function update(dt){
  if(dt<=0)return;
  if(delay>0)delay-=dt;
  if(fear>0&&(fear-=dt)<=0)woman?.play('idle');
  const d=p.pos.distanceToSquared(host);
  if(d>40**2||!here()){if(woman)hide();return}
  if(!woman){
   if(d>32**2)return;
   if(!plaques)furnish();
   for(const m of plaques)m.visible=true;
   display(outcome());
   woman=g.actors.spawn('civilian',{variant:1,id:'key-maia'});
   woman.root.position.copy(host);woman.setWeaponVisible(false);woman.play(fear>0?'panic':'idle')
  }
  if(d<12**2){
   woman.root.rotation.y=Math.atan2(host.x-p.pos.x,host.z-p.pos.z);
   if(!waved&&!offered&&outcome()<0&&free()&&g.physics.lineOfSight(host.clone().setY(host.y+1.5),p.eye())){
    waved=true;woman.play('wave');
    g.ui.subtitle('Maia','Tako! The prison sent a parcel.',2.2);delay=2.2
   }
  }
 }
 return {...persistence,update,get locations(){
  if(!here()||outcome()>=0)return [];
  return [{x:host.x,z:host.z,label:offered?'The Spare Key · Choose a hook':'The Spare Key · Meet Maia'}]
 }}
}
