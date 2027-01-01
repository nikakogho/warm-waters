// Loops are seamless; one-shots are scattered by ambience.js.
import {def} from './registry.js';
import {SR,TAU,buf,noise,env,mix,drive,fade,norm,filt,tone,modes,burst,ad,bump,gain,loopify,lerp} from './dsp.js';
import {bubbles} from './recipes-body.js';
const loop=(n,o,f)=>def(n,{loop:true,win:0,bus:'amb',cap:4,prio:8,jitter:0,early:true,send:.1,...o},f);
const st=(f,r)=>{const L=f(r),R=f(r);return[norm(L,.8),norm(R,.8)]};
loop('stream',{db:-31,ref:5,max:60,roll:1.1},r=>{const T=9,F=1,x=gain(filt(filt(noise(T+F,r,'pink'),'bp',900,.5),'pk',2200,1,4),.5);bubbles(x,r,520,T+F-.15,.16);return norm(loopify(x,F),.8)});
loop('waterfall',{db:-23,ref:9,max:130,roll:1.1},r=>{const T=8,F=1,x=filt(noise(T+F,r,'pink'),'lp',5200,.6);mix(x,filt(noise(T+F,r,'brown'),'bp',210,.6),0,1);mix(x,env(filt(noise(T+F,r),'bp',2600,.6),t=>.16+.05*Math.sin(t*7.3)*Math.sin(t*2.9)));bubbles(x,r,160,T+F-.15,.2);return norm(loopify(x,F),.8)});
loop('steam',{db:-36,ref:4,max:30,roll:1.2},r=>{const T=8,F=1,x=env(filt(filt(noise(T+F,r),'bp',4300,.5),'hp',1500),t=>.35+.12*Math.sin(TAU*t/4)+.1*Math.sin(TAU*t/2.667+1));const g=filt(noise(T+F,r,'brown'),'bp',160,1);mix(x,g,0,.5);bubbles(x,r,46,T+F-.15,.2);return norm(loopify(x,F),.8)});
loop('wind',{db:-30,stereo:true},r=>st(r=>{const T=14,F=2,p=r()*6,q=r()*6,x=filt(noise(T+F,r,'pink'),'bp',t=>330+190*Math.sin(TAU*t/7+p)+90*Math.sin(TAU*t/3.5+q),.8);mix(x,env(filt(noise(T+F,r),'bp',t=>880+240*Math.sin(TAU*t/4.667+q),7),t=>.09+.08*Math.sin(TAU*t/7+p)));return loopify(x,F)},r));
loop('city',{db:-41,stereo:true},r=>st(r=>{const T=13,F=2,x=filt(noise(T+F,r,'brown'),'lp',420,.6);filt(x,'hp',55);for(let i=0;i<5;i++){const at=1+r()*(T-4),f=110+r()*60;mix(x,env(filt(noise(3,r,'pink'),'bp',f*3,.8),t=>.5*bump(t,1.5,.6)),at,1)}return loopify(x,F)},r));
loop('flag_cloth',{db:-33,ref:4,max:32,early:false},r=>{const T=6,F=.6,x=buf(T+F);for(let t=.05;t<T+F-.3;t+=.16+r()*.2){const w=.03+r()*.05;mix(x,env(filt(noise(.3,r),'lp',500+r()*1300,.8),u=>bump(u,.1,w)),t,.4+r()*.8)}mix(x,filt(noise(T+F,r,'pink'),'bp',500,.6),0,.12);return norm(loopify(x,F),.8)});
// Hand-cranked warning siren: six second wail, whole number of cycles so the loop closes.
loop('siren',{db:-17,ref:14,max:260,roll:.9,early:false,send:.45},r=>{const T=6,f0=t=>330+235*(.5-.5*Math.cos(TAU*t/T))**.8,N=T*SR;let c=0;for(let i=0;i<N;i++)c+=f0(i/SR)/SR;const k=Math.round(c)/c,x=buf(T);let p=0;for(let i=0;i<N;i++){const t=i/SR;p+=f0(t)*k/SR;const a=TAU*p,s=Math.tanh(2.2*Math.sin(a))+.45*Math.sin(2*a+.4)+.28*Math.sin(3*a)+.16*Math.sin(5*a);x[i]=s*(.72+.28*(f0(t)-330)/235)}
 // wrap two passes so filter state matches at the seam
 const y=buf(2*T);mix(y,x);mix(y,x,T);filt(filt(filt(y,'hp',300),'pk',1050,1.2,7),'lp',3600,.7);return norm(y.slice(N,2*N),.85)});
