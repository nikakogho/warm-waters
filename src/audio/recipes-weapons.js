import {def} from './registry.js';
import {SR,buf,noise,env,mix,drive,fade,norm,filt,tone,modes,burst,ad,bump,loopify} from './dsp.js';
const click=(r,f,a=1)=>mix(modes(.09,[[f,.012,.5*a],[f*1.52,.009,.35*a],[f*2.71,.006,.25*a],[f*4.1,.004,.15*a]],r,.05),burst(.03,r,'hp',2500,.7,.004),0,.5*a);
// crack: supersonic snap; body: powder blast; thump: chest hit; mech: action noise; tail: street slap
const W={ak:{dur:.75,crack:1,bodyF:5200,body:.034,f0:190,f1:52,th:.055,thA:1,mech:.22,mf:2300,tail:.2,k:3.2,db:-9,cap:7},
 smg:{dur:.5,crack:.7,bodyF:6500,body:.021,f0:240,f1:80,th:.034,thA:.7,mech:.3,mf:2900,tail:.12,k:2.6,db:-11.5,cap:7},
 pistol:{dur:.55,crack:.85,bodyF:6000,body:.026,f0:230,f1:70,th:.04,thA:.8,mech:.28,mf:2700,tail:.15,k:2.8,db:-11,cap:5},
 shotgun:{dur:1,crack:.6,bodyF:3600,body:.075,f0:150,f1:42,th:.095,thA:1.25,mech:.05,mf:1500,tail:.28,k:3.8,db:-7.5,cap:4},
 sniper:{dur:1.3,crack:1.35,bodyF:6200,body:.055,f0:170,f1:40,th:.085,thA:1.2,mech:.06,mf:1900,tail:.32,k:3.8,db:-7,cap:3},
 lmg:{dur:.8,crack:.95,bodyF:4600,body:.04,f0:165,f1:46,th:.065,thA:1.15,mech:.3,mf:1700,tail:.2,k:3.5,db:-8.5,cap:7}};
function tail(x,r,dur,amt,f=1500){for(let i=0;i<5;i++){const at=.045+i*.055+r()*.03,s=env(filt(noise(dur-at,r),'bp',f*(1-.12*i)*(.8+r()*.4),.6),t=>ad(t,.008,.07+i*.03));mix(x,s,at,amt*Math.pow(.72,i))}return x}
function shot(p,r){const x=buf(p.dur),j=.94+r()*.12;
 mix(x,burst(.05,r,'hp',1800,.7,.0035,.0002),0,p.crack*1.6);
 mix(x,env(filt(noise(p.dur,r),'lp',t=>850+p.bodyF*j*Math.exp(-t/p.body),.8),t=>ad(t,.0005,p.body)),0,1.7);
 mix(x,tone(.45,t=>p.f1*1.25+(p.f0*j-p.f1)*Math.exp(-t/.022),t=>ad(t,.001,p.th)),0,p.thA*.36);
 filt(x,'pk',420,.7,5);drive(x,p.k);tail(x,r,p.dur,p.tail*2.2);
 mix(x,click(r,p.mf*j),.032+r()*.006,p.mech);mix(x,click(r,p.mf*1.3*j),.068+r()*.008,p.mech*.8);
 filt(x,'hp',48);return norm(fade(x,.0002,.12),.97)}
function supp(p,r){const x=buf(.4);mix(x,env(filt(filt(noise(.4,r),'lp',t=>700+2600*Math.exp(-t/.02),.9),'hp',180,.7),t=>ad(t,.0025,p.body*1.05)),0,1.5);
 mix(x,tone(.3,t=>85+90*Math.exp(-t/.02),t=>ad(t,.002,.03)),0,.35);mix(x,burst(.12,r,'bp',5200,.6,.03,.006),.004,.2);
 drive(x,1.6);mix(x,click(r,p.mf),.03,.4);mix(x,click(r,p.mf*1.35),.066,.32);return norm(fade(x,.0005,.06),.9)}
function far(p,r){const d=1.5,x=buf(d);const pop=env(filt(noise(.3,r),'lp',900,.8),t=>ad(t,.004,p.body*1.5));mix(x,pop,0,2.2);mix(x,tone(.4,t=>p.f1+50*Math.exp(-t/.04),t=>ad(t,.006,p.th*1.2)),0,.4);filt(x,'pk',650,.7,5);
 // rolling echoes off the Sololaki ridge and the river cliff
 for(let i=0;i<9;i++){const at=.07+i*.105+r()*.06;mix(x,env(filt(noise(.42,r),'lp',780-i*55,.7),t=>ad(t,.03,.07)),at,.75*Math.pow(.74,i))}
 drive(x,1.4);return norm(fade(x,.002,.35),.9)}
