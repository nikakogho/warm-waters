// $env:WW_PACKAGED='1'; node tools/gpu.mjs tools/test-joinery.mjs
// Same simulation tick and camera. Hide only streamed fine opaque cells for
// the control. Other fine scenery sharing those cells can also disappear.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,app,close}=await open({page:'?mission=baths&city=1&survey=1&auto=1&hold=1',tag:'joinery',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 const dir='shots/visual/joinery/';
 mkdirSync(dir,{recursive:true});
 await p.exposeFunction('saveJoinery',(name,jpg)=>writeFileSync(dir+name+'.jpg',Buffer.from(jpg,'base64')));
 const result=await p.evaluate(async()=>{
  const g=window.__game,{world:w,camera:C}=g;
  g.hold=true;g.settings.quality='high';g.step(.7);
  const faces=w.geo.faces.filter(f=>f.open3&&f.rd<11&&f.open.length&&f.door((f.open[0][0]+f.open[0][1])/2,0)&&f.open[0][1]-f.open[0][0]<1.65);
  const screen=document.createElement('canvas');screen.width=1280;screen.height=720;
  const ctx=screen.getContext('2d',{alpha:false}),sheet=document.createElement('canvas');
  sheet.width=960;sheet.height=720;
  const rows=[];
  for(const f of faces){
   const [l,r,,top]=f.open[0],x=(l+r)/2;
   C.position.set(...f.F(x-1.54,top-1.18,2.64));C.lookAt(...f.F(x,top-1.36,-.16));
   C.fov=54;C.updateProjectionMatrix();C.updateMatrixWorld();
   for(const m of C.children)if(!m.isLight)m.visible=false;
   w.update(0,0);
   const cells=w.stream.cells.filter(q=>q.id.startsWith('opaque|2|')&&q.mesh?.visible);
   if(!cells.length)continue;
   const row={id:f.b.id,cells:cells.length};
   for(const mode of ['control','near']){
    for(const q of cells)q.mesh.visible=mode==='near';
    for(let j=0;j<4;j++)g.render(0);
    ctx.drawImage(g.renderer.domElement,0,0,1280,720);
    await window.saveJoinery(row.id+'-'+mode,screen.toDataURL('image/jpeg',.96).split(',')[1])
   }
   sheet.getContext('2d').drawImage(screen,(rows.length%3)*320,Math.floor(rows.length/3)*180,320,180);
   rows.push(row);if(rows.length===12)break
  }
  await window.saveJoinery('sheet',sheet.toDataURL('image/jpeg',.94).split(',')[1]);
  return {rows,errors:g.errors}
 });
 console.log(result);assert.deepEqual(result.errors,[]);assert.ok(result.rows.length)
}finally{await close()}
