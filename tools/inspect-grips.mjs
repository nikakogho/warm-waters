// Isolate the real viewmodel in a software-rendered studio. No map, save or AI.
// Columns: support, firing finger, low ready, aimed, reload at 38%.
// node tools/inspect-grips.mjs [sheet-name] [--detail] [--coat]
// Detail columns use weapon-local offsets, keeping a consistent angle at each grip.
import {chromium} from 'playwright';
import fs from 'node:fs';
const args=process.argv.slice(2),detail=args.includes('--detail'),coat=args.includes('--coat');
const name=args.find(a=>!a.startsWith('--'))||(detail?'grips-detail':'grips');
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
 const image=await p.evaluate(async({coat,detail})=>{
  const T=await import('three'),{createViewModel}=await import('./src/weapons/viewmodel.js');
  const r=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),V=(...a)=>new T.Vector3(...a);
  const g={THREE:T,camera:new T.PerspectiveCamera(),renderer:r,scene,player:{},time:1};
  const vm=createViewModel(g);vm.setCoat(coat);
  scene.background=new T.Color(0x80939a);scene.add(vm.root,new T.HemisphereLight(0xffffff,0xddeeff,2));
  const key=new T.DirectionalLight(0xfff4df,2);key.position.set(-2,4,3);scene.add(key);
  if(detail){
   const fill=new T.DirectionalLight(0xc8e5ff,1.25);fill.position.set(3,-2,-3);scene.add(fill)
  }
  const {ANIM}=await import('./src/weapons/defs.js');
  const views=[
   ['Support thumb','support',[-.18,.055,-.035]],
   ['Under fore-end','support',[.055,-.195,-.04]],
   ['Reverse fingers','support',[.184,-.03,-.047]],
   ['Rear thumb','grip',[-.107,.075,.18]],
   ['Above grip','grip',[.045,.20,.115]],
   ['Trigger pull','grip',[.142,-.078,-.102]]
  ];
  const rows=Object.entries(vm.models),cols=detail?views.length:5;
  const w=detail?288:320,h=detail?198:172,top=detail?26:0;
  const cv=document.createElement('canvas');cv.width=cols*w;cv.height=top+rows.length*h;
  const c=cv.getContext('2d');r.setPixelRatio(1);r.setSize(w*2,h*2);r.setRenderTarget(null);r.autoClear=true;
  const cam=new T.PerspectiveCamera(50,w/h,.005,10);let row=0;
  if(detail){
   c.fillStyle='#16212c';c.fillRect(0,0,cv.width,top);
   c.font='bold 14px sans-serif';c.fillStyle='#e0f1f7';
   views.forEach(([text],i)=>c.fillText(text,w*i+8,18))
  }
  for(const [id,m] of rows){
   vm.select(id);vm.root.visible=true;
   const gun=m.root.parent,S={speed:0,draw:1,loaded:true,yaw:0,pitch:0,grounded:true,vy:0};
   const kind=['round','empty','tac'].find(k=>ANIM[id]?.[k]);
   const y=top+row*h;
   for(let col=0;col<cols;col++){
    S.fire=detail?col===5:col===1;S.aiming=!detail&&col===3;
    S.action=!detail&&col===4&&kind?{kind,t:.38,dur:1}:null;
    for(let j=0;j<25;j++)vm.update(.025,S);
    cam.position.set(0,0,0);cam.rotation.set(0,0,0);vm.VM.vmHide.value=0;
    if(detail){
     const [,part,view]=views[col],target=V(...m[part].p);
     // Its shoulder tube masks a top-down camera, so inspect diagonally.
     const offset=id==='launcher'&&col===4?[.16,.108,.104]:view;
     if(part==='grip')target.lerp(V(),col===5?.68:.22);
     target.applyMatrix4(gun.matrix);
     cam.position.copy(V(...offset).applyQuaternion(gun.quaternion)).add(target);
     cam.up.set(0,1,0).applyQuaternion(gun.quaternion);
     cam.lookAt(target);vm.VM.vmK.value=1
    }else if(col<2){
     const target=V(0,col?-.02:m.support.p[1],col?.025:m.support.p[2]).applyMatrix4(gun.matrix);
     cam.position.copy(V(col?.205:-.21,-.065,-.095).applyQuaternion(gun.quaternion)).add(target);
     cam.lookAt(target);vm.VM.vmK.value=1
    }else vm.VM.vmK.value*=g.camera.projectionMatrix.elements[5]/cam.projectionMatrix.elements[5];
    r.render(scene,cam);c.drawImage(r.domElement,w*col,y,w,h);
   }
   c.font='14px sans-serif';
   if(detail){c.fillStyle='#16212cd9';c.fillRect(0,y,c.measureText(id).width+12,21)}
   c.fillStyle='white';c.fillText(id,6,y+16);row++
  }
  return cv.toDataURL('image/jpeg',.93)
 },{coat,detail});
 if(errors.length)throw Error(errors.join('\n'));
 fs.mkdirSync('shots/milestones',{recursive:true});fs.writeFileSync('shots/milestones/'+name+'.jpg',Buffer.from(image.split(',')[1],'base64'));
}finally{await browser.close()}
