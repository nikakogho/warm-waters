// Playable Tbilisi Weather Tactics:
//   1. Heavy rain (rainfall > 0.35) masks outdoor footsteps by up to 35% in perception.js.
//   2. Periodic lightning flash + rolling procedural thunderclap opens a 1.6 s Sniper-Elite-style
//      acoustic window masking a single unsuppressed gunshot or glass shatter beyond 12 m.
//   3. Wet streets (weather.wet) feed directly into vehicle tyre grip (up to 22% wet braking/cornering slip).
import {def} from '../audio/registry.js';
import {buf,env,norm} from '../audio/dsp.js';

const RAIN_MIN=.35,THUNDER_WINDOW=1.6;

def('thunder_clap',{db:-6,ref:18,max:300,roll:.5,cap:1,prio:7,send:.55},()=>{
 const n=2.4,x=buf(n),sr=x.length/n;
 let lp=0,lp2=0;
 for(let i=0;i<x.length;i++){
  const t=i/sr,white=Math.random()*2-1;
  lp+=.018*(white-lp);
  lp2+=.006*(lp-lp2);
  const crack=t<.18?white*Math.exp(-t*14)*.55:0;
  const rumble=lp2*5.5*(1+.35*Math.sin(t*11))*Math.exp(-t*.85);
  x[i]=Math.tanh(crack+rumble)
 }
 return norm(env(x,t=>t<.02?t/.02:Math.exp(-t*.75)),.92)
});

export function installWeatherTactics(g){
 const {bus}=g;
 let thunderLeft=0,nextThunder=18,flash=0;

 const rainfall=()=>g.city?.weather?.rainfall??0;
 const wet=()=>g.city?.weather?.wet??0;

 // 0..0.35 outdoor footstep hearing reduction during heavy rain.
 function rainMask(){
  const r=rainfall();
  if(r<=RAIN_MIN)return 0;
  return Math.min(.35,((r-RAIN_MIN)/(1-RAIN_MIN))*.35)
 }

 const thunderMask=()=>thunderLeft>0;

 function triggerThunder(){
  thunderLeft=THUNDER_WINDOW;
  flash=1;
  nextThunder=22+Math.random()*16;
  g.audio?.play?.('thunder_clap',{volume:.9,pitch:.88+Math.random()*.24});
  bus?.emit?.('city:thunder',{duration:THUNDER_WINDOW});
  if(g.story?.roaming&&g.state==='playing')g.ui?.toast?.('Thunderclap · Sound masked briefly','info')
 }

 bus?.on?.('reset',()=>{thunderLeft=0;flash=0;nextThunder=16});

 function update(dt){
  if(!(dt>0))return;
  if(thunderLeft>0)thunderLeft=Math.max(0,thunderLeft-dt);
  if(flash>0)flash=Math.max(0,flash-dt*4.5);
  if(rainfall()>.38){
   if((nextThunder-=dt)<=0)triggerThunder()
  }else{
   nextThunder=Math.max(nextThunder,8)
  }
 }

 return {
  rainMask,
  thunderMask,
  wet,
  get flash(){return flash},
  triggerThunder,
  update
 }
}
