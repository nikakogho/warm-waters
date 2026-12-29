// Map: Abanotubani, the bath quarter. Placement data only; the builders in src/world read the current map (maps/index.js). Metres, +x east, +z south, origin = Royal Bath.
import plants from '../plants-data.js';
export default{id:'abanotubani',title:['Abanotubani','აბანოთუბანი'],
 fx:{x0:-200,x1:130,z0:-100,z1:175},                              // the 1 m ground grid
 play:[-196,126,-97,171],lid:[-192,122,-94,167],bounds:[-190,120,-92,165],ys:[-20,75], // houses centred here get full detail; others that reach into lid get walls and a roof; the player stays in bounds
 far:[-330,330,-330,330],                                         // the cheap town around it; beyond that the backdrop
 parts:()=>Promise.all([import('../landmarks.js'),import('../narikala.js')]).then(([l,n])=>({prepare:l.prepare,custom:l.CUSTOM,build:[l.landmarks,n.narikala]})),
 gi:'assets/gi.bin',giY:-16,
 // ---- ground. bed: the stream's level along its course (upstream -> river); gorge: roads that follow it; roads: steps the map data lacks; pads: levelled [x0,x1,z0,z1,y,falloff]
 stream:geo=>{const S=geo.water.filter(w=>w.cls==='stream');return[...S.find(w=>w.pts.length>50).pts.filter(p=>p[0]>-212.9),...S.filter(w=>w.pts.length===4)[0].pts.slice(1)]},
 bed:[[-212.8,133.7,31],[-184.5,117.4,28.5],[-162.2,126.6,26.5],[-157.5,137.8,25],[-154.6,146.5,24],[-152.4,150.8,9.6],[-143.9,158.6,9],[-119.2,151.1,8],[-99,149.2,7.2],[-66,159,5.8],[-41.4,148.1,4.4],[-16.5,129.7,3.2],[11,108,1.8],[7.7,84.6,1.35],[-.1,56.1,.2],[-5,29.5,-1.6],[-6.5,.5,-3.3],[-7.8,-27.4,-5],[-4.9,-56.9,-6.2],[.8,-115.5,-9.5]],
 gorge:[212,213,214,215,216,217,218,219,221,223],
 roads:[{cls:'steps',pts:[[-111.9,-58.9],[-117,-44],[-122.6,-31.1]]},{cls:'steps',pts:[[-124.8,133.2],[-112,135],[-100,138],[-97,144]],ys:[22.5,16.2,10,8.6]},
 {cls:'steps',pts:[[-78.1,18.5],[-68,14],[-57,11.5],[-43,12]]},{cls:'steps',pts:[[-101,111.5],[-101,118],[-101,121]]},{cls:'steps',pts:[[-130.4,21],[-123,22.5],[-117.6,31],[-110.5,36.8]],ys:[46.2,45,40.4,36.2]}],
 pads:[[-158,-132,15,37,46.6,7],[-126,-117.8,15.5,24.5,45,2.2]],
 // overlook ledge: flat right up to the breached wall, natural drop beyond it
 edit({nx,nz,ix,H,base,x0,z0,lerp,smooth}){for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i,z=z0+j;if(x-z>-136.2&&x-z<-127&&z>10&&z<29&&x<-106){H[ix(i,j)]=Math.min(H[ix(i,j)],base[ix(i,j)]);continue}if(x-z>-136.2||x<-125||z<15.5||z>26)continue;const d=Math.hypot(Math.max(-122.6-x,0),Math.max(z-24.2,0));H[ix(i,j)]=lerp(45,H[ix(i,j)],smooth(0,1.8,d))}},
 town:(x,z,d)=>x>-60&&x<130&&z>-100&&z<112&&!(x<-20&&z>60&&d>8),rough:x=>x<-85, // paved town ground; streets that lost half their stones
 hill:(x,z)=>x<-60||z>120,
 // ---- ways up. climbs: bottom, top, outward normal, kind; channel: ladders out of the stream [z, bank]; ziplines: ends [x,z,height above ground]
 climbs:[{b:[12.05,-12.05],t:[12,-9.7],n:[.05,-1],k:'vine'},{b:[2.35,-29.2],t:[4.7,-29.3],n:[-1,-.13],k:'ladder'},{b:[-115.2,20.1],t:[-117,21.9],n:[.707,-.707],k:'rope'}],
 channel:[[10.5,-1],[39.5,-1],[-33.5,1],[74,1]],
 ziplines:[{from:[-120.6,17.6,2.3],to:[-31.5,-27.4,2.4]}],
 // ---- fixtures: what stands here whatever the mission. small flags: [x,z,0 state | 1 brigade]
 flag:[-12.2,-13],flags:[[-22.4,-43.4,0],[-12.6,-43.9,1],[33.4,-9.9,0],[36.6,-14.6,1],[3.4,53.4,0],[-6.6,47.2,1],[-18.8,3.2,1],[-45.9,-5.2,0]],
 alarms:[{id:'alarmNorth',at:[-37.5,-37],yaw:-Math.PI/2},{id:'alarmSouth',at:[-15.3,46],yaw:Math.PI/2}],
 cages:[{id:'c0',at:[-16.5,31.5],yaw:-Math.PI/2},{id:'c1',at:[-16.5,35.5],yaw:-Math.PI/2},{id:'c2',at:[-45.5,-29],yaw:-Math.PI/2}],
 // cutscene places: camera [x,z,up] (a fourth value: up is above sea level zero, not the ground), look at [x,z] or [x,z,y]
 anchors:{cage:[[-12,36.5,1.6],[-16.5,33]],balconies:[[-45,48,3],[-49,72]],overlook:[[-121,19.6,1.7],[4,4]],domes:[[-4,-6,7],[16,14]],chreli:[[18,86,5],[0,90,8]],square:[[-14,30,1.6],[-14,-10]],church:[[-122,34,3],[-145,26,56]],gorge:[[-105,147,2],[-153,149,18]],mosque:[[-40,66,14],[-60,104,24]],fortress:[[-60,-30,30],[-170,10,56]],flag:[[-19,-3,1.4],[-12.2,-13,7]],river:[[10,-60,16],[35,-220,10]],high:[[-70,-60,75,1],[0,40]]},
 // ---- plants. hides: tall grass and fig thickets x,z,width,depth; plants: fixed trees; scatter: where wild growth may stand
 hides:[[-108,27,6,6],[-93,21,7,6],[-103,-3,6,8],[-112,-17,6,6],[-113.5,49,5,6],[-105.5,63,5,9],[-104.5,86,5,9],[-119,113.4,6,3],[-67,17.5,8,4],[-66,5,7,5],[-60,-47,6,6],[-12,-62,3,9],[9,-61,7,6],[4,-43,4,5],[17.6,96,2.6,7],[-108,144.4,7,3],[-61,151.5,8,3],[-33,136,5,4],[7,121,6,4],[-3.2,31,2.4,8],[-23,46.5,3,3.4],[-3.4,-34,2.4,7],[-96,128.4,3,3],[-73,28,6,6],[28,-3,2.4,7],[-100,-48,7,7]],
 plants,scatter:[-196,126,-96,171],
 // ---- street furniture (props.js). near: posters and shop signs hang within 75 m of it, none west of west; keep: spots everyday clutter leaves free
 props:{west:-95,near:[-14,10],lamps:PI=>[[-9.7,-24,PI],[-9.9,-6,PI],[-9.4,9,PI],[-8.3,25,PI],[-7.1,40.4,PI],[-20.8,-31,0],[-21,-52,0],[-20.5,-70,0],[3.2,-15.2,0],[21.6,-14.6,1.6],[40,-9.8,1.2],[58,2,1.2],[-46.6,-2,0],[-46.9,22,0],[-54.2,56.6,0],[-66.5,86,0],[-79.5,104,0],[-105,117.4,1.6],[2.6,49.2,1.6],[16.6,87.6,PI],[18.3,107,PI],[-107,40.6,0],[-134,54,0],[-138,72,0],[6,-37.6,0],[15.7,-57.6,0]],
  garrison(K,PI){
   // north checkpoint
   K.hesco(-20.6,-43.6,1,0);K.hesco(-14.6,-43.6,2,0);K.jersey(-19.4,-49.2,.12);K.jersey(-15.2,-53,.1);K.boom(-20.4,-41.6,0,4.6);K.bags(-14.7,-39.4,2.6,.2);K.wire(-13,-43.4,-9.9,-42.6);K.truck(-13.9,-61.5,.05);K.flood(-21,-39.2,2.4);K.crate(-21.4,-37.2,.2);
   // square
   K.bags(-12.2,-10.6,3.4,0);K.bags(-14.9,-13,2.6,PI/2);K.bags(-19.2,-4.4,2.8,.1);K.apc(-10.9,4.6,.08,{back:.67});K.canopy(-16.4,6.4,2.8,4.4);K.table(-17,7.9,PI/2);K.crate(-17.9,4.8,.1);K.crate(-18.2,3.6,.5,.8);K.generator(-9.9,17.6,1.45);K.barrel(-9.7,19.5);K.barrel(-9.3,20.3,0x7a6a4a);K.flood(-9.6,12.6,-2.2);K.hesco(-15.7,18.6,2,.05);K.jersey(-10.9,26.4,.1);K.bags(-14.3,27.6,2.6,1.4);K.crate(-9.1,37.3,1.5);K.crate(-9.3,38.6,1.7,.8);K.bags(-12.9,41.2,3,.15);
   // north park
   K.crate(6.2,-28,.3);K.bags(1.6,-26.6,2.2,.1);K.jersey(-2.6,-47,.4);
   // east checkpoint
   K.hesco(34.5,-13.4,2,-.5);K.hesco(31.7,-7.2,1,-.5);K.bags(38.6,-6.4,2.8,-.6);K.jersey(47,-5.6,-.6);K.jersey(54,3.4,-.6);K.boom(32.2,-8,1.1,4.4);K.flood(28.4,-9.6,.8);K.wire(56,5.6,59.4,1);K.crate(42,-3.4,.7);
   // south bridge and Chreli path
   K.bags(1.6,54.6,2.8,.35);K.bags(-8.6,48.4,2.2,1.4);K.crate(8.8,58.2,.4);K.jersey(-.7,69.5,1.3);K.bags(13.6,89.4,2.4,.2);K.crate(14.6,97.6,1.4);K.bags(11.8,113.4,2.6,-.8);
   // Western holding pen. Leave room for the steps and a clear line from the patrol to the gate.
   K.hesco(-44.5,-25.5,2,.12);K.crate(-45.5,-32,.2);K.bags(-39,-40.3,2.4,-.1);
   // Botanikuri street
   K.jersey(-41,18.6,.1);K.bags(-45.2,-3.5,2.6,.05);K.jersey(-46,46,.2);K.bags(-55.2,68,2.4,.3);K.crate(-57.6,75,.4);K.wire(-91,118.4,-90,121.6);K.bags(-76.4,107.6,2.4,.7);
   // gorge
   K.crate(-92.5,146.3,.2,.8);K.bags(-62.5,148.8,2,.2);K.crate(-31,141.4,.6,.8);},tower:true,
  boards:(S,PI)=>[[-12.4,-45.2,PI,S.ruStop],[-22.2,-40.2,PI,S.ruPost],[-22.6,-34.5,PI,S.ruTiflis,1.7],[-12.9,-57.4,PI,S.ruKpp],[35.8,-9.2,PI/2+.5,S.ruStop],[41.4,-1.6,PI/2+.5,S.ruKpp],[4.1,56.2,.35,S.ruStop],[-7.6,50.6,.2,S.ruZone],[-13.4,5.4,PI/2,S.ruHQ,1.4],[-13.2,2,PI/2,S.ruTowels],[-44.6,-2.6,0,S.ruStreet],[-46.6,43.4,0,S.ruZone],[-89.6,117.2,1.2,S.ruMines]],
  lanes:[[-24.4,64,-15.6,66,5],[-38.6,86,-31,88,4.6],[-57,70.4,-49,66,6.4],[-45.4,34,-36,33,6.6],[-23.4,52,-11,54.4,5.2],[-24.6,90,-15.2,92,4.5]],
  poles:[[-20.9,-62],[-20.9,-36],[-20.4,-9.6],[-19.4,16.2],[-13.9,45.4]],
  benches:[[5,-52,.3],[13,-59.8,3.4],[20.6,-51,1.2],[1.7,-9.2,1.6],[-128,25.4,1.6],[-126.4,31,-1.2]],fountain:[14.4,-54.6],
  keep:[[-118.7,21.2],[-9.5,14],[-12.2,-13],[-37.5,-37],[-15.3,46],[-18.6,-1.5],[-8.2,41.5],[-49.3,63.5],[-18.4,14.6],[5.8,60.5],[-45.6,32],[1,-24.8],[-11,-26],[-9.8,33],[24,-9.4],[-19.2,-51],[-8,57],[-16.9,6.4],[-44.8,44.4],[12.6,99.2],[-16.5,31.5],[-16.5,35.5],[-45.5,-29]]},
 // ---- the paper map (ui/map.js)
 mapHalf:330,mapView:{x:-40,z:-2,w:300,h:290},
 labels:[['Narikala',-150,16],['Royal Bath',18,12],['Chreli Abano',-6,85],['Juma Mosque',-55,107],['Leghvtakhevi',-150,152],['Mtkvari',120,-150],['Metekhi',33,-218]]};
