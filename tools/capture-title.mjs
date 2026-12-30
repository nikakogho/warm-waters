// node tools/gpu.mjs tools/capture-title.mjs [--preview]
// Render the existing Abanotubani world through its cinematic camera.
// No UI or player saves are involved. Use the dev scene even after title integration.
import {open,root} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const preview=process.argv.includes('--preview');
const {p,close}=await open({page:'?legacy=1&mission=baths&hold=1',tag:'title',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const {images,errors}=await p.evaluate(preview=>{
  const g=window.__game,R=g.renderer,cam=g.camera;
  if(g.errors.length)throw Error(g.errors.join('\n'));
  g.settings.quality='high';g.settings.renderScale=1;g.bus.emit('settings',g.settings);
  R.setPixelRatio(1);R.setSize(1920,1080,false);cam.aspect=16/9;cam.updateProjectionMatrix();
  g.bus.emit('resize',{w:1920,h:1080});
  g.cine.frame('menu',.15);
  for(let i=0;i<10;i++)g.step(.016,1/60);
  const views={
   menu:null,
   towers:[116,37,34,-95,14,31,42],
   roofs:[72,32,-27,-100,12,-31,40],
   // Narikala in centre, Andza above the right-hand bath domes.
   steam:[57,22,19,-94,8,26,42],
   church:[105,51,-105,-80,14,-15,42],
   west:[145,70,115,-35,29,8,48],
   bridge:[-150,40,-352,6,3,-188,40],
   city:[-50,46,87,-150,34,-78,50],
   domes:[44,18,16,-90,5,26,46],
   dusk:[-137,58,36,29,21,-42,40],
   spire:[-49,42,28,-151,29,8,52],
   valley:[47,31,69,-70,16,30,46],
  };
  const images={};
  const sheet=document.createElement('canvas');
  if(preview){sheet.width=3*512;sheet.height=4*288}
  for(const [name,view] of Object.entries(views)){
   if(!preview&&name!=='steam')continue;
   if(view){
    const [x,y,z,a,b,c,fov]=view;
    cam.position.set(x,y,z);cam.lookAt(a,b,c);cam.fov=fov;cam.updateProjectionMatrix();
   }
   g.cine.post.cut=true;g.render(.016);g.render(.016);
   if(R.domElement.width!==1920||R.domElement.height!==1080)throw Error('Unexpected title dimensions');
   if(preview){
    const i=Object.keys(images).length;
    sheet.getContext('2d').drawImage(R.domElement,i%3*512,Math.floor(i/3)*288,512,288);
   }
   for(const quality of [.96,.93,.9,.87]){
    const jpg=R.domElement.toDataURL('image/jpeg',quality).split(',')[1];
    if(jpg.length*.75<700000){images[name]=jpg;break}
   }
   if(!images[name])throw Error('Title budget exceeded');
  }
  if(preview)images.sheet=sheet.toDataURL('image/jpeg',.86).split(',')[1];
  return {images,errors:g.errors};
 },preview);
 assert.deepEqual(errors,[]);
 const folder=path.join(root,preview?'shots/title':'assets/cine');
 mkdirSync(folder,{recursive:true});
 for(const [name,payload] of Object.entries(images)){
  const data=Buffer.from(payload,'base64'),file=path.join(folder,(preview?name:'title')+'.jpg');
  assert.equal(data.readUInt16BE(),0xffd8);assert.ok((preview||data.length>50000)&&data.length<700000);
  writeFileSync(file,data);console.log(file,data.length)
 }
}finally{await close()}

