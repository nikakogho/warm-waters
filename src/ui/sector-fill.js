// Campaign coverage, in metres. Interior seams follow districtAt. The outer
// silhouette groups street blocks and does not promise access to every parcel.
const old={baths:[[-205,-180],[120,-180],[120,165],[-205,165]]};
export const compactAreas={...old,
 stairs:[[-497,-180],[-205,-180],[-205,165],[-497,165]],
 liberty:[[-408,-310],[-135,-310],[-135,-180],[-408,-180]],
 rustaveli:[[-408,-460],[-135,-460],[-135,-310],[-408,-310]],
 vera:[[-408,-575],[-135,-575],[-135,-460],[-408,-460]],
 mast:[[-497,-575],[-408,-575],[-408,-180],[-497,-180]]
};
export const surveyAreas={...old,
 stairs:[[-1050,-390],[-440,-390],[-310,-250],[-260,-180],[-205,-180],[-205,165],[-497,165],[-497,-180],[-690,-203],[-963,-220],[-1050,-275]],
 liberty:[[-1050,-755],[-645,-755],[-470,-535],[-440,-390],[-1050,-390]],
 // The Besiki extension meets Kirile Ukleba at the -940 m hill boundary.
 rustaveli:[[-1810,-1710],[-1380,-1710],[-1140,-1470],[-972,-1300],[-745,-900],[-645,-755],[-1050,-755],[-1050,-940],[-1450,-940],[-1400,-1060],[-1360,-1170],[-1640,-1405]],
 vera:[[-2080,-2240],[-1980,-2320],[-1670,-2280],[-1610,-2090],[-1460,-1900],[-1380,-1710],[-1810,-1710],[-2070,-1990]],
 mast:[[-1050,-940],[-1050,-275],[-1240,-384],[-1380,-532],[-1625,-605],[-1760,-825],[-1560,-940]]
};
const ink={occupied:'#ed403c',contested:'#ffb128',liberated:'#1acf9f'};
export function territoryPaint(survey,park){
 const paths=Object.entries(survey?surveyAreas:compactAreas).map(([id,points])=>{
  const path=new Path2D();
  for(const p of points)path.lineTo(...p);
  path.closePath();
  if(id==='mast'&&park)path.addPath(park);
  return {id,path}
 });
 return (g,report,view,k,u,detail)=>{
  g.save();g.scale(k,k);g.translate(-view.x,-view.z);
  g.lineJoin='round';
  const selected=report.rows[report.index]?.id;
  const paint=({id,path})=>{
   const row=report.rows.find(r=>r.id===id);
   if(!row)return;
   const active=selected===id;
   g.fillStyle=ink[row.state];
   g.globalAlpha=detail?.16:active?.57:selected?.39:.32;
   g.fill(path);
   g.globalAlpha=active?1:.83;
   g.lineWidth=(active?.18:.07)*u/k;
   g.strokeStyle=active?'#fff5d2':row.color;
   g.stroke(path)
  };
  for(const q of paths)if(q.id!==selected)paint(q);
  if(selected)paint(paths.find(q=>q.id===selected));
  g.restore()
 }
}
