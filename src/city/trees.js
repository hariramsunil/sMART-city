import * as THREE from 'three';

const trunkMaterial = new THREE.MeshStandardMaterial({
  color: 0x664422,
  roughness: 0.9,
  metalness: 0,
});

const leafColors = [0x22aa22, 0x33bb33, 0x44cc44, 0x228822, 0x66dd44];

export function createTree(scene, x, z, scale = 1) {
  const group = new THREE.Group();

  // Trunk
  const trunkHeight = 1.5 * scale + Math.random() * 0.5;
  const trunkRadius = 0.3 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(trunkRadius * 0.7, trunkRadius, trunkHeight, 6),
    trunkMaterial
  );
  trunk.position.y = trunkHeight / 2;
  trunk.castShadow = true;
  group.add(trunk);

  // Foliage layers
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafColors[Math.floor(Math.random() * leafColors.length)],
    roughness: 0.8,
  });

  const layers = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < layers; i++) {
    const radius = (2 - i * 0.5) * scale;
    const height = (1.5 - i * 0.3) * scale;
    const y = trunkHeight + i * 0.8 + 1;
    
    const foliage = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 6, 6),
      leafMat
    );
    foliage.position.y = y;
    foliage.scale.y = 0.8;
    foliage.castShadow = true;
    group.add(foliage);
  }

  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}

export function createTreeInstanced(scene, positions, scale = 1) {
  const trunkGeo = new THREE.CylinderGeometry(0.2 * scale, 0.3 * scale, 2 * scale, 6);
  const leafGeo = new THREE.SphereGeometry(1.5 * scale, 6, 6);
  
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafColors[Math.floor(Math.random() * leafColors.length)],
    roughness: 0.8,
  });

  const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMaterial, positions.length);
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, positions.length);
  
  const dummy = new THREE.Object3D();
  
  positions.forEach((pos, i) => {
    dummy.position.set(pos.x, 1 * scale, pos.z);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
    
    dummy.position.set(pos.x, 3 * scale, pos.z);
    leafMesh.setMatrixAt(i, dummy.matrix);
  });
  
  trunkMesh.instanceMatrix.needsUpdate = true;
  leafMesh.instanceMatrix.needsUpdate = true;
  
  trunkMesh.castShadow = true;
  leafMesh.castShadow = true;
  
  scene.add(trunkMesh);
  scene.add(leafMesh);
  
  return { trunkMesh, leafMesh };
}

export function createForest(scene, centerX, centerZ, radius, count) {
  const trees = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * radius;
    const x = centerX + Math.cos(angle) * dist;
    const z = centerZ + Math.sin(angle) * dist;
    const scale = 0.5 + Math.random() * 1.5;
    trees.push(createTree(scene, x, z, scale));
  }
  return trees;
}

