import {gateBarrier} from './gate-nav.js';
// Technical campus. The officer can walk all four sides of the inner vault.
// The service bay and the roof hatch both land OUTSIDE the security boundary.
import {Batch} from '../world/batch.js';
import {L,SIGN} from '../world/textures.js';
import {sign} from '../world/arch.js';

const iron=0x454c4d,warning=0xe3af50,frost=0xdde7d4;
const finish={
 baths:[L.brick,0xc8916d,0x46696b],
 stairs:[L.plasterWorn,0xe1d6bf,0x7a483a],
 liberty:[L.ashlar,0xb7b5ad,0x48607e],
 rustaveli:[L.plaster,0xd0b68f,0x855132],
 vera:[L.plasterWorn,0xbabfae,0x475f47],
 mast:[L.corrugated,0x9c9f9f,0x814846]
};
const part=t=>'metal#door-base-vault-'+t.id;
export function prepVaultGate(physics,t){physics.setPart(part(t),false)}

function vaultDoor(g,t){
 const b=new Batch({name:'vault-'+t.id,chunk:0});
 b.at(t.x,t.y,t.z,t.yaw,()=>{
  b.box(0,-.05,-31,2.4,3.05,.26,L.metalWorn,0x636d65);
  for(const s of [-1,1]){
   for(const x of [-1.06,0,1.06])b.box(x,0,-31+s*.16,.11,3,.08,L.metal,iron);
   for(const h of [.12,.72,2.26,2.83])b.box(0,h,-31+s*.17,2.38,.11,.1,L.metal,iron);
   for(let i=-3;i<=3;i++)b.box(i*.31,.73,-31+s*.225,.16,.089,.012,L.cloth,warning);
   b.box(0,1.01,-31+s*.215,1.21,.98,.06,L.paint,iron);
   sign(b,(x,y,d)=>[x*s,y,-31+s*d],0,1.08,1.07,.84,SIGN.ruStop,.256,{board:false})
  }
 });
 return b.build(g.scene,g.world.materials)[0]
}

// A sealed save can restore someone inside. Hold the door only for egress
// or while straddling the threshold, never just for approaching the lock.
export function installVaultGate(g,t){
 const barrier=gateBarrier(g,part(t),t.at(0,-31),t.yaw,2.4);
 let mesh,closed;
 return open=>{
  const p=g.player.pos,dx=p.x-t.x,dz=p.z-t.z,c=Math.cos(t.yaw),s=Math.sin(t.yaw);
  const x=dx*c-dz*s,z=dx*s+dz*c;
  const margin=closed===false ? .84 : .55;
  const obstructed=p.y<t.y+5.8&&p.y>t.y-1&&
   ((Math.abs(x)<7.85&&z>=-42.85&&z<=-31)||(closed!==true&&Math.abs(x)<1.2+margin&&Math.abs(z+31)<margin));
  const shut=!open&&!obstructed&&(closed||!barrier.occupied());
  if(closed!==shut){closed=shut;barrier.set(shut)}
  const near=shut&&dx*dx+dz*dz<210**2;
  if(near&&!mesh)mesh=vaultDoor(g,t);
  if(mesh)mesh.visible=near;
  return shut
 }
}

