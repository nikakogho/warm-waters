// The generator of a night map and the searchlights that hang on it (MAP.power). While it runs, the beams sweep their paths and whoever stands in one is easy to see; cut it (by hand, or with an explosion
// beside it) and they go dark for good. world.lightAt(pos) says how lit a place is: 0 night, ~.5 under a street lamp, 1 in a beam. The player's visibility reads it (player/stealth.js).
import * as THREE from 'three';
import {L} from './textures.js';
import {Batch} from './batch.js';
import {kit} from './kit.js';
import {MAP} from './maps/index.js';
const REACH=125; // metres
const BV=`varying vec3 vN,vV;varying float vT;void main(){vT=-position.z;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*vec3(position.xy,0.);vV=-m.xyz;gl_Position=projectionMatrix*m;}`;
const BF=`uniform float k,len;varying vec3 vN,vV;varying float vT;void main(){float e=abs(dot(normalize(vN),normalize(vV))),d=vT*len;float a=pow(e,2.2)*(1.-smoothstep(.72,1.,vT))*smoothstep(0.,.02,vT)*(.55/(1.+d*.035)+.05)*smoothstep(.6,5.,length(vV));gl_FragColor=vec4(vec3(.86,.94,1.)*a*k,1.);}`;
export function createPower(ctx,G,B,C){const D=MAP.power;if(!D)return null;const{scene,bus}=ctx,K=kit(G,B,C),V=(x,y,z)=>new THREE.Vector3(x,y,z),lamps=[],api={};
 const[gx,gz,gr]=D.generator;K.generator(gx,gz,gr);const gp=V(gx,G.ground(gx,gz),gz),gen=gp.clone().add(V(Math.sin(gr)*1.05,0,Math.cos(gr)*1.05)); // where one stands to cut it
 const mk=(fn,name)=>{const g=new THREE.Group();g.name=name;const b=new Batch({chunk:0,name});fn(b);g.userData.b=b;scene.add(g);return g},built=[];
 const pilot=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshStandardMaterial({color:0x103010,emissive:0x30ff60,emissiveIntensity:3}));pilot.position.copy(gp).add(V(0,1.3,0)).addScaledVector(V(Math.sin(gr),0,Math.cos(gr)),.5);scene.add(pilot);
 const cone=new THREE.CylinderGeometry(1,.02,1,28,1,true).rotateX(-Math.PI/2).translate(0,0,-.5);
 for(const l of D.lights){const[x,z]=l.at,y=G.ground(x,z),up=l.up??3.2,half=l.half??.074; // half: beam half angle (rad)
  for(let k=0;k<3;k++){const a=k/3*6.283+.5;B.beam([x+Math.cos(a)*.9,y-.1,z+Math.sin(a)*.9],[x,y+up-.5,z],.08,.08,L.metal,0x606658)}B.box(x,y+up-.55,z,.5,.12,.5,L.metal,0x4c5146);C.cyl('metal',x,y,z,.45,up,6);
  const head=mk(b=>{b.box(0,-.45,.05,.1,.5,.1,L.metal,0x4c5146);b.box(0,-.38,.18,.86,.76,.62,L.metal,0x5a6050,{skip:''});b.box(0,-.42,-.16,.96,.84,.08,L.metal,0x33372f,{skip:''})},'searchlight');head.position.set(x,y+up,z);built.push(head);
  const glass=new THREE.Mesh(new THREE.CircleGeometry(.34,20).rotateY(Math.PI),new THREE.MeshStandardMaterial({color:0x20242a,emissive:0xe8f2ff,emissiveIntensity:14,roughness:.3}));glass.position.z=-.21;head.add(glass);
  const s=new THREE.SpotLight(0xdfeaff,1,0,half*1.12,.55,2);s.castShadow=true;s.shadow.mapSize.set(512,512);s.shadow.camera.near=1.5;s.shadow.camera.far=REACH;s.shadow.bias=-.0009;s.shadow.normalBias=.06;s.position.set(0,0,-.3);s.target.position.set(0,0,-10);head.add(s,s.target);
  const bm=new THREE.Mesh(cone,new THREE.ShaderMaterial({uniforms:{k:{value:.2},len:{value:80}},vertexShader:BV,fragmentShader:BF,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false}));bm.frustumCulled=false;bm.renderOrder=19;bm.name='beam';head.add(bm);
  const P=l.path.map(([a,b,h=0])=>V(a,G.ground(a,b)+.4+h,b)),seg=P.map((p,i)=>p.distanceTo(P[(i+1)%P.length]));lamps.push({id:l.id,head,s,bm,glass,P,seg,len:seg.reduce((a,b)=>a+b),speed:l.speed||5,t:l.t||0,half,cos:Math.cos(half*1.05),cd:0,o:head.position.clone(),d:V(0,0,-1),aim:V(0,0,0),far:80});const q=lamps.at(-1);q.cd=(D.lux||2.6)*(P.reduce((m,p)=>m+p.distanceTo(q.o),0)/P.length)**2}
 let on=true,fast=1,k=1,tick=0;const a=V(0,0,0),b=V(0,0,0);
 // point on the closed path, eased at the corners so the beam hesitates there
 const at=(q,t,out)=>{let d=((t%q.len)+q.len)%q.len,i=0;while(d>q.seg[i]&&i<q.seg.length-1)d-=q.seg[i++];const u=q.seg[i]?d/q.seg[i]:0;return out.copy(q.P[i]).lerp(q.P[(i+1)%q.P.length],u*u*(3-2*u)*.6+u*.4)};
 function aim(q){at(q,q.t,q.aim);q.d.copy(q.aim).sub(q.o).normalize();q.head.rotation.set(Math.asin(q.d.y),Math.atan2(-q.d.x,-q.d.z),0,'YXZ')}
 const lit=v=>{for(const q of lamps){q.s.intensity=v*q.cd;q.bm.visible=v>.01;q.bm.material.uniforms.k.value=.2*v;q.glass.material.emissiveIntensity=14*v}pilot.material.emissiveIntensity=3*v;pilot.material.emissive.setHex(v>.5?0x30ff60:0xff3010)};
 function cut(quiet){if(!on)return false;on=false;if(quiet){k=0;lit(0);return true}ctx.audio?.playAt?.('wire_cut',gp,{occlude:false});ctx.audio?.playAt?.('siren_down',gp,{volume:.35});bus.emit('power:cut',{pos:gp.clone()});ctx.ai?.noise?.(gp.clone(),16,'thud');return true}
 Object.assign(api,{lamps,generator:gen,cut,
  // the beam that has this point in it, if any: inside the cone and nothing in between
  beamAt(p){if(!on||ctx.weapons?.smoke?.inside?.(p))return null;for(const q of lamps){for(const h of[1.5,.6]){a.copy(p);a.y+=h;b.copy(a).sub(q.o);const d=b.length();if(d>REACH||d<1||b.dot(q.d)/d<q.cos)continue;if(ctx.weapons?.smoke?.blocks?.(q.o,a))continue;b.copy(q.o).addScaledVector(q.d,.6);if(ctx.physics.lineOfSight(b,a))return q}}return null},
  lightAt(p){if(api.beamAt(p))return 1;let m=0;for(const l of G.lampsLit||[]){if(l.off)continue;const d=Math.hypot(l[0]-p.x,l[2]-p.z);if(d<7&&Math.abs(l[1]-p.y)<5)m=Math.max(m,.6*(1-d/7))}return m}});
 Object.defineProperty(api,'on',{get:()=>on,enumerable:true});
 bus.on('interact',e=>{if(e.kind==='power')cut()});bus.on('explosion',({pos})=>{if(on&&pos&&ctx.state==='playing'&&pos.distanceTo(gp)<5)cut()});bus.on('alarm:triggered',()=>{fast=1.7});
 for(const q of lamps)aim(q);
 return{api,markers:{generator:{id:'generator',pos:gen}},finish(mats){for(const g of built){for(const m of g.userData.b.build(null,mats)){m.matrixAutoUpdate=true;g.add(m)}delete g.userData.b}lit(1)},
  reset(){on=true;fast=1;k=1;lamps.forEach((q,i)=>{q.t=D.lights[i].t||0;aim(q)});lit(1)},
  update(dt,raw){if(ctx.state!=='paused'){const st=dt||(ctx.state==='menu'?raw:0);for(const q of lamps){q.t+=st*q.speed*fast;if(on)aim(q)}}
   if(on||k>0){if(!on){k=Math.max(0,k-raw*.9);lit(k*k*(Math.sin(k*70)>-.4?1:.35))}
    // the beam ends where it lands: one ray per frame, round robin
    const q=lamps[tick++%lamps.length];if(q){b.copy(q.o).addScaledVector(q.d,.6);const h=ctx.physics.bvh&&ctx.physics.raycast(b,q.d,REACH);q.far=h?h.distance+1.5:REACH;const w=Math.tan(q.half)*q.far;q.bm.scale.set(w,w,q.far);q.bm.material.uniforms.len.value=q.far}}}}}
