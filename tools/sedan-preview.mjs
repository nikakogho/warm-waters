// Street cars before and after, on one sheet. No game load: Edge's software
// renderer draws the real module. node tools/gpu.mjs tools/sedan-preview.mjs [out.png] [git ref for "before"] [--close]
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const [out='shots/veh-001/sheet.png',ref='25fb8df']=process.argv.slice(2).filter(a=>!a.startsWith('--'));
const old=execFileSync('git',['show',ref+':src/vehicles/sedan.js'],{encoding:'utf8'});
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();p.on('pageerror',e=>console.error(e.message));
 await p.route('**/*',r=>{
  const {pathname}=new URL(r.request().url());
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/"}}</script>'});
  if(pathname==='/old.js')return r.fulfill({contentType:'application/javascript',body:old});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();
  return r.fulfill({contentType:'application/javascript',path:'.'+pathname})
 });
 await p.goto('https://cars.invalid/');
 const {png,info}=await p.evaluate(async CLOSE=>{
  const T=await import('./lib/three.module.js'),A=await import('./old.js'),B=await import('./src/vehicles/sedan.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1.6,.05,60);
  r.toneMapping=T.ACESFilmicToneMapping;scene.background=new T.Color(0xaeb7bf);scene.add(new T.HemisphereLight(0xdfe9f5,0x77705f,2.2));
  const sun=new T.DirectionalLight(0xfff0d8,3);sun.position.set(5,6,4);scene.add(sun);
  const road=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x606268}));road.rotation.x=-Math.PI/2;scene.add(road);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74}),w=CLOSE?900:560,h=CLOSE?620:350,views=CLOSE?[[2.6,1.35,3.5,.35,.62,1.4],[-2.7,1.3,-3.3,-.35,.62,-1.4]]:[[4.9,1.75,5.1,0,.7,0],[0,1.15,7.4,0,.7,0],[-7.6,1.05,0,0,.7,0],[-4.6,2.1,-5.2,0,.7,0]];
  const cars=[...CLOSE?[]:[['before',()=>A.sedan(0x596c75)]],['saloon',()=>B.sedan(0x596c75,'saloon')],['taxi',()=>B.sedan(0xded7bc,'taxi')],['compact',()=>B.sedan(0x8b4341,'compact')]];
  const sheet=document.createElement('canvas'),c=sheet.getContext('2d'),info={};sheet.width=w*views.length;sheet.height=h*cars.length;r.setSize(w,h);
  cars.forEach(([name,make],row)=>{
   const g=make(),m=new T.Mesh(g,mat);g.computeBoundingBox();scene.add(m);
   info[name]={triangles:g.index.count/3,vertices:g.attributes.position.count,min:g.boundingBox.min.toArray().map(v=>+v.toFixed(3)),max:g.boundingBox.max.toArray().map(v=>+v.toFixed(3))};
   views.forEach((v,i)=>{cam.position.set(...v.slice(0,3));cam.lookAt(...v.slice(3));r.render(scene,cam);c.drawImage(r.domElement,i*w,row*h);c.fillStyle='#000';c.font='16px sans-serif';if(!i)c.fillText(name,8,row*h+20)});
   scene.remove(m)
  });
  return {png:sheet.toDataURL('image/png').split(',')[1],info}
 },process.argv.includes('--close'));
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.from(png,'base64'));console.log(JSON.stringify(info,null,1),out)
}finally{await browser.close()}
