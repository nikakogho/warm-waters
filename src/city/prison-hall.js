import {gateBarrier} from './gate-nav.js';
// Static walls live in yardart's streamed city batch. The twelve sliding
// leaves share one separate draw and named physics parts per compound.
import {Batch} from '../world/batch.js';
import {L,sizeOf} from '../world/textures.js';

const columns=[-13,-8.5,-4,4,8.5,13];
export const CELLS=[-18,-6].flatMap(z=>columns.map(x=>({x,z,gateZ:z===-18?-16:-8})));
const leaf=(t,i)=>'metal#door-prison-'+t.id+'-'+i;
const iron=0x414b48,stone=0xb8b1a4,green=0x577264,ivory=0xe6d7af;

export function prepGates(physics,t){
 for(let i=0;i<CELLS.length;i++)physics.setPart(leaf(t,i),false)
}

export function installGates(g,t){
 const open=CELLS.map(()=>false);
 let mesh,closed,visible=false;
 const barriers=CELLS.map(({x,gateZ},i)=>gateBarrier(g,leaf(t,i),t.at(x,gateZ),t.yaw,1.4));
 const waiting=new Set();
 for(const b of barriers)b.set(false);
 function build(){
  const b=new Batch({chunk:0,name:'prison-doors-'+t.id});
  b.at(t.x,t.y,t.z,t.yaw,()=>{
   for(const {x,gateZ:z} of CELLS){
    for(let j=-4;j<=4;j++)b.box(x+.166*j,.04,z,.042,2.4,.065,L.metal,iron);
    for(const h of [.04,.98,2.35])b.box(x,h,z,1.4,.09,.085,L.metalWorn,green);
    b.box(x+.54,.85,z,.24,.34,.11,L.metal,0xa58243)
   }
  });
  [mesh]=b.build(g.scene,g.world.materials);
  mesh.geometry.boundingSphere.radius+=1.5;
  closed=mesh.geometry.attributes.position.array.slice()
 }
 function sync(i){
  const held=visible&&!open[i]&&barriers[i].occupied();
  if(held)waiting.add(i);else waiting.delete(i);
  barriers[i].set(visible&&!open[i]&&!held);
  if(!mesh)return;
  // All leaves have the same vertex count. Slide each flush behind its
  // jamb by an absolute offset so saves and relocks cannot accumulate drift.
  const p=mesh.geometry.attributes.position,n=p.count/CELLS.length;
  const delta=open[i]||held?1.45:0,dx=delta*Math.cos(t.yaw),dz=-delta*Math.sin(t.yaw);
  for(let j=i*n;j<(i+1)*n;j++)p.setXYZ(j,closed[j*3]+dx,closed[j*3+1],closed[j*3+2]+dz);
  p.needsUpdate=true
 }
 return {
  setOpen(i,on){
   if(open[i]===!!on)return;
   open[i]=!!on;sync(i)
  },
  setVisible(on){
   if(visible===!!on){for(const i of waiting)if(!barriers[i].occupied())sync(i);return}
   visible=!!on;
   if(visible&&!mesh)build();
   mesh.visible=visible;
   for(let i=0;i<open.length;i++)sync(i)
  }
 }
}

// Static spill from the strips, stored directly in the world material's
// warm emissive byte. Keep a continuous concrete UV and dark thresholds.
// No light objects, lightAt changes or updates during play.
function floor(B,y){
 const xs=[-15.975,-13,-10.75,-8.5,-6.25,-4,-2,0,2,4,6.25,8.5,10.75,13,15.975];
 const zs=[-20.975,-18,-16,-14,-12,-10,-8,-6,-3.025];
 const level=(i,j)=>{
  if(i===0||j===0||i===xs.length-1||j===zs.length-1)return 0;
  return [0,2,1,3,5,3,1,2,0][j]-(i%2===0?1:0)
 };
 const m=sizeOf(L.concrete);
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const corners=[[i-1,j],[i,j],[i,j-1],[i-1,j-1]];
  B.quad(...corners.map(([a,b])=>[xs[a],y,zs[b]]),L.concrete,0x989181,
   {uv:corners.flatMap(([a,b])=>[xs[a]/m,-zs[b]/m])});
  // Batch accepts one em per face. Only this last quad needs an interpolant.
  const buf=B.lb;
  corners.forEach(([a,b],k)=>{buf.f[4*(buf.v-4+k)+1]=level(a,b)})
 }
}