def('siren_down',{db:-20,ref:14,max:200,roll:.9,bus:'amb',prio:5,send:.4,win:.4},r=>{const x=tone(2.6,t=>120+420*Math.exp(-t/.9),t=>Math.exp(-t/.8),a=>Math.tanh(2.2*Math.sin(a))+.45*Math.sin(2*a));return norm(fade(filt(filt(x,'hp',200),'lp',3000),.01,.4))});
def('wire_cut',{db:-22,ref:3,max:25,prio:4},r=>{const x=buf(.9);mix(x,modes(.1,[[2300,.01,.6],[3900,.008,.4]]),0,1);for(let i=0;i<14;i++)mix(x,burst(.03,r,'hp',2500,.7,.004,.0003),.03+r()*r()*.6,.3+r()*.6);mix(x,env(tone(.4,100,()=>1,a=>Math.sign(Math.sin(a))),t=>.25*Math.exp(-t/.09)),.03,1);return norm(fade(x))});
def('cage_open',{db:-22,ref:4,max:40,prio:4},r=>{const x=buf(1.5);mix(x,modes(.3,[[720,.05,.6],[1610,.04,.4],[2900,.03,.3]],r,.03),0,1);mix(x,env(tone(.95,t=>310+170*Math.sin(t*5)+30*Math.sin(t*43),t=>.4*bump(t,.45,.25),a=>Math.tanh(3*Math.sin(a+.6*Math.sin(a*2.01)))),()=>1),.2);filt(x,'bp',1100,.5);mix(x,modes(.5,[[430,.12,.5],[870,.1,.4],[1490,.07,.3]],r,.03),1.02,.5);return norm(fade(x))});
def('flag_hoist',{db:-26,ref:4,max:35,prio:4,win:.4},r=>{const x=buf(4);for(let i=0;i<9;i++){const at=.05+i*.42+r()*.03;mix(x,env(tone(.24,t=>880+420*t/.24+r()*4,t=>.18*bump(t,.12,.05)),()=>1),at,.8);mix(x,burst(.3,r,'bp',1500,.9,.07,.05),at+.03,.6);mix(x,modes(.2,[[540,.03,.4],[1270,.02,.3]],r,.05),at+.24,.5)}return norm(fade(x))});
const radio=(r,sec,f)=>filt(filt(filt(f(noise(sec,r)),'hp',480),'lp',3100),'pk',1700,1.2,7);
def('radio_on',{db:-27,bus:'voice',prio:6,early:true,send:0},r=>{const x=radio(r,.2,n=>env(n,t=>t<.012?0:t<.17?.8:Math.max(0,1-(t-.17)/.02)));mix(x,modes(.05,[[1900,.006,.8],[3100,.004,.4]]),0,.8);return norm(fade(drive(x,1.6)))});
def('radio_off',{db:-27,bus:'voice',prio:6,early:true,send:0},r=>{const x=radio(r,.3,n=>env(n,t=>t<.16?.25+.95*t/.16:t<.19?.25:0));mix(x,tone(.05,1450,t=>.35),.0,.5);mix(x,modes(.05,[[1500,.006,.8]]),.2,.8);return norm(fade(drive(x,1.6)))});
def('radio_bed',{db:-43,bus:'voice',loop:true,win:0,prio:6,early:true,send:0,jitter:0},r=>{const x=radio(r,3.4,n=>n);for(let i=0;i<30;i++)mix(x,burst(.02,r,'bp',2000,1,.003),r()*3.3,1);return norm(loopify(x,.4),.7)});
def('drip',{variants:4,db:-33,ref:3,max:22,bus:'amb',prio:0,send:.8},r=>{const f=900+r()*900;return norm(fade(tone(.18,t=>f*(1+2.2*t),t=>ad(t,.001,.022))))});
// Birds: invented motifs from chirps, whistles and trills.
const chirp=(d,a,b,m=0,mf=30)=>tone(d,t=>lerp(a,b,t/d)*(1+m*Math.sin(TAU*mf*t)),t=>Math.sin(Math.PI*Math.min(1,t/d))**.7,a=>Math.sin(a)+.12*Math.sin(2*a));
def('bird',{variants:9,db:-31,ref:9,max:90,bus:'amb',prio:0,cap:4,send:.35,jitter:.05,early:true},(r,i)=>{const x=buf(1.7),k=i%5,b=2700+r()*1700;let at=.02;
 if(k===0)for(let j=0;j<3+r()*3;j++){mix(x,chirp(.09,b*1.25,b*.9),at,.8);at+=.13+r()*.05}
 else if(k===1){mix(x,chirp(.22,b,b*1.04,.01),at,.7);mix(x,chirp(.12,b*1.32,b*1.2),at+.27,.8);mix(x,chirp(.34,b*.84,b*.8,.03,24),at+.44,.8)}
 else if(k===2)for(let j=0;j<14;j++){mix(x,chirp(.045,b*1.15,b*.95),at,.4+.4*j/14);at+=.062}
 else if(k===3)for(let j=0;j<5;j++){const f=b*[.8,1,.9,1.2,.75][(j+(r()*2|0))%5];mix(x,chirp(.08+r()*.12,f,f*(.9+r()*.25),.02,38),at,.7);at+=.17+r()*.09}
 else{mix(x,chirp(.07,b*.8,b*1.3),at,.7);mix(x,chirp(.07,b*1.3,b*.85),at+.09,.7);mix(x,chirp(.07,b*.8,b*1.3),at+.32,.7);mix(x,chirp(.07,b*1.3,b*.85),at+.41,.7)}return norm(fade(x))});
