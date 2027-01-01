// Open addresses in the signed city grid, by footprint ID. Doors are [face,bay],
// clockwise round the original polygon in world x,z, from the outside left.
// Authored clear aisles connect two streets or a lane and a courtyard.
import {inside} from './geo.js';
import {L} from './textures.js';

const R=Math.PI/2;
const addresses={
 abanotubani:{
  607:{name:'Tea room',doors:[[0,1],[3,0]],col:0xc9d8c4,place(K){
   K.meal(66.2,33.5,1.12);K.shelf(66.8,30.6,-.45);K.plant(68,36.4);
  }},
  610:{name:'Banquet hall',doors:[[0,4],[2,1]],col:0xe5ceac,place(K){
   for(let row=0;row<3;row++)for(let j=0;j<2;j++){
    const x=51+row*1.7+j*2.4,z=-12.2-row*3+j*1.3;
    K.meal(x,z,-.5);
   }
   K.rug(59.6,-13.9,-.5,2.2,10);K.stove(49.1,-11.4,1.1,K.height);
   K.bench(56,-21.8,-.5);K.bench(59,-20.2,-.5);K.shelf(55.1,-22.7,-.5);
   K.plant(58.8,-5.3);K.plant(64.8,-16.4);
  }},
  627:{name:'Seamstress',doors:[[3,2],[1,0]],col:0xc5d8cf,place(K){
   K.meal(-23.8,21.3,.12);K.shelf(-20.6,19.2,-R);K.bed(-21,21.8,-.08);
   K.cupboard(-23.2,18.8,.05);K.plant(-28.5,19.4);K.basket(-25.9,23.9);
  }},
  632:{name:'Boarding house',doors:[[0,2],[1,0]],col:0xd7c3ae,place(K){
   K.meal(-21.4,56.6,0);K.meal(-19.3,56.6,0);
   for(let j=0;j<4;j++)K.bed(-23.6+j*1.75,51.4+j*.15,-.08);
   K.stove(-17.2,54.1,-R,K.height);K.cupboard(-15.7,58,-R);
   K.rug(-22,53.8,0,5.6,1.3);K.bench(-19,60.3,Math.PI);K.basket(-23.1,59.8);
  }},
  649:{name:'Bookseller',doors:[[3,1],[0,0]],col:0xd4d4bb,place(K){
   K.meal(-51,-28.4,0);K.rug(-51,-24.6,0,1.7,3.5);
   for(let j=0;j<5;j++)K.shelf(-48.9,-22-j*1.6,-R);
   K.bench(-52.9,-23,R);K.plant(-52.7,-21.4);
  }}
 },
 sololaki:{
  1192:{name:'Night kitchen',doors:[[1,1],[2,0]],col:0xbed1c8,place(K){
   K.meal(-365.5,-54.7,-.13);K.meal(-362.8,-54.3,-.13);
   K.stove(-371.7,-56.1,R,K.height);K.cupboard(-371.9,-54,R);
   K.shelf(-369,-56.25,-.13);K.plant(-360,-54.7);
  }},
  1199:{name:'Watchmaker',doors:[[3,1]],col:0xd4c7b0,place(K){
   K.meal(-393.4,-57.4,.11);K.cupboard(-396,-59.35,.11);
   K.shelf(-393.8,-59.5,.11);K.bench(-394,-55.1,3.24);K.basket(-396.8,-58.5);
  }},
  1221:{name:'Reading room',doors:[[1,4],[0,2]],col:0xc7d7d4,place(K){
   for(let j=0;j<9;j++)K.shelf(-473+j*1.8,-85.3+j*.13,-.07);
   for(let j=0;j<4;j++)K.meal(-472+j*3.8,-82.2+j*.26,-.07);
   K.rug(-467,-79.5,-.07,10,1.5);K.bench(-458,-80,-R);
   K.bench(-460,-77.6,3.07);K.plant(-474.5,-84.8);K.plant(-456.9,-83);
  }},
  1247:{name:'Dormitory',doors:[[1,1],[2,0]],col:0xd1c3ae,place(K){
   for(let i=0;i<5;i++)K.bed(-315.8+i*2,-69.7,.04);
   K.rug(-311.5,-67,.04,7,1.5);K.meal(-310,-65,0);
   K.cupboard(-316.5,-66,R);K.stove(-316.6,-63.2,R,K.height);
   K.shelf(-306.9,-67,-R);K.basket(-308.3,-69);
  }},
  1253:{name:'Wine shop',doors:[[1,2]],col:0xf1d8ac,place(K){
   K.meal(-295.3,-94.4,0);K.bench(-297.6,-94.5,R);
   for(let j=0;j<4;j++)K.barrel(-288.9+j*1.24,-95.1);
   K.shelf(-291.2,-95.8,-.07);K.plant(-285.3,-93);
  }}
 }
};