export function buildWing(B,C,t){
 const box=(x,y,z,w,h,d,l,c,o)=>B.box(x,t.y+y,z,w,h,d,l,c,o);
 const solid=(x,y,z,w,h,d,s='stone')=>{
  const p=t.at(x,z,y);C.box(s,p.x,p.y,p.z,w,h,d,t.yaw)
 };
 const wall=(x,y,z,w,h,d,l=L.plasterWorn,c=stone,em=0)=>{
  box(x,y,z,w,h,d,l,c,{skip:y>0?'':'b',em});solid(x,y,z,w,h,d)
 };
 // Slab lies on the compound's graded platform. Keep both thresholds flush.
 box(0,-.07,-12,31.95,.08,17.95,L.concrete,0x989181,{skip:'bt'});
 if(B.quad)floor(B,t.y+.01);
 wall(0,4.23,-12,32.18,.27,18.18,L.concrete,0x8a877e);
 wall(0,0,-20.86,32,4.23,.28);
 wall(15.86,0,-12,.28,4.23,17.44);
 wall(-15.86,2.52,-12,.28,1.71,1.6);
 wall(0,2.85,-3.14,2.6,1.38,.28);
 for(const s of [-1,1]){
  wall(s*8.65,0,-3.14,14.7,4.23,.28);
  wall(-15.86,0,-12+s*4.76,.28,4.23,7.92);
  for(const x of [-10.75,-6.25,-1.75,1.75,6.25,10.75])
   wall(x,0,-12+s*6.39,.19,4.23,4.68,L.plasterWorn,stone,1/255);
  // Continuous lintels over each bank of cells.
  for(const k of [-1,1]){
   wall(k*8.75,2.48,-12+s*4,14,1.75,.21,L.plasterWorn,stone,2/255);
   box(k*8.75,2.48,-12+s*4,14,.13,.32,L.metalWorn,iron)
  }
 }
 CELLS.forEach(({x,z,gateZ},i)=>{
  const side=Math.sign(x),back=Math.sign(z+12);
  for(const j of [-1,1]){
   const w=x*j===13?2.05:1.55,cx=x+j*(.7+w/2);
   wall(cx,0,gateZ,w,2.48,.21,L.plaster,green,2/255);
   box(x+j*.742,0,gateZ,.084,2.5,.27,L.metal,iron)
  }
  solid(x,0,gateZ,1.4,2.48,.092,leaf(t,i));
  const cot=x+side*1.45;
  solid(cot,0,z+.85*back,.96,.59,2.1,'metal');
  B.with(2,()=>{
   // Clerestories throw a little colour onto the back of each cell. The
   // offset bars and sills sit well above an escort's head.
   const rear=-12+back*8.7;
   box(x,2.54,rear,2.21,.86,.053,L.glass,0x909b98,{em:.13});
   box(x,2.43,rear-back*.05,2.36,.11,.21,L.concrete,stone,{skip:''});
   for(let j=-3;j<=3;j++)box(x+j*.29,2.54,rear-back*.062,.047,.87,.041,L.metal,iron);
   box(x,0,rear,4.26,.87,.048,L.paint,0x798479,{ao:.55,em:1/255});
   box(cot,.34,z+.85*back,.96,.09,2.1,L.metal,iron,{skip:''});
   box(cot,.43,z+.85*back,.94,.16,2.04,L.cloth,ivory,{em:2/255});
   box(cot,.59,z+1.57*back,.67,.1,.42,L.cloth,0xf2e8d7,{em:2/255});
   box(cot,.59,z+.51*back,.95,.055,1.32,L.burlap,[0x84785c,0x7f847a,0x65736f][i%3],{em:1/255});
   for(const a of [-1,1])box(cot,0,z+(.85+.93*a)*back,.85,.34,.055,L.metal,iron);
   box(x,2.7,gateZ-back*.115,.63,.39,.035,L.metal,iron);
   // Hooded night lights sit over the cell numbers, away from the bars.
   box(x,3.27,gateZ-back*.192,.47,.075,.21,L.metalWorn,iron,{skip:''});
   box(x,3.19,gateZ-back*.215,.31,.08,.12,L.cloth,ivory,{skip:'t',em:.28});
   plaque(box,x,gateZ,back,i+1)
  })
 });
 fittings(B,box)
}
// White enamel numerals read from the hall, including the reverse bank.
function plaque(box,x,z,back,id){
 const digits=[63,6,91,79,102,109,125,7,127,111];
 const segments=[[0,.13],[.072,.065],[.072,-.065],[0,-.13],[-.072,-.065],[-.072,.065],[0,0]];
 [...String(id).padStart(2,'0')].forEach((c,j)=>{
  segments.forEach(([a,b],k)=>{
   if(digits[c]&(1<<k))box(x-back*((j-.5)*.255+a),2.895+b-(a ? .065 : .015),z-back*.138,
    a ? .033 : .17,a ? .13 : .03,.014,L.cloth,0xffebc7,{skip:'stb',em:.054})
  })
 })
}

