import {test} from 'node:test';
import assert from 'node:assert/strict';
import {measureWalk,selectPoses,timedViews} from './lib/walk-timing.mjs';

const pose={n:0,x:-749.3,y:17.2,z:-327,yaw:.15,dy:-.6,draws:810,tris:1511000};

test('walk timing selects explicit available views and rejects bad captures',()=>{
 assert.deepEqual(timedViews('35,27,31-35'),[27,31,32,33,34,35]);
 for(const s of ['','-1','5-2','1,','0-64','0.3','3-4-5','1, --foo'])
  assert.throws(()=>timedViews(s));
 const data={views:[pose]};
 assert.deepEqual(selectPoses(data,[0]),[pose]);
 assert.throws(()=>selectPoses(data,[1]),/invalid walk/);
 assert.throws(()=>selectPoses({...data,errors:['shader']},[0]),/shader/);
 for(const bad of [{dy:undefined},{x:NaN},{draws:1},{tris:0}])
  assert.throws(()=>selectPoses({views:[{...pose,...bad}]},[0]),/invalid walk/)
});

test('frozen timing skips warmup, releases queries and rejects invalid GPU batches',async t=>{
 const previous=globalThis.window;
 t.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous});
 const weapon={visible:true},light={visible:true,isLight:true};
 let draws=0,measured=0,end=0,deleted=0,disjoint=false,ns=120e6,now=0;
 t.mock.method(performance,'now',()=>now);
 const gl={
  drawingBufferWidth:1280,drawingBufferHeight:720,NO_ERROR:0,QUERY_RESULT_AVAILABLE:1,
  getExtension:()=>({GPU_DISJOINT_EXT:2}),getParameter:k=>k===2?disjoint:'test',
  getError:()=>0,isContextLost:()=>false,createQuery:()=>({}),deleteQuery:()=>deleted++,
  beginQuery:()=>{measured=draws},endQuery:()=>{end=draws},flush:()=>{},
  getQueryParameter:(_,k)=>k===1?true:ns
 };
 const game={renderer:{getContext:()=>gl},settings:{quality:'ultra',renderScale:1},
  THREE:{Vector3:class{}},camera:{children:[weapon,light],position:{copy(){}},
   lookAt(){},updateProjectionMatrix(){},updateMatrixWorld(){}},
  errors:[],city:{},player:{teleport(){}},world:{update(){}},
  render(){assert.ok(!weapon.visible&&light.visible);draws++;now+=2}
 };
 globalThis.window={__game:game};
 const {timing,rows}=await measureWalk([pose]);
 assert.equal(measured,16);assert.equal(end-measured,24);
 assert.deepEqual(timing.views,[0]);
 assert.deepEqual(rows,[{n:0,gpuBatchMsPerFrame:5,submitMs:{median:2,p95:2}}]);
 assert.ok(weapon.visible);assert.equal(deleted,1);
 ns=0;
 await assert.rejects(measureWalk([pose]),/Invalid renderer sample/);
 assert.ok(weapon.visible);assert.equal(deleted,2);
 disjoint=true;
 await assert.rejects(measureWalk([pose]),/Disjoint/);
 assert.ok(weapon.visible);
 gl.drawingBufferWidth=640;
 await assert.rejects(measureWalk([pose]),/renderer setup/)
});
