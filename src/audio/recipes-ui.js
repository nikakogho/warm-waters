// Feedback, UI, stings and baked music instruments (panduri-like lute, doli-like drum).
import {def} from './registry.js';
import {buf,noise,env,mix,drive,fade,norm,filt,tone,modes,burst,ad,pluck,gain,bump,TAU,voice} from './dsp.js';
import {cloth} from './recipes-weapons.js';
import {hz} from './scale.js';
const ui=(n,db,f,o={})=>def(n,{db,bus:'ui',cap:3,prio:6,jitter:0,send:0,early:true,...o},r=>norm(fade(f(r),.001,.02)));
const tick=(r,f,a=1)=>mix(modes(.07,[[f,.008,.6*a],[f*2.4,.005,.3*a]]),burst(.02,r,'hp',3000,.7,.002),0,.25*a);
const wood=(sec,f,tau=.06)=>modes(sec,[[f,tau,.7],[f*2.76,tau*.35,.25],[f*5.4,tau*.15,.12]]);
ui('ui_hover',-39,r=>tick(r,1900));
ui('ui_click',-31,r=>{const x=wood(.16,620,.03);return mix(x,tick(r,1500),0,.7)});
ui('ui_confirm',-27,r=>{const x=buf(.7);mix(x,pluck(.7,hz(7),r,{damp:.992}),0,.8);mix(x,pluck(.6,hz(11),r,{damp:.992}),.07,.8);return x});
ui('ui_back',-31,r=>{const x=wood(.2,430,.035);return mix(x,wood(.12,330,.03),.05,.8)});
ui('ui_page',-32,r=>env(filt(noise(.3,r),'bp',t=>2200+3000*t/.3,.8),t=>bump(t,.1,.05)+.5*bump(t,.2,.03)));
ui('toast',-31,r=>{const x=buf(.5);mix(x,wood(.4,hz(11),.09),0,.7);mix(x,wood(.4,hz(14),.09),.08,.5);return x});
ui('hit',-24,r=>{const x=tick(r,2300);return mix(x,wood(.07,900,.012),0,.6)});
ui('hit_head',-22,r=>{const x=buf(.3);mix(x,tick(r,2600),0,1);mix(x,modes(.28,[[3150,.05,.4],[4730,.035,.25]]),.004,.8);return x});
ui('hit_kill',-22,r=>{const x=buf(.3);mix(x,tick(r,1900),0,1);mix(x,wood(.25,520,.05),.045,1);mix(x,tick(r,1400),.045,.6);return x});
ui('hurt',-20,r=>{const x=buf(.4);mix(x,tone(.35,t=>60+80*Math.exp(-t/.02),t=>ad(t,.002,.07)),0,1);mix(x,burst(.2,r,'lp',1200,.8,.035,.002),0,.9);return drive(x,1.8)},{variants:3});
ui('heartbeat',-25,r=>{const x=buf(.6);for(const[a,g]of[[.01,1],[.27,.65]]){mix(x,tone(.3,t=>48+40*Math.exp(-t/.025),t=>ad(t,.008,.06)),a,g);mix(x,burst(.12,r,'lp',260,.8,.03,.006),a,g*1.2)}return drive(x,1.8)});
ui('heal',-26,r=>{const x=buf(1.1);mix(x,burst(.3,r,'bp',3300,.9,.09,.03),0,.35);mix(x,cloth(r,.35),.1,.6);mix(x,norm(voice(.55,r,{f0:t=>120-25*t,amp:t=>bump(t,.2,.12),keys:[[0,[600,1100,2500,3300]],[.5,[400,900,2300,3200]]],breath:2,rasp:0})),.45,.45);return x});
ui('ear_ring',-33,r=>tone(2.6,3850,t=>Math.min(1,t/.02)*Math.exp(-t/.8)),{win:.4});
ui('tag',-25,r=>{const x=buf(.55);mix(x,modes(.5,[[1318,.09,.5],[2636,.04,.2]]),0,.9);mix(x,modes(.45,[[1976,.12,.5],[3952,.05,.15]]),.075,1);return x});
ui('pickup',-28,r=>{const x=buf(.35);mix(x,cloth(r,.25),0,.9);mix(x,wood(.2,700,.03),.08,.4);return x},{variants:2});
ui('pickup_ammo',-26,r=>{const x=buf(.45);mix(x,cloth(r,.25),0,.6);for(let i=0;i<4;i++)mix(x,tick(r,1500+r()*1100),.05+i*.055,.7);return x},{variants:2});
ui('pickup_medkit',-27,r=>{const x=buf(.45);mix(x,cloth(r,.35),0,.9);mix(x,tick(r,1200),.12,.8);mix(x,tick(r,900),.24,.6);return x});
ui('pickup_intel',-26,r=>{const x=buf(1);mix(x,env(filt(noise(.3,r),'bp',3600,.8),t=>bump(t,.08,.04)+.6*bump(t,.19,.03)),0,.8);mix(x,pluck(.8,hz(9),r,{damp:.993}),.16,.6);return x});
const run=(r,notes,gap,sec=1.6,o={})=>{const x=buf(sec);notes.forEach((d,i)=>mix(x,pluck(sec-i*gap,hz(d),r,{damp:.995,...o}),i*gap,.8));return x};
ui('objective',-24,r=>run(r,[4,7,11],.11));
ui('objective_fail',-26,r=>run(r,[4,3,0],.16,1.6,{bright:.25}));
ui('weapon_empty_warn',-34,r=>tick(r,1200));
const roll=(r,x,from,n,gap,a)=>{for(let i=0;i<n;i++)mix(x,doli(r,'tek'),from+i*gap,a*(.35+.65*i/n))};
ui('sting_suspicious',-27,r=>{const x=run(r,[0,1],.09,1.8,{bright:.2});mix(x,tone(1.6,t=>hz(-7),t=>.35*bump(t,.5,.4)),0,1);return x},{win:.4,cap:1});
ui('sting_detect',-19,r=>{const x=run(r,[-7,0,3,4],.012,1.9,{bright:.9});mix(x,doli(r,'dum'),0,1.2);roll(r,x,.12,6,.055,.7);mix(x,doli(r,'dum'),.46,1.3);mix(x,run(r,[-7,1,4,8],.01,1.4,{bright:.9}),.46,.8);return drive(x,1.4)},{win:.4,cap:1});
ui('sting_clear',-27,r=>run(r,[3,1,0,0],.17,2.2,{bright:.3}),{win:.4,cap:1});
ui('sting_cleared',-20,r=>{const x=run(r,[0,4,7,11],.09,2.6,{bright:.7});mix(x,doli(r,'dum'),0,.9);roll(r,x,.18,4,.06,.4);mix(x,doli(r,'dum'),.44,1.1);mix(x,run(r,[0,4,7,14],.012,2.1,{bright:.8}),.44,.9);return x},{win:.4,cap:1});
ui('sting_death',-21,r=>{const x=run(r,[-7,-3],.02,3.2,{bright:.25});mix(x,doli(r,'dum'),0,1.1);mix(x,run(r,[-1,-7],.35,2.6,{bright:.2}),.5,.8);mix(x,doli(r,'dum'),.85,.6);return x},{win:.4,cap:1});
// ---- instruments (not for play(), but harmless if you do) ----
const inst=(n,db,f,o={})=>def(n,{db,bus:'music',cap:32,prio:9,jitter:0,send:0,early:true,win:.2,...o},(r,i)=>norm(fade(f(r,i),.0005,.08)));
export const PLUCK_ROOTS=[-7,-3,0,2,4,7,9,11,14];               // scale degrees with their own sample
inst('panduri',-20,(r,i)=>{const f=hz(PLUCK_ROOTS[i]),x=pluck(1.7,f,r,{bright:.55,damp:.9945,pos:.16});filt(filt(x,'pk',420,1.2,5),'pk',1150,1.5,4);filt(x,'hp',90);mix(x,burst(.03,r,'bp',2600,1,.004),0,.12);return x},{variants:PLUCK_ROOTS.length});
inst('panduri_mute',-23,(r,i)=>{const x=pluck(.45,hz(PLUCK_ROOTS[i]),r,{bright:.35,damp:.965,pos:.12});filt(x,'pk',400,1.2,5);mix(x,burst(.03,r,'bp',1800,1,.006),0,.2);return x},{variants:PLUCK_ROOTS.length});
export function doli(r,k){if(k==='dum'){const x=tone(.6,t=>76+70*Math.exp(-t/.018)+(1-Math.exp(-t/.2))*-8,t=>ad(t,.0015,.13));mix(x,modes(.3,[[171,.05,.3],[262,.035,.2]],r,.03));mix(x,burst(.08,r,'lp',1600,.8,.012),0,.7);return drive(x,1.5)}
 if(k==='tek'){const x=modes(.2,[[395,.028,.6],[702,.022,.5],[1130,.014,.35],[1720,.01,.25]],r,.03);return mix(x,burst(.07,r,'bp',3100,.7,.009),0,.9)}
 if(k==='edge'){const x=modes(.12,[[840,.012,.5],[1490,.009,.4]],r,.04);return mix(x,burst(.04,r,'hp',2600,.7,.005),0,.6)}
 const x=tone(1.5,t=>41+34*Math.exp(-t/.04),t=>ad(t,.004,.36));return mix(x,burst(.2,r,'lp',300,.8,.05,.004),0,1)}
inst('doli_dum',-19,r=>doli(r,'dum'),{variants:3});inst('doli_tek',-22,r=>doli(r,'tek'),{variants:4});inst('doli_edge',-27,r=>doli(r,'edge'),{variants:4});inst('drum_low',-19,r=>doli(r,'low'),{variants:2});
