import {L,sizeOf} from '../world/textures.js';
import {hash} from '../world/geo.js';

// A forecourt laid over the same sloping ribbon triangles the player stands on.
// Local metres keep the expansion joints aligned, including across batch cells.
export function fortSurfaces(B,t){
 const {id,at}=t,seed=Math.floor(t.x),random=(a,b)=>hash(a,b,seed);
 const amber=0xe6b55d,chalk=0xe1dbc1,tar=0x797571;
 const pt=(x,z,lift)=>[x,at(x,z).y+lift,z];
 function patch(x,z,X,Z,mat,color,lift=.023,ao){
  const u=sizeOf(mat);
  B.quad(pt(x,Z,lift),pt(X,Z,lift),pt(X,z,lift),pt(x,z,lift),mat,color,
   {ao,uv:[x/u,-Z/u,X/u,-Z/u,X/u,-z/u,x/u,-z/u]})
 }
 // Weathered slab bays, gravel shoulders and a dark central vehicle apron.
 // Keep the concrete on the inner side of the wall and off the pavement.
 const xs=[-20,-18,-14,-10,-6,-2,2,6,10,14,18,20],zs=[-8.6,-7,-5,-1,3,7,9.22];
 const light=(x,z)=>{
  const fence=z===-7||z===7&&Math.abs(x)>2||Math.abs(x)===18&&z<7;
  const shade=z===-1&&[6,10].includes(Math.abs(x));
  return (fence?.55:shade?.67:.96)*(.9+.16*random(x,z))
 };
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const x=xs[i-1],X=xs[i],z=zs[j-1],Z=zs[j],m=Math.abs((x+X)/2);
  const shoulder=z< -7||m>18||z===7&&m>0||id==='barracks'&&z< -1&&m>10;
  const lane=m===0&&z>=-1||id==='depot'&&z>=3&&z<7||id==='fuel'&&z>=-1&&m>10;
  const layer=shoulder?L.gravel:lane?L.asphalt:L.concrete;
  const color=shoulder?0xc4b9a8:lane?0xb2afac:random(i,j)>.58?0xc5bcae:0xb0aaa0;
  patch(x,z,X,Z,layer,color,.023,[light(x,Z),light(X,Z),light(X,z),light(x,z)])
 }
 // The kerb is 14 m from the centre of each site, including side streets.
 for(const z of [9.22,11.52])patch(-2,z,2,z+2.3,L.asphalt,0xb5b1a6);
 B.with(1,()=>{
  const strip=(x,z,X,Z,w,col,level=.04,mat=L.concrete)=>{
   const f=w*.5/Math.hypot(X-x,Z-z),a=(Z-z)*f,b=(x-X)*f;
   B.quad(pt(x-a,z-b,level),pt(X-a,Z-b,level),pt(X+a,Z+b,level),pt(x+a,z+b,level),mat,col)
  };
  // Tyres fan out a little after the gate. Lighter scuffs flank the tread.
  for(const side of [-1,1]){
   for(let n=0;n<7;n++){
    const z=13.8-2*n,Z=z-2,x=side*(.95+.018*n*n),X=side*(.95+.018*(n+1)**2);
    strip(x,z,X,Z,.36,0x89837a,.031,L.asphalt);
    strip(x+side*.125,z,X+side*.125,Z,.047,tar,.038,L.asphalt)
   }
   for(let i=0;i<4;i++)strip(1.82*side,1+i*3.1,1.82*side,3.6+i*3.1,.11,amber);
   // Rubbed chevrons at the foot of the two banks of barriers.
   for(let i=0;i<12;i++){
    const x=side*(2.15+1.29*i);
    strip(x,7.36,x+side*.84,8.27,.21,i%4===2?0xb88c48:amber)
   }
   strip(2.12*side,8.47,10*side,8.47,.094,chalk);
   strip(10*side,8.47,17.94*side,8.47,.094,chalk);
  }
  patch(-1.85,9.56,1.85,9.83,L.concrete,chalk,.043);
  // Keep the two switch aprons recognisable even in shadow.
  for(const [x,z] of [[-12,.5],[11,-3]]){
   patch(x-1,z-.8,x+1,z+1.27,L.concrete,0xd4cfc0,.032,[1,1,.56,.56]);
   for(const d of [-1,1])strip(x+d*.94,z-.74,x+d*.94,z+1.2,.08,amber,.044);
   strip(x-.9,z+1.17,x+.9,z+1.17,.08,amber,.044)
  }
  // Ground traces of each site's day job.
  if(id==='fuel'){
   for(const x of [-15,-7,6])for(let i=0;i<16;i++){
    const a=i*Math.PI/8,b=a+.33;
    strip(x+1.93*Math.cos(a),-2.5+1.93*Math.sin(a),x+1.93*Math.cos(b),-2.5+1.93*Math.sin(b),.14,amber)
   }
  }else for(const side of [-1,1]){
   if(id==='prison'){
    // A painted queue from each cage to the vehicle lane.
    for(const z of [3.43,5.37])for(let i=0;i<4;i++){
     const x=2.3+i*2.36;
     strip(side*x,z,side*(x+2.2),z,.10,chalk)
    }
    for(let i=0;i<7;i++){
     const x=side*(2.8+i*1.36);
     strip(x,3.57,x,3.87,.105,amber);
     strip(x,4.93,x,5.23,.105,amber)
    }
   }else if(id==='barracks'){
    for(let i=0;i<6;i++)for(const z of [3.35,4.64]){
     const x=side*(3.4+i*2.17);
     strip(x-.34,z,x+.34,z,.11,chalk);
     strip(x,z,x,z+.48,.11,chalk)
    }
   }else if(id==='radio'){
    for(let i=0;i<14;i++){
     const x=side*(2.46+i*1.06);
     strip(x,3.6,x+side*.65,4.7,.15,amber)
    }
    for(const z of [3.42,4.88])for(const x of [2.25,9.65])strip(x*side,z,(x+7.4)*side,z,.09,chalk)
   }else{
    for(let i=0;i<5;i++){
     const x=(2.35+i*3.4)*side;
     strip(x,3.13,x,6.38,.116,chalk);
     if(i<4)strip(x,6.38,x+3.4*side,6.38,.11,chalk)
    }
   }
  }
 })
}
