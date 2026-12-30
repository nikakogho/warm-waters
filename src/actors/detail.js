// Convert world distance to apparent distance at 75° vertical FOV. Both
// binoculars and rifle scopes modify the main camera's projection.
export const apparentScale=camera=>Math.tan(camera.fov*Math.PI/360)/.767/(camera.zoom||1);
export const infantryDetail=(d,previous)=>d<(previous===0?11:9)?0:d<(previous<=1?38:34)?1:2;
