// Fallback scope mask, used only while the UI team's overlay is absent.
import * as THREE from 'three';
export function createScope(ctx){const u={asp:{value:1.78},sw:{value:new THREE.Vector2()}},m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,vertexShader:'varying vec2 p;uniform float asp;void main(){p=position.xy*vec2(asp,1.);gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 p;uniform vec2 sw;void main(){float r=length(p),e=smoothstep(.80,.86,r),v=smoothstep(.35,.86,r)*.55;float w=fwidth(p.x);float a=0.;vec2 q=abs(p);a=max(a,(1.-smoothstep(w*.6,w*1.4,q.x))*step(-.8,p.y)*step(p.y,.8));a=max(a,(1.-smoothstep(w*.6,w*1.4,q.y)));a=max(a,(1.-smoothstep(.008,.010,q.x))*step(p.y,-.34));a=max(a,(1.-smoothstep(.008,.010,q.y))*step(.34,q.x));for(int i=1;i<4;i++)a=max(a,(1.-smoothstep(w*.6,w*1.4,abs(p.y+float(i)*.08)))*step(q.x,.03));a*=step(.012,r);
 float k=max(max(e,v),a*.92);gl_FragColor=vec4(vec3(.012,.012,.014),k);}`}));m.frustumCulled=false;m.renderOrder=50;m.visible=false;ctx.camera.add(m);
 return{update(a){m.visible=a>0;if(a)u.asp.value=ctx.camera.aspect},warm(b){m.visible=b}}}
