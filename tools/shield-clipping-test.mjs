// Programmatic 3D skinning & OBB geometry test ensuring NO body part, hand, finger, arm, or pistol
// of the Ballistic Riot-Shield Trooper physically penetrates or passes through the shield slab!
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { resolved, SHIELD_SPEC } from '../src/actors/types.js';
import { Kit } from '../src/actors/kit.js';
import { Rig } from '../src/actors/rig.js';
import { B, NB, RX } from '../src/actors/bones.js';
import { GUN, gun } from '../src/actors/guns.js';

// Skin a Kit's vertices using live Rig palette matrices (4x4 column-major per bone)
function skinVertices(geo, palette) {
 const pos = geo.attributes.position;
 const idx = geo.attributes.skinIndex;
 const wt = geo.attributes.skinWeight;
 const out = [];
 const p = new THREE.Vector3();
 for (let i = 0; i < pos.count; i++) {
  const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
  let sx = 0, sy = 0, sz = 0;
  for (let k = 0; k < 4; k++) {
   const w = wt.getComponent(i, k);
   if (w <= 0) continue;
   const b = idx.getComponent(i, k) * 16;
   sx += w * (palette[b] * vx + palette[b + 4] * vy + palette[b + 8] * vz + palette[b + 12]);
   sy += w * (palette[b + 1] * vx + palette[b + 5] * vy + palette[b + 9] * vz + palette[b + 13]);
   sz += w * (palette[b + 2] * vx + palette[b + 6] * vy + palette[b + 10] * vz + palette[b + 14]);
  }
  out.push(p.set(sx, sy, sz).clone());
 }
 return out;
}

// Transform a character-space point into the shield plate's local OBB space (centered at SHIELD_SPEC.center attached to B.chest)
function toShieldLocal(pt, rig) {
 const cx = B.chest * 3, cq = B.chest * 4;
 const chestPos = new THREE.Vector3(rig.X[cx], rig.X[cx + 1], rig.X[cx + 2]);
 const chestQ = new THREE.Quaternion(rig.Q[cq], rig.Q[cq + 1], rig.Q[cq + 2], rig.Q[cq + 3]);
 const localChest = pt.clone().sub(chestPos).applyQuaternion(chestQ.clone().invert());
 // Shield plate center relative to chest joint RX[B.chest]
 const scx = SHIELD_SPEC.center[0] - RX[cx];
 const scy = SHIELD_SPEC.center[1] - RX[cx + 1];
 const scz = SHIELD_SPEC.center[2] - RX[cx + 2];
 return localChest.sub(new THREE.Vector3(scx, scy, scz));
}

function buildBodyWithoutShieldAndGun(spec) {
 // Build the full procedural body + pistol WITHOUT the shield plate so we can test EVERY single body & gun vertex!
 const kBody = new Kit({ lod: 0 });
 // Run build on a wrapped kit that skips shieldPlate geometry (which is everything added on B.chest at z < -0.30)
 const origBuild = spec.build;
 origBuild(kBody);
 const fullGeo = kBody.build({ ao: false });
 // Separate non-shield vertices (body/limbs/hands/head/legs/weapon) from shield vertices.
 // Shield vertices are bound strictly 100% to B.chest with rest Z < -0.22 (the plate & rear grip).
 const pos = fullGeo.attributes.position, idx = fullGeo.attributes.skinIndex, wt = fullGeo.attributes.skinWeight;
 const bodyIndices = [], gunIndices = [];
 for (let i = 0; i < pos.count; i++) {
  const b0 = idx.getX(i), w0 = wt.getX(i);
  const vz = pos.getZ(i);
  if (b0 === B.weapon || b0 === B.mag) { gunIndices.push(i); continue; }
  if (b0 === B.chest && w0 > 0.99 && vz < -0.21) continue; // skip shield slab + rear grip itself
  bodyIndices.push(i);
 }
 return { fullGeo, bodyIndices, gunIndices };
}

