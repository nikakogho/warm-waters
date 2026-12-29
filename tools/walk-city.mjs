// The walk from Abanotubani to Freedom Square as the player sees it: the game's own footpath, one picture every STEP metres, looking along the way.
// node tools/gpu.mjs tools/walk-city.mjs [name] [step] [hour] [like]     (like: an earlier name, to stand in exactly the same places) writes shots/walk/<name>-1.jpg ... and <name>.json (place, draws, triangles)
import {open} from './lib/open.mjs';import fs from 'node:fs';
const [name='walk',step='36',hour='13',like]=process.argv.slice(2),same=like?JSON.parse(fs.readFileSync(`shots/walk/${like}.json`)).views:null;
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'walk',args:['--ww-hidden','--mute-audio']});
try{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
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
 return {total,views,errors:g.errors,sheets:sheets.map(k=>k.toDataURL('image/jpeg',.88).split(',')[1])}},[+step,+hour,same]);
if(r.fail){console.log(JSON.stringify(r));process.exitCode=1}else{fs.mkdirSync('shots/walk',{recursive:true});r.sheets.forEach((d,i)=>fs.writeFileSync(`shots/walk/${name}-${i+1}.jpg`,Buffer.from(d,'base64')));delete r.sheets;fs.writeFileSync(`shots/walk/${name}.json`,JSON.stringify(r,null,1));console.log(Math.round(r.total)+' m,',r.views.length+' views, errors',r.errors.length)}
}catch(e){console.log('FAILED',String(e.message||e).slice(0,900));process.exitCode=1}finally{await close()}
