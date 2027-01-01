// QA probes execute inside Electron. The sheet uses the live camera at the player's
// position, never teleports or advances simulation, and restores the original lens.
export function sheet(g){
 const cam=g.camera,original=cam.quaternion.clone(),canvas=document.createElement('canvas');
 const view=g.renderer.domElement,w=480,h=Math.round(w*view.height/view.width),pad=26;
 canvas.width=w*2;canvas.height=(h+pad)*2;
 const c=canvas.getContext('2d');c.fillStyle='#151b24';c.fillRect(0,0,canvas.width,canvas.height);
 c.font='15px system-ui';c.fillStyle='#f0f4f8';
 const views=['forward','right','behind','left'];
 try{
  views.forEach((label,i)=>{
   cam.quaternion.copy(original);cam.rotateOnWorldAxis(new g.THREE.Vector3(0,1,0),-i*Math.PI/2);
   for(let j=0;j<8;j++)g.render(1/60);
   const x=i%2*w,y=Math.floor(i/2)*(h+pad);
   c.drawImage(view,x,y,w,h);
   c.fillText(g.mission.id+'   /   '+label,x+10,y+h+18);
  });
  return {png:canvas.toDataURL('image/png').split(',')[1],errors:g.errors}
 }finally{cam.quaternion.copy(original);g.render(0)}
}

// Multi-view contact sheet from arbitrary world camera poses without mutating
// simulation state. Renders up to 6 views into one compact PNG for cheap visual QA.
export function strip(g,shots){
 const cam=g.camera,pos0=cam.position.clone(),q0=cam.quaternion.clone(),view=g.renderer.domElement;
 const list=shots.slice(0,6),cols=list.length>1?2:1,rows=Math.ceil(list.length/cols);
 const w=640,h=Math.round(w*view.height/view.width),pad=26;
 const canvas=document.createElement('canvas');
 canvas.width=w*cols;canvas.height=(h+pad)*rows;
 const c=canvas.getContext('2d');c.fillStyle='#151b24';c.fillRect(0,0,canvas.width,canvas.height);
 c.font='15px system-ui';c.fillStyle='#f0f4f8';
 const up=new g.THREE.Vector3(0,1,0),look=new g.THREE.Vector3();
 const hands=g.player?._?.hands?.root,prevHands=hands?.visible,wasHidden=g.weapons?.hidden;
 if(hands)hands.visible=false;
 g.weapons?.setHidden?.(true);
 const p0=g.player?.pos?.clone?.();
 try{
  list.forEach((s,i)=>{
   if(p0)g.player.pos.set(s.pos[0],s.pos[1]-1.6,s.pos[2]);
   cam.position.set(...s.pos);cam.up.copy(up);cam.lookAt(look.set(...s.look));cam.updateMatrixWorld();
   g.world?.stream?.update?.(cam,null);
   if(g.world?.scans){g.world.scans.dirty=true;g.world.scans.update()}
   g.world?.lod?.update?.();
   for(let j=0;j<6;j++)g.render(1/60);
   const x=(i%cols)*w,y=Math.floor(i/cols)*(h+pad);
   c.drawImage(view,x,y,w,h);
   c.fillText(s.label,x+10,y+h+18);
  });
  return {png:canvas.toDataURL('image/png').split(',')[1],count:list.length,errors:g.errors}
 }finally{
  if(p0)g.player.pos.copy(p0);
  if(hands)hands.visible=prevHands;
  g.weapons?.setHidden?.(!!wasHidden);
  cam.position.copy(pos0);cam.quaternion.copy(q0);cam.updateMatrixWorld();g.render(0)
 }
}

export function perf(g,frames=90){
 if(!Number.isInteger(frames)||frames<10||frames>600)throw Error('Choose 10 to 600 frames');
 if(!g.hold||g.state!=='playing')throw Error('Use fresh first');
 const gl=g.renderer.getContext(),samples=[],pixel=new Uint8Array(4);
 const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 for(let i=-10;i<frames;i++){
  const start=performance.now();g.step(1/120,1/60);const submitted=performance.now();
  sync();const end=performance.now();
  if(i>=0)samples.push({frame:i,submit:submitted-start,total:end-start,wait:end-submitted});
  if(g.state!=='playing')throw Error('Simulation left gameplay at frame '+i);
 }
 const stats=key=>{
  const a=samples.map(s=>s[key]).sort((a,b)=>a-b);
  const p=f=>a[Math.ceil(f*a.length)-1];
  return {median:p(.5),p95:p(.95),p99:p(.99),worst:a.at(-1)}
 };
 return {mission:g.mission.id,quality:g.settings.quality,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],frames,
  measurement:'Fixed 60 Hz steps with 1px blocking readback, milliseconds per step. Excludes presentation.',
  submit:stats('submit'),readback:stats('wait'),total:stats('total'),
  slowest:samples.sort((a,b)=>b.total-a.total).slice(0,3),errors:g.errors}
}

// Offline image comparison. Every crop is a full-resolution region from matching
// pixels. Rank nonoverlapping tiles to avoid spending context on unchanged views.
export async function compare(a,b,target){
 const {default:sharp}=await import('sharp');
 const [first,second]=await Promise.all([a,b].map(f=>sharp(f).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true})));
 const {width:w,height:h}=first.info;
 if(w!==second.info.width||h!==second.info.height)throw Error('Capture both images at the same size');
 const tiles=[],tw=Math.ceil(w/8),th=Math.ceil(h/6);
 let sum=0;
 for(let top=0;top<h;top+=th)for(let left=0;left<w;left+=tw){
  const width=Math.min(w-left,tw),height=Math.min(h-top,th);
  let d=0;
  for(let y=top;y<top+height;y++)for(let x=left;x<left+width;x++){
   const i=(y*w+x)*3;
   for(let c=0;c<3;c++)d+=Math.abs(first.data[i+c]-second.data[i+c])
  }
  sum+=d;
  if(d)tiles.push({left,top,width,height,delta:d/(width*height*3)})
 }
 const changed=tiles.sort((x,y)=>y.delta-x.delta).slice(0,5);
 if(target&&changed.length){
  const layers=[];
  for(const [i,{left,top,width,height}] of changed.entries()){
   const crops=await Promise.all([a,b].map(f=>sharp(f).extract({left,top,width,height}).removeAlpha().toColourspace('srgb').raw().toBuffer()));
   crops.push(crops[0].map((v,j)=>Math.min(255,Math.abs(v-crops[1][j])*3)));
   for(const [j,input] of crops.entries())layers.push({input,raw:{width,height,channels:3},top:i*(th+4),left:j*(tw+4)})
  }
  await sharp({create:{width:3*tw+8,height:changed.length*(th+4)-4,channels:3,background:'#182231'}}).composite(layers).png().toFile(target)
 }
 return {rgbMAE:sum/(w*h*3),changed,crops:target&&changed.length?target:undefined}
}
