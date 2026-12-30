// Build-time only. Real yards, aprons and access roads replace the scenery
// beneath them. Test complete footprint edges, including long narrow blocks
// with no corner inside, so neighbouring streets keep their own buildings.
function crosses(poly,left,right,back,front){
 let [x,z]=poly.at(-1),inside=false;
 for(const [a,b] of poly){
  if(a>=left&&a<=right&&b>=back&&b<=front)return true;
  if((z>back)!==(b>back)&&x+(a-x)*(back-z)/(b-z)>left)inside=!inside;
  if(Math.max(a,x)>=left&&Math.min(a,x)<=right&&Math.max(b,z)>=back&&Math.min(b,z)<=front){
   if(x===a||z===b)return true;
   const u=(left-x)/(a-x),v=(right-x)/(a-x),s=(back-z)/(b-z),t=(front-z)/(b-z);
   if(Math.max(Math.min(u,v),Math.min(s,t))<=Math.min(Math.max(u,v),Math.max(s,t)))return true;
  }
  x=a;z=b;
 }
 return inside;
}
export function prisonOverlap(sites,ring,zIndex=1){
 if(!sites?.length)return false;
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
 for(const p of ring){
  x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);
  z0=Math.min(z0,p[zIndex]);z1=Math.max(z1,p[zIndex]);
 }
 for(const s of sites){
  if(x0>Math.max(s.x+51,s.approach.x+7)||x1<Math.min(s.x-51,s.approach.x-7)||
     z0>Math.max(s.z+51,s.approach.z+7)||z1<Math.min(s.z-51,s.approach.z-7))continue;
  const poly=ring.map(p=>s.local(p[0],p[zIndex]));
  // Allow projecting eaves, raised parapets and the connector rail.
  if(crosses(poly,-34,34,-34,34)||crosses(poly,-30,10,32,42)||
     crosses(poly,-6,6,40,s.local(s.approach.x,s.approach.z)[1]))return true;
 }
 return false;
}

// Five-metre Old Town DEM triangles continue past the fine street grid.
// Cut only high ground and feather back into the botanical hillside.
export function bathsGrade(site,x,z,y){
 if(!site||z<=175||y<=site.y-.4)return y;
 const d=Math.max(Math.abs(x-site.x),Math.abs(z-site.z));
 if(d>=59)return y;
 const t=Math.max(0,(d-37)/22);
 return site.y-.4+(y-site.y+.4)*t*t*(3-2*t);
}
