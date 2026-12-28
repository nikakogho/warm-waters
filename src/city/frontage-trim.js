import {L} from '../world/textures.js';
import {front} from '../world/facade.js';
import {shade} from '../world/batch.js';

const paint=[0x3e7a7b,0x893e38,0x557548,0x365478,0xb96939,0x8c5b46,0x22645b,0x5e3348];
const stone=0xe8d7b8,brass=0xe9b662;
const face=(B,x,y,z,w,h,l,c,o)=>B.card([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],l,c,o);
// Exposed faces only. A sill has a visible underside, unlike the default box.
const relief=(B,x,y,w,h,d,l,c)=>B.box(x,y,d/2,w,h,d,l,c,{skip:'k'});
const repeat=n=>[0,0,n,0,n,1,0,1];
function gallery(B,x,y,width,k,style,seed){
 const left=x-width/2,right=x+width/2,tall=style===2||seed%3===0;
 const z=tall?1.17:.88;
 relief(B,x,y,width+.09,.18,z+.08,L.woodTrim,k);
 B.box(x,y+.99,z,width+.09,.09,.1,L.woodTrim,k);
 const posts=Math.ceil(width/2.45);
 const top=y+(tall?2.92:1.1);
 for(let i=0;i<=posts;i++){
  const u=left+i*width/posts;
  B.box(u,y+.15,z,.097,top-y-.15,.097,L.woodTrim,k,{skip:'bt'});
  B.quad([u-.055,y-.42,0],[u+.055,y-.42,0],[u+.055,y,z-.04],[u-.055,y,z-.04],L.woodTrim,k);
 }
 if(tall){
  relief(B,x,top,width+.28,.14,z+.25,L.woodTrim,k);
  B.kind='cutout';
  face(B,x,top-.87,z,width,.87,L.fret,shade(k,1.45),{uv:repeat(posts)});
  B.kind='opaque';
 }
 B.kind='cutout';
 face(B,x,y+.15,z,width,.86,L.lattice,shade(k,1.42),{uv:repeat(Math.ceil(width/1.45))});
 for(const u of [left,right]){
  B.quad([u,y+.15,.01],[u,y+.15,z],[u,y+1,z],[u,y+1,.01],L.lattice,k,{uv:repeat(1)});
 }
 // Cutout planter foliage casts onto the painted parapet.
 if(seed%4!==0){
  const u=left+width*.32;
  face(B,u,y+1,z+.04,.85,.53,seed%2?L.flowers:L.ivy,0xffffff);
  B.kind='opaque';
  B.box(u,y+.85,z+.07,.74,.2,.23,L.terracotta,0xc97b56);
 }
 B.kind='opaque';
}

function awning(B,left,right,k,stripes){
 const w=right-left;
 const count=stripes?Math.max(5,Math.round(w/.85)*2+1):1;
 for(let i=0;i<count;i++){
  const a=left+w*i/count,b=left+w*(i+1)/count,c=i%2?stone:k;
  B.quad([a,2.59,1.17],[b,2.59,1.17],[b,3.02,.04],[a,3.02,.04],L.cloth,c);
  face(B,(a+b)/2,2.41,1.17,b-a,.18,L.cloth,c);
  // Solid fabric is single-sided. Supply the underside for walkers.
  B.quad([a,3.02,.04],[b,3.02,.04],[b,2.59,1.17],[a,2.59,1.17],L.cloth,shade(c,.57));
 }
 for(const u of [left,right]){
  B.kind='cutout';
  B.tri([u,2.59,.04],[u,2.59,1.17],[u,3.02,.04],L.cloth,k);
  B.kind='opaque';
 }
 B.box((left+right)/2,2.385,1.17,w,.03,.04,L.woodTrim,stone);
}