export function home(G,b,polygon){
 const plan=addresses[G.MAP?.id]?.[b.id]??(G.MAP?.city&&addresses.sololaki[b.id]);
 if(!plan)return;
 // The city rises sharply on the uphill side. A suspended floor must
 // clear the terrain grid throughout the room, including its centre.
 let y=-Infinity;
 for(const [x,z] of polygon)y=Math.max(y,G.heightAt(x,z));
 for(let x=Math.floor(b.c[0]-b.r);x<=b.c[0]+b.r;x++)
  for(let z=Math.floor(b.c[1]-b.r);z<=b.c[1]+b.r;z++)
   if(inside(polygon,x,z))y=Math.max(y,G.heightAt(x,z));
 return fitHome(G,b.id,plan,y+.14)
}
// Doors, furniture and the save ids of one open house. floor: the height one stands on inside.
export function fitHome(G,id,plan,floor){
 const key='house-'+id,items=G.homeItems??=[];
 let n=0;
 const add=(kind,pos,yaw=0,s=1,on)=>{const id=key+'-'+kind+'-'+n++;items.push({id,kind,pos,yaw,s,on});return id};
 const record={id,name:plan.name,expected:plan.doors.length,doors:[]};(G.homes??=[]).push(record);
 return {...plan,floor,
  entrance(B,F,c,w,ref,ry,i){
   const id=key+'-door-'+i, pos=F(c,ref+.01,-.15);
   items.push({id,kind:'door',pos,yaw:ry,side:-1,w:w-.04,h:2.38});
   record.doors.push(id);
   // A deep green casing and warm porch lamp are the street-level cue.
   const trim=(u,h,d,width,height,depth,colour,layer=L.woodTrim,em=0)=>{
    const [x,y,z]=F(c+u,ref+h,d);
    B.box(x,y,z,width,height,depth,layer,colour,{ry,skip:'',em});
   };
   for(const side of [-1,1]){
    trim(side*(w/2+.07),0,.065,.14,2.45,.16,0x316961);
    trim(side*(w/2+.07),.1,.16,.18,.25,.05,0xa7bea5);
    trim(side*(w/2+.07),2.25,.16,.18,.15,.05,0xa7bea5);
   }
   trim(0,2.4,.095,w+.42,.13,.24,0x316961);
   trim(0,2.53,.18,w+.58,.055,.43,0x92aa94);
   trim(0,2.22,.235,.23,.16,.12,0xffc782,L.cloth,1.4);
   for(const h of [2.19,2.38])trim(0,h,.23,.29,.03,.17,0x33302b,L.metal);
  },
  put(K,top){
   const y=K.y;
   plan.place({...K,height:top-y,add,
    basket:(x,z)=>K.put('wicker_basket_01',x,y,z,1,1.15),
    plant:(x,z)=>K.put('potted_plant_02',x,y,z,.5,.92),
    barrel:(x,z)=>K.put('wine_barrel_01',x,y,z,.5,1),
    bench:(x,z,r)=>add('bench',[x,y,z],r),
    meal(x,z,r){
     const table=add('table',[x,y,z],r,.76);
     K.rug(x,z,r,2.32,2.18);
     for(const [kind,u,v] of [['cup',.4,.16],['bottle',-.45,-.18],['plate',.28,-.16],['cup',-.17,.23],['chair',.2,.84],['chair',-.27,-.85]]){
      const seat=kind==='chair',h=seat?y:y+.73;
      add(kind,[x+Math.cos(r)*u+Math.sin(r)*v,h,z-Math.sin(r)*u+Math.cos(r)*v],r+(seat&&v>0?Math.PI:0),1,seat?undefined:table);
     }
     K.lamp(x,z,top,items);items.at(-1).id=key+'-lamp-'+n++;
    }
   });
  }
 };
}
