// City crossing probe. Start a fresh campaign, stage once beside the scout,
// then use the actual player actions to drive west and walk back east.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import {writeFileSync} from 'node:fs';
const {app,p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'city',args:['--mute-audio','--ww-hidden']});
try{
 p.on('pageerror',e=>console.error(e.message));
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 if(process.argv.includes('--map')){
  const toggle=()=>p.evaluate(()=>{const g=window.__game;g.input.tap('map');g.step(.25)});
  await toggle();
  const pane=p.locator('.campaign-map.on .street-index:not(.map-note)');
  await pane.waitFor({timeout:5000});
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  const pinned=await p.evaluate(()=>window.__game.city.pin);
  assert.ok(pinned?.label);
  const route=await p.evaluate(()=>window.__game.city.footpath?.length);
  console.log('Walking route points',route);
  assert.ok(route>1,'No walking route from spawn to service');
  assert.equal(await pane.locator('.chosen span').innerText(),pinned.label);
  const refresh=()=>p.evaluate(()=>window.__game.step(.12));
  const capture=async name=>{
   await refresh();await p.waitForTimeout(250);
   const b64=await app.evaluate(async({BrowserWindow})=>{
    const wc=BrowserWindow.getAllWindows()[0].webContents;
    return Promise.race([wc.capturePage(undefined,{stayHidden:true,stayAwake:true}).then(img=>img.isEmpty()?null:img.toJPEG(92).toString('base64')),new Promise(r=>setTimeout(()=>r(null),3000))])
   });
   const jpg=b64||await p.locator('.campaign-map canvas').first().evaluate(c=>c.toDataURL('image/jpeg',.92).split(',')[1]);
   writeFileSync('shots/milestones/'+name+'.jpg',Buffer.from(jpg,'base64'));
   console.log('Captured',name,b64?'window':'map canvas')
  };
  await capture('directory');
  await p.keyboard.press('k');await capture('zoom');
  await p.keyboard.press('j');await refresh();
  await p.waitForFunction(()=>{window.__game.step(.1);return document.querySelector('.campaign-map').dataset.painted==='true'},null,{timeout:15000,polling:150});
  await capture('geography');
  await p.keyboard.press('ArrowDown');await capture('landmark');
  assert.match(await p.locator('.map-note').innerText(),/Vera Park/i);
  await p.keyboard.press('k');
  await p.keyboard.press('j');await refresh();
  await p.keyboard.press('Backspace');
  assert.equal(await p.evaluate(()=>window.__game.city.pin),null);
  await toggle();
  console.log('Map pin and clear passed',pinned)
 }
 const result=await p.evaluate(async({assist,walkOnly,spawn,north,render})=>{
  const g=window.__game,{player:P,input:I,vehicles:V,world:W}=g;
  if(!W.MAP?.city||!P.isReal||!g.ai.isReal||!V)throw Error('Expected campaign with player, guards and vehicles '+g.errors);
  const {controls}=await import('/src/player/tests/ghost.js'),{look,walk,wait}=controls(g);
  const k=V.cars.find(c=>c.id==='baths-scout'),road=[...g.cityRoute];
  // Follow the west ramp out of Betlemi. Round the tight turns a little
  // early rather than asking the keyboard driver for a zero-radius turn.
  if(north)road.push(
   [-372.2,-142.2],[-388.6,-156.4],[-399.2,-172.4],[-405,-180],
   [-405,-225],[-403,-230],[-398,-232],[-307,-232],[-302,-234],
   [-300,-239],[-300,-264],[-288,-277],[-288,-295],[-299.5,-308],[-299.5,-514]
  );
  if(!k||!road?.length)throw Error('No scout or cityRoute');
  const xy=p=>p.toArray().map(a=>+a.toFixed(2)),report={assist,walkOnly,spawn,north,errors:g.errors};
  const body=k.body,dt=1/30,tick=()=>g.step(dt/2,dt);
  const original=g.render;
  const resident=W.stream?.stats;
  let peakCells=0,peakPending=0;
  const sample=()=>{
   if(!resident)return;
   peakCells=Math.max(peakCells,resident.loaded);
   peakPending=Math.max(peakPending,resident.pending)
  };
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function check(ok,what){if(!ok)throw Error(what)}
  function drive(){
   const start=body.pos.clone();
   check(start.x>-190,'scout outside Baths');
   // Uniform sample spacing keeps steering insensitive to density of OSM vertices.
   const pts=[];
   for(let i=1;i<road.length;i++){
    const [x,z]=road[i-1],[u,v]=road[i],n=Math.ceil(Math.hypot(u-x,v-z));
    for(let j=0;j<n;j++)pts.push([x+(u-x)*j/n,z+(v-z)*j/n]);
   }
   pts.push(road.at(-1));
   let next=0,since=0,top=0;
   // Sample the complete renderer with a one-pixel readback as a GPU fence.
   // These sparse synchronous costs include shader compilation, not real FPS.
   const samples=[],gl=render?g.renderer.getContext():null,pixel=new Uint8Array(4);
   const distance=([x,z])=>Math.hypot(x-body.pos.x,z-body.pos.z);
   for(let frame=0;frame<pts.length*15;frame++){
    check(V.mine===k&&P.alive&&g.state==='playing','lost driver');
    while(next+1<pts.length&&distance(pts[next+1])<distance(pts[next])){next++;since=0}
    const remaining=distance(pts.at(-1));
    if(remaining<3)break;
    const [x,z]=pts[Math.min(next+5,pts.length-1)];
    const angle=wrap(Math.atan2(body.pos.x-x,body.pos.z-z)-body.yaw);
    const speed=Math.min(7,Math.sqrt(9*remaining),7/(1+Math.abs(angle)));
    const turn=angle-.13*body.w.y;
    I.set('left',turn>.02);I.set('right',turn<-.02);
    I.set('forward',body.fwd<speed);I.set('back',body.fwd>speed+.65);
    check(++since<90,'stuck driving toward '+[x,z]);
    tick();sample();top=Math.max(top,body.speed);
    if(gl&&frame%60===0){
     const before=performance.now();
     original.call(g,dt);
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     samples.push({ms:+(performance.now()-before).toFixed(2),at:xy(body.pos)})
    }
   }
   I.clear();I.set('jump',true);wait(1.3);I.clear();
   if(samples.length){
    samples.sort((a,b)=>a.ms-b.ms);
    const quantile=q=>samples[Math.floor((samples.length-1)*q)].ms;
    report.render={count:samples.length,median:quantile(.5),p95:quantile(.95),worst:samples.at(-1)}
   }
   report.drive={from:xy(start),to:xy(body.pos),peak:+top.toFixed(1),hp:k.health,flips:body.flips};
   check(body.pos.x<-260&&distance(pts.at(-1))<5&&!body.flips&&body.speed<1,'failed arrival');
   I.tap('interact');wait(.6);
   check(!V.mine&&P.mode==='walk','could not exit');
  }
  try{
   // Prime weapon logic before using the same stow key as the player.
   if(north){tick();tick()}
   g.render=()=>{};P.godMode=assist;wait(.8);
   if(north){
    if(!g.weapons.holstered){I.tap('holster');tick();wait(.3)}
    check(g.weapons.holstered,'weapon did not stow');
    report.patrols=g.ai.enemies.filter(e=>e.streetPost&&e.alive).length;
    check(report.patrols===10,'missing street patrols');
    report.challenges=0;g.bus.on('city:brandish',()=>report.challenges++)
   }
   const side=V.driver.spot(k);
   check(side&&k.door,'no accessible driver seat');
   const path=g.nav.path(P.pos,side);
   report.approach=path?.map(v=>xy(v))||null;
   if(spawn){
    check(path,'no nav path to driver seat');
    // The static walk grid does not know about parked car hulls. Leave
    // the street centre before reaching the bumper and approach the door.
    for(const pt of path.slice(1)){
     if(pt.distanceTo(body.pos)<4)break;
     walk(pt.x,pt.z,.3);
    }
    const rear=side.clone().addScaledVector(body.B,3.5);
    walk(rear.x,rear.z,.3);
    walk(side.x,side.z,.45);
   }else P.teleport(side.clone());
   wait(.4);
   const rescues=P._.move.rescues.length;
   report.stage=xy(P.pos);
   if(!walkOnly){
    look(k.door.x,k.door.z,-.43);wait(.25);report.prompt=P.promptText;
    I.set('interact',true);wait(.3);I.clear();wait(.4);
    check(V.mine===k,'could not enter');drive();
   }
   if(north&&!walkOnly)check(P.pos.z<-510,'did not reach Vera');
   const from=P.pos.clone(),points=walkOnly?road.slice(1):road.slice(0,-1).reverse();
   for(const [x,z] of points)walk(x,z,.5);
   if(resident){
    report.streaming={...resident,peakDriveCells:peakCells,peakDrivePending:peakPending};
    if(north&&!walkOnly){
     check(peakCells>0&&resident.evicted>0,'details never streamed');
     check(resident.created-resident.evicted===resident.loaded,'incorrect resident cell count')
    }
   }
   if(north)check(!report.challenges&&g.weapons.holstered,'armed challenge on civilian crossing');
   report.walk={from:xy(from),to:xy(P.pos)};
   check(walkOnly?from.x>-190&&P.pos.x<-260:from.x<-260&&P.pos.x>-190,'did not cross');
   check(P._.move.rescues.length===rescues,'automatic rescue occurred during traversal');
   check(P.alive&&g.world===W&&g.state==='playing','campaign interrupted');
  }catch(e){report.failure=e.message}
  finally{I.clear();g.render=original}
  return {...report,state:g.state,player:xy(P.pos),hp:P.health,scout:xy(body.pos),vehicleHp:k.health,alert:g.ai.alert};
 },{render:process.argv.includes('--render'),north:process.argv.includes('--north'),spawn:process.argv.includes('--spawn'),assist:process.argv.includes('--assist'),walkOnly:process.argv.includes('--walk')});
 console.log(JSON.stringify(result));
 assert.ok(!result.failure&&!result.errors.length);
}finally{await close()}
