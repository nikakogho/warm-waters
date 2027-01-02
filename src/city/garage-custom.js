// Giorgi's Garage vehicle customization: 6 Tbilisi live respray finishes (preserving chrome/glass/trim via ScanPaint)
// plus bolted 3D welded steel ramming bullbar & side armour rails (+45% hull/crash resilience & ramming force).
import * as THREE from 'three';

export const RESPRAYS=[
 {id:'burgundy',name:'Saperavi Burgundy',hex:0x6b1d28},
 {id:'caspian',name:'Caspian Blue',hex:0x284b68},
 {id:'ivory',name:'Tbilisi Ivory',hex:0xd9d0bd},
 {id:'pine',name:'Borjomi Pine',hex:0x2b4a38},
 {id:'ochre',name:'Kakheti Gold',hex:0xb68432},
 {id:'charcoal',name:'Matte Charcoal',hex:0x2b2e33}
];

export function nextFinish(curId){
 const idx=RESPRAYS.findIndex(r=>r.id===curId);
 return RESPRAYS[(idx+1)%RESPRAYS.length]
}

// Live vertex-color repaint on ScanPaint meshes (roughness.r masks body panels cleanly while keeping chrome/glass/trim).
export function applyRespray(car,finishId){
 const spec=RESPRAYS.find(r=>r.id===finishId);
 if(!car||!spec)return false;
 const col=new THREE.Color(spec.hex);
 const root=car.view?.root;
 let touched=0;
 if(root){
  root.traverse(m=>{
   if(!m.isMesh||!m.geometry)return;
   if(m.name==='garage-bullbar'||m.parent?.name==='garage-bullbar')return;
   const matName=String(m.material?.name||'');
   const isScan=matName==='scan paint'||m.material?.customProgramCacheKey?.()==='scan-paint';
   if(isScan&&m.geometry.attributes?.color){
    const attr=m.geometry.attributes.color;
    // Clone shared attribute so repainting one vehicle never mutates another car using the same geometry.
    const arr=new Float32Array(attr.count*3);
    for(let i=0;i<attr.count;i++)col.toArray(arr,i*3);
    m.geometry.setAttribute('color',new THREE.BufferAttribute(arr,3));
    touched++
   }
  });
  // Procedural fallback (e.g. green/sand scouts without ScanPaint): tint painted body group cleanly.
  if(!touched&&root.children?.length){
   for(const ch of root.children){
    if(ch.isMesh&&ch.material&&!ch.material.transparent&&ch.name!=='garage-bullbar'){
     if(!ch.userData._customMat){ch.material=ch.material.clone();ch.userData._customMat=true}
     if(ch.material.color){ch.material.color.copy(col);touched++;break}
    }
   }
  }
 }
 car.custom={...(car.custom||{}),color:spec.id};
 return true
}

// Bolts a visible 3D welded gunmetal steel push-bar & side rocker armour rails sized to car.body.kit.extents.
export function applyBullbar(car,on=true){
 if(!car?.view?.root||car.body?.kit?.bike)return false;
 const root=car.view.root;
 let grp=root.getObjectByName('garage-bullbar');
 if(!on){
  if(grp)grp.visible=false;
  if(car.custom)car.custom.bullbar=false;
  return true
 }
 if(!grp){
  const [ex,ez]=car.body.kit?.extents||[.88,1.92];
  const zFront=-(ez+.14),w=ex*.88,yMid=.02;
  grp=new THREE.Group();
  grp.name='garage-bullbar';
  const steel=new THREE.MeshStandardMaterial({color:0x2a2e32,roughness:.52,metalness:.68});
  const accent=new THREE.MeshStandardMaterial({color:0xc9963b,roughness:.45,metalness:.4});
  const add=(geo,mat,x,y,z,rx=0,rz=0)=>{
   const m=new THREE.Mesh(geo,mat);
   m.position.set(x,y,z);m.rotation.set(rx,0,rz);
   m.castShadow=true;m.receiveShadow=true;
   grp.add(m);return m
  };
  // Heavy horizontal twin push-bars across the nose
  add(new THREE.CylinderGeometry(.042,.042,w*2.02,10),steel,0,yMid+.24,zFront,0,Math.PI/2);
  add(new THREE.CylinderGeometry(.042,.042,w*1.92,10),steel,0,yMid-.04,zFront,0,Math.PI/2);
  // Central vertical uprights + lower bash skid-plate
  for(const s of [-1,1]){
   add(new THREE.BoxGeometry(.075,.52,.09),steel,s*w*.42,yMid+.12,zFront+.04);
   // Angled headlight wraparound guards
   add(new THREE.CylinderGeometry(.03,.03,.42,8),steel,s*w*.96,yMid+.12,zFront+.16,Math.PI/4,0);
   // Side rocker armour rails running along both sills
   add(new THREE.CylinderGeometry(.038,.038,ez*1.12,8),steel,s*(ex+.05),-.22,0,Math.PI/2,0);
   // Brass tow shackles on the push-bar
   add(new THREE.BoxGeometry(.06,.09,.08),accent,s*w*.42,yMid-.05,zFront-.05)
  }
  add(new THREE.BoxGeometry(w*.92,.06,.28),steel,0,yMid-.18,zFront+.14,.25,0);
  root.add(grp)
 }
 grp.visible=true;
 car.custom={...(car.custom||{}),bullbar:true};
 return true
}

export function applyCustom(car,custom){
 if(!car||!custom)return;
 if(custom.color)applyRespray(car,custom.color);
 if(custom.bullbar)applyBullbar(car,true)
}

export function saveCustom(car){
 if(!car?.custom)return undefined;
 const out={};
 if(car.custom.color)out.color=car.custom.color;
 if(car.custom.bullbar)out.bullbar=true;
 return Object.keys(out).length?out:undefined
}
