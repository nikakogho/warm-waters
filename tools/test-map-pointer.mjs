// node tools/gpu.mjs tools/test-map-pointer.mjs [--before] [--compact] [--hi] [--verify]
// Disposable profile. Use the development runtime for the pinned old UI.
import {open,root} from './lib/open.mjs';
import {packageDir} from './lib/package-location.mjs';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,symlinkSync,unlinkSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const compact=process.argv.includes('--compact'),hi=process.argv.includes('--hi'),before=process.argv.includes('--before');
const dir='shots/map-pointer/'+[before?'before':process.argv.includes('--verify')?'verify':'after',compact?'compact':'survey',hi?'hi':'720'].join('-');
mkdirSync(dir,{recursive:true});
const revision=process.env.WW_PACKAGED==='1'
 ?packageDir+' '+readFileSync(path.join(packageDir,'version.txt'),'utf8').trim()
 :execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const baseline='27d4f35d0bfa0f3721dec3fd177e76f3efa7967c';
let sourceRoot,close;
const links=[],checks=[],errors=[];
try{
 if(before){
  assert.notEqual(process.env.WW_PACKAGED,'1');
  sourceRoot=mkdtempSync(path.join(os.tmpdir(),'ww-map-reference-'));
  const archive=path.join(sourceRoot,'src.tar');
  execFileSync('git',['archive','--format=tar','-o',archive,baseline,'src','desktop','package.json','index.html']);
  execFileSync(process.platform==='win32'?'C:/Windows/System32/tar.exe':'tar',['-xf',archive,'-C',sourceRoot]);
  for(const name of ['assets','lib']){
   const link=path.join(sourceRoot,name);
   symlinkSync(path.join(root,name),link,process.platform==='win32'?'junction':'dir');links.push(link)
  }
 }
 const run=await open({sourceRoot,page:'?city=1&mission=baths&auto=1&hold=1'+(compact?'':'&survey=1'),tag:'map-pointer',args:['--ww-hidden','--mute-audio','--force-device-scale-factor='+(hi?1.5:1)]});
 close=run.close;
 const {p,app}=run;
 p.on('pageerror',e=>errors.push(e.message));
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:220000});
 const step=(t=.18)=>p.evaluate(t=>window.__game.step(t,1/30),t);
 const key=async k=>{await p.keyboard.press(k);await step()};
 const state=()=>p.evaluate(()=>{
  const g=window.__game,I=g.input,c=g.city,ui=document.querySelector('#ui'),map=ui.querySelector('.campaign-map');
  return {size:[innerWidth,innerHeight,devicePixelRatio],state:g.state,map:ui.classList.contains('map-open'),selected:map?.querySelector('.street-index .chosen span')?.textContent,
   pin:c.pin?.label,custom:c.pin?.custom,route:c.footpath?.length,errors:g.errors,locked:I.locked,actualLock:document.pointerLockElement===I.canvas,mapped:I.mapped,recapture:I.recapture,
   held:[...I.held],edge:[...I.edge],wheel:I.wheel,look:[I.dx,I.dy],axis:I.axis(),brief:map?.querySelector('.field-brief')?.innerText,
   text:map?.innerText,overflow:[...ui.querySelectorAll('.campaign-map.on :is(.district-list,.street-index,button)')].flatMap(e=>{
    const b=e.getBoundingClientRect();
    return b.width&&b.height&&(b.left< -1||b.right>innerWidth+1||b.top< -1||b.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+2)?[[e.className,e.textContent.slice(0,48),b.x,b.y,b.width,b.height,e.scrollWidth]]:[]
   })}
 });
 const shot=async id=>{
  await p.waitForTimeout(300);
  const data=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG().toString('base64'));
  writeFileSync(dir+'/'+id+'.png',Buffer.from(data,'base64'));
  const stats=await state();
  if(!before&&stats.map)check('visible controls '+id,!stats.overflow.length,stats.overflow);
  writeFileSync(dir+'/'+id+'.json',JSON.stringify(stats,null,2));console.log(id,stats.size,stats.map,stats.selected,stats.pin,stats.locked,stats.overflow.length);
  return stats;
 };
 const check=(name,ok,details)=>{checks.push({name,ok:!!ok,details});if(!ok)console.error(name,details)};
 await step(.65);const initial=await state();
 await p.evaluate(()=>{
  const I=window.__game.input;
  // Capture after the real handlers run and before the simulation consumes events.
  window.pointerAudit=[];
  for(const event of ['mousedown','mouseup','wheel','keydown'])addEventListener(event,e=>{
   if(!I.mapped)return;
   const leaked=[...I.held,...I.edge].filter(a=>!['pause','map'].includes(a));
   if(leaked.length||I.dx||I.dy||I.wheel)window.pointerAudit.push([event,e.code,e.button,leaked,I.dx,I.dy,I.wheel]);
  })
 });
 await key('KeyM');const fresh=await shot('fresh');
 check('M opens in play',fresh.map&&fresh.state==='playing');
 check('720p CSS viewport',fresh.size[0]===1280&&fresh.size[1]===720,fresh.size);
 check('device scale',Math.abs(fresh.size[2]-(hi?1.5:1))<.02,fresh.size);
 if(before){
  await key('ArrowDown');await key('Enter');const pin=await shot('selected');
  check('old map keyboard pin',pin.pin&&pin.route>1,pin.pin);
  await p.mouse.click(650,330);await step();const unchanged=await shot('click');
  check('old map ignores central click',unchanged.pin===pin.pin&&unchanged.selected===pin.selected);
  await key('KeyM');check('old map closes',!(await shot('close')).map);
 }else{
  await exercise({p,key,step,state,shot,check,initial,fresh});
 }
 const audit=await p.evaluate(()=>window.pointerAudit);
 if(!before)check('event-level isolation',audit.length===0,audit);
 errors.push(...(await state()).errors);
 assert.deepEqual(errors,[]);assert.deepEqual(checks.filter(c=>!c.ok),[]);
}finally{
 writeFileSync(dir+'/result.json',JSON.stringify({revision:before?baseline:revision,checks,errors},null,2));
 await close?.();
 for(const link of links)unlinkSync(link);
 if(sourceRoot&&path.dirname(sourceRoot)===os.tmpdir()&&path.basename(sourceRoot).startsWith('ww-map-reference-'))rmSync(sourceRoot,{recursive:true,force:true,maxRetries:4});
}

