// Physical cover at the flanks. The cargo lane is watched from x=±40,
// equipment is deliberately low enough to see over while standing.
// Keep the pedestrian crossing z=40 and diagonal from the MG unobstructed.
import {L} from '../world/textures.js';

export function baseCover(B,C,t){
 const oxide=0x87513d,cream=0xc3bca3,iron=0x52534b;
 function unit(x,z,d,kind,across=false,h=1.43){
  const [material,layer,col]={
   pipes:['metal',L.metalWorn,0x687472],
   optics:['wood',L.planks,0x93744d],
   tow:['stone',L.concrete,0xb8afa1],
   radio:['metal',L.tin,0x826854],
   meds:['metal',L.metalWorn,0x637967],
   hoist:['metal',L.metalWorn,0x6a6257]
  }[kind];
  const p=t.at(x,z,-.05);
  C.box(material,p.x,p.y,p.z,across?d:.79,h+.05,across?.79:d,t.yaw);
  B.at(x,t.y,z,across?0:Math.PI/2,()=>{
   B.box(0,-.05,0,d,h+.05,.79,layer,col,{skip:'b',ao:.44});
   B.with(1,()=>{
    const trim=(u,y,w,a,c,depth=.83)=>B.box(u,y,0,w,a,depth,L.metalWorn,c);
    if(kind==='tow'){
     trim(0,.06,d+.14,.17,iron,.96);
     for(const f of [-1,1])trim(f*(d/2-.29),h-.38,.39,.25,oxide);
    }else if(kind==='pipes'){
     for(const v of [.24,.71,1.18])trim(0,v,d+.06,.33,0x85908b,.85);
     for(const f of [-1,1])trim(f*d*.34,.01,.14,h,iron,.89);
    }else if(kind==='hoist'){
     trim(0,h-.22,d+.04,.22,oxide);
     for(const f of [-1,1])for(const k of [.18,.45])trim(f*d*k,0,.19,h+.025,iron,.91);
    }else if(kind==='radio'){
     trim(0,h-.1,d+.04,.13,iron);
     for(const k of [-.48,0,.48])trim(k*d,0,.11,h+.065,iron,.92);
     trim(0,.21,d,.09,cream);
    }else{
     trim(0,h/2-.04,d,.08,iron);
     for(const k of [-.47,0,.47])trim(k*d,.01,.11,h,kind==='meds'?iron:0xaa915f,.88);
     if(kind==='meds'){
      trim(d*.25,h*.71,.38,.11,cream);
      trim(d*.25,h*.71-.135,.11,.38,cream,.85)
     }
    }
   })
  })
 }
 switch(t.district){
  case 'baths':
   unit(-42.5,16,6,'pipes');unit(19,34,5,'pipes',true,1.1);break;
  case 'stairs':
   unit(42.55,31,5,'optics');unit(42.55,36.4,2,'optics',false,.77);
   unit(-17,32,3.4,'optics',true);break;
  case 'liberty':
   unit(-42.45,28,4,'tow');unit(-42.45,21.4,4,'tow');
   unit(16,33,4,'tow',true,1);unit(22.6,33,4,'tow',true,1);break;
  case 'rustaveli':
   unit(36.75,14,6,'radio');unit(-18.4,31,4,'radio',true);
   unit(-16.8,33,3.1,'radio');break;
  case 'vera':
   unit(-42.6,13,5,'meds');unit(16,35,3,'meds',true,.79);
   unit(20,32,4,'meds',true);break;
  case 'mast':
   unit(36.5,22,8,'hoist');unit(-18,32,8,'hoist',true);break
 }
}
