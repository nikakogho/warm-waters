// The real ground of Gudauri (Copernicus GLO-30, 30 m radar heights; made by tools/geo/winter.py): real(x,z) -> metres in the slope's own frame, east x, south z, out to 33 km.
// Origin 42.4804 N, 44.48216 E, height 0 = 2267 m above the sea. Smaller things than 50 m are not in the data: they are added in land.js.
const cl=(v,a,b)=>v<a?a:v>b?b:v,buf=await(await fetch(new URL('./heights.bin',import.meta.url))).arrayBuffer();
const NEAR={st:25,R:5000,k:.1},FAR={st:100,R:33000,k:.2};{let o=0;for(const g of[NEAR,FAR]){g.n=2*g.R/g.st+1;g.H=new Int16Array(buf,o,g.n*g.n);o+=g.H.byteLength}}
const w=(t,o)=>{const s=1-t;o[0]=s*s*s/6;o[1]=(3*t*t*t-6*t*t+4)/6;o[2]=(3*s*s*s-6*s*s+4)/6;o[3]=t*t*t/6},wx=[0,0,0,0],wz=[0,0,0,0];
// cubic B-spline close by (no corners for skis), straight lines far away (peaks keep their height)
const near=(x,z)=>{const{st,R,k,n,H}=NEAR,X=cl((x+R)/st,1,n-3),Z=cl((z+R)/st,1,n-3),i=X|0,j=Z|0;w(X-i,wx);w(Z-j,wz);let h=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++)h+=H[(j+q-1)*n+i+p-1]*wx[p]*wz[q];return h*k};
const flat=({st,R,k,n,H},x,z)=>{const X=cl((x+R)/st,0,n-1.001),Z=cl((z+R)/st,0,n-1.001),i=X|0,j=Z|0,a=X-i,b=Z-j,q=j*n+i;return((H[q]*(1-a)+H[q+1]*a)*(1-b)+(H[q+n]*(1-a)+H[q+n+1]*a)*b)*k};
export function real(x,z){const d=Math.max(Math.abs(x),Math.abs(z));if(d<1500)return near(x,z);if(d<1900){const k=(d-1500)/400;return near(x,z)*(1-k)+flat(NEAR,x,z)*k}if(d<4500)return flat(NEAR,x,z);if(d>4900)return flat(FAR,x,z);const k=(d-4500)/400;return flat(NEAR,x,z)*(1-k)+flat(FAR,x,z)*k}