async function exercise({p,key,step,state,shot,check,initial,fresh}){
 const map=p.locator('.campaign-map.on'),canvas=map.locator('canvas.big');
 const pane=map.locator('.street-index:not(.map-note)');
 const click=async loc=>{
  await loc.click({timeout:2500});await step();
 };
 const group=async (name,fn)=>{
  try{await fn()}catch(e){check(name,false,e.message);await shot('failure-'+name)}
 };
 const zoom=id=>click(map.locator('.map-zoom [data-action="'+id+'"]'));
 const hits=()=>map.evaluate(el=>el._hitTest());
 const chosen=()=>pane.locator('.chosen span').innerText({timeout:1500});
 const noLeak=async label=>{
  const s=await state(),bad=[...s.edge,...s.held].filter(q=>!['map','pause'].includes(q));
  check(label,!bad.length&&!s.wheel&&s.look.every(x=>!x)&&!s.axis.x&&!s.axis.y&&s.state==='playing'&&s.actualLock===s.locked,
    {bad,wheel:s.wheel,look:s.look,axis:s.axis,actual:s.actualLock,locked:s.locked,state:s.state})
 };
 check('map releases mouse',fresh.mapped&&!fresh.locked&&!fresh.actualLock);
 check('rails at rest',!fresh.overflow.length,fresh.overflow);
 const box=await canvas.boundingBox();
 assert.ok(box);
 const point=t=>[box.x+t.x,box.y+t.y];
 const select=async t=>{await p.mouse.click(...point(t));await step()};
 const center={x:box.width*.5,y:box.height*.5};
 await group('same-input',async()=>{
  await key('ArrowDown');await key('Enter');
  const pin=await shot('keyboard-before-click');
  check('baseline keyboard route',pin.route>1&&(compact||pin.pin==='Freedom Square'),[pin.pin,pin.route]);
  await p.mouse.click(650,330);await noLeak('left click isolated');await step();await shot('click');
  await key('Backspace');await key('ArrowUp');
  if(await map.locator('.map-choice').isVisible())await zoom('home');
 });
 await group('list',async()=>{
  const row=pane.locator('.map-row:not(.chosen)').first();
  const target=await row.locator('span').innerText({timeout:1500});
  await click(row);check('select list entry',(await chosen())===target&&!(await state()).pin,target);
  await click(pane.locator('.map-pin'));
  const pinned=await shot('selected');
  check('pin selected entry',pinned.pin===target&&pinned.route>1,[target,pinned.pin,pinned.route]);
  await click(pane.locator('.map-clear'));
  check('clear button',!(await state()).pin);
  await key('ArrowDown');
  const keyboard=await chosen();
  await key('Enter');check('arrows and Enter',keyboard!==target&&(await state()).pin===keyboard,keyboard);
  await key('Backspace');check('keyboard clear',!(await state()).pin);
 });
 await group('filter',async()=>{
  await click(pane.locator('.map-filter'));await shot('categories');
  const prisons=pane.locator('.map-categories button').filter({hasText:'Prisons'});
  const category=await prisons.count()?prisons:pane.locator('.map-categories button').filter({hasText:'Streets'});
  const name=await category.innerText({timeout:1500});
  await click(category);const filtered=await shot('filtered');
  check('filter',filtered.text.includes(name.split(/\d/)[0].trim())&&await pane.locator('.map-back').isVisible(),name);
  if(!compact){
   const disabled=await pane.locator('.map-pin').isDisabled();
   check('locked detail',disabled,filtered.brief);
   const b=await pane.locator('.map-pin').boundingBox();
   await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await step();
   await key('Enter');
   check('closed destination cannot pin',!(await state()).pin);
  }
  await click(pane.locator('.map-back'));
 });
 await group('district',async()=>{
  const district=map.locator('.sector-row:not(.chosen)').last(),name=await district.locator('span').innerText({timeout:1500});
  await click(district);const districtState=await shot('district');
  check('district click',await map.locator('.sector-row.chosen span').innerText({timeout:1500})===name,name);
  check('blocked travel',await map.locator('.map-travel').isDisabled(),districtState.brief);
  await click(map.locator('.control-guide .map-back'));
  await click(pane.locator('.map-atlas'));
  for(let n=0;n<20&&await map.getAttribute('data-painted')!=='true';n++){
   await p.waitForTimeout(100);await step();
  }
  check('atlas painted',await map.getAttribute('data-painted')==='true');
  await shot('atlas');
  await click(map.locator('.map-note:not(.control-guide) .map-back'));
  check('atlas back',await pane.isVisible());
 });
 if(!compact)await group('operations',async()=>{
  const operations=pane.locator('.map-operations');
  if(!await operations.isVisible())return;
  await click(operations);await shot('operations');
  check('operations filter',/Operations/i.test(await pane.locator('strong').innerText()));
  await click(pane.locator('.map-back'));
 });
 await group('markers',async()=>{
  await zoom('home');
  let list=await hits();writeFileSync(dir+'/hits.json',JSON.stringify({box,list}));
  const inside=t=>t.x>4&&t.y>4&&t.x<box.width-4&&t.y<box.height-4;
  const covered=t=>list.filter(q=>Math.abs(q.x-t.x)<q.w/2+.5&&Math.abs(q.y-t.y)<q.h/2+.5);
  function overlap(){
   for(const a of list)for(const b of list){
    if(a.label===b.label)continue;
    const x=Math.max(a.x-a.w/2,b.x-b.w/2),y=Math.max(a.y-a.h/2,b.y-b.h/2);
    const right=Math.min(a.x+a.w/2,b.x+b.w/2),bottom=Math.min(a.y+a.h/2,b.y+b.h/2);
    const t={x:(x+right)/2,y:(y+bottom)/2};
    if(right-x>3&&bottom-y>3&&inside(t)&&covered(t).some(q=>!['Vehicle','Objective'].includes(q.kind)))return t;
   }
  }
  let cluster=overlap();
  if(!cluster){
   await click(pane.locator('.map-filter'));
   await click(pane.locator('.map-categories button').filter({hasText:'Streets'}));
   list=await hits();cluster=overlap();
  }
  check('overlap available',!!cluster,list.length);
  if(cluster){
   await select(cluster);await shot('overlap');
   const choices=map.locator('.map-choice button:visible');
   check('overlap opens choices',(await choices.count())>=2,cluster);
   const option=choices.filter({hasNotText:/Vehicle|Objective/}).first();
   const name=(await option.innerText({timeout:1500})).split(' · ').slice(0,-1).join(' · ');
   await click(option);check('choose overlap',(await chosen())===name,[name,await chosen()]);
  }
  if(await pane.locator('.map-back').isVisible())await click(pane.locator('.map-back'));
  list=await hits();
  const single=list.filter(inside).filter(t=>covered(t).length===1&&!['Vehicle','Objective','Prison','Research base'].includes(t.kind));
  const t=single.find(q=>q.kind==='Route'&&q.w===q.h)||single.find(q=>q.kind==='Route')||single[0];
  assert.ok(t,'No single marker');
  await p.mouse.move(...point(t));await step();
  check('hover',await map.locator('.map-hover').isVisible(),t);
  await select(t);check('single click selects',(await chosen())===t.label,t);
  const next=(await hits()).find(q=>q.label===t.label&&q.w===q.h)||t;
  await select(next);const pinned=await shot('marker');
  check('second click pins',pinned.pin===t.label,[t,pinned.pin]);
  await key('Backspace');
 });
 await group('camera',async()=>{
  await zoom('home');const reference=await hits();await shot('fit');
  await zoom('in');const near=await hits();
  const changed=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
  check('zoom in changes projection',changed(reference,near));
  await zoom('out');check('zoom out changes projection',changed(near,await hits()));
  await p.mouse.move(...point(center));await p.mouse.wheel(0,-340);await p.waitForTimeout(150);
  await noLeak('wheel isolated');await step();
  const scaled=await hits();check('wheel changes projection',changed(reference,scaled));
  await p.mouse.down();await p.mouse.move(box.x+center.x+54,box.y+center.y+47,{steps:8});await p.mouse.up();
  await noLeak('drag isolated');await step();
  check('pan without pin',changed(scaled,await hits())&&!(await state()).pin);
  await shot('pan');await zoom('home');
  await p.mouse.click(...point(center),{button:'right'});await noLeak('right click isolated');
 });
 await group('custom',async()=>{
  await zoom('home');await key('KeyK');
  const all=await hits();
  // Search near the selected street at the K preset, using only blank visible map pixels.
  for(const [dx,dy] of [[32,0],[-34,0],[0,32],[0,-32],[52,18],[-53,-15],[35,40],[68,0],[0,-64],[0,72],[-80,0],[100,30],[-45,55],[-30,-58]]){
   const t={x:center.x+dx,y:center.y+dy};
   if(all.some(q=>Math.abs(t.x-q.x)<q.w/2+2&&Math.abs(t.y-q.y)<q.h/2+2))continue;
   await select(t);
   if((await state()).custom)break;
  }
  const s=await shot('waypoint');
  check('custom street waypoint',s.custom&&s.pin==='Street waypoint'&&s.route>1,[s.pin,s.route]);
  if(s.pin){
   await p.mouse.click(...point(center),{button:'right'});await step();
   check('right click clears waypoint',!(await state()).pin);
   await noLeak('clear without aiming')
  }
  await zoom('home');
 });
 await p.keyboard.down('KeyW');await p.keyboard.down('KeyR');await noLeak('movement and reload isolated');
 await key('Escape');await p.keyboard.up('KeyW');await p.keyboard.up('KeyR');
 const closed=await shot('close');check('Escape returns to play',!closed.map&&!closed.mapped&&closed.state==='playing');
 await noLeak('no exit leakage');
 if(!closed.locked){
  // A middle click requests pointer lock without firing.
  await p.mouse.click(620,330,{button:'middle'});await step();await p.waitForTimeout(220);
 }
 const prior=await state();
 writeFileSync(dir+'/lock.json',JSON.stringify({initial:initial.locked,prior:prior.locked,actual:prior.actualLock}));
 console.log('lock',initial.locked,prior.locked);
 await key('KeyM');await p.waitForTimeout(200);
 const reopened=await state();check('reopen unlocked',reopened.map&&reopened.mapped&&!reopened.locked&&!reopened.actualLock);
 await click(map.locator('.close'));await p.waitForTimeout(200);
 const exit=await state();check('close button',!exit.map&&!exit.mapped&&exit.state==='playing');
 if(prior.locked)check('restore lock or arm recapture',exit.locked||exit.recapture);
 if(exit.recapture){
  await p.mouse.click(620,330);await noLeak('recapture click consumed');await step();
 }
 await key('KeyM');await key('KeyM');await p.waitForTimeout(200);
 const final=await state();check('M close',!final.map&&!final.mapped&&final.state==='playing',{lockedBefore:prior.locked,lockedAfter:final.locked});
 await noLeak('no mouse leakage after M');
}
