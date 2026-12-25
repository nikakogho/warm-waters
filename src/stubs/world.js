// Gray-box using the REAL terrain + footprints, so every team tests on true geometry.
export async function create(ctx){const{THREE,scene}=ctx,geo=await(await fetch('src/world/geo-data.json')).json(),T=geo.terrain,V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const H=(x,z)=>{const u=(x-T.min)/T.step,v=(z-T.min)/T.step,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,h=(i,j)=>T.heights[j*T.n+i];return(h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b};
 const n=121,s=400,g=new THREE.PlaneGeometry(s,s,n-1,n-1).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,H(p.getX(i),p.getZ(i)));g.computeVertexNormals();
 const ground=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x9a9078}));ground.userData.surface='dirt';scene.add(ground);const colliders=[ground];
 for(const b of geo.buildings){const c=b.poly.reduce((a,q)=>[a[0]+q[0]/b.poly.length,a[1]+q[1]/b.poly.length],[0,0]);if(Math.max(Math.abs(c[0]),Math.abs(c[1]))>190)continue;const ys=b.poly.map(q=>H(...q)),lo=Math.min(...ys)-1,top=Math.max(...ys)+(b.h||6);
  const m=new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(b.poly.map(q=>new THREE.Vector2(q[0],-q[1]))),{depth:top-lo,bevelEnabled:false}).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:b.name?0xb5543a:0xbfb5a5}));m.position.y=lo;m.userData.surface='plaster';scene.add(m);colliders.push(m)}
 scene.background=new THREE.Color(0xd8b48a);scene.add(new THREE.HemisphereLight(0xffe0c0,0x665544,2));const sun=new THREE.DirectionalLight(0xffd0a0,2);sun.position.set(-200,120,60);scene.add(sun);
 const at=(x,z)=>V(x,H(x,z)+.1,z);
 return{colliders,heightAt:H,bounds:new THREE.Box3(V(-190,-20,-80),V(120,75,165)),sun,surfaces:{},
  markers:{playerSpawn:{pos:at(-130,45),yaw:-1.6},extraction:{pos:at(-8,20)},flag:{pos:at(-18,-22)},
   enemySpawns:[[-10,-20,'rifleman'],[-15,30,'rifleman'],[-10,65,'rifleman'],[50,-15,'heavy'],[-35,50,'sniper'],[-20,0,'officer']].map(([x,z,type],i)=>({id:'e'+i,pos:at(x,z),yaw:i,type,patrol:i%2?[]:[at(x,z),at(x+4,z+12)]})),
   reinforcementSpawns:[{pos:at(-10,-70),yaw:3},{pos:at(110,-20),yaw:1.5}],alarms:[{id:'a0',pos:at(-15,-12),yaw:0},{id:'a1',pos:at(-13,48),yaw:0}],
   ammoCrates:[at(-16,12)],medkits:[at(-14,16)],explosives:[{id:'x0',pos:at(-12,-5)}],intel:[],cover:[],hideZones:[],cages:[],cineAnchors:{}}}}
