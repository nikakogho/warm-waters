// Mission "Lamp Nine" on the Vera Park map: placements, the call, every step from the bushes to the last shot, checkpoints and restart. The bunker's own mechanics are tested by tools/bunker.mjs.
export async function run(g){const{THREE,input,player:P,ai,story:S,world,bus,nav}=g,m=world.markers,cp=S.checkpoint,res=S.results,out=[],said=[],draw=g.render,kept={...localStorage},ac=g.audio.mixer?.ac,off=[bus.on('dialogue',d=>said.push(d.text)),bus.on('mission:failed',d=>said.push('failed:'+d.reason))];g.render=()=>{};
 const V=(x,z,y=0)=>new THREE.Vector3(x,y,z),step=s=>{for(let t=0;t<s-1e-6;t+=1/60)g.step(.008,1/60)},log=(n,ok,x)=>out.push((ok?'ok   ':'FAIL ')+n+(x===undefined?'':' '+JSON.stringify(x))),r1=p=>p.toArray().map(v=>+v.toFixed(1)).join(),SH=world.shelter,D=world.bunker.doors,X=()=>S.script.state,obj=id=>S.objectives.find(o=>o.id===id)?.state;
 let pr=null;const up=g.ui.prompt,ua=g.ui.ask,asks=[];g.ui.prompt=(...a)=>{pr=a[0];return up?.apply(g.ui,a)};g.ui.ask=t=>{if(t)asks.push(t);return ua?.call(g.ui,t)};
 const begin=()=>{g.startMission('rebel',{skipIntro:true,mission:'vera'});P.godMode=true;step(.3)},calm=()=>{ai.debug.joins.length=0;for(const e of ai.enemies)e.awareness=0};
 const look=(p,dy=1)=>{const e=P.eye(),dx=p.x-e.x,dz=p.z-e.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(p.y+dy-e.y,Math.hypot(dx,dz))},go=(x,z,y=0)=>{P.teleport(V(x,z,y+.05));step(.2)};
 const use=(p,dy=1,s=.2)=>{look(p,dy);step(.2);const t=pr;input.set('interact',true);step(s);input.clear();step(.2);return t},au=ai.update,freeze=on=>{ai.update=on?()=>{}:au},until=(f,s)=>{for(let t=0;t<s&&!f();t+=.25)step(.25);return!!f()},save=(why)=>{freeze(false);const r=until(()=>{calm();return cp.memory?.why===why},25);freeze(true);return r};
 try{if(ac?.state==='running')await ac.suspend();cp.clear(true);res.clear(true);begin();
  log('mission and map',g.mission.id==='vera'&&world.map==='vera'&&g.state==='playing',[g.mission.id,world.map]);
  // ---- the ground
  const seen=new Set(),q=[],push=p=>{const n=nav.nearest(p,3);if(!n)return;if(!seen.has(n.id)){seen.add(n.id);q.push(n)}while(q.length)for(const[k]of q.pop().nb)if(!seen.has(k.id)){seen.add(k.id);q.push(k)}};push(m.playerSpawn.pos);const top=seen.size;push(V(-30,19));
  const stands=p=>{const n=nav.nearest(p,2);return!n||!seen.has(n.id)?'not reachable':Math.hypot(n.x-p.x,n.z-p.z)>1.2||Math.abs(n.y-p.y)>1.3?'off the net '+[n.x,n.y,n.z].map(v=>v.toFixed(1)):null},all=(name,list)=>{const bad=list.map(([id,p])=>[id,r1(p),stands(p)]).filter(b=>b[2]);log(name+' ('+list.length+')',!bad.length,bad.length?bad:undefined)},e=m.enemySpawns;
  log('the park hangs together',top>15000,[top,nav.nodes.length]);all('soldiers',e.map(x=>[x.id,x.pos]));all('patrols',e.flatMap(x=>(x.patrol||[]).map((p,i)=>[x.id+i,p])));all('reinforcements',m.reinforcementSpawns.map((r,i)=>['r'+i,r.pos]));all('alarms',m.alarms.map(x=>[x.id,x.pos]));all('papers',m.intel.map(x=>[x.id,x.pos]));all('ammunition',m.ammoCrates.map((p,i)=>['ammo'+i,p]));all('bandages',m.medkits.map((p,i)=>['med'+i,p]));all('start, exit',[['start',m.playerSpawn.pos],['exit',m.extraction.pos]]);
  log('a paper for every note',m.intel.length===S.data.notes.length&&m.intel.every((p,i)=>p.id===S.data.notes[i].id));log('nineteen soldiers',e.length===19,e.length);log('bunker alarms, its own way in for help, its cover',['alarmHut','alarmDuty','alarmControl'].every(id=>m.alarms.some(a=>a.id===id))&&m.reinforcementSpawns.filter(r=>r.pos.y<12).length===2&&SH.api.data.cover.length>0&&SH.api.data.cover.every(c=>m.cover.includes(c)),[m.alarms.map(a=>a.id),m.reinforcementSpawns.length,SH.api.data.cover.length]);
  {const holy=world.geo.blds.filter(b=>/church|chapel|temple|monastery/i.test((b.cls||'')+' '+(b.name||''))),near=e.flatMap(x=>holy.filter(b=>Math.hypot(b.c[0]-x.pos.x,b.c[1]-x.pos.z)<22).map(b=>[x.id,b.id]));log('no soldier near a church',!near.length,near)}
  {
   const lamp=V(-17.4,19.1),gallery=V(-44,19.1),light=SH.light;
   const exterior=world.lightAt(m.playerSpawn.pos),lit=world.lightAt(lamp),shadow=world.lightAt(gallery);
   light.power(false,true);const outage=world.lightAt(lamp);light.power(true,true);
   log('park, working lamp, broken circuit, blackout and restoration',exterior<0&&lit>.55&&shadow<.05&&outage<.05&&world.lightAt(lamp)===lit,[exterior,lit,shadow,outage]);
  }
  // ---- start undisturbed; the call, answered by the key, and by itself
  {const e0=g.stats.detected;step(20);log('nobody sees the bushes',ai.alert==='calm'&&!g.stats.detected,[ai.alert,e0]);log('she called, twelve seconds later it is quiet',said.includes('...Tako.')&&said.includes('Have you eaten?')&&X().radio==='off',said)}
  begin();freeze(true);said.length=0;step(2);log('the key is offered',X().radio==='call'&&/\[N\]/.test(asks.at(-1)||''),asks.at(-1));input.tap('radio');step(.2);log('switched off at once',X().radio==='off');step(8);log('and she stays silent',!said.includes('Have you eaten?'),said);input.tap('radio');step(1.5);log('afterwards only static',X().radio==='off'&&said.length<=1);
  log('first note',S.phase==='in'&&obj('in')==='active'&&S.objectives.find(o=>o.id==='in').text==='In behind the bar.');
  go(16,24,world.heightAt(16,24));step(1);log('checkpoint by the bar',save('bar'),cp.memory?.why);
  go(4.75,19.75,24.8);P._.move.setCrouch(true);step(.3);{const t=use(SH.api.data.hatch.lock,-.05,2.8);log('the lock breaks',!D.get('hatch').locked,t)}P._.move.setCrouch(false);
  // ---- below
  // On the shaft landing the GI sampler must already reference the tall shaft, before entering the flat tunnel.
  {const {uniforms}=await import('../../cine/gi.js');go(2.2,19.3,12);
   log('shaft light volume is bound underground',world.under()===1&&uniforms.cineVol.value?.isData3DTexture&&uniforms.cineVolDim.value.y>50);
  }
  go(2.8,19.4);step(1.2);log('down the ladder: find a map',S.phase==='map'&&obj('in')==='done',S.phase);log('no plan, no map',!SH.mapped);log('checkpoint at the foot',save('ladder'),cp.memory?.why);const s0=JSON.parse(JSON.stringify(cp.memory));
  said.length=0;go(-5.4,18.8);{const t=use(V(-5.4,20.1),1.1);step(6);log('the plan: you are here',SH.mapped&&S.phase==='him'&&said.includes('You are here.')&&said.includes('Apparently.'),[t,said])}
  said.length=0;go(-38,19.1);look(V(-27,19));step(13);log('do not smoke in there',["Don't smoke in there.",'Why?',"Just don't."].every(t=>said.includes(t)),said);
  go(-19.2,56);log('the desk waits for him',(look(V(-19.2,57.3),.9),step(.2),/First him/.test(pr||'')),pr);
  // the cell
  go(-53.5,49.2);{const t=use(V(-53.5,50.35),1,1.2);log('bolt of the cell',!D.get('d16').locked,t)}said.length=0;go(-54.6,51.4);{const t=use(V(-54.6,50.5),1.38);log('the recipe',X().garlic,t)}
  step(50);log('Gia tells it',['You\'re late.','When?','What woman?','He said she\'d be cross about the garlic.'].every(t=>said.includes(t))&&S.phase==='tape'&&obj('him')==='done',[S.phase,said]);
  {ai.enemies.filter(x=>x.pos.y<12&&x.pos.distanceTo(V(-53,53))<12).forEach(x=>ai.kill(x,{by:'player'}));step(1);const p0=S.script.people.gia.pos.clone();go(-67.9,26);step(30);const c=S.script.people.gia;log('and leaves by himself',!c||c.pos.distanceTo(p0)>5,c?r1(c.pos):'gone')}
  freeze(false);ai.enemies.filter(x=>x.pos.y<12).forEach(x=>ai.kill(x,{by:'player'}));until(()=>{calm();return ai.alert==='calm'},40);freeze(true);
  // Lomov
  go(-67.9,48);look(V(-67.9,63.1));step(.3);const L=S.script.people.lom;log('a soldier comes to the corner',!!L,[ai.alert,r1(P.pos),X().lomov,ai.enemies.filter(x=>x.alive&&x.pos.y<12).map(x=>x.id)]);if(L){step(7);const c=r1(L.pos);step(14);log('looks, and goes back',!S.script.people.lom,[c]);log('nobody is hurt by it',g.state==='playing')}
  // the listener
  said.length=0;log('the room is locked',D.get('d11').locked&&D.get('d10').locked);go(-17.5,61.3);look(S.script.people.vet.pos,1.2);step(5);log('he only recorded',said.includes('I only recorded.'),said);{const p=S.script.people.vet.pos;go(p.x+1.1,p.z+.3);const t=use(p,1);log('the key',X().key&&!D.get('d10').locked,t)}
  log('checkpoint before the tape is loaded',save('him')||cp.memory?.why==='half',cp.memory?.why);
  // ---- the tape
  go(-19.2,56.1);said.length=0;{look(V(-19.2,57.3),.95);step(.2);const t=pr;input.set('interact',true);step(1.8);input.clear();await SH.cast.decode();await new Promise(r=>setTimeout(r,60));step(.5);log('it plays, the doors are shut',SH.cast.playing&&S.phase==='anthem'&&D.get('d10').locked&&D.get('d11').sealed&&!D.get('d11').open,[t,S.phase,SH.cast.duration])}
  log('saved just before the first note',cp.memory?.why==='tape');const s1=JSON.parse(JSON.stringify(cp.memory)),shots=new Set;for(let t=0;t<95&&SH.cast.playing;t+=.25){step(.25);if(g.cine.director.playing)shots.add(g.cine.director.shot)}
  log('the whole recording, all thirteen lines',!SH.cast.playing&&said.filter(t=>t!=='').length>=13&&said[0]==='What is that?'&&said.includes("It's beautiful."),said.length);log('three looks at the city',shots.size===3&&!g.cine.director.playing&&input.enabled,[...shots]);log('Tako says nothing',!said.some(t=>/^Garlic|You are here|Apparently/.test(t)));
  asks.length=0;step(1.5);log('two seconds of nothing',X().end===2);{const n=g.scene.getObjectByName('nine').material,b=[];let on=0,t=0;for(let i=0;i<300;i++){step(1/60);const k=n.emissiveIntensity>0?1:0;if(k!==on){if(on)b.push(+t.toFixed(1));on=k;t=0}t+=1/60}log('three short, one long',b.length===4&&b.slice(0,3).every(x=>x<.3)&&b[3]>.9,b)}log('lamp nine, then the radio',X().end===3&&asks.length===1,asks);input.tap('radio');step(7);log('a kitchen, nobody speaks',X().end===4&&asks.length===2,asks);input.tap('radio');step(2.4);
  log('done',g.state==='outro',[g.state,S.objectives.map(o=>[o.id,o.state])]);for(let t=0;t<40&&g.state==='outro';t+=.5)step(.5);log('results',g.state==='complete'&&!!res.best('rebel','vera')&&!cp.read('vera'),[g.state,g.stats.rank]);
  // ---- again, and from the saves
  begin();log('restart: all as at first',S.phase==='in'&&X().radio==='wait'&&!SH.mapped&&D.get('hatch').locked&&D.get('d10').locked&&D.get('d16').locked&&S.civilians.length===2&&ai.enemies.length===19&&!X().end,[S.phase,S.civilians.length]);
  g.startMission('rebel',{from:JSON.parse(JSON.stringify(s0))});P.godMode=true;step(.5);log('from the foot of the ladder',S.phase==='map'&&!D.get('hatch').locked&&!SH.mapped&&P.pos.y<1&&X().radio==='off',[S.phase,r1(P.pos)]);
  g.startMission('rebel',{from:JSON.parse(JSON.stringify(s1))});P.godMode=true;freeze(true);step(.5);log('from before the first note',S.phase==='tape'&&X().key&&!D.get('d11').locked&&!S.script.people.gia&&SH.mapped,[S.phase,X().gia]);{go(-19.2,56.1);look(V(-19.2,57.3),.95);step(.2);input.set('interact',true);step(1.8);input.clear();await new Promise(r=>setTimeout(r,60));step(1);log('and it plays again',SH.cast.playing&&S.phase==='anthem')}
  // ---- the two are not targets; power
  begin();freeze(true);go(-17.5,61.6);const v=S.script.people.vet;said.length=0;S.hurtCivilian();step(.1);log('hurting him ends the mission',g.state==='dead'&&said.includes('failed:civilian'),[g.state,!!v]);
  begin();freeze(false);const n0=ai.enemies.length;ai.debug.raise(m.alarms[0],ai.enemies[0]);until(()=>ai.enemies.length>n0,50);step(5);log('reinforcements arrive',ai.enemies.length>=n0+3,[n0,ai.enemies.length]);
  begin();{const st=ai.enemies.map(x=>x.pos.clone()),far=st.map(()=>0);for(let t=0;t<60;t++){step(1);calm();ai.enemies.forEach((x,i)=>far[i]=Math.max(far[i],x.pos.distanceTo(st[i])))}const walk=['walk1','walk2','yellow','engineer','fountain1'].map(id=>[id,+far[ai.enemies.findIndex(x=>x.id===id)].toFixed(0)]);log('rounds are walked',walk.every(w=>w[1]>4),walk)}
 }catch(x){log('crashed',false,x.stack.slice(0,500))}
 finally{freeze(false);for(const f of off)f?.();g.render=draw;g.ui.prompt=up;g.ui.ask=ua;input.clear();for(const k of Object.keys(localStorage))if(!(k in kept))localStorage.removeItem(k);for(const k in kept)localStorage.setItem(k,kept[k]);res.reload();begin();P.godMode=false;ac?.resume?.()}
 return out}
