import * as THREE from 'three';
import { SimplexNoise } from '../utilities/noise.js';

let terrain;

export function createTerrain(scene, size = 600) {
  const noise = new SimplexNoise(42);
  const segments = 128;
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
  geometry.rotateX(-Math.PI / 2);

  const vertices = geometry.attributes.position.array;
  
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i];
    const z = vertices[i + 2];
    const nx = x / size + 0.5;
    const nz = z / size + 0.5;
    const elevation = noise.fbm(nx * 3, nz * 3, 5, 2, 0.6) * 15;
    vertices[i + 1] = elevation;
  }

  geometry.computeVertexNormals();
  geometry.attributes.position.needsUpdate = true;

  const material = new THREE.MeshStandardMaterial({
    color: 0x4a7c3f,
    roughness: 0.9,
    metalness: 0,
    flatShading: false,
    side: THREE.DoubleSide,
  });

  terrain = new THREE.Mesh(geometry, material);
  terrain.receiveShadow = true;
  terrain.position.y = -1;
  scene.add(terrain);

  return terrain;
}

export function getTerrain() {
  return terrain;
}

export function getHeightAt(x, z) {
  if (!terrain) return 0;
  const vertices = terrain.geometry.attributes.position.array;
  let minDist = Infinity;
  let height = 0;
  
  for (let i = 0; i < vertices.length; i += 3) {
    const dx = vertices[i] - x;
    const dz = vertices[i + 2] - z;
    const dist = dx * dx + dz * dz;
    if (dist < minDist) {
      minDist = dist;
      height = vertices[i + 1];
    }
  }
  
  return height;
}

