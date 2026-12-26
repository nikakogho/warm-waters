// Cloth shape: smooth noise, garment folds (geometry), voxel ambient occlusion for whole characters, and the packed scan array the material reads.
import * as THREE from 'three';
const fr=x=>x-Math.floor(x),h3=(x,y,z)=>{x=fr(x*.1031+.11);y=fr(y*.1030+.37);z=fr(z*.0973+.71);const d=x*(y+33.33)+y*(z+33.33)+z*(x+33.33);x+=d;y+=d;z+=d;return fr((x+y)*z)},sm=t=>t*t*(3-2*t),mx=(a,b,t)=>a+(b-a)*t;
export const vn=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=sm(x-X),v=sm(y-Y),w=sm(z-Z),g=(a,b,c)=>h3(X+a,Y+b,Z+c);return mx(mx(mx(g(0,0,0),g(1,0,0),u),mx(g(0,1,0),g(1,1,0),u),v),mx(mx(g(0,0,1),g(1,0,1),u),mx(g(0,1,1),g(1,1,1),u),v),w)};
export const G=(x,s)=>Math.exp(-x*x/(2*s*s)),puff=x=>Math.abs(Math.sin(x))*1.6-1; // rounded ridges, tight creases
const push=(q,r,d)=>{const x=q[0]-r.x,z=q[2]-r.z,l=Math.hypot(x,z)||1;q[0]+=x/l*d;q[2]+=z/l*d;return q};
// amp 1 = combat trousers / field jacket. Loft callbacks (q,t,ring): t 0 = outer side, PI/2 = back, 3PI/2 = front.
export const legFold=(amp=1,seed=0)=>(q,t,r)=>{const y=q[1],s=Math.sin(t),c=Math.cos(t),b=Math.max(0,s),f=Math.max(0,-s),n=vn(c*1.4+seed,y*7,s*1.4+5),m=vn(c*2.6+seed,y*13,s*2.6+9);
 return push(q,r,amp*(G(y-.315,.05)*.0085*puff(y*58+1.5*Math.sin(t+.6)+3*n)+G(y-.50,.055)*(.2+b)*.0075*puff(y*66+1.6*c+2*n)+G(y-.475,.05)*f*.007+G(y-.585,.05)*f*.0035*puff(y*50+2*t+n*2)+G(y-.85,.06)*.005*puff(y*34+2*t+2*n)+G(y-.69,.10)*.0032*puff(y*24-t+4*n)+(n-.5)*.010+(m-.5)*.006))};
export const armFold=(amp=1,seed=0)=>(q,t,r)=>{const y=q[1],s=Math.sin(t),c=Math.cos(t),f=Math.max(0,-s),n=vn(c*1.4+seed,y*8,s*1.4+3),m=vn(c*2.6+seed,y*15,s*2.6+1);
 return push(q,r,amp*(G(y-1.150,.05)*(.25+f)*.0065*puff(y*68+1.5*c+2*n)+G(y-.965,.04)*.0055*puff(y*66+1.4*Math.sin(t+1)+2.5*n)+G(y-1.36,.045)*.0045*puff(y*40+2*t+2*n)+G(y-1.25,.05)*.003*puff(y*34-t+3*n)+(n-.5)*.007+(m-.5)*.0045)*(y>1.44?.3:1))};
export const torsoFold=(amp=1,seed=0)=>(q,t,r)=>{const y=q[1],s=Math.sin(t),c=Math.cos(t),n=vn(c*2+seed,y*7,s*2+7),m=vn(c*4+seed,y*13,s*4+2);
 return push(q,r,amp*(G(y-1.05,.045)*.0065*puff(y*46+1.8*Math.sin(2*t)+2.5*n)+c*c*G(y-1.24,.09)*.005*puff(y*32+3*t+2*n)+G(y-.93,.03)*.005*Math.sin(t*9+5*n)+G(y-1.36,.04)*.003*puff(y*30+2*t+2*n)+(n-.5)*.010+(m-.5)*.005))};
