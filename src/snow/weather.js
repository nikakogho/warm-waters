// Falling snow around the camera (one draw call, moved entirely in the vertex shader), spray from the skis, blown snow and breath.
import * as THREE from 'three';
const BLEND={blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}; // the target's alpha holds depth
export function createWeather(ctx,{wind=new THREE.Vector3(3.2,-.2,2.4),sun}){const R=Math.random;
 const n=5200,B=26,g=new THREE.InstancedBufferGeometry(),s=new Float32Array(n*4);for(let i=0;i<n*4;i++)s[i]=R();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('seed',new THREE.InstancedBufferAttribute(s,4));g.instanceCount=n;
 const U={off:{value:new THREE.Vector3()},vel:{value:new THREE.Vector3()},t:{value:0},box:{value:B},dens:{value:.5},sun:{value:sun.clone().normalize()}};
 const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,...BLEND,vertexShader:`attribute vec4 seed;uniform vec3 off,vel;uniform float t,box,dens;varying vec2 q;varying float al;uniform vec3 sun;varying float gl;
 void main(){q=position.xy;vec3 p=seed.xyz*box-off;p.x+=sin(t*.9+seed.w*40.)*.35;p.z+=cos(t*.7+seed.w*70.)*.35;p=mod(p-cameraPosition,box)-box*.5;float d=length(p);vec3 w=p+cameraPosition;vec4 mv=viewMatrix*vec4(w,1.);
  vec3 v=(viewMatrix*vec4(vel,0.)).xyz*.012;float l=length(v.xy);vec2 a=l>1e-4?v.xy/l:vec2(0.,1.),b=vec2(-a.y,a.x);float r=.006+.009*fract(seed.w*7.);r=max(r,-mv.z*.0011);mv.xy+=b*q.x*r+a*q.y*(r+min(l*.5,.22));
  al=step(seed.w,dens)*smoothstep(box*.5,box*.32,d)*smoothstep(.35,1.4,d)*r/(r+min(l*.35,.05))*.95;gl=pow(max(dot(normalize(p),sun),0.),4.);gl_Position=al<=0.?vec4(3.):projectionMatrix*mv;}`,
  fragmentShader:`varying vec2 q;varying float al,gl;void main(){float a=al*smoothstep(1.,.25,length(q));gl_FragColor=vec4((vec3(.62,.68,.80)+vec3(2.2,1.6,1.0)*gl)*a,a);}`});
 const flakes=new THREE.Mesh(g,m);flakes.frustumCulled=false;flakes.renderOrder=19;flakes.name='snowfall';ctx.scene.add(flakes);let gust=0,puff=1.4,drift=0;const v=new THREE.Vector3();
 const P=(...a)=>ctx.weapons.fx.P(...a);
 return{wind,uniforms:U,get gust(){return gust},set density(k){U.dens.value=k},
  update(dt,pvel){U.t.value+=dt;gust=.5+.5*Math.sin(U.t.value*.31)*Math.sin(U.t.value*.13+2);v.copy(wind).multiplyScalar(.55+.9*gust);v.y=-1.05;U.off.value.addScaledVector(v,-dt);U.vel.value.copy(v).sub(pvel);if(dt<=0||ctx.state!=='playing')return;
   // snow lifted off the ground upwind drifts through the view
   drift-=dt;if(drift<0){drift=.10+.16*(1-gust);const c=ctx.camera.position,a=R()*6.283,d=5+R()*22,x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d,y=ctx.world.heightAt(x,z);P(x,y+.12,z,wind.x*(1+gust),.16,wind.z*(1+gust),1.8+R(),.5,1.9+R()*1.2,3.1,3.2,3.4,.085+.09*gust,0,R()*4|0,-.02,.05,0,(R()-.5)*.4,.5)}
   // breath
   puff-=dt*(1+Math.min(1,ctx.player.speed*.08));if(puff<0){puff=2.6;const c=ctx.camera,e=c.matrixWorld.elements,k=ctx.player.speed;if(k<9&&!ctx.weapons.aiming)for(let i=0;i<3;i++)P(e[12]-e[8]*.34-e[4]*.13,e[13]-e[9]*.34-e[5]*.13,e[14]-e[10]*.34-e[6]*.13,-e[8]*(.5+i*.12)+pvel.x,-.02,-e[10]*(.5+i*.12)+pvel.z,1.1+i*.2,.03,.24+i*.06,.9,.94,1,.07,0,i,-.06,1.4,0,(R()-.5)*.8,.25)}},
  // breath of the man behind the right shoulder
  puff(p,eye,dir,k){const c=Math.cos(dir),s=Math.sin(dir);for(let i=0;i<2;i++)P(p.x+c*.24-s*.12,p.y+eye-.03,p.z-s*.24-c*.12,-s*(.45+i*.1)+ctx.player.vel.x,-.05,-c*(.45+i*.1)+ctx.player.vel.z,1+i*.3,.03,.20+.06*k,2.4,2.5,2.7,.05+.02*k,0,i,-.06,1.4,0,0,.2)},
  // edges throw snow: at, direction of flight, how much 0..1, speed; fine dust plus heavier grains
  spray(x,y,z,dx,dy,dz,k,pv,powder,dt){const w=Math.max(0,k-.35)/.65;let c=k*dt*(170+90*powder+130*w);while(c>0){if(R()<c){const a=1.4+R()*4.6*k,j=()=>(R()-.5)*1.7*k,o=.15+R()*.35;if(R()<.62){const dark=R()<.5,q=dark?.8+R()*.35:1.05+R()*.25,s0=R()<.45?.22+R()*.4:0;P(x+dx*o,y+.05+dy*o,z+dz*o,dx*a+pv.x*.75+j(),dy*a+.7+R()*(3.1*k+3.2*w)+pv.y*.5,dz*a+pv.z*.75+j(),.5+R()*.6+.25*w,.07+.08*R(),.30+R()*.55*k+.30*powder+.35*w,(dark?.95:3.6)*q,(dark?1.25:3.8)*q,(dark?1.95:4.1)*q,(dark?.42:.5)+.40*k,0,R()*4|0,.42,1.5,s0,j(),.05)}
     else P(x+dx*o,y+.05,z+dz*o,dx*a*1.3+pv.x*.8+j(),dy*a+1+R()*(3.4*k+2.6*w),dz*a*1.3+pv.z*.8+j(),.45+R()*.5,.035+R()*.05,.02,4.2,4.3,4.6,1,0,R()*4|0,1,.5,0,j()*3)}c--}},
  burst(p,k,pv=null){for(let i=0;i<14+40*k;i++){const a=R()*6.283,s=(1+R()*4)*k;P(p.x+Math.cos(a)*.3,p.y+.05,p.z+Math.sin(a)*.3,Math.cos(a)*s+(pv?pv.x*.5:0),.6+R()*3*k,Math.sin(a)*s+(pv?pv.z*.5:0),.6+R()*.8,.12,.5+R()*.9*k,3.4,3.55,3.8,.32,0,R()*4|0,.3,1.6,0,R()-.5,.03)}},
  setVisible(b){flakes.visible=b}}}
