// Is there an unseen way to the south alarm box, Luka and Otar at all? Undisturbed rounds are recorded, then every way through the place is
// followed step by step in time (1 m squares as the navigation net has them, 0.6 s each, crouched, in no man's sight), from the western grass to each and back again.
// For each leg: share of the time it can just have been finished, and the first second. 'nobody' leaves the guards out, as a check of the squares.
// Noticing .08 is unseen, .2 and .4 a second fill the notice bar a little on the way.
// It knows the future, a person does not: "no way" is a fault of the layout, "a way" says how often it is open.
// node --no-warnings tools/gpu.mjs tools/baths-plan.mjs [seconds] [json list of cases: {"guard":{"look":[x,z],"patrol":[[x,z]]}}]
import {open} from './lib/open.mjs';
const secs=+process.argv[2]||300,cases=process.argv[3]?JSON.parse(process.argv[3]):[{}];
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1&diff=rebel',tag:'baths-plan',args:['--ww-hidden','--mute-audio']});
try{let n=0;for(const change of cases){if(n++)await p.reload();await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});console.log('## case',n,JSON.stringify(change));
 const r=await p.evaluate(async({secs,change})=>{const g=__game,P=g.player,V=(...a)=>new g.THREE.Vector3(...a),{TYPES,wrap,yawTo}=await import('/src/ai/types.js'),A=g.ai.debug;g.render=()=>{};
  for(let i=0;i<6;i++)g.step(.03,.03);g.story.hush();
  const ground=(x,z)=>{const h=g.physics.raycast(V(x,9,z),V(0,-1,0),14);return h?h.point.y:g.world.heightAt(x,z)};
  for(const [id,c] of Object.entries(change)){const e=g.ai.enemies.find(e=>e.id===id);if(!e)throw Error('no '+id);if(c.look)e.postYaw=e.yaw=e.baseYaw=Math.atan2(e.pos.x-c.look[0],e.pos.z-c.look[1]);
   if(c.patrol){e.route=c.patrol.length?[e.home.clone(),...c.patrol.map(q=>V(q[0],ground(...q),q[1]))]:[];e.ri=0}}
  P.active=false;P.teleport(V(-118.7,g.world.heightAt(-118.7,21.2)+.1,21.2));
  // the squares one can stand on
  const D=1,X0=-33.5,Z0=18.5,W=28,H=48,at=new Map(),N=[];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=X0+i*D,z=Z0+j*D;let q=null;for(let y=8;y>1;y-=.5){const m=g.nav.nearest(V(x,y,z),.75);if(m&&Math.hypot(m.x-x,m.z-z)<.42){q=V(m.x,m.y,m.z);break}}if(q){at.set(i+','+j,N.length);N.push({i,j,q,to:[]})}}
  for(const a of N)for(const [di,dj] of [[1,0],[0,1]]){const k=at.get((a.i+di)+','+(a.j+dj));if(k===undefined)continue;const b=N[k];const w=Math.abs(a.q.y-b.q.y)<.9&&g.nav.path(a.q,b.q);if(w?.length&&w.reduce((m,v,i)=>m+(i?Math.hypot(v.x-w[i-1].x,v.z-w[i-1].z):0),0)<1.6){a.to.push(k);b.to.push(N.indexOf(a))}}
  // the squares hang together from the grass to every place, or nothing below means anything
  {const seen=new Set(N.map((a,k)=>k).filter(k=>N[k].q.x<-22&&N[k].q.z>44&&N[k].q.z<56)),L=[...seen];for(const k of L)for(const m of N[k].to)if(!seen.has(m)){seen.add(m);L.push(m)}
   const far=[g.world.markers.alarms.find(a=>a.id==='alarmSouth'),...g.world.markers.cages.filter(c=>c.who!=='zaira')].map(m=>+Math.min(...L.map(k=>Math.hypot(N[k].q.x-m.pos.x,N[k].q.z-m.pos.z))).toFixed(1));
   if(far.some(d=>d>1.6))return {broken:{squares:N.length,joined:L.length,far,links:N.reduce((a,b)=>a+b.to.length,0),edge:L.slice(-6).map(k=>N[k].q.toArray().map(v=>+v.toFixed(1)))}}}
  const vis=.55,rate=(e,eye,T)=>{const dx=eye.x-e.eye.x,dz=eye.z-e.eye.z,d=e.eye.distanceTo(eye),range=T.range*(.28+.72*vis);if(d>range)return 0;const ang=Math.abs(wrap(yawTo(e.eye,eye)-e.yaw));if(ang>1.25)return 0;const el=Math.atan2(eye.y-e.eye.y,Math.hypot(dx,dz));if(el>(e.type==='sniper'?.9:.62)||!g.physics.lineOfSight(e.eye,eye))return 0;
   const x=1-d/range,f=ang<.55?1:.42*(1-(ang-.55)/.7)+.08;let r=(.05+1.35*x**2.2)*(.12+.88*vis)*f*(Math.abs(el)>.45?.55:1)*A.D.detection;if(d<3.5)r=Math.max(r,2.2*f*A.D.detection);if(d>range*.5&&f<.42)r*=.4;return r};
  const eyes=N.map(a=>a.q.clone().setY(a.q.y+1.05)),S=Math.floor(secs/.6),bad=[],who={};
  for(let t=0;t<S;t++){for(let i=0;i<18;i++)g.step(1/30,1/30);const M=g.ai.enemies.filter(e=>e.alive&&!e.asleep&&Math.hypot(e.pos.x+17,e.pos.z-40)<70),row=new Float32Array(N.length);
   for(let k=0;k<N.length;k++){let s=0;for(const e of M){const r=rate(e,eyes[k],TYPES[e.type]);if(r>.03){s+=r;(who[e.id]??=new Float32Array(N.length))[k]++}const near=Math.hypot(e.pos.x-N[k].q.x,e.pos.z-N[k].q.z);if(near<2)s+=1}row[k]=s}bad.push(row)}
  const reach=(m,r)=>new Set(N.map((a,k)=>[a,k]).filter(([a])=>Math.hypot(a.q.x-m.pos.x,a.q.z-m.pos.z)<r&&Math.abs(a.q.y-m.pos.y)<1.5&&[1,1.7,.55].some(h=>g.physics.lineOfSight(a.q.clone().setY(a.q.y+1),V(m.pos.x,m.pos.y+h,m.pos.z)))).map(q=>q[1]));
  const cg=w=>g.world.markers.cages.find(c=>c.who===w),al=g.world.markers.alarms.find(a=>a.id==='alarmSouth');
  const grass=new Set(N.map((a,k)=>[a,k]).filter(([a])=>a.q.x<-22&&a.q.z>44&&a.q.z<56).map(q=>q[1])),goals={alarm:[reach(al,1.7),4],luka:[reach(cg('luka'),1.8),4],otar:[reach(cg('otar'),1.8),4],back:[grass,1]};
  // seeds[t]: squares where he may start at that moment; returns the same for the end of the job
  let LIM=.08;const leg=(seeds,[goal,hold])=>{let cur=new Uint8Array(N.length);const run=new Int16Array(N.length),out=[];for(let t=0;t<S;t++){const nx=new Uint8Array(N.length),b=bad[t];for(let k=0;k<N.length;k++){if(b[k]>LIM)continue;if(cur[k]||seeds[t]?.[k]){nx[k]=1;continue}for(const m of N[k].to)if(cur[m]){nx[k]=1;break}}
    const done=new Uint8Array(N.length);let any=0;for(const k of goal){run[k]=nx[k]?run[k]+1:0;if(run[k]>=hold){done[k]=1;any=1}}out.push(any?done:null);cur=nx}return out};
  const share=L=>[+(L.filter(Boolean).length/S).toFixed(2),Math.round(L.findIndex(Boolean)*.6)],starts=()=>bad.map(b=>{const s=new Uint8Array(N.length);for(const k of grass)if(b[k]<=LIM)s[k]=1;return s});let start=starts();
  const o={squares:N.length,places:Object.fromEntries(Object.entries(goals).map(([k,v])=>[k,v[0].size])),grassQuiet:+(bad.reduce((a,b)=>a+[...grass].filter(k=>b[k]<=.08).length/grass.size,0)/S).toFixed(2),ways:{}};
  const chain=L=>{let s=start;const r=[];for(const k of L){s=leg(s,goals[k]);r.push(k+' '+share(s).join('@'));if(!s.some(Boolean))break}return r};
  for(const lim of [1e9,.08,.2,.4]){LIM=lim;start=starts();const W=o.ways[lim>9?'nobody':lim]={};for(const L of [['alarm','back'],['luka','back'],['otar','back'],['alarm','luka','otar','back'],['luka','otar','back'],['luka','otar','alarm','back']])W[L.join('>')]=chain(L)}
  for(const [k,v] of Object.entries(goals)){const c={};for(const e in who)c[e]=+([...v[0]].reduce((a,q)=>a+who[e][q],0)/v[0].size/S).toFixed(2);o['watch '+k]=Object.fromEntries(Object.entries(c).filter(q=>q[1]>.02).sort((a,b)=>b[1]-a[1]))}
  o.alert=g.ai.alert;o.errors=g.errors;return o},{secs,change});
 for(const [k,v] of Object.entries(r)){if(k==='ways')for(const [a,b] of Object.entries(v))console.log('ways, noticing up to',a,JSON.stringify(b));else console.log(k,JSON.stringify(v))}}
}finally{await close()}
