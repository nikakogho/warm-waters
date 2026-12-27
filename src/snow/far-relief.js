// Everything the player sees of the mountains but never reaches: real heights, joined to the slope he stands on.
//   farRelief(near, box, real) -> far(x,z) in metres. near(x,z): height of the slope's own land, box: how far it reaches, real(x,z): heights of the country around (winter/heights.js)
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(x,a,b)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export function farRelief(near,{x0,x1,z0,z1},real){return(x,z)=>{const out=Math.max(x0-x,x-x1,z0-z,z-z1);if(out<0)return near(x,z)-9;const k=ss(out,0,300);return k<1?(near(cl(x,x0,x1),cl(z,z0,z1))-real(cl(x,x0,x1),cl(z,z0,z1))-2)*(1-k)+real(x,z):real(x,z)}}
