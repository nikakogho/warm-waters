// The recovered optic adds two transient heat returns to the binocular
// glass. No enemy state, tag list, awareness or saved target is involved.
import {Vector3} from 'three';
import {h,xf,text} from '../ui/dom.js';
import {clearSight} from './street-sight.js';

const RANGE=85;
function lens(){
 const host=document.querySelector('.hud .optic.bino');
 if(!host)return;
 const marks=Array.from({length:2},()=>h('i',{style:'position:absolute;left:0;top:0;width:1.55rem;height:.58rem;margin:-.29rem 0 0 -.775rem;border-inline:.22rem solid #ffbc69;border-radius:.15rem;filter:drop-shadow(0 1px 2px #1c0d08)'}));
 const badge=h('small',{style:'position:absolute;left:50%;top:28%;transform:translateX(-50%);padding:.15em .55em;background:#140e08cc;color:#ffbc69;font-weight:700;letter-spacing:.06em'},'THERMAL · '+RANGE+' m');
 const root=h('div',{class:'gear-optics','aria-hidden':'true'},badge,marks);
 host.append(root);return {root,marks,badge}
}

export function installBaseOptics(g){
 const eye=new Vector3(),chest=new Vector3(),dir=new Vector3(),screen=new Vector3();
 const pool=[],c=g.city;
 let overlay,poll=0;
 function eligible(e){
  if(!e.alive||e.tagged||e.yielded||e.egress||e.held||e.asleep||e.disarmed||e.script)return false;
  for(let o=e.actor?.root;o;o=o.parent)if(!o.visible)return false;
  return e.actor?.root?.visible&&
   (e.type==='rifleman'||e.type==='heavy'||e.type==='officer'||e.type==='sniper')
 }
 function update(dt){
  const p=g.player;
  if(!p.binoculars||!p.alive||!g.story.roaming||g.replayId||g.mission.id!=='stairs'||
   c.chapters?.running||c.chapters?.inside||g.metro?.active||p.mode&&p.mode!=='walk'||
   !(c.prototypes?.has('stairs')||c.prototypes?.has('rustaveli'))){
   if(overlay&&!overlay.root.hidden)overlay.root.hidden=true;
   pool.length=0;poll=0;return
  }
  overlay??=lens();if(!overlay)return;
  if(overlay.root.hidden)overlay.root.hidden=false;
  const optics=c.prototypes.has('stairs'),drone=c.prototypes.has('rustaveli');
  const on=c.prototypes.thermal!==false,night=c.weather?.daylight<.16;
  const filter=optics?'[O] Thermal '+(!on?'off':night?RANGE+' m':'at night'):'';
  const echo=drone?'[T] Decoy'+(c.decoy?.cooldown?' '+Math.ceil(c.decoy.cooldown)+' s':''):'';
  text(overlay.badge,filter+(filter&&echo?' · ':'')+echo);
  if(!optics||!on||!night){
   for(const mark of overlay.marks)if(!mark.hidden)mark.hidden=true;
   pool.length=0;poll=0;return
  }
  const camera=g.camera;
  camera.getWorldPosition(eye);
  const sector=g.world.sector,here=sector?.(p.pos);
  // Cull distant patrols at 8 Hz. Only test cover on the visible central
  // patch, and recheck every frame so a turning corner never leaves a mark.
  if((poll-=dt)<=0){
   pool.length=0;poll=.125;
   for(const e of g.ai.enemies)if(eligible(e)&&eye.distanceToSquared(e.pos)<(RANGE+2)**2)pool.push(e)
  }
  const width=innerWidth,height=innerHeight,unit=Math.min(width/1600,height/900);
  let shown=0,tests=0;
  for(const e of pool){
   if(!eligible(e)||sector&&sector(e.pos)!==here)continue;
   chest.copy(e.pos);chest.y+=e.crouch?.83:1.2;
   dir.subVectors(chest,eye);const d=dir.length();
   if(d<2||d>RANGE)continue;
   screen.copy(chest).applyMatrix4(camera.matrixWorldInverse);
   if(screen.z>=0)continue;
   screen.applyMatrix4(camera.projectionMatrix);
   const dx=screen.x*width*.5,dy=-screen.y*height*.5;
   // Same 1600 x 900 binocular mask as the HUD, inset for the brackets.
   if((Math.abs(dx)-245*unit)**2+dy*dy>(335*unit)**2)continue;
   if(++tests>6)break;
   if(!clearSight(g,eye,chest))continue;
   dir.divideScalar(d);
   // Ordinary sight transmits through an intact pane. Thermal does not.
   if(g.physics.raycast(eye,dir,d-.05)||g.vehicles?.raycast?.(eye,dir,d-.05))continue;
   const mark=overlay.marks[shown++];
   xf(mark,'translate('+Math.round(width*.5+dx)+'px,'+Math.round(height*.5+dy)+'px)');
   if(mark.hidden)mark.hidden=false;
   if(shown===overlay.marks.length)break
  }
  for(let i=shown;i<overlay.marks.length;i++)if(!overlay.marks[i].hidden)overlay.marks[i].hidden=true
 }
 return {update}
}
