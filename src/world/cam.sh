#!/bin/bash
# cam.sh NAME x y z tx ty tz [size] : screenshot from a free camera (y may be gN = N above ground)
cd "$(dirname "$0")/../.."
S=${8:-1100x620}
js="const c=g.camera,G=g.world.geo;const Y=(v,x,z)=>String(v)[0]==='g'?g.world.groundAt(x,z)+Number(String(v).slice(1)):Number(v);c.position.set($2,Y('$3',$2,$4),$4);c.rotation.set(0,0,0);c.lookAt($5,Y('$6',$5,$7),$7);c.updateMatrixWorld();g.world.update(0,0);g.renderer.info.autoReset=false;g.renderer.info.reset();g.render(0);const i=g.renderer.info.render;g.renderer.info.autoReset=true;return {calls:i.calls,tris:i.triangles}"
node tools/shot.mjs --q "real=${REAL:-world,cine}&auto=1" --size $S --out shots/WORLD-$1.png --js "$js"
