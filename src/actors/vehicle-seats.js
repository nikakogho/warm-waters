// Vehicle crew attach to the hull or turret. The visible mesh is the only
// raycast surface; seat health and callbacks stay with city/crew.
import {Mesh} from 'three';

export function militarySeat(g,a,i,role,geo,parent,p){
 const m=new Mesh(geo,a.mesh.material);
 m.name=({gunner:'Gunner',driver:'Driver',passenger:'Co-driver'}[role]||role)+' · '+a.id;
 m.position.set(...p);m.userData.seat=i;
 parent.add(m);
 return m
}
