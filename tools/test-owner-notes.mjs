// The owner's play notes of 2026-12-28 that only a picture can settle, in one launch. Positions are staged, keys are real.
// ladder hands (1), the card for the drop (2), the held takedown (4), open houses (9), dark of the shelter (13), feet of the wheel (15)
// node --no-warnings tools/gpu.mjs tools/test-owner-notes.mjs      pictures: shots/owner-notes/
import {open} from './lib/open.mjs';import fs from 'node:fs';
const out='shots/owner-notes';fs.mkdirSync(out,{recursive:true});let failed=false;
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'owner-notes',args:['--ww-hidden','--mute-audio']});
const pic=n=>p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:85});
const part=async(name,f)=>{try{await f()}catch(e){failed=true;console.log('FAIL '+name+' '+String(e.stack||e).slice(0,700))}};
const js=(f,a)=>p.evaluate(f,a),say=(k,v)=>console.log(k,JSON.stringify(v));
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await js(()=>{const g=__game,V=g.THREE.Vector3;for(let i=0;i<6;i++)g.step(.03,.03);
  const T=window.T={V,real:g.render,
   quiet(s,h=1/60){g.render=()=>{};g.step(s,h);g.render=T.real},show(){for(let i=0;i<3;i++)g.step(1/60,1/60)},
   // look from anywhere without moving the player
   from(a,b){g.step(.02);const c=g.camera;c.position.set(...a);c.up.set(0,1,0);c.lookAt(...b);c.updateMatrixWorld(true);T.real(1/60)},
   park(keep){for(const e of g.ai.enemies)if(e!==keep){e.pos.y-=80;e.path=null;e.pt=1e6}}};
  g.player.godMode=true;g.story.hush?.()});
 await part('ladder',async()=>{
  say('ladder',await js(()=>{const g=__game,P=g.player,k=g.world.markers.climbs.find(c=>c.rungs&&c.top.y-c.bottom.y>4);T.quiet(.3);T.park();P.teleport(k.bottom.clone());P._.move.startClimb({k,end:'bottom'});g.input.set('forward',true);T.quiet(1.3);g.input.clear();
   P.yaw=P.faceYaw+1.25;P.pitch=-.35;T.show();return {all:g.world.markers.climbs.length,without:g.world.markers.climbs.filter(c=>!c.rungs).length,mode:P.mode}}));await pic('ladder-look-aside')});
 await part('drop',async()=>{
  say('drop',await js(()=>{const g=__game,P=g.player,V=T.V;P._.move.reset();localStorage.removeItem('warm-water-guide-1');
   const c=g.world.markers.playerSpawn.pos,e=T.man=g.ai.enemies.find(q=>q.alive&&q.type==='rifleman');T.park(e);
   const N=g.nav.nodes;for(let i=0;i<N.length;i+=3){const n=N[i];if(!n||n.link||Math.hypot(n.x-c.x,n.z-c.z)>140)continue;
    for(let k=0;k<8;k++){const x=n.x+Math.sin(k*Math.PI/4)*1.6,z=n.z+Math.cos(k*Math.PI/4)*1.6,h=g.physics.raycast(new V(x,n.y+.4,z),new V(0,-1,0),6);
     if(!h||h.normal.y<.9||n.y-h.point.y<2.8||n.y-h.point.y>4.6)continue;
     if([.35,1.1].some(u=>g.physics.raycast(new V(n.x,n.y+u,n.z),new V(x-n.x,0,z-n.z).normalize(),1.95)))continue;
     const put=()=>{e.pos.set(x,h.point.y,z);e.gy=h.point.y;e.path=null;e.pt=9;e.speed=e.speedWant=0;e.awareness=0;e.state='post'};
     P.teleport(new V(n.x,n.y+.03,n.z));P.yaw=Math.atan2(-(x-n.x),-(z-n.z));P.pitch=-.9;put();T.quiet(.3);put();
     if(!P._.combat.above)continue;for(let j=0;j<120&&!document.querySelector('.field-hint:not([hidden]) [data-topic=drop]');j++){put();T.quiet(.1)}put();T.show();
     return {prompt:P.promptText,card:document.querySelector('.field-hint:not([hidden]) [data-topic]')?.dataset.topic,h:n.y-h.point.y}}}
   return 'no edge'}));await pic('drop-card')});
 await part('takedown',async()=>{
  say('takedown',await js(()=>{const g=__game,P=g.player,V=T.V,e=T.man,c=g.world.markers.playerSpawn.pos;let s=null;
   for(let r=0;r<40&&!s;r+=2)for(let a=0;a<6.28&&!s;a+=.5){const n=g.nav.nearest(new V(c.x+Math.cos(a)*r,c.y,c.z+Math.sin(a)*r),1.5);if(!n)continue;let ok=true;for(let b=0;b<6.28&&ok;b+=.785){const m=g.nav.nearest(new V(n.x+Math.cos(b)*2.4,n.y,n.z+Math.sin(b)*2.4),.5);ok=!!m&&Math.abs(m.y-n.y)<.15}if(ok)s=n}
   T.s=s;P.teleport(new V(s.x,s.y+.03,s.z+1.2));P.yaw=0;P.pitch=-.05;const put=()=>{e.pos.set(s.x,s.y,s.z);e.gy=s.y;e.yaw=0;e.path=null;e.pt=9;e.speed=e.speedWant=0;e.awareness=0;e.state='post'};
   T.put=put;put();T.quiet(.4);put();T.quiet(.1);const prompt=P.promptText;g.input.tap('melee');g.step(1/60,1/60);return {prompt,mode:P.mode,at:s}}));
  let last=0;for(const t of [.12,.30,.42,.6,.9,1.6]){const side=await js(([t,d])=>{const g=__game,P=g.player,e=T.man,s=T.s;T.quiet(d);g.step(1/60,1/60);return {t,tdT:P.tdT,mode:P.mode,head:+(e.actor.head().y-s.y).toFixed(2),grip:!!e.actor.grip}},[t,t-last]);last=t;say('  frame',side);await pic('takedown-'+t);
   await js(()=>{const s=T.s,g=__game;const h=g.player._.hands.root.visible;g.player._.hands.root.visible=false;const c=g.camera;c.position.set(s.x+2.4,s.y+1.5,s.z+.4);c.lookAt(s.x,s.y+.9,s.z+.3);c.updateMatrixWorld(true);T.real(1/60);g.player._.hands.root.visible=h});await pic('takedown-side-'+t)}});
 await part('homes',async()=>{say('homes',await js(()=>{const g=__game;return (g.world.geo?.homes||[]).map(h=>[h.id,h.name,h.doors.length])}))});
 await part('wheel',async()=>{
  const r=await js(()=>{const g=__game,list=[];g.scene.traverse(o=>{if(/wheel/i.test(o.name))list.push([o.name,o.getWorldPosition(new T.V()).toArray().map(v=>+v.toFixed(1))])});const G=(x,z)=>g.world.uptown?.ground?.(x,z)??g.world.groundAt(x,z);
   return {list,at:[-2468.6,-825.2],ground:G(-2468.6,-825.2),h:g.world.heightAt?.(-2468.6,-825.2)}});say('wheel',r);
  await js(()=>{const g=__game,x=-2468.6,z=-825.2,y=g.world.uptown.ground(x,z);g.player.teleport(new T.V(x+40,y+1,z+30));T.quiet(1);const f=g.scene.fog.density;g.scene.fog.density*=.3;T.from([x+75,y+22,z+60],[x,y+20,z]);g.scene.fog.density=f});await pic('wheel')});
 await part('shelter',async()=>{
  const r=await js(async()=>{const g=__game,P=g.player,I=g.input,ch=g.city.chapters,{underground:at}=await import('/src/city/shelter-geometry.js'),{landing}=await import('/src/city/doorsteps.js'),{cap}=await import('/src/ai/dark.js');T.at=at;
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);if(!g.weapons.holstered)I.tap('holster');T.quiet(.6);ch.restore({done:['winter','cups']});
   const gate=landing(g.world.uptown,'vera'),[x,z]=gate.at(0,2.5);P.teleport(new T.V(x,g.world.groundAt(x,z)+.08,z),gate.yaw);P.pitch=.01;T.quiet(.55);I.set('forward',true);T.quiet(1.5);I.clear();T.quiet(.55);
   if(!ch.inside)return {fail:'gate',at:P.pos.toArray()};
   const S=g.world.uptown.shelter,rows={},rooms=S.data.rooms,A=g.ai.debug,sum={};
   T.up=g.ai.update;g.ai.update=()=>{};
   for(const on of [true,false]){S.powered=on;S.update(g);S.update(g);const all=[];
    for(const r in rooms){const q=rooms[r],v=[];for(let x=q[0]+.5;x<q[2];x+=1)for(let z=q[1]+.5;z<q[3];z+=1){const l=g.world.lightAt(at(x,z,q[4]+.05));if(l>=0)v.push(l)}if(v.length){(rows[r]??=[]).push([+(v.reduce((a,b)=>a+b)/v.length).toFixed(2),+(v.filter(l=>l<.55).length/v.length).toFixed(2)]);all.push(...v)}}
    const eye={lit:.0,crouched:false,speed:2};const range=l=>{const old={...A.P};A.P.lit=l;A.P.crouched=false;A.P.speed=2;const s=cap(A,{type:'rifleman'},false);A.P.crouched=true;const c=cap(A,{type:'rifleman'},false);A.P.lit=old.lit;A.P.crouched=old.crouched;A.P.speed=old.speed;return [s,c]};
    sum[on?'on':'off']={cells:all.length,lit:+(all.filter(l=>l>=.55).length/all.length).toFixed(2),black:+(all.filter(l=>l<.1).length/all.length).toFixed(2),standCrouchAtDark:range(0),atHalf:range(.27)}}
   S.powered=true;S.update(g);S.update(g);return {sum,rows,city:!!g.world.MAP?.city,torch:!!g.torch}});say('shelter',r);if(r.fail)return;
  for(const [n,x,z,tx,tz] of [['west-gallery',-44,19.1,-60,19.1],['south-return',-40,63.1,-60,63.1],['long-gallery',-58,19.1,-80,19.1]])for(const mode of ['lamps','torch']){
   await js(([x,z,tx,tz,mode])=>{const g=__game,P=g.player;P.teleport(T.at(x,z,.05),Math.atan2(x-tx,z-tz));P.pitch=-.05;g.torch?.toggle?.(mode==='torch',true);T.quiet(.4);T.show()},[x,z,tx,tz,mode]);
   say('  '+n+' '+mode,await js(()=>({lit:+__game.player.lit.toFixed(2),vis:+__game.player.visibility.toFixed(2)})));await pic(n+'-'+mode)}});
 say('errors',await js(()=>__game.errors))
}finally{await close();process.exitCode=failed?1:0}
