// Delivery of the destination line stays with railway.depart. All other
// surfaces occupy the unused rows of the same texture, in both directions.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const rects={
 blank:[1004,489,16,16],destination:[0,0,1024,104],line:[0,106,1024,117],
 door:[0,226,274,284],chevron:[280,226,52,284],seat:[336,226,222,180],
 vent:[336,412,222,98],plate:[566,226,180,90],warning:[566,320,430,94],
 floor:[752,226,270,90],lamp:[566,420,424,90]
};
function paintAtlas(route){
 const c=route.image.getContext('2d');
 const rect=(rgb,...p)=>{c.fillStyle=rgb;c.fillRect(...p)};
 const text=(s,x,y,size,w,col)=>{
  c.fillStyle=col;c.font='700 '+size+'px "Warm Sans",sans-serif';c.textAlign='center';c.fillText(s,x,y,w)
 };
 const milk='#f6f0da',black='#121f29',amber='#ffb94f',brick='#c0382a';
 rect('#fff',0,104,1024,408);
 rect(milk,...rects.line);rect(brick,15,116,91,96);text('M1',60,180,42,76,milk);
 rect(brick,169,159,786,9);
 for(const [x,ka,en] of [[304,'თავისუფლების მოედანი','LIBERTY SQUARE'],[800,'რუსთაველი','RUSTAVELI']]){
  text(ka,x,146,30,354,black);text(en,x,206,28,340,black);
  for(const [r,col] of [[17,brick],[9,milk]]){
   if(c.arc){c.fillStyle=col;c.beginPath();c.arc(x,163,r,0,2*Math.PI);c.fill()}
   else rect(col,x-r,163-r,r*2,r*2)
  }
 }
 // Stamped lower door panel, recessed gasket and dimpled kick plate.
 rect('#ecf1ed',...rects.door);
 for(let i=0;i<6;i++){
  rect('#78888f',18+i,244+i,238-i*2,199-i*2);
  rect('#fff',19+i,246+i,236-i*2,197-i*2)
 }
 rect('#ced9d9',24,250,226,186);
 for(let y=253;y<435;y++)rect('rgba(255,255,255,'+(.16*(435-y)/183)+')',24,y,226,1);
 for(let i=0;i<4;i++){
  rect('#80969a',38,302+i*23,198,6);rect('#f2ffff',38,308+i*23,198,3)
 }
 rect('#849191',0,457,274,53);
 for(let y=461;y<506;y+=7)for(let x=5;x<273;x+=9)rect('#dbd8ca',x+y%2*4,y,3,2);
 rect('#182227',...rects.chevron);
 for(let y=227;y<509;y++)for(let x=282;x<330;x++)if((y+Math.abs(306-x))%55<25)rect(amber,x,y,1,1);
 rect('#d8b5a3',...rects.seat);
 for(let y=230;y<403;y+=5)for(let x=338;x<554;x+=6){
  rect((x+y)%37<19?'#fff4dd':'#a88776',x,y,4,3);
  if((x+Math.abs(y%60-30))%54<7)rect('#253645',x,y,5,4)
 }
 rect('#4c5658',...rects.vent);
 for(let y=417;y<502;y+=9){
  rect('#141e26',341,y,212,5);rect('#e4dfca',341,y+5,212,2)
 }
 rect(black,...rects.plate);text('№  714',656,287,50,156,milk);
 rect(milk,...rects.warning);rect(brick,569,324,75,86);text('!',607,389,67,44,milk);
 text('ნუ მიეყრდნობით',822,361,32,327,black);text('DO NOT LEAN ON DOORS',822,395,24,327,black);
 rect('#c6c7bf',...rects.floor);
 for(let x=757;x<1016;x+=10)rect('#919693',x,229,3,84);
 rect('#fff8dc',...rects.lamp);
 for(let x=566;x<990;x+=6)rect('#d0c6af',x,421,2,87);
 route.needsUpdate=true
}

