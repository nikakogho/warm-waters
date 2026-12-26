// Snow, wind, edges and the lift, synthesised here and fed into the game's own mixer (volume, pause and slow motion apply).
export function createSnowSound(ctx){let N=null,L=null,ac=null,live=[];const R=Math.random;
 const mixer=()=>ctx.audio?.mixer?.ac?.state==='running'?ctx.audio.mixer:null;
 function start(m){ac=m.ac;const mk=(n,f)=>{const b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);f(d);return b};
  N={white:mk(ac.sampleRate*3,d=>{for(let i=0;i<d.length;i++)d[i]=R()*2-1}),
   // dry crystals breaking: sparse clicks of varying weight
   grit:mk(ac.sampleRate*3,d=>{let e=0,s=0;for(let i=0;i<d.length;i++){if(R()<.013)e=Math.pow(R(),2.2);e*=.90;s=s*.35+(R()*2-1)*.65;d[i]=s*e*2.6}})};
  const G=v=>{const g=ac.createGain();g.gain.value=v;return g},loop=(buf,rate=1)=>{const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.playbackRate.value=rate;s.start(0,R()*2);live.push(s);return s},F=(t,f,q=.7)=>{const b=ac.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;return b},out=G(1),chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n};
  out.connect(m.bus('sfx'));const v=(src,...n)=>{const g=G(0);chain(src,...n,g,out);return{g:g.gain,f:n.map(k=>k.frequency),s:src}};
  L={out,glide:v(loop(N.white),F('highpass',500),F('lowpass',2600)),hiss:v(loop(N.grit,1.3),F('highpass',1800)),powder:v(loop(N.white,.7),F('lowpass',620),F('highpass',90)),carve:v(loop(N.white,1.1),F('bandpass',2300,1.1),F('highpass',700)),crunch:v(loop(N.grit,.8),F('bandpass',1500,.6)),ice:v(loop(N.white,1.4),F('bandpass',3900,5)),
   wind:v(loop(N.white,.8),F('lowpass',520,.9),F('highpass',60)),howl:v(loop(N.white,.6),F('bandpass',680,9)),slide:v(loop(N.white,.5),F('lowpass',130,.8)),slideHi:v(loop(N.grit,.6),F('bandpass',700,.5)),cat:v(loop(N.white,.35),F('bandpass',92,6))};
  const o=ac.createOscillator(),o2=ac.createOscillator();o.type='sawtooth';o.frequency.value=49;o2.type='triangle';o2.frequency.value=98.6;o.start();o2.start();live.push(o,o2);const lp=F('lowpass',240,1.4),g=G(0),mix=G(1);o.connect(mix);o2.connect(mix);chain(mix,lp,g,out);L.motor={g:g.gain,f:[lp.frequency],o,o2};L.whirr=v(loop(N.white),F('bandpass',420,3))}
 const to=(p,v,t=.06)=>p.setTargetAtTime(v,ac.currentTime,t);
 // one short event: noise through a falling filter
 const hit=(buf,{f0,f1,q=.8,type='bandpass',v,d,delay=0,rate=1,a=.004})=>{const m=mixer();if(!m||!N)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+delay;s.buffer=N[buf];s.playbackRate.value=rate;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(b).connect(g).connect(m.bus('sfx'));s.start(t,R()*2);s.stop(t+d+.05)};
 const S={
  // s: {on, speed, ground, skid 0..1, carve 0..1, powder 0..1, ice 0..1}, lift distance (m) and its speed 0..1
  update(s,lift){const m=mixer();if(!m){return}if(!L)start(m);const playing=ctx.state==='playing',k=playing?1:0,v=s.speed,g=s.on&&s.ground?k:0,q=Math.min(1,v/22),P=s.powder;
   to(L.glide.g,g*.20*Math.sqrt(q)*(1-P*.85));to(L.glide.f[1],900+v*210);to(L.hiss.g,g*.40*q*(1-P*.7)*(1-s.ice*.7));to(L.powder.g,g*P*(.10+.42*q));to(L.powder.f[0],300+v*46);
   to(L.carve.g,g*(s.skid*.50+s.carve*.17)*Math.min(1,v/6)*(1-P*.75)*(1-s.ice*.4),.03);to(L.carve.f[0],1250+v*70+s.skid*500,.05);to(L.crunch.g,g*(s.skid*.95+s.carve*.40)*Math.min(1,v/5)*(1-s.ice*.8),.03);to(L.ice.g,g*s.ice*(s.skid*.30+s.carve*.12+.015*q),.03);to(L.ice.f[0],3000+v*60+s.skid*600);
   to(L.wind.g,k*(.045+.05*s.gust+Math.min(.62,v*v*.00085)),.15);to(L.wind.f[0],300+v*36+s.gust*180,.15);to(L.howl.g,k*(.02*s.gust+Math.min(.16,Math.max(0,v-9)*.009)),.2);to(L.howl.f[0],420+v*17+s.gust*160,.25);
   const near=k*lift.k/(1+(lift.d/9)**1.7);to(L.motor.g,near*.42,.2);to(L.whirr.g,near*.22,.2);to(L.motor.o.frequency,18+31*lift.k,.25);to(L.motor.o2.frequency,36+62.6*lift.k,.25)},
  step(speed,crouched,deep){const v=(crouched?.16:Math.min(.75,.30+speed*.06));hit('grit',{f0:900,f1:420,v:v*2.2,d:.20,q:.5,rate:.62+R()*.14,a:.02});hit('white',{f0:420,f1:150,type:'lowpass',v:v*.42,d:.13,a:.01});if(deep)hit('white',{f0:900,f1:260,type:'lowpass',v:v*.35,d:.30,a:.05,delay:.04})},
  land(v,powder){hit('white',{f0:powder>.5?380:700,f1:70,type:'lowpass',v:Math.min(1.1,.18+v*.085),d:.28});hit('grit',{f0:1900,f1:700,v:Math.min(1.6,.2+v*.13),d:.24,q:.5});if(powder<.5)hit('white',{f0:2600,f1:1500,v:Math.min(.4,v*.03),d:.09,q:2})},
  fall(v){hit('white',{f0:520,f1:60,type:'lowpass',v:Math.min(1.3,.5+v*.05),d:.5});for(let i=0;i<4;i++)hit('grit',{f0:1500,f1:500,v:.9,d:.3,delay:.1+i*.16,rate:.7+R()*.4,q:.5})},
  pole(){hit('grit',{f0:2800,f1:1600,v:.42,d:.07,q:1.2});hit('white',{f0:300,f1:150,type:'lowpass',v:.12,d:.07})},
  stroke(v){hit('white',{f0:900,f1:1900,v:.10+v*.012,d:.42,q:.8,a:.14})},
  click(n=2){for(let i=0;i<n;i++){hit('white',{f0:2400,f1:900,v:.55,d:.045,q:3,delay:i*.42});hit('white',{f0:420,f1:200,type:'lowpass',v:.45,d:.08,delay:i*.42+.015})}},
  chair(){hit('white',{f0:340,f1:120,type:'lowpass',v:.6,d:.18});hit('white',{f0:1500,f1:900,v:.14,d:.3,q:7,delay:.06})},
  tower(){for(let i=0;i<5;i++)hit('white',{f0:300+R()*80,f1:160,v:.40,d:.07,q:2.2,delay:i*.075})},
  // a man breathing at your ear: step 0..3 as in gela.js, catches = he has just been hurt while silent
  breath(step,caught=0){const v=[.05,.10,.16,.24][step],d=[.5,.42,.40,.85][step],r=.96+R()*.08;hit('white',{f0:900*r,f1:1700*r,q:1.1,v:v*(caught?1.25:1),d,a:d*.6});if(caught)hit('white',{f0:700,f1:480,q:2,v:v*.8,d:.12,delay:d*.7});hit('white',{f0:1150*r,f1:480*r,q:.9,v:v*1.15,d:d*1.35,a:d*.3,delay:d*(caught?1.7:1.25)})},
  trick(){hit('white',{f0:500,f1:1500,v:.22,d:.45,q:.8,a:.2})},
  // a tuning fork: one clear note (B flat), dying away
  ring(v=.5){const m=mixer();if(!m||!ac)return;const t=ac.currentTime,g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16*v,t+.012);g.gain.exponentialRampToValueAtTime(.0002,t+7);g.connect(m.bus('sfx'));for(const[f,a]of[[466.16,1],[466.9,.4],[2922,.10]]){const o=ac.createOscillator(),q=ac.createGain();o.frequency.value=f;q.gain.value=a;o.connect(q).connect(g);o.start(t);o.stop(t+7.2)}},
  // snow coming down a mountain; k 0..1, once per frame. A piste machine is the same thing with a motor in it
  rumble(k,machine=0){if(!mixer()||!L)return;to(L.slide.g,k*1.5,.25);to(L.slideHi.g,k*k*.5,.25);to(L.cat.g,machine*.5,.2)},
  bang(v=1){hit('white',{f0:260,f1:40,type:'lowpass',v:1.6*v,d:1.4});hit('white',{f0:1200,f1:200,type:'lowpass',v:.5*v,d:.35})},
  hush(){if(L)for(const k in L)if(L[k].g)to(L[k].g,0,.05)}};
 return S}
