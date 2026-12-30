import * as THREE from 'three';
import {Bus} from './core/bus.js';import {Input} from './core/input.js';import {Physics} from './core/physics.js';import {Nav} from './core/nav.js';import {loadMatlib} from './core/matlib.js';import {createProps} from './core/props.js';import {DIFFICULTY} from './core/difficulty.js';import {missionOf,textOf,equip} from './missions/index.js';import {launch,relaunch,START} from './core/launch.js';
import {installRecorder} from './core/recorder.js';
import {loadScans} from './vehicles/scans.js';
import {installJournal} from './core/journal.js';
import {installMetro} from './metro/index.js';
import {installTravel} from './core/travel.js';
import {isHostedReplay,replayIds} from './core/replay-route.js';
import {clearReplay} from './core/replay-storage.js';
const Q=new URLSearchParams(location.search),canvas=document.getElementById('view'),boot=document.getElementById('boot');
// ?real=world,ai loads only those real systems (others = stubs). ?stub=ui stubs just those. ?auto=1 skips menu+intro.
// ?gym=1: a small flat sandbox instead of Tbilisi, with real materials, lighting, props, plants and soldiers (tools/gym.mjs)
// ?gym=snow: the ski slope (tools/snow.mjs)
// ?gym=bunker: a small park and the bunker under it (tools/bunker.mjs)
// ?gym=drive: the driving sandbox (tools/drive.mjs): real player, weapons, soldiers and screens on a test track, no mission
const gym=Q.has('gym'),drive=['drive','snow'].includes(Q.get('gym')),bunker=Q.get('gym')==='bunker',real=drive||bunker?['audio','ui','actors','weapons','player','ai','cine']:gym?['actors','cine']:Q.get('real')?.split(','),stub=Q.get('stub')?.split(',')||[];
const ORDER=['audio','ui','story','world','actors','weapons','player','ai','cine'];
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(75,1,.05,1500);camera.rotation.order='YXZ';scene.add(camera);
const bus=new Bus(),physics=new Physics();
const replayId=replayIds.find(id=>Q.get('replay')===id)||null;
const hosted=isHostedReplay(replayId,Q.get('survey')==='1');
const ctx={replayId,THREE,renderer,scene,camera,bus,physics,nav:new Nav(physics),input:new Input(canvas),state:'loading',time:0,dt:0,timeScale:1,
 // Opt in only for fixed-step logic probes. Normal play, visual probes and
 // every cache bake must still build all graphics, even in a hidden window.
 simOnly:Q.get('hold')==='1'&&Q.get('sim')==='1'&&!Q.has('bake'),
 mission:START, // the current mission's data (src/missions); ?mission=id for development
 difficulty:DIFFICULTY.rebel,settings:{sensitivity:1,fov:75,volume:.8,invertY:false,quality:'high',subtitles:true},stats:{},
 // menu | intro | playing | paused | dead | outro | complete
 setState(s){if(s===ctx.state)return;const prev=ctx.state;ctx.state=s;ctx.input.enabled=s==='playing';if(s==='playing')ctx.input.lock();else if(s!=='intro'&&s!=='outro')ctx.input.unlock();bus.emit('state',{state:s,prev})},
 // from: a checkpoint (story/checkpoint.js), which brings its own mission; an unusable one starts the mission afresh. mission: id, default the current one
 startMission(d='rebel',{skipIntro=false,from=null,mission=null}={}){if(from)d=from.difficulty;const m=missionOf(from?.mission??mission)||ctx.mission;
  if(m!==ctx.mission){if(ctx.world.setMission?.(m.id)===false)return relaunch({mission:m.id,difficulty:d,skipIntro,from}); // on another map: the page loads again and starts it
   ctx.mission=m}
  ctx.difficulty=DIFFICULTY[d]||DIFFICULTY.rebel;ctx.difficultyId=d;const back=!!from&&!!ctx.story.checkpoint?.resume(from);if(!back)ctx.reset();ctx.setState(skipIntro||back||!textOf(m).intro.length?'playing':'intro');return true},
 reset(){ctx.stats={kills:0,spared:0,stealthKills:0,headshots:0,shots:0,hits:0,alarms:0,detected:0,startTime:ctx.time};ctx.timeScale=1;for(const n of ORDER)ctx[n].reset?.();equip(hosted?{mission:missionOf(replayId),weapons:ctx.weapons,player:ctx.player}:ctx);bus.emit('reset')},
 render(){renderer.render(scene,camera)}}; // cine may replace ctx.render to add post-processing
