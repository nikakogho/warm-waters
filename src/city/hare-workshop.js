import * as T from 'three';
import {harePrint} from './two-hares-art.js';

// Folding miniatures at the outer corners of the carver's existing workbench.
// Each keeps the corresponding lobby print, plus his ink mark and edition.
function proof(solo){
 const card=harePrint(solo),a=card.material.map?.image.getContext('2d');
 card.name=solo?'Star Catcher · artist proof':'Together · artist proof';
 if(a){
  a.save();a.setTransform(1,0,0,1,0,0);
  a.fillStyle='#ffcf73';a.font='italic 21px Georgia';a.textAlign='left';a.textBaseline='alphabetic';
  a.fillText(solo?'II':'I',25,198);
  a.translate(250,175);a.rotate(-.12);
  a.strokeStyle='#ffbd65';a.lineWidth=3;a.lineCap='round';
  a.beginPath();a.moveTo(5,19);a.lineTo(12,-7);a.lineTo(16,12);a.lineTo(31,-12);
  a.quadraticCurveTo(15,35,38,4);a.bezierCurveTo(19,34,63,3,51,2);
  a.bezierCurveTo(32,6,43,24,68,8);a.moveTo(1,23);a.lineTo(66,17);a.stroke();
  a.restore()
 }
 // The back of the folded card uses the navy swatch in its own print.
 const p=[-.22,0,.047,.22,0,.047,.22,.347,-.04,-.22,.347,-.04,
  -.22,.347,-.04,.22,.347,-.04,.22,0,-.13,-.22,0,-.13];
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,.08,.7,.08,.7,.08,.7,.08,.7],2));
 geo.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);geo.computeVertexNormals();
 card.geometry.dispose();card.geometry=geo;
 card.position.x=solo?.684:-.684;
 return card
}

export function hareWorkshop(g){
 const home=g.world?.uptown?.northHomes?.find(h=>h.plan.id===30667);
 if(!home||!g.scene||g.simOnly)return ()=>{};
 const [x,z]=home.at(17.82,4.3),[a,b]=home.at(16.82,4.3);
 const y=home.floor+.801;
 let group,mask=0;
 return (here,f)=>{
  const pos=g.player.pos,keys=(f.pair?1:0)|(f.solo?2:0);
  if(!keys&&!mask)return;
  const wanted=here&&keys&&pos&&(pos.x-x)**2+(pos.z-z)**2+(pos.y-y)**2<(mask?22:15)**2?keys:0;
  if(wanted===mask)return;
  if(group){
   group.removeFromParent();
   for(const c of group.children){c.geometry.dispose();c.material.map?.dispose();c.material.dispose()}
   group=null
  }
  mask=wanted;
  if(!mask)return;
  group=new T.Group();group.name='Two Hares workshop';
  group.position.set(x,y,z);group.rotation.y=Math.atan2(a-x,b-z);
  if(mask&1)group.add(proof(false));
  if(mask&2)group.add(proof(true));
  g.scene.add(group)
 }
}
