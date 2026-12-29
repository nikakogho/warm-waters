import {Vector3} from 'three';
import {L} from '../world/textures.js';
import {landing} from './doorsteps.js';
import {along} from './survey-sites.js';

const low=.14,high=3.2,run=5.8,steps=18;
export function cookhouse(B,C,u){
 const f=landing(u,'cups');
 const point=(a,b,h=low)=>{
  const [x,z]=f.at(a,b);return new Vector3(x,h+f.y,z)
 };
 const [sx,sz]=along(u.roads[0],88,-10);
 u.kitchen={
  yaw:f.yaw,at:point,
  inside(x,z){
   const [a,b]=f.local({x,z});
   return a>=-4&&a<=10&&b>=-21&&b<=-1
  },
  door:point(1,-12,high),table:point(4.4,-16.5,4),
  nan:point(2,-16.7,high),stand:point(2,-15,high),
  lower:point(1,-4.2),street:new Vector3(sx,u.ground(sx,sz),sz),
  cellar:[[4,-13.65],[7,-15],[3.4,-18],[.1,-16.3]].map(([a,b])=>point(a,b))
 };
 B.at(f.x,f.y,f.z,f.yaw,()=>{
  const wall=(x,h,z,w,t,d,layer=L.brick,color=0xc89776,surface='plaster')=>{
   B.box(x,h,z,w,t,d,layer,color,{skip:''});
   const [px,pz]=f.at(x,z);C.box(surface,px,f.y+h,pz,w,t,d,f.yaw)
  };
  // Outside, where the avenue sees three bare brick walls: flat windows, courses, a drainpipe and ivy.
  for(const [x,z,ry,w] of [[3,-20.01,Math.PI,12],[-3.01,-16,-Math.PI/2,7.8],[9.01,-16,Math.PI/2,7.8]])B.at(x,0,z,ry,()=>{
   for(const h of [3.02,6.12])B.box(0,h,.05,w+.1,.17,.12,L.ashlar,0xd9c6a4);
   const n=w>9?3:2;
   for(let i=0;i<n;i++){
    const a=(i-(n-1)/2)*w/n;
    B.quad([a-.5,4.05,.03],[a+.5,4.05,.03],[a+.5,5.55,.03],[a-.5,5.55,.03],L.window,0x8a9094,{uv:[0,0,1,0,1,1,0,1]});
    B.box(a,3.92,.1,1.3,.12,.22,L.ashlar,0xe6d6b6);B.box(a,5.55,.06,1.24,.16,.12,L.ashlar,0xe6d6b6);
    for(const s of [-1,1])B.box(a+s*.79,4.05,.05,.52,1.5,.06,L.shutter,0x3f6f63,{uvw:true})
   }
   B.with(1,()=>{
    B.cyl(w/2-.35,.1,.1,.06,6.1,6,L.tin,0x6b6f6c);
    const kind=B.kind;B.kind='cutout';
    for(let i=0;i<9;i++){const a=-w/2+.5+(i%3)*.75,h=.15+Math.floor(i/3)*1.0;B.card([a-.75,h,.07+i*.004],[a+.75,h,.07+i*.004],[a+.75,h+1.5,.07+i*.004],[a-.75,h+1.5,.07+i*.004],L.ivy,[0xc9d6a8,0xb3c795,0xd8dcae][i%3])}
    B.kind=kind
   })
  });
  // The low yard walls stand closest to the road: stone coping, piers, plaster panels and a vine over the top.
  for(const [x,ry] of [[-3.01,-Math.PI/2],[9.01,Math.PI/2]])B.at(x,0,-8,ry,()=>{
   B.box(0,1.74,-.11,8.1,.12,.38,L.ashlar,0xe3d2b0,{skip:''});B.box(0,.1,.04,8,.3,.1,L.ashlar,0xb9a78c);
   for(let i=0;i<4;i++){const a=-3.9+i*2.6;B.box(a,.1,.05,.34,1.64,.14,L.ashlar,0xd2bf9c);if(i<3)B.quad([a+.3,.55,.02],[a+2.3,.55,.02],[a+2.3,1.6,.02],[a+.3,1.6,.02],L.plasterWorn,0xf0cf9f)}
   B.with(1,()=>{const kind=B.kind;B.kind='cutout';
    for(let i=0;i<13;i++){if(i%5===3)continue;const a=-3.7+i*.6,h=.62+((i*7)%5)*.13,w=.62;B.card([a-w,h,.1+i%3*.03],[a+w,h,.1+i%3*.03],[a+w,h+1.25,.13],[a-w,h+1.25,.13],L.ivy,[0xc9d6a8,0xb3c795,0xd8dcae][i%3])}
    B.kind=kind})
  });
  // Raised stone wine store and upper timber flat. Two street exits
  // make the cellar traversable independently of the gallery stair.
  wall(0,-.36,-3.51,2.08,.4,.7,L.ashlar,0xa79278,'stone');
  wall(3,-1.35,-11.8,12,1.35+low,16.4,L.cobble,0xcfbdb1,'stone');
  wall(3,low,-19.88,12,6.25,.24);
  wall(-2.88,low,-16,.24,6.25,8);
  for(const [x,z,d] of [[8.88,-18.55,2.9],[8.88,-13.45,2.9]])wall(x,low,z,.24,3,d);
  wall(8.88,2.6,-16,.24,3.82,8);
  wall(.4,low,-12,6.8,2.96,.24);
  wall(7.6,low,-12,2.8,2.96,.24);
  wall(5,2.55,-12,2.4,.55,.24);
  wall(3,2.98,-15.25,12,.22,9.5,L.planks,0x9a7355,'wood');
  wall(-1.6,high,-12,2.8,3.24,.24,L.plasterWorn,0xf8c593);
  wall(5.6,high,-12,6.8,3.24,.24,L.plasterWorn,0xf8c593);
  wall(1,5.77,-12,2.4,.67,.24,L.woodTrim,0x8b5940);
  wall(3,6.4,-15.45,12.6,.24,9.8,L.planks,0xb29477,'wood');
  // One collision volume preserves a solid obstacle for the ambush AI.
  const top=point(4.4,-16.5,high);
  C.box('wood',top.x,top.y,top.z,1.72,.8,1.08,f.yaw);
  B.box(4.4,3.937,-16.5,1.79,.063,1.15,L.planks,0xf8ca8d,{skip:''});
  B.box(4.4,3.774,-16.5,1.69,.163,1.035,L.woodTrim,0x744330);
  for(const x of [3.66,5.14])for(const z of [-16.91,-16.09]){
   B.box(x,high,z,.122,.59,.122,L.woodTrim,0x754334);
   for(const h of [3.27,3.63])B.box(x,h,z,.145,.047,.145,L.woodTrim,0xb38152)
  }
  wall(7.98,high,-16,.92,.94,6.3,L.woodTrim,0x447069,'wood');
  wall(-2.57,high,-17,.58,2.33,3,L.planks,0x945c3a,'wood');
  // Smooth collision slope under the visible individual treads.
  const q=(x,z,h)=>point(x,z,h).toArray();
  C.quad('wood',q(-.23,-5,low),q(2.23,-5,low),q(2.23,-10.8,high),q(-.23,-10.8,high));
  for(let j=0;j<steps;j++){
   const z=-5-run*(j+.5)/steps,h=low+(high-low)*(j+1)/steps;
   B.box(1,low,z,2.47,h-low,run/steps,L.planks,0xb28057);
   B.box(1,h-.04,z,2.52,.04,run/steps+.035,L.woodTrim,0xcfab84)
  }
  for(const side of [-1,1]){
   const x=1+side*1.259;
   for(let j=0;j<6;j++){
    const z=-5-run*(j+.5)/6,h=low+(high-low)*(j+1)/6;
    wall(x,low,z,.095,h-low+.74,run/6,L.woodTrim,0x386357,'wood')
   }
  }
  for(const [x,w] of [[-1.62,2.76],[5.62,6.76]])wall(x,high,-10.61,w,1.05,.12,L.woodTrim,0x386357,'wood');
  // An opening to the street at either side of the courtyard.
  wall(-2.9,low,-8,.2,1.6,8);
  wall(8.9,low,-8,.2,1.6,8);
  details(B)
 })
}

