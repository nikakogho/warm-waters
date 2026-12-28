// Stage first-person views at street level. Physical traversal is tested separately.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const skyline=process.argv.includes('--skyline');
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'surveyViews',args:['--ww-hidden','--mute-audio']});
try{
 p.on('pageerror',e=>console.error(e));
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,240))});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 const {image,errors,frontage}=await p.evaluate(skyline=>{
  const g=window.__game;
  if(!g.world?.uptown?.survey)throw Error('Survey failed to start '+JSON.stringify(g.errors));
  const canvas=document.createElement('canvas'),view=g.renderer.domElement,w=590,h=Math.round(w*view.height/view.width),pad=30;
  canvas.width=w*3;canvas.height=(h+pad)*3;
  const c=canvas.getContext('2d');c.fillStyle='#151b24';c.fillRect(0,0,canvas.width,canvas.height);c.font='16px system-ui';c.fillStyle='#f0f4f8';
  const views=[
   ['Freedom Square',-812,-629,-780,-583,.19],['Old Town Hall',-768,-560,-777,-520,.15],
   ['Parliament',-985,-1005,-1025,-977,.18],['Opera',-1267,-1394,-1240,-1413,.23],
   ['Lower station',-1557,-801,-1591,-805,.15],['Vera Park',-1867,-2202,-1885,-2259,.05],
   ['Sololaki fronts',-700,-346,-730,-352,.13],['Vera approach',-1718,-1925,-1738,-1974,.09],
   ['Funicular access',-1165,-727,-1197,-752,.12]
  ];
  if(skyline){
   // Two reported controller poses where a gap showed under the distant terrain.
   views[1]=['Betlemi',-440.92,-209.42,-437.55,-203.13,.06];
   views[3]=['Vera NW',-1851.87,-2198.81,-1865.72,-2209.79,.04];
  }
  g.step(.3);g.step(.3);
  if(!g.weapons.holstered)g.input.tap('holster');
  g.step(.4);
  views.forEach(([label,x,z,a,b,pitch],i)=>{
   g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.01,z),Math.atan2(x-a,z-b));
   g.player.pitch=pitch;g.step(.45,1/60);g.render(1/60);
   const u=i%3*w,v=Math.floor(i/3)*(h+pad);
   c.drawImage(view,u,v,w,h);c.fillText(label,u+11,v+h+20)
  });
  if(!skyline){g.input.tap('map');g.step(.25)}
  return {image:canvas.toDataURL('image/jpeg',.9).split(',')[1],errors:g.errors,frontage:g.world.uptown.frontage}
 },skyline);
 console.log({errors,frontage});
 fs.mkdirSync('shots/milestones',{recursive:true});
 fs.writeFileSync(skyline?'shots/milestones/survey-skyline.jpg':'shots/milestones/survey-landmarks.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(errors,[]);
 if(!skyline){
  const map=await p.locator('.campaign-map.on canvas').first().evaluate(c=>c.toDataURL('image/jpeg',.92).split(',')[1],undefined,{timeout:5000});
  fs.writeFileSync('shots/milestones/survey-roadmap.jpg',Buffer.from(map,'base64'))
 }
}finally{await close()}