def('swift',{variants:3,db:-35,ref:14,max:120,bus:'amb',prio:0,send:.2},r=>{const x=buf(1.1),b=4300+r()*700;for(let i=0;i<2;i++)mix(x,tone(.4,t=>b*(1+.06*Math.sin(t*16)),t=>.6*bump(t,.2,.09)*(.6+.4*Math.sin(TAU*85*t)),a=>Math.sin(a)+.3*Math.sin(2*a)),.02+i*.45,1);return norm(fade(x))});
def('dog',{variants:4,db:-36,ref:40,max:400,roll:.6,bus:'amb',prio:0,cap:2,send:.5},r=>{const x=buf(1.6),n=2+(r()*3|0),b=310+r()*190;let at=.02;for(let i=0;i<n;i++){const y=tone(.17,t=>b*(1+.5*bump(t,.05,.04)),t=>ad(t,.012,.05),a=>Math.tanh(3*Math.sin(a+.8*Math.sin(a*.5))));mix(y,burst(.17,r,'bp',1300,1,.04,.01),0,.7);filt(y,'bp',950,.8);mix(x,y,at,.7+r()*.3);at+=.24+r()*.2}return norm(fade(filt(x,'lp',1700),.001,.1))});
def('pigeons',{variants:2,db:-26,ref:7,max:70,bus:'amb',prio:2,cap:2,send:.3},r=>{const x=buf(2.2);for(let b=0;b<5;b++){const o=r()*.35,f=9+r()*3;for(let j=0;j<15;j++)mix(x,burst(.07,r,'bp',700+r()*1100,1,.016,.008),o+j/f,(1-j/16)*(.3+r()*.4))}return norm(fade(x,.002,.2))});
// The street posts (city/post-features.js): a field telephone's bell, the horn of a parked carrier, an iron barrel over grass and stones.
def('phone_ring',{db:-23,ref:4,max:60,prio:5,send:.4,win:.4},r=>{const x=buf(1.9);for(let i=0;i<26;i++)mix(x,modes(.3,[[1180,.05,.5],[1495,.045,.45],[2870,.02,.2]],r,.01),i*.046+(i>12?.32:0),.6);return norm(fade(x,.002,.1))});
def('car_horn',{db:-17,ref:7,max:110,prio:5,send:.5,win:.3},()=>{const x=tone(.62,415,()=>.5,a=>Math.tanh(2.4*Math.sin(a)));mix(x,tone(.62,520,()=>.45,a=>Math.tanh(2.4*Math.sin(a))));return norm(fade(filt(filt(x,'hp',280),'lp',3200),.012,.05))});
def('barrel_roll',{variants:3,db:-24,ref:4,max:50,prio:3,send:.5},r=>{const x=buf(.7);for(let i=0;i<3;i++)mix(x,modes(.4,[[118+r()*30,.09,1],[287,.06,.5],[690+r()*80,.03,.25]],r,.06),r()*.3,.5+r()*.5);mix(x,env(filt(noise(.6,r,'brown'),'bp',210,.7),t=>bump(t,.3,.2)),0,.5);return norm(fade(x))});
