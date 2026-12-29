// Half-resolution GTAO straight from the depth buffer: horizon search in 2-3 slices per pixel, cosine-weighted arc, thickness falloff,
// depth-aware blur. With TAA the slice angle rotates every frame, so ultra resolves ~16 slices.
import * as THREE from 'three';
import {pass,target,LIN} from './fsq.js';
const AO=`uniform sampler2D tD;uniform vec2 px,tn;uniform float frame;${LIN}
vec3 V(vec2 u,float z){return vec3((u*2.-1.)*tn*z,-z);}
float Z(vec2 u){float d=textureLod(tD,u,0.).x;return d<.042?1e5:lin(d);}
void main(){float d=textureLod(tD,vUv,0.).x,z=lin(d);// The viewmodel owns the nearest 4% of device depth. Use the sign
 // of the existing half-float depth channel to keep the two spaces separate.
 if(d<.04){gl_FragColor=vec4(1.,-lin(d*25.),0.,1.);return;}
 if(d>=.99999||d<.042||z>160.){gl_FragColor=vec4(1.,min(z,250.)/250.,0.,1.);return;}
 vec3 p=V(vUv,z);vec2 o=px;float zl=Z(vUv-vec2(o.x,0)),zr=Z(vUv+vec2(o.x,0)),zd=Z(vUv-vec2(0,o.y)),zu=Z(vUv+vec2(0,o.y));
 vec3 dx=abs(zr-z)<abs(z-zl)?V(vUv+vec2(o.x,0),zr)-p:p-V(vUv-vec2(o.x,0),zl),dy=abs(zu-z)<abs(z-zd)?V(vUv+vec2(0,o.y),zu)-p:p-V(vUv-vec2(0,o.y),zd);
 vec3 n=normalize(cross(dx,dy)),v=normalize(-p);float R=clamp(.9+z*.03,.9,3.);vec2 rad=min(R/(z*tn)*.5,vec2(.14,.22));
 vec2 q=gl_FragCoord.xy+5.588238*mod(frame,64.);float j=fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715)))),j2=fract(j*7.31+.37*mod(frame,8.)),s=0.;
 for(int i=0;i<SL;i++){float a=(float(i)+j)*3.14159265/float(SL);vec2 w=vec2(cos(a),sin(a));vec3 dv=vec3(w,0.),ax=normalize(cross(dv,v)),t=cross(v,ax);vec3 pn=n-ax*dot(n,ax);float ln=length(pn);float g=sign(dot(pn,t))*acos(clamp(dot(pn,v)/max(ln,1e-4),-1.,1.));
  float h0=-1.,h1=-1.;
  for(int k=0;k<ST;k++){float r=(float(k)+.35+.65*j2)/float(ST);r*=r;vec2 e=w*rad*r+w*px*1.2;
   vec3 A=V(vUv+e,Z(vUv+e))-p,B=V(vUv-e,Z(vUv-e))-p;float la=length(A),lb=length(B);float fa=clamp(1.-la/R,0.,1.),fb=clamp(1.-lb/R,0.,1.);fa=min(1.,fa*2.);fb=min(1.,fb*2.);
   h1=max(h1,mix(-1.,dot(A/la,v),fa));h0=max(h0,mix(-1.,dot(B/lb,v),fb));}
  float H1=acos(clamp(h1,-1.,1.)),H0=-acos(clamp(h0,-1.,1.));H1=g+min(H1-g,1.5708);H0=g+max(H0-g,-1.5708);
  s+=ln*.25*(-cos(2.*H1-g)+cos(g)+2.*H1*sin(g)-cos(2.*H0-g)+cos(g)+2.*H0*sin(g));}
 float ao=clamp(s/float(SL),0.,1.);gl_FragColor=vec4(mix(pow(ao,1.25),1.,smoothstep(90.,160.,z)),min(z,250.)/250.,0.,1.);}`;
const BL=`uniform sampler2D t;uniform vec2 px;
// On hands and weapons replace the 25-tap world blur with eight opposed
// pairs. A sloping surface cancels out. Two closer neighbours shade a
// recess, while the sky and unrelated surfaces cannot darken a silhouette.
float crease(vec2 off,float z,float width){
 vec2 q=-vec2(texture2D(t,vUv-off).y,texture2D(t,vUv+off).y);
 vec2 h=(z-q)/width;
 return smoothstep(.08,1.3,h.x+h.y)*(1.-smoothstep(1.8,4.,max(abs(h.x),abs(h.y))))*step(0.,min(q.x,q.y));
}
float contacts(float z){
 float s=0.;
 for(int i=0;i<2;i++){
  float radius=i==0?1.5:4.;
  float width=max(.001,radius*px.y*z);
  vec2 d=px*radius;
  s+=crease(vec2(d.x,0.),z,width)+crease(vec2(0.,d.y),z,width);
  s+=crease(d*.707,z,width)+crease(vec2(d.x,-d.y)*.707,z,width);
 }
 return min(.48,s*.082);
}
void main(){vec2 c=texture2D(t,vUv).xy;
 if(c.y<0.){gl_FragColor=vec4(1.,-contacts(-c.y),0.,1.);return;}
 float s=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 q=texture2D(t,vUv+vec2(x,y)*px).xy;float k=max(.001,1.-abs(q.y-c.y)*max(60.,250./(1.+c.y*200.)));s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`;
export function createAO([sl,st]){const o={format:THREE.RGFormat},a=target(o),b=target(o),v=()=>({value:new THREE.Vector2()});
 const P=pass(AO,{tD:{value:null},px:v(),nf:v(),tn:v(),frame:{value:0}},{SL:sl,ST:st}),Q=pass(BL,{t:{value:a.texture},px:v()});
 return{texture:b.texture,size(w,h){w=Math.max(1,w>>1);h=Math.max(1,h>>1);a.setSize(w,h);b.setSize(w,h);P.u.px.value.set(1/w,1/h);Q.u.px.value.set(1/w,1/h)},
  render(R,depth,cam,frame){const u=P.u;u.tD.value=depth;u.nf.value.set(cam.near,cam.far);const t=Math.tan(cam.fov*Math.PI/360)/cam.zoom;u.tn.value.set(t*cam.aspect,t);u.frame.value=Math.max(0,frame);P.render(R,a);Q.render(R,b)},
  dispose(){a.dispose();b.dispose();P.dispose();Q.dispose()}}}