function fittings(B,box){
 B.with(1,()=>{
  // Taper the apparent scale with bays, exposed utility runs and cool
  // fluorescent housings. Emissive strips need no local light or shadows.
  for(const x of [-13,-8.5,-4,0,4,8.5,13]){
   box(x,3.86,-12,.28,.37,8.1,L.concrete,0x948b76,{skip:''});
   box(x,3.73,-12,.47,.13,1.88,L.metal,iron,{skip:''});
   for(const s of [-1,1]){
    box(x+s*.11,3.67,-12,.073,.06,1.72,L.cloth,0xe1f2da,{skip:'t',em:.84});
    box(x,.012,-12+s*2.63,2.55,.008,.072,L.paint,0xc9ab68)
   }
  }
  for(const s of [-1,1]){
   box(0,3.59,-12+s*3.35,31.6,.17,.17,L.metalWorn,s>0?0x884633:green,{skip:''});
   for(const x of [-11,-6,0,6,11])box(x,3.56,-12+s*3.35,.095,.68,.22,L.metal,iron,{skip:''});
  }
  for(const x of [-8.65,8.65]){
   box(x,.01,-3.001,14.69,1.08,.04,L.paint,green);
   box(x,3.44,-3,14.72,.17,.15,L.concrete,0xbbaf98,{skip:''});
   for(let j=-1;j<=1;j++){
    const a=x+j*4.5;
    box(a,2.54,-2.985,2.21,.86,.05,L.glass,0x455457);
    box(a,2.43,-2.95,2.36,.11,.19,L.concrete,0xae9c81,{skip:''});
    for(let k=-3;k<=3;k++)box(a+k*.29,2.54,-2.932,.047,.87,.041,L.metal,iron)
   }
  }
  // The blue service wicket is narrow and unlit. A deep rust-coloured
  // hood over the main doorway identifies the way back to the yard.
  for(const s of [-1,1]){
   box(s*1.4,0,-3.14,.21,2.86,.41,L.metalWorn,iron);
   box(-15.86,0,-12+s*.88,.38,2.53,.16,L.metalWorn,0x415d68);
   box(s*1.47,2.89,-2.53,.095,.11,1.15,L.metal,iron,{skip:''})
  }
  box(-15.86,2.52,-12,.41,.18,1.92,L.metal,0x415d68,{skip:''});
  box(0,2.85,-3.14,3,.19,.46,L.metalWorn,iron,{skip:''});
  box(0,3.03,-2.52,3.37,.1,1.29,L.corrugated,0x994933,{skip:''});
  box(0,2.93,-2.61,1.19,.09,.17,L.cloth,ivory,{skip:'t',em:.71})
 })
}
