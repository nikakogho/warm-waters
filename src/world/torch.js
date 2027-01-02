// Torches. Four spot lights are made once, when a world asks for them, and never change in number or kind (that would recompile every material): they are
// switched by intensity alone. 0: the player's, 1024 shadow. 1: nearest soldier's, 512 shadow, every second frame. 2, 3: no shadow, dark unless the player can see them.
// Everything beyond that is a glowing disc and a faint cone. Maps that never import this file pay nothing.
//  ctx.torch: {on, toggle(), pos, dir, spot (where the beam lands, or null), beamAt(p) 0..1 (is p in a soldier's beam), give(e,on), items (all lit soldiers' torches)}
import * as THREE from 'three';
const C=THREE.ShaderChunk,once='//torch';
// a hot middle and a dim skirt instead of a flat disc; soft shadow edges from five noisy taps
if(!C.lights_pars_begin.includes(once)){C.lights_pars_begin=C.lights_pars_begin.replace('return smoothstep( coneCosine, penumbraCosine, angleCosine );','float q=smoothstep(coneCosine,penumbraCosine,angleCosine);return q*q*(.22+.78*q*q);'+once+'\n');
 C.lights_fragment_begin=C.lights_fragment_begin.replace('getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] )','torchShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, vSpotLightCoord[ i ] )');
 C.shadowmap_pars_fragment+=`
#if NUM_SPOT_LIGHT_SHADOWS > 0
float torchShadow(sampler2D m,vec2 size,float bias,vec4 c){vec3 p=c.xyz/c.w;p.z+=bias;if(p.z>1.||any(lessThan(p.xy,vec2(0.)))||any(greaterThan(p.xy,vec2(1.))))return 1.;float a=6.2831*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583)))),s=0.;for(int i=0;i<5;i++){float r=1.5*sqrt((float(i)+.5)/5.),t=a+float(i)*2.4;s+=step(p.z,unpackRGBAToDepth(texture2D(m,p.xy+vec2(cos(t),sin(t))*r/size)));}return s*.2;}
#endif`}
const POWER=260,EPOWER=130,REACH=30,MAX=9,clamp=(v,a,b)=>v<a?a:v>b?b:v;
export function torches(ctx,{dark=()=>true}={}){const{scene,physics,bus,input}=ctx,V=()=>new THREE.Vector3(),pool=[[1024,.6],[512,.46],[0,.46],[0,.46]].map(([s,a],i)=>{const l=new THREE.SpotLight(i?0xffe2b0:0xeaf0ff,0,REACH,a,1,1.45);l.name='torch'+i;l.castShadow=!!s;if(s){l.shadow.mapSize.set(s,s);l.shadow.camera.near=.12;l.shadow.camera.far=REACH;l.shadow.bias=-.0012;l.shadow.normalBias=.02;l.shadow.autoUpdate=false;l.shadow.needsUpdate=true}scene.add(l,l.target);return l});
 const a=V(),b=V(),right=V(),items=[],P=()=>ctx.player;let look=null,castT=0,frame=0,seenT=0,eye=1; // eye: the pupil closes when a wall right in front throws the beam back
 
 const disc=new THREE.CircleGeometry(.055,12),cone=new THREE.ConeGeometry(1,1,18,1,true).translate(0,-.5,0).rotateX(Math.PI/2),dm=new THREE.MeshBasicMaterial({color:new THREE.Color(9,7.6,5.2),fog:false}),cm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{k:{value:.05}},vertexShader:'varying float d;varying vec3 n,v;void main(){d=clamp(-position.z,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float d;varying vec3 n,v;uniform float k;void main(){float e=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(1.,.86,.62)*k*pow(1.-d,2.2)*smoothstep(0.,.5,e),1.);}'});
 const shells=Array.from({length:MAX},()=>{const g=new THREE.Group(),d=new THREE.Mesh(disc,dm),c=new THREE.Mesh(cone,cm);c.scale.set(1.9,1.9,6.5);d.position.z=-.01;d.rotation.y=Math.PI;g.add(d,c);g.visible=false;scene.add(g);return g});
 const T={on:false,pool,pos:V(),dir:new THREE.Vector3(0,0,-1),spot:null,normal:V(),items,scale:1,
  toggle(v=!T.on,quiet=false){if(T.on===v)return;T.on=v;look=null;castT=0;if(!v)T.spot=null;if(!quiet){ctx.audio?.play?.('torch_click',{pitch:v?1:.86});P().makeNoise(3,'click')}bus.emit('torch',{on:v})},
  give(e,on){const i=items.find(q=>q.e===e&&!q.dropped);if(on&&!i&&e.alive){items.push({e,pos:V(),dir:V(),cos:.93,dropped:false});ctx.audio?.playAt?.('torch_click',e.pos,{volume:.8})}else if(!on&&i)items.splice(items.indexOf(i),1);e.torch=!!on},
  // is a point standing in a soldier's beam? body centre, with a sight line
  beamAt(p){let best=0;for(const q of items){a.copy(p);a.y+=1;a.sub(q.pos);const d=a.length();if(d>22||d<.01)continue;const c=a.dot(q.dir)/d;if(c<q.cos)continue;const k=clamp((c-q.cos)/.03,0,1)*clamp(1.4-d/16,0,1);if(k<=best)continue;b.copy(p);b.y+=1;if(physics.lineOfSight(q.pos,b))best=k}return best},
  reset(){T.on=false;T.spot=null;look=null;items.length=0;for(const s of shells)s.visible=false;for(const l of pool)l.intensity=0},
  update(dt){const p=P();if(ctx.state==='playing'&&p.alive&&p.mode!=='drive'&&input.pressed('torch'))T.toggle();if((!p.alive||p.mode==='drive')&&T.on)T.toggle(false,true);
   if(T.on&&(castT-=dt)<=0){castT=.2;const h=physics.raycast(T.pos,T.dir,25);T.spot=h?(T.spot||V()).copy(h.point).addScaledVector(h.normal,.08):null}
   // a soldier with the beam in his eyes shoots wide for a second
   if(T.on&&(seenT-=dt)<=0){seenT=.12;for(const e of ctx.ai.enemies){if(!e.alive)continue;a.subVectors(e.eye,T.pos);const d=a.length();if(d>8||a.dot(T.dir)/d<.955)continue;if(Math.sin(-e.yaw)*a.x-Math.cos(e.yaw)*a.z>0)continue;if(physics.lineOfSight(T.pos,e.eye))e.dazzle=ctx.ai.debug.t+1}}},
  lateUpdate(dt){const p=P(),cam=ctx.camera;frame++;
   if(T.on){const e=p.eye();a.set(-Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch));if(!look)look=a.clone();look.lerp(a,1-Math.exp(-13*dt)).normalize();right.set(Math.cos(p.yaw),0,-Math.sin(p.yaw));T.pos.copy(e).addScaledVector(right,-.17);T.pos.y-=.24;T.dir.copy(look)}
   for(const q of items){if(q.dropped)continue;const e=q.e;if(!e.alive){q.dropped=true;q.pos.set(e.pos.x+.3,e.pos.y+.07,e.pos.z);const w=e.n*2.4;q.dir.set(Math.cos(w),.05,Math.sin(w)).normalize();e.torch=false;continue}const S=Math.sin(e.yaw),K=Math.cos(e.yaw),y=e.crouch?.85:1.28;q.pos.set(e.pos.x-S*.24-K*.12,e.pos.y+y,e.pos.z-K*.24+S*.12);let py=-.13;if(e.awareness>.35&&(e.rate>0||e.sees>0))py=clamp((p.pos.y+1-q.pos.y)/Math.max(1,Math.hypot(p.pos.x-q.pos.x,p.pos.z-q.pos.z)),-.6,.6);else if(e.state==='investigate'||e.state==='search')py=-.1+.12*Math.sin(ctx.time*1.3+e.n);q.dir.set(-S,py,-K).normalize()}
   const c=cam.position;for(const q of items)q.d=q.pos.distanceToSquared(c)-(q.lit?6:0);items.sort((x,y)=>x.d-y.d);
   for(let i=0;i<MAX;i++){const q=items[i],s=shells[i];s.visible=!!q&&q.d<4900;if(s.visible){s.position.copy(q.pos);s.lookAt(b.copy(q.pos).sub(q.dir));}}
   const set=(l,on,pos,dir,pw)=>{l.intensity=on?pw*T.scale:0;if(!on)return;l.position.copy(pos);l.target.position.copy(pos).add(dir);l.updateMatrixWorld();l.target.updateMatrixWorld()};
   eye+=(clamp(Math.pow((T.on&&T.spot?T.spot.distanceTo(T.pos):9)/3.6,1.15),.13,1)-eye)*(1-Math.exp(-7*dt));set(pool[0],T.on,T.pos,T.dir,POWER*eye);if(T.on)pool[0].shadow.needsUpdate=true;
   for(let i=1;i<4;i++){const q=items[i-1];let on=!!q&&q.d<2500;if(q){q.lit=on;if(on&&i>1&&(frame+i)%8===0){b.copy(q.pos).addScaledVector(q.dir,3);q.vis=physics.lineOfSight(c,q.pos)||physics.lineOfSight(c,b)}if(i>1&&!q.vis)on=false}set(pool[i],on,q?.pos,q?.dir,EPOWER);if(i===1&&on&&frame&1)pool[1].shadow.needsUpdate=true}
  }};
 return T}
