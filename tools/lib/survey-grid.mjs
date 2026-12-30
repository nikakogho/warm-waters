import {readFileSync} from 'node:fs';
import {worldExtent} from '../../src/world/index.js';
import city from '../../src/world/maps/city.js';
import {makeSurvey,roadHeight,surveyLimits} from '../../src/city/ribbon.js';
import {baseSites} from '../../src/city/base-sites.js';
import {baseAccess} from '../../src/city/base-access.js';
import {prisonSites} from '../../src/city/prison-sites.js';
import {prisonAccess} from '../../src/city/prison-access.js';

// The bake stores column counts, not the grid stride. Recreate the survey
// dimensions from the same approach extents, including the summit extension.
export function surveyGrid(nav,u){
 if(!u){
  const route=JSON.parse(readFileSync(new URL('../../src/world/tbilisi-route.json',import.meta.url)));
  u={...makeSurvey(route),ground:roadHeight};
  u.limits=surveyLimits(u.lines);
  u.prisonAccess=prisonAccess(prisonSites(u));
  u.baseAccess=baseAccess(baseSites(u),roadHeight)
 }
 const limits=[Math.min(-2520,u.limits[0]),u.limits[1]];
 nav.b=worldExtent(city,{...u,limits},true).navBounds;
 nav.nx=Math.floor(nav.b.max.x-nav.b.min.x);
 nav.nz=Math.floor(nav.b.max.z-nav.b.min.z);
 nav.cols=new Array(nav.nx*nav.nz)
}
