// node tools/gpu.mjs tools/shot-deda.mjs
// Six staged views looking towards the statue from around Betlemi.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'dedaQA',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const {png,errors,footprints}=await p.evaluate(()=>{
  const g=window.__game,canvas=document.createElement('canvas'),view=g.renderer.domElement,w=590,h=Math.round(w*view.height/view.width),pad=30;
  canvas.width=w*3;canvas.height=(h+pad)*2;
  const c=canvas.getContext('2d');c.fillStyle='#151b24';c.fillRect(0,0,canvas.width,canvas.height);c.font='16px system-ui';c.fillStyle='#f0f4f8';
  const views=[
   ['Sololaki',-440,-100],['Upper steps',-476,-63],['Ridge',-462,-6],
   ['At ridge boundary',-490,13],['Botanical flank',-471,35],['Street',-392,-155]
  ];
  const statue=g.scene.getObjectByName('Kartlis Deda');
  if(!statue)throw Error('Missing statue');
  const a=-515,b=14,y=g.world.groundAt(a,b)+13;
  if(!g.world.uptown)throw Error("Campaign unavailable "+g.errors);
  g.step(2.5,1/60);
  views.forEach(([label,x,z],i)=>{
   g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.01,z),Math.atan2(x-a,z-b));
   g.player.pitch=Math.atan2(y-g.player.pos.y-1.6,Math.hypot(a-x,b-z));g.step(.74,1/60);
   for(let j=0;j<6;j++)g.render(1/60);
   const u=i%3*w,v=Math.floor(i/3)*(h+pad);
   c.drawImage(view,u,v,w,h);c.fillText(label,u+11,v+h+20)
  });
  return {png:canvas.toDataURL('image/png').split(',')[1],errors:g.errors,footprints:g.world.uptown?.footprints?.length}
 });
 if(errors.length)throw Error(errors.join("\n"));
 console.log({errors,footprints});fs.mkdirSync('shots/milestones',{recursive:true});fs.writeFileSync('shots/milestones/deda-'+(process.argv[2]||'latest')+'.png',Buffer.from(png,'base64'));
}finally{await close()}