if(Q.has('stage')&&window!==parent){
 const id=Q.get('trip');
 const host=parent.__game?.city?.chapters?.stage?.bind(window,id);
 if(host){
  ctx.operationId=id;ctx.operationHost=host;
  // Electron's preload runs in the main frame. Trusted same-origin chapter
  // controls still need the existing recording and window buttons.
  if(!window.desktop&&parent.desktop)window.desktop=parent.desktop
 }
}
const away=()=>!!ctx.city?.chapters?.stage?.active;
window.__game=ctx;ctx.desktop=!!window.desktop;ctx.errors=[];bus.onError=msg=>{if(ctx.errors.length<100)ctx.errors.push(msg)};addEventListener('error',e=>ctx.errors.push(e.message));addEventListener('unhandledrejection',e=>ctx.errors.push(String(e.reason?.stack||e.reason)));
const resize=()=>{const w=innerWidth,h=innerHeight;renderer.setSize(away()?64:w,away()?64:h,false);camera.aspect=w/h;camera.updateProjectionMatrix();bus.emit('resize',{w,h})};addEventListener('resize',resize);
async function load(n){if(gym&&n==='world')return(await import(drive?`./stubs/${Q.get('gym')}.js`:bunker?'./stubs/bunker.js':'./stubs/gym.js')).create(ctx);const useReal=(!real||real.includes(n))&&!stub.includes(n);if(useReal)try{const o=await(await import(`./${n}/index.js`)).create(ctx);o.isReal=true;return o}catch(e){console.error('SYSTEM',n,'failed, using stub',e);ctx.errors.push(n+': '+(e.stack||e))}return(await import(`./stubs/${n}.js`)).create(ctx)}
const say=t=>{boot.textContent=t;ctx.loadProgress?.(t)};
(async()=>{
 ctx.mats=await loadMatlib(renderer,say,ctx.operationHost?.images,{simOnly:ctx.simOnly});ctx.props=createProps(renderer);
 await loadScans(); // vehicle models, before any car is built
 for(const n of ORDER){say('Loading '+n+'…');bus.owner=n;ctx[n]=await load(n);if(n==='world'){say('Building collision…');await new Promise(r=>setTimeout(r));physics.build(ctx.world.colliders);ctx.world.beforeNav?.();await ctx.nav.build(ctx.world.navBounds||ctx.world.bounds,{links:ctx.world.navLinks,skip:ctx.world.navSkip,where:ctx.world.navWhere,onProgress:p=>say('Mapping the streets… '+Math.round(p*100)+'%')})}}
 for(const n of ORDER){bus.owner=n;await ctx[n].init?.()}bus.owner=null;                     // everything exists now
 if(!gym){
  installRecorder(ctx);
  if(ctx.world.isReal&&ctx.player.isReal&&ctx.story.isReal&&ctx.ai.isReal){
   if(ctx.world.MAP?.city){
    const {installCity}=await import('./city/campaign.js');installCity(ctx);
   }else if(!replayId&&!Q.has('trip'))installTravel(ctx);
   if(!replayId&&!Q.has('trip')&&(!ctx.city||ctx.world.uptown))installMetro(ctx);
  }
  if(!ctx.operationHost&&ctx.player.isReal&&ctx.story.isReal&&ctx.ai.isReal)installJournal(ctx);
 }
 let activation;
 if(ctx.operationHost){
  if(ctx.errors.length)throw Error(ctx.errors.join(' / '));
  activation=await new Promise(resolve=>ctx.operationHost.ready(resolve));
  Object.assign(ctx.settings,ctx.operationHost.settings);
  ctx.bus.emit('settings',ctx.settings);
  installJournal(ctx);
  ctx.audio.wake?.()
 }
 // Preserve transforms for ray tests on fixed steps without drawing a frame.
 if(ctx.simOnly)ctx.render=()=>scene.updateMatrixWorld();
 // what the district still has stands in the way there too (city/war.js)
 const force=(activation||launch)?.force;if(force>1)(await import('./city/war-force.js')).reinforce(ctx,force);
 resize();ctx.ready=true;boot.remove();bus.emit('ready');
 // Fresh replay is one-shot. A reload must keep this replay's checkpoint.
 if(replayId&&Q.has('replayFresh')){
  clearReplay();
  const url=new URL(location.href);
  url.searchParams.delete('replayFresh');url.searchParams.set('replayContinue','1');
  history.replaceState(history.state,'',url)
 }
 if(ctx.city&&(!replayId||hosted))ctx.city.start(Q);
 else if(replayId){
  const from=Q.has('replayContinue')?ctx.story.checkpoint?.read?.():null;
  ctx.replayOpening=!from&&!Q.has('hold')&&Q.get('skipIntro')!=='1'&&textOf(ctx.mission).intro.length>0;
  ctx.startMission(Q.get('diff')||'rebel',{skipIntro:true,from});
  if(!Q.has('hold')&&ctx.state==='playing')ctx.setState('paused')
 }
 else if(activation)ctx.startMission(activation.difficulty,activation);
 else if(launch){ctx.startMission(launch.difficulty,launch);if(ctx.state==='playing')ctx.setState('paused')} // no key was pressed on this page yet, so the first thing he does is press Resume
 else if(Q.get('auto'))ctx.startMission(Q.get('diff')||'rebel',{skipIntro:true});else ctx.setState('menu');
 ctx.input.onUnlock=()=>{if(!away()&&ctx.state==='playing')ctx.setState('paused')};
 let last=performance.now();
 // Fixed-step hook for tests: __game.step(seconds) advances simulation without waiting for frames.
 const tick=(dt,draw=true)=>{if(away())return;if(ctx.state==='playing'&&ctx.input.edge.has('pause'))ctx.setState('paused');
  if(ctx.metro?.tick(dt,draw))return;
  ctx.rawDt=dt;const sim=['playing','intro','outro','dead'].includes(ctx.state);ctx.dt=sim?dt*ctx.timeScale:0;ctx.time+=ctx.dt;
  for(const n of ORDER)ctx[n].update?.(ctx.dt,dt);for(const n of ORDER)ctx[n].lateUpdate?.(ctx.dt,dt);ctx.city?.update(ctx.dt);if(away())return;ctx.journal?.tick(ctx.dt,dt);ctx.input.endFrame();if(draw)ctx.render(ctx.dt)};
 ctx.step=(s,h=1/30)=>{for(let t=0;t<s;t+=h)tick(h,false);if(away())return;
  if(ctx.metro?.active){if(!ctx.simOnly)ctx.metro.render()}else ctx.render(0)};
 ctx.hold=Q.get('hold')==='1';                                   // ?hold=1: no automatic loop, tests drive step()
 // Slow computers: step quality down until it is playable, unless the player picked a level.
 let slowT=0,slowN=0,userQ=ctx.settings.quality;const autoQ=raw=>{if(ctx.state!=='playing'||raw>1||document.hidden){slowT=slowN=0;return}if(ctx.settings.quality!==userQ){userQ=null;return}if(userQ===null)return;
  slowT+=raw;if(++slowN<120)return;const avg=slowT/slowN;slowT=slowN=0;const next=avg>1/38?{ultra:'high',high:'medium',medium:'low'}[userQ]:null;if(next){userQ=ctx.settings.quality=next;bus.emit('settings',ctx.settings);ctx.ui.toast?.('Graphics set to '+next+' for smoother play')}};
 const loop=now=>{requestAnimationFrame(loop);const raw=Math.max(0,(now-last)/1000),dt=Math.min(.05,raw);last=now;if(!ctx.hold&&!away()){ctx.frameSeconds=raw;tick(dt);autoQ(raw)}};requestAnimationFrame(loop);
})().catch(e=>{console.error(e);boot.textContent='Failed to load: '+e.message;ctx.errors.push(e.stack);ctx.operationHost?.fail(e)});
