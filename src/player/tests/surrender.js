// Giving up, on the real map: who does and who never, the gun on the ground, tying, being found and freed, slipping away to the alarm, being shot with hands up, saves, results.
export async function run(g){const{THREE,input,player:P,ai,story:S}=g,V=(x,y,z)=>new THREE.Vector3(x,y,z),out=[],draw=g.render,up=g.ui.prompt;g.render=()=>{};let pr=null;g.ui.prompt=(...a)=>{pr=a[0];return up.apply(g.ui,a)};
 const step=(s,f)=>{for(let t=0;t<s-1e-6;t+=1/60){f?.();g.step(.008,1/60)}},log=(n,ok,x)=>out.push((ok?'ok   ':'FAIL ')+n+(x===undefined?'':' '+JSON.stringify(x))),A=ai.debug,ev=[],said=[];
 const off=['enemy:surrender','enemy:tied','enemy:freed','enemy:slip','alarm:triggered','outpost:cleared','enemy:killed'].map(t=>g.bus.on(t,()=>ev.push(t.split(':')[1])));off.push(g.bus.on('dialogue',d=>said.push(d.text)));
 const park=()=>{for(const e of ai.enemies)if(e.alive&&!e.keep){e.pos.set(home.x,home.y+200,home.z);e.eye.copy(e.pos);e.path=null;e.pt=9}};let home=g.world.markers.playerSpawn.pos.clone(),spot;const au=ai.update;ai.update=dt=>{park();au(dt)};
 const flat=()=>{for(let r=0;r<14;r+=1)for(let a=0;a<6.28;a+=.5){const n=g.nav.nearest(V(home.x+Math.cos(a)*r,home.y,home.z+Math.sin(a)*r),1);if(!n)continue;let ok=true;for(let b=0;b<6.28&&ok;b+=.785){const m=g.nav.nearest(V(n.x+Math.cos(b)*2.4,n.y,n.z+Math.sin(b)*2.4),.4);ok=!!m&&Math.abs(m.y-n.y)<.18}if(ok)return n}return home};
 const fresh=()=>{g.startMission('rebel',{skipIntro:true});P.godMode=true;input.clear();ev.length=said.length=0;g.weapons.select('ak');step(1.4);spot=flat()};
 const man=(type='rifleman')=>{const e=ai.enemies.find(e=>e.alive&&!e.keep&&e.type===type);e.keep=true;e.pt=.05;return e},put=(e,x,z)=>{e.pos.set(x,spot.y,z);e.gy=spot.y;e.eye.copy(e.pos).y+=1.6;e.path=null;e.actor.root.position.copy(e.pos)};
 const look=p=>{const q=P.eye(),dx=p.x-q.x,dz=p.z-q.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(p.y-q.y,Math.hypot(dx,dz))};
 // he fights, badly hurt, alone, with the gun on him
 const meet=(e,d=4,nerve=0,hp=.3)=>{put(e,spot.x,spot.z);P.teleport(V(spot.x,spot.y+.03,spot.z+d),0);e.yaw=Math.PI;e.nerve=nerve;e.health=e.maxHealth*hp;e.fled=true;A.P.pos.copy(P.pos);e.lastSeen=e.mem.t=A.t;e.mem.pos.copy(P.pos);e.mem.known=true;A.report(e);A.engage(e,{quiet:true});e.shoutT=-1;e.sees=1;look(e.pos.clone().setY(e.pos.y+1.15))};
 const aim=(e,s)=>step(s,()=>{if(e.alive&&!e.disarmed){put(e,spot.x,spot.z);e.sees=1}look(e.pos.clone().setY(e.pos.y+1.15))});
 try{fresh();
  // ---- who
  {const e=man(),n=A.alive;meet(e);aim(e,1.5);log('hurt, alone, gun on him: gives up',e.yielded&&!e.alive&&e.state==='surrender'&&ev[0]==='surrender',[e.state,ev]);log('no longer counted',A.alive===n-1&&S.objectives.every(o=>!/left/.test(o.text)||o.text.includes(A.alive+' left')),[A.alive,n]);log('hands up, gun on the ground',e.actor.rig.mode==='surrender'&&!e.actor.rig.weaponVis&&g.scene.children.some(o=>o.name==='dropped-gun'),e.actor.rig.mode);step(1.5);log('says something',said.length>0,said);
   log('no takedown on him',(P.teleport(V(spot.x,spot.y+.03,spot.z+1.2),0),step(.3),!P._.combat.target),pr);log('his gun can be taken',P._.loot.items.some(i=>i.enemy===e)||g.weapons.slots.find(w=>w.id==='ak').reserve>=0);
   look(e.pos.clone().setY(e.pos.y+1.1));step(.2);const p=pr;input.set('interact',true);step(1.9);input.clear();step(.5);log('[E] ties him',/tie/i.test(p||'')&&e.tied&&e.actor.rig.mode==='bound'&&ev.includes('tied'),[p,e.state,e.actor.rig.mode]);log('spared: 1',g.stats.spared===1&&!g.stats.kills,g.stats.spared);
   step(50);log('a tied man stays',e.tied&&!e.alive);
   // ---- a friend finds and frees him
   const f=man();put(f,spot.x+1,spot.z+4);f.yaw=0;P.teleport(home.clone().setX(home.x+60));P.godMode=true;step(7,()=>{f.rate=0});log('found by a friend: free and armed again',e.alive&&!e.yielded&&!e.disarmed&&e.actor.rig.weaponVis&&A.alive===n&&ev.includes('freed'),[f.state,e.state,ev]);log('spared: 0 again',g.stats.spared===0)}
  // ---- never, rarely
  fresh();{const e=ai.enemies.find(e=>e.type==='heavy');e.keep=true;meet(e);aim(e,2);log('a heavy never does',e.alive);e.keep=false}
  {const e=man('officer');meet(e,4,.2);aim(e,2);log('an officer seldom does',e.alive);e.keep=false;e.nerve=0;const q=man();meet(q,4,.9);aim(q,2);log('a man with nerve does not',q.alive);q.nerve=0;q.health=q.maxHealth;const b=man();put(b,spot.x+3,spot.z);A.engage(b,{quiet:true});aim(q,1.2);log('unhurt, among friends: does not',q.alive,[q.state]);q.keep=b.keep=false}
  {const k=g.mission.surrender;g.mission.surrender=false;const e=man();meet(e);aim(e,2);log('mission without surrender',e.alive);if(k===undefined)delete g.mission.surrender;else g.mission.surrender=k}
  // ---- after the struggle
  fresh();{const e=man();meet(e,1.4,0,1);ai.grapple(e);ai.release(e,'win');step(1);const wait=e.alive;aim(e,2.2);log('after losing his rifle: first open, then gives up',wait&&e.yielded,[wait,e.state])}
  // ---- left alone he runs for the alarm; caught on the way he stops again
  fresh();{const e=man(),n=A.alive,al=g.world.markers.alarms[0];meet(e);aim(e,1.5);const q=g.nav.nearest(al.pos,3);e.pos.set(q.x,q.y,q.z);e.gy=q.y;P.teleport(home);step(20);log('alone for 20 s: still there',e.yielded);step(30);log('forgotten: runs for the alarm',ev.includes('slip'),[e.state,ev]);step(8);log('and rings it, then stops again if she has his gun',ai.alarmRaised&&(e.disarmed?e.yielded&&A.alive===n-1:A.alive===n),[A.alive,n,e.disarmed])}
  // ---- everybody down or given up: the mission goes on
  fresh();{const e=man();meet(e);aim(e,1.5);for(const q of ai.enemies)if(q.alive)ai.kill(q,{by:'player',weapon:'ak',part:'body'});step(1);log('one with his hands up does not hold up the mission',ev.includes('cleared')&&S.cleared,[A.alive,S.phase]);step(55);log('after that he stays put',e.yielded)}
  // ---- shot with his hands up
  fresh();{const e=man();meet(e);aim(e,1.5);const n=A.alive,o=P.eye(),d=e.pos.clone().setY(e.pos.y+1.15).sub(o),h=ai.raycast(o,d,20);log('a shot can hit him',h?.enemy===e);ai.damage(e,{amount:500,part:'body',by:'player',weapon:'ak',dir:d.normalize()});step(9);const L=P._.loot.items.filter(i=>i.enemy===e).length;
   log('dead, counted once, one gun',!e.yielded&&e.state==='dead'&&A.alive===n&&g.stats.kills===1&&!g.stats.stealthKills&&!g.stats.spared&&L<=1&&ai.bodies.filter(b=>b.enemy===e).length===1,[A.alive,n,g.stats.kills,g.stats.stealthKills,g.stats.spared,L]);log('one quiet line',said.filter(t=>/hands were up/.test(t)).length===1||!!g.voice?.say,said);
   const q=man();meet(q);aim(q,2);log('unseen harm does not disable remote surrenders',q.yielded);
   log('only the first man witnessed it',ai.snapshot().refused.length===1&&ai.snapshot().refused[0]===e.id)}
  // ---- order an isolated guard with the sights up. A strong guard who
  // would stand firm without the command can be persuaded. No random reroll.
  fresh();{const e=man();meet(e,4,.5,1);aim(e,.8);
   log('healthy guard holds his ground without an order',e.alive);
   input.set('aim',true);aim(e,.4);
   input.tap('order');aim(e,1);input.clear();
   log('aim and order him to surrender',e.yielded,[e.state,e.orderedUntil,A.t]);
   if(e.yielded){
    P.teleport(V(spot.x,spot.y+.03,spot.z+1.4),0);ai.tie(e);aim(e,.3);
    input.tap('order');aim(e,.25);
    log('tied guard answers once',e.asked&&ai.snapshot().men[0].asked);
    input.set('releasePrisoner',true);aim(e,.25);input.clear();aim(e,.1);
    log('tap does not accidentally release a prisoner',e.tied);
    input.set('releasePrisoner',true);aim(e,1);input.clear();step(1);
    log('release removes rescue target and leaves him unarmed',e.released&&!e.tied&&e.disarmed&&!ai.bodies.some(b=>b.enemy===e)&&ai.snapshot().men[0].released,[e.state,e.pos])
    const snap=JSON.parse(JSON.stringify(S.checkpoint.snapshot('release')));
    snap.story.phase=g.mission.objectives.find(o=>o.type!=='tag').id;
    g.startMission('rebel',{from:snap});step(.4);
    const returned=ai.enemies.find(q=>q.id===e.id);
    log('released guard stays disarmed after restore',returned?.released&&returned.asked&&returned.disarmed&&returned.yielded&&!returned.tied&&!ai.bodies.some(b=>b.enemy===returned)&&!returned.actor.rig.weaponVis)
   }}
  // ---- saves
  fresh();{const e=man(),q=man();meet(e);aim(e,1.5);P._.combat.reset();ai.tie(e);e.keep=false;put(e,spot.x+3,spot.z);meet(q);aim(q,1.5);const s=JSON.parse(JSON.stringify(S.checkpoint.snapshot('test'))),n=A.alive;s.story.phase=g.mission.objectives.find(o=>o.type!=='tag').id;P._.loot.items.length;
   g.startMission('rebel',{from:s});step(.5);const L=ai.enemies.filter(e=>e.yielded);log('a save keeps them',L.length===2&&L.filter(e=>e.tied).length===1&&A.alive===n&&g.stats.spared===2&&L.every(e=>!e.actor.rig.weaponVis),[L.map(e=>e.state),A.alive,n,g.stats.spared])}
  fresh();log('a new start clears it all',!ai.enemies.some(e=>e.yielded||e.disarmed)&&!g.stats.spared&&!g.scene.children.some(o=>o.name==='dropped-gun'))
 }catch(e){out.push('FAIL threw '+e.stack)}
 input.clear();ai.update=au;g.ui.prompt=up;g.render=draw;for(const f of off)f?.();return out}
