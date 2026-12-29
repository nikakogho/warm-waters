import {along} from './survey-sites.js';

// Besiki's courtyard is pedestrian-only. The driving route stays on the
// surveyed graph and reconverges with it at the head of Kirile Ukleba.
export function printDesk(u){
 const lane=u?.survey&&u.lanes?.find(l=>l.label==='Kirile Ukleba');
 if(!lane||!u.courtyards?.some(c=>c.id==='besiki'))return null;
 function kerb(line,m,offset){
  const [x,z]=along(line,m,offset),[a,b]=along(line,m);
  return {x,z,yaw:Math.atan2(a-x,b-z)}
 }
 const drop=(m,side,verb)=>({...kerb(lane.points,m,side),kind:'papers',verb});
 // Beyond the plane tree and the end of the paired walk, 7 m before the court.
 return {...kerb(u.roads[0],1488,-12.65),district:'besiki',label:'Besiki',jobs:[{
  id:'edition',title:'Second edition',cash:65,xp:140,seconds:0,district:'rustaveli',
  brief:'Deliver both bundles. Extra ₾60 for speed, or go on foot through the blue-rug yard without firing.',
  stages:[drop(181,7,'Leave papers on Kirile Ukleba'),drop(376,-7,'Supply the hill road')]
 }]}
}

export function printRun(g,save){
 const court=g.world.uptown.courtyards.find(c=>c.id==='besiki');
 const middle=court.at((court.start+court.end)/2);
 const p=g.player,limit=g.city.press?.liberated?95:70;
 let left=save?Number.isFinite(save.left)?Math.max(0,Math.min(95,save.left)):0:limit;
 let quiet=save?save.quiet===true:true,passed=save?.court===true;
 const bonus=()=>left>0||quiet&&passed;
 function update(dt){
  const before=left;
  left=Math.max(0,left-dt);
  if(p.mode==='drive'||g.vehicles?.mine||g.metro?.active)quiet=false;
  if(quiet&&!passed&&p.mode==='walk'&&p.grounded){
   if(Math.abs(p.pos.y-middle.y)<2.5&&p.pos.distanceToSquared(middle)<4**2){
    passed=true;
    g.ui.toast('Blue rug · Stay on foot and hold your fire for the bonus','good')
   }
  }
  if(before>0&&!left&&!(quiet&&passed))g.ui.toast('Express bonus expired · Finish delivering the papers','warn')
 }
 function pay(){
  return bonus()?{cash:125,xp:220}:{cash:65,xp:140}
 }
 function delivered(){
  const label=bonus()&&g.city.caches?.markSupply?.();
  const favour=!g.city.printer?.spent&&!g.city.territories?.liberated('rustaveli');
  const news=!bonus()?'Both streets have their copies.':passed&&quiet?'The yard stayed quiet.':'You made the early edition.';
  g.ui.subtitle('Mariam',news+(label?' Cache marked · '+label+'.':'')+
   (favour?' I owe you one. Meet me by the blue rug on Besiki. Holster first.':''),7)
 }
 return {update,pay,delivered,get needsPassage(){return quiet&&!passed},get quiet(){return quiet},shot(){quiet=false},
  brief:(limit>70?'Free press · 25 extra seconds. ':'Two drops. ')+'Drive it in '+limit+' seconds, or take the blue-rug yard on foot without firing. M then R shows both routes.',
  status:()=>quiet&&passed?'Quiet · On foot':left>0?'Express '+Math.ceil(left)+' s':quiet?'Blue rug · On foot':'Standard pay',
  snapshot:()=>({left,quiet,court:passed})
 }
}