for(const[id,p]of Object.entries(W)){
 def('shot_'+id,{variants:id==='ak'?4:3,db:p.db,ref:7,max:190,roll:.9,cap:p.cap,prio:5,send:.5,early:id==='ak'||id==='pistol'},r=>shot(p,r));
 def(`shot_${id}_sup`,{variants:3,db:-22,ref:4,max:45,cap:6,prio:4,send:.18},r=>supp(p,r));
 def(`shot_${id}_far`,{variants:2,db:p.db-8,ref:30,max:420,roll:.8,cap:5,prio:3,send:.12},r=>far(p,r))}
// launcher: a hard thump, then the motor tearing away down the street
const LAUNCH={bodyF:2600,body:.11,f0:120,f1:36,th:.13};
def('shot_launcher',{variants:2,db:-6.5,ref:8,max:220,roll:.9,cap:2,prio:6,send:.55},r=>{const x=buf(2);mix(x,burst(.07,r,'hp',1300,.7,.007,.0003),0,.9);mix(x,env(filt(noise(1,r),'lp',t=>260+3600*Math.exp(-t/.07),.8),t=>ad(t,.001,.12)),0,2);mix(x,tone(.8,t=>36+90*Math.exp(-t/.05),t=>ad(t,.002,.15)),0,.9);drive(x,2.8);
 mix(x,env(filt(noise(1.9,r),'bp',t=>650+2300*Math.exp(-t/.28),.8),t=>ad(t,.05,.3)*(.85+.15*Math.sin(t*190))),.04,1.5);mix(x,env(filt(noise(1.9,r,'brown'),'lp',320),t=>ad(t,.06,.4)),.02,.8);tail(x,r,2,.35,800);return norm(fade(x,.0002,.5),.97)});
