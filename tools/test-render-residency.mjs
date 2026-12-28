/** Run through node tools/gpu.mjs tools/test-render-residency.mjs
 * Capture both texture arrays before and after a quality round trip.
 * A render is required at each step to realise Three's lazily allocated targets.
 */
import {open} from './lib/open.mjs';
import {strict as assert} from 'node:assert';
import {writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const baseline=process.argv.includes('--baseline');
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',args:['--mute-audio','--ww-hidden'],tag:'gpu-residency'});
const errors=[];
try{
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const {rows,image}=await p.evaluate(async()=>{
  const g=window.__game,R=g.renderer,gl=R.getContext(),rows=[];
  const {SLOT}=await import('/src/world/surface.js');
  const slots=[...new Set(Object.values(SLOT).map(s=>s[0]))];
  const scans=g.world.materials.shared;
  function fingerprint(texture){
   const {width:w,height:h,depth}=texture.image;
   const handle=R.properties.get(texture).__webglTexture;
   if(!handle)throw Error('Missing scan array');
   const fb=gl.createFramebuffer(),old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
   const pixels=new Uint8Array(w*h*4);
   // Include every texel of every layer at the selected resolution.
   let hash=5381;
   try{
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);
    for(let i=0;i<depth;i++){
     gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,handle,0,i);
     if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('incomplete array');
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     for(let j=0;j<pixels.length;j++)hash=Math.imul(hash,33)^pixels[j]
    }
   }finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old);gl.deleteFramebuffer(fb)}
   return (hash>>>0).toString(16)
  }
  const sample=q=>{
   g.settings.quality=q;g.bus.emit('settings',g.settings);
   for(let i=0;i<5;i++)g.step(.016,1/60);
   let sources=0,sourceMiB=0;
   for(const s of slots)for(const t of Object.values(g.mats.get(s)||{})){
    if(!t?.isTexture||!R.properties.has(t)||!R.properties.get(t).__webglTexture)continue;
    sources++;sourceMiB+=t.image.width*t.image.height*4*(t.generateMipmaps?4/3:1)/1048576
   }
   const a=scans.uSC.value,b=scans.uSD.value;
   rows.push({q,size:a.image.width,layerCount:a.image.depth,textures:R.info.memory.textures,sources,sourceMiB:Math.round(sourceMiB),
    albedo:fingerprint(a),detail:fingerprint(b),error:gl.getError(),errors:[...g.errors]})
  };
  sample('high');sample('medium');sample('high');
  g.render(.016);
  return {rows,image:R.domElement.toDataURL('image/jpeg',.88)}
 });
 console.table(rows);
 writeFileSync(join(tmpdir(),baseline?'ww-scan-before.jpg':'ww-scan-after.jpg'),Buffer.from(image.split(',')[1],'base64'));
 assert.deepEqual(errors,[]);
 for(const r of rows){
  assert.equal(r.error,0);assert.deepEqual(r.errors,[]);
  if(!baseline){assert.ok(r.sources<15);assert.equal(r.size,r.q==='high'?1024:512)}
 }
 for(const k of ['albedo','detail'])assert.equal(rows[0][k],rows[2][k]);
 if(!baseline)assert.ok(rows[2].textures<=rows[0].textures+4);
}finally{await close()}
