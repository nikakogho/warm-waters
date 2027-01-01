import {h} from './dom.js';

// Buttons share the map's own actions. Never dispatch synthetic keys to gameplay.
export function button(label,action,cls=''){
 const el=h('button',{class:'map-button '+cls},label);
 el.type='button';el.tabIndex=-1;
 el.onmousedown=e=>e.preventDefault();
 el.onclick=e=>{e.stopPropagation();if(!el.disabled)action()};
 return el
}
const groups={
 'Story & jobs':['Story','Job lead','Search order','Extraction','Family','Courier','Infiltration','Free press','Current request','Bonus route','Captive','Neighbour tip','Resistance','Notice board','Scouted'],
 'Bases':['Research base'],
 'Prisons':['Prison'],
 'Streets & travel':['Route','Side street','Metro','Funicular','Parked'],
 'Shortcuts':['Foot escape'],
 'Shops & leisure':['Service','Courtyard','Sparring','Vera Park'],
 'Supplies & intel':['Street power','Cache','Convoy','Drop','Seizure']
};
const categoryByKind=new Map(Object.entries(groups).flatMap(([key,kinds])=>kinds.map(kind=>[kind,key])));
export function category(q){
 if(q.site||q.incident)return 'Operations';
 return categoryByKind.get(q.kind)||'Other'
}
export function locked(q){
 return !q||q.locked||q.closed||['Closed','Shut','Locked'].includes(q.status)
}
export function categories(all){
 const used=new Set(all.map(category));
 return ['',...Object.keys(groups),'Operations','Other'].filter(k=>!k||used.has(k))
}
