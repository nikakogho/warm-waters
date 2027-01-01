import {keyVisit} from './key-visit.js';
import {keyCars} from './key-cars.js';
import {keyPeople} from './key-people.js';
import {keyReview} from './key-review.js';

export function installSecondKey(g){return keyVisit(g,keyCars,keyPeople,keyReview)}
