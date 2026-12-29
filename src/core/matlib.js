// Photo-scanned material library. assets/manifest.json: {materials:{slot:{size:metres per tile, albedo, normal, orm, height?, source}}, hdri:{dawn:file}}
// Files are optional: get(slot) returns null when a slot has no scan, and callers keep their procedural texture.
import * as THREE from 'three';
import {includeMaterialSlot,includeMaterialPath} from './runtime-materials.js';
export async function loadMatlib(renderer,say=()=>{},images=null,{simOnly=false}={}){
 let man={materials:{},hdri:{}};try{const r=await fetch('assets/manifest.json');if(r.ok)man=await r.json()}catch{}
 const T=new THREE.TextureLoader(),aniso=Math.min(16,renderer.capabilities.getMaxAnisotropy()),sets={},names=simOnly?[]:Object.keys(man.materials||{}).filter(includeMaterialSlot);let n=0;
 const tex=async(f,srgb)=>{if(!f||!includeMaterialPath(f))return null;const image=images?.get(f);const t=image?new THREE.Texture(image):await T.loadAsync('assets/'+f);if(image)t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;return t};
 await Promise.all(names.map(async k=>{const m=man.materials[k];try{const[albedo,normal,orm,height]=await Promise.all([tex(m.albedo,true),tex(m.normal),tex(m.orm),tex(m.height)]);sets[k]={size:m.size||2,albedo,normal,orm,height}}catch(e){console.warn('material',k,e.message)}say('Loading materials… '+Math.round(++n/names.length*100)+'%')}));
 return{manifest:man,has:k=>!!sets[k],get:k=>sets[k]||null,slots:Object.keys(sets),
  // Assign a scan to a MeshStandardMaterial whose UVs are in METRES. Returns true when applied.
  apply(mat,slot,{tint,normalScale=1}={}){const s=sets[slot];if(!s)return false;const c=t=>{if(!t)return null;const q=t.clone();q.repeat.set(1/s.size,1/s.size);q.needsUpdate=true;return q};
   mat.map=c(s.albedo);mat.normalMap=c(s.normal);if(s.orm){const o=c(s.orm);mat.aoMap=o;mat.roughnessMap=o;mat.metalnessMap=o;mat.roughness=1;mat.metalness=1}if(tint!==undefined)mat.color.set(tint);mat.normalScale.setScalar(normalScale);mat.needsUpdate=true;return true}}}
