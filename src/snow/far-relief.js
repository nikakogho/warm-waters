// Far heights around the winter slope: everything the player sees but never reaches. This is the one module to replace when real heights (Copernicus GLO-30) are there:
// give back the same function, far(x,z) -> metres in the slope's own frame, east x, south z, the lower lift station at 40.
import {ridged} from './mountains.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(x,a,b)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
// Mkinvartsveri (Kazbek): up the valley to the north, seen from the slope as one sharp summit
const PEAK={x:-2070,z:-7730,h:2150,r:2700};
// near(x,z): height of the slope's own land, box: how far it reaches
export function farRelief(near,{x0,x1,z0,z1}){return(x,z)=>{const out=Math.max(x0-x,x-x1,z0-z,z-z1),k=ss(out,0,520),y=near(cl(x,x0,x1),cl(z,z0,z1));if(out<0)return y-9;
 const r=Math.hypot(x,z),rg=ridged(x/2300+3.3,z/2300+1.7),north=ss(-z,500,1500),
  // the road's valley runs north-south, west of the slope, and opens to the south
  va=Math.abs(x+780+260*Math.sin(z/1500)+(z<-900?(z+900)*.10:0)),val=1-ss(va,260,1500);
 let f=-60+val*rg*60+(1-val)*(ss(r,700,3300)*(330+rg*1500)+rg*120);f+=north*(1-val)*rg*240;
 // the pass at the head of the valley and the peak behind it
 f+=ss(-z,1500,4200)*val*(170+rg*240);{const d=Math.hypot(x-PEAK.x,z-PEAK.z)/PEAK.r;if(d<1){const c=1-d,cone=Math.pow(c,1.55)*PEAK.h*(1+.10*(ridged(x/900+9,z/900)-.45)*Math.min(1,d*5));f=Math.max(f,120+cone)}}
 return mix(y-2,f,k)}}
