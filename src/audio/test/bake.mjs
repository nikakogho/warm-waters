// node src/audio/test/bake.mjs : bakes every sound in Node and checks NaN, clipping, seams, spectrum, loudness gain and time.
import {SOUNDS} from '../registry.js';import {bake} from '../bank.js';import {SR} from '../dsp.js';
let bad=0,total=0,ms=0;const rows=[];
function centroid(x){const n=4096;let best=0,o=0;for(let i=0;i+n<=Math.max(n,x.length);i+=n){let e=0;for(let j=0;j<n;j++)e+=(x[i+j]||0)**2;if(e>best){best=e;o=i}}let num=0,den=0;for(let k=2;k<n/2;k*=1.06){const w=2*Math.PI*k/n;let a=0,b=0;for(let j=0;j<n;j++){const v=(x[o+j]||0)*(.5-.5*Math.cos(2*Math.PI*j/n));a+=v*Math.cos(w*j);b+=v*Math.sin(w*j)}const p=(a*a+b*b)*k;num+=p*Math.log(k*SR/n);den+=p}return Math.exp(num/den)}
for(const s of SOUNDS.values())for(let i=0;i<s.variants;i++){const t=performance.now(),b=bake(s.name,i),d=performance.now()-t;ms+=d;total+=b.sec*b.ch.length;const x=b.ch[0];const e=[];
 let nan=0,dc=0;for(const c of b.ch)for(const v of c){if(!Number.isFinite(v))nan++;dc+=v}dc/=x.length*b.ch.length;
 if(nan)e.push('NaN');if(b.peak>1)e.push('CLIP');if(b.peak<.05)e.push('QUIET');if(Math.abs(dc)>.02)e.push('DC '+dc.toFixed(3));const pk=b.peak*b.gain;if(pk>1.6)e.push('HOT '+pk.toFixed(2));
 if(s.loop){let m=0;for(let j=1;j<x.length;j++)m=Math.max(m,Math.abs(x[j]-x[j-1]));if(Math.abs(x[0]-x[x.length-1])>m*1.05)e.push('SEAM')}
 else if(Math.abs(x[x.length-1])>.02)e.push('TAILCLICK');if(e.length)bad++;
 if(!i||e.length||d>150)rows.push([s.name+'#'+i,b.sec.toFixed(2)+'s',s.db+'dB','pk '+(20*Math.log10(pk)).toFixed(1),'fc '+centroid(x).toFixed(0),d.toFixed(0)+'ms',e.join(' ')].join('\t'))}
console.log(rows.join('\n'));console.log(`${SOUNDS.size} sounds, ${total.toFixed(0)} s of audio, baked in ${ms.toFixed(0)} ms, problems: ${bad}`);process.exit(bad?1:0);
