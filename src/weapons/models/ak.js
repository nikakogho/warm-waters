import {C,Part,box,ext,cyl,lathe,tube,screw,wrap,charm,plate,KA,THREE} from './common.js';
import {suppressor,redDot} from './attachments.js';
// Origin: trigger. Bore axis y=.052. Sight line y=.100.
export function ak(M){const G=new THREE.Group(),b=new Part(),B=.052;
 // receiver, trunnion, top cover
 b.add(ext([[.118,.004],[.118,.056],[-.128,.056],[-.128,.012],[-.112,.004]],.034,.0018),'steel',C.gun);
 const cov=new THREE.Shape();cov.moveTo(-.0155,0);cov.lineTo(-.0155,.012);cov.quadraticCurveTo(-.0145,.0235,0,.0245);cov.quadraticCurveTo(.0145,.0235,.0155,.012);cov.lineTo(.0155,0);
 const cg=new THREE.ExtrudeGeometry(cov,{depth:.208,bevelEnabled:true,bevelSize:.001,bevelThickness:.0015,bevelSegments:1,curveSegments:8});b.add(cg,'steel',0x595e65,{p:[0,.0535,-.0935]});
 // Rolled cover lip. A thin dark reveal separates it from the lower receiver.
 for(const side of [-1,1]){
  b.add(box(.0025,.0022,.206,.00025),'steel',0x26262a,{p:[side*.0165,.055,.010],wear:0});
  b.add(box(.002,.0013,.206,.00038),'steel',0x777a7d,{p:[side*.01655,.0566,.010],wear:0});
 }
 b.add(box(.012,.012,.012,.003),'steel',C.dark,{p:[0,.068,.119]});
 // Stamped cover ribs wrap around the crown, worn where the sling brushes.
 for(const z of[-.055,-.02,.015,.05,.085]){
  // Follow the crown instead of poking a square through its shoulders.
  const arc=[[.0157,.057,z],[.0157,.062,z]];
  for(let i=0;i<=14;i++){
   const angle=i*Math.PI/14;
   arc.push([.01555*Math.cos(angle),.065+.013*Math.sin(angle),z])
  }
  arc.push([-.0157,.062,z],[-.0157,.057,z]);
  b.add(tube(arc,.00215,20,6),'steel',0x434447,{wear:0});
  b.add(tube(arc.map(([x,y,z])=>[x*1.055,y+.00095,z-.00045]),.0016,20,6),'steel',0xacaba5,{wear:0});
 }
 // Worn shoulder around the rear catch and fine release grooves.
 b.add(box(.016,.014,.002,.0008),'steel',0x27272b,{p:[0,.067,.1165],wear:.35});
 for(const x of[-.003,0,.003])b.add(box(.001,.007,.0008,.0003),'steel',C.worn,{p:[x,.068,.125],wear:0});
 // magazine well dimple, rivets, selector
 for(const s of[-1,1]){b.add(box(.002,.018,.05,.0008),'steel',C.gun,{p:[s*.0172,.020,-.066]});for(const[z,y]of[[-.115,.02],[-.104,.042],[.098,.018],[.104,.042],[.035,.013],[-.03,.012]])b.add(lathe([[.0029,0],[.002,-.0012],[0,-.0014]],10),'steel',C.worn,{p:[s*.0172,y,z],r:[0,s*-Math.PI/2,0],wear:0})}
 b.add(ext([[.062,.030],[.062,.040],[-.018,.0485],[-.034,.0475],[-.034,.043],[.03,.033]],.0022,.0006),'steel',C.dark,{p:[.0188,0,0]});b.add(box(.005,.005,.008,.001),'steel',C.worn,{p:[.0205,.0445,-.031]});b.add(cyl(.0052,.004,{seg:14}),'steel',C.dark,{p:[.017,.036,.054],r:[0,-Math.PI/2,0]});
 // ejection port
 b.add(box(.002,.013,.062,.0005),'steel',C.black,{p:[.0166,.061,-.052],wear:0});
 // trigger guard, trigger, mag catch
 b.add(tube([[0,.004,.020],[0,-.020,.018],[0,-.030,.006],[0,-.031,-.018],[0,-.024,-.030],[0,.004,-.033]],.0021,26,6),'steel',C.gun,{s:[2.6,1,1]});
 b.add(tube([[0,.006,-.004],[0,-.008,-.006],[0,-.019,-.001],[0,-.024,-.005]],.0026,12,7),'steel',C.worn,{s:[1.5,1,1]});b.add(ext([[-.026,.002],[-.034,.002],[-.038,-.020],[-.033,-.022]],.012,.0008),'steel',C.gun);
 // pistol grip: bakelite with side panels
 const grip=[[.026,.006],[.060,.004],[.064,-.012],[.075,-.045],[.090,-.088],[.086,-.095],[.060,-.099],[.054,-.094],[.046,-.060],[.036,-.030]];b.add(ext(grip,.029,.0065,{round:true}),'wood',C.bake,{wear:0});for(const s of[-1,1])for(let i=0;i<6;i++)b.add(box(.0012,.0016,.021,.0005),'poly',0x4a1d12,{p:[s*.0143,-.030-i*.009,.056+i*.0034],r:[-.28,0,0],wear:0});
 b.add(cyl(.0045,.003,{seg:10}),'steel',C.worn,{p:[0,-.0965,.073],r:[-Math.PI/2,0,0]});
 // side-folding skeleton stock
 for(const x of[-1]){b.add(box(.030,.040,.012,.003),'steel',C.gun,{p:[0,.030,.122]});b.add(cyl(.006,.050,{seg:14}),'steel',C.dark,{p:[-.012,.055,.130],r:[-Math.PI/2,0,0]});b.add(tube([[0,.045,.128],[0,.044,.22],[0,.036,.36]],.0075,14,10),'steel',C.gun);b.add(tube([[0,.014,.128],[0,-.02,.24],[0,-.075,.36]],.0075,14,10),'steel',C.gun);b.add(box(.018,.132,.012,.004),'steel',C.gun,{p:[0,-.018,.366],r:[.05,0,0]})}
 // rear sight block, leaf and notch
 b.add(ext([[-.098,.050],[-.098,.078],[-.112,.086],[-.170,.086],[-.176,.078],[-.176,.036],[-.128,.036],[-.128,.050]],.028,.002),'steel',C.gun);b.add(ext([[-.104,.0935],[-.104,.097],[-.150,.0925],[-.168,.090],[-.168,.087]],.013,.0008),'steel',C.dark);
 b.add(box(.004,.006,.003,.0005),'steel',C.dark,{p:[-.0052,.097,-.1045]}).add(box(.004,.006,.003,.0005),'steel',C.dark,{p:[.0052,.097,-.1045]}).add(box(.0145,.004,.003,.0005),'steel',C.dark,{p:[0,.0937,-.1045]});b.add(box(.017,.006,.008,.0012),'steel',C.worn,{p:[0,.092,-.132]});
 b.add(box(.031,.034,.056,.003),'steel',C.gun,{p:[0,.032,-.152]});
 // walnut handguards with cooling slots, gas tube
 const hg=new THREE.Shape();hg.moveTo(-.013,-.022);hg.quadraticCurveTo(-.0235,-.021,-.0245,-.006);hg.lineTo(-.0225,.011);hg.lineTo(.0225,.011);hg.lineTo(.0245,-.006);hg.quadraticCurveTo(.0235,-.021,.013,-.022);const hgg=new THREE.ExtrudeGeometry(hg,{depth:.172,bevelEnabled:true,bevelSize:.003,bevelOffset:-.003,bevelThickness:.004,bevelSegments:3,curveSegments:10});b.add(hgg,'wood',C.walnut,{p:[0,B-.004,-.354],wear:0});
 b.add(box(.0508,.007,.10,.0028),'wood',C.walnut,{p:[0,.044,-.262],wear:0});
 const up=new THREE.Shape();up.moveTo(-.0165,0);up.quadraticCurveTo(-.0165,.021,0,.0225);up.quadraticCurveTo(.0165,.021,.0165,0);const ug=new THREE.ExtrudeGeometry(up,{depth:.142,bevelEnabled:true,bevelSize:.001,bevelThickness:.002,bevelSegments:2,curveSegments:10});b.add(ug,'wood',C.walnut,{p:[0,.0655,-.326],wear:0});
 for(const s of[-1,1])for(const z of[-.215,-.262,-.309])b.add(box(.0015,.006,.030,.0007),'steel',C.black,{p:[s*.0232,.061,z],wear:0});
 b.add(ext([[-.350,.030],[-.350,.068],[-.366,.066],[-.366,.032]],.044,.003),'steel',C.gun);b.add(cyl(.0092,.075,{seg:16}),'steel',C.gun,{p:[0,.080,-.328]});for(let i=0;i<3;i++)b.add(cyl(.0105,.004,{seg:16}),'steel',C.dark,{p:[0,.080,-.345-i*.013]});
 // barrel, gas block, front sight tower, muzzle device
 b.add(cyl(.0098,.17,{seg:18}),'steel',C.gun,{p:[0,B,-.36]});b.add(cyl(.0078,.20,{seg:18}),'steel',C.gun,{p:[0,B,-.42]});b.add(ext([[-.398,.040],[-.398,.0925],[-.410,.0925],[-.436,.062],[-.436,.041]],.018,.002),'steel',C.gun);b.add(lathe([[.0135,-.396],[.0135,-.438]],18),'steel',C.gun,{p:[0,B,0]});
 b.add(lathe([[0,-.512],[.0128,-.512],[.0135,-.514],[.0135,-.548],[.0128,-.55],[0,-.55]],18),'steel',C.gun,{p:[0,B,0]});b.add(ext([[-.516,.058],[-.520,.084],[-.542,.084],[-.546,.058]],.011,.0015),'steel',C.gun);b.add(cyl(.0014,.018,{seg:8,c:.0002}),'steel',C.worn,{p:[0,.0825,-.531],r:[Math.PI/2,0,0]});
 for(const s of[-1,1])b.add(tube([[s*.0055,.083,-.531],[s*.0092,.090,-.531],[s*.0088,.100,-.531],[s*.0042,.1065,-.531]],.0016,12,6),'steel',C.gun,{s:[1,1,1]});
 b.add(lathe([[0,-.55],[.0108,-.55],[.0112,-.552],[.0112,-.600],[.0125,-.602],[.0125,-.618],[.0112,-.620],[.0062,-.620],[.0062,-.590],[0,-.590]],18),'steel',C.dark,{p:[0,B,0]});for(const s of[-1,1])b.add(box(.002,.008,.016,.0006),'steel',C.black,{p:[s*.0112,B,-.588],wear:0});
 b.add(cyl(.0026,.19,{seg:8}),'steel',C.worn,{p:[0,.036,-.365]});
 // tape, sling, name
 wrap(b,-.300,-.338,.0520,.0375,.0475,C.tape);b.add(tube([[-.020,.028,-.398],[-.030,.012,-.36],[-.036,-.03,-.24],[-.034,-.05,-.10],[-.026,-.02,.06],[-.02,.02,.12]],.0016,40,6),'cloth',C.leather,{s:[1,3.4,1],p:[0,-.03,0],wear:0});
 b.add(new THREE.TorusGeometry(.008,.0013,6,16),'steel',C.worn,{p:[-.0175,.036,-.398],r:[0,Math.PI/2,0]});
 G.add(b.build(M,'body'));
 const pl=plate(M,.046,.0135,256,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#2c2822';x.font=`600 ${h*.72}px ${KA}`;x.textAlign='center';x.textBaseline='middle';x.fillText('ნანული',w/2,h*.52)});pl.position.set(-.0278,.049,-.319);pl.rotation.set(0,-Math.PI/2,.03);G.add(pl);
 // magazine: ribbed curved steel with tape marker
 const mkMag=(e,tape)=>{const m=new Part(),arc=(t,o)=>{const a=.10+t*.62,r=.235,cz=-.066-r,cy=.012;return[cz+Math.cos(a-.10)*(r+o),cy-Math.sin(a-.10)*(r+o)*1.0-.0]};
 const prof=[];for(let i=0;i<=12;i++)prof.push(arc(i/12*e,.026));for(let i=12;i>=0;i--)prof.push(arc(i/12*e,-.032));m.add(ext(prof.map(([z,y])=>[z+.022,y]),.0238,.003),'steel',0x505458);
 for(const o of[-.022,-.004,.013]){const q=[];for(let i=1;i<=11;i++){const[z,y]=arc(i/12*e,o);q.push([0,y,z+.022])}for(const s of[-1,1])m.add(tube(q,.0024,16,6),'steel',0x505458,{p:[s*.0112,0,0]})}
 {const[z,y]=arc(e,-.003);m.add(box(.0275,.006,.064,.002),'steel',C.gun,{p:[0,y,z+.022],r:[e*.62,0,0]});const[z1,y1]=arc(.80,-.003);m.add(box(.0262,.024,.0615,.004),'cloth',tape,{p:[0,y1,z1+.022],r:[.49,0,0],wear:0})}
 m.add(cyl(.0056,.030,{seg:12}),'brass',C.brass,{p:[0,.018,-.050]});m.add(cyl(.0040,.012,{r2:.0008,seg:12}),'brass',C.copper,{p:[0,.018,-.080]});
 return m.build(M)},std=mkMag(1.22,C.red),big=mkMag(1.72,0x2f6f78);big.visible=false;const mag=new THREE.Group();mag.add(std,big);mag.name='mag';G.add(mag);
 const o=new Part();o.add(box(.004,.011,.058,.001),'steel',C.worn,{p:[.0168,.061,-.050]});o.add(tube([[.014,.0605,-.072],[.026,.0605,-.073],[.036,.063,-.075]],.0038,10,8),'steel',C.worn);o.add(new THREE.SphereGeometry(.0046,10,8),'steel',C.worn,{p:[.0365,.063,-.075]});const bolt=new THREE.Group();bolt.add(o.build(M));bolt.name='bolt';G.add(bolt);
 const ch=charm(M);ch.position.set(-.0205,.030,-.400);G.add(ch);
 const sup=suppressor(M,[0,B,-.598],.185,.0180),dot=redDot(M,[0,.0775,-.022],.0365,-.531);G.add(sup,dot);
 return{root:G,parts:{mag,bolt,charm:ch},att:{suppressor:sup,reddot:dot,bigmag:big},std,muzzle:[0,B,-.625],eject:[.02,.062,-.05],sight:{rear:[0,.0995,-.1045],front:[0,.0995,-.531]},grip:{p:[0,-.051,.053],r:[-0.3,0,-Math.PI/2],radius:0.015,pose:'grip'},support:{p:[0.003,0.05,-0.253],r:[-0.34, -1.17, 3.24],radius:0.024,pose:'support'},magHold:{p:[0,-.09,-.095]}}}
