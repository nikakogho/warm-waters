// node tools/gpu.mjs tools/shot-uptown.mjs
// Staged at eye level, never used to infer route accessibility.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'uptownQA',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const {png,errors,footprints}=await p.evaluate(()=>{
  const g=window.__game,canvas=document.createElement('canvas'),view=g.renderer.domElement,w=590,h=Math.round(w*view.height/view.width),pad=30;
  canvas.width=w*3;canvas.height=(h+pad)*2;
  const c=canvas.getContext('2d');c.fillStyle='#151b24';c.fillRect(0,0,canvas.width,canvas.height);c.font='16px system-ui';c.fillStyle='#f0f4f8';
  if(!g.world.uptown)throw Error("Campaign unavailable "+g.errors);
  const views=[['Liberty Square',-291,-248,-300,-286,.32],['Rustaveli Avenue',-306,-385,-280,-399,.23],['Vera Park',-328,-512,-351,-516,.11],['Mtatsminda',-456,-398,...g.world.uptown.locations.mast,.42],['Fairground',-442,-250,-456,-209,.40],['Nanuli’s courtyard',-352,-232,-352,-218,.12]];
  g.step(1.2,1/60);
  views.forEach(([label,x,z,a,b,pitch],i)=>{
   g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.01,z),Math.atan2(x-a,z-b));
   g.player.pitch=pitch;g.step(.74,1/60);
   for(let j=0;j<6;j++)g.render(1/60);
   const u=i%3*w,v=Math.floor(i/3)*(h+pad);
   c.drawImage(view,u,v,w,h);c.fillText(label,u+11,v+h+20)
  });
  return {png:canvas.toDataURL('image/png').split(',')[1],errors:g.errors,footprints:g.world.uptown?.footprints?.length}
 });
 if(errors.length)throw Error(errors.join("\n"));
 console.log({errors,footprints});fs.mkdirSync('shots/milestones',{recursive:true});fs.writeFileSync('shots/milestones/uptown.png',Buffer.from(png,'base64'));
}finally{await close()}