// The batch is already inside the site transform. Collider and ladder
// markers are absolute while the hall is authored relative to the slab.
export function buildBaseHall(B,C,t,G){
 const [skin,tint,stripe]=finish[t.district]??finish.stairs;
 const box=(x,z,y,w,d,h,l,c,o)=>B.box(x,t.y+y,z,w,h,d,l,c,o);
 const solid=(x,z,y,w,d,h,surface='stone')=>{
  const p=t.at(x,z,y);
  C.box(surface,p.x,p.y,p.z,w,h,d,t.yaw)
 };
 const wall=(x,z,w,d,h=5.7,y=0,l=skin,c=tint,mat='stone',em=0)=>{
  box(x,z,y,w,d,h,l,c,{skip:y>0?'':'b',em,ao:.68});
  solid(x,z,y,w,d,h,mat)
 };
 wall(0,-48.82,46,.36);
 wall(22.82,-32,.36,33.64);
 wall(-22.82,-32,.36,2,3,2.7);
 wall(0,-15.18,4,.36,2.2,3.5);
 for(const s of [-1,1]){
  wall(-22.82,-32+s*8.91,.36,15.82);
  wall(s*12.5,-15.18,21,.36)
 }
 // A continuous solid lid over the vault; a real 2 x 2 m opening in
 // the east maintenance bay. Neither ladder goes through the ceiling.
 for(const [x,z,w,d] of [[0,-36.5,46,25],[0,-18.5,46,7],[-4,-23,38,2],[20,-23,6,2]])
  wall(x,z,w,d,.3,5.7,L.concrete,0x878681);
 wall(16,-24.13,2.64,.26,5.7,0,L.corrugated,stripe,'metal');
 access(B,t,G);
 // The inner room has one sealed opening. No gap above the leaf.
 const vault=(x,z,w,d,h=5.7,y=0)=>wall(x,z,w,d,h,y,L.concrete,0x999d92,'stone',2/255);
 vault(0,-42.8,16,.4);
 vault(0,-31,2.4,.42,2.7,3);
 for(const s of [-1,1]){
  vault(7.8*s,-37,.4,11.6);
  vault(4.6*s,-31,6.8,.42)
 }
 solid(0,-31,-.05,2.4,.26,3.05,part(t));
 // Staggered cover. Keep the central approach, both patrols and the
 // north/south aisles x=+/-11 completely open.
 for(const s of [-1,1]){
  wall(5*s,-23.8,5.6,.42,1.16,0,L.concrete,0x969993);
  wall(18*s,-35.4,.32,3.7,3.4,0,L.corrugated,stripe,'metal');
  wall(4.9*s,-40.9,3.9,.86,2.55,0,L.metalWorn,iron,'metal')
 }
 wall(-16,-24.1,3.8,.41,2.3,0,L.corrugated,stripe,'metal');
 // Footprints shared with the prop team. Leave the +Z side clear of
 // furniture so both stations have reachable interaction points.
 function bench(x,z,w,d,h){
  solid(x,z,0,w,d,h,'metal');
  box(x,z,0,w-.12,d-.11,h-.1,L.metal,iron,{ao:.56});
  box(x,z,h-.1,w,d,.1,L.metalWorn,0xa8a99c);
  B.with(2,()=>{
   for(let i=1;i<=3;i++){
    box(x,z+d*.5-.044,.21*i-.09,w-.21,.041,.184,L.paint,stripe);
    box(x,z+d*.5-.017,.21*i+.01,.25,.041,.041,L.metal,0xa9aeaa)
   }
  })
 }
 bench(0,-38,2.2,1.6,1);
 bench(-14,-38,2.3,1.15,.86);
 for(const s of [-1,1])bench(20*s,-42,1.6,4.2,.91);
 detail(B,t,box,stripe)
}

function access(B,t,G){
 if(G)G.climbs??=[];
 function ladder(x,z,nx,nz,inside){
  const point=(d,y)=>t.at(x+d*nx,z+d*nz,y);
  const normal=point(1,0).sub(point(0,0));
  G?.climbs.push({base:t.id,normal,bottom:point(.82,0),top:point(-.95,6),
   hold:point(.65,0),surface:'metal',rungs:{first:point(.23,.32),step:.32,end:t.y+6.86}});
  const q=(a,h,d=.23)=>[x+d*nx+a*nz,t.y+h,z+d*nz-a*nx];
  const rod=(a,b,c,r=.057)=>B.beam(a,b,r,r,L.metalWorn,c,{caps:true});
  for(const s of [-.26,.26]){
   rod(q(s,0),q(s,6),iron);
   rod(q(s,6),q(s,6.83),warning);
   rod(q(s,6.83),q(s,6.83,-.25),warning);
   rod(q(s,6.83,-.25),q(s,6,-.25),warning)
  }
  B.with(1,()=>{
   for(let i=1;i<=21;i++)rod(q(-.26,i*.32),q(.26,i*.32),i<4||i>18?warning:0x9fa692,.04);
   if(inside)for(const a of [-1.1,1.1])rod(q(a,6.045,0),q(a,6.045,2),warning,.09)
  })
 }
 ladder(23,-26,1,0,false);
 ladder(16,-24,0,1,true)
}

