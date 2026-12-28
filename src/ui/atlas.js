// Shared geographic paper for the full-scale route and both reference views.
// For projection, see tools/geo/atlas.py. Keep the game off the network.
let paper;
const width=3900,height=3400;
export const landmarks=[
 // Landmark, latitude, longitude, label side, offset in metres.
 ['Vera Park',41.70851,44.78817,-1,-75],
 ['Rustaveli Metro',41.70361,44.79000,-1,30],
 ['Opera',41.70113,44.79629,1,-80],
 ['Parliament',41.696765,44.798026,-1,35],
 ['Funicular',41.6953748,44.7916466,-1,76],
 ['Freedom Square',41.69340,44.8014611,-1,-75],
 ['Bridge of Peace',41.69296,44.80805,1,25],
 ['Sameba',41.69755,44.81652,-1,-52],
 ['TV Tower',41.69582,44.78496,-1,-160],
 ['Kartlis Deda',41.68802,44.80466,-1,90],
 ['Sulfur baths',41.68815,44.81085,1,100]
];
export function atlasPoint(lat,lon){
 return [3000+(lon-44.81085)*111320*Math.cos(41.68815*Math.PI/180),2800-(lat-41.68815)*110950]
}
export function atlasImage(){
 if(!paper){
  paper=new Image();
  paper.src=new URL('./tbilisi-atlas.png',import.meta.url).href
 }
 return paper
}
// The metre frame is shared with the road survey. Use the same bitmap for
// every scale. A full-size 2.5 px/m texture here would exceed 300 MiB.
export function drawAtlas(g,w,h,zoom=-1){
 atlasImage();
 g.save();
 g.fillStyle='#282a26';g.fillRect(0,0,w,h);
 const scale=Math.min(w/width,h/height);
 g.translate((w-width*scale)/2,(h-height*scale)/2);
 g.scale(scale,scale);
 if(!paper.naturalWidth){
  g.fillStyle='#fff5d8';g.font='bold 80px sans-serif';g.textAlign='center';
  g.fillText(paper.complete?'Reference unavailable':'Opening atlas…',1950,1700);g.restore();return false
 }
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 const place=landmarks[zoom];
 if(place){
  const [x,y]=atlasPoint(place[1],place[2]);
  g.save();g.beginPath();g.rect(0,0,width,3190);g.clip();
  const k=2.25;
  const shift=(size,v)=>Math.min(0,Math.max(size*(1-k),size/2-v*k));
  g.translate(shift(width,x),shift(3190,y));g.scale(k,k);
  g.drawImage(paper,0,0,width,height);
  g.beginPath();g.arc(x,y,41,0,Math.PI*2);g.strokeStyle='#fff1c6';g.lineWidth=9;g.stroke();
  g.beginPath();g.arc(x,y,24,0,Math.PI*2);g.fillStyle='#a13b20';g.fill();
  g.restore()
 }else g.drawImage(paper,0,0,width,height);
 const ink='#292820',pale='#fff2d0',ruby='#963829';
 g.lineJoin='round';g.lineCap='round';g.textBaseline='middle';
 function lettering(title,x,y,px,fill=ink,stroke=pale,rotation=0,align='center'){
  g.save();g.translate(x,y);g.rotate(rotation);g.font='700 '+px+'px "Noto Sans", sans-serif';g.textAlign=align;
  g.strokeStyle=stroke;g.lineWidth=px*.24;g.strokeText(title,0,0);
  g.fillStyle=fill;g.fillText(title,0,0);g.restore()
 }
 function line(x,y,u,v,stroke,size){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=stroke;g.lineWidth=size;g.stroke()
 }
 if(!place){
 lettering('MTATSMINDA',810,1480,81,'#5b513a');
 lettering('SOLOLAKI',1900,2535,72,'#5b513a');
 lettering('CHUGHURETI',2225,500,74,'#5b513a');
 lettering('AVLABARI',3370,2010,74,'#5b513a');
 lettering('Mtkvari',2080,1125,77,'#275a6a','#e6eee1',.34);
 lettering('Rustaveli Ave',1990,1640,66,ruby,pale,.91);
 for(const [label,lat,lon,side,dy] of landmarks){
  const [x,y]=atlasPoint(lat,lon),dx=side*90;
  line(x,y,x+dx,y+dy,pale,20);line(x,y,x+dx,y+dy,ink,9);
  g.beginPath();g.arc(x,y,32,0,Math.PI*2);g.fillStyle=ruby;g.fill();g.strokeStyle=pale;g.lineWidth=12;g.stroke();
  lettering(label,x+dx+side*25,y+dy,76,ink,pale,0,side<0?'right':'left')
 }
 }
 // Magnetic north is irrelevant here. The arrow indicates geographic north.
 g.fillStyle='#26261feb';g.fillRect(3580,65,250,355);
 lettering('N',3705,149,80,pale,ink);
 g.beginPath();g.moveTo(3705,202);g.lineTo(3782,365);g.lineTo(3705,316);g.lineTo(3628,365);g.closePath();g.fillStyle=pale;g.fill();
 g.fillStyle='#26261ff2';g.fillRect(0,3190,width,210);
 const bar=place?450:500;
 g.fillStyle=pale;g.fillRect(100,3280,bar,27);g.fillRect(100,3240,11,65);g.fillRect(89+bar,3240,11,65);
 lettering(place?'200 m':'500 m',665,3290,72,pale,ink,0,'left');
 lettering('© OpenStreetMap contributors  ·  Terrain by Mapzen',3800,3290,61,pale,ink,0,'right');
 g.restore();return true
}
