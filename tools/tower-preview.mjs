import {chromium} from 'playwright';
import fs from 'fs';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage();
 await p.route('**/*',r=>{
  const pathname=new URL(r.request().url()).pathname;
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/","three-mesh-bvh":"./lib/three-mesh-bvh.js"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(pathname))return r.abort();
  return r.fulfill({contentType:'application/javascript',path:'.'+pathname})
 });
 await p.goto('https://tower.invalid/');
 const png=await p.evaluate(async()=>{
  const T=await import('./lib/three.module.js'),{Batch}=await import('./src/world/batch.js'),{install}=await import('./src/world/mast.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.1,1500);
  scene.background=new T.Color(0x8fc0e8);scene.add(new T.HemisphereLight(0xfff3ea,0xa3adbf,1.5));
  const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(-5,5,-4);scene.add(sun);
  const w=438,h=736,sheet=document.createElement('canvas');sheet.width=w*2;sheet.height=h;r.setSize(w,h);
  cam.aspect=w/h;cam.updateProjectionMatrix();
  for(const [i,spread] of [28,41].entries()){
   const b=new Batch(),G={climbs:[],heightAt:()=>0},C={cyl(){},box(){}};
   install(G,b,C,spread);
   const root=new T.Group();scene.add(root);
   for(const v of b.b.values()){
    const geom=b.geometry(v),c=geom.getAttribute('color'),arr=new Float32Array(c.count*3);
    for(let j=0;j<c.count;j++)arr.set([c.getX(j)**2,c.getY(j)**2,c.getZ(j)**2],j*3);
    geom.setAttribute('color',new T.BufferAttribute(arr,3));
    root.add(new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})));
   }
   cam.position.set(i?-145:66,i?80:53,i?-180:-370);cam.lookAt(0,i?119:139,0);
   r.render(scene,cam);sheet.getContext('2d').drawImage(r.domElement,i*w,0);scene.remove(root)
  }
  return sheet.toDataURL().split(',')[1];
 });
 fs.mkdirSync('shots/milestones',{recursive:true});fs.writeFileSync('shots/milestones/tower.png',Buffer.from(png,'base64'));
}finally{await browser.close()}
