// How closely the garrison of the Baths watches Otar, Luka and the south alarm box. Nobody disturbs the guards: they walk their rounds,
// and once every half second each man is asked how fast he would notice somebody crouched at the place (the sight rule of ai/perception.js).
// node --no-warnings tools/gpu.mjs tools/baths-watch.mjs [seconds] [json: {"guard":{"at":[x,z],"look":[x,z],"patrol":[[x,z]]}}, or a list of such cases]
import {open} from './lib/open.mjs';import fs from 'node:fs';
const secs=+process.argv[2]||300,parsed=process.argv[3]?JSON.parse(process.argv[3]):{},cases=Array.isArray(parsed)?parsed:[parsed];
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1&diff=rebel',tag:'baths-watch',args:['--ww-hidden','--mute-audio']});
try{let n=0;for(const change of cases){if(n++)await p.reload();await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});console.log('## case',n,JSON.stringify(change));
 const r=await p.evaluate(async ({secs,change})=>{const g=__game,P=g.player,V=(...a)=>new g.THREE.Vector3(...a),{TYPES,wrap,yawTo}=await import('/src/ai/types.js'),A=g.ai.debug;g.render=()=>{};
  for(let i=0;i<6;i++)g.step(.03,.03);g.story.hush();
  const ground=(x,z,y=9)=>{const h=g.physics.raycast(V(x,y,z),V(0,-1,0),14);return h?h.point.y:g.world.heightAt(x,z)};
  for(const [id,c] of Object.entries(change)){const e=g.ai.enemies.find(e=>e.id===id);if(!e)throw Error('no '+id);
   if(c.at){e.home.set(c.at[0],ground(...c.at),c.at[1]);e.pos.copy(e.home)}if(c.look){const k=ground(...c.look);e.postYaw=e.yaw=Math.atan2(e.pos.x-c.look[0],e.pos.z-c.look[1]);e.baseYaw=e.yaw}if(c.patrol){e.route=[e.home.clone(),...c.patrol.map(q=>V(q[0],ground(...q),q[1]))];e.ri=0}}
  P.active=false;P.teleport(V(-118.7,ground(-118.7,21.2,40)+.1,21.2));P.pos.y+=0;
  // the places: the side of the thing one can stand at
  const spots={};const add=(name,m)=>{let best=null;for(let k=0;k<16;k++){const x=m.pos.x+Math.cos(k*Math.PI/8)*1.2,z=m.pos.z+Math.sin(k*Math.PI/8)*1.2,n=g.nav.nearest(V(x,m.pos.y,z),1.2);if(n&&(!best||m.pos.distanceTo(n)<m.pos.distanceTo(best)))best=V(n.x,n.y,n.z)}spots[name]=best};
  for(const m of g.world.markers.cages)add(m.who||m.id,m);for(const m of g.world.markers.alarms)add(m.id,m);
  // the way in: from the western grass to each of them
  const f0=g.nav.nearest(V(-23.5,ground(-23.5,46.5),46.5),3),from=V(f0.x,f0.y,f0.z),ways={};
  for(const k of Object.keys(spots)){const q=g.nav.path(from,spots[k])?.map(v=>V(v.x,v.y,v.z));const L=[];if(q)for(let i=1;i<q.length;i++){const n=Math.ceil(q[i].distanceTo(q[i-1])/1.5);for(let j=0;j<n;j++)L.push(q[i-1].clone().lerp(q[i],j/n))}ways[k]=L}
  const vis=.55,rate=(e,q)=>{const T=TYPES[e.type],eye=V(q.x,q.y+1.05,q.z),d=e.eye.distanceTo(eye),range=T.range*(.28+.72*vis);if(d>range)return 0;
   const ang=Math.abs(wrap(yawTo(e.eye,eye)-e.yaw));if(ang>1.25)return 0;const el=Math.atan2(eye.y-e.eye.y,Math.hypot(eye.x-e.eye.x,eye.z-e.eye.z));if(el>(e.type==='sniper'?.9:.62)||!g.physics.lineOfSight(e.eye,eye))return 0;
   const x=1-d/range,focus=ang<.55?1:.42*(1-(ang-.55)/.7)+.08;let r=(.05+1.35*x**2.2)*(.12+.88*vis)*focus*(Math.abs(el)>.45?.55:1)*A.D.detection;if(d<3.5)r=Math.max(r,2.2*focus*A.D.detection);if(d>range*.5&&focus<.42)r*=.4;return r};
  const S={};for(const k in spots)S[k]={free:0,run:0,runs:[],who:{}};const W={};for(const k in ways)W[k]=ways[k].map(()=>({n:0,who:{}}));
  let n=0;for(let t=0;t<secs;t+=.5){for(let i=0;i<15;i++)g.step(1/30,1/30);n++;const M=g.ai.enemies.filter(e=>e.alive&&!e.streetPost&&!e.asleep);
   for(const k in spots){const s=S[k];let sum=0;for(const e of M){const r=rate(e,spots[k]);if(r>.03){sum+=r;s.who[e.id]=(s.who[e.id]||0)+1}}if(sum<.08){s.free++;s.run+=.5}else{if(s.run)s.runs.push(s.run);s.run=0}}
   if(n%4===0)for(const k in ways)ways[k].forEach((q,i)=>{const w=W[k][i];w.t=(w.t||0)+1;let sum=0;for(const e of M){const r=rate(e,q);if(r>.03){sum+=r;w.who[e.id]=(w.who[e.id]||0)+1}}if(sum>=.08)w.n++})}
  const out={secs,alert:g.ai.alert,errors:g.errors};
  for(const k in S){const s=S[k];if(s.run)s.runs.push(s.run);out[k]={at:spots[k].toArray().map(v=>+v.toFixed(1)),freeShare:+(s.free/n).toFixed(2),longest:s.runs.sort((a,b)=>b-a).slice(0,5),who:Object.fromEntries(Object.entries(s.who).sort((a,b)=>b[1]-a[1]).map(([i,c])=>[i,+(c/n).toFixed(2)])),
   way:ways[k].length,wayWorst:W[k].map((w,i)=>[ways[k][i].x.toFixed(0)+','+ways[k][i].z.toFixed(0),+(w.n/w.t).toFixed(2),Object.entries(w.who).sort((a,b)=>b[1]-a[1])[0]?.[0]]).filter(w=>w[1]>.5)}}
  return out},{secs,change});
 fs.mkdirSync('shots/baths-watch',{recursive:true});for(const [k,v] of Object.entries(r))console.log(k,JSON.stringify(v).slice(0,900))}
}finally{await close()}
