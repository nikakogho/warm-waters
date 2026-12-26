// Map: Gudauri in April, one kilometre of piste between a hotel and the military road. Not part of the city frame: the lower lift station stands at (0, 40), up the hill is north (-z). Built by world/winter.js, no city data.
export default{id:'winter',title:['Gudauri','გუდაური'],
 create:()=>import('../winter.js'),                               // world/index.js hands over to it
 fx:{x0:-64,x1:64,z0:-64,z1:64},                                  // the city's ground textures are not used here: keep them small
 bounds:[-398,218,-638,258],ys:[-30,360],gi:null,look:'dusk',farAt:[0,0],props:{},flags:[[49.5,22.5,0],[52,-556,0],[-250.5,202,0]],
 flag:[44,24],alarms:[{id:'flareTop',at:[52,-566],yaw:2.4},{id:'flareGas',at:[-24,-236.5],yaw:-1.2},{id:'flareBase',at:[37,28],yaw:-1}],cages:[],
 anchors:{vista:[[34,-556,6],[-40,-430,150]],slope:[[-118,-150,9],[-190,-20,30]],hotel:[[30,46,3.2],[62,16,46]],road:[[-210,214,4],[-300,163,-1]],peak:[[70,-556,2.2],[-60,-900,330]],lifted:[[8,-60,12],[26,-420,175]],menu:[[-16,64,3.4],[60,-60,62]]},
 mapHalf:470,mapAt:[-90,-190],mapView:{x:-90,z:-190,w:700,h:900},
 labels:[['Hotel Endzela',62,40],['Lift',-20,52],['Upper station',30,-590],['Gas house',-60,-262],['Piste 4',150,-395],['Pine belt',-250,-10],['Gallery',-330,185],['Military road',-120,240]]};
