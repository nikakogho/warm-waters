import './lib/manual-only.mjs';
import fs from 'node:fs';
import {BoxGeometry} from 'three';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {load,save,bounds} from './vehicles/lib.mjs';
import {reduce} from './vehicles/build-lada-distant.mjs';
const source=process.argv[2];
if(!source||createHash('sha256').update(fs.readFileSync(source)).digest('hex')!=='a5edc284d09f27e9a8eb5d9f137cccc798f903bc19b91a461833c339df20277c')throw Error('Supply the original Generic Sport Coupé Car 4K GLB, see docs/changes/coupe-source.md');
const {pieces,images}=await load(source);
const raw=async(key,kind,size)=>sharp(images[key][kind].data).resize(size,size).removeAlpha().raw().toBuffer();

const cc='Generic Sport Coupé Car by MMC Works (Márcio Meireles), https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882 CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ Adapted shell and wheel, lowered triangle count, refit cabin, replacement materials, paint and stripes.';
const body=[],glass=[],wheel=[],cabin=[],helm=[];
const swatch=[.28125,.0625],axle=[.74,.33,1.27,-1.27];
// Colour and paint mask, roughness and metalness. Repack source details with new materials.
// One continuous strip carries the paired longitudinal racing stripes.
const palette=[[0xffffff,255,74,77],[0x16191e,0,160,72],[0x31333a,0,124,112],[0x8d989f,0,65,130],
 [0xb61b29,0,65,50],[0xffeaca,0,68,10],[0xff8e12,0,75,30],[0xdbdce2,0,76,147]];
