// Marks in the snow. Two views of the same list: a list of strokes in memory (who, when, where: patrols can follow it) and two world-locked,
// wrapping textures around the player that the snow material reads (near 2.5 cm per texel, far 22 cm). Strokes that come back into range are drawn again.
//   const T=new Tracks(renderer); T.add(x0,z0,x1,z1,{w,depth,berm,scrape,who,kind}); T.foot(x,z,yaw,left,who); T.update(x,z,time)
//   T.near(x,z,r,{who,since}) -> index of the newest stroke or -1; T.next(i) -> the following stroke of the same maker or -1; T.get(i)
import * as THREE from 'three';
const N=14000,F=11,MAXI=1500; // floats per stroke: x0 z0 x1 z1 half-width depth berm scrape kind time who
const VS=`attribute vec4 a,b;varying vec2 q;varying vec4 k;varying float len;uniform vec4 win;uniform float soft;
void main(){vec2 A=a.xy,B=a.zw,d=B-A;float l=length(d);d=l>1e-4?d/l:vec2(0.,1.);vec2 n=vec2(-d.y,d.x);float w=b.x+soft,e=b.w>1.5?0.:w*.5+soft;vec2 p=(A+B)*.5+d*position.y*(l*.5+e)+n*position.x*w*(b.w>1.5?1.:1.9);
 q=vec2(position.x*w*(b.w>1.5?1.:1.9),position.y*(l*.5+e));len=l*.5;k=b;gl_Position=vec4((p-win.xy)*win.z*2.,0.,1.);}`;
// a groove with a raised rim; kind 1 = foot (rounded sole), 2 = wipe
const FS=`varying vec2 q;varying vec4 k;varying float len;uniform float soft;
void main(){if(k.w>1.5){gl_FragColor=vec4(0.);return;}float w=k.x,x=abs(q.x),y=max(0.,abs(q.y)-len),r=k.w>.5?length(vec2(q.x*1.05,q.y*max(.2,w/(len+w*.5)))):length(vec2(x,y));
 float g=1.-smoothstep(w-soft*.5-w*.22,w+soft*.5,r),rim=smoothstep(w*.85,w*1.15,r)*(1.-smoothstep(w*1.2,w*1.85+soft,r));gl_FragColor=vec4(g*k.y,rim*fract(k.z),g*floor(k.z)*.01,1.);}`;
class Layer{
 constructor(R,size,px,soft){this.R=R;this.size=size;this.c=[1e9,1e9];this.grid=size/32;this.rt=new THREE.WebGLRenderTarget(px,px,{depthBuffer:false,generateMipmaps:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  const g=this.g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);this.a=new THREE.InstancedBufferAttribute(new Float32Array(MAXI*4),4);this.b=new THREE.InstancedBufferAttribute(new Float32Array(MAXI*4),4);for(const q of[this.a,this.b])q.setUsage(THREE.DynamicDrawUsage);g.setAttribute('a',this.a);g.setAttribute('b',this.b);g.instanceCount=0;
  const U=this.u={win:{value:new THREE.Vector4(size/2,size/2,1/size,0)},soft:{value:soft}},mk=o=>new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:FS,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,transparent:true,...o});
  this.wipe=mk({blending:THREE.NoBlending});this.draw=mk({blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});this.m=new THREE.Mesh(g,this.draw);this.m.frustumCulled=false;this.s=new THREE.Scene();this.s.add(this.m);this.cam=new THREE.Camera();this.n=0;this.win=new THREE.Vector4(0,0,size,1/size);this.soft=soft}
 put(x0,z0,x1,z1,w,d,mix,k){const S=this.size,ox=Math.floor(Math.min(x0,x1)/S)*S,oz=Math.floor(Math.min(z0,z1)/S)*S,m=w*2+this.soft;x0-=ox;x1-=ox;z0-=oz;z1-=oz;const X=[0],Z=[0];if(Math.max(x0,x1)+m>S)X.push(-S);if(Math.min(x0,x1)-m<0)X.push(S);if(Math.max(z0,z1)+m>S)Z.push(-S);if(Math.min(z0,z1)-m<0)Z.push(S);
  for(const i of X)for(const j of Z){if(this.n>=MAXI)this.flush(this.draw);const q=this.n++;this.a.setXYZW(q,x0+i,z0+j,x1+i,z1+j);this.b.setXYZW(q,w,d,mix,k)}}
 flush(mat){if(!this.n)return;const R=this.R,o=R.getRenderTarget(),ac=R.autoClear,sm=R.shadowMap.autoUpdate;for(const q of[this.a,this.b]){q.clearUpdateRanges();q.addUpdateRange(0,this.n*4);q.needsUpdate=true}this.g.instanceCount=this.n;this.m.material=mat;R.autoClear=false;R.setRenderTarget(this.rt);R.render(this.s,this.cam);R.setRenderTarget(o);R.autoClear=ac;R.shadowMap.autoUpdate=sm;this.n=0}
 // slide the window: clear what comes in, then draw the strokes that lie there
 move(x,z,T){const g=this.grid,S=this.size,cx=Math.round(x/g)*g,cz=Math.round(z/g)*g,dx=cx-this.c[0],dz=cz-this.c[1];if(!dx&&!dz)return;this.flush(this.draw);const all=Math.abs(dx)>=S||Math.abs(dz)>=S,L=[];
  if(all)L.push([cx-S/2,cz-S/2,cx+S/2,cz+S/2]);else{if(dx)L.push(dx>0?[cx+S/2-dx,cz-S/2,cx+S/2,cz+S/2]:[cx-S/2,cz-S/2,cx-S/2-dx,cz+S/2]);if(dz)L.push(dz>0?[cx-S/2,cz+S/2-dz,cx+S/2,cz+S/2]:[cx-S/2,cz-S/2,cx+S/2,cz-S/2-dz])}
  this.c=[cx,cz];this.win.x=cx;this.win.y=cz;
  if(all){const R=this.R,o=R.getRenderTarget(),c=R.getClearColor(new THREE.Color()),a=R.getClearAlpha();R.setRenderTarget(this.rt);R.setClearColor(0,0);R.clear(true,false,false);R.setRenderTarget(o);R.setClearColor(c,a)}
  else{const w0=this.soft;this.soft=0;this.u.soft.value=0;for(const[a,b,c,d]of L){const h=(c-a)/2;this.put(a+h,b,a+h,d,h,0,0,2)}this.flush(this.wipe);this.soft=this.u.soft.value=w0}
  const D=T.d;for(let i=0;i<T.count;i++){const o=i*F,x0=D[o],z0=D[o+1],x1=D[o+2],z1=D[o+3],m=D[o+4]*2;for(const[a,b,c,d]of L)if(Math.max(x0,x1)+m>a&&Math.min(x0,x1)-m<c&&Math.max(z0,z1)+m>b&&Math.min(z0,z1)-m<d){this.stroke(D,o);break}}}
 stroke(D,o){this.put(D[o],D[o+1],D[o+2],D[o+3],D[o+4],D[o+5],Math.min(.99,D[o+6])+Math.floor(D[o+7]*99),D[o+8])}}
