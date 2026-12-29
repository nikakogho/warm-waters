// Isolate the real viewmodel in a software-rendered studio. No map, save or AI.
// Columns: support, firing finger, low ready, aimed, reload at 38%.
import {chromium} from 'playwright';
import fs from 'node:fs';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const p=await browser.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.route('**/*',route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/"}}</script>'});
  if(!/^\/(src|lib)\/[A-Za-z0-9/_.-]+\.js$/.test(path))return route.abort();
  return route.fulfill({contentType:'application/javascript',path:'.'+path})
 });
 await p.goto('http://studio.local/');
 const image=await p.evaluate(async coat=>{
  const T=await import('three'),{createViewModel}=await import('./src/weapons/viewmodel.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),V=(...a)=>new T.Vector3(...a);
  const g={THREE:T,camera:new T.PerspectiveCamera(),renderer:r,scene,player:{},time:1};
  const vm=createViewModel(g);vm.setCoat(coat);
  scene.background=new T.Color(0x80939a);scene.add(vm.root,new T.HemisphereLight(0xffffff,0xddeeff,2));
  const key=new T.DirectionalLight(0xfff4df,2);key.position.set(-2,4,3);scene.add(key);
  const w=320,h=172,cv=document.createElement('canvas');cv.width=5*w;cv.height=7*h;
  const c=cv.getContext('2d');r.setPixelRatio(1);r.setSize(w*2,h*2);r.setRenderTarget(null);r.autoClear=true;
  const cam=new T.PerspectiveCamera(50,w/h,.005,10);let row=0;
  for(const [id,m] of Object.entries(vm.models)){
   vm.select(id);vm.root.visible=true;
   const gun=m.root.parent,S={speed:0,draw:1,loaded:true,yaw:0,pitch:0,grounded:true,vy:0};
   for(let col=0;col<5;col++){
    S.fire=col===1;S.aiming=col===3;S.action=col===4?{kind:['shotgun','carbine'].includes(id)?'round':id==='crossbow'?'tac':'empty',t:.38,dur:1}:null;
    for(let j=0;j<25;j++)vm.update(.025,S);
    cam.position.set(0,0,0);cam.rotation.set(0,0,0);vm.VM.vmHide.value=0;
    if(col<2){
     const target=V(0,col?-.02:m.support.p[1],col?.025:m.support.p[2]).applyMatrix4(gun.matrix);
     cam.position.copy(V(col?.205:-.21,-.065,-.095).applyQuaternion(gun.quaternion)).add(target);
     cam.lookAt(target);vm.VM.vmK.value=1
    }else vm.VM.vmK.value*=g.camera.projectionMatrix.elements[5]/cam.projectionMatrix.elements[5];
    r.render(scene,cam);c.drawImage(r.domElement,w*col,h*row,w,h);
   }
   c.fillStyle='white';c.font='14px sans-serif';c.fillText(id,6,h*row+16);row++
  }
  return cv.toDataURL('image/jpeg',.93)
 },process.argv.includes('--coat'));
 if(errors.length)throw Error(errors.join('\n'));
 fs.mkdirSync('shots/milestones',{recursive:true});fs.writeFileSync('shots/milestones/'+(process.argv[2]||'grips')+'.jpg',Buffer.from(image.split(',')[1],'base64'));
}finally{await browser.close()}
