// Checkpoints and stored results: change every kind of state, save, change more, die, restore, compare. Puts the player's own saved data back at the end.
export async function run(g){const{THREE,input,player:P,ai,weapons:W,story:S,bus}=g,cp=S.checkpoint,res=S.results,m=g.world.markers,out=[],draw=g.render,ut=g.ui.toast,us=g.ui.subtitle,au=ai.update,KEYS=[cp.key,res.key],kept=KEYS.map(k=>localStorage.getItem(k));g.render=()=>{};
 const step=s=>{for(let t=0;t<s-1e-6;t+=1/60)g.step(.008,1/60)},log=(n,ok,x)=>out.push((ok?'ok   ':'FAIL ')+n+(x===undefined?'':' '+JSON.stringify(x)));
 let toasts=[],lines=0,ev=[];g.ui.toast=(...a)=>{toasts.push(a[0]);return ut.apply(g.ui,a)};g.ui.subtitle=(...a)=>{lines++;return us.apply(g.ui,a)};const off=bus.on('*',t=>ev.push(t));
 const V=(x,y,z)=>new THREE.Vector3(x,y,z),dom=s=>[...document.querySelectorAll('.screens '+s)],press=t=>{const b=dom('button').find(b=>b.textContent.includes(t));b?.click();return!!b},shown=t=>dom('.screen').some(e=>e.textContent.includes(t));
 const freeze=on=>{ai.update=on?()=>{}:au},relax=()=>{ai.debug.joins.length=0;for(const e of ai.enemies)e.awareness=0};
 const home=()=>{const s=m.playerSpawn;P.teleport(s.pos.clone(),s.yaw);step(.1)};
 const near=(p,d=1.4)=>{let n=null,bd=9;for(let a=0;a<6.28;a+=.4){const q=g.nav.nearest(V(p.x+Math.cos(a)*d,p.y,p.z+Math.sin(a)*d),1);if(q){const l=Math.hypot(q.x-p.x,q.z-p.z);if(l>.6&&l<2&&Math.abs(l-d)<bd&&g.physics.lineOfSight(V(q.x,q.y+1.5,q.z),V(p.x,p.y+1,p.z))){bd=Math.abs(l-d);n=q}}}P.teleport(n?V(n.x,n.y+.05,n.z):p.clone());step(.1);const e=P.eye(),dx=p.x-e.x,dz=p.z-e.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(p.y+1-e.y,Math.hypot(dx,dz));step(.15)};
 const prop=(n,p)=>g.scene.children.find(o=>o.name===n&&o.position.distanceTo(p)<.1)?.visible;
 // comparable text of a snapshot: two decimals, no reason; the gun in hand takes a moment to draw and is checked after it; where they differ is reported
 const flatS=(o,k='',r={})=>{if(o&&typeof o==='object')for(const i in o)flatS(o[i],k+'.'+i,r);else if(k!=='.why')r[k]=typeof o==='number'?+o.toFixed(2):o;return r};
 const diff=(a,b)=>{const x=flatS(a),y=flatS(b);return[...new Set([...Object.keys(x),...Object.keys(y)])].filter(k=>!/^.(extra.)?weapons.current$/.test(k)).filter(k=>typeof x[k]==='number'&&typeof y[k]==='number'?Math.abs(x[k]-y[k])>.06:x[k]!==y[k]).map(k=>[k,x[k],y[k]]).slice(0,6)};
 const kill=(e,i={})=>ai.kill(e,{by:'player',weapon:'ak',part:'body',...i}),living=()=>ai.enemies.filter(e=>e.alive),alarms=()=>m.alarms.map(a=>ai.alarmDisabled(a.id)),use=(kind,id,pos)=>bus.emit('interact',{kind,id,pos});
 try{cp.clear();res.clear();g.startMission('partisan',{skipIntro:true});P.godMode=true;step(.5);const total=ai.enemies.length;freeze(true);
  // when it saves
  log('nothing saved at the start',!cp.memory&&!cp.read());for(const e of ai.enemies.slice(0,3))P.tag(e);step(2);log('saves after scouting',cp.memory?.why==='scout'&&S.phase==='descend'&&toasts.includes('Checkpoint saved'),cp.memory?.why);
  ai.alert='combat';use('cage',m.cages[0].id,m.cages[0].pos);step(3);log('waits during combat',cp.memory?.why==='scout'&&cp.pending==='captive');ai.alert='calm';step(2);log('saves once calm',cp.memory?.why==='captive'&&!cp.pending);
  // change everything
  const far=m.explosives.map(x=>({x,d:Math.min(...m.cages.map(c=>c.pos.distanceTo(x.pos)))})).sort((a,b)=>b.d-a.d)[0].x;W.explode(far.pos.clone().setY(far.pos.y+.4),2,10,'player');step(1.5);
  kill(living().find(e=>e.tagged));ai.takedown(living()[2]);living()[0].health-=5;ai.disableAlarm(m.alarms[0].id);
  for(const[k,p]of[['intel',m.intel[0].pos],['ammo',m.ammoCrates[0]],['medkit',m.medkits[0]]]){P.medkits=2;near(p);input.tap('interact');step(.2);log('took '+k,P.lastInteract?.kind===k,P.lastInteract?.kind)}
  W.slots.forEach((s,i)=>{s.mag=Math.max(0,s.magSize-1);s.reserve=5+i});W.give('launcher');P._.traps.restore({mines:2,left:{launcher:0}});W.select('ak');W.throwables.grenade=1;W.throwables.molotov=0;home();step(4);relax();P.health=60;P.medkits=3;P.rocks=2;P.yaw=1.1;P.pitch=-.2;relax();cp.request('test');step(2);
  const s1=cp.memory,n1=living().length;log('saved the lot',s1?.why==='test'&&s1.enemies.length===n1&&n1===total-2&&s1.barrels.includes(far.id)&&s1.used.length>=4&&s1.story.papers.length===1&&s1.story.freed.length===1&&s1.alarmsCut.length===1&&s1.difficulty==='partisan'&&s1.extra['player.traps']?.mines===2&&s1.extra.weapons?.found?.[0]?.id==='launcher',s1&&{why:s1.why,alive:n1,of:total,used:s1.used,barrels:s1.barrels});
  log('disk equals memory',JSON.stringify(cp.read())===JSON.stringify(s1));const frozen=JSON.stringify(s1);
  const check=(n,s=s1)=>{const d=diff(s,cp.snapshot());log(n+': state equal',d.length===0&&g.state==='playing'&&g.difficultyId===s.difficulty,d);
   log(n+': silent',!toasts.length&&!lines&&!ev.some(t=>/dialogue|objective|pickup|killed|tagged|alarm:|freed|cleared|intel/.test(t)),[toasts,lines,[...new Set(ev)]]);
   step(1.5);log(n+': weapon, props',W.current.id===s.weapons.current&&prop('medkit',m.medkits[0])===false&&prop('intel',m.intel[0].pos)===false&&prop('fuel',far.pos)===false&&prop('medkit',m.medkits[1]||m.medkits[0])===(m.medkits.length>1),[W.current.id,prop('medkit',m.medkits[0]),prop('intel',m.intel[0].pos),prop('fuel',far.pos)]);
   log(n+': garrison calm, no dead',ai.alert==='calm'&&ai.enemies.length===s.enemies.length&&ai.enemies.every(e=>e.alive&&/post|patrol/.test(e.state))&&m.enemySpawns.length===total,[ai.alert,ai.enemies.length]);
   log(n+': captive out',S.civilians.filter(c=>c.state==='safe').length===s.story.freed.length)};
  // change more, die, go back
  const more=()=>{freeze(true);kill(living()[0]);kill(living()[0],{part:'head'});ai.disableAlarm(m.alarms[1].id);use('cage',m.cages[1].id,m.cages[1].pos);W.slots[0].reserve=77;W.throwables.grenade=5;P.medkits=0;P._.traps.restore({mines:0});P.teleport(P.pos.clone().add(V(1,0,1)));step(.3)};
  more();log('state did change',diff(s1,cp.snapshot()).length>3);P.godMode=false;P.damage(999,{});P.godMode=true;step(2);log('death screen',g.state==='dead'&&shown('Last checkpoint')&&shown('Restart mission'));
  toasts=[];lines=0;ev=[];freeze(false);log('pressed',press('Last checkpoint'));check('after death');log('snapshot untouched',JSON.stringify(cp.memory)===frozen);
  // quit to the menu, continue
  g.reset();g.setState('menu');log('menu offers Continue',!cp.memory&&press('Continue')&&g.state==='playing');toasts=[];g.reset();g.setState('menu');toasts=[];lines=0;ev=[];press('Continue');check('continue');
  // alarm raised: reinforcements that are out, and those on their way
  {freeze(true);const A=ai.debug;A.raised=true;A.pending.push({t:A.t,count:3},{t:A.t+20,count:2});freeze(false);step(.1);const r=living().filter(e=>e.reinf).length,s=cp.snapshot();log('reinforcements are out',r===3&&s.waves.length===1&&s.raised,[r,s.waves]);g.startMission('partisan',{from:s});step(1);const L=living();
   log('reinforcements kept, calm',L.filter(e=>e.reinf).length===3&&L.length===s.enemies.length&&ai.alarmRaised&&ai.reinforcementsPending&&ai.alert==='calm',[L.length,ai.alert])}
  // bad data
  {const bad=(n,t)=>{localStorage.setItem(cp.key,t);g.reset();g.setState('menu');log('ignored: '+n,cp.read()===null&&!shown('Continue')&&shown('Start the mission'))},alt=f=>{const s=JSON.parse(frozen);f(s);return JSON.stringify(s)};
   bad('not JSON','{oops');bad('null','null');bad('old version',alt(s=>{s.v=0}));bad('missing part',alt(s=>{delete s.weapons}));bad('unknown soldier',alt(s=>{s.enemies[0].id='nobody'}));bad('bad number',alt(s=>{s.player.health='x'}));bad('off the map',alt(s=>{s.player.pos=[9999,0,0]}));
   g.startMission('rebel',{from:JSON.parse(alt(s=>{s.story=null})),skipIntro:true});step(.3);log('unusable save starts afresh',g.state==='playing'&&S.phase==='scout'&&ai.enemies.length===total&&!cp.memory)}
  // finish after a restore
  g.startMission('partisan',{from:JSON.parse(frozen)});P.godMode=true;step(1);for(let r=0;r<6&&living().length;r++){living().forEach(e=>kill(e));step(3)}relax();step(3);const s2=cp.memory;log('saved when cleared',s2?.why==='cleared'&&S.canRaiseFlag,s2?.why);
  g.startMission('partisan',{from:s2});step(1);log('restored when cleared',S.phase==='flag'&&S.canRaiseFlag&&g.audio.cleared===true&&!ai.enemies.length&&g.stats.kills===s2.stats.kills);
  near(m.flag.pos);input.set('interact',true);step(3.6);input.clear();step(.3);log('mission completes',g.state==='outro',g.state);const b=res.best('partisan');
  log('result stored',b?.rank===g.stats.rank&&b.time===g.stats.time&&b.ghost&&b.noAlarm&&!b.takedowns&&res.goal('partisan')&&res.goal('ghost')&&!res.goal('takedowns')&&!res.goal('everyone'),b);log('save cleared',!cp.memory&&!cp.read()&&localStorage.getItem(cp.key)===null);
  g.setState('complete');log('result screen',shown('New best rank')&&shown('New best')&&shown('The hard way')&&dom('.goals .new').length===g.stats.record.goals.length&&dom('.goals .got').length>1);const got=g.stats.record.goals.length;
  g.reset();g.setState('menu');g.ui.show('difficulty');log('mission screen',shown('Best rank '+b.rank)&&shown('Never detected')&&dom('.card .best').length===1&&dom('.goals .got').length===got);
  {res.reload();log('read back from disk',JSON.stringify(res.best('partisan'))===JSON.stringify(b));const w=res.record('partisan',{rank:'C',time:b.time+99,detected:3,alarms:1}),k=res.best('partisan');log('worse run changes nothing',!w.rank&&!w.time&&!w.goals.length&&JSON.stringify(k)===JSON.stringify(b));
   const u=res.record('partisan',{rank:'C',time:1,detected:1,alarms:1,takedownsOnly:true}),q=res.best('partisan');log('each best kept on its own',!u.rank&&u.time&&q.rank===b.rank&&q.time===1&&q.takedowns&&q.ghost&&u.goals.includes('takedowns'),u);log('no result for others',!res.best('rebel'));
   localStorage.setItem(res.key,'{"v":1,"best":{"rebel":{"rank":"Z","time":"x"}},"goals":7}');res.reload();log('bad results ignored',!res.best('rebel')&&!res.any);res.record('rebel',{rank:'B',time:900,detected:1,alarms:0});
   g.ui.show('settings');press('Clear saved progress');const first=res.any;press('Press again');log('clear asks, then clears',first&&!res.any&&!cp.read()&&localStorage.getItem(res.key)===null&&!shown('Clear saved progress'))}
  // a plain start is clean
  g.startMission('rebel',{skipIntro:true});step(.5);log('clean start',ai.enemies.length===total&&living().length===total&&!alarms().some(Boolean)&&!P._.interact.used.size&&!W.ball.gone.size&&!cp.memory&&!cp.read()&&S.phase==='scout'&&!g.stats.kills&&S.collected.length===0&&P.health===100&&P.medkits===2&&!W.owns('launcher')&&prop('medkit',m.medkits[0])&&prop('fuel',far.pos)&&S.civilians.every(c=>c.state==='held'));
 }catch(e){log('crashed',false,e.stack.slice(0,250))}
 finally{off();ai.update=au;g.render=draw;g.ui.toast=ut;g.ui.subtitle=us;KEYS.forEach((k,i)=>kept[i]===null?localStorage.removeItem(k):localStorage.setItem(k,kept[i]));res.reload()}
 log('stored data put back',KEYS.every((k,i)=>localStorage.getItem(k)===kept[i]));out.push('errors '+g.errors.length);return out}
