import {C,Part,box,ext,cyl,lathe,tube,screw,wrap,charm,plate,KA,THREE} from './common.js';
export function boltModel(M){const r=new Part();r.add(cyl(.0042,.30,{seg:10}),'wood',0xb98a58,{p:[0,0,.0],wear:0});r.add(lathe([[.0042,-.292],[.0048,-.292],[.0048,-.312],[.0065,-.318],[0,-.35]],8),'steel',C.worn);for(let i=0;i<3;i++){const a=i/3*Math.PI*2+Math.PI/2;r.add(ext([[-.012,.003],[-.026,.016],[-.066,.015],[-.082,.003]],.0008,0),'cloth',i?0xd8cdb4:C.wool,{r:[0,0,a-Math.PI/2],wear:0})}for(const z of[-.010,-.086])r.add(lathe([[.0046,z],[.0046,z-.005]],10),'cloth',C.wool);const g=r.build(M);g.name='bolt';return g}
// Khevsur-patterned hunting crossbow: walnut tiller, bone inlay with stepped crosses, wool-bound steel prod.
export function crossbow(M){const G=new THREE.Group(),b=new Part();
 b.add(ext([[.34,.022],[.345,-.085],[.30,-.092],[.20,-.040],[.11,-.016],[.05,-.010],[-.10,-.006],[-.20,.000],[-.335,.006],[-.345,.014],[-.345,.030],[-.10,.036],[.02,.036],[.06,.030],[.14,.020]],.036,.006,{round:true,angle:35}),'wood',0x8a4a28,{wear:0});
 b.add(box(.013,.0045,.33,.0015),'brass',0xd8c49a,{p:[0,.0335,-.17],r:[-.012,0,0]});b.add(box(.0045,.001,.33,.0002),'steel',C.dark,{p:[0,.0362,-.17],r:[-.012,0,0],wear:0});
 // bone inlay: borders and Khevsur crosses, both flats
 for(const s of[-1,1]){const X=s*.0182,put=(z,y,w,h,c=C.bone)=>b.add(box(.0010,h,w,.0003),'skin',c,{p:[X,y,z],wear:0});const lineY=z=>.0145+(-z)*.012;
  for(let z=.02;z>-.30;z-=.0135){put(z,lineY(z)+.0115,.0085,.0016);put(z,lineY(z)-.0125,.0085,.0016,z*1e4%2>1?C.bone:C.brass)}
  for(const z of[-.015,-.075,-.135,-.195]){const y=lineY(z),u=.0030;for(const[a,c]of[[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]])put(z+a*u,y+c*u,u*.92,u*.92);for(const[a,c]of[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[-1,2],[1,-2],[-1,-2]])put(z+a*u,y+c*u,u*.8,u*.8,0xb2422f);for(const q of[-1,1]){put(z+q*.0225,y,.0036,.0036,0x2f7f86);put(z+q*.0225,y+.004,.0018,.0018);put(z+q*.0225,y-.004,.0018,.0018)}}}
 // lock: steel side plates, nut, tickler trigger
 for(const s of[-1,1]){b.add(ext([[.050,.004],[.050,.026],[.032,.030],[.026,.026],[.026,.004]],.003,.0008),'steel',C.gun,{p:[s*.0185,0,0]});screw(b,s*.0201,.018,.038,.0035,s)}
 b.add(cyl(.011,.016,{seg:18}),'brass',C.bone,{p:[.008,.034,-.012],r:[0,Math.PI/2,0]});b.add(tube([[0,-.006,-.004],[0,-.020,-.010],[0,-.030,-.004],[0,-.036,-.009]],.0024,14,7),'steel',C.worn,{s:[1.6,1,1]});b.add(tube([[0,-.008,.038],[0,-.030,.032],[0,-.043,.010],[0,-.042,-.016],[0,-.028,-.034],[0,-.006,-.040]],.0021,24,6),'steel',C.gun,{s:[2.6,1,1]});
 // sights: brass peep and bead
 b.add(box(.018,.010,.005,.001),'brass',C.brass,{p:[0,.040,.052]});b.add(new THREE.TorusGeometry(.0055,.0013,8,22),'brass',C.brass,{p:[0,.0605,.052]});b.add(box(.004,.012,.003,.0006),'brass',C.brass,{p:[0,.0495,.052]});
 b.add(box(.0022,.022,.003,.0005),'steel',C.dark,{p:[0,.0465,-.332]});b.add(new THREE.SphereGeometry(.0021,10,8),'brass',0xffd27a,{p:[0,.0605,-.332]});b.add(tube([[-.010,.036,-.332],[-.011,.060,-.332],[0,.071,-.332],[.011,.060,-.332],[.010,.036,-.332]],.0012,20,6),'steel',C.gun);
 // binding, prod socket, stirrup
 b.add(box(.042,.036,.032,.004),'steel',C.gun,{p:[0,.018,-.322]});b.add(tube([[-.020,.012,-.338],[-.030,.010,-.365],[-.024,.010,-.400],[0,.010,-.410],[.024,.010,-.400],[.030,.010,-.365],[.020,.012,-.338]],.0036,30,8),'steel',C.gun);
 for(const s of[-1,1])for(let i=0;i<5;i++)b.add(box(.005,.040,.036,.003),'cloth',i%2?C.wool:0x2c4c66,{p:[s*(.004+i*.0044),.019,-.322],r:[0,0,s*.35],wear:0});
 b.add(ext([[.342,.020],[.348,.020],[.353,-.086],[.347,-.088]],.034,.0015),'brass',C.brass);wrap(b,.20,.13,.0395,.052,-.006,C.leather);
 G.add(b.build(M,'body'));
 // prod halves pivot a little when the string is drawn
 const limbs=[-1,1].map(s=>{const q=new Part(),n=14,P=[],I=[];for(let i=0;i<=n;i++){const t=i/n,x=.012+t*.215,z=-.322+Math.pow(t,1.7)*.052-(t>.92?(t-.92)*.18:0),h=.017*(1-t*.55),d=.0052*(1-t*.5);P.push([x,.021+h/2,z-d],[x,.021+h/2,z+d],[x,.021-h/2,z+d],[x,.021-h/2,z-d])}
  const T=[],V=a=>new THREE.Vector3(...a);for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=V(P[i*4+k]),b1=V(P[i*4+(k+1)%4]),c=V(P[i*4+4+k]),d=V(P[i*4+4+(k+1)%4]);T.push(a,b1,c,b1,d,c)}const g=new THREE.BufferGeometry().setFromPoints(T);g.computeVertexNormals();
  q.add(g,'steel',0x5a5f66,{wear:0});for(let i=0;i<9;i++){const t=(.05+i*.021),x=.012+t*.215,z=-.322+Math.pow(t,1.7)*.052;q.add(box(.0056,.0195*(1-t*.5),.0135,.002),'cloth',i%3===1?0x2c4c66:C.wool,{p:[x,.021,z],wear:0})}q.add(cyl(.0042,.018,{seg:10}),'brass',C.bone,{p:[.226,.030,-.268],r:[-Math.PI/2,0,0]});
  const L=new THREE.Group(),m=q.build(M);L.add(m);if(s<0){L.scale.x=-1}return{g:L,s}});
 // THREE flips winding automatically for negative determinants
 const prod=new THREE.Group();for(const l of limbs){const piv=new THREE.Group();piv.position.set(0,0,-.322);l.g.position.z=.322;piv.add(l.g);prod.add(piv);l.piv=piv}G.add(prod);
 const sm=new Part();sm.add(cyl(.0017,1,{seg:8,c:.0001}),'cloth',C.string,{wear:0});const str=[0,1].map(()=>{const g=new THREE.Group();g.add(sm.build(M));G.add(g);return g});
 const tip=new THREE.Vector3(),mid=new THREE.Vector3(),ld=new THREE.Vector3();
 const setString=t=>{const zN=-.232+t*.215;limbs.forEach((l,i)=>{const a=t*.13;l.piv.rotation.y=-l.s*a;tip.set(l.s*.226,.021,.054);tip.applyAxisAngle(ld.set(0,1,0),-l.s*a);tip.z-=.322;mid.set(0,.0375,zN);str[i].position.copy(mid);str[i].lookAt(0,0,0);ld.subVectors(mid,tip);str[i].quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1),tip.clone().sub(mid).normalize());str[i].scale.set(1,1,ld.length())})};setString(1);
 const round=boltModel(M);round.position.set(0,.0415,-.022);G.add(round);const ch=charm(M);ch.position.set(-.020,.004,-.318);G.add(ch);
 return{root:G,parts:{round,charm:ch},setString,muzzle:[0,.041,-.36],sight:{rear:[0,.0605,.052],front:[0,.0605,-.332]},grip:{p:[0,-0.011,0.073],r:[-0.57,.18,-2.12],radius:0.018,pose:'stock'},support:{p:[0.002,0.016,-0.179],r:[-0.35, -1.14, 3.2],radius:0.017,pose:'support'},magHold:{p:[0,.055,-.05]}}}
