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
 const z=tall?1.17:.88,glazed=tall&&(seed*7%13)<4;
 const glass=0xdcd6bd;
 const posts=Math.ceil(width/2.45),top=y+(tall?2.92:1.1);
 const cream=seed%5===2||seed%7===3;
 const trim=cream?0xe7d7ad:shade(k,1.52),dark=shade(k,.51);
 relief(B,x,y,width+.09,.18,z+.08,L.woodTrim,k);
 B.box(x,y+.99,z,width+.1,.095,.124,L.woodTrim,trim,{skip:'ks'});
 face(B,x,y+.068,z+.086,width+.09,.053,L.woodTrim,trim);
 for(let i=0;i<=posts;i++){
  const u=left+i*width/posts;
  // Leave out the inward face. Spend those vertices on the two exposed
  // cheeks of each timber knee, formerly paper-thin from the pavement.
  B.box(u,y+.15,z,.108,top-y-.15,.108,L.woodTrim,k,{skip:'btk',ao:.6});
  if(i>0&&i<posts&&i%2)continue;
  const a=u-.063,b=u+.063,r=z-.04,h=y-(tall?.57:.45),w=L.woodTrim;
  B.quad([a,h,0],[b,h,0],[b,y,r],[a,y,r],w,dark,{ao:[.4,.4,1,1]});
  B.quad([a,h,0],[a,y,r],[a,y,r-.29],[a,h+.17,0],w,k,{ao:[.6,1,.8,.45]});
  B.quad([b,h+.17,0],[b,y,r-.29],[b,y,r],[b,h,0],w,k,{ao:[.45,.8,1,.6]});
 }
 if(tall){
  B.box(x,top,(z+.25)/2,width+.28,.14,z+.25,L.woodTrim,dark,{skip:'k',top:L.tin});
  face(B,x,top+.055,z+.257,width+.28,.063,L.woodTrim,trim);
  if(glazed){
   // Enclosed shushabandi. Recess the stained glass behind the uprights.
   face(B,x,y+.18,z-.032,width,top-y-.18,L.galleryWin,glass,{uv:repeat(posts),ao:[.65,.65,.85,.85]});
  }else{
   B.kind='cutout';
   face(B,x,top-.87,z,width,.87,L.fret,trim,{uv:repeat(posts),ao:[1,1,.6,.6]});
  }
 }
 B.kind='cutout';
 face(B,x,y+.15,z,width,.86,L.lattice,trim,{uv:repeat(posts*(seed%2?2:1)),ao:[.6,.6,1,1]});
 if(glazed)B.kind='opaque';
 for(const u of [left,right]){
  const h=glazed?top:y+1;
  const q=[[u,y+.15,.01],[u,y+.15,z],[u,h,z],[u,h,.01]];
  if(u===right)q.reverse();
  B.quad(...q,glazed?L.galleryWin:L.lattice,glazed?glass:k,{uv:u===left?repeat(1):[0,1,1,1,1,0,0,0]});
 }
 B.kind='cutout';
 // Cutout planter foliage casts onto the painted parapet.
 if(seed%4!==0){
  const u=left+width*(seed%3===0?.72:.29);
  face(B,u,y+1,z+.04,.85,.53,seed%2?L.flowers:L.ivy,0xffffff);
  B.kind='opaque';
  B.box(u,y+.85,z+.07,.74,.2,.23,L.terracotta,0xc97b56,{skip:'k',ao:.55});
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

function shop(B,x,bay,i,seed,k,entry,type){
 const w=bay-.25;
 if(entry){
  if(type>=3)return;
  // Projecting Georgian trade signs use the existing atlas and read both ways.
  const cell=7+type,u=cell%4/4+.003,v=.75-Math.floor(cell/4)/4+.003;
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
  // Street-level kickboards are below even the crouched eye. Their
  // downward faces fund the upper-storey cornices in the same batch.
  B.box(x,.29,.11,w,.082,.22,L.woodTrim,k,{skip:'bk'});
  if((seed+i)%4===1)face(B,x,1.74,.12,w-.08,.85,L.corrugated,0xbdbcaf,{uv:[0,0,0,1,1,1,1,0]});
 }
 // Vertical frame between pavement and awning. Keep both visible sides.
 B.box(x-w/2,.03,.07,.13,2.59,.14,L.woodTrim,k,{skip:'bkt'});
}

// Fascia with a shaded soffit. Three exposed faces rather than a box
// for each projection. Upper sills match the facade's packed bay width.
function upper(B,w,n,bays,seed,h,style,sd,shops){
 const projection=(x,y,width,rise,z,layer,color)=>{
  const l=x-width/2,r=x+width/2;
  B.quad([l,y,.01],[r,y,.01],[r,y,z],[l,y,z],layer,shade(color,.69));
  B.quad([l,y,z],[r,y,z],[r,y+rise,z],[l,y+rise,z],layer,color);
  B.quad([l,y+rise,z],[r,y+rise,z],[r,y+rise,0],[l,y+rise,0],layer,color)
 };
 const slate=style===3?0x969991:seed%2?0x71675b:0x676d6b;
 projection(0,h-.16,w,.18,.39,L.tin,slate);
 B.quad([-w/2,h-.37,.06],[w/2,h-.37,.06],[w/2,h-.16,.06],[-w/2,h-.16,.06],L.ashlar,shade(stone,.79));
 // Seams sit at the outside of a bay so downpipes avoid glazing.
 if(seed%3===1&&w>5){
  const x=(w*.5-.16)*(seed%2?1:-1);
  B.box(x,3.24,.2,.105,h-3.38,.12,L.metal,slate,{skip:'bkt'})
 }
 if(style===2)return;
 const bay=w/bays,p=front(sd,Math.floor(25.5*bay)/25.5,style);
 for(let j=1;j<Math.min(seed%3===0?3:2,n);j++)for(let i=0;i<bays;i++){
  if(p.blank(i,j)||p.gallery(i,j))continue;
  const x=(i+.5)*bay-w/2,y=(j+p.y0/3.2)*h/n;
  // Wrought-iron Juliet balconies on alternating second-floor windows (and third floor on tall shopfronts).
  const juliet=style<2&&((j===1&&(shops||(i+seed)%3===0))||(shops&&j===2&&n>=4))&&((i+seed)%2===0||bays===1);
  if(juliet){
   const bw=2*p.hw+.56,bz=.36,bh=.84,iron=0x233034;
   projection(x,y-.14,bw,.12,bz+.05,L.ashlar,stone);
   B.box(x,y+bh-.04,bz,bw,.06,.07,L.metal,iron,{skip:'ks'});
   for(const s of [-1,1])B.box(x+s*(bw/2-.03),y-.02,bz,.06,bh,.06,L.metal,iron,{skip:'bt'});
   B.kind='cutout';
   face(B,x,y-.02,bz,bw-.06,bh-.02,L.lattice,iron,{uv:repeat(2),ao:[.65,.65,1,1]});
   B.kind='opaque'
  }else projection(x,y-.13,2*p.hw+.39,.116,.21,L.ashlar,stone);
  if(style<2&&j<=2&&p.hood){
   // A projecting limestone cap aligned to the drawn hood. Taper its
   // underside and bevel the upper face back towards the wall.
   const z=(j+(p.y1+p.tw)/3.2)*h/n,r=p.hw+.26,t=r-.07;
   if(z+.16<h-.37){
    B.quad([x-t,z,.006],[x+t,z,.006],[x+r,z+.048,.17],[x-r,z+.048,.17],L.ashlar,shade(stone,.53));
    B.quad([x-r,z+.048,.17],[x+r,z+.048,.17],[x+t,z+.16,.006],[x-t,z+.16,.006],L.ashlar,stone)
   }
  }
 }
}
// Above a house one can enter: its real ground floor is built in houses-north.js.
export function upperTrim(B,w,n,bays,seed,shops,h,style,sd){
 const bay=w/bays,k=paint[seed%paint.length],step=h/n;
 upper(B,w,n,bays,seed,h,style,sd,shops);
 if(style===2)gallery(B,0,Math.max(3.15,step),Math.min(8,w-.45),k,style,seed);
 else if(!shops&&style!==3)gallery(B,0,Math.max(3.15,step),Math.min(bay*2-.3,w-.48),k,style,seed)
}
// art: scanned service doors and spray tags (street-art.js), none in tests and where the files are missing
export function trim(B,w,n,bays,seed,shops,h,style,sd,drawShop,art=null){
 const store=shops?drawShop(B,w,bays,seed):null;
 const bay=w/bays,k=store?.tint??paint[seed%paint.length],a=w*.5,idx=Math.floor(bays*.5);
 const door=(idx+.5)*bay-a,dw=Math.min(1.55,bay*.76);
 const step=h/n;
 // Continuous street course, the neighbouring walls close its ends.
 B.box(0,3.07,.14,w,.19,.28,L.ashlar,stone,{skip:'ks'});
 if(n>1)upper(B,w,n,bays,seed,h,style,sd,shops);
 else face(B,0,h-.2,.075,w,.23,L.plaster,stone);
 const color=seed%4?shade(k,1.48):0x8b5640;
 const scanned=!shops&&art?.door(B,door,bay,seed);
 const trim=shops?k:stone;
 if(scanned){
  // The scan brings its own piece of rendered wall. Carry the render up to the
  // street course, over the window head that the facade shader keeps in this bay.
  B.box(door,2.4,.06,2.13,.68,.12,L.plaster,0xa08a68,{skip:'kbt'})
 }else{
  // Leaves stand back between stone cheeks. Three patterns by seed: plain,
  // with a light over them, or one leaf between two narrow lights. No faces
  // that the pavement cannot see: this pays for the cheeks.
  const kind=(seed*5+(seed>>3))%3,z=.05,top=2.49,glass=0x46545a,single=kind===2&&dw>1.4;
  const wide=single?.92:dw,high=kind===1?2.06:top;
  B.card([door-wide/2,.02,z],[door+wide/2,.02,z],[door+wide/2,high,z],[door-wide/2,high,z],L.door,color,{uv:[0,0,single?.5:1,0,single?.5:1,1,0,1]});
  if(kind===1){
   face(B,door,2.06,z+.01,dw,.09,L.woodTrim,color);
   face(B,door,2.15,z,dw,top-2.15,L.glass,glass)
  }else if(single){
   face(B,door,-.02,z-.012,dw,.86,L.woodTrim,color);
   face(B,door,.84,z-.012,dw,top-.84,L.glass,glass)
  }
  for(const sign of [-1,1]){
   const u=door+sign*(dw/2+.075),e=door+sign*dw/2,q=sign<0?[.19,z]:[z,.19];
   face(B,u,-.07,.19,.15,2.56,L.ashlar,trim);
   // the cheek that the leaf stands back from, darkest at the leaf
   B.quad([e,-.07,q[0]],[e,-.07,q[1]],[e,top,q[1]],[e,top,q[0]],L.ashlar,shade(trim,.82),{ao:sign<0?[.8,.42,.36,.7]:[.42,.8,.7,.36]});
   if(!single||sign>0)face(B,door+sign*(single?.36:.095),.93,z+.023,.025,.32,L.metal,brass)
  }
  B.box(door,2.49,.16,dw+.46,.13,.32,L.ashlar,trim,{skip:'kt'})
 }
 if(shops){
  for(let i=0;i<bays;i++){
   shop(B,(i+.5)*bay-a,bay,i,seed,k,i===idx,store.type);
  }
 }else{
  // Keep the sill and shutter positions in lockstep with the proxy shader.
  const p=front(sd,bay,style);
  for(let i=0;i<bays;i++){
   const x=(i+.5)*bay-a;
   if(i!==idx&&style!==3&&p.blank(i,0))art?.tag(B,x,seed+i*7,Math.min(2.7,bay));
   if(i===idx||p.blank(i,0)||p.gallery(i,0))continue;
   const y=p.y0*step/3.2,hh=(p.y1-p.y0)*step/3.2;
   relief(B,x,y-.17,p.hw*2+.44,.12,.23,L.ashlar,stone);
   if((i+seed)%3!==1&&bay>p.hw*4+.15)for(const sign of [-1,1]){
    face(B,x+sign*(p.hw*1.5+.025),y,.132,p.hw,hh,L.shutter,k)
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
  B.box(s*(a-.2),.02,.075,.32,h-.26,.15,L.ashlar,stone,{skip:'bkt'})
 }
}