// Rough masonry and exposed pipes at the old works; high clerestories
// and extractor slots at the newer facilities. All labels reuse the atlas.
function detail(B,t,box,stripe){
 const works=['baths','stairs','vera'].includes(t.district);
 const section=Object.keys(finish).indexOf(t.district)+1;
 const label=(x,z,y,w,h,id)=>sign(B,(a,b,d)=>[a,t.y+b,z+d],x,y,w,h,id,.046,{board:false});
 const trim=(x,z,y,w,d,h,c=iron,em=0)=>box(x,z,y,w,d,h,L.paint,c,{skip:'',em});
 const lamp=(x,z,y,w,d)=>{
  if(y===5.28)trim(x,z,y+.13,.08,.08,.29);
  trim(x,z,y,w+.21,d+.18,.13);
  box(x,z,y-.069,w,d,.07,L.cloth,frost,{skip:'t',em:.65})
 };
 // Cast concrete floor. Avoid z-fighting with the level campus platform.
 box(0,-32,.005,45.9,33.9,.014,L.concrete,0x928d7e,{em:1/255});
 B.with(1,()=>{
  for(const s of [-1,1]){
   // Loading bay transoms and pipe sleeves surround the public threshold.
   trim(s*12.5,-15,.06,21,.089,1.16,stripe);
   trim(s*2.12,-15.18,0,.24,.52,3.51);
   trim(s*1.36,-31,0,.31,.67,3.49);
   trim(s*4.68,-30.76,.31,6.45,.12,.58,stripe);
   trim(s*4.68,-30.76,2.51,6.45,.12,.19,stripe);
   trim(s*7.61,-30.72,0,.53,.22,5.66);
   trim(s*7.98,-36.92,1.18,.1,11.3,.28,stripe);
   trim(s*1.58,-29.8,.019,.071,2.61,.009,warning);
   for(let k=0;k<5;k++){
    const x=s*(4.7+4*k);
    trim(x,-14.96,3.98,3.45,.09,1.12);
    box(x,-14.9,4.09,3.24,.08,.9,works?L.glass:L.corrugated,works?0x566565:0x929b96);
    if(works){
     for(const j of [-1,0,1])trim(x+j*.78,-14.846,4.09,.066,.041,.9)
    }else for(let j=0;j<3;j++)trim(x,-14.846,4.26+j*.24,3.27,.045,.054)
   }
   trim(5*s,-23.8,.29,5.55,.48,.17,stripe);
   trim(5*s,-23.8,1.16,5.6,.44,.04,iron);
   // Interior side observation marks and stripes through the officer loop.
   for(const z of [-44,-40,-36,-32,-28])trim(s*9.34,z,.02,.074,2.44,.006,warning);
   for(const z of [-44,-36,-28])lamp(s*11,z,5.28,.48,2.63);
   for(const z of [-40,-34])lamp(s*4,z,5.28,.48,2.63);

   for(const x of [4,12,19])lamp(x*s,-20,5.27,2.47,.42);
   trim(4.91*s,-40.43,0,3.8,.12,.2,stripe);
   for(let i=0;i<4;i++)trim(4.91*s,-40.41,.65+i*.55,3.85,.12,.051,stripe)
  }
  for(const z of [-46,-27,-20])trim(0,z,5.4,45.28,.28,.3,0x6f726e);
  trim(0,-15,3.51,4.56,1.51,.17,stripe);
  trim(0,-31,3,3.09,.74,.47);
  lamp(0,-30.51,3.47,2.7,.18);
  lamp(0,-14.65,3.48,2.87,.2);
  lamp(-22.87,-32,2.72,.79,1.73);
  lamp(0,-38,4.9,2.65,.64);
  for(const x of [-.98,.98])trim(x,-38,5.03,.04,.04,.67);
  trim(0,-15.04,3.85,3.78,.14,1.64,iron);
  label(0,-14.98,3.94,3.54,1.47,SIGN.ruHQ);
  trim(-3.44,-30.778,1.04,1.88,.086,1.33);
  label(-3.44,-30.77,1.08,1.8,1.25,SIGN.ruZone);
  for(let i=0;i<section;i++)trim(2.33+i*.58,-30.74,1.35,.33,.19,.76,warning,3/255);
  // Caution paint on the ladder bay; a guide on the roof to the hatch.
  for(let i=0;i<6;i++){
   trim(16+i*1.02,-25.7,6.01,.62,.13,.01,warning);
   trim(22.99,-26.85,.1+i*.39,.1,.18,.17,warning)
  }
  for(const x of [-16.4,-13.6])trim(x,-38.8,5.36,.08,.08,.34);
  trim(-15,-38.8,4.92,4.4,.5,.44,stripe);
  lamp(-14,-38.6,4.91,1.8,.37)
 });
 B.with(2,()=>{
  for(const s of [-1,1]){
   for(const z of [-35,-40]){
    for(const h of [3.8,4.18])trim(s*8.15,z,h,.18,5,.18,h>4?stripe:iron);
    for(const k of [-1,1])trim(s*8.15,z+k*2,3.65,.24,.11,.71)
   }
   for(let i=0;i<12;i++)trim(s*(1.72+.47*i),-30.66,.41,.26,.035,.25,i%3===0?warning:iron);
   for(const x of [3.6,4.9,6.2]){
    trim(s*x,-40.43,.23,.061,.15,2.25);
    for(let k=0;k<4;k++)trim(s*x,-40.32,.32+.55*k,.12,.072,.084,warning,3/255)
   }
  }
  // Emergency stops and key readers alongside the two doorways.
  for(const [x,z] of [[1.78,-30.75],[2.72,-14.93]]){
   trim(x,z,.97,.32,.18,.57,iron);
   trim(x,z+.102,1.38,.21,.05,.06,warning,.28);
   for(let j=0;j<3;j++)trim(x,z+.103,1.06+.084*j,.17,.045,.039,frost)
  }
 })
}
