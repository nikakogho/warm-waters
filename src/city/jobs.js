// After The Stairs. The stolen radios can carry a roll call if two street
// repeaters are back online. The convoy can hear the test tone too.
import * as THREE from 'three';

const compactStations=[
 {x:-280,z:-278,label:'Liberty Square · collect the relay kit',verb:'Take the fuses',seconds:1.1},
 {x:-288,z:-424,label:'Rustaveli · patch the repeater',verb:'Patch the line',seconds:3.5},
 {x:-316,z:-515,label:'Vera Park · patch the repeater',verb:'Patch the line',seconds:3.5},
 {x:-447,z:-290,label:'Mtatsminda · send the roll call',verb:'Transmit',seconds:4}
];
// A fold-down cover, signal lamp, ceramic fuse and a whip aerial. Only
// nearby cabinets draw. The pale stripe catches light from both sides.
function cabinet(scene,x,y,z){
 const root=new THREE.Group(),lid=new THREE.Group(),unit=new THREE.BoxGeometry();
 root.name='Roll call · street radio';root.position.set(x,y,z);scene.add(root);
 const box=(group,x,y,z,w,h,d,color,glow=false)=>{
  const m=new THREE.Mesh(unit,glow?new THREE.MeshBasicMaterial({color}):new THREE.MeshStandardMaterial({color,roughness:.68}));
  m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);return m
 };
 const iron=0x343f42,orange=0xef6721,ivory=0xfcdeb2;
 box(root,0,.38,0,.11,.96,.11,iron);box(root,0,.06,0,.28,.15,.28,iron);
 box(root,0,1,0,.48,.7,.32,orange);box(root,0,1.34,0,.53,.05,.39,iron);
 box(root,0,1.24,0,.484,.065,.325,ivory);box(root,-.17,1.79,0,.012,.87,.012,iron);
 box(root,0,.96,.165,.42,.45,.02,iron);box(root,-.11,.97,.185,.04,.25,.04,ivory);
 box(root,0,.97,.185,.04,.25,.04,ivory);box(root,.11,.97,.185,.04,.25,.04,ivory);
 root.add(lid);lid.position.set(0,.72,.18);box(lid,0,.235,0,.44,.47,.035,orange);
 for(let n=0;n<4;n++)box(lid,0,.2+n*.042,.021,.27,.015,.01,iron);
 const lamp=box(root,.11,1.41,0,.085,.1,.085,0xffb545,true);
 root.rotation.y=x===-316?Math.PI/2:x===-447?0:-Math.PI/2;
 root.visible=false;
 return {root,lid,lamp,point:new THREE.Vector3(x,y+1,z)}
}

export function installJobs(g){
 const coords=g.world?.uptown?.relays;
 const stations=coords?compactStations.map((s,i)=>({...s,x:coords[i][0],z:coords[i][1]})):compactStations;
 const p=g.player,boxes=stations.map(({x,z})=>cabinet(g.scene,x,g.world.groundAt(x,z),z));
 let bits=0,hold=0,progress=-1,prompt,saveDelay=0,elapsed=0;
 const distance=i=>Math.hypot(p.pos.x-stations[i].x,p.pos.z-stations[i].z);
 const next=()=>!bits?0:bits===7?3:bits===15?-1:bits===5?1:bits===3?2:distance(1)<=distance(2)?1:2;
 const say=(speaker,text)=>{
  g.ui.subtitle(speaker,text,6);
  g.bus.emit('dialogue',{speaker,text,channel:'radio',radio:true,seconds:6});
 };
 function finish(i){
  bits|=1<<i;hold=0;prompt=undefined;
  if(!i){
   say('Otar','Two fuses. One for each repeater. Wait for the patrol to pass before you test the line.');
   g.ui.toast('Roll call  ·  Rustaveli and Vera Park, either order');
  }else if(i===3){
   say('Nanuli','I heard both names. So did the whole courtyard. Leave the line open, Tako.');
   const fitted=['ak','smg'].find(id=>g.weapons.owns(id)&&g.weapons.attach(id,'bigmag'));
   g.weapons.addAmmo();p.medkits=Math.min(p.maxMedkits,p.medkits+1);
   g.ui.toast('Roll call complete  ·  Cache opened'+(fitted?'  ·  Extended '+fitted.toUpperCase()+' magazine':''),'good');
  }else if(bits===7){
   say('Tako','Papa, I can hear the kitchens again. I’ll read out the missing names from the hill.');
  }else say('Otar',i===1?'Rustaveli answers. Try the box by the park.':'Vera answers. The avenue is still quiet.');
  g.bus.emit('city:relay',{station:i,complete:bits===15});
  saveDelay=.3;
 }
 function update(dt){
  if(!(dt>0)||g.state!=='playing')return;
  elapsed+=dt;
  if(saveDelay>0&&(saveDelay-=dt)<=0&&g.city.save()===false)saveDelay=4;
  const index=next(),site=stations[index];
  if(progress!==index){hold=0;progress=index}
  prompt=undefined;
  if(site&&distance(index)<2.25&&Math.abs(p.pos.y-boxes[index].root.position.y)<1.25){
   const free=p.grounded&&!p.handsBusy&&!p.blocked&&!g.input.down('fire')&&p.mode==='walk';
   const can=free&&g.physics.lineOfSight(p.eye(),boxes[index].point);
   if(can&&g.input.down('interact')){
    if(!hold){
     g.audio?.play?.('radio_on');
     if(index===1||index===2)g.bus.emit('city:transmission',{x:site.x,z:site.z});
    }
    hold+=dt;
   }else hold=0;
   if(hold>=site.seconds)finish(index);
   else prompt=can?'[E] Hold · '+site.verb+(hold?'  '+Math.floor(100*hold/site.seconds)+'%':''):p.mode==='walk'?'Move close with free hands':'Get out to use the radio';
  }else hold=0;
  boxes.forEach(({root,lid,lamp},i)=>{
   root.visible=distance(i)<90;
   if(!root.visible)return;
   const done=bits&(1<<i);
   lid.rotation.x=1.65*(done?1:i===index?hold/site.seconds:0);
   lamp.material.color.setHex(done?0x65ecb6:i===index&&elapsed%1<.65?0xffda6a:0x67543d);
  });
 }
 return {update,snapshot:()=>({bits}),restore(s){
  bits=[0,1,3,5,7,15].includes(s?.bits)?s.bits:0;
  hold=saveDelay=0;prompt=undefined;
 },target(){
  const site=stations[next()];if(!site)return null;
  const {label,x,z}=site;return {label,x,z,prompt};
 }};
}
