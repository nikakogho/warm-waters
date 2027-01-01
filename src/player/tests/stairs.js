// Mission 2 in the city it is played in: every placement stands on ground one can walk to, the searchlights and the generator do what they say, the mission can be finished with real input, checkpoints and
// reinforcements work. tools/check.mjs opens ?mission=stairs, the shared city; with legacy=1 the same checks hold on the mission's own old map. Going from one map to the other is its suite "maps".
// The city adds what the mission does not own: street posts, base yards behind shut gates, prison and barracks ladders, the tower on Mtatsminda, depot fuel.
export async function run(g){const{THREE,input,player:P,ai,weapons:W,story:S,world,bus,nav}=g,m=world.markers,cp=S.checkpoint,res=S.results,out=[],ev={},draw=g.render,kept={...localStorage},off=bus.on('*',t=>ev[t]=(ev[t]||0)+1);g.render=()=>{};
 const V=(x,y,z)=>new THREE.Vector3(x,y,z),step=s=>{for(let t=0;t<s-1e-6;t+=1/60)g.step(.008,1/60)},log=(n,ok,x)=>out.push((ok?'ok   ':'FAIL ')+n+(x===undefined?'':' '+JSON.stringify(x))),r1=p=>p.toArray().map(v=>+v.toFixed(1)).join();
 let pr=null;const up=g.ui.prompt;g.ui.prompt=(...a)=>{pr=a[0];return up?.apply(g.ui,a)};
 const begin=()=>{g.startMission('rebel',{skipIntro:true,mission:'stairs'});P.godMode=true;step(.3)},calm=()=>{ai.debug.joins.length=0;for(const e of ai.enemies)e.awareness=0},state=id=>S.objectives.find(o=>o.id===id)?.state,kill=e=>ai.kill(e,{by:'player',weapon:'ak',part:'body'});
 const look=(p,dy=1)=>{const e=P.eye(),dx=p.x-e.x,dz=p.z-e.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(p.y+dy-e.y,Math.hypot(dx,dz))};
 const near=(p,d=1.4)=>{let n=null,bd=9;for(let a=0;a<6.28;a+=.4){const q=nav.nearest(V(p.x+Math.cos(a)*d,p.y,p.z+Math.sin(a)*d),1);if(q){const l=Math.hypot(q.x-p.x,q.z-p.z);if(l>.6&&l<2&&Math.abs(q.y-p.y)<1.4&&Math.abs(l-d)<bd&&g.physics.lineOfSight(V(q.x,q.y+1.5,q.z),V(p.x,p.y+1,p.z))){bd=Math.abs(l-d);n=q}}}P.teleport(n?V(n.x,n.y+.05,n.z):p.clone());step(.1);look(p);step(.15)};
 const hold=(p,s=2.4)=>{near(p);const t=pr;input.set('interact',true);step(s);input.clear();step(.2);return t},au=ai.update,freeze=on=>{ai.update=on?()=>{}:au},own=()=>ai.enemies.filter(x=>!x.streetPost);
 try{cp.clear(true);res.clear(true);begin();
  log('mission and map',g.mission.id==='stairs'&&world.map==='sololaki'&&g.state==='playing',[g.mission.id,world.map]);log('weapons in hand',['crossbow','pistol','ak'].every(k=>W.owns(k))&&W.slots.length===3&&P.mines===2,W.slots.map(s=>s.id));
  // ---- the ground: what can be walked to from the start, then over ladders, vines and the cable
  const seen=new Set(),q=[],flood=()=>{while(q.length){const n=q.pop();for(const[k]of n.nb)if(!seen.has(k.id)){seen.add(k.id);q.push(k)}}},push=p=>{const n=nav.nearest(p,3);if(n&&!seen.has(n.id)){seen.add(n.id);q.push(n);flood()}return!!n};push(m.playerSpawn.pos);const foot=seen.size;
  const stands=(p,tower)=>{const n=nav.nearest(p,2);if(!n||!seen.has(n.id))return'not reachable';if(Math.hypot(n.x-p.x,n.z-p.z)>1.2||Math.abs(n.y-p.y)>1.3)return'off the net '+[n.x,n.y,n.z].map(v=>v.toFixed(1));if(world.geo.bldAt(p.x,p.z)&&p.y<(world.geo.bldAt(p.x,p.z).eave||99)-.5)return'inside house '+world.geo.bldAt(p.x,p.z).id;const c=g.physics.bvh.closestPointToPoint(p.clone().setY(p.y+1.05),{}).distance;return c<.3?'in a wall '+c.toFixed(2):null};
  const all=(name,list)=>{const bad=list.map(([id,p])=>[id,r1(p),stands(p)]).filter(b=>b[2]);log(name+' ('+list.length+')',!bad.length,bad.length?bad:undefined)};
  log('streets, slopes and ridge hang together',foot>25000,[foot,nav.nodes.length]);const e=m.enemySpawns;
  // The guards' net leaves out ground the player can use. There his own body (Motor) has to make the way: through the opened gates of a base yard, and from a prison or barracks ladder to the street.
  const {Motor}=await import('../motor.js'),body=new Motor(g.physics),town=world.uptown;
  const stride=(from,x,z)=>{const p=from.clone(),v=V((x-p.x)*10,0,(z-p.z)*10);p.y+=.03;body.grounded=true;for(let k=0;k<6;k++)body.move(p,V(v.x,body.grounded?0:-6,v.z),1.8,1/60);return body.grounded&&Math.hypot(p.x-x,p.z-z)<.2&&Math.abs(p.y-from.y)<.6?p:null};
  const joined=p=>{const n=nav.nearest(p,1);return!!n&&seen.has(n.id)&&Math.hypot(n.x-p.x,n.z-p.z)<.8&&Math.abs(n.y-p.y)<.5};
  const walks=b=>{const got=new Map([['0,0',b.clone()]]),line=[[0,0]];while(line.length){const[i,j]=line.shift(),o=got.get(i+','+j);if(joined(o))return true;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+di)+','+(j+dj);if(got.has(k)||Math.max(Math.abs(i+di),Math.abs(j+dj))>80)continue;const p=stride(o,b.x+(i+di)*.5,b.z+(j+dj)*.5);if(p){got.set(k,p);line.push([i+di,j+dj])}}}return false};
  for(const s of town?.bases||[]){
   // both gates of the vehicle lane, on foot, from the street side; opened for the walk only
   const open=[...g.physics.parts].filter(([,p])=>p.on).map(([k])=>k);town.prepBase(g.physics,s);const moved=open.filter(k=>!g.physics.parts.get(k).on);
   let p=s.at(0,60);p.y=s.y+.05;const outside=joined(p);let z=60;while(z>20&&p){z-=.5;const t=s.at(0,z);p=stride(p,t.x,t.z);if(p&&z<52&&nav.nearest(p,1))push(p)}
   moved.forEach(k=>g.physics.setPart(k,true));log('into the yard of base '+s.id+' by its gates',outside&&!!p&&moved.length>=4,[outside,z,moved.length])}
  {const rail=g.city?.funicular?.locations;if(town?.cityMast){const low=rail?.[0],up=rail?.find(l=>/Upper/.test(l.label)),a=low&&V(low.x,world.groundAt(low.x,low.z),low.z),b=up&&nav.nearest(V(up.x,m.climbs.find(c=>c.bottom.y>290)?.bottom.y??0,up.z),4);log('the funicular joins the street to Mtatsminda',!!a&&joined(a)&&!!b,[a&&r1(a),b&&[b.x,b.y,b.z].map(v=>+v.toFixed(1))]);if(b)push(V(b.x,b.y,b.z))}}
  // every ladder: the foot can be walked to, and [E] with W takes a player to the top, where he stands
  freeze(true);
  for(const c of m.climbs){const n=nav.nearest(c.bottom,2),foot=n&&seen.has(n.id)?'net':walks(c.bottom)?'on foot':null,top=!!nav.nearest(c.top,2)||!!c.roofSite;
   P.teleport(c.bottom.clone());step(.5);P.yaw=Math.atan2(c.normal.x,c.normal.z);P.pitch=0;step(.1);const t=pr;input.tap('interact');step(.3);const on=P.mode;input.set('forward',true);for(let k=0;k<40&&P.mode==='climb';k+=.1)step(.1);input.clear();step(.6);
   log('climb '+r1(c.bottom),!!foot&&top&&on==='climb'&&P.mode==='walk'&&P.grounded&&P.pos.y>c.top.y-.6,[r1(c.top),foot,top,t,on,r1(P.pos)]);push(c.top)}
  begin();freeze(false);
  all('start, exit, generator',[['start',m.playerSpawn.pos],['exit',m.extraction.pos],['generator',m.generator.pos]]);all('soldiers',e.filter(x=>x.type!=='sniper').map(x=>[x.id,x.pos]));all('patrol points',e.flatMap(x=>x.patrol.map((p,i)=>[x.id+i,p])));all('reinforcements',m.reinforcementSpawns.map((r,i)=>['r'+i,r.pos]));
  {const t=e.find(x=>x.type==='sniper').pos,s=g.physics.raycast(t.clone().setY(t.y+.5),V(0,-1,0),1);log('sniper stands on the tower',!!s&&t.y>world.heightAt(t.x,t.z)+3.5,r1(t))}
  all('alarms',m.alarms.map(x=>[x.id,x.pos]));all('papers',m.intel.map(x=>[x.id,x.pos]));all('radios',m.radios.map(x=>[x.id,x.pos]));all('ammunition',m.ammoCrates.map((p,i)=>['ammo'+i,p]));all('bandages',m.medkits.map((p,i)=>['med'+i,p]));all('barrels',m.explosives.filter(x=>!/^depot-/.test(x.id)).map(x=>[x.id,x.pos]));
  // depot fuel is stacked, or a tank under a lorry: the net's nearest cell can be the top of the pile. A player needs ground beside it that he can walk to and see it from
  freeze(true);{const fuel=m.explosives.filter(x=>/^depot-/.test(x.id)),beside=x=>{let why='no ground he can reach within 2.5 m';
   // the depot's own solids are there only while he is near it
   P.teleport(x.pos.clone().setY(x.pos.y+2));step(.3);
   const close=nav.nodes.filter(n=>Math.hypot(n.x-x.pos.x,n.z-x.pos.z)<=2.5&&Math.abs(n.y-x.pos.y)<=1.3),net=close.filter(n=>seen.has(n.id));
   for(const n of net.length?net:close.filter(n=>walks(V(n.x,n.y,n.z)))){why='hidden from the ground beside it';const e=V(n.x,n.y+1.55,n.z),to=x.pos.clone().sub(e),l=to.length(),h=g.physics.raycast(e,to.normalize(),l);if(!h||h.distance>l-1)return null}return why},bad=fuel.map(x=>[x.id,r1(x.pos),beside(x)]).filter(b=>b[2]);if(fuel.length)log('depot fuel ('+fuel.length+')',!bad.length,bad.length?bad:undefined)}begin();freeze(false);
  const sp=P._.traps.spots,f=W.finds?.spots||{};all('supplies',Object.entries(sp).map(([k,s])=>[k,s.pos]));all('finds',Object.entries(f).map(([k,s])=>[k,s.pos]));log('two supplies, two finds',Object.keys(sp).length===2&&Object.keys(f).length===2&&Object.values(W.finds.left).every(n=>n===1),[Object.keys(sp),Object.keys(f),W.finds.left]);
  log('a paper for every note',m.intel.length===S.data.notes.length&&m.intel.every((p,i)=>p.id===S.data.notes[i].id),m.intel.map(p=>p.id));
  // no soldier, crate or barrel at a place of worship
  {const holy=world.geo.blds.filter(b=>/church|chapel|temple|synagogue|mosque|bell|monastery/i.test((b.cls||'')+' '+(b.name||''))||[1212,1224,1225,1238].includes(b.id)),d=(p,b)=>Math.min(...b.poly.map((a,i)=>{const c=b.poly[(i+1)%b.poly.length],x=c[0]-a[0],z=c[1]-a[1],t=Math.max(0,Math.min(1,((p.x-a[0])*x+(p.z-a[1])*z)/(x*x+z*z||1)));return Math.hypot(a[0]+x*t-p.x,a[1]+z*t-p.z)}));
   const near=[...e.flatMap(x=>[x.pos,...x.patrol].map(p=>[x.id,p])),...m.explosives.map(x=>[x.id,x.pos]),...m.radios.map(x=>[x.id,x.pos]),...m.alarms.map(x=>[x.id,x.pos]),['generator',m.generator.pos]].flatMap(([id,p])=>holy.filter(b=>d(p,b)<4).map(b=>[id,b.id]));log('nothing of war within 4 m of a place of worship',holy.length>=4&&!near.length,near)}
  // three ways to the generator that share little: blocked nodes may not be reused
  {const G=m.generator.pos,A=m.playerSpawn.pos,via=[['stairs and lanes',V(-449,0,-88)],['lower street',V(-380,0,-116)],['ridge',V(-376,0,5)]],W0=[];for(const[n,p]of via){p.y=world.groundAt(p.x,p.z);const a=nav.path(A,p,{maxNodes:200000}),b=nav.path(p,G,{maxNodes:200000});if(!a||!b){log('route '+n,false);continue}const L=[...a,...b];let len=0;for(let i=1;i<L.length;i++)len+=L[i].distanceTo(L[i-1]);W0.push(len);log('route '+n,len>40&&len<520,Math.round(len)+' m')}}
  // ---- the lights
  // The city has a clock (half a minute to the second) and a replay starts in the morning. By day a lamp adds little and the darkest lane is light, so all of this is looked at in the night the mission is written for.
  const sky=g.city?.weather,wait=sky?(25-sky.hour)%24:0;if(sky){sky.advance(wait);step(.2);log('night over the city',sky.daylight===0,[+sky.hour.toFixed(1),sky.daylight])}
  freeze(true);const pw=world.power;log('generator runs, three beams',pw.on&&pw.lamps.length===3);let best=null;for(let t=0;t<40&&!best;t+=.25){step(.25);for(const l of pw.lamps){const h=l.far,p=l.o.clone().addScaledVector(l.d,h-2.2),n=nav.nearest(p,3);if(n&&seen.has(n.id)&&Math.abs(n.y-p.y)<2.2){const v=V(n.x,n.y,n.z);if(pw.beamAt(v)){best={l,v};break}}}}
  log('a beam reaches walkable ground',!!best,best&&[best.l.id,r1(best.v)]);if(best){const sp=pw.lamps.map(l=>l.speed);pw.lamps.forEach(l=>l.speed=0);P.teleport(best.v.clone());P._.move.setCrouch(false);step(.5);const lit=P.visibility,k=P.lit;pw.cut(true);step(.4);pw.lamps.forEach((l,i)=>l.speed=sp[i]);log('in the beam one is easy to see, without it hard',k===1&&lit>=.85&&P.visibility<lit*.75,[k,lit?.toFixed?.(2),P.visibility?.toFixed?.(2)])}
  // Sample actual player lighting on the lower street. Calm guards should see across a moonlit lane, not through a dark one.
  {
   const {cap}=await import('../../ai/dark.js'),guard={type:'rifleman'},A={ctx:g,P},samples=[];
   for(let x=-460;x<-305;x+=8){
    const n=nav.nearest(V(x,world.groundAt(x,-120),-120),15);if(!n)continue;
    P.teleport(V(n.x,n.y,n.z));step(.35);
    samples.push([P.lit,cap(A,guard,false),cap(A,guard,true)]);
   }
   const dark=samples.find(([l])=>l===.04),moon=samples.find(([l])=>l===.2);
   log('outdoor shadow shortens sight, searching extends it',dark&&moon&&dark[1]>10&&dark[1]<moon[1]&&moon[1]<30&&dark[2]>moon[1],[dark,moon]);if(sky)sky.advance(24-wait);
  }
  log('cut lights light nothing',!pw.on&&pw.lamps.every(l=>l.s.intensity<1&&!l.bm.visible));begin();log('restart: they burn again',pw.on&&pw.lamps.every(l=>l.s.intensity>1));freeze(false);
  // ---- the mission with real input
  begin();freeze(true);log('first objective',S.phase==='roof'&&state('roof')==='active',S.objectives.map(o=>o.id));
  {const c=m.climbs.reduce((a,b)=>Math.hypot(a.top.x+377,a.top.z+70)<Math.hypot(b.top.x+377,b.top.z+70)?a:b);P.teleport(c.bottom.clone());step(.2);look(c.top,0);step(.2);const p=pr;input.tap('interact');step(.3);const was=P.mode;input.set('forward',true);for(let t=0;t<14&&P.mode!=='walk'||t<.5;t+=.2)step(.2);step(.6);input.clear();step(.5);log('up the ladder to the long roof',was==='climb'&&P.pos.y>47,[p,was,r1(P.pos)])}
  P.teleport(V(-383,48,-71));step(1.2);log('on the roof: look the post over',S.phase==='scout',S.phase);freeze(false);
  {const post=ai.enemies.filter(x=>['sniper','postHeavy','ridge','truck','backPath','captain'].includes(x.id));let n=0;input.tap('binoculars');step(.5);for(const at of[0,1,2].flatMap(()=>[[-388,-67],[-391,-72],[-380,-73.6],[-370,-70]])){if(S.phase!=='scout')break;P.teleport(V(at[0],48,at[1]));P._.move.setCrouch(false);step(.2);if(!P.binoculars){input.tap('binoculars');step(.4)}for(const x of post)if(x.alive&&!x.tagged){for(let k=0;k<8;k++){look(x.pos,1.3);step(.15);calm()}}}n=ai.enemies.filter(x=>x.tagged).length;if(P.binoculars){input.tap('binoculars');step(.4)}log('three can be tagged from up there',n>=3&&S.phase==='power',[n,S.phase,post.filter(x=>x.tagged).map(x=>x.id),g.stats.detected])}
  calm();freeze(true);if(S.phase==='scout')for(const x of ai.enemies.slice(0,3))P.tag(x);step(1);
  {const o=S.objectives.find(x=>x.id==='power');log('the generator is marked',o?.pos?.distanceTo(m.generator.pos)<3,o?.pos&&r1(o.pos));const t=hold(m.generator.pos);log('cut by hand',!pw.on&&S.phase==='radios'&&ev['power:cut']>=1,[t,S.phase])}
  P.teleport(m.playerSpawn.pos.clone());freeze(false);for(let i=0;i<30&&cp.memory?.why!=='power';i++){calm();step(.5)}freeze(true);const s1=cp.memory;log('checkpoint after the generator',s1?.mission==='stairs'&&s1.why==='power',s1?.why);
  m.radios.forEach((r,i)=>{const t=hold(r.pos,1.2);log('radio '+r.id,S.objectives.find(o=>o.id==='radios')&&(i<2?S.phase==='radios':S.phase==='out'),[t,S.phase])});
  for(const a of m.alarms){const t=hold(a.pos,2);log(a.id,!!ai.alarmDisabled(a.id),t)}for(const x of m.intel){near(x.pos);const t=pr;input.tap('interact');step(.2);log('paper '+x.id,S.collected.some(n=>n.id===x.id),t);if(g.state!=='playing')g.setState('playing')}
  m.ammoCrates.forEach((p,i)=>{near(p);const t=pr;input.tap('interact');step(.2);log('ammo'+i,P.lastInteract?.id==='ammo'+i,t)});m.medkits.forEach((p,i)=>{P.medkits=1;near(p);const t=pr;input.tap('interact');step(.2);log('medkit'+i,P.lastInteract?.id==='medkit'+i,t)});
  // over the roofs
  {const z=m.ziplines[0];P.teleport(V(z.from.x,z.from.y-2.4,z.from.z));step(.3);look(z.to,0);step(.2);const p=pr;input.tap('interact');step(.3);const was=P.mode;let low=9;for(let t=0;t<30&&P.mode==='zip';t+=.1){step(.1);const h=g.physics.raycast(P.pos.clone().setY(P.pos.y+.2),V(0,-1,0),20);if(t>1&&P.mode==='zip')low=Math.min(low,h?h.distance:9)}step(.8);log('the cable ends on the landing roof',was==='zip'&&P.pos.y>42&&P.pos.distanceTo(z.to)<9,[p,was,r1(P.pos),'lowest '+low.toFixed(1)])}
  P.teleport(m.extraction.pos.clone());step(1.4);log('out: the end',(g.state==='outro'||g.state==='complete')&&!S.objectives.some(o=>o.state==='active'),[g.state,S.objectives.map(o=>[o.id,o.state])]);for(let t=0;t<60&&g.state==='outro';t+=.5)step(.5);if(g.state==='outro')g.cine.skip?.();step(1);
  log('results',g.state==='complete'&&!!res.best('rebel','stairs')&&!res.best('rebel','baths')&&res.goal('harmless')&&res.goal('papers')&&res.goal('noAlarm'),[g.state,g.stats.rank]);log('checkpoint is gone',!cp.read('stairs'));freeze(false);
  // ---- load the checkpoint: the lights stay dark, the rest is as it was
  g.startMission('rebel',{from:JSON.parse(JSON.stringify(s1))});P.godMode=true;step(.5);log('checkpoint restores: dark, radios to fetch',!pw.on&&S.phase==='radios'&&own().length===14&&e.every(x=>own().some(y=>y.id===x.id))&&m.radios.length===3&&state('power')==='done',[pw.on,S.phase,own().length,ai.enemies.length]);
  freeze(true);hold(m.radios.find(r=>r.id==='school').pos,1.2);P.teleport(m.playerSpawn.pos.clone());freeze(false);for(let i=0;i<30&&cp.memory?.why!=='radio';i++){calm();step(.5)}{const s2=JSON.parse(JSON.stringify(cp.memory));begin();g.startMission('rebel',{from:s2});step(.4);const o=world.markers.radios.find(r=>r.id==='school');near(o.pos);log('a radio taken before saving stays taken',s2.why==='radio'&&!/radio/i.test(pr||''),[s2.why,pr])}
  // ---- an explosion does it too, and skips what is no longer needed
  begin();bus.emit('explosion',{pos:m.generator.pos.clone(),radius:6,by:'player'});step(1);log('a blast stops the generator and moves the mission on',!pw.on&&S.phase==='radios',S.phase);
  // ---- alarm
  begin();const n0=ai.enemies.length;ai.debug.raise(m.alarms[0],ai.enemies[0]);for(let t=0;t<50&&ai.enemies.length<=n0;t+=1)step(1);step(6);const more=ai.enemies.slice(n0);log('reinforcements arrive',more.length>=3,[n0,ai.enemies.length]);
  {const p0=more.map(x=>x.pos.clone());step(12);log('and get going',more.filter((x,i)=>x.pos.distanceTo(p0[i])>4).length>=Math.ceil(more.length*.6),more.map((x,i)=>+x.pos.distanceTo(p0[i]).toFixed(1)))}
  // ---- first guns of their kind come from the soldiers here
  begin();{const x=ai.enemies.find(x=>x.id==='yard'),y=ai.enemies.find(x=>x.id==='ridge');log('shotgun and submachine gun to be found',x.loot?.weapon==='shotgun'&&y.loot?.weapon==='smg');kill(x);step(3);const i=P._.loot.items[0];if(i){P.teleport(i.pos.clone().add(V(.6,.1,.3)));step(.2);look(i.pos,0);step(.3);const t=pr;input.set('interact',true);step(1);input.clear();step(.3);log('taken from him',W.owns('shotgun'),[t,W.slots.map(s=>s.id)])}else log('taken from him',false,'no loot')}
  // ---- walking a patrol for a while: nobody stuck
  begin();{const st=ai.enemies.map(x=>x.pos.clone());let far=st.map(()=>0);for(let t=0;t<45;t++){step(1);calm();ai.enemies.forEach((x,i)=>far[i]=Math.max(far[i],x.pos.distanceTo(st[i])))}const lazy=ai.enemies.filter((x,i)=>x.route.length>1&&far[i]<4).map(x=>x.id);log('patrols walk',!lazy.length,lazy);log('nobody fell',ai.enemies.every(x=>x.pos.y>world.heightAt(x.pos.x,x.pos.z)-1))}
 }catch(x){log('crashed',false,x.stack.slice(0,400))}
 finally{freeze(false);off?.();g.render=draw;g.ui.prompt=up;input.clear();for(const k of Object.keys(localStorage))if(!(k in kept))localStorage.removeItem(k);for(const k in kept)localStorage.setItem(k,kept[k]);res.reload();begin();P.godMode=false}
 out.push('errors '+g.errors.length);return out}
