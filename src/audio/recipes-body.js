// Footsteps, impacts, melee, wordless voices.
import {def} from './registry.js';
import {buf,noise,env,mix,drive,fade,norm,filt,tone,modes,burst,ad,voice,bump,lerp} from './dsp.js';
import {cloth} from './recipes-weapons.js';
const grit=(x,r,n,span,f,a,at0=0)=>{for(let i=0;i<n;i++)mix(x,burst(.02,r,'bp',f*(.6+r()),2.5,.0025),at0+r()*span,a*(.3+r()*.7));return x};
// [heel tone Hz, heel amp, scuff type, scuff Hz, scuff amp, scuff tau, grit count, grit Hz, modes]
const S={stone:[120,.7,'bp',2300,.55,.016,5,4200,[[950,.007,.3],[1900,.005,.2]]],brick:[130,.7,'bp',1900,.6,.018,7,3600,[[820,.007,.25]]],plaster:[135,.6,'bp',1500,.6,.02,6,3000,[]],
 wood:[105,1,'bp',900,.35,.02,1,2500,[[215,.045,.7],[390,.03,.45],[720,.018,.25]]],metal:[140,.5,'bp',2600,.35,.015,1,5000,[[410,.09,.35],[873,.08,.3],[1530,.06,.22],[2710,.05,.15]]],
 dirt:[88,.9,'lp',1100,.8,.03,9,2100,[]],grass:[75,.6,'bp',2900,.55,.05,16,4600,[]],water:[70,.5,'bp',1200,.9,.07,10,2600,[]],glass:[130,.5,'hp',3500,.5,.03,14,6200,[[3100,.03,.2],[5200,.03,.2]]]};
function step(k,r){const[hz,ha,ty,sf,sa,st,gn,gf,md]=S[k],x=buf(.34),toe=.07+r()*.03;
 for(const[at,a]of[[0,1],[toe,.55]]){mix(x,tone(.12,t=>hz*(1+.7*Math.exp(-t/.012)),t=>ad(t,.002,.022)),at,ha*a*.5);mix(x,burst(.25,r,ty,sf*(.85+r()*.3),.8,st,.003),at,sa*a);if(md.length)mix(x,modes(.3,md,r,.06),at,a)}
 grit(x,r,gn,.13,gf,.25);if(k==='water')bubbles(x,r,5,.2,.5);return norm(fade(x,.001,.05))}
export function bubbles(x,r,n,span,a,at0=0){for(let i=0;i<n;i++){const f=420+r()*r()*1700,tau=.008+r()*.022;mix(x,tone(.12,t=>f*(1+t*(4+6*r())),t=>ad(t,.002,tau)),at0+r()*span,a*(.3+r()*.7))}return x}
for(const k in S)def('step_'+k,{variants:5,db:k==='grass'?-34:k==='metal'||k==='wood'||k==='glass'?-29:-31,ref:2.5,max:34,cap:8,prio:2,jitter:.06,send:.22},r=>step(k,r));
const I={stone:r=>{const x=buf(.55);mix(x,burst(.06,r,'hp',1500,.7,.006,.0003),0,1.2);mix(x,burst(.2,r,'bp',1100,.7,.022),0,1);grit(x,r,16,.4,3800,.35,.03);if(r()<.45)mix(x,tone(.4,t=>2100+1500*Math.exp(-t/.12)+r()*20,t=>ad(t,.01,.09)),.012,.16);return x},
 brick:r=>{const x=buf(.55);mix(x,burst(.06,r,'hp',1100,.7,.007,.0003),0,1);mix(x,burst(.2,r,'bp',800,.7,.03),0,1.2);return grit(x,r,22,.45,2700,.35,.03)},
 plaster:r=>{const x=buf(.55);mix(x,burst(.3,r,'lp',1500,.7,.035,.0005),0,1.3);return grit(x,r,24,.45,2100,.3,.03)},
 wood:r=>{const x=modes(.4,[[260,.04,.8],[540,.03,.6],[1120,.018,.4],[2100,.01,.3]],r,.1);mix(x,burst(.08,r,'bp',2400,.8,.01,.0003),0,1);return grit(x,r,8,.2,3000,.3,.02)},
 metal:r=>{const f=700+r()*500,x=modes(.8,[[f,.12,.4],[f*1.59,.15,.4],[f*2.76,.11,.35],[f*4.03,.08,.3],[f*5.4,.05,.2]],r,.03);return mix(x,burst(.05,r,'hp',2500,.7,.005,.0002),0,1)},
 dirt:r=>{const x=buf(.45);mix(x,burst(.3,r,'lp',700,.8,.035,.001),0,1.6);return grit(x,r,14,.35,1500,.3,.03)},
 grass:r=>{const x=buf(.4);mix(x,burst(.3,r,'lp',600,.8,.03,.001),0,1.3);mix(x,burst(.2,r,'bp',3200,.7,.03,.004),0,.4);return x},
 water:r=>{const x=buf(.7);mix(x,env(filt(noise(.6,r),'bp',t=>900+2400*Math.exp(-t/.05),.8),t=>ad(t,.004,.09)),0,1);return bubbles(x,r,9,.35,.5,.05)},
 glass:r=>{const x=buf(.9);mix(x,burst(.08,r,'hp',3000,.7,.012,.0002),0,1);for(let i=0;i<18;i++){const f=2600+r()*5200;mix(x,modes(.15,[[f,.03,.4],[f*1.7,.02,.25]]),i?.02+r()*r()*.6:0,.4*(.3+r()))}return x},
 flesh:r=>{const x=buf(.25);mix(x,tone(.15,t=>90+110*Math.exp(-t/.012),t=>ad(t,.001,.03)),0,1);mix(x,burst(.15,r,'lp',1300,.8,.02,.001),0,.9);return drive(x,1.6)}};