export class Tracks{
 constructor(R){this.d=new Float32Array(N*F);this.count=0;this.head=0;this.t=0;this.near_=new Layer(R,51.2,2048,.02);this.far_=new Layer(R,230.4,1024,.2);this.whos=[]}
 uniforms(){return{sTrk:{value:this.near_.rt.texture},sWin:{value:this.near_.win},sTrk2:{value:this.far_.rt.texture},sWin2:{value:this.far_.win}}}
 add(x0,z0,x1,z1,{w=.05,depth=.5,berm=.3,scrape=0,who='player',kind=0}={}){let id=this.whos.indexOf(who);if(id<0)id=this.whos.push(who)-1;const i=this.head,o=i*F,D=this.d;this.head=(i+1)%N;this.count=Math.min(N,this.count+1);D[o]=x0;D[o+1]=z0;D[o+2]=x1;D[o+3]=z1;D[o+4]=w;D[o+5]=depth;D[o+6]=berm;D[o+7]=scrape;D[o+8]=kind;D[o+9]=this.t;D[o+10]=id;this.near_.stroke(D,o);this.far_.stroke(D,o);return i}
 foot(x,z,yaw,left,who='player',depth=.8){const s=Math.sin(yaw),c=Math.cos(yaw),sd=left?-.11:.11,fx=-s*.075,fz=-c*.075;x+=c*sd;z-=s*sd;return this.add(x-fx,z-fz,x+fx,z+fz,{w:.062,depth,berm:.55*depth,who,kind:1})}
 update(x,z,t){this.t=t;for(const l of[this.near_,this.far_]){l.move(x,z,this);l.flush(l.draw)}}
 clear(){this.count=this.head=0;for(const l of[this.near_,this.far_]){l.c=[1e9,1e9];l.n=0}}
 near(x,z,r=2,{who=null,since=-1e9}={}){let b=-1,bt=since;const D=this.d,id=who===null?-1:this.whos.indexOf(who);for(let i=0;i<this.count;i++){const o=i*F;if(D[o+9]<bt||(id>=0&&D[o+10]!==id)||(D[o]-x)**2+(D[o+1]-z)**2>r*r)continue;bt=D[o+9];b=i}return b}
 next(i){const D=this.d,id=D[i*F+10];for(let k=1;k<9;k++){const j=(i+k)%N;if(j>=this.count||j===this.head)return -1;if(D[j*F+10]===id&&D[j*F+9]>=D[i*F+9])return j}return -1}
 get(i){const o=i*F,D=this.d;return{x:D[o+2],z:D[o+3],time:D[o+9],who:this.whos[D[o+10]],kind:D[o+8]}}}
