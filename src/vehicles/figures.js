// Seated soldiers for the fleet, drawn into a Batch like the vehicles.
// Local origin on the seat pan, facing +Z, crown of the helmet at .78.
import {L} from '../world/textures.js';

const both=[-1,1],cloth=0x5a6548,web=0x3a4230,shell=0x5b6448,skin=0xa9795c,shadow=0x4a3329,glove=0x2c2d2a,boot=0x26231f,gun=0x222423;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

// Smooth tube through [x,y,z,half width,half depth] stations, closed at the ends.
export function tube(B,line,color,{sides=10,layer=L.cloth,cap=true}={}){
 const all=unit(sub(line.at(-1).slice(0,3),line[0].slice(0,3))),ref=Math.abs(all[1])>.72?[0,0,1]:[0,-1,0];
 const rings=line.map((q,i)=>{
  const p=q.slice(0,3),d=unit(sub(line[Math.min(line.length-1,i+1)].slice(0,3),line[Math.max(0,i-1)].slice(0,3)));
  const U=unit(cross(d,ref)),V=cross(U,d),ru=q[3],rv=q[4]??q[3];
  return Array.from({length:sides},(_,k)=>{
   const a=k/sides*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
   return {p:p.map((v,j)=>v+U[j]*c*ru+V[j]*s*rv),n:unit(U.map((u,j)=>u*c*rv+V[j]*s*ru))}
  })
 });
 for(let i=0;i+1<rings.length;i++)for(let k=0;k<sides;k++){
  const j=(k+1)%sides,q=[rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j]];
  B.quad(...q.map(v=>v.p),layer,color,{ln:true,nrm:q.map(v=>v.n)})
 }
 if(cap)for(const [i,flip] of [[0,0],[rings.length-1,1]]){
  const m=line[i].slice(0,3),r=rings[i];
  for(let k=0;k<sides;k++){const a=r[k].p,b=r[(k+1)%sides].p;flip?B.tri(m,b,a,layer,color):B.tri(m,a,b,layer,color)}
 }
}