for(const k in I)def('impact_'+k,{variants:4,db:k==='metal'||k==='glass'?-20:-21.5,ref:3,max:55,cap:6,prio:2,jitter:.08,send:.3},r=>norm(fade(I[k](r),.0003,.08)));
def('jump',{variants:2,db:-31,ref:2},r=>{const x=buf(.35);mix(x,cloth(r,.3),0,.8);mix(x,step('stone',r),0,.3);return norm(fade(x))});
def('land',{variants:3,db:-25,ref:3,max:35,prio:3},r=>{const x=buf(.45);mix(x,tone(.25,t=>58+60*Math.exp(-t/.02),t=>ad(t,.002,.05)),0,.65);mix(x,burst(.25,r,'lp',1400,.8,.03,.002),0,.9);mix(x,cloth(r,.3),.03,.6);grit(x,r,8,.15,2800,.2,.01);return norm(fade(x))});
def('climb',{variants:4,db:-30,ref:2,max:20},r=>{const x=modes(.3,[[180,.04,.7],[330,.03,.4],[610,.02,.2]],r,.12);mix(x,cloth(r,.25),0,.6);return norm(fade(x))});
def('zipline',{db:-24,ref:3,max:50,prio:3,win:0},r=>{const x=env(filt(noise(3,r),'bp',t=>1300+900*Math.min(1,t/1.2),4),t=>Math.min(1,t/.25)*Math.min(1,(3-t)/.4)*(.75+.25*Math.sin(t*95)));mix(x,tone(3,t=>420+330*Math.min(1,t/1.2),t=>.12*Math.min(1,t/.3)*Math.min(1,(3-t)/.4)));return norm(fade(x,.02,.2))});
const whoosh=(r,sec,f,at,w)=>env(filt(noise(sec,r),'bp',t=>f*.4+f*bump(t,at,w*1.3),1.4),t=>bump(t,at,w));
def('melee_swing',{variants:3,db:-26,ref:2,max:20,prio:3},r=>norm(fade(whoosh(r,.3,1900+r()*400,.11,.045))));
const thud=(r,x,at,a)=>{mix(x,tone(.2,t=>62+95*Math.exp(-t/.018),t=>ad(t,.002,.045)),at,a);mix(x,burst(.15,r,'lp',900,.8,.025,.002),at,a*.9)};
def('melee_hit',{variants:3,db:-20,ref:3,max:30,prio:4},r=>{const x=buf(.35);thud(r,x,0,1);mix(x,burst(.05,r,'bp',2600,.9,.007),0,.6);mix(x,cloth(r,.25),.02,.4);return norm(fade(drive(x,1.7)))});
const effort=(r,k=1)=>voice(.32,r,{f0:t=>(125-40*t/.3)*k,amp:t=>ad(t,.02,.09),keys:[[0,[560,1150,2450,3300]],[.3,[420,980,2350,3200]]],breath:.5,rasp:.7});
def('takedown',{variants:2,db:-24,ref:3,max:22,prio:5,send:.15},r=>{const x=buf(1.25);mix(x,cloth(r,.4),0,1.1);mix(x,norm(filt(effort(r,.95),'lp',1100),1),.12,.55);mix(x,cloth(r,.35),.35,.9);thud(r,x,.3,.5);thud(r,x,.82,.75);mix(x,cloth(r,.3),.8,.7);return norm(fade(x))});
def('body_fall',{variants:3,db:-26,ref:3,max:35,prio:2},r=>{const x=buf(.7);thud(r,x,.02,.8);thud(r,x,.19+r()*.05,1);mix(x,cloth(r,.4),0,.8);mix(x,modes(.2,[[1250,.02,.3],[2080,.015,.2]],r,.1),.24,.5);return norm(fade(x))});
// Voices: vowels as formant rows. No words in any language, just breath, effort and surprise.
const A=[700,1180,2550,3400],O=[480,860,2450,3300],E=[500,1650,2500,3400],U=[330,780,2300,3200],M=[260,980,2200,3000];
const vox=(n,o,f)=>def(n,{variants:4,ref:5,max:55,cap:3,prio:4,bus:'voice',jitter:.02,send:.4,...o},r=>norm(fade(drive(f(r),1.4),.003,.05)));
vox('vox_notice',{db:-23},r=>{const d=.42+r()*.12,b=112+r()*30,x=voice(d,r,{f0:t=>b*(1+.42*(t/d)**2),amp:t=>Math.min(1,t/.05)*Math.min(1,(d-t)/.12),keys:r()<.5?[[0,M],[.12,M],[d,E]]:[[0,E],[d,A]],breath:.18,rasp:.08,tract:.94+r()*.1});return norm(x)});
vox('vox_alert',{db:-15.5,ref:8,max:90},r=>{const two=r()<.6,b=185+r()*45,D=two?.62:.42,one=(d,k,V,W)=>norm(voice(d,r,{f0:t=>b*k*(1+.22*Math.sin(Math.min(1,t/d)*2.6)-.25*t/d),amp:t=>Math.min(1,t/.018)*Math.exp(-Math.max(0,t-d*.55)/.07),keys:[[0,V],[d,W]],breath:.2,rasp:.35,tract:.95+r()*.1})),x=buf(D);if(two){mix(x,one(.2,.88,E,A),0,.75);mix(x,one(.36,1.08,A,O),.22,1)}else mix(x,one(.42,1.05,A,E),0,1);return x});
vox('vox_pain',{db:-19},r=>{const d=.28+r()*.14,b=165+r()*50;return norm(voice(d,r,{f0:t=>b*(1.12-.45*t/d),amp:t=>ad(t,.012,.11),keys:[[0,r()<.5?A:E],[d,O]],breath:.35,rasp:.55,tract:.95+r()*.1}))});
vox('vox_death',{db:-20},r=>{const d=.75+r()*.25,b=150+r()*35;return norm(voice(d,r,{f0:t=>b*(1.1-.55*Math.min(1,t/(d*.8))),amp:t=>ad(t,.015,.26),keys:[[0,A],[d*.4,O],[d,U]],breath:.55,rasp:.6,tract:.95+r()*.1}))});
vox('vox_effort',{db:-25,max:30},r=>norm(effort(r,1+r()*.2)));
vox('vox_relief',{db:-29,max:25},r=>norm(voice(.8,r,{f0:t=>118-28*t/.8,amp:t=>bump(t,.24,.16),keys:[[0,A],[.8,M]],breath:1.4,rasp:.1})));
vox('vox_mumble',{db:-28,max:28,variants:5},r=>{const n=4+(r()*4|0),x=buf(n*.19+.2),b=98+r()*30,V=[A,O,E,U,M];let at=0;for(let i=0;i<n;i++){const d=.12+r()*.11,k=1+.16*Math.sin(i*1.3+r())-.12*i/n,P=V[r()*5|0],Q=V[r()*5|0];mix(x,voice(d+.05,r,{f0:()=>b*k,amp:t=>bump(t,d*.45,d*.3),keys:[[0,M],[d*.4,P],[d,Q]],breath:.12,rasp:.05}),at,.6+r()*.4);at+=d+(r()<.2?.09:.02)}return norm(filt(x,'lp',2600))});
