// Tiny offline DSP kit. Everything here is pure maths on Float32Arrays, so recipes also run in Node and in tests.
export const SR=44100,TAU=Math.PI*2;
export const rng=s=>{s=(s*2654435761)>>>0||1;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const buf=sec=>new Float32Array(Math.max(1,Math.round(sec*SR)));
export const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const ad=(t,a,d)=>t<a?t/a:Math.exp(-(t-a)/d);            // linear attack, exponential decay
export const bump=(t,at,w)=>Math.exp(-(((t-at)/w)**2));
export function noise(sec,r,color='white'){const x=buf(sec);let a=0,b=0,c=0;
 for(let i=0;i<x.length;i++){const w=r()*2-1;if(color==='white')x[i]=w;else if(color==='pink'){a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;x[i]=(a+b+c+w*.1848)*.25}else{a=(a+.02*w)/1.02;x[i]=a*3.5}}return x}
export function env(x,f){for(let i=0;i<x.length;i++)x[i]*=f(i/SR);return x}
export function gain(x,g){for(let i=0;i<x.length;i++)x[i]*=g;return x}
export function mix(d,s,at=0,g=1){const o=Math.round(at*SR),n=Math.min(s.length,d.length-o);for(let i=Math.max(0,-o);i<n;i++)d[o+i]+=s[i]*g;return d}
export function drive(x,k){const n=1/Math.tanh(k);for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]*k)*n;return x}
export function fade(x,a=.002,b=.01){const n=x.length,A=Math.min(n,a*SR|0),B=Math.min(n,b*SR|0);for(let i=0;i<A;i++)x[i]*=i/A;for(let i=0;i<B;i++)x[n-1-i]*=i/B;return x}
export function peak(x){let p=0;for(let i=0;i<x.length;i++){const a=Math.abs(x[i]);if(a>p)p=a}return p}
export function norm(x,to=.9){const p=peak(x);return p>1e-9?gain(x,to/p):x}
// RBJ biquad, in place. f may be a function of time (coefficients refreshed every 32 samples).
export function filt(x,type,f,q=.707,db=0){const fn=typeof f==='function'?f:null;let b0,b1,b2,a1,a2,x1=0,x2=0,y1=0,y2=0;
 const set=F=>{const w=TAU*clamp(F,15,SR*.47)/SR,c=Math.cos(w),s=Math.sin(w),al=s/(2*q),A=10**(db/40);let a0;
  if(type==='lp'){b1=1-c;b0=b2=b1/2;a0=1+al;a1=-2*c;a2=1-al}else if(type==='hp'){b1=-(1+c);b0=b2=(1+c)/2;a0=1+al;a1=-2*c;a2=1-al}
  else if(type==='bp'){b0=al;b1=0;b2=-al;a0=1+al;a1=-2*c;a2=1-al}else if(type==='pk'){b0=1+al*A;b1=-2*c;b2=1-al*A;a0=1+al/A;a1=-2*c;a2=1-al/A}
  else{const k=2*Math.sqrt(A)*al;b0=A*(A+1+(A-1)*c+k);b1=-2*A*(A-1+(A+1)*c);b2=A*(A+1+(A-1)*c-k);a0=A+1-(A-1)*c+k;a1=2*(A-1-(A+1)*c);a2=A+1-(A-1)*c-k} // high shelf
  b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0};
 set(fn?fn(0):f);for(let i=0;i<x.length;i++){if(fn&&!(i&31))set(fn(i/SR));const v=x[i],y=b0*v+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}return x}
export function tone(sec,f,a,shape=Math.sin){const x=buf(sec);let p=0;for(let i=0;i<x.length;i++){const t=i/SR;p+=TAU*(typeof f==='function'?f(t):f)/SR;x[i]=shape(p)*a(t)}return x}
// Sum of decaying partials [freq,tau,amp]: struck wood, metal, glass.
export function modes(sec,list,r=null,jit=0){const x=buf(sec);for(const[f0,tau,a]of list){const f=f0*(r?1+(r()*2-1)*jit:1);if(f>SR*.45)continue;const w=TAU*f/SR,k=Math.exp(-1/(tau*SR)),c=2*Math.cos(w)*k,k2=k*k;let y1=0,y2=-a*Math.sin(w)/k;
  const n=Math.min(x.length,Math.ceil(tau*9*SR));for(let i=0;i<n;i++){const y=c*y1-k2*y2;x[i]+=y;y2=y1;y1=y}}return x}
