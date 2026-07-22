import * as THREE from 'three';

const roadMaterial = new THREE.MeshStandardMaterial({
  color: 0x444444,
  roughness: 0.9,
  metalness: 0.1,
});

const sidewalkMaterial = new THREE.MeshStandardMaterial({
  color: 0x999999,
  roughness: 0.8,
  metalness: 0,
});

const laneMaterial = new THREE.MeshStandardMaterial({
  color: 0xffff88,
  roughness: 0.5,
  metalness: 0,
});

const crosswalkMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.5,
  metalness: 0,
});

export class RoadNetwork {
  constructor(scene) {
    this.scene = scene;
    this.roads = [];
    this.intersections = [];
  }

  createRoad(x, z, length, direction, lanes = 2) {
    const roadWidth = lanes * 2 + 1;
    const roadGroup = new THREE.Group();

    // Main road surface
    const roadGeo = new THREE.PlaneGeometry(
      direction === 'horizontal' ? length : roadWidth,
      direction === 'vertical' ? length : roadWidth
    );
    const road = new THREE.Mesh(roadGeo, roadMaterial);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    roadGroup.add(road);

    // Lane markings
    const markLength = 3;
    const markGap = 4;
    const totalMarks = Math.floor(length / (markLength + markGap));
    
    for (let i = 0; i < totalMarks; i++) {
      const markPos = i * (markLength + markGap) - length / 2 + markLength / 2;
      
      if (lanes > 1) {
        for (let lane = 1; lane < lanes; lane++) {
          const laneOffset = (lane - lanes / 2) * 2;
          const markGeo = new THREE.PlaneGeometry(
            direction === 'horizontal' ? markLength : 0.15,
            direction === 'vertical' ? markLength : 0.15
          );
          const mark = new THREE.Mesh(markGeo, laneMaterial);
          mark.rotation.x = -Math.PI / 2;
          
          if (direction === 'horizontal') {
            mark.position.set(markPos, 0.02, laneOffset);
          } else {
            mark.position.set(laneOffset, 0.02, markPos);
          }
          roadGroup.add(mark);
        }
      }
    }

    // Center line (dashed double yellow for 4-lane roads)
    if (lanes >= 2) {
      for (let i = 0; i < totalMarks; i++) {
        const markPos = i * (markLength + markGap) - length / 2 + markLength / 2;
        const centerMark = new THREE.Mesh(
          new THREE.PlaneGeometry(
            direction === 'horizontal' ? markLength : 0.12,
            direction === 'vertical' ? markLength : 0.12
          ),
          new THREE.MeshStandardMaterial({ color: 0xffff00, roughness: 0.5 })
        );
        centerMark.rotation.x = -Math.PI / 2;
        centerMark.position.y = 0.025;
        
        if (direction === 'horizontal') {
          centerMark.position.x = markPos;
        } else {
          centerMark.position.z = markPos;
        }
        roadGroup.add(centerMark);
      }
    }

    roadGroup.position.set(x, 0, z);
    this.scene.add(roadGroup);
    
    this.roads.push({
      group: roadGroup,
      x, z, length, direction, lanes,
      bounds: this.getRoadBounds(x, z, length, direction, roadWidth)
    });

    return roadGroup;
  }

  getRoadBounds(x, z, length, direction, width) {
    if (direction === 'horizontal') {
      return {
        minX: x - length / 2, maxX: x + length / 2,
        minZ: z - width / 2, maxZ: z + width / 2
      };
    } else {
      return {
        minX: x - width / 2, maxX: x + width / 2,
        minZ: z - length / 2, maxZ: z + length / 2
      };
    }
  }

  createIntersection(x, z, size = 12) {
    const intersectionGroup = new THREE.Group();

    const geo = new THREE.PlaneGeometry(size, size);
    const mesh = new THREE.Mesh(geo, roadMaterial);
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    intersectionGroup.add(mesh);

    // Crosswalks
    const cwMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    for (let i = 0; i < 4; i++) {
      const cw = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 0.4),
        cwMaterial
      );
      cw.rotation.x = -Math.PI / 2;
      cw.position.y = 0.015;
      
      const angle = (i * Math.PI) / 2;
      const dist = size / 2 + 1;
      cw.position.x = Math.cos(angle) * dist;
      cw.position.z = Math.sin(angle) * dist;
      cw.rotation.z = -angle;
      intersectionGroup.add(cw);

      // Second stripe
      const cw2 = cw.clone();
      cw2.position.x = Math.cos(angle) * dist;
      cw2.position.z = Math.sin(angle) * dist;
      if (angle === 0) cw2.position.x += 1;
      else if (angle === Math.PI / 2) cw2.position.z += 1;
      else if (angle === Math.PI) cw2.position.x -= 1;
      else cw2.position.z -= 1;
      intersectionGroup.add(cw2);
    }

    intersectionGroup.position.set(x, 0.01, z);
    this.scene.add(intersectionGroup);
    
    this.intersections.push({ x, z, size });
    return intersectionGroup;
  }
}

export function generateGridRoads(scene, gridSize = 10, blockSize = 30, roadWidth = 5) {
  const network = new RoadNetwork(scene);
  const halfGrid = gridSize / 2;
  const spacing = blockSize + roadWidth;

  // Horizontal roads
  for (let i = 0; i <= gridSize; i++) {
    const z = (i - halfGrid) * spacing;
    network.createRoad(0, z, gridSize * spacing, 'horizontal', 2);
  }

  // Vertical roads
  for (let i = 0; i <= gridSize; i++) {
    const x = (i - halfGrid) * spacing;
    network.createRoad(x, 0, gridSize * spacing, 'vertical', 2);
  }

  // Intersections
  for (let i = 0; i <= gridSize; i++) {
    for (let j = 0; j <= gridSize; j++) {
      const x = (i - halfGrid) * spacing;
      const z = (j - halfGrid) * spacing;
      network.createIntersection(x, z, roadWidth);
    }
  }

  return network;
}

