import assert from 'node:assert/strict';
import test from 'node:test';
import {randomBytes} from 'node:crypto';
import {packBank} from './lib/pack-banks.mjs';
import {unpackBake} from '../src/core/baked.js';

test('Release map banks restore exact raw bytes, including multi-chunk typed array slices',async()=>{
 const raw=Buffer.concat([randomBytes(84011),Buffer.alloc(300000,91)]);
 const packed=packBank(raw);
 assert.ok(packed.length<raw.length/2&&packed.length>65536);
 const slice=Buffer.concat([Buffer.alloc(3),packed]).subarray(3);
 assert.deepEqual(Buffer.from(await unpackBake(slice)),raw);
 assert.equal(await unpackBake(raw),raw);
 assert.equal((await unpackBake(new Uint8Array(0))).length,0);
 await assert.rejects(unpackBake(packed.subarray(0,-6)));
 packed.writeUInt32LE(0xffffffff,4);
 await assert.rejects(unpackBake(packed),/invalid bake length/)
});
