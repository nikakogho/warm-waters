// The map of the service galleries: shown on both maps while the player is below the street. Drawn from the passages as they were built
// (u.subsurface.legs), so a new branch appears here by itself. The streets above stay as thin lines to keep one's bearings.
// The network is 1.5 km long, so the folded-out map shows the part he is in: the old town end, the
// branch to the Betlemi pump house, the long gallery, or the clinic.
const FLOOR='#d8c79c',EDGE='#120e0b',CARD='#ffbd51',BLAST='#ff8a6b',BOLT='#7fd0c0',FREE='#96dfb9';
const NAMES={'collector-south':'Lermontov St','collector-north':'Freedom Square','relay-liberty':'Freedom Square · Relay','relay-rustaveli':'Rustaveli Ave','clinic-vera':'Vera','pump-upper':'Sololaki','pump-lower':'Betlemi Road'};
const NEEDS={card:'Pass',blast:'Charge',oneway:'Bolt'};
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const WEST=-1590,EAST=-925,branch=(x,z)=>x>-744&&z>-350;

export function tunnelSheet(ctx){
 const u=ctx.world.uptown,sub=u.subsurface,{legs,relay,clinic,pump,station,line:track,mouths,doors}=sub;
 const ends=l=>[[l.x,l.z],[l.x+l.dx*l.n,l.z+l.dz*l.n]];
 let w=1e9,e=-1e9,n=1e9,s=-1e9;
 for(const l of legs)if(ends(l).every(([x,z])=>x>=EAST&&!(pump&&branch(x,z))))for(const [x,z] of ends(l)){w=Math.min(w,x);e=Math.max(e,x);n=Math.min(n,z);s=Math.max(s,z)}
 const name=m=>NAMES[m.id]||m.district,need=(d,x,z)=>[NEEDS[d.method],d.pos.x+x,d.pos.z+z],ours=q=>q.id.startsWith('clinic-')||q.id.startsWith('vera-breach-'),below=q=>q.id.startsWith('pump-');
 const parts={town:{view:{x:(w+e)/2,z:(n+s)/2,w:e-w+190,h:s-n+44},scale:50,
  labels:[...mouths.filter(m=>!ours(m)&&!below(m)).map(m=>[name(m),m.pos.x+(m.id==='relay-liberty'?-76:54),m.pos.z+3]),...(track?[['Live track',track.x,track.z-17]]:[]),...(station?[['Shelter',station.x-59,station.z-7]]:[]),...(relay?[['Relay No. 6',relay.x-58,relay.z+3]]:[]),...(pump?[['Pump House 300 m',-678,-356]]:[]),
   ...doors.filter(d=>!ours(d)&&!d.id.startsWith('vera-breach-')).map(d=>need(d,d.id.startsWith('breach-')?28:d.method==='blast'?-34:d.id.startsWith('relay')?28:36,d.id.startsWith('breach-')?3:d.method==='blast'?10:3))]}};
 if(clinic){
  const m=mouths.find(ours),r=mouths.find(q=>q.id==='relay-rustaveli');
  parts.line={view:{x:(clinic.x+relay.x)/2,z:(clinic.z-280+relay.z)/2,w:relay.x-clinic.x+400,h:relay.z-(clinic.z-280)+210},scale:200,
   labels:[[name(m),m.pos.x-60,m.pos.z+6],['West Clinic',clinic.x-90,clinic.z+45],['Vera Base',-1622,-2010],[name(r),r.pos.x+110,r.pos.z],['Relay No. 6',relay.x-110,relay.z+30]]};
  parts.clinic={view:{x:clinic.x+16,z:clinic.z-16,w:170,h:168},scale:10,
   labels:[[name(m),m.pos.x+8,m.pos.z+2],['West Clinic',clinic.x,clinic.z+clinic.halfZ+6],['Rustaveli 1.2 km',WEST-46,clinic.z+49],
    ...doors.filter(d=>ours(d)||d.id.startsWith('vera-breach-')).map(d=>need(d,d.id.startsWith('vera-breach-')?-12:d.method==='oneway'?-6:0,d.id.startsWith('vera-breach-')?2:d.method==='oneway'?1:5))]}
 }
 if(pump)parts.pump={view:{x:-614,z:-262,w:318,h:226},scale:16,
  labels:[...mouths.filter(below).map(m=>[name(m),m.pos.x+(m.id==='pump-upper'?0:14),m.pos.z+(m.id==='pump-upper'?16:21)]),['Pump House',pump.x-6,pump.z-20],['Lermontov St',-737,-322],['Freedom Square',-731,-362]]};
 if(track){
  const {x,z}=track;
  parts.track={view:{x,z:z+6,w:205,h:110},scale:10,labels:[
   ['Rustaveli',x-74,z-15],['Liberty',x+74,z-15],['Service gallery',x-32,z-27],
   ['Service gallery',x+71,z+34],['Weigh house',x-33,z+31],['Workshop',x+17,z+31]]}
 }
 const part=()=>{const p=ctx.player?.pos;return p&&track&&track.inside(p.x,p.z)?'track':p&&pump&&branch(p.x,p.z)?'pump':!clinic||!p||p.x>=EAST?'town':p.x<WEST?'clinic':'line'};
 let paths;
 const make=()=>{
  const line=(p,l,a=0,b=l.n)=>{p.moveTo(l.x+l.dx*a,l.z+l.dz*a);p.lineTo(l.x+l.dx*b,l.z+l.dz*b)};
  const all=new Path2D(),steps=new Path2D(),streets=new Path2D(),tints=new Map();
  for(const l of legs){
   line(all,l);if(!tints.has(l.tint))tints.set(l.tint,new Path2D());line(tints.get(l.tint),l);
   if(l.stairs)for(let k=1;k<l.n;k+=1.5){const x=l.x+l.dx*k,z=l.z+l.dz*k;steps.moveTo(x-l.dz*1.7,z-l.dx*1.7);steps.lineTo(x+l.dz*1.7,z+l.dx*1.7)}
  }
  for(const road of u.roads||[])road.forEach(([x,z],i)=>i?streets.lineTo(x,z):streets.moveTo(x,z));
  return {all,steps,streets,tints}
 };
 const under=p=>sub.covers(p.x,p.y,p.z);
 return {
  title:['Service galleries','მიწისქვეშა გალერეა'],lower:true,tunnel:true,base:true,at:[(w+e)/2,(n+s)/2],half:Math.max(e-w,s-n)/2+30,span:42,keys:['step'],
  parts,get part(){return part()},get view(){return parts[part()].view},get labels(){return parts[part()].labels},get scale(){return parts[part()].scale},
  when:under,target:()=>ctx.city?.target?.(),sees:q=>under(q.pos),
  paint(g,x,z,k){
   paths||=make();const {all,steps,streets,tints}=paths,wide=Math.max(4,3.4/k);           // still a line when a kilometre has to fit
   g.save();g.scale(k,k);g.translate(-x,-z);g.lineJoin='round';
   g.lineCap='round';g.strokeStyle='#50463b';g.lineWidth=Math.max(5,1.6/k);g.stroke(streets);
   g.lineCap='square';g.strokeStyle=EDGE;g.lineWidth=wide*1.4;g.stroke(all);
   if(relay){g.fillStyle=EDGE;g.fillRect(relay.x-15.8,relay.z-12.8,31.6,25.6)}
   if(clinic){const {halfX:a,halfZ:b}=clinic;g.fillStyle=EDGE;g.fillRect(clinic.x-a-.8,clinic.z-b-.8,2*a+1.6,2*b+1.6)}
   if(track){
    const {x:a,z:b}=track;
    g.fillStyle=EDGE;g.fillRect(a-72.8,b-7.8,145.6,15.6);g.fillRect(a-60.8,b+7,101.6,19.8);
    for(const bay of track.bays)g.fillRect(a+bay-3.8,b-10.8,7.6,4)
   }
   if(station){g.fillStyle=EDGE;g.fillRect(station.x-13.8,station.z-20.8,27.6,41.6)}
   if(pump){g.fillStyle=EDGE;g.fillRect(pump.x-pump.halfX-.8,pump.z-pump.halfZ-.8,2*pump.halfX+1.6,2*pump.halfZ+1.6)}
   g.strokeStyle=FLOOR;g.lineWidth=wide;g.stroke(all);
   if(relay){g.fillStyle='#b9ab88';g.fillRect(relay.x-15,relay.z-12,30,24);g.fillStyle=FLOOR;g.fillRect(relay.x-15,relay.z-4,30,8);g.fillStyle=EDGE;g.fillRect(relay.x-.55,relay.z-1.8,1.1,3.6)}
   if(clinic){
    const {x:a,z:b,halfX:c,halfZ:d}=clinic;
    g.fillStyle='#b9ab88';g.fillRect(a-c,b-d,2*c,2*d);g.fillStyle=FLOOR;g.fillRect(a-c,b-4,2*c,8);g.fillRect(a-8,b-d,4,d);
    g.fillStyle=EDGE;for(const [p,q,m,n] of clinic.walls)g.fillRect(a+p,b+q,m,n)
   }
   if(track){
    const {x:a,z:b}=track;
    g.fillStyle=FLOOR;g.fillRect(a-72,b-7,144,14);
    for(const bay of track.bays)g.fillRect(a+bay-3,b-10,6,3);
    g.fillStyle='#b9ab88';g.fillRect(a-60,b+7,100,19);
    g.fillStyle=EDGE;
    for(const [p,q,m,n] of track.rooms.walls)g.fillRect(a+p-m/2,b+q-n/2,m,n);
    for(const bay of track.bays)g.fillRect(a+bay-3,b-7.35,4,.7);
    for(const [l,r] of [[-60,-50],[-46,-18],[-14,14],[18,30],[34,40]])g.fillRect(a+l,b+6.7,r-l,.6);
    g.fillStyle='#823b2f';g.fillRect(a-72,b-3,144,6);
    g.fillStyle='#edc77c';for(const c of track.cross)g.fillRect(a+c-3,b-4,6,8);
    g.fillStyle=EDGE;for(const d of [-1,1])g.fillRect(a-72,b+d*.76-.18,144,.36)
   }
   if(station){
    g.fillStyle='#b9ab88';g.fillRect(station.x-13,station.z-20,26,40);
    g.fillStyle=EDGE;for(const [p,q,m,n] of station.walls)g.fillRect(station.x+p,station.z+q,m,n)
   }
   if(pump){
    g.fillStyle='#b9ab88';g.fillRect(pump.x-pump.halfX,pump.z-pump.halfZ,2*pump.halfX,2*pump.halfZ);
    g.fillStyle=EDGE;for(const [p,q,m,n] of pump.walls)g.fillRect(pump.x+p,pump.z+q,m,n)
   }
   g.lineCap='butt';g.lineWidth=1.1;for(const [c,p] of tints){g.strokeStyle=hex(c);g.stroke(p)}
   g.strokeStyle='#574a3a';g.lineWidth=.35;g.stroke(steps);
   g.restore()
  },
  // doors and stairs, upright and at one size on either map
  marks(g,u0,place){
   if(part()!=='line')for(const d of doors){                                              // a kilometre off they would only pile up
    const q=place(d.pos);if(!q)continue;
    const open=ctx.city?.tunnels?.isOpen(d.id),c=open?FREE:d.method==='card'?CARD:d.method==='blast'?BLAST:BOLT;
    g.save();g.translate(...q);g.scale(u0,u0);g.fillStyle=c;g.strokeStyle=EDGE;g.lineWidth=.16;
    g.beginPath();g.rect(-.42,-.12,.84,.62);g.stroke();g.fill();
    g.beginPath();g.arc(open?.24:0,-.12,.26,Math.PI,0);g.lineWidth=.3;g.stroke();g.strokeStyle=c;g.lineWidth=.14;g.stroke();g.restore()
   }
   // the ways out within reach, and past the rim only the nearest one
   const P=ctx.player?.pos,far=m=>(m.pos.x-P.x)**2+(m.pos.z-P.z)**2,near=P&&mouths.reduce((a,b)=>far(b)<far(a)?b:a);
   for(const m of mouths){
    const q=place(m.pos,m===near);if(!q)continue;
    g.save();g.translate(...q);g.scale(u0,u0);g.beginPath();g.moveTo(0,-.55);g.lineTo(.5,.35);g.lineTo(-.5,.35);g.closePath();g.fillStyle='#fff1cf';g.strokeStyle=EDGE;g.lineWidth=.24;g.stroke();g.fill();g.restore()
   }
  }
 }
}
