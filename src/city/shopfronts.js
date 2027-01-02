// One local atlas for the survey. Signs, striped canvas, chalk boards and
// window displays follow the same streamed cells as the wooden frames.
import * as T from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';

const trades=[
 ['cafe','კაფე','COFFEE HOUSE',0x24534a,['ყავა','ჩაი','ნამცხვარი']],
 ['wine','მარანი','WINE CELLAR',0x732b3c,['საფერავი','ქისი','რქაწითელი']],
 ['bakery','საცხობი','BAKERY',0x945129,['შოთი','ლავაში','ხაჭაპური']],
 ['books','წიგნები','BOOKS',0x254764,['პროზა','პოეზია','ისტორია']],
 ['flowers','ყვავილები','FLOWERS',0x6d4256,['ვარდი','ია','ტიტა']],
 ['tailor','ატელიე','TAILOR',0x485845,['კერვა','ქსოვილი','შეკეთება']]
];
const cream='#f8e3b4',gold='#d8ad61';
function paintAtlas(){
 const c=document.createElement('canvas');
 c.width=c.height=1024;
 const g=c.getContext('2d');
 const fill=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const text=(s,x,y,size,max,col=cream)=>{
  g.fillStyle=col;g.font='bold '+size+'px "Noto Sans Georgian", "Sylfaen", serif';
  g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,max)
 };
 const oval=(x,y,a,b,color,t=0)=>{
  g.beginPath();g.ellipse(x,y,a,b,t,0,Math.PI*2);g.fillStyle=color;g.fill()
 };
 for(const [i,[trade,name,en,tint,items]] of trades.entries()){
  g.save();g.translate(0,i*170);
  const ink='#'+tint.toString(16);
  fill(0,0,1024,170,ink);
  for(const y of [7,81])fill(0,y,600,2,gold);
  for(const x of [48,552]){
   oval(x,45,16,16,gold);oval(x,45,13,13,ink);
   for(let j=0;j<6;j++){
    const a=Math.PI*j/3;
    oval(x+7*Math.cos(a),45+7*Math.sin(a),5,2.4,cream,a)
   }
  }
  text(name,238,43,47,305);text(en,457,47,18,126,gold);
  for(let j=0;j<15;j++){
   const x=j*40;
   if(j%2)fill(x,89,40,81,i%2?cream:'#debd81');
   fill(x,89,2,81,'#0002');fill(x+3,89,2,81,'#fff2');
  }
  for(const y of [95,158])fill(0,y,600,3,ink);
  fill(600,0,150,170,'#794f32');fill(607,7,136,156,gold);
  fill(610,10,130,150,'#243332');
  text(name,675,33,20,116,gold);fill(624,51,102,1,cream);
  items.forEach((s,j)=>text(s,675,69+j*23,16,116));
  text('◆   ◆   ◆',675,141,12,100,gold);
  // A recessed, softly lit display. Geometry carries the sill and frame.
  const light=g.createRadialGradient(885,30,5,885,70,160);
  light.addColorStop(0,'#c49356');light.addColorStop(1,'#221a17');
  fill(750,0,274,170,light);
  for(const y of [76,153]){
   fill(750,y,274,15,'#382219');fill(750,y,274,3,'#ce9456');
   for(let j=0;j<8;j++){
    const x=768+j*33,h=33+((j*29+y)%27);
    const color=['#743731','#354c48','#875626','#425574'][(j+y)%4];
    if(trade==='wine'){
     // Shapely Georgian wine bottles (Saperavi dark emerald, Qvevri amber, Kindzmarauli ruby)
     const topY=y-h-4,neckH=Math.max(12,h*.30),shY=topY+neckH,bodyW=9.2,neckW=3.1;
     const pal=[['#122416','#234227','#7a1a22'],['#341812','#5c291d','#b6722a'],['#1a2117','#2d3b26','#8c242e']][j%3];
     // Soft shelf contact shadow
     oval(x+1,y-1,bodyW+2,3,'rgba(0,0,0,0.42)');
     // Curved Burgundy/Bordeaux silhouette with smooth shoulders
     const bGrad=g.createLinearGradient?g.createLinearGradient(x-bodyW,shY,x+bodyW,shY):null;
     if(bGrad){bGrad.addColorStop(0,'#0c120d');bGrad.addColorStop(.32,pal[1]);bGrad.addColorStop(.68,pal[0]);bGrad.addColorStop(1,'#090d0a')}
     if(g.bezierCurveTo&&g.quadraticCurveTo){
      g.beginPath();
      g.moveTo(x-neckW,topY);g.lineTo(x+neckW,topY);
      g.lineTo(x+neckW,shY-3);
      g.bezierCurveTo(x+neckW+.5,shY+4,x+bodyW,shY+4,x+bodyW,shY+13);
      g.lineTo(x+bodyW,y-2);
      g.quadraticCurveTo(x,y+1,x-bodyW,y-2);
      g.lineTo(x-bodyW,shY+13);
      g.bezierCurveTo(x-bodyW,shY+4,x-neckW-.5,shY+4,x-neckW,shY-3);
      g.closePath();g.fillStyle=bGrad||pal[0];g.fill();
     }else{
      fill(x-neckW,topY,neckW*2,shY-topY,pal[0]);fill(x-bodyW,shY+4,bodyW*2,y-shY-6,pal[0])
     }
     // Foil capsule & cork lip at neck top
     const capCol=j%2?'#8c1f2b':'#c99c42';
     fill(x-neckW-.5,topY,neckW*2+1,7.5,capCol);
     fill(x-neckW-1,topY+1.5,neckW*2+2,1.6,'#e8c474');
     // Warm translucent wine-level glint + curved glass specular reflection
     if(g.quadraticCurveTo&&g.stroke){
      g.beginPath();g.moveTo(x-bodyW+2.2,shY+12);g.quadraticCurveTo(x-bodyW+3.5,shY+5,x-neckW+1,shY-1);
      g.strokeStyle='rgba(255,248,230,0.34)';g.lineWidth=1.7;g.stroke();
     }
     fill(x-bodyW+2.1,shY+13,1.8,Math.max(4,y-shY-17),'rgba(255,248,230,0.22)');
     fill(x+bodyW-3.2,shY+14,1.2,Math.max(4,y-shY-18),'rgba(220,235,215,0.12)');
     // Cream parchment Georgian label with gold trim & crimson crest
     const ly=y-23,lh=15.5,lw=bodyW*1.76;
     fill(x-lw/2,ly,lw,lh,'#efe1c2');
     if(g.strokeRect){g.strokeStyle=gold;g.lineWidth=.9;g.strokeRect(x-lw/2+.5,ly+.5,lw-1,lh-1)}
     oval(x,ly+4.5,3.2,2.2,pal[2]);
     fill(x-lw*.32,ly+9,lw*.64,1.3,'#4a2822');
     fill(x-lw*.24,ly+11.8,lw*.48,1.1,'#7d5b3e')
    }else if(trade==='bakery'){
     oval(x,y-26,11,25,j%2?'#cc8038':'#e8ac51',.35);
     for(let t=0;t<3;t++)oval(x+4-t*2,y-37+t*11,9,2,'#985126',.43)
    }else if(trade==='flowers'){
     fill(x-8,y-22,16,22,color);
     for(let t=-1;t<=1;t++){
      oval(x+5*t,y-25,3,17,'#456020',t*.4);
      oval(x+t*9,y-40+(j+t)%5,8,9,['#d85649','#eff2c7','#eea943'][t+1])
     }
    }else if(trade==='tailor'){
     // Spools on brass racks, with thread wound at varying heights.
     const H=28+((j*17+y)%21);
     fill(x-4,y-H-6,8,8,gold);
     fill(x-11,y-H,22,H,color);
     for(let p=4;p<H;p+=4)fill(x-11,y-p,22,1,'#fff4');
     fill(x-7,y-H,4,H,'#fff3');
     oval(x,y-H,13,3,'#e4bc7e');oval(x,y-3,13,3,'#b38855')
    }else if(trade==='cafe'){
     oval(x+9,y-15,7,8,cream);oval(x+9,y-15,4,5,color);
     oval(x-2,y-16,10,13,cream);oval(x-2,y-24,9,3,'#51311b');
     oval(x,y-4,15,3,cream)
    }else{
     for(let t=0;t<2;t++){
      const X=x-15+t*16,H=h-t*8;
      fill(X,y-H,15,H,t?ink:color);
      for(const d of [5,9,H-7])fill(X+1,y-H+d,13,2,gold);
      fill(X+1,y-H,2,H,'#fff2')
     }
    }
   }
  }
  // Reflect a sliver of sky across the lower shop glass.
  for(const a of [788,801,950]){
   g.beginPath();g.moveTo(a,3);g.lineTo(a+7,3);g.lineTo(a+46,165);g.lineTo(a+39,165);
   g.fillStyle='#f5fbff1a';g.fill()
  }
  for(let t=4;t<170;t+=3)fill(0,t,600,1,'#24180f12');
  g.restore()
 }
 const map=new T.CanvasTexture(c);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map
}

