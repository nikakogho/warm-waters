import {passengerFleet} from './passenger.js';
import {station} from './platform.js';
import {car,leadingCab} from './train-art.js';
import {installMetroCommuters} from './commuters.js';
// Local platforms and cars, x along the rails, +z towards the street. Colours are
// baked into batches here so there is no coupling to the outdoor shadow atlas.
import * as T from 'three';

const cube=new T.BoxGeometry().toNonIndexed();
// Station fixtures are spaced every six metres. Coaches light themselves.
// Evaluate falloff per fragment so broad panels can remain a single box.
function lit(){
 const m=new T.MeshBasicMaterial({vertexColors:true});
 m.customProgramCacheKey=()=>'rail.hall';
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 metroPos;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nmetroPos=position;');
  shader.fragmentShader='varying vec3 metroPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=metroPos;
   float lamp, energy;
    float dx=abs(mod(p.x+3.,6.)-3.);
    float dz=abs(p.z-2.42),rear=abs(p.z-8.15);
    float h=abs(p.y-4.49),back=abs(p.y-3.85);
    float nearLamp=dx*dx+h*h+dz*dz*.44;
    float rearLamp=dx*dx+back*back+rear*rear;
    energy=.21+4.1/(3.1+nearLamp)+2.95/(3.4+rearLamp);
    energy*=.46+.54*smoothstep(-.24,.69,p.y);
    lamp=step(h,.05)*step(dx,1.51)*step(dz,.18)+step(back,.05)*step(dx,1.16)*step(rear,.12);
    if(abs(p.z-1.55)<.024&&abs(p.y+.12)<.05)lamp=.68;
    // Light the tunnel marker housings, never their full-height supports.
    if(abs(abs(p.z)-2.025)<.06&&abs(p.x)>21.1&&abs(p.y-1.51)<.38&&abs(mod(p.x+4.,8.)-4.)<.12)lamp=.5;
    if(abs(p.x)>21.4)energy*=.32;
    if(abs(p.z+2.39)<.23||p.z>6.25){
     float seam=abs(fract(p.y*2.1)-.5);
     float vein=sin(dot(p,vec3(3.,6.,4.))+sin(dot(p,vec3(12.,9.,3.)))+.3*sin(dot(p,vec3(32.,28.,31.))));
     energy*=1.+.043*vein-.116*smoothstep(.87,1.,vein);
     energy*=.68+.32*smoothstep(.002,.024,seam);
    }
    if(p.y<.04&&p.y>0.)energy+=.39;
    outgoingLight*=vec3(1.1,.98,.83);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    outgoingLight=outgoingLight*vec3(.96,1.,1.06)*(energy+.043*(grain-.5));
    outgoingLight+=vec3(1.,.94,.7)*lamp;
    outgoingLight*=1.-.65*smoothstep(4.,31.,length(vViewMetro));
    #include <opaque_fragment>`);
  shader.vertexShader='varying vec3 vViewMetro;\n'+shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvViewMetro=mvPosition.xyz;');
  shader.fragmentShader='varying vec3 vViewMetro;\n'+shader.fragmentShader;
 };
 return m;
}
function batch(parent){
 const positions=[],colors=[],c=new T.Color();
 function box(x,y,z,w,h,d,color,r=0){
  const co=Math.cos(r),si=Math.sin(r),{position:p,normal:n}=cube.attributes;
  c.set(color);
  for(let i=0;i<36;i++){
   const a=p.getX(i)*w,b=p.getY(i)*h;
   positions.push(x+a*co-b*si,y+b*co+a*si,z+p.getZ(i)*d);
   const f=.76+.24*(n.getY(i)*co+n.getX(i)*si)-.16*Math.abs(n.getX(i))+.1*p.getY(i);
   colors.push(c.r*f,c.g*f,c.b*f);
  }
 }
 box.face=(a,q,d,e,color,f)=>{
  c.set(color);
  for(const p of [a,q,d,a,d,e]){positions.push(...p);colors.push(c.r*f,c.g*f,c.b*f)}
 };
 box.finish=()=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  parent.add(new T.Mesh(g,lit()));
 };
 return box;
}
function paint(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function panel(group,map,x,y,z,w,h,rot=0){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
 m.position.set(x,y,z);m.rotation.y=rot;group.add(m);return m;
}
// Single illuminated bilingual fascia, projected onto the street canopy.
export function doorSign(scene,door,y,station){
 const t=paint(1024,96,(c,w,h)=>{
  c.fillStyle=station.id==='stairs'?'#11454b':'#703020';c.fillRect(0,0,w,h);
  c.fillStyle='#e34132';c.fillRect(0,h-5,w,5);
  c.beginPath();c.arc(64,46,40,0,Math.PI*2);c.fill();
  c.fillStyle='#fff6df';c.textAlign='center';c.font='900 64px "Warm Sans", sans-serif';c.fillText('M',64,69);
  c.font='700 44px "Warm Sans", sans-serif';c.fillText(station.ka,340,60,431);
  c.font='600 34px "Warm Sans", sans-serif';c.fillText(station.en.toUpperCase(),754,59,344);
  c.fillStyle='#ffd188';c.fillText('M1',963,59);
 });
 const m=panel(scene,t,door.x+1.94*Math.sin(door.yaw),y+3.735,door.z+1.94*Math.cos(door.yaw),9.82,.86,door.yaw);
 m.name='Metro entrance '+station.en
}
export function sign(group,station){
 const b=batch(group);
 b(0,1.48,0,.085,3,.085,0x2f4143);b(0,2.48,0,1.07,1.09,.135,0x27383a);b(0,.18,0,.2,.52,.2,0x394042);b.finish();
 const t=paint(512,512,(c,w,h)=>{
  c.fillStyle='#07364b';c.fillRect(0,0,w,h);c.fillStyle='#ed5038';c.beginPath();c.arc(256,165,143,0,Math.PI*2);c.fill();
  c.textAlign='center';c.fillStyle='#fff7e4';c.font='900 218px "Warm Sans"';c.fillText('M',256,242);
  c.font='700 36px "Warm Sans"';c.fillText(station.ka,256,385,470);
  c.font='600 38px "Warm Sans"';c.fillText(station.en.toUpperCase(),256,459,470);
 });
 panel(group,t,0,2.48,.071,1,1);panel(group,t,0,2.48,-.071,1,1,Math.PI);
}
// The service throat sits against the existing end wall. It is created only
// for a departure that has a connected walkable line in the city.
function servicePortal(scene){
 const throat=new T.Group();scene.add(throat);
 const b=batch(throat),black=0x191919,yellow=0xffb733;
 b(20.81,1.25,4.5,.05,2.5,2.2,0x080e14);
 for(const side of [-1,1]){
  const z=4.5+side*1.18;
  b(20.4,1.25,z,.82,2.5,.16,black);
  for(let i=0;i<7;i++)b(19.98,.18+i*.35,z,.05,.17,.17,yellow);
  b(20.39,1.22,z-side*.107,.8,.045,.05,0xe59d39)
 }
 b(20.4,2.86,4.5,.82,.72,2.66,black);
 b(20.4,.018,4.5,.82,.028,2.2,0x373c42);
 b(19.98,.02,4.5,.1,.03,2.2,yellow);
 b.finish();
 const name=paint(512,112,(c,w,h)=>{
  c.fillStyle='#103a44';c.fillRect(0,0,w,h);
  c.fillStyle='#90ffed';c.fillRect(0,0,w,6);c.fillRect(0,h-6,w,6);
  c.textAlign='center';c.font='bold 39px "Warm Sans"';c.fillText('გვირაბი',256,50);
  c.font='700 32px "Warm Sans"';c.fillText('TRACK ACCESS',256,91)
 });
 panel(throat,name,19.97,2.86,4.5,2.56,.56,-Math.PI/2);
 return throat
}
export function railway(origin,dest,actors){
 const scene=new T.Scene(),train=new T.Group(),doors=[],distance=174;
 scene.background=new T.Color(0x0d1018);
 if(actors?.seatedBody){
  // Warm station lighting for PBR skinned city civilian commuters (zero impact on MeshBasicMaterial hall/train).
  const hemi=new T.HemisphereLight(0xfff3dd,0x584c42,2.1);
  const key=new T.DirectionalLight(0xffe6bf,1.45);
  key.position.set(14,18,22);
  scene.add(hemi,key)
 }
 const shared={},halls=[origin,dest].map(s=>{
  const group=new T.Group();scene.add(group);station(group,s,shared,{batch,panel,paint});return group
 });
 const b=batch(scene);
 for(let x=-70;x<220;x+=2){
  b(x,-.86,0,.33,.21,3.1,0x302d2b);
  if(Math.abs(x)<21||Math.abs(x-distance)<21)continue;
  for(const j of [-1,1]){
   b(x,1,j*2.22,.22,5,.3,0x302f2f);
   if(x%8===0)b(x,1.51,j*2.025,.23,.75,.11,x%24===0?0xd47a3e:0xe8dbc3);
  }
 }
 for(const j of [-1,1]){
  b(75,-.74,j*.77,290,.12,.12,0x766b56);
  b(97,1,j*2.5,152,.05,.04,0x6c4831);
 }
 b.finish();
 const route=paint(1024,512,()=>{});
 let throat;
 let originIdx=0,openAmount=0;
 function depart(i,side=0){
  originIdx=i;openAmount=0;
  commuters.reset();
  if(side){
   throat??=servicePortal(scene);
   throat.position.set(0,0,side>0?0:9);
   throat.rotation.y=side>0?0:Math.PI
  }
  if(throat)throat.visible=!!side;
  halls[i].position.x=0;halls[1-i].position.x=distance;
  const stop=i?origin:dest,c=route.image.getContext('2d'),w=route.image.width;
  c.fillStyle='#112733';c.fillRect(0,0,w,104);c.fillStyle='#ffc15a';c.font='700 57px "Warm Sans"';c.textAlign='center';
  c.fillText(stop.ka+'    /    '+stop.en.toUpperCase(),512,72,970);
  route.needsUpdate=true;
  if(fleet)return Promise.all([shared.fittings.acquire(),fleet.acquire()]).then(([fittings])=>fittings)
 }
 // Reuse all mesh buffers across coaches and both directions. Independent
 // group transforms keep the doors animated without duplicating geometry.
 const middle=new T.Group();car(middle,route);
 scene.add(train);
 for(const i of [-1,0,1]){
  const coach=i?middle.clone():middle;coach.position.x=i*18.18;train.add(coach);
  if(i===1)leadingCab(coach,route);
  for(const d of coach.children)if(d.userData.door)doors.push({d,...d.userData.door})
 }
 const commuters=installMetroCommuters(halls,train,actors);
 const fleet=shared.fittings&&passengerFleet(train,route);
 return {scene,train,distance,depart,commuters,present:fleet?.present,
  releaseFittings(){fleet?.release();shared.fittings?.release()},
  open(q){openAmount=q;fleet?.open(q);for(const {d,k,x} of doors)d.position.x=x+.77*k*q},
  update(dt,state={}){commuters.update(dt,{origin:originIdx,open:openAmount,...state})}
 };
}
