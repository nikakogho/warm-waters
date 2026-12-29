import './lib/manual-only.mjs';
// node tools/bake-sky.mjs [preview.png]: ray-marches the dawn cloud deck once and writes assets/cine/clouds.webp
// (R opacity, G sunlight scattered to the eye, B skylight; u = azimuth, v = sqrt(elevation)). The sky gradient itself stays analytic in src/cine/sky.js.
import fs from 'fs';import path from 'path';import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.resolve(import.meta.dirname,'..'),az=118*Math.PI/180,el=19*Math.PI/180,S=[Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)].map(n=>n.toFixed(6));
const FS=`#version 300 es
precision highp float;uniform vec2 res;uniform float y0;out vec4 o;const vec3 S=vec3(${S});
float h(vec3 p){uvec3 q=uvec3(ivec3(p)+ivec3(9000))*uvec3(1597334673u,3812015801u,2798796415u);uint n=(q.x^q.y^q.z)*1597334673u;return float(n>>8)/16777216.;}
float n(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(p),h(p+vec3(1,0,0)),f.x),mix(h(p+vec3(0,1,0)),h(p+vec3(1,1,0)),f.x),f.y),mix(mix(h(p+vec3(0,0,1)),h(p+vec3(1,0,1)),f.x),mix(h(p+vec3(0,1,1)),h(p+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p,int k){float a=.5,s=0.;for(int i=0;i<k;i++){s+=a*n(p);p=p*2.07+vec3(7.1,3.7,1.9);a*=.5;}return s;}
// km. Broken altocumulus / stratocumulus banks between 2.1 and 3.3 km, drawn out by the wind
const float A=2.1,B=3.3;
float cover(vec2 q){vec2 w=q+1.6*vec2(n(vec3(q*.16,1.)),n(vec3(q*.16,9.)));float a=fb(vec3(w.x*.10+w.y*.05,w.y*.24-w.x*.09,3.3),4);return smoothstep(.43,.74,a);}
float den(vec3 p,int k){float y=(p.y-A)/(B-A);if(y<0.||y>1.)return 0.;float c=cover(p.xz);if(c<.02)return 0.;float shape=smoothstep(0.,.12,y)*(1.-smoothstep(.25+.7*c,.45+.75*c,y));
 float b=1.-abs(2.*n(p*vec3(1.1,1.7,1.1)+3.)-1.),d=fb(p*vec3(1.7,2.4,1.7),k);float r=c*shape*(.55+.6*b)-(1.-d)*.62;return clamp(r*2.6,0.,1.);}
float shell(float h,vec3 d){float R=6371.;float b=R*d.y;return -b+sqrt(b*b+2.*R*h+h*h);}
void main(){vec2 u=vec2(gl_FragCoord.x,gl_FragCoord.y+y0)/res;float az=u.x*6.2831853,e=u.y*u.y*1.5707963;vec3 d=vec3(sin(az)*cos(e),sin(e),-cos(az)*cos(e));
 float t0=shell(A,d),t1=min(shell(B,d),t0+14.),T=1.,sun=0.,amb=0.;const int N=72;float dt=(t1-t0)/float(N),j=h(vec3(gl_FragCoord.xy,y0));float g=dot(d,S);
 float ph=.55*(1.-.36)/pow(1.36-1.2*g,1.5)+.45*(1.-.0225)/pow(1.0225-.3*g,1.5);float far=exp(-t0*.012);
 for(int i=0;i<N;i++){vec3 p=d*(t0+dt*(float(i)+j));p.y=length(vec3(p.x,p.y+6371.,p.z))-6371.;float c=den(p,5);if(c<=.001)continue;
  float od=0.;for(int k=0;k<6;k++){float s=.06*pow(1.75,float(k));od+=den(p+S*s*1.4,3)*s*.75;}
  float yy=(p.y-A)/(B-A),lit=(exp(-od*4.5)+.42*exp(-od*.9))*(.55+.9*(1.-exp(-c*5.)));float a=1.-exp(-c*dt*7.5);sun+=T*a*lit;amb+=T*a*(.42+.58*yy);T*=1.-a;if(T<.01)break;}
 float al=(1.-T);
 // thin cirrus far above
 float tc=shell(8.5,d);vec2 q=d.xz*tc;vec2 w=q+2.5*vec2(n(vec3(q*.09,4.)),n(vec3(q*.09,6.)));float ci=fb(vec3(w.x*.09+w.y*.05,w.y*.62-w.x*.30,5.),7)*fb(vec3(q*.05,2.),3);ci=smoothstep(.17,.48,ci)*.55*exp(-tc*.006);
 sun=sun+T*ci*1.05;amb+=T*ci;al=1.-T*(1.-ci);
 sun*=.40+.6*ph*.5;o=vec4(al*mix(.25,1.,far),clamp(al>1e-3?sun/al:0.,0.,1.6)/1.6,al>1e-3?amb/al:0.,1.);}`;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();p.on('console',m=>console.log(m.text()));
const W=4096,H=1024;const d=await p.evaluate(async({FS,W,H})=>{const c=document.createElement('canvas'),T=64;c.width=W;c.height=T;const g=c.getContext('webgl2',{preserveDrawingBuffer:true}),pr=g.createProgram();
 for(const[t,s]of[[g.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}'],[g.FRAGMENT_SHADER,FS]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))console.log(g.getShaderInfoLog(x));g.attachShader(pr,x)}g.linkProgram(pr);g.useProgram(pr);
 g.viewport(0,0,W,T);const o=document.createElement('canvas');o.width=W;o.height=H;const q=o.getContext('2d');g.uniform2f(g.getUniformLocation(pr,'res'),W,H);
 for(let y=0;y<H;y+=T){g.uniform1f(g.getUniformLocation(pr,'y0'),y);g.drawArrays(g.TRIANGLES,0,3);g.finish();q.drawImage(c,0,H-y-T);await new Promise(r=>setTimeout(r))}
 return[o.toDataURL('image/webp',.93),o.toDataURL('image/png')]},{FS,W,H});await b.close();
const dir=path.join(root,'assets/cine');fs.mkdirSync(dir,{recursive:true});const w=Buffer.from(d[0].split(',')[1],'base64');fs.writeFileSync(path.join(dir,'clouds.webp'),w);if(process.argv[2])fs.writeFileSync(process.argv[2],Buffer.from(d[1].split(',')[1],'base64'));console.log('clouds.webp',w.length>>10,'KB');
