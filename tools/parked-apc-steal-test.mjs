// Verifies stealing & driving parked occupation BTR-80 Armored Carriers (and Army Trucks) across Tbilisi.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { installHijack } from '../src/vehicles/hijack.js';

test('Stealing a parked occupation BTR-80 Armored Carrier replaces scenery prop with drivable apc and persists across saves', () => {
 const listeners = new Map();
 const bus = {
  on(ev, fn) { (listeners.get(ev) || listeners.set(ev, []).get(ev)).push(fn); },
  emit(ev, d) { for (const fn of listeners.get(ev) || []) fn(d); }
 };
 const parkedBtr = {
  id: 'army-parliament-a', kind: 'apc', x: 40, y: 0, z: -320, yaw: 0.5,
  free: false, claimed: false, shown: [{ visible: true }]
 };
 const claimed = new Set();
 const interactables = [];
 let enteredCar = null;
 const cars = [];

 const g = {
  bus, state: 'playing',
  world: { uptown: { survey: true }, bounds: new THREE.Box3(new THREE.Vector3(-5000, -100, -5000), new THREE.Vector3(5000, 500, 5000)) },
  player: {
   pos: new THREE.Vector3(42.0, 0, -320), mode: 'walk', alive: true, carrying: false, handsBusy: false,
   addInteractable(it) { interactables.push(it); return () => {}; }
  },
  ai: { noise() {} },
  ui: { toast() {} },
  vehicles: {
   cars, mine: null,
   driver: { car: null, enter(k) { enteredCar = k; g.vehicles.mine = k; return true; }, leave() { g.vehicles.mine = null; } },
   adopt(m) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), m.yaw);
    const wheels = [0, 1, 2, 3].map(() => ({ air: 1, leak: 0 }));
    const k = { id: m.id, m, body: { pos: m.pos.clone(), vel: new THREE.Vector3(), q, q0: q.clone(), wheels, yaw: m.yaw, place(p, y) { this.pos.copy(p); if (y !== undefined) this.yaw = y; }, axes() {}, wake() {} }, view: { root: { removeFromParent() {} }, sync() {}, burn() {}, setCustom() {}, setLamps() {} }, health: 100, wreck: false };
    cars.push(k);
    return k;
   }
  },
  city: {
   life: { traffic: [] },
   territories: { liberated: () => false },
   requestSave() {},
   army: {
    vehicles: [parkedBtr],
    claimVehicle(id) { claimed.add(id); parkedBtr.claimed = true; parkedBtr.shown[0].visible = false; },
    releaseVehicle(id) { claimed.delete(id); parkedBtr.claimed = false; parkedBtr.shown[0].visible = true; }
   }
  }
 };

 const hijack = installHijack(g);
 bus.emit('reset');
 hijack.update(0.05);

 // Prompt is offered right next to the parked BTR-80
 const offer = interactables.find(it => it.id === 'parked-army');
 assert.ok(offer, 'parked-army interactable registered');
 assert.equal(offer.enabled(), true, 'Steal Armored Carrier prompt active when standing beside BTR-80');
 assert.equal(offer.text, 'Steal Armored Carrier');

 // Stealing claims scenery prop, spawns drivable 'apc' hull at matching heading, and seats player inside!
 assert.equal(offer.onUse(), true);
 assert.equal(claimed.has('army-parliament-a'), true, 'static BTR prop & collider released before driving');
 assert.equal(parkedBtr.shown[0].visible, false);
 assert.ok(enteredCar && enteredCar.m.paint === 'apc', 'player enters real drivable apc BTR-80');
 assert.ok(Math.abs(enteredCar.body.yaw - (parkedBtr.yaw + Math.PI)) < 1e-6, 'drivable BTR matches parked heading');

 // Snapshot & restore persists stolen BTR-80 cleanly!
 const snap = hijack.snapshot();
 assert.ok(snap && snap.cars.some(c => c.id === 'army-parliament-a'), 'stolen BTR-80 saved in hijack snapshot');
 g.vehicles.mine = null;
 cars.length = 0;
 parkedBtr.claimed = false; parkedBtr.shown[0].visible = true;
 hijack.restore(snap);
 bus.emit('reset');
 assert.equal(parkedBtr.claimed, true, 'restored save re-claims parked BTR prop');
 assert.equal(cars.some(c => c.id === 'army-parliament-a' && c.m.paint === 'apc'), true, 'restored save re-spawns drivable BTR-80');
});
