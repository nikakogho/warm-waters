import {C,Part,box,ext,cyl,lathe,tube,screw,wrap,charm,plate,KA,THREE} from './common.js';
// Grandfather's bolt-action hunting carbine. Origin trigger, bore y=.044, scope axis y=.100
export function carbine(M){const G=new THREE.Group(),b=new Part(),B=.044;
 // one-piece walnut stock: rounded loft along z
 const st=[[.375,-.052,.020,.060],[.372,-.052,.021,.062],[.30,-.044,.020,.054],[.20,-.030,.0185,.040],[.13,-.012,.0175,.028],[.085,-.004,.0172,.0225],[.05,.004,.0175,.021],[.02,.011,.0195,.022],[-.03,.014,.0215,.0235],[-.10,.016,.022,.0235],[-.16,.019,.0215,.0215],[-.24,.0235,.0195,.0175],[-.36,.028,.0175,.0145],[-.435,.030,.0165,.0132],[-.442,.030,.0145,.0115]];
 const pos=[],idx=[],seg=22;st.forEach(([z,y,rx,ry])=>{for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,c=Math.cos(a),s=Math.sin(a),e=.72;pos.push(Math.sign(c)*Math.pow(Math.abs(c),e)*rx,y+Math.sign(s)*Math.pow(Math.abs(s),e)*ry,z)}});
 for(let i=0;i<st.length-1;i++)for(let k=0;k<seg;k++){const a=i*(seg+1)+k,c=a+seg+1;idx.push(a,c,a+1,a+1,c,c+1)}
 const n0=pos.length/3;for(const[i,f]of[[0,1],[st.length-1,0]]){const c=pos.length/3;pos.push(0,st[i][1],st[i][0]);for(let k=0;k<seg;k++){const a=i*(seg+1)+k;f?idx.push(c,a,a+1):idx.push(c,a+1,a)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();b.add(g,'wood',0x9a5830,{wear:0});
 b.add(ext([[.372,.006],[.380,.006],[.382,-.110],[.374,-.112]],.036,.002),'steel',C.dark);
 // chequering at the wrist and fore-end
 for(const s of[-1,1])for(let i=0;i<9;i++){b.add(box(.0008,.0008,.040,.0002),'poly',0x3a2010,{p:[s*.0178,-.012+i*.0036,.082],r:[.35,0,0],wear:0});b.add(box(.0008,.0008,.055,.0002),'poly',0x3a2010,{p:[s*.0208,.012+i*.0024,-.225],r:[.22,s*-.05,0],wear:0})}
 // receiver, floorplate, guard
 b.add(lathe([[0,.075],[.0150,.075],[.0160,.073],[.0160,-.115],[.0148,-.118],[0,-.118]],22),'steel',0x5d6268,{p:[0,B,0]});b.add(box(.012,.013,.070,.004),'steel',C.black,{p:[.0118,.054,-.035],wear:0});b.add(ext([[.05,-.0145],[-.115,-.0065],[-.115,-.0115],[.05,-.020]],.021,.0012),'steel',C.gun);
 b.add(tube([[0,-.012,.050],[0,-.026,.040],[0,-.040,.016],[0,-.040,-.012],[0,-.028,-.030],[0,-.010,-.036]],.0022,26,6),'steel',C.gun,{s:[2.6,1,1]});b.add(tube([[0,-.006,-.002],[0,-.018,-.006],[0,-.030,0],[0,-.034,-.004]],.0024,12,7),'steel',C.worn,{s:[1.6,1,1]});
 // tapered barrel, bands, front sight
 b.add(lathe([[.0140,-.116],[.0128,-.17],[.0098,-.22],[.0084,-.36],[.0076,-.585],[.0070,-.590],[.0042,-.590],[.0042,-.565],[0,-.565]],20),'steel',0x5d6268,{p:[0,B,0]});
 for(const z of[-.285,-.425])b.add(ext([[z,.012],[z,.053],[z-.013,.053],[z-.013,.012]],.0385-(z<-.4?.003:0),.002),'steel',C.gun);b.add(lathe([[.0098,-.560],[.0104,-.561],[.0104,-.582],[.0098,-.583]],18),'steel',C.gun,{p:[0,B,0]});b.add(ext([[-.562,.053],[-.572,.066],[-.576,.066],[-.580,.053]],.0025,.0004),'steel',C.gun);
 // side-mounted scope: tube, bells, turrets, rings
 const S=.100;b.add(lathe([[.0165,.070],[.0190,.069],[.0195,.066],[.0195,.036],[.0178,.030],[.0137,.012],[.0133,.010],[.0133,-.142],[.0137,-.146],[.0200,-.176],[.0210,-.180],[.0210,-.222],[.0204,-.224],[.0185,-.224],[.0185,-.212]],28),'steel',0x474b50,{p:[0,S,0]});
 b.add(lathe([[0,.064],[.0168,.066]],24),'glass',0x141c2e,{p:[0,S,0]});b.add(lathe([[.0186,-.214],[.010,-.2155],[0,-.216]],24),'glass',0x33224a,{p:[0,S,0]});for(let i=0;i<14;i++)b.add(box(.0016,.0016,.012,.0004),'steel',C.dark,{p:[Math.cos(i/14*6.283)*.0195,S+Math.sin(i/14*6.283)*.0195,.052],wear:.5});
 b.add(cyl(.0165,.024,{seg:20}),'steel',0x474b50,{p:[0,S,-.052]});b.add(cyl(.0085,.018,{seg:18}),'steel',C.gun,{p:[0,S+.014,-.064],r:[Math.PI/2,0,0]});b.add(cyl(.0085,.018,{seg:18}),'steel',C.gun,{p:[.014,S,-.064],r:[0,-Math.PI/2,0]});b.add(cyl(.0088,.0025,{seg:18}),'brass',C.brass,{p:[0,S+.016,-.064],r:[Math.PI/2,0,0]});
 for(const z of[-.014,-.108]){b.add(lathe([[.0133,z],[.0168,z],[.0168,z-.014],[.0133,z-.014]],20),'steel',C.gun,{p:[0,S,0]});b.add(box(.012,.030,.014,.0018),'steel',C.gun,{p:[-.004,.073,z-.007]});screw(b,-.0172,S,z-.007,.0026,-1)}b.add(box(.005,.036,.125,.0015),'steel',C.gun,{p:[-.0165,.058,-.065]});screw(b,-.0192,.055,-.03,.004,-1);screw(b,-.0192,.055,-.10,.004,-1);
 // leather lens-cap strap, cloth wrap on the comb, a brass repair plate
 wrap(b,.30,.225,.0425,.096,-.036,C.wool);b.add(box(.0018,.016,.034,.0006),'brass',C.brass,{p:[-.0212,.012,-.045],r:[0,.0,0]});
 G.add(b.build(M,'body'));
 const pl=plate(M,.052,.014,256,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='rgba(38,18,8,.9)';x.font=`600 ${h*.66}px ${KA}`;x.textAlign='center';x.textBaseline='middle';x.fillText('ბაბუა 1961',w/2,h*.52)});pl.position.set(-.0222,.017,-.115);pl.rotation.set(0,-Math.PI/2,0);G.add(pl);
 const o=new Part();o.add(cyl(.0088,.115,{seg:16}),'steel',C.worn,{p:[0,0,.062]});o.add(lathe([[0,.098],[.008,.097],[.0105,.092],[.0105,.076],[.0125,.074],[.0125,.060],[0,.060]],18),'steel',C.gun);o.add(tube([[.006,0,.052],[.024,-.003,.054],[.036,-.014,.060],[.044,-.026,.064]],.0042,14,8),'steel',C.worn);o.add(new THREE.SphereGeometry(.0085,16,12),'steel',C.worn,{p:[.046,-.030,.065]});
 const bolt=new THREE.Group();bolt.add(o.build(M));bolt.position.y=B;bolt.name='bolt';G.add(bolt);
 const r=new Part();r.add(cyl(.0058,.044,{seg:14}),'brass',C.brass);r.add(lathe([[.0058,-.044],[.0040,-.049],[.0040,-.056]],14),'brass',C.brass);r.add(lathe([[.0040,-.055],[.0036,-.064],[.001,-.072],[0,-.0722]],12),'brass',C.copper);const round=new THREE.Group();round.add(r.build(M));round.name='round';round.visible=false;G.add(round);
 const ch=charm(M);ch.position.set(-.0195,.018,-.292);G.add(ch);
 return{root:G,parts:{bolt,round,charm:ch},muzzle:[0,B,-.595],eject:[.018,.058,-.03],sight:{rear:[0,S,.066],front:[0,S,-.2]},grip:{p:[0,-0.01,0.075],r:[-0.58,.18,-2.12],radius:0.018,pose:'stock'},support:{p:[-0.006, 0.023, -0.245],r:[-0.15,-1.28,Math.PI],radius:0.018,pose:'support'},magHold:{p:[.01,.07,-.03]}}}
