// Voices: spawning, 3D placement, occlusion, limiting and clean-up.
import {SOUNDS} from './registry.js';
const MAX=46,NOOP={stop(){},move(){},setVolume(){},live:false};
export class Engine{
 constructor(ctx,mx,bank){this.ctx=ctx;this.mx=mx;this.ac=mx.ac;this.bank=bank;this.voices=[];this.ear=new ctx.THREE.Vector3();this.fwd=new ctx.THREE.Vector3(0,0,-1);this.up=new ctx.THREE.Vector3(0,1,0);this.a=new ctx.THREE.Vector3();this.b=new ctx.THREE.Vector3();this.cache=new Map();this.rays=0;this.rate=1;this.spawned=0;this.stolen=0;this.occT=0;this.probe=0;this.dists=new Array(8).fill(20)}
 // 0 = clear, .5 = heard over a wall, 1 = fully blocked. Cached per 2 m cell; at most a few rays per frame.
 occlusion(p,d){if(d<1.6||!this.ctx.physics?.lineOfSight)return 0;const e=this.ear,k=`${p.x>>1},${p.y>>1},${p.z>>1},${e.x>>1},${e.y>>1},${e.z>>1}`,t=this.ac.currentTime,c=this.cache.get(k);if(c&&t-c.t<1.5)return c.v;if(this.rays<=0)return c?c.v:.4;
  let v=0;try{const s=Math.min(.35,d*.2)/d;this.a.set(p.x+(e.x-p.x)*s,p.y+.35+(e.y-p.y)*s,p.z+(e.z-p.z)*s);this.rays--;if(!this.ctx.physics.lineOfSight(e,this.a)){this.a.y+=2.6;this.b.copy(e);this.b.y+=1.2;this.rays--;v=this.ctx.physics.lineOfSight(this.b,this.a)?.5:1}}catch{}
  if(this.cache.size>400)this.cache.clear();this.cache.set(k,{v,t});return v}
 level(s,d,occ){const fall=Math.max(0,1-(d/s.max)**4);return fall*(1-.52*occ)} // on top of the panner's inverse law
 cutoff(s,d,occ){return Math.max(320,Math.min(20000,(19000/(1+d/95))*(1-occ)**1.6+(occ?950+400/(1+d/20):0)))}
 atten(s,d){const e=Math.max(d,s.ref);return s.ref/(s.ref+s.roll*(e-s.ref))}
 play(name,o={}){return this.start(name,null,o)}
 playAt(name,pos,o={}){if(!pos||!Number.isFinite(pos.x+pos.y+pos.z))return NOOP;return this.start(name,pos,o)}
 start(name,pos,o){const s=SOUNDS.get(name);if(!s||!this.on)return NOOP;const vol=o.volume??1;if(!(vol>0))return NOOP;const ac=this.ac,t=ac.currentTime;let d=0,occ=0;
  if(pos){d=this.ear.distanceTo(pos);if(d>s.max&&!s.loop)return NOOP;occ=o.occlude===false?0:this.occlusion(pos,d)}
  const est=s.db+20*Math.log10(vol*(pos?this.atten(s,d)*this.level(s,d,occ):1)+1e-6);if(est<-66&&!s.loop)return NOOP;
  let n=0,old=null;for(const v of this.voices)if(v.name===name&&!v.dying){n++;if(!old||v.score<old.score)old=v}
  const score=est+s.prio*6;if(n>=s.cap){if(score<old.score-3&&!s.loop)return NOOP;this.kill(old,.02);this.stolen++}
  if(this.voices.length>=MAX){let w=null;for(const v of this.voices)if(!v.s.loop&&!v.dying&&(!w||v.score<w.score))w=v;if(!w||w.score>score)return NOOP;this.kill(w,.015);this.stolen++;if(this.voices.length>MAX+14)return NOOP}
  const smp=this.bank.get(name,Math.random,o.index);if(!smp)return NOOP;
  const src=ac.createBufferSource();src.buffer=smp.buffer;src.loop=s.loop;const world=s.bus!=='ui'&&s.bus!=='music',rate=(o.pitch||1)*(1+(Math.random()*2-1)*s.jitter);src.playbackRate.value=rate*(world?this.rate:1);
  const g=ac.createGain(),base=smp.gain*vol,v={name,s,src,g,base,rate,world,pos:null,score,dying:false,end:Infinity,nodes:[src,g]};src.connect(g);let out=g;
  if(pos){v.pos={x:pos.x,y:pos.y,z:pos.z};const lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=.4;lp.frequency.value=this.cutoff(s,d,occ);const p=ac.createPanner();
   p.panningModel=s.hrtf&&this.ctx.settings.quality==='high'?'HRTF':'equalpower';p.distanceModel='inverse';p.refDistance=s.ref;p.rolloffFactor=s.roll;p.maxDistance=1e4;p.positionX.value=pos.x;p.positionY.value=pos.y;p.positionZ.value=pos.z;
   g.connect(lp).connect(p);out=p;v.lp=lp;v.p=p;v.nodes.push(lp,p);v.occ=occ}
  out.connect(this.mx.bus(s.bus));const lev=base*(pos?this.level(s,d,occ):1);
  if(s.send&&world){const q=ac.createGain();q.gain.value=s.send*(o.send??1)*(pos?1:.7);out.connect(q).connect(this.mx.send);v.nodes.push(q)}
  const at=t+Math.max(0,o.delay||0);v.at=at;
  if(s.loop){g.gain.value=0;g.gain.setTargetAtTime(lev,at,(o.fade??.3)/3);src.start(at,Math.random()*smp.buffer.duration)}else{g.gain.value=lev;src.start(at);v.end=at+smp.buffer.duration/src.playbackRate.value+.06}
  this.voices.push(v);this.spawned++;v.live=true;v.stop=(f=.25)=>this.kill(v,f);v.move=p=>{if(!v.p)return;v.pos.x=p.x;v.pos.y=p.y;v.pos.z=p.z};v.setVolume=k=>{v.base=smp.gain*k;if(!v.p)this.ramp(v,v.base)};return v}
 ramp(v,l,tau=.12){if(Math.abs((v.lev??-1)-l)<l*.01+1e-5)return;v.lev=l;const t=this.ac.currentTime;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(l,t,tau)}
 kill(v,f=.05){if(v.dying)return;const t=this.ac.currentTime;v.dying=true;v.g.gain.cancelScheduledValues(t);if(v.at>t+.01)v.g.gain.value=0;else v.g.gain.setTargetAtTime(0,t,f/4+.002);v.end=Math.min(v.end,t+f*1.6+.02);try{v.src.stop(v.end)}catch{}}
 free(v){v.live=false;for(const n of v.nodes)n.disconnect();v.nodes=[]}
 stopAll(f=.1,keep){for(const v of this.voices)if(!keep?.(v))this.kill(v,f)}
 listener(cam){const L=this.ac.listener;cam.updateMatrixWorld?.();const m=cam.matrixWorld.elements;this.ear.set(m[12],m[13],m[14]);this.fwd.set(-m[8],-m[9],-m[10]);this.up.set(m[4],m[5],m[6]);
  if(!Number.isFinite(this.ear.x+this.fwd.x))return;const jump=this.last&&this.last.distanceTo(this.ear)>8;this.last=(this.last||this.ear.clone()).copy(this.ear);const t=this.ac.currentTime;
  if(L.positionX){const S=(p,v)=>{if(Math.abs((p._v??1e9)-v)<2e-3)return;p._v=v;if(jump)p.setValueAtTime(v,t);else p.setTargetAtTime(v,t,.012)};S(L.positionX,this.ear.x);S(L.positionY,this.ear.y);S(L.positionZ,this.ear.z);S(L.forwardX,this.fwd.x);S(L.forwardY,this.fwd.y);S(L.forwardZ,this.fwd.z);S(L.upX,this.up.x);S(L.upY,this.up.y);S(L.upZ,this.up.z)}
  else{L.setPosition(this.ear.x,this.ear.y,this.ear.z);L.setOrientation(this.fwd.x,this.fwd.y,this.fwd.z,this.up.x,this.up.y,this.up.z)}}
 update(dt){const t=this.ac.currentTime;this.rays=6;let k=0;for(const v of this.voices)if(v.end<=t)this.free(v);else this.voices[k++]=v;this.voices.length=k;
  const slow=this.ctx.timeScale<.9?.45+.55*this.ctx.timeScale:1;if(Math.abs(slow-this.rate)>.02){this.rate=slow;for(const v of this.voices)if(v.world&&!v.dying){v.src.playbackRate.setTargetAtTime(v.rate*slow,t,.06);if(!v.s.loop)v.end=Math.max(v.end,t+(v.end-t)/Math.min(1,slow))}}
  // Moving loops: refresh position, distance and occlusion a few times a second.
  if((this.occT-=dt)<0){this.occT=.1;for(const v of this.voices)if(v.s.loop&&v.p&&!v.dying){const d=this.ear.distanceTo(v.pos);v.occ+=((d<v.s.max*1.1?this.occlusion(v.pos,d):1)-v.occ)*.35;this.ramp(v,v.base*this.level(v.s,d,v.occ));const f=this.cutoff(v.s,d,v.occ);if(Math.abs(f-(v.f||0))>f*.04){v.f=f;v.lp.frequency.setTargetAtTime(f,t,.12)}
    if(v.px!==v.pos.x||v.pz!==v.pos.z||v.py!==v.pos.y){v.px=v.pos.x;v.py=v.pos.y;v.pz=v.pos.z;v.p.positionX.setTargetAtTime(v.pos.x,t,.12);v.p.positionY.setTargetAtTime(v.pos.y,t,.12);v.p.positionZ.setTargetAtTime(v.pos.z,t,.12)}}}
  // How boxed-in is the listener? One horizontal ray every 80 ms steers street versus valley reverb.
  if((this.probe-=dt)<0&&this.ctx.physics?.raycast){this.probe=.08;const i=this.pi=((this.pi||0)+3)%8,a=i*Math.PI/4;try{const h=this.ctx.physics.raycast(this.ear,this.a.set(Math.sin(a),.08,Math.cos(a)),40);this.dists[i]=h?h.distance:40}catch{this.dists[i]=30}let q=0;for(const x of this.dists)q+=Math.min(x,40);this.mx.enclosure(Math.max(0,Math.min(1,1.25-q/8/20)))}}
}
export {NOOP};
