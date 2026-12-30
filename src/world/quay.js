import {L} from './textures.js';

// The joined city extends the Baths grid 80 m north across the Mtkvari.
// Follow the south bank of the measured river ring, keeping the quay steps
// and the projecting house (footprint 679) on a narrow masonry apron.
export function buildQuay(G,B,C,ring,fx){
 const {x0,x1,z0}=fx,start=-46;
 const bank=[];
 for(let x=start;x<=x1;x++){
  let shore=z0;
  for(let i=0;i<ring.length;i++){
   const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];
   if((a>x)===(c>x))continue;
   const z=b+(x-a)*(d-b)/(c-a);
   if(z>shore&&z< -120)shore=z
  }
  const landing=Math.min(1,Math.max(0,(17-Math.abs(x-41))/9));
  const z=Math.max(z0,shore-4.5-5.5*landing*landing*(3-2*landing));
  bank.push([x,G.heightAt(x,z),z])
 }
 const cuts=new Int16Array(x1-start);
 const add=(v,h)=>[v[0],v[1]+h,v[2]];
 for(let i=0;i<cuts.length;i++){
  const a=bank[i],b=bank[i+1],x=a[0];
  // Meet the unmodified integer grid at the first full land cell.
  const z=cuts[i]=Math.ceil(Math.max(a[2],b[2]));
  const l=[x,G.heightAt(x,z),z],r=[x+1,G.heightAt(x+1,z),z];
  const uv=[a,l,r,b].flatMap(p=>[p[0]/3,p[2]/3]);
  B.quad(a,l,r,b,L.pavers,0xddd3c3,{uv});C.quad('stone',a,l,r,b);
  const h=add(a,.77),k=add(b,.77);
  B.quad([x,-17,a[2]],h,k,[x+1,-17,b[2]],L.ashlar,0xd2bca1);
  B.quad(a,b,k,h,L.ashlar,0xd2bca1);
  B.beam(h,k,.43,.18,L.ashlar,0xe7d5bb);
  C.quad('stone',add(a,-.4),add(a,3.6),add(b,3.6),add(b,-.4))
 }
 // Old saves record the untouched heightfield. Keep only the 61-row
 // strip needed to distinguish the former grass from roofs and tunnels.
 const width=x1-start+1,old=new Float32Array(width*61);
 for(let j=0;j<61;j++){
  const k=G.ix(start-x0,j);
  old.set(G.H.subarray(k,k+width),j*width)
 }
 function original(x,z){
  const u=x-start,v=z-z0;
  if(u<0||u>=width-1||v<0||v>=60)return NaN;
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*width+i;
  return a>b?old[k]*(1-a)+old[k+1]*(a-b)+old[k+width+1]*b:
   old[k]*(1-b)+old[k+width]*(b-a)+old[k+width+1]*a
 }
 // Keep procedural dressing below the water where its terrain was removed.
 for(let x=start;x<=x1;x++){
  const i=x-start,to=Math.min(cuts[i-1]??0,cuts[i]??0);
  for(let z=z0;z<to-1;z++)G.H[G.ix(x-x0,z-z0)]=-32
 }
 function blocked(x,z,r=0){
  if(x<start-r||x>=x1||z<z0-r||z> -120+r)return false;
  x=Math.max(x,start);
  const i=Math.floor(x)-start,a=bank[i],b=bank[i+1],s=b[2]-a[2];
  return z<=a[2]+s*(x-a[0])+r*Math.hypot(1,s)
 }
 // Match the apron UVs to the terrain and fade the same paving into
 // the bank. Only colour weights change, after the collision split.
 function pave(p,a,b){
  for(let j=0,k=0;j<p.length;j+=3,k+=4){
   const x=p[j],z=p[j+2];
   if(x<start||x>x1||z> -120)continue;
   const d=z-bank[x-start][2];
   if(d<0||d>2.7)continue;
   const keep=Math.max(0,(d-1.6)/1.1);
   for(let i=0;i<4;i++){a[k+i]*=keep;b[k+i]*=keep}
   a[k+1]+=Math.round(255*(1-keep))
  }
 }
 return {start,cuts,blocked,original,pave,resume(pos){
  const [x,y,z]=pos;
  if(!blocked(x,z,.33)||!(Math.abs(y-original(x,z))<.6))return pos;
  // Old checkpoints saved on grass in the river. Return to the closest
  // clear stretch of the original paved embankment, not the projected house.
  const u=Math.min(115,Math.max(start,Math.round(x)));
  for(let v=cuts[u-start]+3;v<=-90;v++)if(G.roadDist(u,v)<-2&&G.streamDist(u,v)>5&&!G.bldAt(u,v))
   return [u,G.heightAt(u,v)+.05,v];
  return [69,G.heightAt(69,-121)+.05,-121]
 }}
}
