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
export function scenicSites(u){
 const sites=u?.bases?.length?(u.prisons||[]).concat(u.bases):u?.prisons;
 return u?.iveria?(sites||[]).concat(u.iveria):sites
}
export function prisonOverlap(sites,ring,zIndex=1){
 if(!sites?.length)return false;
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
 for(const p of ring){
  x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);
  z0=Math.min(z0,p[zIndex]);z1=Math.max(z1,p[zIndex]);
 }
 for(const s of sites){
  const base=s.half===56,r=base?84:51;
  if(x0>Math.max(s.x+r,s.approach.x+10)||x1<Math.min(s.x-r,s.approach.x-10)||
     z0>Math.max(s.z+r,s.approach.z+10)||z1<Math.min(s.z-r,s.approach.z-10))continue;
  const poly=ring.map(p=>s.local(p[0],p[zIndex]));
  // Allow projecting eaves, raised parapets and the connector rail.
  if(s.id==='iveria'){
   const end=s.local(s.approach.x,s.approach.z)[1];
   if(crosses(poly,-27,27,-27,27)||crosses(poly,-23,23,26,36)||crosses(poly,-7,7,35,end))return true;
  }else if(base){
   const end=s.local(s.approach.x,s.approach.z)[1];
   // Baths narrows between two solid street houses before the old wall.
   const road=s.z>164?crosses(poly,-8,8,66,95)||crosses(poly,-5,5,95,105)||
    crosses(poly,-2.8,2.8,105,end):crosses(poly,-8,8,66,end);
   if(crosses(poly,-58,58,-58,58)||crosses(poly,-44,12,56,68)||road)return true;
  }else if(crosses(poly,-34,34,-34,34)||crosses(poly,-30,10,32,42)||
     crosses(poly,-6,6,40,s.local(s.approach.x,s.approach.z)[1]))return true;
 }
 return false;
}

// Five-metre Old Town DEM triangles continue past the fine street grid.
// Cut only high ground and feather back into the botanical hillside.
export function bathsGrade(site,x,z,y){
 if(!site||z<=175||y<=site.y-7)return y;
 // The first five-metre row interpolates from the unchanged seam at
 // z=175, so allow extra depth there to clear the foot of the ladder.
 const [m,n]=site.local(x,z);
 if((Math.abs(m+27)<7&&n>=-21&&n<=27)||(m>=-34&&m<=-7&&n>=13&&n<=27)||
    (Math.abs(m+14)<7&&n>=13&&n<=38))return Math.min(y,site.y-(z<=180?7:4.7));
 if(y<=site.y-.4)return y;
 const d=Math.max(Math.abs(x-site.x),Math.abs(z-site.z));
 if(d>=59)return y;
 const t=Math.max(0,(d-37)/22);
 return site.y-.4+(y-site.y+.4)*t*t*(3-2*t);
}
