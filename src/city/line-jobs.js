import {lineVisit} from './line-visit.js';
import {countJob} from './line-count.js';
import {lineTrace} from './line-trace.js';
import {lineMosaic} from './line-mosaic.js';

export function lineJobs(g,line,watch,train){
 return lineVisit(g,line,watch,train,(...args)=>countJob(...args,lineTrace),lineMosaic)
}
