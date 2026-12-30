// Does the picture stop when he comes to a district for the first time? A run on foot from below Freedom Square into Rustaveli in
// real time, in a fresh window; then the same way again as the comparison. Every slow frame says what was new in it.
// node --no-warnings tools/gpu.mjs tools/test-first-arrival.mjs [label] [--from=560] [--to=1240] [--profile]
// Hidden window, uncapped; the browser's shader cache is new each time, the graphics driver's own one is not.
import {open} from './lib/open.mjs';import {mkdirSync,writeFileSync} from 'node:fs';
const arg=(n,d)=>Number(process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1]??d),label=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'now';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'arrive',vsync:false,args:['--mute-audio','--ww-hidden','--force-device-scale-factor=1']});
const guard=setTimeout(async()=>{console.error('Time limit');process.exitCode=1;await close();process.exit(1)},420000);
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:150000});
 const prof=process.argv.includes('--profile')?await p.context().newCDPSession(p):null;if(prof){await prof.send('Profiler.enable');await prof.send('Profiler.setSamplingInterval',{interval:1000});await prof.send('Profiler.start')}const zero=await p.evaluate(()=>performance.now());
 const r=await p.evaluate(async([from,to,once])=>{
  const g=__game,P=g.player,I=g.input,u=g.world.uptown,V=g.THREE.Vector3,R=g.renderer,frame=()=>new Promise(requestAnimationFrame);
  P.godMode=true;Object.assign(g.settings,{quality:'high',renderScale:1,guide:false});g.bus.emit('settings',g.settings);
  for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65);g.story.hush();if(!g.weapons.holstered)I.tap('holster');
  g.city.weather.advance((13-g.city.weather.hour+24)%24);
  let draw=0,sim=0;const f=g.render;g.render=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{draw+=performance.now()-t}};
  {const f=g.step;g.step=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{sim+=performance.now()-t}}}
  const owners=set=>{const o={};g.scene.traverse(m=>{for(const a of [m.material,m.customDepthMaterial].flat())if(a){const q=R.properties?.get?.(a)?.programs;if(q)for(const x of q.values())if(set.has(x)){let n=m,s=m.name;while(!s&&n.parent){n=n.parent;s=n.name}(o[x.id]??=x.name+' '+(a.name||a.type)+' < '+s)}}});return [...set].map(x=>o[x.id]||x.name+' ?')};
  const place=(s,o=-10.6)=>{const [x,z]=u.along(u.roads[0],s,o);return new V(x,g.world.groundAt(x,z)+.08,z)};
  const way=[];for(let s=from;s<=to;s+=40){const l=g.nav.path(way.at(-1)||place(from),place(s),{maxNodes:60000});if(l?.length)way.push(...l.slice(way.length?1:0))}
  const out=[];
  for(const pass of once?['first']:['first','again']){
   P.teleport(place(from),0);const q=way.find(v=>v.distanceTo(P.pos)>3);P.yaw=Math.atan2(P.pos.x-q.x,P.pos.z-q.z);g.step(3);g.hold=false;for(let i=0;i<150;i++)await frame();
   let k=0,jumped=-1,side=null,until=0,last=performance.now(),known=new Set(R.info.programs),tex=R.info.memory.textures,geo=R.info.memory.geometries,best=1e9,since=last;const F=[],heavy=[],t0=last,n0=known.size;I.set('forward',true);I.set('sprint',true);
   while(k<way.length&&last-t0<140000){
    draw=sim=0;await frame();const now=performance.now(),ms=now-last,q=way[k],d=Math.hypot(q.x-P.pos.x,q.z-P.pos.z);F.push(ms);
    if(ms>40||R.info.programs.length!==known.size){const fresh=new Set(R.info.programs.filter(x=>!known.has(x)));heavy.push({from:last,to:now,step:Math.round(sim),t:+((now-t0)/1000).toFixed(1),s:Math.round(u.locate?.(P.pos)?.s??0),x:Math.round(P.pos.x),z:Math.round(P.pos.z),ms:Math.round(ms),draw:Math.round(draw),programs:fresh.size,textures:R.info.memory.textures-tex,geometries:R.info.memory.geometries-geo,new:owners(fresh)});known=new Set(R.info.programs)}
    tex=R.info.memory.textures;geo=R.info.memory.geometries;
    if(side){
     if(now<until&&d>=.8){last=performance.now();continue}
     I.set(side,false);I.set('forward',true);side=null
    }
    if(d<.8){k++;best=1e9;since=now}
    else{
     P.yaw=Math.atan2(P.pos.x-q.x,P.pos.z-q.z);
     if(d<best-.05){best=d;since=now}
     else if(now-since>900&&jumped!==k){
      // Log obstruction and try an ordinary sidestep before jumping.
      // Keep the same waypoint. A blocked target must fail the walk.
      const origin=P.pos.clone();origin.y+=.8;
      const probe=a=>{
       const h=g.physics.raycast(origin,new V(-Math.sin(a),0,-Math.cos(a)),3);
       return h?{distance:+h.distance.toFixed(2),surface:h.surface}:{distance:3}
      };
      const ahead=probe(P.yaw),left=probe(P.yaw+Math.PI/2),right=probe(P.yaw-Math.PI/2);
      side=left.distance>right.distance?'left':'right';until=now+360;
      jumped=k;I.set('forward',false);I.set(side,true);I.tap('jump');
      heavy.push({t:+((now-t0)/1000).toFixed(1),jump:true,k,side,ahead,left,right,at:P.pos.toArray(),target:[q.x,q.y,q.z]})
     }else if(now-since>2500){
      heavy.push({t:+((now-t0)/1000).toFixed(1),stuck:true,k,at:P.pos.toArray(),target:[q.x,q.y,q.z]});
      break
     }
    }
    last=performance.now()
   }
   if(side)I.set(side,false);I.set('forward',false);I.set('sprint',false);g.hold=true;const s=[...F].sort((a,b)=>a-b);
   out.push({pass,reached:k+'/'+way.length,seconds:Math.round((last-t0)/1000),frames:F.length,p50:+s[s.length>>1].toFixed(1),p99:+s[Math.floor(s.length*.99)].toFixed(1),worst:Math.round(s.at(-1)),over50:s.filter(x=>x>50).length,over100:s.filter(x=>x>100).length,newPrograms:known.size-n0,heavy})
  }
  return {programs:R.info.programs.length,out,errors:g.errors}
 },[arg('from',560),arg('to',1240),!!prof]);
 if(prof){const {profile:q}=await prof.send('Profiler.stop'),id=new Map(q.nodes.map(n=>[n.id,n])),up=new Map(),own={},all={};
  const name=n=>(n.callFrame.functionName||'(anonymous)')+' '+n.callFrame.url.split('/src/').pop()+':'+(n.callFrame.lineNumber+1);for(const n of q.nodes)for(const c of n.children||[])up.set(c,n.id);
  // what ran inside each slow frame. Idle means: the page waited for the graphics process
  {const T=[];let c=q.startTime/1000;for(const d of q.timeDeltas)T.push(c+=d/1000);const at0=q.startTime/1000-zero;
   for(const h of r.out[0].heavy.filter(h=>h.ms>150)){const o={};let sum=0;T.forEach((v,i)=>{const w=v-at0;if(w<h.from||w>h.to)return;const ms=q.timeDeltas[i]/1000,n=id.get(q.samples[i]);sum+=ms;const chain=[];for(let m=n;m&&chain.length<7;m=id.get(up.get(m.id)))chain.push(name(m).replace('app://game/lib/',''));o[chain.join(' < ')]=(o[chain.join(' < ')]||0)+ms});
    console.log('SLOW',h.ms,'ms at',h.t,'s, step',h.step,'draw',h.draw);for(const [k,v] of Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,6))console.log('   ',Math.round(v),k)}}
  q.samples.forEach((s,i)=>{const ms=q.timeDeltas[i]/1000;let n=id.get(s);own[name(n)]=(own[name(n)]||0)+ms;const seen=new Set();for(;n;n=id.get(up.get(n.id))){const k=name(n);if(!seen.has(k)){seen.add(k);all[k]=(all[k]||0)+ms}}});
  const top=(o,m)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,m).map(([f,v])=>Math.round(v)+' ms  '+f).join('\n');console.log('SELF\n'+top(own,18)+'\nWITH CALLS\n'+top(all,60))}
 mkdirSync('shots/arrival',{recursive:true});writeFileSync('shots/arrival/'+label+'.json',JSON.stringify(r,null,1));
 for(const o of r.out){const {heavy,...h}=o;console.log(JSON.stringify(h));for(const x of heavy.filter(x=>x.ms>40||x.programs||x.stuck||x.jump))console.log('  ',JSON.stringify(x))}
 if(r.errors.length){console.log(r.errors);process.exitCode=1}
}catch(e){console.log('FAILED',String(e.stack||e).slice(0,900));process.exitCode=1}finally{clearTimeout(guard);await close()}
