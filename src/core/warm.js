// Draws objects a few times far below the ground while loading, so their shaders and buffers exist before the player first sees them (no freeze).
export function warm(ctx,...objs){const{THREE}=ctx,g=new THREE.Group();g.name='warm';g.position.y=-60;for(const o of objs){const c=o.clone(true);c.visible=true;c.position.set(0,0,0);c.traverse(m=>{m.visible=true;m.frustumCulled=false});g.add(c)}
 const probe=g.children[0];let mesh=null,n=0;probe.traverse(m=>{if(m.isMesh)mesh??=m});mesh.onAfterRender=()=>{if(++n===6)setTimeout(()=>g.removeFromParent())};ctx.scene.add(g)}
