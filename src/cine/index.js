// Cinematography & lighting. See docs/CONTRACT.md. Test any shot with cine.frame(id,t) (ids: menu, intro and outro shot ids; t 0..1).
import * as THREE from 'three';
import {patchFog,SUN,FOG,LOOK} from './look.js';import {MAP} from '../world/maps/index.js';
import {patchLighting,loadVolume} from './gi.js';
import {createMirror} from './mirror.js';
import {createSky,createLights} from './sky.js';
import {createBackdrop,farHeight} from './backdrop.js';
import {createVapour} from './vapour.js';
import {createPost,QUALITY} from './post.js';
import {createCamFx} from './camfx.js';
import {createDirector} from './director.js';
import {gondola} from './gondola.js';
patchFog();patchLighting();                                    // before any material compiles
export async function create(ctx){
 const {renderer:R,scene,camera:cam,bus}=ctx,bg=new THREE.Scene(),clouds=await new THREE.TextureLoader().loadAsync('assets/cine/clouds.webp').then(t=>{t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t}).catch(()=>null);
 if(MAP.gi&&new URLSearchParams(location.search).get('gi')!=='0')await loadVolume(MAP.gi);
 const sky=createSky(ctx,bg,clouds),lights=createLights(ctx,bg),fx=createCamFx(ctx),post=createPost(ctx,bg);
 let sunless=0,vap,dir,back,warm=0,warmTo=0,hurt=0,clock=0,skip=0,scale=0;const P=new THREE.Vector3(),F=new THREE.Vector3(),LP=new THREE.Vector3(1e9,0,0),LF=new THREE.Vector3();
 const mirror=createMirror(bg);post.mirror=(r,far)=>mirror(r,far,post.o.mirror||0);post.cascades=lights.casc;
 // below ground (world.under(): 0 outdoors .. 1): no sun, no sky glow, no haze, no shafts of light, and the sun's shadows are not redrawn
 const under=k=>{if(!k&&!sunless)return;sunless=k;lights.sun.intensity*=1-k;scene.environmentIntensity=1-k*.97;scene.fog.density=FOG*(1-k*.98);post.T.comp.u.vK.value=post.vol?1-k:0};
 const setQ=()=>{const q=QUALITY[ctx.settings.quality]?ctx.settings.quality:'high',k=ctx.settings.renderScale||1;if(q===post.quality&&k===scale)return;scale=k;const c=post.apply(q);lights.casc.config(c.casc,c.shadow);skip=0};
 ctx.render=dt=>{setQ();fx.apply();cam.updateMatrixWorld();cam.getWorldPosition(P);cam.getWorldDirection(F);
  // a camera cut must not smear the previous shot into this one
  if(P.distanceToSquared(LP)>4||F.dot(LF)<.9)post.cut=true;LP.copy(P);LF.copy(F);
  // low and medium redraw shadows every other frame
  const sh=lights.sun.shadow,every=post.o.casc>2&&post.quality!=='medium'||post.cut;sh.autoUpdate=false;if(sunless<1&&(every||(skip^=1))){lights.casc.update(cam,post.o.dist);sh.needsUpdate=true}
  const f=dir?.playing?dir.focusDist:0;post.dof.amount=f?Math.min(.007,.035/f):0;post.dof.focus=f||10;post.render(dt||.016);fx.restore()};
 const o={shake:fx.shake,kick:fx.kick,focus:fx.focus,slowmo:fx.slowmo,sky,lights,post,fx,bg,SUN,
  init(){lights.claim();back=createBackdrop(ctx,bg,ctx.world.farInner||330,MAP.farAt,MAP.elsewhere);vap=createVapour(ctx,bg,back.height);if(!MAP.elsewhere)scene.add(gondola());dir=createDirector(ctx,o);o.director=dir;o.vapour=vap;
   setQ();
   bus.on('resize',()=>{post.resize()});bus.on('settings',setQ);
   bus.on('explosion',({pos,radius=6})=>{if(!pos||ctx.state==='menu'||ctx.state==='loading')return;const d=pos.distanceTo(cam.getWorldPosition(P)),k=Math.max(0,1-d/(radius*7));if(k<=0)return;fx.shake(.25+1.1*k*k,.35+.75*k);F.copy(pos).sub(P).applyQuaternion(cam.quaternion.clone().invert());fx.kick(.05*k,0,(F.x>0?-1:1)*.05*k);if(d<radius*1.5)hurt=Math.max(hurt,.5)});
   bus.on('player:damaged',({amount=8,from})=>{const k=Math.min(1,amount/35);hurt=Math.min(1,hurt+.35+k*.6);let r=1,p=.5;if(from?.isVector3){cam.getWorldPosition(P);F.copy(from).sub(P).normalize().applyQuaternion(cam.quaternion.clone().invert());r=F.x>0?1:-1;p=F.z<0?1:-.7}fx.kick(.022*p*(.5+k),0,.05*r*(.5+k));fx.shake(.12+.3*k,.25)});
   bus.on('player:land',({speed=0})=>{if(speed>6)fx.kick(-Math.min(.05,(speed-5)*.006))});
   bus.on('player:died',i=>{fx.die(i?.from||null)});
   bus.on('outpost:cleared',()=>{if(ctx.state==='playing'){fx.slowmo(.22,1.9);fx.focus(.10,1.7)}});
   bus.on('state',({state,prev})=>{if(state==='intro')dir.play('intro');else if(state==='outro')dir.play('outro');else if(dir.playing&&state!=='paused')dir.stop();if(state==='playing'||state==='menu')fx.clearDeath();if(state==='menu')dir.menu();warmTo=state==='outro'||state==='complete'?1:0;if(state==='intro')warm=0})},
  reset(){dir?.stop();fx.reset();hurt=0;warm=warmTo=0},
  update(){},
  lateUpdate(dt,rawDt){clock+=ctx.state==='paused'?0:rawDt*(ctx.state==='playing'?ctx.timeScale:1);fx.update(rawDt);
   if(ctx.state==='dead')fx.deathCam(rawDt);else dir.update(rawDt);
   warm+=(warmTo-warm)*Math.min(1,rawDt*.35);lights.warm(warm);under(ctx.world.under?.()||0);sky.uniforms.warm.value=warm;
   hurt=Math.max(0,hurt-rawDt*1.9);const pl=ctx.player,u=post.u;if(u){u.time.value=(u.time.value+rawDt)%97;u.hurt.value=hurt;
    const inGame=['playing','dead','paused'].includes(ctx.state),hp=pl?pl.health/pl.maxHealth:1,low=!inGame?0:ctx.state==='dead'?1:THREE.MathUtils.clamp((.38-hp)/.38,0,1);u.low.value+=(low-u.low.value)*Math.min(1,rawDt*3);u.sat.value=(1+.05*warm)*LOOK.sat*(ctx.world.uptown?.survey?1-.115*(ctx.city?.weather?.daylight??0):1)}
   vap.update(clock);vap.steam.u.amount.value=dir.steam},
  frame(id,t=0){return dir.frame(id,t)}};
 return o}