// ---- ambient occlusion: voxelise the character in a spread pose (arms and legs moved apart), then march a few directions per vertex ----
const OFFS=new Float32Array(33*3);for(const[b,x]of[[8,.16],[9,.24],[10,.24],[11,.24],[12,.24],[13,.24],[21,.05],[22,.08],[23,.08],[24,.08]]){OFFS[b*3]=x;OFFS[(b<14?b+7:b+4)*3]=-x}
const DIR=[];for(let i=0;i<22;i++){const y=1-(i+.5)/11,r=Math.sqrt(1-y*y),a=i*2.39996;DIR.push([Math.cos(a)*r,y,Math.sin(a)*r])}
const CELL=.0115,GX=140,GY=184,GZ=84,vox=new Uint8Array(GX*GY*GZ);
export function bakeAO(P,N,C,I,si,sw,power=.9){vox.fill(0);const n=P.length/3,Q=new Float32Array(P.length),gun=new Uint8Array(n);
 for(let i=0;i<n;i++){let x=P[i*3];for(let k=0;k<4;k++){const b=si[i*4+k],w=sw[i*4+k];x+=OFFS[b*3]*w;if(w>.5&&(b===29||b===30))gun[i]=1}Q[i*3]=x/CELL+GX/2;Q[i*3+1]=P[i*3+1]/CELL+4;Q[i*3+2]=P[i*3+2]/CELL+GZ/2-3}
 const set=(x,y,z)=>{x|=0;y|=0;z|=0;if(x>=0&&y>=0&&z>=0&&x<GX&&y<GY&&z<GZ)vox[x+GX*(y+GY*z)]=1};
 for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;if(gun[I[i]])continue;const e=Math.max(Math.hypot(Q[b]-Q[a],Q[b+1]-Q[a+1],Q[b+2]-Q[a+2]),Math.hypot(Q[c]-Q[a],Q[c+1]-Q[a+1],Q[c+2]-Q[a+2])),s=Math.min(24,Math.ceil(e*1.1))||1;
  for(let u=0;u<=s;u++)for(let v=0;v<=s-u;v++){const p=u/s,q=v/s,o=1-p-q;set(Q[a]*o+Q[b]*p+Q[c]*q,Q[a+1]*o+Q[b+1]*p+Q[c+1]*q,Q[a+2]*o+Q[b+2]*p+Q[c+2]*q)}}
 const ST=[[2.2,1],[3.6,.8],[5.6,.55],[8.5,.3]];
 for(let i=0;i<n;i++){if(gun[i])continue;const nx=N[i*3],ny=N[i*3+1],nz=N[i*3+2],x=Q[i*3]+nx*1.1,y=Q[i*3+1]+ny*1.1,z=Q[i*3+2]+nz*1.1;let o=0,t=0;for(const d of DIR){const k=d[0]*nx+d[1]*ny+d[2]*nz;if(k<.22)continue;t+=k;for(const[s,w]of ST){const X=x+d[0]*s|0,Y=y+d[1]*s|0,Z=z+d[2]*s|0;if(X>=0&&Y>=0&&Z>=0&&X<GX&&Y<GY&&Z<GZ&&vox[X+GX*(Y+GY*Z)]){o+=k*w;break}}}
  const a=Math.max(.22,1-power*(t?o/t:0));C[i*3]*=a;C[i*3+1]*=a;C[i*3+2]*=a}}
