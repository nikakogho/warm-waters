import {C,Part,box,ext,cyl,lathe,tube,screw,wrap,charm,plate,KA,THREE} from './common.js';
// Compact service pistol, taped home-made suppressor. Origin: trigger, bore y=.034, sights y=.0555
export function pistol(M){const G=new THREE.Group(),b=new Part(),B=.034;
 // frame + grip
 b.add(ext([[.050,.004],[.054,.018],[-.078,.018],[-.078,.006],[-.040,.004]],.022,.0016),'steel',C.gun);
 b.add(ext([[.012,.008],[.050,.010],[.058,.004],[.056,-.012],[.064,-.045],[.074,-.080],[.040,-.088],[.034,-.082],[.026,-.050],[.018,-.020]],.021,.003,{round:true}),'steel',C.gun,{wear:0});
 for(const s of[-1,1]){b.add(ext([[.024,-.008],[.050,-.006],[.060,-.044],[.0685,-.076],[.042,-.082],[.034,-.056]],.008,.003,{round:true}),'wood',C.walnutD,{p:[s*.0115,0,0],wear:0});b.add(cyl(.0052,.002,{seg:14}),'brass',C.brass,{p:[s*.0148,-.042,.0475],r:[0,s*-Math.PI/2,0]});for(let i=0;i<5;i++)b.add(box(.0012,.0012,.020,.0003),'poly',0x3a1f12,{p:[s*.0152,-.054-i*.0055,.0515+i*.0018],r:[-.24,0,0],wear:0})}
 b.add(tube([[0,.006,-.034],[0,-.012,-.037],[0,-.024,-.024],[0,-.025,-.006],[0,-.018,.014]],.0022,24,6),'steel',C.gun,{s:[2.4,1,1]});b.add(tube([[0,.006,-.006],[0,-.007,-.009],[0,-.016,-.006]],.0024,10,6),'steel',C.worn,{s:[1.6,1,1]});
 b.add(ext([[.052,.022],[.060,.030],[.071,.036],[.069,.030],[.060,.016]],.007,.001),'steel',C.worn);
 // barrel extension and suppressor
 b.add(cyl(.0075,.04,{seg:16}),'steel',C.worn,{p:[0,B,-.082]});b.add(lathe([[0,-.094],[.0125,-.094],[.0155,-.097],[.0155,-.232],[.0140,-.236],[.0055,-.236],[.0055,-.215],[0,-.215]],24),'steel',C.dark,{p:[0,B-.001,0]});
 for(const z of[-.104,-.218,-.225])b.add(lathe([[.0155,z],[.0164,z-.001],[.0164,z-.004],[.0155,z-.005]],24),'steel',C.gun,{p:[0,B-.001,0]});
 for(let i=0;i<7;i++)b.add(lathe([[.0155,0],[.0168+(i%2)*.0005,-.0006],[.0168+(i%2)*.0005,-.0118],[.0155,-.0124]],24),'cloth',i===5?C.red:C.tapeD,{p:[0,B-.001,-.118-i*.0115],r:[(i%2-.5)*.05,(i%3-1)*.02,i]});
 b.add(new THREE.TorusGeometry(.0055,.001,6,16),'steel',C.worn,{p:[0,-.0885,.062],r:[.2,Math.PI/2,0]});
 G.add(b.build(M,'body'));
 // slide
 const s=new Part(),sh=new THREE.Shape();sh.moveTo(-.0118,0);sh.lineTo(-.0118,.017);sh.quadraticCurveTo(-.011,.0225,-.006,.0235);sh.lineTo(.006,.0235);sh.quadraticCurveTo(.011,.0225,.0118,.017);sh.lineTo(.0118,0);const sg=new THREE.ExtrudeGeometry(sh,{depth:.128,bevelEnabled:true,bevelSize:.0008,bevelOffset:-.0008,bevelThickness:.0012,bevelSegments:1,curveSegments:6});s.add(sg,'steel',C.gun,{p:[0,.019,-.076]});
 for(const q of[-1,1])for(let i=0;i<8;i++)s.add(box(.0014,.014,.0016,.0004),'steel',C.dark,{p:[q*.0119,.029,.047-i*.0034],r:[.12,0,0]});
 s.add(box(.0022,.0085,.026,.0006),'steel',C.worn,{p:[.0111,.0355,-.016],wear:0});s.add(box(.0008,.0095,.028,.0002),'steel',C.black,{p:[.0117,.0355,-.016],wear:0});
 for(const q of[-1,1])s.add(box(.0033,.0078,.005,.0006),'steel',C.dark,{p:[q*.0042,.0467,.046]});s.add(box(.0118,.0036,.005,.0006),'steel',C.dark,{p:[0,.0440,.046]});s.add(box(.0028,.0095,.008,.0006),'steel',C.dark,{p:[0,.0462,-.070]});s.add(new THREE.SphereGeometry(.00095,8,6),'skin',0xf2efe0,{p:[0,.0490,-.0656]});for(const q of[-1,1])s.add(new THREE.SphereGeometry(.0008,8,6),'skin',0xf2efe0,{p:[q*.0043,.0485,.0486]});
 s.add(box(.0028,.006,.016,.001),'steel',C.worn,{p:[-.0124,.030,.036],r:[.3,0,0]});
 // Inlaid rear plate, extractor pin and the shallow channels on the slide.
 s.add(box(.016,.013,.0018,.0007),'steel',C.dark,{p:[0,.030,.0525],wear:0});
 for(let i=-2;i<=2;i++)s.add(box(.013,.0007,.0008,.00025),'steel',C.black,{p:[0,.030+i*.0022,.0534],wear:0});
 for(const q of [-1,1]){
  s.add(cyl(.0016,.001,{seg:12}),'brass',0xb38b59,{p:[q*.009,.031,.0526],wear:0});
  s.add(box(.0012,.0015,.054,.0004),'steel',C.dark,{p:[q*.0116,.024,-.044],wear:0});
 }
 s.add(box(.013,.0012,.028,.0004),'steel',C.black,{p:[0,.0423,-.012],wear:0});
 s.add(box(.011,.0012,.024,.0004),'steel',C.worn,{p:[0,.0426,-.011],wear:0});
 for(const x of [-.004,.004])s.add(box(.00065,.0006,.018,.00015),'steel',C.gun,{p:[x,.0432,-.011],wear:0});
 const bolt=new THREE.Group();bolt.add(s.build(M));bolt.name='slide';G.add(bolt);
 const m=new Part();m.add(ext([[.0215,.004],[.044,.004],[.066,-.080],[.044,-.085]],.0145,.001),'steel',C.gun);m.add(ext([[.034,-.086],[.0745,-.0785],[.077,-.084],[.074,-.0885],[.034,-.094]],.022,.002),'steel',C.dark);m.add(cyl(.0047,.017,{seg:12}),'brass',C.brass,{p:[0,.0075,.040]});m.add(new THREE.SphereGeometry(.0045,10,8),'brass',C.copper,{p:[0,.0075,.023],s:[1,1,1.5]});
 const mag=new THREE.Group();mag.add(m.build(M));mag.name='mag';G.add(mag);const ch=charm(M);ch.scale.setScalar(.8);ch.position.set(0,-.093,.064);G.add(ch);
 return{root:G,parts:{mag,bolt,charm:ch},muzzle:[0,B,-.24],eject:[.013,.037,-.016],sight:{rear:[0,.0502,.046],front:[0,.0502,-.070]},grip:{p:[0, -0.038, 0.042],r:[-0.22,0,-Math.PI/2],radius:0.015,pose:'grip'},support:{p:[-.003,-.055,.018],r:[-0.24,-0.12,Math.PI/2],radius:.034,pose:'cup'},magHold:{p:[0,-.075,.06]}}}
