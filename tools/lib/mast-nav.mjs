import {Scene,Vector3} from 'three';
import {worldExtent} from '../../src/world/index.js';
import city from '../../src/world/maps/city.js';
import {Batch,Colliders} from '../../src/world/batch.js';
import {cable} from '../../src/world/climbs.js';
import {Physics} from '../../src/core/physics.js';
import {Nav} from '../../src/core/nav.js';
import {buildMastSite} from '../../src/city/mast-site.js';
import {buildMastProps} from '../../src/city/mast-props.js';
import {buildMastEquipment} from '../../src/city/mast-equipment.js';
import {summitPark} from '../../src/city/summit-park.js';

export async function summitFixture(){
 const G={climbs:[],ziplines:[],coverPts:[],scan:{put(){}}},B=new Batch(),C=new Colliders(),scene=new Scene();
 const shelter=new Vector3(-1860,-14,-2170);
 const u={cityMast:true,limits:[-2520,-2260],navWhere:()=>false,ground:()=>undefined,shelter:{areas:[shelter],inside:(x,z)=>Math.abs(x+1860)<20&&Math.abs(z+2170)<20}};
 const mast=buildMastSite(G,B,C,{},scene,u);
 const prev=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
 try{buildMastProps(G,mast.batch,C,{},mast.group,u)}finally{if(prev===undefined)delete globalThis.document;else globalThis.document=prev}
 buildMastEquipment(G,mast.batch,C,{},mast.group,u);
 u.ground=mast.ground;u.navWhere=mast.inside;
 summitPark(C,u);
 cable(G,B,C,G.ziplines);
 const {bounds,navBounds,navAreas,navWhere,navSkip}=worldExtent(city,u,true);
 // Trim to the summit for this test while preserving production grid alignment.
 navBounds.min.z=-900;navBounds.max.x=-2020;navBounds.max.z=-700;
 const ph=new Physics();ph.build(C.build());
 const nav=new Nav(ph);await nav.build(navBounds,{where:navWhere,skip:navSkip});
 return {scene,nav,ph,mast,navAreas,navWhere,bounds,shelter}
}