function details(B){
 const blue=0x25625f,cream=0xffe4ae,oak=0x885535,iron=0x3a3533;
 const bar=(x,y,z,w,h,d,t=oak)=>B.box(x,y,z,w,h,d,L.woodTrim,t,{skip:''});
 const band=(x,y,z,w,h,d,t)=>B.box(x,y,z,w,h,d,L.tileBand,t);
 // Hipped red roof, overhanging gallery, carved posts and railing.
 const peak=8.17,side=6.64;
 const e=[[-3.48,side,-10.26],[9.48,side,-10.26],[9.48,side,-20.58],[-3.48,side,-20.58]];
 const a=[.15,peak,-15.42],b=[5.85,peak,-15.42];
 B.quad(e[0],e[1],b,a,L.terracotta,0xd8906a);
 B.tri(e[1],e[2],b,L.terracotta,0xc87a51);
 B.quad(e[2],e[3],a,b,L.terracotta,0xbe7959);
 B.tri(e[3],e[0],a,L.terracotta,0xa46243);
 for(let i=0;i<4;i++)B.beam(e[i],i===1||i===2?b:a,.12,.13,L.terracotta,0xf4b395);
 B.beam(a,b,.17,.17,L.terracotta,0xe7a369);
 for(const x of [-2.87,-.25,2.25,4.52,6.7,8.88]){
  bar(x,3.2,-10.62,.124,3.2,.131,blue);
  for(const y of [4.24,5.96,6.28])bar(x,y,-10.62,.192,.1,.21,cream);
  for(const s of [-1,1])B.beam([x,5.96,-10.62],[x+s*.47,6.41,-10.62],.078,.093,L.woodTrim,blue)
 }
 B.box(3,6.24,-10.54,12.42,.27,.089,L.fret,cream);
 bar(3,2.99,-10.48,12.24,.254,.147,blue);
 for(const x of [-2.8,2.56,8.8])bar(x,.08,-10.6,.19,2.95,.21,blue);
 for(const [x,w] of [[-1.62,2.76],[5.62,6.76]]){
  bar(x,4.21,-10.61,w,.086,.17,cream);
  band(x,3.46,-10.538,w,.48,.034,0xffedc7)
 }
 for(const x of [-.258,2.258]){
  B.beam([x,low+.88,-5],[x,high+.88,-10.8],.098,.112,L.woodTrim,cream);
  for(let i=0;i<=6;i++)bar(x,low+(high-low)*i/6,-5-run*i/6,.135,.9,.135,blue)
 }
 // Glazed doors on the gallery. Double-sided window treatments on
 // the street face and at the rear of the kitchen.
 for(const x of [-.27,2.27])bar(x,high,-12,.126,2.63,.37,blue);
 bar(1,5.76,-12,2.77,.184,.36,blue);
 for(const [z,s,xs] of [[-11.87,1,[-1.63,3.7,6.68]],[-12.13,-1,[-1.63,3.7,6.68]],[-19.74,1,[-.55,2.51,5.57]]]){
  for(const x of xs){
   bar(x,4,z,1.65,1.99,.08,blue);
   B.box(x,4.12,z+s*.059,1.46,1.76,.046,L.glass,s===1&&z>-12?0xf8b14e:0x9dbab2,{em:.46});
   bar(x,4.12,z+s*.098,.072,1.76,.058,cream);
   bar(x,5.24,z+s*.098,1.46,.071,.058,cream);
   bar(x,3.99,z+s*.08,1.82,.108,.31,cream);
   if(z<-12)for(const j of [-1,1])B.box(x+j*.74,4.08,z+s*.164,.223,1.92,.066,L.cloth,0xeacc9d)
  }
 }
 B.with(2,()=>{
  // Painted kitchen walls, tiled backsplash, recessed doors, tea jars.
  B.box(3,3.22,-19.749,11.5,3.11,.042,L.plaster,0xe9cca2);
  B.box(8.737,3.22,-16,.046,3.11,7.68,L.plaster,0xebdabe);
  B.box(-2.737,3.22,-16,.046,3.11,7.68,L.plaster,0xebdabe);
  B.box(8.694,4.08,-16,.03,.86,6.45,L.tileBlue,0xecdfca);
  B.box(7.98,4.14,-16,.99,.076,6.43,L.ashlar,0xffedce);
  for(let j=0;j<8;j++){
   const z=-18.76+j*.79;
   bar(7.517,3.29,z,.042,.772,.73,0x609988);
   bar(7.489,3.36,z,.032,.642,.618,blue);
   B.box(7.448,3.9,z+.187,.078,.049,.054,L.metal,0xf7c057)
  }
  for(const y of [4.89,5.42])bar(8.466,y,-17.4,.48,.062,3.39);
  for(let j=0;j<8;j++){
   const z=-18.72+.395*j,h=.18+.042*(j%3);
   B.cyl(8.43,4.952,z,.122,h,10,L.terracotta,[0xffc689,0x62a299,0xeadcb1][j%3],{r1:.095});
   B.cyl(8.43,4.952+h,z,.11,.036,10,L.woodTrim,oak)
  }
  for(const z of [-17.67,-16.33]){
   bar(-2.256,3.29,z,.067,2.13,1.28,0x70412a);
   for(const y of [3.47,4.47])bar(-2.208,y,z,.032,.8,1.08,0xb37b46);
   B.box(-2.17,4.31,z,.105,.074,.074,L.metal,0xe6b659)
  }
  B.box(4.4,3.205,-16.5,2.85,.01,2.99,L.carpet,0xb44f39);
  for(const x of [3.518,5.282])band(x,3.748,-16.5,.03,.195,1.105,cream);
  for(const z of [-17.056,-15.944])band(4.4,3.748,z,1.74,.195,.03,cream);
  for(const z of [-13.3,-15.8,-18.7]){
   bar(3,6.215,z,11.67,.19,.185);
   B.beam([3,6.2,z],[3,5.72,z],.024,.024,L.metal,iron);
   B.cyl(3,5.63,z,.286,.216,16,L.metal,0x536761,{r1:.06});
   B.box(3,5.56,z,.22,.085,.22,L.cloth,0xffda90,{em:1.4,skip:''})
  }
  for(const z of [-19,-17,-15,-13])bar(3,2.83,z,11.68,.18,.145);
  for(const x of [-1.91,1.7,6.53])B.box(x,2.72,-18.71,.64,.15,.22,L.cloth,0xffc16b,{em:1,skip:''});
  for(const z of [-13.5,-15,-16.5,-18]){
   B.cyl(-2.18,low,z,.31,.19,10,L.terracotta,0xae653d,{r1:.44});
   B.cyl(-2.18,low+.19,z,.44,.53,10,L.terracotta,0xd4945d,{r1:.27});
   B.cyl(-2.18,low+.72,z,.24,.18,10,L.terracotta,0xc9764c);
   B.cyl(-2.18,low+.90,z,.261,.053,10,L.woodTrim,oak)
  }
 })
}
