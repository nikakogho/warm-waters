import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CAR} from '../vehicles/tune.js';
import {along} from './survey-sites.js';
import {parcelModel} from './parcel-model.js';

// Tie a strip matching the yellow case around the top tailboard.
// The drivable truck faces -Z. Its four rear slats are centred at z=2.506.
function ribbon(material){
 const parts=[];
 function strip(x,y,z,w,h,d,angle,tint){
  const part=new T.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z);
  const c=new T.Color(tint),rgb=new Float32Array(part.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  part.setAttribute('color',new T.BufferAttribute(rgb,3));
  parts.push(part)
 }
 strip(0,0,0,.061,.103,.063,0,0xffc71c);
 strip(.03,-.145,.042,.049,.289,.012,.23,0xffbf23);
 strip(-.046,-.103,.053,.047,.21,.012,-.44,0xffd549);
 strip(0,-.017,.047,.071,.053,.042,.19,0xc9890c);
 const mark=new T.Mesh(mergeGeometries(parts),material);
 mark.position.set(-.715,1.322-CAR.ride,2.506);
 mark.name='Courier tie';
 return mark
}

export function smugglingProp(g,van){
 const u=g.world?.uptown,body=van?.view?.body;
 if(!u?.survey||!body?.material||!g.scene)return {show(){}};
 let state='hidden',kerb,mark;
 function show(next){
  if(next===state)return;
  state=next;
  if(next==='ready'){
   if(!kerb){
    const [x,z]=along(u.roads[0],1371.6,-10.65),[a,b]=along(u.roads[0],1371.6);
    kerb=new T.Group();
    kerb.name='Courier battery';
    kerb.position.set(x,u.ground(x,z),z);
    kerb.rotation.y=Math.atan2(a-x,b-z);
    // Keep the base flush to the gently banked pavement.
    const normal=new T.Vector3(u.ground(x-.2,z)-u.ground(x+.2,z),.4,u.ground(x,z-.2)-u.ground(x,z+.2)).normalize();
    kerb.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),normal));
    parcelModel({scene:kerb},{mesh:body}).show('ground',new T.Vector3())
   }
   g.scene.add(kerb)
  }else kerb?.removeFromParent();
  if(next==='ready'||next==='loaded'){
   mark??=ribbon(body.material);
   if(!mark.parent)body.add(mark)
  }else mark?.removeFromParent()
 }
 return {show}
}
