// Saved data is one localStorage entry per mission: PREFIX+id. moveOld() turns an entry from before missions existed into the first mission's.
export const OLD_MISSION='baths';
export function moveOld(oldKey,newKey,fix){try{const t=localStorage.getItem(oldKey);if(t===null)return;let d=null;try{d=fix(JSON.parse(t))}catch{/* unreadable: dropped */}
 if(d&&localStorage.getItem(newKey)===null)localStorage.setItem(newKey,JSON.stringify(d));localStorage.removeItem(oldKey)}catch{/* storage blocked */}}
