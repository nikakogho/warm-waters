// Public landmarks at walkable forks below Narikala. No route lines,
// tactical information, street-index pins or minimap markers.
export const descents=[
 ['Gate · Wall stairs',-100.5,33.5],
 ['Mosque lanes',-95.5,58.5],
 ['Gorge',-138.5,93.5]
];
export function choosingDescent(g){
 return g.mission?.id==='baths'&&(g.story?.phase==='scout'||g.story?.phase==='descend')
}

// All boxes use the large chart's centred screen coordinates. Give existing
// symbols priority, including the player and any selected destination.
export function drawDescents(g,view,k,u,w,h,occupied){
 if(k*235<18*u)return;
 g.save();
 g.textAlign='center';g.textBaseline='middle';
 g.strokeStyle='#151e20ed';g.lineWidth=.25*u;g.fillStyle='#e4ead9';
 for(const [name,x,z] of descents){
  const cx=(x-view.x)*k,cy=(z-view.z)*k,width=g.measureText(name).width;
  if(Math.abs(cx)>w/2-u||Math.abs(cy)>h/2-u)continue;
  for(const side of name==='Gorge'?[-1]:[1,-1]){
   const tx=cx+side*(width/2+.45*u);
   if(Math.abs(tx)+width/2+u>w/2)continue;
   const mid=(cx+tx+side*width/2)/2,half=width/2+.45*u;
   if(occupied.some(([px,py,rx=u,ry=u])=>Math.abs(py-cy)<ry+.61*u&&Math.abs(px-mid)<rx+half))continue;
   g.beginPath();g.arc(cx,cy,.115*u,0,Math.PI*2);g.stroke();g.fill();
   g.strokeText(name,tx,cy);g.fillText(name,tx,cy);
   occupied.push([mid,cy,half,.61*u]);break
  }
 }
 g.restore()
}
