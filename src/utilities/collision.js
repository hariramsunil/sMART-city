import * as THREE from 'three';

export function checkCollision(obj1, obj2, threshold = 2) {
  const pos1 = new THREE.Vector3();
  const pos2 = new THREE.Vector3();
  
  obj1.getWorldPosition(pos1);
  obj2.getWorldPosition(pos2);
  
  return pos1.distanceTo(pos2) < threshold;
}

export function checkBuildingCollision(position, buildings, margin = 2) {
  for (const building of buildings) {
    const bounds = building.bounds;
    if (!bounds) continue;
    
    if (
      position.x > bounds.minX - margin &&
      position.x < bounds.maxX + margin &&
      position.z > bounds.minZ - margin &&
      position.z < bounds.maxZ + margin
    ) {
      return true;
    }
  }
  return false;
}

export function isOnRoad(position, roads, margin = 3) {
  for (const road of roads) {
    const bounds = road.bounds;
    if (!bounds) continue;
    
    if (
      position.x > bounds.minX - margin &&
      position.x < bounds.maxX + margin &&
      position.z > bounds.minZ - margin &&
      position.z < bounds.maxZ + margin
    ) {
      return true;
    }
  }
  return false;
}

export function getRandomPositionOnRoad(roads) {
  if (roads.length === 0) return new THREE.Vector3(0, 0, 0);
  
  const road = roads[Math.floor(Math.random() * roads.length)];
  const { x, z, length, direction } = road;
  const offset = (Math.random() - 0.5) * length * 0.8;
  
  if (direction === 'horizontal') {
    return new THREE.Vector3(x + offset, 0, z);
  } else {
    return new THREE.Vector3(x, 0, z + offset);
  }
}

