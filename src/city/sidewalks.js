import * as THREE from 'three';

const sidewalkMat = new THREE.MeshStandardMaterial({
  color: 0x999999,
  roughness: 0.8,
  metalness: 0,
});

export function addSidewalks(scene, roadNetwork) {
  const sidewalks = [];
  
  for (const road of roadNetwork.roads) {
    const { x, z, length, direction, lanes } = road;
    const roadWidth = lanes * 2 + 1;
    const sidewalkWidth = 1.5;
    
    // Two sidewalks on each side
    for (let side = -1; side <= 1; side += 2) {
      const sw = new THREE.Mesh(
        new THREE.PlaneGeometry(
          direction === 'horizontal' ? length : sidewalkWidth,
          direction === 'vertical' ? length : sidewalkWidth
        ),
        sidewalkMat
      );
      sw.rotation.x = -Math.PI / 2;
      sw.position.y = 0.05;
      
      const offset = roadWidth / 2 + sidewalkWidth / 2;
      if (direction === 'horizontal') {
        sw.position.set(x, 0.05, z + side * offset);
      } else {
        sw.position.set(x + side * offset, 0.05, z);
      }
      
      sw.receiveShadow = true;
      scene.add(sw);
      sidewalks.push(sw);
    }
  }
  
  return sidewalks;
}

