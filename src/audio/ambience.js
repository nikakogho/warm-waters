import {MAP} from '../world/maps/index.js'; // MAP.look: night, no swifts
// Place-bound ambience. Positions come from the real map (geo-data.json, simplified here).
const STREAM=[[-246,152],[-220,138],[-200,119],[-184,117],[-169,121],[-162,127],[-157,138],[-153,149],[-144,159],[-127,153],[-110,148],[-84,152],[-72,158],[-56,157],[-41,148],[-28,140],[-16,130],[-8,124],[3,118],[10,111],[11,100],[10,91],[6,78],[4,70],[0,56],[-5,29],[-6,0]]; // open water; beyond this it runs in a culvert
const FALLS=[[-153.5,149.2,1],[-162.2,126.6,.6]],BATHS=[[15,8],[14,35],[-4,94],[30,-50],[39,3],[49,79],[88,39]];
export class Ambience{
 constructor(ctx,en,mx){this.ctx=ctx;this.en=en;this.mx=mx;this.reset()}
 reset(){this.hush=0;this.t={bird:1,swift:4,dog:9,drip:2};this.gust=.5;this.gustT=0;this.gustTo=.5}
 V(x,z,up=.5){const y=this.ctx.world?.heightAt?.(x,z);return new this.ctx.THREE.Vector3(x,(Number.isFinite(y)?y:0)+up,z)}
 start(){if(this.loops||this.ctx.world?.wild)return; // a wild place brings its own wind (src/snow/sound.js)
  const E=this.en,L=this.loops={};L.wind=E.play('wind',{volume:.3,fade:2});L.city=E.play('city',{fade:3});
  this.own=this.ctx.world?.ambience;if(this.own)return this.own.start?.(this); // a world with its own sounds: none of the quarter's streams and baths
  this.line=STREAM.map(p=>this.V(...p));L.stream=E.playAt('stream',this.line[0],{occlude:false});L.stream2=E.playAt('stream',this.line[1],{occlude:false,pitch:1.13,volume:.8});
  L.falls=FALLS.map(([x,z,v])=>E.playAt('waterfall',this.V(x,z,3),{volume:v,occlude:false,pitch:v<1?1.2:1}));
  const st=this.ctx.world?.steam;this.baths=(st?.length?st:BATHS.map(p=>this.V(p[0],p[1],4)));L.steam=[0,1].map(i=>E.playAt('steam',this.baths[i%this.baths.length],{occlude:false,pitch:1+i*.12}));
  const f=this.ctx.world?.markers?.flag?.pos;if(f)L.flag=E.playAt('flag_cloth',{x:f.x,y:f.y+6,z:f.z},{occlude:false,volume:.8})}
 stop(f=.6){if(!this.loops)return;for(const l of Object.values(this.loops).flat())l?.stop?.(f);this.loops=null}
 // Nearest and a second point further along the water, so the stream seems to run past you.
 follow(){const e=this.en.ear,P=this.line;let bd=1e9,bi=0,bu=0;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,u=Math.max(0,Math.min(1,((e.x-a.x)*dx+(e.y-a.y)*dy+(e.z-a.z)*dz)/(dx*dx+dy*dy+dz*dz))),D=(a.x+dx*u-e.x)**2+(a.y+dy*u-e.y)**2+(a.z+dz*u-e.z)**2;if(D<bd){bd=D;bi=i;bu=u}}
  const at=(i,u)=>{i=Math.max(0,Math.min(P.length-2,i));const a=P[i],b=P[i+1];return{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u}};this.loops.stream.move(at(bi,bu));this.loops.stream2.move(at(bi+1,Math.min(1,bu+.35)));
  const n=[...this.baths].sort((a,b)=>a.distanceToSquared(e)-b.distanceToSquared(e));this.loops.steam.forEach((s,i)=>s.move(n[Math.min(i,n.length-1)]))}
 scatter(name,near,far,up,o){const e=this.en.ear,a=Math.random()*6.283,d=near+Math.random()*(far-near),x=e.x+Math.cos(a)*d,z=e.z+Math.sin(a)*d,p=this.V(x,z,0);p.y=Math.max(p.y,name==='swift'?e.y:p.y)+up+Math.random()*up*.6;return this.en.playAt(name,p,o)}
 startle(){if(this.ctx.world?.wild)return;if(this.hush<=0&&Math.random()<.8)this.scatter('pigeons',14,34,9,{delay:.15+Math.random()*.3,occlude:false});this.hush=22}
 update(dt){if(!this.loops)return;if(this.own)return this.own.update(this,dt);const e=this.en.ear,L=this.loops;
  if((this.tick=(this.tick||0)-dt)<0){this.tick=.25;this.follow();
   if((this.gustT-=.25)<0){this.gustT=2+Math.random()*4;this.gustTo=.25+Math.random()*.95}this.gust+=(this.gustTo-this.gust)*.12;
   const h=Math.max(0,Math.min(1,(e.y-6)/42)),open=1-Math.max(0,this.mx.enc)*.6;L.wind.setVolume((.16+1.15*h**1.2)*open*(.45+.75*this.gust));L.city.setVolume(.55+.75*h);L.flag?.setVolume?.(.5+.7*this.gust)}
  this.hush-=dt;const T=this.t,q=this.hush>0;for(const k in T)T[k]-=dt;
  if(T.bird<0){T.bird=(q?6:1.4)+Math.random()*(q?9:4.2);if(!q||Math.random()<.35){const p=this.scatter('bird',9,48,4,{occlude:false,volume:.55+Math.random()*.5,pitch:.88+Math.random()*.26});if(p.live&&Math.random()<.4)this.scatter('bird',20,60,4,{occlude:false,delay:.9+Math.random(),volume:.6,pitch:.9+Math.random()*.2})}}
  if(T.swift<0){T.swift=7+Math.random()*13;if(!q&&!MAP.look)this.scatter('swift',18,60,14,{occlude:false})}
  if(T.dog<0){T.dog=18+Math.random()*36;const s=this.scatter('dog',130,260,2,{occlude:false});if(s.live&&Math.random()<.6)this.scatter('dog',150,300,2,{occlude:false,delay:1.6+Math.random()*2,pitch:.8+Math.random()*.3})}
  if(T.drip<0){T.drip=.5+Math.random()*2.6;const b=this.baths[0];let n=b,bd=1e9;for(const p of this.baths){const d=p.distanceToSquared(e);if(d<bd){bd=d;n=p}}if(bd<500)this.en.playAt('drip',{x:n.x+(Math.random()-.5)*8,y:n.y-2,z:n.z+(Math.random()-.5)*8},{occlude:false,pitch:.8+Math.random()*.5})}}
}