export function burst(sec,r,type,f,q,tau,att=.0006){return env(filt(noise(sec,r),type,f,q),t=>ad(t,att,tau))}
// Karplus-Strong plucked string with fractional tuning and body tone.
export function pluck(sec,f,r,{bright=.5,damp=.996,pos=.2}={}){const x=buf(sec),per=SR/f-.5,N=Math.floor(per),fr=per-N,d=new Float32Array(N+2);let lp=0;for(let i=0;i<N+2;i++){lp+=(r()*2-1-lp)*bright;d[i]=lp}
 const P=Math.max(1,N*pos|0),e=d.slice();for(let i=0;i<d.length;i++)d[i]=e[i]-e[(i+P)%d.length]*.8;
 let w=0,last=0,ap=0,apx=0;const L=N+1,c=(1-fr)/(1+fr);for(let i=0;i<x.length;i++){const v=d[w];const av=(v+last)*.5*damp;last=v;const y=c*(av-ap)+apx;apx=av;ap=y;d[w]=y;w=(w+1)%L;x[i]=v}return x}
// Wordless voice: glottal pulses through moving formants. keys=[[t,[F1..F4]],...]
export function voice(sec,r,{f0,amp,keys,breath=.05,rasp=0,tract=1,bw=[80,100,150,220]}){const n=Math.round(sec*SR),src=new Float32Array(n),out=new Float32Array(n);let p=0,prev=0,jit=0,shim=1;
 for(let i=0;i<n;i++){const t=i/SR;p+=f0(t)*(1+jit)/SR;if(p>=1){p-=1;jit=(r()*2-1)*(.012+rasp*.09);shim=1-r()*(.08+rasp*.5)}
  const g=p<.42?.5-.5*Math.cos(Math.PI*p/.42):p<.6?Math.cos(Math.PI/2*(p-.42)/.18):0,d=(g-prev)*14;prev=g;src[i]=(d*shim+(r()*2-1)*breath*(.35+g))*amp(t)}
 const F=(k,t)=>{let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const a=keys[i],b=keys[Math.min(i+1,keys.length-1)],u=b[0]>a[0]?clamp((t-a[0])/(b[0]-a[0]),0,1):0;return lerp(a[1][k],b[1][k],u)*tract};
 const G=[1,.75,.4,.25];for(let k=0;k<4;k++){const y=filt(src.slice(),'bp',t=>F(k,t),F(k,0)/bw[k]);mix(out,y,0,G[k])}return fade(out,.004,.03)}
// Turns n+f seconds into a seamless n second loop with an equal-power seam.
export function loopify(x,f){const F=Math.round(f*SR),n=x.length-F,y=x.slice(0,n);for(let i=0;i<F;i++){const u=i/F;y[i]=x[i]*Math.sin(u*Math.PI/2)+x[n+i]*Math.cos(u*Math.PI/2)}return y}
// Approximate K-weighted loudness in dB. win>0: loudest window (one-shots); win=0: whole signal (loops).
export function loudness(chs,win=.1,sr=SR){let best=0;const ks=(Array.isArray(chs)?chs:[chs]).map(c=>{const y=filt(filt(c.slice(),'hp',50*SR/sr,.6),'hs',1500*SR/sr,.707,4);return y}),n=ks[0].length,W=win?Math.min(n,Math.round(win*sr)):n;
 const L=win?Math.round(win*sr):n;let s=0;for(let i=0;i<n;i++){for(const k of ks)s+=k[i]*k[i];if(i>=W)for(const k of ks)s-=k[i-W]*k[i-W];if(s>best&&(i>=W-1))best=s}return 10*Math.log10(best/L/(ks.length>1?ks.length:1)+1e-12)}