function shop(B,x,bay,i,seed,k,entry){
 const w=bay-.25;
 if(entry){
  // Projecting Georgian trade signs use the existing atlas and read both ways.
  const cell=7+seed%3,u=cell%4/4+.003,v=.75-Math.floor(cell/4)/4+.003;
  const a=x-Math.min(.97,bay*.45);
  B.box(a,2.5,.58,.04,.05,1.14,L.metal,0x433830);
  for(const side of [-1,1]){
   const X=a+.02*side,z=.75+.36*side,Z=.75-.36*side;
   B.quad([X,1.79,z],[X,1.79,Z],[X,2.49,Z],[X,2.49,z],L.signs,0xffffff,
    {uv:[u,v,u+.244,v,u+.244,v+.244,u,v+.244],em:.13});
  }
  return
 }
 // Partial rolling shutters and separate sections of framed, parallax glass.
 const closed=(seed+3*i)%7===0;
 face(B,x,.03,.043,w,2.59,L.woodTrim,k);
 if(closed){
  face(B,x,.03,.058,w-.16,2.44,L.corrugated,0x858781,{uv:[0,0,0,1,3,1,3,0]});
 }else{
  const id=(seed+i)%127;
  face(B,x,.34,.084,w-.12,2.19,L.glass,shade(k,1.6),
   {uv:[id,0,id+1,0,id+1,1,id,1],streak:(seed+i)%4/8,em:i%3?.84:.33});
  relief(B,x,.29,w,.082,.22,L.woodTrim,k);
  // Display shelves sit behind the sill edge. Face cards share the existing
  // glazing draw, and the bottles only appear in selected shop bays.
  if((seed+i)%3){
   face(B,x,.68,.094,w-.26,.072,L.woodTrim,k);
   const shelf=(seed+i)%2;
   for(let j=0;j<5;j++){
    const u=x+(.19*j-.38)*(w-.36),b=.23+.09*((j+seed)%3);
    const bottle=seed%3===1||shelf;
    face(B,u,.75,.096,bottle?.126:.22,b,L.paint,bottle?0x25392a:0x78352b);
    if(bottle)face(B,u,.75+b,.096,.052,.107,L.paint,0x29382a);
    face(B,u,.795,.102,bottle?.116:.2,.11,L.cloth,j%2?0xecc785:0xc89966);
   }
  }
  if((seed+i)%4===1)face(B,x,1.74,.12,w-.08,.85,L.corrugated,0xbdbcaf,{uv:[0,0,0,1,1,1,1,0]});
 }
 relief(B,x-w/2,.03,.13,2.59,.14,L.woodTrim,k);
}

export function trim(B,w,n,bays,seed,shops,h,style,sd){
 const bay=w/bays,k=paint[seed%paint.length],a=w*.5,idx=Math.floor(bays*.5);
 const door=(idx+.5)*bay-a,dw=Math.min(1.55,bay*.76);
 const step=h/n;
 relief(B,0,3.07,w,.19,.28,L.ashlar,stone);
 relief(B,0,h-.2,w,.23,.36,L.plaster,stone);
 const color=seed%4?shade(k,1.48):0x8b5640;
 B.box(door,.02,.1,dw,2.47,.18,L.door,color,{uvw:true,skip:'bkt'});
 const trim=shops?k:stone;
 for(const sign of [-1,1]){
  const u=door+sign*(dw/2+.077);
  relief(B,u,-.07,.15,2.56,.215,L.ashlar,trim);
  relief(B,u,-.085,.21,.39,.254,L.ashlar,shade(trim,.68));
  B.box(door+sign*.095,.93,.213,.025,.32,.04,L.metal,brass)
 }
 relief(B,door,2.49,dw+.46,.13,.32,L.ashlar,trim);
 if(shops){
  for(let i=0;i<bays;i++){
   shop(B,(i+.5)*bay-a,bay,i,seed,k,i===idx);
   if(i%2===0)awning(B,i*bay-a+.105,Math.min(a,(i+2)*bay-a)-.105,k,seed%3===0)
  }
 }else{
  // Keep the sill and shutter positions in lockstep with the proxy shader.
  const p=front(sd,bay,style);
  for(let i=0;i<bays;i++){
   const x=(i+.5)*bay-a;
   if(i===idx||p.blank(i,0)||p.gallery(i,0))continue;
   const y=p.y0*step/3.2,hh=(p.y1-p.y0)*step/3.2;
   relief(B,x,y-.17,p.hw*2+.44,.12,.23,L.ashlar,stone);
   if((i+seed)%3!==1&&bay>p.hw*4+.15)for(const sign of [-1,1]){
    B.box(x+sign*(p.hw*1.5+.025),y,.072,p.hw,hh,.12,L.shutter,k,{skip:'bk',uvw:true})
   }
  }
  if(n>1&&style!==3){
   const width=Math.min(bay*(style===2?3:2)-.3,w-.48);
   const c=Math.min(door,a-width/2-.21);
   gallery(B,c,Math.max(3.15,step),width,k,style,seed);
  }else{
   awning(B,door-1.06,door+1.06,k,false)
  }
 }
 if(style===2&&shops&&n>1)gallery(B,0,Math.max(3.15,step),Math.min(8,w-.45),k,style,seed);
 if(n>1&&seed%4===0)for(const s of [-1,1]){
  relief(B,s*(a-.2),.02,.32,h-.26,.15,L.ashlar,stone)
 }
}
