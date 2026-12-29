// Military vehicles and their crews on one sheet, without loading the game.
// node tools/gpu.mjs tools/fleet-preview.mjs [out.png] [git ref to draw instead of the working copy]
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const [out='shots/veh-002/sheet.png',ref]=process.argv.slice(2);
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{
  const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();
  if(ref&&pathname==='/src/vehicles/fleet.js')return r.fulfill({contentType:'application/javascript',body:execFileSync('git',['show',ref+':src/vehicles/fleet.js'],{encoding:'utf8'})});
  return r.fulfill({contentType:'application/javascript',path:'.'+pathname})
 });
 await p.goto('https://cars.invalid/');
 const {png,info}=await p.evaluate(async old=>{
  const T=await import('./lib/three.module.js');
  await import('./src/missions/index.js').catch(()=>{});
  const {fleetGeometry}=await import('./src/vehicles/fleet.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1.6,.05,60);
  r.toneMapping=T.ACESFilmicToneMapping;scene.background=new T.Color(0xaeb7bf);scene.add(new T.HemisphereLight(0xdfe9f5,0x77705f,2.2));
  const sun=new T.DirectionalLight(0xfff0d8,3);sun.position.set(5,6,4);scene.add(sun);
  const road=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x606268}));road.rotation.x=-Math.PI/2;scene.add(road);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74}),w=640,h=400,info={};
  const mesh=(k,at,d='near')=>{const g=fleetGeometry(k,d),m=new T.Mesh(g,mat);m.position.set(...at);info[k+' '+d]={triangles:g.index.count/3,min:g.boundingBox.min.toArray().map(v=>+v.toFixed(2)),max:g.boundingBox.max.toArray().map(v=>+v.toFixed(2))};return m};
  const {cabGlass}=await import('./src/vehicles/cab.js').catch(()=>({}));
  const load=[mesh('bench-heavy',[-.52,0,-2.44]),mesh('bench-rifleman',[.52,0,-2.44])];
  const truck=mesh('shuttle',[0,0,0]);if(!old)cabGlass?.(truck);
  const crewed=[mesh('apc',[0,0,0]),mesh('helm',[.65,1.572,1.12]),mesh('helm',[0,2.309,-.352])];
  const rows=[
   [[truck,mesh('helm',[.51,1.781,1.56]),mesh(old?'helm':'helm-passenger',[-.51,1.781,1.56]),...load],[[4.6,2.6,6.4,0,1.5,.4],[1.9,2.75,4.1,0,2.2,1.3],[2.2,2.5,2.0,.3,2.2,1.4],[-3,2.6,-6.4,0,1.7,-1.5]]],
   [[mesh('truck',[0,0,0],'street')],[[4.6,2.6,6.4,0,1.5,.4],[1.9,2.75,4.1,0,2.2,1.3],[3.4,2.5,1.8,.6,2.2,1.4],[-3,2.6,-6.4,0,1.7,-1.5]]],
   [[mesh('apc',[0,0,0],'street')],[[4.6,2.6,6.4,0,1.3,.4],[1.6,2.7,4.9,0,1.6,1.7],[4.2,2.6,.6,0,1.6,-.4],[-3,2.6,-6.4,0,1.4,-1.5]]],
   [crewed,[[4.6,3.2,6.4,0,1.5,.4],[2.6,3.3,3.4,.3,2.2,.7],[2.4,3.5,-2.2,0,2.6,0],[-2.4,2.7,2.6,0,2.5,.2]]],
   [[mesh('helm',[-.8,1,0]),mesh('helm-passenger',[0,1,0]),mesh('bench-rifleman',[.9,-.75,0]),mesh('bench-heavy',[1.9,-.75,0])],[[-.8,1.6,1.5,-.8,1.4,0],[.9,1.75,2.6,.1,1.3,0],[1.4,1.6,-2.3,1.4,1.3,0],[-1.9,1.6,.9,-.8,1.4,0]]]
  ];
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d');sheet.width=w*4;sheet.height=h*5;r.setSize(w,h);
  rows.forEach(([ms,views],row)=>{scene.add(...ms);views.forEach((v,i)=>{cam.position.set(...v.slice(0,3));cam.lookAt(...v.slice(3));r.render(scene,cam);c.drawImage(r.domElement,i*w,row*h)});scene.remove(...ms)});
  return {png:sheet.toDataURL('image/png').split(',')[1],info}
 },!!ref);
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.from(png,'base64'));for(const [k,v] of Object.entries(info))console.log(k,JSON.stringify(v));console.log(out)
}finally{await browser.close()}