const brass=0xefad4c,cream=0xe8dec4,navy=0x133449,sea=0x147787,steel=0xc9d4d2;
const dark=0x152529,rubber=0x101b22,white=0xffffff;
const chrome=1,bright=2,gloss=3;
function finish(map,glass=false){
 const m=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:glass,depthWrite:!glass,uniforms:{sheet:{value:map}},
  vertexShader:`
   attribute vec3 tint;
   attribute float coating;
   varying vec3 vTint,vN,vLocal,vWorld;
   varying vec2 vUv;
   varying float vFx;
   void main(){
    vWorld=(modelMatrix*vec4(position,1.)).xyz;
    vLocal=position;vN=mat3(modelMatrix)*normal;
    vUv=uv;vTint=tint;vFx=coating;
    gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
   }`,
  fragmentShader:`
   uniform sampler2D sheet;
   varying vec3 vTint,vN,vLocal,vWorld;
   varying vec2 vUv;
   varying float vFx;
   void main(){
    vec3 d=cameraPosition-vWorld,n=normalize(vN);
    vec3 eye=normalize(d),r=reflect(-eye,n);
    float edge=1.-abs(dot(n,eye));
    float hall=1.-smoothstep(19.,25.,min(abs(vWorld.x),abs(vWorld.x-174.)));
    float stride=abs(mod(vWorld.x+3.+r.x*3.2,6.)-3.);
    float glint=(1.-smoothstep(1.52,1.66,stride))*(1.-smoothstep(.015,.053,abs(r.y-.53)));
    float band=1.-smoothstep(.013,.034,abs(r.y-.16));
    float flare=hall*(.38*glint+.09*band+.035);
    vec3 warm=vec3(1.,.87,.63);
    ${glass?`
     float a=.105+.26*edge*edge+flare;
     gl_FragColor=vec4(vec3(.115,.22,.27)+warm*flare*1.42,a);
    `:`
     vec3 base=texture2D(sheet,vUv).rgb*vTint;
     float l=abs(mod(vLocal.x+1.,2.)-1.);
     float light=.48+.45*smoothstep(.05,2.1,vWorld.y)-.17*l*l;
     light*=.87+.13*n.y;
     light+=hall*(.09+.19*step(1.39,abs(vWorld.z)));
     vec3 col=base*light*vec3(.98,1.,1.03);
     if(vFx>.5&&vFx<1.5){
      float reflection=.28+.44*smoothstep(.05,.21,r.y)+.6*band+.35*pow(edge,3.);
      col=base*reflection+warm*flare;
     }else if(vFx>1.5&&vFx<2.5)col=base*1.17;
     else if(vFx>2.5)col+=warm*(.4*flare+.028*edge);
     col*=1.-.62*smoothstep(4.,33.,length(d));
     gl_FragColor=vec4(col,1.);
    `}
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 m.forceSinglePass=true;m.map=map;return m
}

// Indexed panels with byte normals and sRGB tints converted to linear once.
function builder(){
 const p=[],n=[],t=[],uv=[],fx=[],indices=[],tone=new T.Color();
 const ab=new T.Vector3(),ac=new T.Vector3();
 function quad(a,b,c,d,col,coat=0,tile='blank'){
  const k=p.length/3;
  ab.fromArray(b).sub(ac.fromArray(a));ac.fromArray(c);ac.x-=a[0];ac.y-=a[1];ac.z-=a[2];
  ab.cross(ac).normalize().multiplyScalar(127).round();
  tone.set(col);
  for(const q of [a,b,c,d]){
   p.push(...q);n.push(ab.x,ab.y,ab.z);t.push(Math.round(tone.r*255),Math.round(tone.g*255),Math.round(tone.b*255));fx.push(coat)
  }
  const [x,y,w,h]=rects[tile],u=(x+2)*64,v=(x+w-2)*64,f=(512-y-2)*128,g=(512-y-h+2)*128;
  uv.push(u,g,v,g,v,f,u,f);indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 function face(x,y,z,w,h,col,coat=0,tile,dir=1){
  const a=x-w*.5*dir,b=x+w*.5*dir,c=y-h*.5,d=y+h*.5;
  quad([a,c,z],[b,c,z],[b,d,z],[a,d,z],col,coat,tile)
 }
 function box(x,y,z,w,h,d,col,coat=0){
  const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;
  face(x,y,g,w,h,col,coat);face(x,y,f,w,h,col,coat,undefined,-1);
  for(const m of [a,b])quad([m,c,f],[m,c,g],[m,e,g],[m,e,f],col,coat);
  for(const r of [c,e])quad([a,r,g],[b,r,g],[b,r,f],[a,r,f],col,coat)
 }
 function rod(a,b,r,col=steel,coat=chrome,sides=7){
  const end=new T.Vector3(...b),start=new T.Vector3(...a),v=end.clone().sub(start).normalize();
  const u=new T.Vector3(0,1,0);if(Math.abs(v.y)>.9)u.set(1,0,0);
  u.cross(v).normalize();const w=u.clone().cross(v);
  let prev,next;
  for(let i=0;i<=sides;i++){
   const phi=i*2*Math.PI/sides,offset=u.clone().multiplyScalar(Math.cos(phi)*r).addScaledVector(w,Math.sin(phi)*r);
   const s=offset.clone().add(start).toArray(),e=offset.add(end).toArray();
   if(i)quad(prev,next,e,s,col,coat);
   prev=s;next=e
  }
 }
 function mesh(material,name){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(indices);
  geo.setAttribute('normal',new T.Int8BufferAttribute(n,3,true));
  geo.setAttribute('uv',new T.Uint16BufferAttribute(uv,2,true));
  geo.setAttribute('tint',new T.Uint8BufferAttribute(t,3,true));
  geo.setAttribute('coating',new T.Uint8BufferAttribute(fx,1));
  const m=new T.Mesh(geo,material);m.name=name;return m
 }
 return {box,quad,face,rod,mesh}
}

const sides=[-1,1];
// Four fillets and a stepped reveal. The pane and both seals share a
// perimeter so the view through an open train never leaks through a corner.
function windowBay(b,glass,x,y,z,w,h,depth,paint,r){
 const ring=(amount,d,rad)=>{
  const points=[];
  for(let k=0;k<4;k++){
   const a=k===0||k===3?1:-1,c=k<2?1:-1;
   for(let i=0;i<=3;i++){
    const angle=(k+i/3)*Math.PI/2;
    points.push([x+a*(w/2-amount-rad)+rad*Math.cos(angle),y+c*(h/2-amount-rad)+rad*Math.sin(angle),z+d])
   }
  }
  return points
 };
 function band(a,c,col,coat){
  for(let i=0;i<16;i++){
   const j=(i+1)%16;
   if(a[i][0]===a[j][0]&&a[i][1]===a[j][1]){
    b.quad(c[i],c[j],a[j],a[i],col,coat)
   }else b.quad(a[i],a[j],c[j],c[i],col,coat)
  }
 }
 const inside=ring(.119,0,r-.04);
 for(const s of sides){
  const outer=ring(0,s*depth,0),lip=ring(.069,s*depth,r),bead=ring(.089,s*(depth+.012),r-.02);
  band(outer,lip,paint,gloss);band(lip,bead,steel,chrome);band(bead,inside,rubber,0)
 }
 for(let i=1;i<15;i+=2)glass.quad(inside[0],inside[i],inside[i+1],inside[(i+2)%16],white)
}
function leaf(k,solid,panes){
 const b=builder(),glass=builder(),x=.42*k;
 b.box(x,.516,0,.834,.928,.07,sea);
 b.box(x,2.138,0,.834,.17,.07,navy);
 windowBay(b,glass,x,1.516,0,.834,1.08,.035,sea,.139);
 b.box(k*.016,1.137,0,.032,2.172,.087,rubber);
 for(const j of sides){
  b.face(x,.47,.036*j,.71,.77,0x499195,gloss,'door',j);
  b.face(x,.916,.037*j,.774,.08,brass,gloss);
  b.face(k*.052,.503,.038*j,.055,.84,white,0,'chevron',j);
  b.face(k*.052,1.515,.037*j,.055,1.01,white,0,'chevron',j);
  b.face(x,2.124,.037*j,.656,.141,white,0,'warning',j)
 }
 const group=new T.Group();group.name='Pneumatic leaf';
 group.add(b.mesh(solid,'Enamel pocket door'),glass.mesh(panes,'Door pane'));return group
}

function seats(b,x,j){
 b.box(x,.276,j*1.104,3.77,.362,.48,navy);
 for(let i=-2;i<=2;i++){
  const q=x+i*.74;
  // Continuous curved edge from the seat front through the padded back.
  const profile=[[.804,.404],[.782,.487],[.81,.554],[.869,.581],[1.181,.558],[1.216,.606],[1.254,1.007],[1.285,1.058],[1.351,1.067]];
  for(let k=1;k<profile.length;k++){
   const [a,h]=profile[k-1],[c,y]=profile[k];
   b.quad([q-.36,h,j*a],[q+.36,h,j*a],[q+.36,y,j*c],[q-.36,y,j*c],k===4||k===6?0xce7650:0x9d4a30,0,k===4||k===6?'seat':'blank')
  }
  b.box(q,.464,j*1.064,.715,.144,.47,0x773727);
  b.box(q,.781,j*1.321,.715,.49,.076,0x773727)
 }
 for(const k of sides){
  const p=x+k*1.96;
  b.rod([p,.06,j*.814],[p,2.51,j*.814],.025);
  b.rod([p,.806,j*.814],[p,.806,j*1.334],.024);
  b.rod([p,.056,j*.814],[p,.137,j*.814],.05);
  b.rod([p,.79,j*.814],[p,.85,j*.814],.037,brass)
 }
}
function handles(b,x,j){
 const z=j*.683;
 b.rod([x,2.252,z],[x,2.57,z],.018);
 b.rod([x-.06,2.242,z],[x+.06,2.242,z],.033,dark);
 for(const k of sides)b.rod([x+.025*k,2.227,z],[x+.095*k,2.02,z],.014,0x95613d,0,5);
 b.rod([x-.113,2.014,z],[x+.113,2.014,z],.024,brass,gloss);
 for(const k of sides)b.rod([x+.084*k,2.015,z],[x+.109*k,2.015,z],.026,rubber,0,5)
}

export function car(group,route){
 paintAtlas(route);
 const solid=finish(route),panes=finish(route,true);
 const b=builder(),glass=builder(),leaves=sides.map(k=>leaf(k,solid,panes)),fixed=[[],[]];
 b.box(0,.002,0,18,.108,2.94,0x635e54);
 b.box(0,-.328,0,17.91,.55,2.8,0x121d27);
 b.box(0,2.717,0,17.99,.231,2.917,cream);
 for(let i=-9;i<9;i++)b.quad([i,.058,-1.39],[i+1,.058,-1.39],[i+1,.058,1.39],[i,.058,1.39],0x837b71,0,'floor');
 for(let i=-8;i<=8;i+=2){
  b.box(i,2.569,0,1.956,.096,.612,0x767974);
  b.quad([i-.915,2.519,-.253],[i+.915,2.519,-.253],[i+.915,2.519,.253],[i-.915,2.519,.253],white,bright,'lamp');
  for(const j of sides){
   b.quad([i-.925,2.6,j*.88],[i+.925,2.6,j*.88],[i+.925,2.6,j*1.039],[i-.925,2.6,j*1.039],steel,0,'vent');
   // Leave the central boarding sightline clear of hanging straps.
   if(i!==0)handles(b,i,j)
  }
 }
 for(const j of sides){
  b.box(8.942*j,1.335,0,.108,2.57,2.919,cream);
  b.box(8.872*j,1.18,0,.066,2.254,1.08,0x576567);
  b.box(8.83*j,1.6,0,.028,.951,.775,steel,chrome);
  b.box(8.812*j,1.6,0,.021,.903,.727,0x112435,gloss);
  b.rod([8.791*j,.994,-.405],[8.791*j,.994,.405],.022);
  b.box(0,2.409,j*1.446,17.998,.403,.12,cream);
  b.box(0,2.228,j*1.515,18,.068,.025,brass);
  b.rod([-8.88,2.242,j*.683],[8.88,2.242,j*.683],.021);
  b.quad([-8.88,2.594,j*1.067],[8.88,2.594,j*1.067],[8.88,2.496,j*1.378],[-8.88,2.496,j*1.378],0xf0e5ce);
  for(const x of [-7.92,-3,3,7.92]){
   const wide=Math.abs(x)<4,w=wide?4.32:2.16;
   b.box(x,.559,j*1.468,w,.998,.091,sea,gloss);
   b.box(x,.56,j*1.317,w,.98,.061,cream);
   b.box(x,.905,j*1.52,w,.09,.021,brass);
   for(let v=0;v<4;v++)b.box(x,.206+v*.138,j*1.524,w,.04,.037,0x115464,gloss);
   for(const p of wide?[x-1.08,x+1.08]:[x]){
    windowBay(b,glass,p,1.629,j*1.408,2.16,1.154,.084,cream,.168);
    b.rod([p-.948,1.367,j*1.304],[p+.948,1.367,j*1.304],.014);
    b.box(p,1.924,j*1.406,1.97,.027,.046,steel,chrome)
   }
   if(wide){
    seats(b,x,j);
    b.face(x,2.347,j*1.38,2.48,.277,white,bright,'line',-j)
   }else b.face(x,.663,j*1.519,.497,.242,white,0,'plate',j)
  }
  for(const x of [-6,0,6]){
   for(const k of sides){
    const template=leaves[k>0?1:0];
    if(j>0){
     const d=template.clone();group.add(d);d.position.set(x,0,j*1.4);
     d.userData.door={k,x}
    }else{
     // Opposite wall stays shut. Fold its six leaves into the two body draws.
     template.children.forEach((m,i)=>fixed[i].push(m.geometry.clone().translate(x,0,-1.4)))
    }
    b.box(x+k*.866,1.138,j*1.41,.049,2.166,.213,navy);
    // Return each pole into the jamb below the bilingual display.
    const elbow=[x+k*.932,2.15,j*1.255];
    b.rod([x+k*.932,.072,j*1.255],elbow,.019);
    b.rod(elbow,[x+k*.866,2.15,j*1.344],.019)
   }
   b.box(x,.062,j*1.412,1.693,.02,.209,steel,chrome);
   b.box(x,.071,j*1.288,1.695,.014,.045,brass);
   b.box(x,2.404,j*1.382,2.748,.358,.044,navy);
   b.face(x,2.405,j*1.356,2.63,.276,white,bright,'destination',-j);
   b.face(x,2.405,j*1.514,2.73,.28,white,bright,'destination',j)
  }
 }
 const body=[b.mesh(solid,'M1 coach • saloon and body'),glass.mesh(panes,'Saloon glass')];
 body.forEach((m,i)=>{
  m.geometry=mergeGeometries([m.geometry,...fixed[i]]);
  group.add(m)
 })
}

// Only the leading carriage gets a driving face. It travels in +X on both trips.
export function leadingCab(coach,route){
 const b=builder(),material=coach.children.find(m=>m.isMesh&&!m.material.transparent).material;
 b.box(9.091,1.315,0,.176,2.62,2.875,navy);
 b.box(9.191,.523,0,.087,1.05,2.855,sea);
 b.box(9.22,.889,0,.063,.08,2.85,brass);
 b.box(9.234,.098,0,.16,.154,2.834,rubber);
 b.box(9.318,-.222,0,.378,.292,.432,0x313a3c);
 for(const j of sides){
  b.box(9.19,1.661,.669*j,.057,1.13,1.228,steel,chrome);
  b.box(9.223,1.661,.669*j,.041,1.063,1.175,0x1b3440,gloss);
  b.rod([9.254,1.134,j*.284],[9.254,1.61,j*.994],.018,rubber,0);
  for(const z of [.816,1.142]){
   b.rod([9.207,.53,j*z],[9.272,.53,j*z],.143,steel,chrome,14);
   for(let i=0;i<14;i++){
    const lens=k=>[9.274,.53+.119*Math.sin(k*Math.PI/7),j*z+.119*Math.cos(k*Math.PI/7)];
    b.quad([9.274,.53,j*z],lens(i),lens(i+1),lens(i+1),0xffedbe,bright)
   }
  }
 }
 b.quad([9.182,2.325,1.159],[9.182,2.325,-1.159],[9.182,2.566,-1.159],[9.182,2.566,1.159],white,bright,'destination');
 coach.add(b.mesh(material,'Lead cab'))
}
