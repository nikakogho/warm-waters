// Game time runs at 30x (one day in 48 real minutes). A single saved time
// determines the sky, showers, wet ground and visibility even after a rest.
import * as T from 'three';
import {SUN,FOG} from '../cine/look.js';
import {uniforms as GI} from '../cine/gi.js';

const ramp=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const pulse=(a,b,c,d,t)=>ramp(a,b,t)*(1-ramp(c,d,t));
export function conditions(time){
 const hour=time%24,day=Math.floor(time/24);
 const daylight=pulse(5,6.75,18.5,20.35,hour);
 const high=pulse(6.4,10.6,15.6,19.4,hour);
 const dusk=pulse(16,18.7,19.1,20.3,hour);
 const shower=(day*7)%4;
 const rainfall=Math.max(pulse(8.4+shower,9+shower,10+shower,10.65+shower,hour),pulse(19.6,20.2,20.85,21.6,hour));
 const wet=Math.max(rainfall,pulse(8.8+shower,9.4+shower,10+shower,12.35+shower,hour),pulse(20,20.7,21,23,hour));
 const cloud=Math.max(pulse(7.8+shower,8.8+shower,10.4+shower,11.45+shower,hour),pulse(19.1,20,21.2,22,hour));
 // One shadow caster traces both arcs. The night arc joins continuously at midnight.
 const solar=hour>=6&&hour<19,phase=solar?(hour-6)/13:((hour+5)%24)/11;
 const azimuth=(solar?108+143*phase:251+217*phase)*Math.PI/180;
 const elevation=(10+(solar?51:29)*Math.sin(phase*Math.PI))*Math.PI/180;
 return {hour,day,daylight,high,dusk,rainfall,wet,cloud,azimuth,elevation}
}

// A small moving rain field. Each drop has a stable world-space trajectory,
// and the camera shelter check keeps the field out of houses and cellars.
function makeRain(g){
 const count=1650,geo=new T.BufferGeometry(),id=new Float32Array(count*6);
 for(let i=0;i<count;i++){
  const x=39*((i*.618033989)%1),y=19*((i*.4527131)%1),z=39*((i*.324717957)%1);
  id.set([x,y,z,x-.033,y+.28,z+.012],6*i)
 }
 geo.setAttribute('position',new T.BufferAttribute(id,3));
 const u={elapsed:{value:0},intensity:{value:0}};
 const field=new T.LineSegments(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
  vertexShader:`uniform float elapsed;varying float visibility;
   void main(){
    vec3 box=vec3(39.,19.,39.),c=position+vec3(1.55,-13.,-.58)*elapsed;
    // Wrap the pair together so no long lines cross the screen.
    vec3 h=vec3(-.033,.28,.012)*float(gl_VertexID&1);
    vec3 p=mod(c-h-cameraPosition+.5*box,box)-.5*box+h;
    visibility=smoothstep(.6,2.,length(p))*(1.-smoothstep(12.,19.,length(p)));
    gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
   }`,
  fragmentShader:`uniform float intensity;varying float visibility;
   void main(){gl_FragColor=vec4(.50,.62,.78,visibility*intensity*.29);}`}));
 field.name='Rain';field.frustumCulled=false;field.visible=false;g.scene.add(field);
 let timer=0,shelter=false;
 const up=new T.Vector3(0,1,0);
 return (s,dt)=>{
  field.visible=s.rainfall>.01;
  if(!field.visible){timer=0;return}
  if((timer-=dt)<=0){
   timer=.16;
   shelter=!!g.physics.raycast(g.player.eye(),up,70)
  }
  field.visible=!shelter;
  u.elapsed.value+=dt;u.intensity.value=s.rainfall*(.27+.73*s.daylight)
 }
}

function streetLights(g){
 const old=g.world.geo.lampsLit||[],north=g.world.uptown.streetLamps||[],all=[...old,...north];
 // Reuse the four nearby lights. Only an unlit glass insert per lamp is
 // needed farther away, drawn in one batch. Keep the range inside pole LOD.
 const bulbs=g.world.uptown.survey&&north.length?new T.InstancedMesh(
  new T.CylinderGeometry(.29,.18,.52,6),new T.MeshBasicMaterial(),north.length):null;
 const matrix=new T.Matrix4(),glass=new T.Color(),dark=new T.Color(0x363a3b);
 if(bulbs){bulbs.count=0;bulbs.frustumCulled=false;bulbs.name='Street lamp glass';g.scene.add(bulbs)}
 const source=g.scene.getObjectByName('brk:lamp')?.material;
 const near=Array.from({length:4},()=>{
  const l=new T.PointLight(0xffba71,0,11,2);g.scene.add(l);return l
 });
 const pos=g.player.pos,dist=a=>(a[0]-pos.x)**2+(a[2]-pos.z)**2;
 let timer=0;
 function update(s,dt){
  const k=1-ramp(.21,.83,s.daylight);
  if(source)source.emissiveIntensity=2.4*k;
  if((timer-=dt)>0&&dt>0)return;
  timer=.18;
  if(bulbs){
   let n=0;
   glass.setHex(0xc7bfaa).multiplyScalar(.7+k*1.25);
   for(const a of north)if(dist(a)<125**2){
    bulbs.setMatrixAt(n,matrix.makeRotationY(a.yaw||0).setPosition(...a));
    bulbs.setColorAt(n++,a.off?dark:glass)
   }
   bulbs.count=n;bulbs.instanceMatrix.needsUpdate=true;
   if(n)bulbs.instanceColor.needsUpdate=true
  }
  const list=k>0?all.filter(a=>!a.off&&dist(a)<35**2).sort((a,b)=>dist(a)-dist(b)):[];
  near.forEach((l,i)=>{
   const at=list[i];l.intensity=at?k*18:0;
   if(at)l.position.set(at[0],at[1]-.3,at[2])
  })
 }
 const illuminate=p=>{
  // Only the nearest lamp on this level affects visibility. Early-out
  // along the avenue and do one square root per query, never per lamp.
  let best=64;
  for(const lamp of north){
   if(lamp.off)continue;
   const dz=lamp[2]-p.z;
   if(dz*dz>=best||Math.abs(p.y-lamp[1])>6)continue;
   const dx=lamp[0]-p.x;
   best=Math.min(best,dx*dx+dz*dz)
  }
  return .75*(1-Math.sqrt(best)/8)
 };
 return {update,illuminate}
}

