// Painted foliage cards: twigs with many small, shaded, veined leaves. One 1024 px array layer per species, alpha cut.
import * as THREE from 'three';
import {FOLIAGE} from './textures.js';
import {rng} from './geo.js';
const N=1024;
const SHAPES={ // half outline of a leaf, x sideways, y along; unit length 1
 plane:[[.05,.02],[.18,.05],[.42,.02],[.34,.2],[.58,.3],[.36,.42],[.46,.66],[.2,.62],[0,1]],
 fig:[[.06,0],[.3,.06],[.36,.2],[.26,.34],[.44,.5],[.24,.56],[.2,.8],[0,1]],
 grape:[[.05,.02],[.36,.0],[.5,.2],[.4,.32],[.5,.52],[.28,.62],[.2,.8],[0,1]],
 oval:[[.14,.16],[.24,.42],[.18,.72],[0,1]],small:[[.2,.2],[.28,.5],[.16,.82],[0,1]]};
export function foliageArray(renderer,size=N){const n=FOLIAGE.length,D=new Uint8Array(size*size*4*n),c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true}),o=document.createElement('canvas');o.width=o.height=size;const og=o.getContext('2d',{willReadFrequently:true});
 const avg=[];
 FOLIAGE.forEach((kind,li)=>{const r=rng(li*91+7);g.clearRect(0,0,N,N);g.lineCap='round';
  const hsl=(h,s,l)=>`hsl(${h} ${Math.max(0,s)}% ${Math.max(2,l)}%)`;
  const leaf=(x,y,l,a,sh,h,s,li,fold=0)=>{g.save();g.translate(x,y);g.rotate(a);const w=l*(.8+r()*.35)*(1-.55*Math.abs(fold)),P=SHAPES[sh];g.beginPath();g.moveTo(0,0);let px=0,py=0;for(const[u,v]of P){g.quadraticCurveTo((px+u)*.5*w*1.12,-(py+v)*.5*l,u*w,-v*l);px=u;py=v}for(let i=P.length-2;i>=0;i--){const[u,v]=P[i];g.lineTo(-u*w,-v*l)}g.closePath();
   const q=g.createLinearGradient(-w*.5,0,w*.5,0);q.addColorStop(0,hsl(h,s,li*(1.16+fold*.2)));q.addColorStop(.5,hsl(h,s,li*.94));q.addColorStop(1,hsl(h,s-3,li*(.78-fold*.2)));g.fillStyle=q;g.fill();g.save();g.clip();g.strokeStyle=hsl(h-8,s-8,li*1.45);g.globalAlpha=.55;g.lineWidth=Math.max(.7,l*.022);g.beginPath();g.moveTo(0,0);g.lineTo(0,-l);for(let k=1;k<5;k++){const v=-l*k*.17;for(const e of[-1,1]){g.moveTo(0,v);g.lineTo(e*w*.45,v-l*.17)}}g.stroke();if(r()<.25){g.globalAlpha=.5;g.fillStyle=hsl(38,45,30);g.beginPath();g.arc((r()-.5)*w*.6,-l*r(),l*.07,0,7);g.fill()}g.restore();g.restore()};
  const twig=(x,y,a,l,w,fn,d=0)=>{let px=x,py=y;const n=Math.max(4,l/26|0);for(let i=1;i<=n;i++){a+=(r()-.5)*.22;const qx=px+Math.sin(a)*l/n,qy=py-Math.cos(a)*l/n;g.strokeStyle=hsl(28,24,17+r()*8);g.lineWidth=Math.max(1.4,w*(1-i/n*.75));g.beginPath();g.moveTo(px,py);g.lineTo(qx,qy);g.stroke();fn(qx,qy,a,i/n,d);px=qx;py=qy}};
  // broadleaf spray: main twig with side twigs, back leaves dark, front leaves lit
  const spray=(sh,len,h,s,l,dens,spread=1)=>{for(const pass of[0,1,2]){const li=l*(.5+.3*pass);twig(512,1000,(r()-.5)*.2,820,11-pass*2,(x,y,a,t)=>{if(t<.12)return;for(const e of[-1,1]){if(r()<.78*dens)twig(x,y,a+e*(.7+r()*.55)*spread,(330-t*190)*(.7+r()*.5),4,(u,v,b)=>{for(let k=0;k<2;k++)leaf(u+(r()-.5)*14,v+(r()-.5)*14,len*(.62+r()*.62),b+(r()-.5)*2.6+(r()<.5?-.7:.7),sh,h+(r()-.5)*16,s+(r()-.5)*12,li*(.8+r()*.4),(r()-.5)*1.4)})}leaf(x,y,len*(.7+r()*.5),a+(r()-.5)*2.4,sh,h+(r()-.5)*14,s,li,(r()-.5))})}};
  // One stem with open forks. Keep the same gaps in every light pass:
  // independent dense silhouettes fill the negative space at lower mips.
  function forked(plane){
   const shape=plane?'plane':'small',len=plane?63:47;
   for(let pass=0;pass<3;pass++){
    const base=(plane?27:25)*[.59,.94,1.28][pass];
    // Stagger the two banks so that an opposing pair never looks mirrored.
    const start=plane?1003:993;
    let last=-1;
    twig(512,start,-.07+.055*pass,795+pass*24,11-pass*2,(x,y,a,t)=>{
     const level=Math.floor(t*9);
     if(level<1||level===last)return;
     last=level;
     for(const side of [-1,1]){
      if((level===3&&side<0)||(level===6&&side>0))continue;
      const angle=side*(.59+.58*Math.abs(Math.sin(level*8+side)))+a*.31;
      const length=(478-t*253)*(.76+.24*Math.cos(level*4.2+side))*(.94+r()*.11);
      twig(x,y+side*16,angle,length,5,(u,v,b,f)=>{
       if(f<.14)return;
       const blade=(theta,scale)=>{
        const size=len*scale*(.78+r()*.49);
        if(Math.min(u,v,N-u,N-v)<size) return;
        leaf(u,v,size,theta,shape,(plane?82:94)+r()*17-8,
         (plane?35:29)+r()*13-6,base*(.78+.32*f+.15*r()),r()*1.36-.68)
       };
       blade(b+(r()-.5)*2.5,1);
       if(f>.37)blade(b+side*(.5+r()),.95);
       if(f>.76||!plane)blade(b-side*(.4+r()),.83)
      })
     }
    })
   }
  }
  if(kind==='plane')forked(true);
  else if(kind==='fig')spray('fig',112,92,32,29,.8);
  else if(kind==='shrubLeaf')forked(false);
  else if(kind==='dry')spray('oval',44,38,36,34,.7);
  else if(kind==='cypressSpray'){for(const pass of[0,1,2])for(let i=0;i<70;i++){const y0=1010-r()*620,x0=512+(r()-.5)*200*(1-(1010-y0)/900),a0=(r()-.5)*1.5+(x0-512)/420;twig(x0,y0,a0*.7,240+r()*260,3,(x,y,a)=>{for(let k=0;k<5;k++){const q=a+(r()-.5)*1.7,ll=20+r()*26;g.strokeStyle=hsl(100+r()*26,20+r()*12,(9+pass*6)*(.8+r()*.5));g.lineWidth=3.4+r()*2.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(q)*ll,y-Math.cos(q)*ll);g.stroke()}})}}
  else if(kind==='grape'||kind==='ivy'){const gr=kind==='grape';for(const pass of[0,1,2]){if(pass===0)for(let i=0;i<7;i++)twig(r()*N,N+10,(r()-.5)*.5,1100,gr?9:5,()=>{});for(let i=0;i<(gr?210:560);i++){const x=r()*N,y=r()*N,w=.5+.5*Math.sin(x*.0123*Math.PI+Math.sin(y*.0061*Math.PI*2)*1.4);if(r()>w*1.1+.12+(pass===0?.1:0))continue;const ll=(gr?96:46)*(.6+r()*.6);for(const[ox,oy]of[[0,0],[N,0],[-N,0],[0,N],[0,-N]])if(x+ox>-120&&x+ox<N+120&&y+oy>-120&&y+oy<N+120){const st=r;leaf(x+ox,y+oy,ll,Math.PI+(r()-.5)*1.5,'grape',(gr?84:108)+(r()-.5)*22,(gr?38:26)+(r()-.5)*10,(gr?31:23)*(.48+pass*.28)*(.8+r()*.4),(r()-.5)*1.3)}}}}
  else if(kind==='blades'){for(let i=0;i<260;i++){const d=i/260,x=60+r()*(N-120),h=(300+r()*640)*(.7+.3*d),bx=(r()-.5)*260,w=4+r()*6,l=14+d*24,dry=r()<.28;const q=g.createLinearGradient(0,N,0,N-h);q.addColorStop(0,hsl(dry?46:74,24,l*.45));q.addColorStop(.6,hsl(dry?46:78+r()*14,dry?34:34,l));q.addColorStop(1,hsl(dry?44:66,dry?38:34,l*1.35));g.fillStyle=q;g.beginPath();g.moveTo(x-w,N);g.quadraticCurveTo(x-w*.7+bx*.1,N-h*.55,x+bx,N-h);g.quadraticCurveTo(x+w*.9+bx*.15,N-h*.5,x+w,N);g.fill();if(r()<.12){g.fillStyle=hsl(44,34,44);for(let k=0;k<9;k++){const t=.86+k*.016;g.beginPath();g.ellipse(x+bx*t*t+(k%2?5:-5),N-h*t,4,10,(k%2?.5:-.5),0,7);g.fill()}}}}
  else if(kind==='weeds'){for(const pass of[0,1,2])for(let i=0;i<13;i++){const x=120+r()*784;twig(x,N,(r()-.5)*.9,280+r()*560,6,(u,v,a,t)=>{for(const e of[-1,1])leaf(u,v,(92-t*50)*(.7+r()*.5),a+e*(1+r()*.5),'oval',84+(r()-.5)*26,30,(13+pass*7)*(.85+r()*.3),(r()-.5))})}}
  else if(kind==='flowers'){for(const pass of[0,1])for(let i=0;i<16;i++){const x=140+r()*744;twig(x,N,(r()-.5)*1.1,300+r()*480,6,(u,v,a,t)=>{for(const e of[-1,1])leaf(u,v,76*(.7+r()*.5),a+e*(1.1+r()*.4),'small',100+(r()-.5)*16,32,(15+pass*10)*(.85+r()*.3),(r()-.5));if(t>.72&&pass){for(let k=0;k<7;k++){g.fillStyle=hsl(354+r()*14,66,36+r()*20);g.beginPath();g.ellipse(u+(r()-.5)*54,v+(r()-.5)*54,15+r()*9,11+r()*6,r()*3,0,7);g.fill()}}})}}
  og.clearRect(0,0,size,size);og.drawImage(c,0,0,size,size);const I=og.getImageData(0,0,size,size).data,off=li*size*size*4;let R=0,G=0,B=0,k=0;for(let i=0;i<I.length;i+=4)if(I[i+3]>160){R+=I[i];G+=I[i+1];B+=I[i+2];k++}R/=k;G/=k;B/=k;avg.push(k/(size*size));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const s=((size-1-y)*size+x)*4,d=off+(y*size+x)*4,a=I[s+3];if(a<24){D[d]=R*.8;D[d+1]=G*.8;D[d+2]=B*.8;D[d+3]=0}else{D[d]=I[s];D[d+1]=I[s+1];D[d+2]=I[s+2];D[d+3]=a}}});
 const t=new THREE.DataArrayTexture(D,size,size,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t}