// ---- scans packed into one array texture (one sampler): RG normal, B albedo detail (0.5 = average), A roughness detail (0.5 = average) ----
export const LAYER={cotton:0,wool:1,cordura:2,leather:3,metal:4,paint:5,skin:6,knit:7,folds:8,molle:9,flat:10,hair:11};
const NL=12,SRC=[['fabric_camo',.264],['fabric_wool',.27],['fabric_denim',.10],['leather',.4],['metal_worn',.5],['metal_painted',1]];
export const SCALE=[1/.264,1/.27,1/.10,1/.4,1/.5,1,1/.06,1/.024,1/.46,1/.2,1,1/.09];
const arr=(size,data)=>{const t=new THREE.DataArrayTexture(data,size,size,NL);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=size>1?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.generateMipmaps=size>1;t.anisotropy=8;t.needsUpdate=true;return t};
export const scans={uScan:{value:arr(1,new Uint8Array(NL*4).fill(128))}};
let bound=false;
export function bindScans(mats,size=1024){if(bound)return;bound=true;const L=size*size*4,D=new Uint8Array(L*NL).fill(128),cv=document.createElement('canvas');cv.width=cv.height=size;const g=cv.getContext('2d',{willReadFrequently:true});
 const px=t=>{if(!t?.image)return null;g.drawImage(t.image,0,0,size,size);return g.getImageData(0,0,size,size).data};
 SRC.forEach(([slot,m],l)=>{const s=mats?.get?.(slot);if(!s)return;SCALE[l]=1/(s.size||m);const o=l*L,put=(d,f)=>{if(d)for(let y=0;y<size;y++)for(let x=0;x<size;x++)f((y*size+x)*4,o+((size-1-y)*size+x)*4,d)}; // flipped: v up
  put(px(s.normal),(i,j,d)=>{D[j]=d[i];D[j+1]=d[i+1]});
  const avg=(d,f)=>{let a=0,n=0;for(let i=0;i<d.length;i+=64){a+=f(d,i);n++}return a/n||1},lum=(d,i)=>((d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255)**2.2,rg=(d,i)=>d[i+1]/255;
  let d=px(s.albedo);if(d){const a=avg(d,lum);put(d,(i,j,d)=>{D[j+2]=Math.min(255,lum(d,i)/a*128)})}d=px(s.orm);if(d){const a=avg(d,rg);put(d,(i,j,d)=>{D[j+3]=Math.min(255,rg(d,i)/a*128)})}});
 // procedural layers from a tileable height field (metres): skin pores, rib knit, cloth creases, webbing
 const per=(x,y,p,s,p2=p)=>{const X=Math.floor(x),Y=Math.floor(y),u=sm(x-X),v=sm(y-Y),w=(q,p)=>((q%p)+p)%p,k=(a,b)=>h3(w(X+a,p)+s*17.3,w(Y+b,p2)+s*3.1,s);return mx(mx(k(0,0),k(1,0),u),mx(k(0,1),k(1,1),u),v)};
 const proc=(l,metres,H,B,A)=>{const o=l*L,h=new Float32Array(size*size),t=metres/size;for(let y=0;y<size;y++)for(let x=0;x<size;x++)h[y*size+x]=H(x/size,y/size);const e=size-1;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x,j=o+i*4,dx=(h[y*size+(x+1&e)]-h[y*size+(x-1&e)])/(2*t),dy=(h[(y+1&e)*size+x]-h[(y-1&e)*size+x])/(2*t),k=1/Math.sqrt(1+dx*dx+dy*dy);D[j]=128-dx*k*127;D[j+1]=128-dy*k*127;if(B)D[j+2]=Math.max(0,Math.min(255,128*B(x/size,y/size,h[i])));if(A)D[j+3]=Math.max(0,Math.min(255,128*A(x/size,y/size,h[i])))}};
 proc(LAYER.skin,.06,(u,v)=>-.00016*Math.pow(1-Math.abs(per(u*64,v*64,64,1)-.5)*2,5)+.0003*per(u*12,v*12,12,2),(u,v)=>.86+.28*per(u*9,v*9,9,3)-.10*Math.pow(per(u*64,v*64,64,1),3),(u,v)=>.85+.3*per(u*20,v*20,20,4));
 proc(LAYER.knit,.045,(u,v)=>.0011*Math.abs(Math.sin(u*Math.PI*12))+.0004*Math.sin(v*Math.PI*36+2.6*Math.abs(Math.sin(u*Math.PI*12))),(u,v)=>.72+.42*Math.abs(Math.sin(u*Math.PI*12)));
 const crease=(u,v)=>{const wx=per(u*4,v*4,4,5)-.5,wy=per(u*4,v*4,4,6)-.5,r=(f,g,s,w)=>Math.pow(1-Math.abs(per(u*f+wx*w,v*g+wy*w,f,s,g)*2-1),3);return .0052*r(4,7,7,1.6)+.0030*r(8,11,8,1.4)+.0013*r(16,19,9,1.2)+.0025*per(u*8,v*8,8,10)};
 proc(LAYER.folds,.46,crease,(u,v,h)=>.80+h*34);
 proc(LAYER.molle,.2,(u,v)=>{const y=fr(v*4),x=fr(u*5),on=sm(Math.min(1,Math.max(0,Math.min(y-.10,.62-y)/.035))),st=on*(1-sm(Math.min(1,Math.abs(x-.5)/.07)));return on*.0019-st*.0013+.00012*Math.sin(v*2*Math.PI*160)*on+.0001*Math.sin(u*2*Math.PI*150)},(u,v)=>{const y=fr(v*4),x=fr(u*5),on=y>.10&&y<.62;return on?1.12-.35*(Math.abs(x-.5)<.045):y<.10||y<.70?.62:.9});
 proc(LAYER.hair,.09,(u,v)=>.0011*per(u*48+1.5*per(u*4,v*3,4,13,3),v*3,48,11)+.0005*per(u*110,v*5,110,12),(u,v)=>.45+.75*per(u*48+1.5*per(u*4,v*3,4,13,3),v*3,48,11)+.35*per(u*110,v*5,110,12),(u,v)=>.8+.4*per(u*48,v*3,48,14));
 scans.uScan.value.dispose();scans.uScan.value=arr(size,D)}
