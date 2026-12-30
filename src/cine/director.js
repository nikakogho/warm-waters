// Plays cutscenes and the menu backdrop. Shot content lives in shots.js; dialogue and lengths come from story data.
import * as THREE from 'three';
import {hostedScenes} from '../city/replay-scenes.js';
import {createShots} from './shots.js';
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=t=>t*t*(3-2*t);
export function createDirector(ctx,cine){
 const cam=ctx.camera,look=new THREE.Vector3(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),w=new THREE.Vector3();
 let seq=null,i=0,T=0,cast=[],said=0,ending=0,mode=null,hidden=[],cardEl=null,S=null,entered=null,elapsed=0;
 const watch=(k=mode)=>/^watch/.test(k||'');
 const D={playing:false,focus:null,focusExt:null,steam:1,
  get shot(){return seq?.[i]?.id},
  spawn(type,opts={},pos,yaw=0){const a=ctx.actors.spawn(type,opts);a.root.position.copy(pos);a.root.rotation.y=yaw;cast.push(a);return a},
  prop(o){ctx.scene.add(o);cast.push({dispose(){ctx.scene.remove(o);o.traverse(m=>{m.geometry?.dispose();m.material?.dispose?.()})}});return o},
  ground(x,z,from=60){return ctx.physics.raycast(v.set(x,from,z),w.set(0,-1,0),200)?.point.y??ctx.world.heightAt?.(x,z)??0},
  // shot list: [{id,seconds,lines,card}] merged with camera/staging from shots.js; one with a when() is left out unless it holds
  build(kind){const hosted=hostedScenes(ctx,kind);if(hosted)return hosted.map(D.timed);const src=ctx.story?.data?.[kind]?.length?ctx.story.data[kind]:S.fallback[kind];return src.map(s=>({...s,...(S.shots[s.id]||S.shots[s.anchor]||S.shots.river),id:s.id,seconds:s.seconds||8})).filter(s=>!s.when||s.when()).map(D.timed)},
  // recorded lines keep their real length: later lines move back, and the shot waits for the last word
  timed(s){let end=-1;const V=ctx.voice,lines=(s.lines||[]).map(l=>{const r=V?.find(l.speaker,l.text),at=Math.max(l.at,end+.15),seconds=r&&V.has(r)?Math.max(l.seconds,V.seconds(r)):l.seconds;end=at+seconds;return{...l,at,seconds}});return{...s,lines,seconds:Math.max(s.seconds,end+.2)}},
  hideEnemies(on){for(const h of hidden)h.visible=true;hidden=[];if(on){for(const e of ctx.ai?.enemies||[])if(e.actor?.root?.visible){e.actor.root.visible=false;hidden.push(e.actor.root)}}},
  clearCast(){for(const a of cast)try{a.dispose()}catch(e){console.error(e)}cast=[];D.focus=null;D.focusExt=null},
  play(kind){D.stop();S??=createShots(ctx,cine,D);seq=D.build(kind);mode=kind;D.playing=true;i=-1;ending=0;elapsed=0;ctx.weapons?.setHidden?.(true);ctx.ui.letterbox?.(true);D.hideEnemies(true);
   if(kind==='intro')ctx.ui.fade?.(1,0);ctx.ui.fade?.(0,kind==='intro'?1.8:.6);if(watch())ctx.input.enabled=false;D.steam=1;D.next()},
  // 'watch...': a silent look elsewhere while the game goes on; it cannot be skipped and gives the view back by itself
  menu(){D.stop();S??=createShots(ctx,cine,D);seq=[{...S.shots.menu,id:'menu',seconds:1e9,lines:[]}];mode='menu';D.playing=true;i=-1;ctx.weapons?.setHidden?.(true);D.next()},
  next(){D.leave();i++;T=0;said=0;const s=seq[i];if(!s)return D.finish();entered=s;s.enter?.(s)
   ;if(s.card)D.card(s.card,Math.min(4.6,s.seconds-1),s.id==='overlook'||s.id==='bridge')},
  leave(){if(entered){entered.exit?.();entered=null}D.clearCast()},
  finish(){const k=mode;if(k==='intro'){D.stop();ctx.setState('playing')}else if(watch(k)){D.stop();ctx.ui.fade?.(1,0);ctx.ui.fade?.(0,.5)}else if(k==='outro'){i=seq.length-1;T=seq[i].seconds;ctx.setState('complete')}},
  stop(){if(!D.playing&&!seq)return;if(watch()&&ctx.state==='playing')ctx.input.enabled=true;D.leave();D.hideEnemies(false);D.playing=false;seq=null;mode=null;ending=0;D.steam=1;cardEl?.remove();cardEl=null;ctx.ui.letterbox?.(false);ctx.weapons?.setHidden?.(false);cam.up.set(0,1,0)},
  skip(){if(ending||watch())return;ending=1;ctx.ui.clearSubtitles?.();cardEl?.remove();cardEl=null;const s=seq,done=()=>{if(seq!==s)return;if(mode==='intro'){D.finish()}else if(mode==='outro')ctx.setState('complete');ctx.ui.fade?.(0,.5)};ctx.ui.fade?.(1,.3);D.skipAt=.34;D.skipDone=done},
  card(text,sec,big){if(ctx.ui.card)return ctx.ui.card(text,sec,{big});cardEl?.remove();const el=cardEl=document.createElement('div');el.textContent=text;el.style.cssText=`position:fixed;left:0;right:0;${big?'top:42%':'bottom:21%'};text-align:center;color:#f7ead6;font:${big?'600 clamp(34px,6vw,84px)':'400 clamp(15px,1.7vw,25px)'}/1.2 Georgia,"Noto Serif Georgian","Noto Sans Georgian",serif;letter-spacing:${big?'.16em':'.05em'};text-shadow:0 2px 18px #000a;opacity:0;transition:opacity .9s;pointer-events:none;z-index:20`;document.body.append(el);el.offsetWidth;el.style.opacity=1;
   el._t=sec},
  pose(s,t){s.cam(t,cl(t/s.seconds),cam.position,look,D);cam.fov!==D.fov&&(cam.fov=D.fov,cam.updateProjectionMatrix());D.safe(cam.position);if(s.quat)s.quat(t,cam.quaternion,look,D);else{M.lookAt(cam.position,look,UP);cam.quaternion.setFromRotationMatrix(M)}
   if(!s.still){const a=.0016;Q.setFromEuler(new THREE.Euler(Math.sin(elapsed*.9)*a+Math.sin(elapsed*2.1)*a*.4,Math.sin(elapsed*.7+2)*a,Math.sin(elapsed*.5)*a*.8));cam.quaternion.multiply(Q)}},
  get focusDist(){return Math.max(.8,cam.position.distanceTo(look))},
  safe(p){if(!ctx.physics.depenetrate)return;v.set(p.x,p.y-.25,p.z);ctx.physics.depenetrate(v,.25,.5);p.set(v.x,v.y+.25,v.z)},
  update(raw){if(!D.playing||!seq)return;if(ctx.state==='paused')return;elapsed+=raw;const live=mode!=='menu'&&ctx.state!=='complete';
   if(live){const e=ctx.input.edge;if(elapsed>.6&&(e.has('skip')||e.has('jump')||e.has('pause')||e.has('fire')||e.has('interact')))D.skip();
    if(ending){D.skipAt-=raw;if(D.skipAt<=0){D.skipDone();return}}}
   T+=raw;const s=seq[i];
   if(live&&T>=s.seconds){D.next();if(!D.playing||!seq)return}
   const c=seq[i],t=ctx.state==='complete'?c.seconds+(T-c.seconds)*.35:T;
   if(live&&!ending)for(;said<(c.lines?.length||0)&&T>=c.lines[said].at;said++){const l=c.lines[said];if(l.voice&&ctx.world.speak){ctx.world.speak(l.voice,l);continue}ctx.ui.subtitle?.(l.speaker,l.text,l.seconds);if(l.voice)ctx.voice?.play(l.voice,l.sound);ctx.bus.emit('dialogue',{...l,voiced:!!l.voice,channel:l.via==='vo'||l.via==='live'?'self':l.via})}
   if(cardEl&&(cardEl._t-=raw)<0){cardEl.style.opacity=0;const x=cardEl;cardEl=null;setTimeout(()=>x.remove(),1000)}
   if(live&&mode==='intro'&&i===seq.length-1&&T>c.seconds-1)ctx.ui.letterbox?.(false);
   c.update?.(t,raw,D);D.pose(c,t)},
  // Test hook: show shot `id` at normalised time t (0..1). Holds that frame until the state changes.
  frame(id,t=.5){D.stop();S??=createShots(ctx,cine,D);const all=[...['watch1','watch2','watch3'].flatMap(k=>ctx.story?.data?.[k]?D.build(k).map(s=>[s,k]):[]),...D.build('intro').map(s=>[s,'intro']),...D.build('outro').map(s=>[s,'outro']),[{...S.shots.menu,id:'menu',seconds:60},'menu']],f=all.find(a=>a[0].id===id);if(!f)return'unknown shot; have '+all.map(a=>a[0].id);
   seq=[f[0]];mode=f[1];D.playing=true;i=0;ctx.weapons?.setHidden?.(true);D.hideEnemies(mode!=='menu');entered=f[0];f[0].enter?.(f[0]);const h=1/15,end=f[0].seconds*Math.min(t,.999);T=0;
   for(;T<end;T+=h){f[0].update?.(T,h,D);if(end-T<6||T<.5)ctx.actors.update?.(h,h)}elapsed=T;f[0].update?.(T,h,D);D.pose(f[0],T);D.playing=true;seq[0].lines=[];const c=cam.position;return{id,t,cam:[c.x,c.y,c.z].map(n=>+n.toFixed(2)),clear:+(ctx.physics.bvh?.closestPointToPoint(c)?.distance??-1).toFixed(2)}}};
 return D}