// arms: 'wheel' | 'rifle' | 'rest'. legs: 'cab' | 'bench'.
export function person(B,{arms='wheel',legs='cab',heavy=false,masked=false,goggles=false}={}){
 const T=(line,c,o)=>tube(B,line,c,o),k=heavy?1.12:1,coat=heavy?0x475043:cloth;
 const box=(x,y,z,w,h,d,c,l=L.cloth)=>B.box(x,y-h/2,z,w,h,d,l,c,{skip:'',ao:.8});
 const rod=(a,b,w,c,h=w)=>B.beam(a,b,w,h,L.metal,c,{caps:1});
 T([[0,0,0,.15,.12],[0,.15,.004,.165*k,.122*k],[0,.29,.002,.196*k,.128*k],[0,.375,-.006,.192*k,.108*k],[0,.422,-.012,.122,.08],[0,.455,-.004,.071,.066]],coat,{sides:12});
 // plate carrier: a shell just outside the coat, with straps and pouches
 T([[0,.055,.006,.182*k,.15*k],[0,.2,.008,.196*k,.158*k],[0,.335,.002,.19*k,.142*k]],web,{sides:12});
 for(const s of both)rod([s*.108,.33,.135*k],[s*.112,.42,-.02],.05,web,.02);
 for(const x of [-.1,0,.1])box(x,.135,.17*k,.08,.13,.05,0x4d5640);
 box(.1,.285,.148*k,.062,.09,.036,gun);rod([.123,.31,.14*k],[.135,.47,.1],.008,gun);
 // head: chin, cheeks, brow; then the few features that read at a glance
 T([[0,.43,-.006,.056,.056],[0,.5,.004,.053,.055]],masked?gun:skin,{cap:false,sides:8});
 T([[0,.474,.044,.024,.022],[0,.492,.034,.045,.052],[0,.535,.022,.062,.076],[0,.59,.012,.07,.088],[0,.65,.004,.072,.088]],masked?gun:skin,{sides:12});
 if(masked)box(0,.594,.085,.092,.03,.03,skin);
 B.tri([-.013,.558,.098],[.013,.558,.098],[0,.556,.121],L.cloth,masked?gun:shadow);
 for(const s of both){
  B.tri(...(s>0?[[.014,.557,.097],[0,.6,.1],[0,.556,.121]]:[[0,.6,.1],[-.014,.557,.097],[0,.556,.121]]),L.cloth,masked?gun:0x9b6d52);
  box(s*.028,.597,.1,.021,.009,.006,shadow);box(s*.029,.611,.101,.03,.007,.008,0x3b2c22);
  if(!masked)box(s*.074,.58,.005,.014,.045,.03,skin);
  // chin strap in front of the ear
  rod([s*.079,.632,.03],[s*.05,.492,.042],.013,web,.007);
 }
 if(!masked)box(0,.52,.0925,.036,.006,.008,shadow);
 // helmet with cover band, mount and rolled edge
 T([[0,.619,-.012,.112,.131],[0,.632,-.012,.116,.135],[0,.69,-.01,.108,.126],[0,.737,-.012,.081,.096],[0,.765,-.014,.043,.052],[0,.774,-.014,.004,.004]],shell,{sides:14});
 T([[0,.643,-.012,.1175,.1365],[0,.662,-.012,.1155,.1345]],web,{sides:14,cap:false});
 box(0,.7,.112,.036,.034,.024,gun);
 for(const s of both)box(s*.114,.622,-.004,.02,.062,.06,gun);
 if(goggles){box(0,.677,.121,.142,.044,.026,gun);for(const s of both)box(s*.034,.677,.136,.056,.03,.004,0x59707a)}
 if(heavy)for(const s of both)T([[s*.165,.42,-.01,.05,.075],[s*.24,.38,0,.062,.09],[s*.268,.3,.012,.045,.075]],web,{sides:8});

 const arm=(s,elbow,wrist,hand)=>{
  T([[s*.12*k,.372,-.006,.05],[s*.175*k,.372,-.003,.066],[s*.22*k,.345,.006,.066],[(s*.215*k+elbow[0])/2,(.36+elbow[1])/2,elbow[2]*.42,.056],[...elbow,.053],[...elbow.map((v,i)=>v+(wrist[i]-v)*.55),.048],[...wrist,.036]],coat,{sides:9});
  T([[...wrist,.031],[...wrist.map((v,i)=>v+(hand[i]-v)*.45),.042,.036],[...hand,.036,.03]],glove,{sides:8})
 };
 if(arms==='wheel')for(const s of both)arm(s,[s*.272,.2,.14],[s*.19,.262,.295],[s*.172,.292,.372]);
 else if(arms==='rest')for(const s of both)arm(s,[s*.262,.175,.06],[s*.165,.115,.235],[s*.11,.108,.305]);
 else{
  arm(1,[.268,.185,.05],[.145,.17,.255],[.07,.186,.31]);arm(-1,[-.26,.215,.12],[-.205,.27,.31],[-.17,.29,.375]);
  // rifle across the lap, muzzle down and outboard
  rod([.27,.06,.23],[.1,.165,.3],.075,gun,.045);rod([.12,.155,.295],[-.17,.32,.375],.062,gun,.048);
  rod([-.16,.315,.372],[-.44,.475,.45],.021,gun);rod([.02,.2,.32],[.005,.08,.35],.05,gun,.03);
  if(heavy){box(-.03,.16,.36,.14,.12,.12,web);rod([-.3,.395,.41],[-.31,.27,.44],.014,gun)}
 }
 const floor=legs==='bench'?-.36:-.385,knee=legs==='bench'?.36:.4;
 for(const s of both){
  T([[s*.085,.05,-.02,.082,.074],[s*.105,.062,.2,.08,.074],[s*.125,.06,knee,.062,.062],[s*.125,.02,knee+.045,.055,.055]],coat,{sides:9});
  T([[s*.125,.05,knee+.012,.056],[s*.122,-.13,knee+.026,.052],[s*.12,floor+.13,knee+.02,.045]],coat,{sides:8});
  T([[s*.12,floor+.17,knee+.012,.049,.052],[s*.12,floor+.05,knee+.018,.047,.06],[s*.12,floor+.002,knee+.024,.05,.072]],boot,{sides:8});
  box(s*.12,floor+.032,knee+.115,.092,.062,.13,boot);
  box(s*.126,.055,knee+.052,.09,.1,.026,web)
 }
}