test('Riot-shield trooper: zero body, hand, arm, or pistol vertices pass through shield across all poses', () => {
 const { spec } = resolved('shield', { variant: 0 });
 assert.equal(spec.shield, true, 'shield spec flag must be enabled');
 const { fullGeo, bodyIndices, gunIndices } = buildBodyWithoutShieldAndGun(spec);
 assert.ok(bodyIndices.length > 500, 'should inspect full procedural body & limbs');
 assert.ok(gunIndices.length > 20, 'should inspect full pistol mesh');

 const palette = new Float32Array(NB * 16);
 const rig = new Rig(spec, palette, false);
 const root = { position: new THREE.Vector3(0, 0, 0), rotation: new THREE.Euler(0, 0, 0) };
 const ground = () => 0;

 const scenarios = [
  { name: 'idle', setup: () => { rig.play('idle'); rig.target = null; rig.vf = 0; rig.crouch = false; } },
  { name: 'walk', setup: () => { rig.play('idle'); rig.target = null; rig.vf = 2.0; rig.crouch = false; } },
  { name: 'aim-forward', setup: () => { rig.play('aim'); rig.target = new THREE.Vector3(0, 1.4, -12); rig.vf = 0; rig.crouch = false; } },
  { name: 'fire-forward', setup: () => { rig.play('fire'); rig.target = new THREE.Vector3(0, 1.4, -12); rig.vf = 0; rig.crouch = false; } },
  { name: 'aim-left', setup: () => { rig.play('aim'); rig.target = new THREE.Vector3(-4, 1.4, -10); rig.vf = 0; rig.crouch = false; } },
  { name: 'aim-right', setup: () => { rig.play('aim'); rig.target = new THREE.Vector3(4, 1.4, -10); rig.vf = 0; rig.crouch = false; } },
  { name: 'aim-walk', setup: () => { rig.play('aim'); rig.target = new THREE.Vector3(0, 1.4, -12); rig.vf = 1.6; rig.crouch = false; } },
  { name: 'crouch-aim', setup: () => { rig.play('aim'); rig.target = new THREE.Vector3(0, 1.1, -12); rig.vf = 0; rig.crouch = true; } }
 ];

 const [hx, hy, hz] = SHIELD_SPEC.half;
 // Generous check margin (+0.008 m on X/Y/Z) so even grazing penetration fails!
 const padZ = hz + 0.008;

 for (const sc of scenarios) {
  sc.setup();
  for (let s = 0; s < 30; s++) rig.update(1 / 30, root, ground, true);
  const skinned = skinVertices(fullGeo, palette);

  // 1. ZERO body / arm / hand / head / leg vertices inside OR in front of the shield slab!
  let bodyHits = 0;
  let worstBody = null;
  for (const vi of bodyIndices) {
   const loc = toShieldLocal(skinned[vi], rig);
   // Inside slab OBB or protruding out the front face (z <= +padZ while within x,y bounds of the shield)
   if (Math.abs(loc.x) < hx && Math.abs(loc.y) < hy && loc.z < padZ) {
    bodyHits++;
    if (!worstBody || loc.z < worstBody.z) worstBody = loc.clone();
   }
  }
  assert.equal(bodyHits, 0, `${sc.name}: ${bodyHits} body/hand vertices penetrated or protruded through shield! worst local=${worstBody?.toArray().map(n=>n.toFixed(3))}`);

  // 2. ZERO pistol vertices penetrating the shield slab — and pistol must stay cleanly to the RIGHT (+X) side of the shield!
  let gunHits = 0;
  let minGunX = Infinity;
  for (const vi of gunIndices) {
   const loc = toShieldLocal(skinned[vi], rig);
   minGunX = Math.min(minGunX, loc.x);
   if (Math.abs(loc.x) < hx + 0.01 && Math.abs(loc.y) < hy + 0.01 && Math.abs(loc.z) < hz + 0.04) {
    gunHits++;
   }
  }
  assert.equal(gunHits, 0, `${sc.name}: ${gunHits} pistol vertices penetrated the shield!`);
  assert.ok(minGunX > hx + 0.03, `${sc.name}: pistol must clear shield right edge (minGunX=${minGunX.toFixed(3)} vs shield right edge=${hx.toFixed(3)})`);

  // 3. Left hand grips the rear handle BEHIND the shield (localZ > +hz)
  const handL = new THREE.Vector3(rig.X[B.handL * 3], rig.X[B.handL * 3 + 1], rig.X[B.handL * 3 + 2]);
  const handLLoc = toShieldLocal(handL, rig);
  assert.ok(handLLoc.z > hz + 0.05, `${sc.name}: left hand must sit cleanly behind shield (localZ=${handLLoc.z.toFixed(3)})`);
  assert.ok(Math.abs(handLLoc.x) < 0.14, `${sc.name}: left hand should hold shield handle near centre (localX=${handLLoc.x.toFixed(3)})`);

  // 4. Right hand stays cleanly to the RIGHT side of the shield!
  const handR = new THREE.Vector3(rig.X[B.handR * 3], rig.X[B.handR * 3 + 1], rig.X[B.handR * 3 + 2]);
  const handRLoc = toShieldLocal(handR, rig);
  assert.ok(handRLoc.x > hx + 0.05, `${sc.name}: right hand must stay outside right edge of shield (localX=${handRLoc.x.toFixed(3)} vs ${hx.toFixed(3)})`);
 }
});
