// Three-part male choir: legato sawtooth singers through shared moving formants per part.
import {hz,CENTS} from './scale.js';
const VOW={a:[690,1130,2550,3300],o:[470,840,2450,3200],u:[320,740,2250,3100],e:[490,1640,2500,3300],i:[300,1980,2700,3350],m:[250,900,2200,3000]};
const BW=[95,120,170,240],FG=[1,.62,.3,.16],PAN=[.34,-.32,0],VOL=[.9,.85,1.05];
export class Choir{
 constructor(mx,out,scale=CENTS){this.ac=mx.ac;this.scale=scale;this.live=[];this.fixed=[];const ac=this.ac,k=n=>(this.fixed.push(n),n);
  this.parts=[0,1,2].map(p=>{const inp=k(ac.createGain()),pan=k(ac.createStereoPanner());inp.gain.value=.16;pan.pan.value=PAN[p];pan.connect(out);
   const bands=FG.map((g,i)=>{const b=k(ac.createBiquadFilter()),q=k(ac.createGain());b.type='bandpass';b.frequency.value=VOW.o[i];b.Q.value=VOW.o[i]/BW[i];q.gain.value=g*2.2;inp.connect(b).connect(q).connect(pan);return b});
   const low=k(ac.createBiquadFilter()),lg=k(ac.createGain());low.type='lowpass';low.frequency.value=260;lg.gain.value=.4;inp.connect(low).connect(lg).connect(pan);
   const lfo=k(ac.createOscillator()),dep=k(ac.createGain());lfo.frequency.value=[5.2,4.8,4.4][p];dep.gain.value=[9,6,4][p];lfo.connect(dep);lfo.start();return{inp,bands,dep,lfo}})}
 // notes: [[top,mid,bass],beats,vowel]; a null degree is a rest for that part.
 sing(notes,t0,beat,{vel=1,only=null,singers=2,lead=false}={}){const ac=this.ac;let len=0;for(const n of notes)len+=n[1]*beat;
  for(let p=0;p<3;p++){if(only&&!only.includes(p))continue;const P=this.parts[p],first=lead&&p!==1?1:0;let any=false,t=t0;for(let i=0;i<notes.length;i++)if(i>=first&&notes[i][0][p]!=null)any=true;if(!any)continue;
   const g=ac.createGain();g.gain.value=0;g.connect(P.inp);const os=[];for(let s=0;s<singers;s++){const o=ac.createOscillator();o.type='sawtooth';o.detune.value=(s?1:-1)*(4+p*1.5)+(s>1?9:0);P.dep.connect(o.detune);o.connect(g);os.push(o)}
   let sounding=false,prev=null;notes.forEach(([deg,beats,vow],i)=>{const d=beats*beat,D=i<first?null:deg[p],V=VOW[vow]||VOW.o;
    if(D==null){if(sounding)g.gain.setTargetAtTime(0,t,.07);sounding=false}
    else{const f=hz(D,this.scale),lv=vel*VOL[p]*(.88+.12*((i*7+p)%3)/2);os.forEach((o,s)=>{const at=Math.max(0,t+(s?.018:0));if(prev==null)o.frequency.setValueAtTime(f*.965,at);o.frequency.setTargetAtTime(f,at,prev==null?.05:.028)});
     if(sounding&&prev===D){}else g.gain.setTargetAtTime(lv*.72,t,.025);g.gain.setTargetAtTime(lv,t+.05,sounding?.09:.12);if(d>1.6)g.gain.setTargetAtTime(lv*.8,t+d*.65,.35);sounding=true;prev=D;P.bands.forEach((b,k)=>{b.frequency.setTargetAtTime(V[k],t,.045);b.Q.setTargetAtTime(V[k]/BW[k],t,.045)})}
    t+=d});
   const rel=Math.min(.18,len*.06);g.gain.setTargetAtTime(0,t0+len-rel,rel*.8);const end=t0+len+rel*5;os.forEach(o=>{o.start(Math.max(ac.currentTime,t0));o.stop(end)});this.live.push({end,nodes:[g,...os],dep:P.dep})}
  return len}
 sweep(t){let k=0;for(const v of this.live)if(v.end<t)for(const n of v.nodes){if(n.detune)try{v.dep.disconnect(n.detune)}catch{}n.disconnect()}else this.live[k++]=v;this.live.length=k}
 dispose(){this.sweep(1e12);for(const p of this.parts)p.lfo.stop();for(const n of this.fixed)n.disconnect()}
}