export function shopfronts(u,scene){
 const signs=new Batch({name:'shop-signs-'});
 signs.lod=1;
 const shops=[];
 u.addShopSigns=(stream,lod)=>{
  const map=paintAtlas(),opaque=new T.MeshLambertMaterial({map,side:T.DoubleSide});
  const meshes=signs.build(scene,{opaque},{stream,shadow:false});
  if(!stream)lod.add(meshes)
 };
 function draw(B,w,bays,seed){
  const type=(seed^(seed>>>5))%trades.length,[trade,,,tint]=trades[type];
  const [x,,z]=B.M(0,0,0),[a,,b]=B.M(0,0,1);
  shops.push({x,z,nx:a-x,nz:b-z,seed,trade});
  const quad=(points,X,Y,W,H)=>{
   const l=X/1024,r=(X+W)/1024,t=1-(170*type+Y)/1024,v=t-H/1024;
   signs.quad(...points.map(p=>B.M(...p)),L.paint,0xffffff,{uv:[l,v,r,v,r,t,l,t]})
  };
  const panel=(x,y,z,w,h,...uv)=>quad([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],...uv);
  const bay=w/bays,door=Math.floor(bays/2);
  for(let i=0;i<bays;i++){
   const m=(i+.5)*bay-w/2;
   if(i===door){
    // Preserve Georgian blade signs for the three food trades.
    if(type>=3){
     const X=m-.97;
     B.box(X,2.4,.57,.04,.05,1.1,L.metal,0x433830);
     for(const s of [-1,1])quad([[X+.02*s,1.74,.74+.31*s],[X+.02*s,1.74,.74-.31*s],
      [X+.02*s,2.4,.74-.31*s],[X+.02*s,2.4,.74+.31*s]],602,2,146,166)
    }
   }else if((seed+i*3)%7!==0){
    // Keep some glazing free on a long run of windows. Short shops
    // always show their stock, even if an adjoining shutter is down.
    if(bays<=4||i===door-1||(seed+i)%3!==0){
     const flip=i%2===0;
     panel(m,.39,.105,bay-.42,1.15,flip?1020:754,4,flip?-266:266,161);
    }
    B.box(m,1.52,.104,bay-.38,.066,.083,L.woodTrim,tint,{skip:'bks'});
    B.box(m,.35,.109,.07,2.1,.079,L.woodTrim,tint,{skip:'bkt'});
    if(i===door-1)
     panel(m+(bay-.6)*.31,.84,.171,.49,.63,602,2,146,166);
   }
  }
  // Continuous awning runs. Give the entry a lettered valance, keep
  // adjacent bays quieter so a long block doesn't repeat the shop name.
  for(let i=0;i<bays;i+=2){
   const l=i*bay-w/2+.09,r=Math.min(w/2,(i+2)*bay-w/2)-.09;
   const depth=1.19;
   quad([[l,2.72,depth],[r,2.72,depth],[r,3.03,.04],[l,3.03,.04]],4,91,592,75);
   if(i<=door&&door<i+2)panel((l+r)/2,2.22,depth,r-l,.51,4,3,592,84);
   else panel((l+r)/2,2.47,depth,r-l,.255,4,91,592,75);
   B.box((l+r)/2,2.699,depth,r-l,.035,.042,L.woodTrim,tint,{skip:'bks'});
   for(const X of [l,r]){
    B.kind='cutout';
    B.tri([X,2.72,.04],[X,2.72,depth],[X,3.03,.04],L.cloth,tint);
    B.kind='opaque'
   }
  }
  return {type,tint}
 }
 return {draw,shops}
}