// No source screens, logos or third-party UI. Draw our own instrumentation.
const dashboard=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="256">
 <rect width="1024" height="256" fill="#061622"/>
 ${[140,378].map(x=>`<g transform="translate(${x},128)">
 <circle r="105" stroke="#406174" stroke-width="4" fill="#101417"/>
 <circle r="92" stroke="#74989e" stroke-width="3" fill="none"/>
 ${Array.from({length:33},(_,i)=>`<g transform="rotate(${i*8-128})"><path d="M0 -89 v${i%4?7:15}" stroke="${i<27?'#cef4f4':'#ee4b30'}" stroke-width="${i%4?2:4}"/></g>`).join('')}
 <path d="M-3 6 L-2 -82 L4 6Z" fill="#ff5637" transform="rotate(-102)"/><circle r="8" fill="#a6acb0"/>
 <path d="M-26 41H26M-20 48H20" stroke="#f8e6ba" stroke-width="3"/></g>`).join('')}
 <g transform="translate(512 0)">
 <path d="M15 30H497 M15 210H497" stroke="#0e7794" stroke-width="3"/>
 ${Array.from({length:15},(_,i)=>`<path d="M${i*37} 65v125 M46 ${i*13}h420" stroke="#143b51" stroke-width="2"/>`).join('')}
 <path d="M25 179L101 118L174 129L297 49L385 109L487 82" fill="none" stroke="#5be8fc" stroke-width="9"/>
 <circle cx="174" cy="129" r="14" fill="#f93e21" stroke="#ffdc94" stroke-width="4"/>
 <path d="M44 230H130 M392 230H476" stroke="#e1e8e9" stroke-width="5"/>
 </g></svg>`);
const pic=async mask=>{
 const data=Buffer.alloc(1024*1024*3);
 const trim=await raw('interior','color',512),leather=await raw('interior','normal',512);
 const metal=await raw('wheel-brake-disc','color',512),tyre=await raw('tire-low.001','normal',512);
 const right=Buffer.alloc(data.length);
 const grille=await sharp(images['front-grille-texture'].color.data).resize(512,256,{fit:'fill'}).removeAlpha().raw().toBuffer();
 const screens=await sharp(dashboard).removeAlpha().raw().toBuffer();
 for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
  const i=(y*1024+x)*3;
  // Right-hand page. Machined alloys, rubber tread, projector optics and tail reflectors.
  if(y<512){
   const j=(y*512+x%512)*3,k=metal[j];
   if(x<512){
    const lum=Math.min(255,36+Math.round(k*.91));
    right.set(mask?[0,101,164]:[lum,lum,Math.min(255,lum+6)],i)
   }else{
    const lum=Math.max(15,Math.min(52,Math.round(26+(tyre[j]-128)*.33+(tyre[j+1]-128)*.21)));
    right.set(mask?[0,189,4]:[lum,lum,lum+1],i)
   }
  }else if(y<768){
   const u=x/1024,v=(y-512)/256;
   const lamp=[.41,.67].map(a=>Math.hypot((u-a)*4.5,v-.49)).some(r=>r<.27&&(r<.20||r>.233));
   const amber=u<.20&&v>.23&&v<.68;
   const led=v>.73||v<.13||lamp;
   const l=lamp?240:led?216:Math.round(54+12*Math.sin(x*.32));
   right.set(mask?[0,45,88]:amber?[255,147,39]:[l,Math.min(255,l+10),Math.min(255,l+23)],i)
  }else{
   const lit=y<874||y>915&&y<972;
   const l=Math.round((lit?185:54)+19*Math.sin(x*.38));
   right.set(mask?[0,56,43]:[l,lit?16:7,lit?23:11],i)
  }
  if(y>=768){
   const j=i-768*1024*3;data.set(mask?[0,74,2]:screens.subarray(j,j+3),i)
  }else if(y>=512){
   // Continuous paint in X. Slate pearl, one broad red stripe and a pinline.
   const tone=y<540?37:y<552?94:y<566?198:255;
   const stripe=x>=584&&x<600||x>=616&&x<696;
   data.set(mask?(stripe?[0,63,30]:[255,74,72]):(stripe?[172,17,30]:[tone,tone,tone]),i)
  }else if(x<512){
   const j=(y*512+x)*3,lum=Math.min(225,Math.max(10,Math.round(trim[j]*1.09+(leather[j]-128)*.21)));
   data.set(mask?[0,147+Math.floor(lum/2),14]:[lum+12,lum+6,lum+3],i)
  }else if(y>=256){
   const j=((y-256)*512+x-512)*3,lum=grille[j]+16;
   data.set(mask?[0,124,103]:[lum,lum,lum],i)
  }else{
   const [rgb,r,g,b]=palette[(y>>7)*4+((x-512)>>7)];
   data.set(mask?[r,g,b]:[rgb>>16,rgb>>8&255,rgb&255],i)
  }
 }
 const atlas=Buffer.alloc(data.length*2);
 for(let y=0;y<1024;y++)for(const [k,tile] of [data,right].entries())tile.copy(atlas,(y*2+k)*3072,y*3072,(y+1)*3072);
 return {mime:'image/png',data:await sharp(atlas,{raw:{width:2048,height:1024,channels:3}}).resize(mask?1024:2048).png({palette:true,colours:224}).toBuffer()}
};
const clamp=x=>Math.max(0,Math.min(x,1));
for(const part of pieces){
 const n=part.node;let set=body,t=1;
 if(part.mat==='media'||part.mat==='interior'){
  if(n.startsWith('interior-roof'))continue;
  const steering=n.startsWith('steering-wheel'),panel=n.startsWith('interior-door');
  for(const q of part.v){
   const [x,y,z]=q.p,[u,v]=q.t;
   q.p=[x*.868,.95*y,.88*(z+.715)];
   if(steering)q.p[1]-=.056;
   if(panel)q.p=[x*.826,.873*y,.94*(z+.37)];
   if(n.startsWith('seat-'))q.p=[x*.87,y*.976,.76*(z+.591)];
   if(n.startsWith('interior-floor'))q.p=[x*.87,y*.87,z];
   if(part.mat==='media'){
    const screen=part.mid[0]<.2;
    q.p[2]-=screen?.026:.006;
    q.t=[(screen?1:.5)-.02-(screen?(u-.23)/.31:(u-.63)/.32)*.46,.995-(.24*(screen?(v-.05)/.18:(v-.03)/.12))];
   }else if(n.includes('wheel-frame'))q.t=[.935,.06];
   else q.t=[.005+.49*u,.005+.49*v]
  }
  (steering&&!n.includes('base')?helm:cabin).push(bounds(part));
  if(n.startsWith('seat-')){
   const rear=structuredClone(part);
   for(const q of rear.v){q.p[2]=q.p[2]*.88-.68;q.p[1]*=.94;q.p[0]*=.93}
   cabin.push(bounds(rear))
  }
  continue
 }
 if(n.startsWith('glass-')||n.startsWith('window-'))set=glass;
 else if(/^tire-low_|^wheel-full_|^brake-disc_/.test(n)){set=wheel;t=n.startsWith('wheel-')?7:n.startsWith('brake-')?2:1}
 else if(/^brake-caliper/.test(n))t=4;
 else if(/^headlight-lens/.test(n))t=5;
 else if(/^taillight-01/.test(n))t=n.includes('Red')?4:2;
 else if(/^front-bumper-lip|^side-fender-aero/.test(n))t=4;
 else if(/^rearview-mirror/.test(n))t=part.mat==='mirror'?3:1;
 else if(/^front-grille-texture|^hood-grill|^rear-diffusor|^front-bumper-frame|^floor_|^wheel-arch|^windows-trim|^wiper-/.test(n))t=1;
 else if(/^body_|^trunk_|^rear-bumper_|^front-bumper_|^hood_|^side-fender\.|^door\./.test(n))t=part.mat==='black-metal'?1:0;
 else continue;
 for(const q of part.v){
  let [x,y,z]=q.p;
  // Centre the axles, then lift and move the greenhouse to cover two rows.
  const h=clamp((y-.82)/.44),centre=clamp((2.35-Math.abs(z+.3))/.80);
  z=(z+.3145)*.864+.32*h*centre;
  x=x*.875-Math.sign(x)*.5*Math.max(0,Math.abs(x)-1);
  y=y*.87+.395*h;
  // Lower and extend the rear quarter light beside the rear seats.
  const quarter=clamp((Math.abs(x)-.45)/.13)*clamp((.89-Math.abs(x))/.21)*clamp((-z-.23)/.4)*clamp((z+1.87)/.65);
  z-=.128*quarter*clamp((y-.81)/.23);
  y-=.115*quarter*clamp((1.42-y)/.26)*clamp((y-.82)/.2);
  z+=.112*quarter*clamp(1-Math.abs(z+.59)/.39)*clamp((y-.86)/.17);
  q.p=[x,y,z];
  const uv=q.t;
  // Darken the bevels along door and hood seams.
  q.t=n.startsWith('front-grille-texture')?[.51+.48*q.t[0],.255+.24*q.t[1]]:t===0?[.5+x*.49,.625]:[.5+(t%4+.5)/8,(Math.floor(t/4)+.5)/8];
  if(!t){
   const a=/^door/.test(n)?Math.abs(q.n[0]):/^hood_/.test(n)?q.n[1]:1;
   q.t[1]=a>.70?.61:a>.54?.546:.518
  }
  if(t===7)q.t=[1.006+.488*uv[0],.006+.488*uv[1]];
  if(n.startsWith('tire-low'))q.t=[1.506+.488*uv[0],.006+.488*uv[1]];
  if(n.startsWith('headlight-lens'))q.t=[1.01+.98*clamp((Math.abs(x)-.46)/.35),.506+.235*clamp((.65-y)/.104)];
  if(n.startsWith('taillight-01'))q.t=[1.5+x*.652,.757+.235*clamp((.976-y)/.155)];
 }
 set.push(bounds(part))
}
// Extend the footwell, sill and rear bench lining for four seats.
const panel=(x,y,z,w,h,d,t=1)=>{
 const box=new BoxGeometry(w,h,d).translate(x,y,z),{position,normal}=box.attributes;
 const v=Array.from({length:position.count},(_,i)=>({
  p:[position.getX(i),position.getY(i),position.getZ(i)],
  n:[normal.getX(i),normal.getY(i),normal.getZ(i)],
  t:[.5+(t%4+.5)/8,(Math.floor(t/4)+.5)/8]
 }));
 cabin.push(bounds({node:'liner',v,index:[...box.index.array]}))
};
panel(0,.55,.64,1.40,.61,.045);
panel(0,.51,-1.136,1.27,.62,.046);
panel(0,.307,-.18,1.38,.024,1.72);
panel(0,.86,-1.215,1.13,.045,.41);
for(const side of [-1,1]){
 panel(.67*side,.585,-.29,.044,.56,1.85);
 panel(.68*side,.858,-.212,.054,.021,1.62);
 panel(.646*side,.846,-.202,.007,.01,1.51,4)
}
// An original two-bar crest, no maker's mark.
for(const [y,z,pitch] of [[.585,1.986,1.03],[.703,-2.003,0]]){
 for(const side of [-1,1]){
  const box=new BoxGeometry(.082,.016,.009).rotateZ(side*.3).rotateX(pitch).translate(side*.041,y,z);
  const {position,normal}=box.attributes;
  const v=Array.from({length:position.count},(_,i)=>({
   p:[position.getX(i),position.getY(i),position.getZ(i)],
   n:[normal.getX(i),normal.getY(i),normal.getZ(i)],t:[.94,.055]
  }));
  body.push(bounds({node:'crest',v,index:[...box.index.array]}))
 }
}
for(const set of [body,wheel,glass,helm,cabin])for(const p of set)for(const v of p.v)v.t[0]*=.5;
const nodes=[];
for(const [name,set,target] of [['body',body,34200],['wheel',wheel,2950],['cabin',cabin,14900],['helm',helm,2568]]){
 const mesh=await reduce(set,target,.07,true);
 console.log(name,mesh.index.length/3,mesh.position.length/3);
 nodes.push({name,mesh,extras:name==='body'?{style:'coupe',axle,swatch}:undefined})
}
// Pane order in driving coordinates: front, right, rear, left.
// Keep each curved pane contiguous for independent shattering.
const panes={position:[],normal:[],uv:[],index:[]},panesEnd=[];
for(const [i,set] of [
 glass.filter(p=>p.node.startsWith('glass-windshield')),
 glass.filter(p=>p.node.startsWith('window-')&&p.mid[0]<0),
 glass.filter(p=>p.node.startsWith('glass-rear')),
 glass.filter(p=>p.node.startsWith('window-')&&p.mid[0]>0)
].entries()){
 const piece=await reduce(set,i===0?310:225,.025,true),start=panes.position.length/3;
 panes.index.push(...piece.index.map(k=>k+start));panesEnd.push(panes.index.length);
 for(const key of ['position','normal','uv'])panes[key].push(...piece[key])
}
nodes.push({name:'glass',mesh:panes,extras:{panesEnd}});
// The mission car can be seen across the square. Keep the far shell
// separate from the intact curved panes and the visible driver.
nodes.push({name:'distant',mesh:await reduce([...body,...cabin],6000,.07,true)});
nodes.push({name:'distantWheel',mesh:await reduce(wheel,385,.05,true)});
const out=process.argv.includes('--install')?'assets/vehicles/coupe.glb':'shots/asset-trials/vehicles/coupe.glb';
console.log(out,await save(out,nodes,{color:await pic(false),orm:await pic(true)},{asset:cc,metalness:1}));