def('shot_launcher_far',{variants:2,db:-14,ref:35,max:450,roll:.8,cap:2,prio:4,send:.12},r=>far(LAUNCH,r));
def('rocket_in',{variants:2,db:-24,ref:2,prio:3},r=>{const x=buf(.8);mix(x,env(filt(noise(.6,r),'bp',t=>700+900*t,1.1),t=>.6*bump(t,.3,.16)),0,.9);mix(x,modes(.3,[[240,.05,.6],[530,.03,.4],[1180,.02,.25]],r,.06),.5,1);mix(x,click(r,900),.5,.6);return norm(fade(x))});
def('mag_out',{variants:2,db:-25,prio:3,ref:2},r=>{const x=buf(.32);mix(x,click(r,1500),0,.7);mix(x,burst(.16,r,'bp',2400,1.4,.05,.03),.02,.5);mix(x,click(r,950),.13,.5);return norm(fade(x))});
def('mag_in',{variants:2,db:-23,prio:3,ref:2},r=>{const x=buf(.34);mix(x,burst(.1,r,'bp',2000,1.4,.03,.02),0,.4);mix(x,click(r,1100),.09,1);mix(x,tone(.1,170,t=>ad(t,.001,.018)),.09,.8);mix(x,click(r,2400),.12,.4);return norm(fade(x))});
def('bolt',{variants:2,db:-22,prio:3,ref:2},r=>{const x=buf(.42);mix(x,click(r,1800),0,.7);mix(x,burst(.1,r,'bp',3200,1.5,.03,.015),.02,.5);mix(x,click(r,1350),.15,1);mix(x,modes(.25,[[1350,.04,.3],[2210,.03,.2],[3700,.03,.15]],r,.03),.15,1);mix(x,tone(.08,140,t=>ad(t,.001,.02)),.15,.6);return norm(fade(x))});
def('pump',{variants:2,db:-21,prio:3,ref:2},r=>{const x=buf(.5);for(const[at,f]of[[0,900],[.2,1200]]){mix(x,burst(.15,r,'bp',1700,1.1,.05,.03),at,.6);mix(x,click(r,f),at+.09,1);mix(x,tone(.08,150,t=>ad(t,.001,.02)),at+.09,.6)}return norm(fade(x))});
def('shell_in',{variants:3,db:-25,prio:3,ref:2},r=>{const x=buf(.24);mix(x,burst(.09,r,'bp',2600,1.5,.03,.02),0,.4);mix(x,click(r,1700),.07,.9);mix(x,click(r,1050),.12,.5);return norm(fade(x))});
def('dry',{db:-25,prio:3,ref:2},r=>{const x=buf(.12);mix(x,click(r,2600),0,1);mix(x,click(r,1700),.025,.5);return norm(fade(x))});
def('weapon_switch',{variants:2,db:-28,prio:2,ref:2},r=>{const x=buf(.4);mix(x,cloth(r,.3),0,.7);mix(x,click(r,1300),.17,.5);mix(x,click(r,2100),.24,.35);return norm(fade(x))});
def('casing',{variants:4,db:-34,ref:2,max:12,cap:4,prio:0},r=>{const x=buf(.5),f=3900+r()*900;let at=.0,a=1;for(let i=0;i<4;i++){mix(x,modes(.14,[[f,.035,.4],[f*1.47,.025,.3],[f*2.2,.015,.2]],r,.02),at,a);at+=.13*Math.pow(.62,i)*(1+r()*.3);a*=.55}return norm(fade(x))});
def('whiz',{variants:5,db:-19,ref:2,max:14,cap:4,prio:4,send:.1},r=>{const T=.045+r()*.03,u=1500+r()*900,x=env(filt(noise(.32,r),'bp',t=>u*(t<T?1.5:.62+.5*Math.exp(-(t-T)/.03)),2.2),t=>t<T?(t/T)**2:Math.exp(-(t-T)/.045));mix(x,burst(.02,r,'hp',3000,.7,.002,.0002),T-.004,.8);return norm(fade(x))});
export function cloth(r,sec=.3){const a=.3+r()*.2,b=.65+r()*.2;return env(filt(filt(noise(sec,r,'pink'),'bp',1500+r()*900,.7),'hp',400),t=>{const u=t/sec;return(bump(u,a*.7,.16)+.7*bump(u,b,.13))*(.75+.25*Math.sin(t*310+Math.sin(t*90)*3))})}
def('cloth',{variants:4,db:-37,ref:2,max:12,cap:3,prio:0},r=>norm(fade(cloth(r))));
def('aim_in',{variants:2,db:-35,ref:2},r=>{const x=buf(.2);mix(x,cloth(r,.17),0,.8);mix(x,click(r,2900),.09,.25);return norm(fade(x))});
def('aim_out',{variants:2,db:-37,ref:2},r=>norm(fade(cloth(r,.17))));
def('zoom',{variants:2,db:-31},r=>{const x=buf(.16);for(let i=0;i<4;i++)mix(x,click(r,3300+i*160),i*.022,.4+i*.15);return norm(fade(x))});
def('grenade_pin',{db:-25,prio:3,ref:2},r=>{const x=buf(.4);mix(x,modes(.35,[[4200,.07,.4],[6100,.05,.3],[8800,.04,.2]],r,.02),.05,1);mix(x,click(r,2500),0,.7);mix(x,click(r,1900),.2,.5);return norm(fade(x))});
def('throw',{variants:2,db:-29,ref:2},r=>norm(fade(env(filt(noise(.32,r),'bp',t=>500+1500*bump(t,.13,.07),1.3),t=>bump(t,.13,.065)))));
def('grenade_bounce',{variants:3,db:-23,ref:4,max:50,prio:3},r=>{const x=modes(.35,[[860,.05,.5],[1490,.04,.4],[2350,.03,.3],[4100,.02,.2]],r,.05);mix(x,burst(.05,r,'lp',900,.8,.012),0,.8);return norm(fade(x))});
def('rock_hit',{variants:3,db:-22,ref:5,max:50,prio:3},r=>{const x=buf(.5);let at=0,a=1;for(let i=0;i<4;i++){mix(x,modes(.08,[[640,.012,.6],[1330,.009,.5],[2700,.006,.4]],r,.12),at,a);mix(x,burst(.05,r,'bp',2200,.8,.009),at,a*.6);at+=.16*Math.pow(.6,i);a*=.5}return norm(fade(x))});
def('explosion',{variants:3,db:-5,ref:12,max:240,roll:.9,cap:3,prio:6,send:.6},r=>{const x=buf(2.4);mix(x,burst(.09,r,'hp',1200,.7,.008,.0003),0,1.3);mix(x,env(filt(noise(2.4,r),'lp',t=>180+5200*Math.exp(-t/.09),.8),t=>ad(t,.001,.22)),0,2.2);
 mix(x,tone(1.4,t=>34+85*Math.exp(-t/.09),t=>ad(t,.003,.3)),0,1);drive(x,3.2);mix(x,env(filt(noise(2.4,r,'brown'),'lp',240),t=>ad(t,.08,.6)),0,1.1);tail(x,r,2.4,.45,900);
 for(let i=0;i<34;i++){const at=.22+r()*r()*1.7;mix(x,burst(.04,r,'bp',1200+r()*3800,2,.006),at,.16*(1-at/2.2))}drive(x,1.3);return norm(fade(x,.0002,.5),.98)});