// Sololaki is a night mission (owner, 2026-12-31). Hours to skip on arrival: none if it is dark for long enough already.
export const NIGHT=21.65,LATEST=4.6;
export const untilNight=hour=>hour>=NIGHT||hour<2.5?0:NIGHT-hour;
// While it lasts the clock stops shortly before dawn. A save from a daylight attempt keeps its day
export const heldNight=(time,step)=>{const h=time%24;return h<=LATEST+.02&&h+step>LATEST?Math.max(time,time-h+LATEST):time+step};
export function installWeather(g){
 const clock=document.createElement('div');
 clock.style.cssText='position:absolute;bottom:12.65rem;left:1.5rem;width:10.6rem;text-align:center;color:#fff1d5;font:600 .91rem system-ui;letter-spacing:.05em;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px #000;background:linear-gradient(90deg,transparent,#181b21bb 18%,#181b21bb 82%,transparent);pointer-events:none';
 const ui=document.getElementById('ui');ui.append(clock);
 let time=6.85,s=conditions(time);
 const c=g.cine,geo=g.world,original=geo.lightAt;
 const lights=streetLights(g),rain=makeRain(g);
 const amb=[GI.cineSkyR,GI.cineSkyG,GI.cineSkyB].map(q=>[q.value,q.value.clone()]);
 geo.lightAt=p=>{
  const v=original?.(p)??-1;
  if(s.daylight>=.99)return v;
  return Math.max(v,geo.power?.lightAt(p)??0,lights.illuminate(p))
 };
 function update(dt){
  if(dt>0)time=g.mission?.id==='stairs'&&g.story?.roaming===false&&!g.replayId?heldNight(time,dt/120):time+dt/120;
  s=conditions(time);
  const {daylight:day,high,dusk,cloud,hour}=s;
  const name=s.rainfall>.1?'Rain':cloud>.3?'Cloud':day<.2?'Night':hour<7?'Dawn':dusk>.5?'Dusk':'Clear';
  const fmt=x=>String(Math.floor(x)).padStart(2,'0');
  const label=fmt(hour)+':'+fmt(hour*60%60)+'  ·  '+name;
  clock.hidden=g.state!=='playing'||ui.classList.contains('map-open');
  if(clock.textContent!==label)clock.textContent=label;
  lights.update(s,dt);rain(s,dt);
  if(!c?.lights?.sun||!c.sky?.uniforms?.skyTint)return;
  const {azimuth:a,elevation:e}=s;
  SUN.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
  for(const light of [c.lights.sun,c.lights.farSun]){
   light.position.copy(SUN).multiplyScalar(100);
   light.intensity=(.31+day*(6.95+high*.9-dusk*3.5))*(1-.88*cloud);
   light.color.setRGB(.48+.52*day,.66+day*(.06+.19*high-.28*dusk),1-day*(.54-.36*high+.23*dusk))
  }
  const u=c.sky.uniforms;
  u.skyTint.value.set(.016+day*(.984-.24*high),.031+day*(.969-.47*dusk),.065+day*(.935-.69*dusk));
  u.cloudCover.value=cloud;u.night.value=1-day;u.sunK.value=(.08+.92*day)*(1-cloud);
  g.scene.fog.color.setRGB(u.skyTint.value.x,u.skyTint.value.y,u.skyTint.value.z);g.scene.fog.density=FOG*(1+cloud*5);
  GI.cineWet.value=s.wet;
  // Keep the night visibility model unchanged. Under clear skies the
  // directional sun does more of the work and open shade is cooler.
  const clear=geo.uptown?.survey?day*(1-cloud):0;
  GI.cineAmb.value=(.076+.924*day)*(1-.46*cloud)*(1-.20*clear);
  for(const [i,[q,v]] of amb.entries())q.copy(v).multiplyScalar([.54+.46*day-.095*clear,.78+.22*day-.015*clear,1-.24*dusk+.08*clear][i]);
  g.scene.environmentIntensity=GI.cineAmb.value;
  c.post.T.comp.u.vK.value=c.post.vol?day*(1-cloud)*(1-high*.82):0;
 }
 update(0);
 return {
  update,get time(){return time},get hour(){return s.hour},get daylight(){return s.daylight},get rainfall(){return s.rainfall},
  snapshot:()=>({time}),
  restore(data){if(Number.isFinite(data?.time)&&data.time>=0)time=data.time;update(0)},
  advance(hours){if(Number.isFinite(hours)&&hours>0)time+=hours;update(0);if(c?.post)c.post.cut=true}
 }
}
