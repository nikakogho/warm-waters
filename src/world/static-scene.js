// Geometry in these batches is baked in world space. The scene recomposes
// its identity every draw and passes force=true even when it did not move.
// Keep that walk for animated objects, but skip matrix work on resident map
// meshes. Renderer traversal, culling, shadow and instance buffers stay live.
import {Object3D} from 'three';

export class StaticMapLayer extends Object3D{
 constructor(scene){
  super();
  this.name='resident-map';
  this.isStaticMapLayer=true;
  this.matrixAutoUpdate=false;
  scene.add(this)
 }
 add(...meshes){
  this.matrixWorldNeedsUpdate=true;
  return super.add(...meshes)
 }
 updateMatrixWorld(force){
  // Preserve explicit transforms and genuine parent changes. Only direct
  // immutable Batch and Scans meshes belong here, never moving subtrees.
  if(this.matrixWorldNeedsUpdate||!this.parent||!this.matrixWorld.equals(this.parent.matrixWorld)){
   super.updateMatrixWorld(force)
  }
 }
}
