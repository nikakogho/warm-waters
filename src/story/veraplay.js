import {replayKey} from '../core/replay-storage.js';
// What happens in "Lamp Nine" besides the plain objectives: the call at the start, the people below, the tape and the minute after it. Made by story/index.js for a mission with `script`.
// The world side (doors, desk, plan, broadcast) is world/shelter.js through ctx.world.shelter and ctx.world.hooks. Lines: voices/vera.js.
import * as THREE from 'three';
import {VERA as V,DURING} from './voices/vera.js';import {bucket} from '../cine/setdress.js';
const P3=(x,z,y=0)=>new THREE.Vector3(x,y,z),WAIT=12,KEY='[N] ';
const GIA=P3(-52.7,53.5),VET=P3(-19.7,61.3),FIRE=P3(-18.85,61.35),DOOR=P3(-17.5,53.9,1.2),FOOT=P3(2.6,18.9),CORNER=P3(-67.9,63.1),BACK=P3(-60.4,63.1);
// what each part of the recording is heard from (DURING), and the three looks at the city, as shares of it
const HEAR={radio:{pos:P3(-15.4,59.6,1.2),radio:true},phone:{pos:P3(-18.7,57.7,.9),phone:true},corridor:{pos:P3(-24,53.1,1.2),muffled:true},outside:{pos:P3(-17,58.2,3.2),muffled:true},door:{pos:DOOR,muffled:true}};
const LOOKS=[[.392,'watch1'],[.535,'watch2'],[.862,'watch3']];
const NINE=[.18,.25,.18,.25,.18,.6,1.1]; // three short, one long: on, off, on ...
export function veraplay(ctx,story){const{bus}=ctx;let st={},seq=null,own=[],gia=null,vet=null,lom=null,fire=null,nine=null,wall=null;
 const SH=()=>ctx.world.shelter,D=()=>SH().api.doors,active=()=>ctx.mission.script===veraplay,snd=(n,o)=>ctx.audio?.play?.(n,o),at=(n,p,o)=>ctx.audio?.playAt?.(n,p,o);
 // lines one after the other: [[line,opts,gap after]], then done()
 const say=(list,done)=>{seq?.h?.stop();seq={list,i:-1,t:0,done,h:null}},hush=()=>{seq?.h?.stop();seq=null};
 function talk(dt){if(!seq)return;if((seq.t-=dt)>0)return;const q=seq;if(++q.i>=q.list.length){seq=null;q.done?.();return}const[l,o,gap=.35]=q.list[q.i];q.h=ctx.voice.say(l,o||{});q.t=q.h.seconds+gap}
 const near=(p,r)=>{const a=ctx.player.pos;return Math.abs(a.y-p.y)<2&&Math.hypot(a.x-p.x,a.z-p.z)<r},sees=p=>ctx.physics.lineOfSight(ctx.player.eye(),p.clone().setY(p.y+1.45)),calm=()=>ctx.ai.alert==='calm';
 const ask=t=>ctx.ui.ask?.(t);

 // ---- people
 function person(id,type,opts,p,yaw,anim='idle'){const actor=ctx.actors.spawn(type,{id,...opts});actor.root.position.copy(p);actor.root.rotation.y=yaw;actor.setWeaponVisible?.(false);actor.play?.(anim);const c={id,who:id,actor,pos:actor.root.position,yaw,home:p.clone(),state:'held',path:null,i:0,t:0};story.civilians.push(c);return c}
 const gone=c=>{if(!c)return;c.offAid?.();c.actor.dispose?.();const L=story.civilians,i=L.indexOf(c);if(i>=0)L.splice(i,1)};
 function people(){gia=person('gia','civilian',{look:'gia'},GIA,.4);vet=person('vetrov','officer',{look:'vetrov'},VET,.94)}
 function leave(){const p=ctx.nav.path(gia.pos,FOOT);gia.path=p||[];gia.i=0;gia.t=4;gia.state='freed'} // he goes to the ladder; once there and out of sight he is up and away
 // a soldier who is only met: comes to the corner, sees her, looks at the floor, goes back
 function lomov(dt){if(!st.lomov){if(lom)return;const p=ctx.player.pos;if(!calm()||st.radio!=='off'||Math.abs(p.y)>1||p.x<-69||p.x>-66.8||p.z<38||p.z>52||-Math.cos(ctx.player.yaw)<.8||ctx.ai.enemies.some(e=>e.alive&&(e.pos.distanceTo(CORNER)<9||e.pos.distanceTo(BACK)<4)&&Math.abs(e.pos.y)<1))return;
   try{if(localStorage.getItem(replayKey('warm-water:lomov'))==='dead'){st.lomov=true;return}}catch{/* spared, then */}st.lomov=true;lom=person('lomov','rifleman',{variant:2},BACK,0);lom.state='safe';lom.k=0;lom.w=0;return}
  if(!lom)return;const p=lom.pos,to=lom.k===2?BACK:CORNER,dx=to.x-p.x,dz=to.z-p.z,l=Math.hypot(dx,dz),turn=y=>{const d=Math.atan2(Math.sin(y-lom.yaw),Math.cos(y-lom.yaw));lom.yaw+=d*Math.min(1,dt*6);lom.actor.root.rotation.y=lom.yaw};
  if(lom.wounded&&(ctx.time-lom.hurtAt<6||near(lom.pos,2.5))){
   lom.actor.setMove(0,0,true);lom.actor.aimAt(null);return
  }
  if(lom.k===1){lom.w+=dt;lom.actor.setMove(0,0,false);const h=ctx.player.eye();turn(Math.atan2(-(h.x-p.x),-(h.z-p.z)));if(lom.w<1.7)lom.actor.aimAt(null);else lom.actor.aimAt(P3(p.x,p.z-.9,.1));if(lom.w>3.1){lom.k=2;lom.actor.aimAt(null)}return}
  if(l<.12){if(lom.k===2){gone(lom);lom=null;return}lom.k=1;return}const s=Math.min(l,1.45*dt);p.x+=dx/l*s;p.z+=dz/l*s;lom.actor.setMove(1.45,0,false);turn(Math.atan2(-dx,-dz))}

 // ---- things: the fire in the bucket, lamp nine on the desk, the recipe on the wall
 function things(){const G=ctx.scene,b=bucket();b.material.color.set(0x6a6460);b.position.copy(FIRE);b.name='tapes';G.add(b);
  const c=document.createElement('canvas');c.width=64;c.height=128;{const g=c.getContext('2d'),r=g.createRadialGradient(32,96,2,32,84,58);r.addColorStop(0,'rgba(255,232,170,1)');r.addColorStop(.3,'rgba(255,150,50,.85)');r.addColorStop(.7,'rgba(190,50,10,.25)');r.addColorStop(1,'rgba(90,10,0,0)');g.fillStyle=r;g.beginPath();g.moveTo(32,0);g.quadraticCurveTo(62,74,48,122);g.lineTo(16,122);g.quadraticCurveTo(2,74,32,0);g.fill()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;fire=new THREE.Group();for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(.3,.5).translate(0,.25,0),new THREE.MeshBasicMaterial({map:t,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.rotation.y=i*1.047;fire.add(m)}fire.position.copy(FIRE).setY(.32);G.add(fire);
  nine=new THREE.Mesh(new THREE.SphereGeometry(.026,14,10),new THREE.MeshStandardMaterial({color:0x5a2a12,emissive:0xff9a3a,emissiveIntensity:0,roughness:.3}));nine.position.set(-19.86,.845,57.78);nine.name='nine';G.add(nine);const foot=new THREE.Mesh(new THREE.CylinderGeometry(.03,.034,.05,12),new THREE.MeshStandardMaterial({color:0x2a2c2a,roughness:.6}));foot.position.y=-.035;nine.add(foot);
  const q=document.createElement('canvas');q.width=512;q.height=620;{const g=q.getContext('2d');g.textAlign='left';const L=[['ლობიო',70,90,64],['ხახვი, 2',84,180,50],['ქინძი',80,254,50],['ქონდარი',90,328,50],['ნიორი, 2 კბილი',72,404,50]];
   const cut=(s,x,y,z)=>{g.font=`700 ${z}px "Noto Serif Georgian",serif`;for(const[a,b,k]of[[2,2,'rgba(255,250,235,.35)'],[0,0,'rgba(16,11,7,1)']]){g.strokeStyle=g.fillStyle=k;g.lineWidth=3.2;g.save();g.translate(x+a,y+b);g.rotate(-.02);g.fillText(s,0,0);g.strokeText(s,0,0);g.restore()}};for(const l of L)cut(...l);g.lineWidth=8;g.strokeStyle='rgba(16,11,7,1)';for(const d of[0,9]){g.beginPath();g.moveTo(222,398-d);g.lineTo(424,380+d);g.stroke()}cut('მეტი ნიორი',110,520,72);g.beginPath();g.moveTo(108,548);g.lineTo(440,536);g.stroke()}
  const w=new THREE.CanvasTexture(q);w.colorSpace=THREE.SRGBColorSpace;w.anisotropy=8;wall=new THREE.Mesh(new THREE.PlaneGeometry(.78,.945),new THREE.MeshStandardMaterial({map:w,transparent:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-2}));wall.position.set(-54.62,1.36,50.52);wall.name='recipe';G.add(wall)}

 // ---- the tape
 const can=()=>st.gia!=='cell'&&st.gia!=='talk'&&ctx.ai.alert!=='combat'&&!st.end;
 function play(){story.checkpoint.save('tape');const d=D();for(const id of['d10','d11']){const q=d.get(id);d.set(q,false,{quiet:true});q.locked=true;q.sealed=true}at('lock_snap',DOOR);st.was=!!ctx.player.godMode;ctx.player.godMode=true;st.end=1;st.t=0;st.n=st.w=0;story.job('tape');ctx.ui.toast?.('On the box: "For the school. Do not record over."');SH().cast.play();return true}
 function tape(){const c=SH().cast,D0=c.duration;if(!c.playing||!D0)return;const k=c.time/D0;while(st.n<DURING.length&&k>=DURING[st.n][0]){const[,id,w]=DURING[st.n++];ctx.voice.say(V[id],HEAR[w])}
  if(st.w<LOOKS.length&&k>=LOOKS[st.w][0])ctx.cine.director?.play(LOOKS[st.w++][1])}
 bus.on('broadcast:end',({finished})=>{if(active()&&finished&&st.end===1){st.end=2;st.t=0}});
 // two seconds of nothing; lamp nine; her radio, a kitchen, two people who do not speak
 function after(dt){st.t+=dt;const t=st.t,press=ctx.input.pressed('radio')||t>=st.by;
  if(st.end===2){let u=t-2,on=0;for(let i=0;i<NINE.length&&u>=0;i++){on=i%2?0:1;if(u<NINE[i])break;u-=NINE[i];on=0}nine.material.emissiveIntensity=on?7:0;if(on!==st.on){st.on=on;if(on)at('relay',nine.position,{volume:.4,pitch:1.5})}
   if(t>5.6){st.end=3;st.t=0;st.by=WAIT;ask(KEY+'Switch the radio on')}}
  else if(st.end===3){if(press){st.end=4;st.t=0;st.tick=0;st.by=1e9;ask(null);snd('radio_on',{volume:.5})}}
  else if(st.end===4){if(t>1+st.tick){st.tick++;snd('relay',{volume:.16,pitch:st.tick&1?1.9:1.7})}if(t>2.2&&!st.breath){st.breath=1;snd('vox_relief',{volume:.22,pitch:1.25});ctx.ui.subtitle?.('','(a kitchen clock; someone breathing)',4.5,{channel:'radio'})}
   if(t>6&&st.by>1e8){st.by=6+WAIT;ask(KEY+'Switch it off')}if(t>6&&press){st.end=5;st.t=0;ask(null);snd('radio_off',{volume:.25})}}
  else if(st.end===5&&t>1.8){st.end=6;ctx.player.godMode=st.was;story.job('anthem')}}

 // ---- wiring
 bus.on('reset',()=>{if(!active())return;const W=ctx.world,P=ctx.player,d=D();if(!nine)things();for(const id of['d10','d11']){const q=d.get(id);q.locked=true;q.sealed=true}
  W.hooks.desk=k=>k==='can'?can():play();W.hooks.map=()=>{story.job('map');say([[V.here1,{},1.2],[V.here2]])};
  const add=o=>P.addInteractable({kind:'job',once:false,blind:true,...o});
  for(const[id,x,z]of[['d10',-17.5,60.15],['d11',-17.5,54.35]])add({id:id+'k',pos:P3(x,z),radius:1.6,text:'Locked',deny:'Locked. The announcer\'s room',enabled:()=>!st.key,onUse(){}});
  add({id:'key',pos:VET.clone(),radius:2,text:'Take the key to the announcer\'s room',enabled:()=>st.vet===2&&!st.key,onUse(){st.key=true;for(const id of['d10','d11']){const q=d.get(id);q.locked=false;q.sealed=false}snd('ui_page');ctx.ui.toast?.('Key: the announcer\'s room','good')}});
  add({id:'recipe',pos:P3(-54.6,50.75),radius:1.7,text:'Read what is scratched here',onUse(){ctx.ui.note?.({title:'Scratched by the door',author:'',body:'Beans.\nTwo onions.\nCoriander.\nSummer savory.\nGarlic, two cloves.\n\nThe two cloves are struck out, twice. Under them, deeper:\nMORE GARLIC.'});if(!st.garlic){st.garlic=true;if(seq)seq.list.push([V.garlic]);else say([[V.garlic]])}}});
  add({id:'desknot',pos:P3(-19.2,57.3),radius:1.7,text:'The tape desk',deny:'Not yet. First him',enabled:()=>!st.end&&(st.gia==='cell'||st.gia==='talk'),onUse(){}})});
 const o={
  reset(){if(st.end&&st.end<6)ctx.player.godMode=st.was;hush();ask(null);if(ctx.input)ctx.input.enabled=ctx.state==='playing';st={radio:'wait',t:0,cool:0,key:false,gia:'cell',vet:0,smoke:false,lomov:false,garlic:false,bar:false,end:0,by:1e9};lom=null;people();if(nine)nine.material.emissiveIntensity=0},
  get state(){return st},get people(){return{gia,vet,lom}},
  snapshot:()=>({key:st.key,gia:st.gia,vet:st.vet,smoke:st.smoke,lomov:st.lomov,garlic:st.garlic,bar:st.bar}),
  restore(s){if(!s)return;Object.assign(st,s,{radio:'off'});if(st.gia==='talk')st.gia='cell';if(st.gia==='told'){st.gia='gone'}if(st.gia==='gone'){gone(gia);gia=null}if(st.vet){st.vet=2;vet.actor.play('surrender')}if(st.key)for(const id of['d10','d11'])D().get(id).sealed=false},
  update(dt){const I=ctx.input,p=ctx.player.pos;st.t+=st.end?0:dt;talk(dt);if(fire)for(const[i,m]of fire.children.entries())m.scale.set(.8+.25*Math.sin(ctx.time*(9+i*3)+i),.75+.3*Math.sin(ctx.time*(13+i*4)+i*2),1);
   // the call: she may be switched off from the first word; after that the key gives static
   if(st.radio==='wait'&&st.t>1.4){st.radio='call';st.t=0;snd('radio_on',{volume:.6});say([[V.call1,{radio:true},1.6],[V.call2,{radio:true}]]);ask(KEY+'Switch the radio off')}
   else if(st.radio==='call'&&(I.pressed('radio')||st.t>=WAIT)){st.radio='off';hush();ctx.ui.clearSubtitles?.();ask(null);snd('radio_off',{volume:.8})}
   else if(st.radio==='off'&&!st.end&&(st.cool-=dt)<=0&&I.pressed('radio')){st.cool=2;snd('radio_on',{volume:.5});const l=snd('radio_bed',{volume:.5});st.hiss=[1.1,l]}
   if(st.hiss&&(st.hiss[0]-=dt)<=0){st.hiss[1]?.stop?.(.05);snd('radio_off',{volume:.4});st.hiss=null}
   if(!st.bar&&p.y>20&&Math.hypot(p.x-2,p.z-19)<24){st.bar=true;story.checkpoint.request('bar')}
   if(st.end===1)return tape();if(st.end>1)return after(dt);if(p.y>12)return;
   if(!st.smoke&&!seq&&calm()){const a=ctx.ai.enemies.find(e=>e.id==='corner1'),b=ctx.ai.enemies.find(e=>e.id==='corner2');if(a?.alive&&b?.alive&&near(a.pos,15)&&a.awareness<.3&&b.awareness<.3){st.smoke=true;const ok=()=>a.alive&&b.alive&&calm();say([[V.smoke1,{follow:a,pos:a.pos}],[V.smoke2,{follow:b,pos:b.pos},.7],[V.smoke3,{follow:a,pos:a.pos}]]);seq.ok=ok}}
   if(seq?.ok&&!seq.ok())hush();
   if(st.gia==='cell'&&near(gia.pos,3.4)&&sees(gia.pos)&&ctx.ai.alert!=='combat'){st.gia='talk';const f={follow:gia,pos:gia.pos};say([[V.gia1,f],[V.gia2,{}],[V.gia3,f],[V.gia4,f],[V.gia5,{},.7],[V.gia6,f]],()=>{st.gia='told';story.job('him')})}
   if(st.gia==='told'){if(gia.state==='held'){if(!ctx.ai.enemies.some(e=>e.alive&&e.pos.y<12&&e.pos.distanceTo(gia.pos)<10)&&ctx.ai.alert!=='combat')leave()}else if(gia.state==='safe'&&(p.distanceTo(gia.pos)>12||!sees(gia.pos))){gone(gia);gia=null;st.gia='gone'}}
   // His uniform matches the armed officer at the door. Put his hands
   // up on first sight, even while the previous exchange is finishing.
   if(st.vet===0&&near(vet.pos,18)&&sees(vet.pos)){
    if(!vet.handsUp){vet.handsUp=true;vet.actor.play('surrender')}
   }
   if(st.vet===0&&near(vet.pos,5)&&sees(vet.pos)&&!seq){st.vet=1;say([[V.vetrov,{follow:vet,pos:vet.pos}]],()=>st.vet=2)}
   lomov(dt)}};
 return o}
