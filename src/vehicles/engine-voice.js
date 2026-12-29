// What an engine sounds like, without any audio device: loops rendered from single cylinder firings, and the gearbox that decides the revs.
// sound.js plays the loops at the speed the gearbox asks for. Nothing here changes how a vehicle drives.
const {sin,cos,PI,exp,max,min,abs,round,ceil}=Math;

// anchors: revs at which a loop is rendered. tops: speed at the red line per gear, as a share of the top speed.
// uneven, late: how much the cylinders differ in strength and moment; pipe: exhaust resonances [Hz, Q, level]; knock: hard combustion of a diesel; tick: valve gear
export const ENGINES={
 petrol:{cyl:4,idle:850,red:5400,launch:2300,anchors:[850,1700,3000,4700],tops:[.25,.44,.68,1.06],uneven:.42,late:.05,pipe:[[95,1.1,.62],[240,1.3,.8],[560,1.6,1],[1350,1.7,.75],[2500,1.5,.35]],knock:.08,tick:.05,hiss:.16,shift:.17,pops:.12,level:1},
 diesel:{cyl:4,idle:640,red:2700,launch:1500,anchors:[640,1150,1800,2600],tops:[.18,.34,.56,.8,1.06],uneven:.4,late:.04,pipe:[[66,1.3,.8],[155,1.5,.9],[360,1.7,.85],[880,1.8,.6],[1900,1.6,.3]],knock:.34,tick:.07,hiss:.2,shift:.3,pops:0,level:1},
 single:{cyl:1,idle:1250,red:7600,launch:3300,anchors:[1250,2500,4300,6600],tops:[.27,.45,.64,.84,1.06],uneven:0,late:0,pipe:[[118,1.9,1],[290,2.4,.85],[690,2.8,.5],[1750,2.2,.24]],knock:.07,tick:.08,hiss:.22,shift:.11,pops:.5,level:1.15}
};
export const engineOf=kit=>kit?.bike?'single':kit?.tall?'diesel':'petrol';

const rng=s=>()=>((s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),(s^s>>>14)>>>0)/4294967296);
// One loop: a whole number of engine cycles (two turns each). It is rendered twice through the same filters and the second pass is kept,
// so that the end runs into the beginning without a click.
export function loop(name,rpm,sr=44100){
 const E=ENGINES[name],cycle=120/rpm,cycles=max(4,ceil(.8/cycle)),n=round(cycles*cycle*sr),r=rng(round(rpm)*7+E.cyl),x=new Float32Array(n),hard=new Float32Array(n),fire=E.cyl;
 const own=Array.from({length:fire},()=>1+(r()*2-1)*E.uneven),late=Array.from({length:fire},()=>(r()*2-1)*E.late);
 for(let c=0;c<cycles;c++)for(let i=0;i<fire;i++){
  // the exhaust valve opens for about a third of a turn: the pulse is long at idle and short at speed
  const at=((c+(i+late[i])/fire)/cycles)*n,len=min(.02,20/rpm)*sr,a=own[i]*(1+(r()*2-1)*.07);
  for(let j=0;j<len*2.2;j++){const u=j/len,p=(u<.12?u/.12:exp(-(u-.12)*3.2)),k=(round(at)+j+n)%n;x[k]+=a*p*(1+(r()*2-1)*E.hiss*2)}
  // hard sounds: combustion knock, and the valves between two firings
  for(let j=0,m=sr*.004;j<m;j++){const d=exp(-j/(sr*.0008));hard[(round(at)+j)%n]+=(r()*2-1)*d*E.knock*a*5;hard[(round(at+n/cycles/fire*.5)+j)%n]+=(r()*2-1)*d*E.tick*4}
 }
 let mean=0;for(const v of x)mean+=v/n;for(let i=0;i<n;i++)x[i]-=mean;
 const y=new Float32Array(n),F=E.pipe.map(([f,q,g])=>{const w=2*PI*f/sr,al=sin(w)/(2*q),a0=1+al;return {b:al/a0,a1:-2*cos(w)/a0,a2:(1-al)/a0,g,x1:0,x2:0,y1:0,y2:0}});
 let lp=0;
 for(let pass=0;pass<2;pass++)for(let i=0;i<n;i++){
  let s=0;const v=x[i]+hard[i]*.4;
  for(const f of F){const o=f.b*(v-f.x2)-f.a1*f.y1-f.a2*f.y2;f.x2=f.x1;f.x1=v;f.y2=f.y1;f.y1=o;s+=o*f.g}
  lp+=(x[i]-lp)*.05;y[i]=s*1.6+lp*.35+hard[i]*.22
 }
 let e=0;for(const v of y)e+=v*v/n;const g=.2/Math.sqrt(e);for(let i=0;i<n;i++)y[i]*=g;
 return y
}
// share of each loop at these revs: neighbours cross over with constant power
export function blend(name,rpm,out=[]){
 const A=ENGINES[name].anchors;let i=0;while(i<A.length-2&&rpm>A[i+1])i++;
 const t=min(1,max(0,Math.log(rpm/A[i])/Math.log(A[i+1]/A[i])));
 for(let k=0;k<A.length;k++)out[k]=k===i?cos(t*PI/2):k===i+1?sin(t*PI/2):0;return out
}

// Revs, gear and load of one vehicle. events: 'start', 'shift', 'pop'.
export class Gearbox{
 constructor(name,vmax){this.name=name;this.E=ENGINES[name];this.vmax=vmax;this.rpm=0;this.gear=1;this.load=0;this.cut=0;this.hold=0;this.was=false;this.events=[]}
 update(dt,speed,throttle,on,free=false){
  const E=this.E,v=abs(speed),thr=on?min(1,abs(throttle)):0;this.events.length=0;
  if(on&&!this.was)this.events.push('start');this.was=on;this.cut-=dt;this.hold-=dt;
  const at=g=>E.red*v/(E.tops[g-1]*this.vmax),share=at(this.gear)/E.red;
  if(on&&!free&&this.hold<=0){
   if(share>.46+.42*thr&&this.gear<E.tops.length){this.gear++;this.cut=E.shift;this.hold=.45;this.events.push('shift')}
   else if(share<.2+.16*thr&&this.gear>1){this.gear--;this.cut=E.shift*.7;this.hold=.3;this.events.push('shift')}
  }
  const cut=this.cut>0,pull=cut?0:thr;let want=0;
  if(on)want=free&&thr>.1?E.red*.96:max(E.idle,min(E.red,at(this.gear)),this.gear===1?E.idle+pull*(E.launch-E.idle):0);
  const before=this.load;this.load+=(pull-this.load)*(1-exp(-dt*(pull>this.load?16:22)));
  if(E.pops&&before>.6&&this.load<=.6&&!cut&&this.rpm>E.red*.55)this.lift=.5;
  if(this.lift>0){this.lift-=dt;if(((this.seed=((this.seed||7)*16807)%2147483647)/2147483647)<dt*22*E.pops)this.events.push('pop')}
  this.rpm+=(want-this.rpm)*(1-exp(-dt*(on?want>this.rpm?10:cut?14:5:3)));if(this.rpm<20)this.rpm=0;
  return this
 }
}
