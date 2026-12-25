// Bus graph: sfx/amb/voice -> world (health/slow-mo lowpass, pause fade) \
//            music -> duck -> pause lowpass ------------------------------> sum -> limiter -> soft clip -> volume -> out
//            ui ---------------------------------------------------------/
import {rng} from './dsp.js';
export function impulse(ac,sec,kind,seed=5){const sr=ac.sampleRate,n=Math.round(sec*sr),b=ac.createBuffer(2,n,sr),r=rng(seed);
 for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;const tau=sec/(kind==='open'?4.2:5.2),pre=(kind==='street'?.006:kind==='open'?.09:.022)*sr;
  for(let i=pre|0;i<n;i++){const t=i/sr,k=kind==='hall'?.30*Math.exp(-t/1.1)+.05:kind==='street'?.55*Math.exp(-t/.25)+.08:.12;lp+=((r()*2-1)-lp)*k;d[i]=lp*Math.exp(-(t-pre/sr)/tau)*(kind==='open'?.22:1)}
  const E=kind==='street'?9:kind==='open'?7:6;for(let e=0;e<E;e++){const at=(kind==='street'?.007+r()*.06:kind==='open'?.13+e*.12+r()*.07:.012+r()*.05)*sr|0,w=(kind==='open'?.014:.0015)*sr|0,g=(kind==='open'?.9*Math.pow(.72,e):1.6*Math.pow(.85,e));let q=0;for(let i=0;i<w*4&&at+i<n;i++){q+=((r()*2-1)-q)*(kind==='open'?.16:.5);d[at+i]+=q*g*Math.exp(-i/w)}}
  for(let i=0,f=.05*sr|0;i<f;i++)d[n-1-i]*=i/f}return b}
export class Mixer{
 constructor(ac){this.ac=ac;const G=(v=1)=>{const g=ac.createGain();g.gain.value=v;return g};
  const F=f=>{const b=ac.createBiquadFilter();b.type='lowpass';b.frequency.value=f;b.Q.value=.5;return b};
  this.sum=G();this.lim=ac.createDynamicsCompressor();Object.entries({threshold:-9,knee:6,ratio:14,attack:.002,release:.16}).forEach(([k,v])=>this.lim[k].value=v);
  this.trim=G(.72);                                             // undoes Chrome's automatic make-up gain
  this.clip=ac.createWaveShaper();const n=2049,c=new Float32Array(n);for(let i=0;i<n;i++){const x=(i/(n-1)*2-1),a=Math.abs(x);c[i]=Math.sign(x)*(a<.7?a:.7+.27*Math.tanh((a-.7)/.27))}this.clip.curve=c;
  this.volume=G(0);this.sum.connect(this.lim).connect(this.trim).connect(this.clip).connect(this.volume).connect(ac.destination);
  this.worldLP=F(20000);this.world=G();this.worldLP.connect(this.world).connect(this.sum);
  this.sfx=G();this.amb=G();this.ambDuck=G();this.voice=G();this.sfx.connect(this.worldLP);this.amb.connect(this.ambDuck).connect(this.worldLP);this.voice.connect(this.worldLP);
  this.ui=G();this.ui.connect(this.sum);
  this.music=G();this.musicDuck=G();this.musicLP=F(20000);this.musicPause=G();this.music.connect(this.musicDuck).connect(this.musicLP).connect(this.musicPause).connect(this.sum);
  this.musicIn=G();this.musicSend=G(.34);this.musicIn.connect(this.music);const hall=ac.createConvolver();hall.buffer=impulse(ac,2.7,'hall',11);this.musicIn.connect(this.musicSend).connect(hall).connect(this.music);
  this.send=G();const street=ac.createConvolver(),open=ac.createConvolver();street.buffer=impulse(ac,1.15,'street',3);open.buffer=impulse(ac,1.9,'open',7);
  this.street=G(.5);this.open=G(.5);this.send.connect(street).connect(this.street).connect(this.worldLP);this.send.connect(open).connect(this.open).connect(this.worldLP);
  this.enc=-1;this.enclosure(.4);this.vals={};this.duckEnd=0}
 bus(n){return this[n]||this.sfx}
 // Smoothly approach a value; skips redundant automation so timelines do not grow every frame.
 to(key,param,v,tau=.08){if(Math.abs((this.vals[key]??1e9)-v)<=Math.abs(v)*.004+1e-4)return;this.vals[key]=v;const t=this.ac.currentTime;param.cancelScheduledValues(t);param.setTargetAtTime(v,t,tau)}
 enclosure(e){if(Math.abs(e-this.enc)<.03)return;this.enc=e;const t=this.ac.currentTime;this.street.gain.setTargetAtTime(.25+.95*e,t,.4);this.open.gain.setTargetAtTime(.75*(1-e)+.12,t,.4)}
 settings(s,on){const v=x=>x===undefined?1:Math.max(0,Math.min(1,x));this.to('vol',this.volume.gain,on?v(s.volume)**1.6*1.25:0,.05);
  this.to('mus',this.music.gain,v(s.musicVolume)**1.5,.08);const f=v(s.sfxVolume)**1.5;this.to('sfx',this.sfx.gain,f);this.to('amb',this.amb.gain,f);this.to('ui',this.ui.gain,f);this.to('voi',this.voice.gain,v(s.voiceVolume)**1.5)}
 // Lower music and ambience for a while. Overlapping requests keep the deeper level and the later end.
 duck(amount=.5,sec=1){const t=this.ac.currentTime,active=t<this.duckEnd;let g=1-Math.max(0,Math.min(1,amount));if(active){g=Math.min(g,this.duckG);sec=Math.max(sec,this.duckEnd-t);if(g===this.duckG&&t+sec<=this.duckEnd+.02)return}
  this.duckG=g;this.duckEnd=t+sec;for(const[p,k]of[[this.musicDuck.gain,g],[this.ambDuck.gain,.35+.65*g]]){p.cancelScheduledValues(t);p.setTargetAtTime(k,t,.05);p.setTargetAtTime(1,t+sec,.45)}}
}