def('explosion_far',{variants:2,db:-13,ref:45,max:600,roll:.8,cap:3,prio:4,send:.1},r=>{const x=buf(3);mix(x,env(filt(noise(3,r),'lp',t=>110+380*Math.exp(-t/.2),.8),t=>ad(t,.012,.45)),0,2);mix(x,tone(1.2,t=>32+30*Math.exp(-t/.12),t=>ad(t,.01,.35)),0,1);for(let i=0;i<8;i++)mix(x,env(filt(noise(.8,r),'lp',420-i*30),t=>ad(t,.07,.16)),.25+i*.21+r()*.1,.6*Math.pow(.76,i));drive(x,1.4);return norm(fade(x,.004,.8),.9)});
def('shot_crossbow',{variants:3,db:-24,ref:3,max:30,prio:5,send:.15},r=>{const x=buf(.4);mix(x,tone(.3,t=>120+140*Math.exp(-t/.01),t=>ad(t,.001,.03)),0,.9);mix(x,modes(.35,[[205,.06,.6],[417,.04,.4],[1240,.015,.4]],r,.03),.004,.9);mix(x,env(filt(noise(.25,r),'bp',t=>2600-5000*t,1.2),t=>ad(t,.01,.045)),.008,.5);mix(x,click(r,1500),0,.6);return norm(fade(x))});
def('crossbow_draw',{variants:2,db:-26,ref:2,prio:3},r=>{const x=buf(1);for(let i=0;i<9;i++)mix(x,click(r,1100+i*70),.05+i*.075,.35+i*.04);mix(x,env(tone(.8,t=>160+110*t,()=>1,a=>Math.tanh(2*Math.sin(a+.7*Math.sin(a*1.01)))),t=>.12*bump(t,.45,.25)),0,1);mix(x,click(r,820),.78,1);return norm(fade(x))});
def('impact_bolt',{variants:3,db:-23,ref:3,max:35,prio:3},r=>{const x=modes(.4,[[170,.05,.8],[395,.035,.5],[880,.02,.3]],r,.1);mix(x,burst(.05,r,'bp',2500,.8,.006,.0003),0,.9);mix(x,env(tone(.3,92,()=>1,Math.sin),t=>.4*Math.exp(-t/.08)*Math.sin(t*160)),.01);return norm(fade(x))});
def('molotov_smash',{variants:2,db:-16,ref:5,max:80,prio:4,win:.2},r=>{const x=buf(1.6);mix(x,burst(.1,r,'hp',2800,.7,.014,.0003),0,.9);for(let i=0;i<22;i++){const f=2400+r()*5000;mix(x,modes(.16,[[f,.03,.4],[f*1.6,.02,.25]]),i?r()*r()*.5:0,.3*(.3+r()))}mix(x,env(filt(noise(1.6,r,'pink'),'lp',t=>300+2600*Math.exp(-(((t-.16)/.2)**2)),.8),t=>ad(t,.13,.3)),.04,2);return norm(fade(x,.0003,.3))});
def('fire',{loop:true,win:0,db:-25,ref:4,max:45,cap:4,prio:4,jitter:0},r=>{const T=5,F=.8,x=env(filt(noise(T+F,r,'brown'),'lp',420,.7),t=>.8+.2*Math.sin(t*11+3*Math.sin(t*2.3)));mix(x,filt(noise(T+F,r,'pink'),'bp',1200,.6),0,.18);for(let i=0;i<90;i++)mix(x,burst(.03,r,'bp',1500+r()*3500,1.5,.003,.0003),r()*(T+F-.05),.2+r()*r()*.9);return norm(loopify(x,F),.85)});
