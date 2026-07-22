import * as THREE from 'three';

export function createStreetLight(scene, x, z, height = 5) {
  const group = new THREE.Group();

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x555555,
    roughness: 0.6,
    metalness: 0.4,
  });

  // Pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, height, 6),
    poleMat
  );
  pole.position.y = height / 2;
  pole.castShadow = true;
  group.add(pole);

  // Arm
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.6),
    poleMat
  );
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.3, height - 0.3, 0);
  group.add(arm);

  // Light housing
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x333333,
    roughness: 0.5,
    metalness: 0.3,
  });
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.1, 0.3),
    housingMat
  );
  housing.position.set(0.6, height - 0.35, 0);
  group.add(housing);

  // Light bulb (emissive)
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffffcc,
    emissive: 0xffdd88,
    emissiveIntensity: 1.0,
  });
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 6, 6),
    bulbMat
  );
  bulb.position.set(0.6, height - 0.4, 0);
  group.add(bulb);

  // Point light
  const light = new THREE.PointLight(0xffdd88, 0.5, 15);
  light.position.set(0.6, height - 0.4, 0);
  group.add(light);

  group.position.set(x, 0, z);
  scene.add(group);

  return { group, light };
}

export function addStreetLightsToRoad(scene, roadNetwork) {
  const lights = [];
  
  for (const road of roadNetwork.roads) {
    const { x, z, length, direction } = road;
    const spacing = 15;
    const numLights = Math.floor(length / spacing);
    
    for (let i = 0; i < numLights; i++) {
      const offset = (i - numLights / 2) * spacing + spacing / 2;
      let lx = x, lz = z;
      
      if (direction === 'horizontal') {
        lx = x + offset;
        lz = z + 6; // Side of road
      } else {
        lx = x + 6;
        lz = z + offset;
      }
      
      const light = createStreetLight(scene, lx, lz);
      lights.push(light);
    }
  }

  return lights;
}

