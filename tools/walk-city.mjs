// The walk from Abanotubani to Freedom Square as the player sees it: the game's own footpath, one picture every STEP metres, looking along the way.
// node tools/gpu.mjs tools/walk-city.mjs [name] [step] [hour] [like]     (like: an earlier name, to stand in exactly the same places) writes shots/walk/<name>-1.jpg ... and <name>.json (place, draws, triangles)
import {open} from './lib/open.mjs';import fs from 'node:fs';
import {timedViews,selectPoses,measureWalk} from './lib/walk-timing.mjs';
// Optional final argument --time=27,31-35. See docs/visual-loop.md.
const args=process.argv.slice(2),ids=args.at(-1)?.startsWith('--time=')?timedViews(args.pop().slice(7)):null;
const [name='walk',step='36',hour='13',like]=args;
if(ids&&(!/^[a-z0-9][a-z0-9_-]*$/i.test(name)||args.length>4||!(+step>=10&&+step<=500&&+hour>=0&&+hour<24)))
 throw Error('Expected label step hour [reference] --time=27,31-35');
if(ids&&fs.existsSync('shots/walk/'+name+'.json'))throw Error('Use a fresh timing label');
const same=like?JSON.parse(fs.readFileSync(`shots/walk/${like}.json`)).views:null;
if(ids&&same)selectPoses({views:same},ids);
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'walk',args:['--ww-hidden','--mute-audio',...(ids?['--force-device-scale-factor=1']:[])]});
try{
 const errors=[];
 if(ids){
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&/shader error|validate_status|fragment shader|vertex shader/i.test(m.text()))errors.push(m.text().slice(0,220))});
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720))
 }
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
if(ids)await p.evaluate(()=>{
 const g=window.__game;
 if(g.errors.length)throw Error(g.errors.join(', '));
 Object.assign(g.settings,{quality:'ultra',renderScale:1});
 g.bus.emit('settings',g.settings)
});
const r=await p.evaluate(async([step,hour,same])=>{const g=__game,I=g.renderer.info,zero=I.reset,C=g.camera,W=g.world,V=g.THREE.Vector3,q=g.city.weather;for(let i=0;i<6;i++)g.step(.03,.03);
 q.advance((hour-q.hour+24)%24);g.step(.03,.03);g.ai.update=()=>{};
 const {routeToStop}=await import('./src/ui/directory.js'),stop=W.uptown.stops.find(q=>q.label==='Freedom Square'),a=g.nav.nearest(new V(-5.5,W.groundAt(-5.5,33.5),33.5),8);
 g.player.teleport(new V(a.x,a.y+.05,a.z));const path=routeToStop(g,stop).map(p=>({x:p.x,y:p.y??W.groundAt(p.x,p.z),z:p.z}));if(!path.length)return {fail:'no path',stop};
 const pts=[new V(a.x,a.y,a.z),...path.map(p=>new V(p.x,p.y,p.z))],L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+pts[i].distanceTo(pts[i-1]));
 const on=s=>{let i=1;while(i<pts.length-1&&L[i]<s)i++;return pts[i-1].clone().lerp(pts[i],Math.max(0,Math.min(1,(s-L[i-1])/Math.max(.01,L[i]-L[i-1]))))};
 const views=[],sheets=[];let cv,c;const total=L.at(-1);
 for(let s=0,n=0;s<total;s+=step,n++){if(n%12===0){cv=document.createElement('canvas');cv.width=2000;cv.height=1128;c=cv.getContext('2d');sheets.push(cv)}
  const v=same?.[n];if(same&&!v)break;const e=v?new V(v.x,v.y-1.65,v.z):on(s),t=v?new V(v.x-Math.sin(v.yaw)*14,v.y-1.65+(v.dy??0),v.z-Math.cos(v.yaw)*14):on(Math.min(total,s+14));g.player.teleport(e.clone().setY(e.y+.05));e.y+=1.65;t.y+=1.75;
  const hid=C.children.filter(m=>!m.isLight&&m.visible);hid.forEach(m=>m.visible=false);
  for(let i=0;i<10;i++){W.update(.016,.016);g.city.hijack?.update?.(0);C.position.copy(e);C.lookAt(t);C.fov=75;C.updateProjectionMatrix();C.updateMatrixWorld();if(i===9){I.autoReset=false;I.reset();I.reset=()=>{}}g.render(1/60)}I.reset=zero;I.autoReset=true;
  const R={calls:I.render.calls,triangles:I.render.triangles};hid.forEach(m=>m.visible=true);
  const X=n%12%4*500,Y=(n%12>>2)*376;c.drawImage(g.renderer.domElement,X,Y,500,376);c.fillStyle='#000a';c.fillRect(X,Y,190,20);c.fillStyle='#fff';c.font='14px sans-serif';c.fillText(n+'  '+e.x.toFixed(0)+', '+e.z.toFixed(0)+'  '+s.toFixed(0)+' m',X+5,Y+15);
  views.push({n,x:+e.x.toFixed(1),y:+e.y.toFixed(1),z:+e.z.toFixed(1),dy:+(t.y-e.y-.1).toFixed(2),yaw:+Math.atan2(-(t.x-e.x),-(t.z-e.z)).toFixed(2),draws:R.calls,tris:R.triangles})}
 if(W.uptown.gardens){const {GARDENS}=await import('./src/city/street-dressing.js');cv=document.createElement('canvas');cv.width=2000;cv.height=1128;c=cv.getContext('2d');sheets.push(cv);
  const look=(ex,ez,tx,tz,i,name,up=1.7)=>{const e=new V(ex,W.groundAt(ex,ez)+up,ez);g.player.teleport(e.clone().setY(e.y-up+.05));const hid=C.children.filter(m=>!m.isLight&&m.visible);hid.forEach(m=>m.visible=false);for(let k=0;k<10;k++){W.update(.016,.016);g.city.hijack?.update?.(0);C.position.copy(e);C.lookAt(tx,W.groundAt(tx,tz)+1.6,tz);C.fov=75;C.updateProjectionMatrix();C.updateMatrixWorld();g.render(1/60)}hid.forEach(m=>m.visible=true);c.drawImage(g.renderer.domElement,i%4*500,(i>>2)*376,500,376);c.fillStyle='#fff';c.fillText(name,i%4*500+5,(i>>2)*376+16)};
  c.font='14px sans-serif';GARDENS.forEach((q,i)=>{const x=(q.box[0]+q.box[1])/2,z=(q.box[2]+q.box[3])/2;let best=null;for(let a=0;a<48;a++)for(const r of [18,24,30]){const X=x+Math.cos(a/48*6.283)*r,Z=z+Math.sin(a/48*6.283)*r,d=W.uptown.distance(X,Z);if(d<13&&g.physics.lineOfSight(new V(X,W.groundAt(X,Z)+1.7,Z),new V(x,W.groundAt(x,z)+2.6,z))&&(!best||Math.abs(d-11)<best.d))best={d:Math.abs(d-11),X,Z}}if(best)look(best.X,best.Z,x,z,i,q.id)});
  look(-449,-215,-462,-204,6,'house wall');look(-735,-440,-734,-405,7,'asphalt',2.4);const k=W.uptown.gardens.kiosks[0];look(k.x+Math.sin(k.yaw)*6+2,k.z+Math.cos(k.yaw)*6,k.x,k.z,8,'kiosk');const b=W.uptown.gardens.benches[4];look(b.x+Math.sin(b.yaw)*4+2,b.z+Math.cos(b.yaw)*4,b.x,b.z,9,'bench')}
 return {total,views,errors:g.errors,sheets:sheets.map(k=>k.toDataURL('image/jpeg',.88).split(',')[1])}},[+step,+hour,same]);
if(ids&&!r.fail){
 const {timing,rows}=await p.evaluate(measureWalk,selectPoses(r,ids));
 if(errors.length)throw Error(errors.join(', '));
 Object.assign(r,{timing,hour:+hour,step:+step});
 console.log(timing);
 for(const row of rows){
  Object.assign(r.views[row.n],row);
  console.log(row.n,'GPU batch ms/frame',row.gpuBatchMsPerFrame,'submit ms',row.submitMs)
 }
}
if(r.fail){console.log(JSON.stringify(r));process.exitCode=1}else{fs.mkdirSync('shots/walk',{recursive:true});r.sheets.forEach((d,i)=>fs.writeFileSync(`shots/walk/${name}-${i+1}.jpg`,Buffer.from(d,'base64')));delete r.sheets;fs.writeFileSync(`shots/walk/${name}.json`,JSON.stringify(r,null,1));console.log(Math.round(r.total)+' m,',r.views.length+' views, errors',r.errors.length)}
}catch(e){console.log('FAILED',String(e.message||e).slice(0,900));process.exitCode=1}finally{await close()}
