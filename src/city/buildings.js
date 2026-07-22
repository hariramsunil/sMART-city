import * as THREE from 'three';

const buildingColors = [
  0x4a4a4a, 0x6b6b6b, 0x8a8a8a, 0x5a5a5a,
  0x7a7a7a, 0x9a9a9a, 0xaaaaaa, 0xbbbbbb
];

const accentColors = [
  0x4488aa, 0x66aacc, 0x8844aa, 0xaa66cc,
  0x44aa88, 0x66ccaa, 0xaa8844, 0xccaa66
];

const windowMaterial = new THREE.MeshStandardMaterial({
  color: 0x88ccff,
  emissive: 0x224466,
  emissiveIntensity: 0.3,
  metalness: 0.1,
  roughness: 0.2,
  transparent: true,
  opacity: 0.8,
});

const glassMaterial = new THREE.MeshStandardMaterial({
  color: 0x88ddff,
  emissive: 0x224466,
  emissiveIntensity: 0.2,
  metalness: 0.8,
  roughness: 0.1,
  transparent: true,
  opacity: 0.6,
});

export class BuildingGenerator {
  constructor(scene) {
    this.scene = scene;
    this.buildings = [];
  }

  createBuilding(x, z, width, depth, height, color = null) {
    const group = new THREE.Group();
    
    // Main body
    const bodyColor = color || buildingColors[Math.floor(Math.random() * buildingColors.length)];
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.6,
      metalness: 0.3,
    });

    const bodyGeo = new THREE.BoxGeometry(width, height, depth);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Windows
    const windowRows = Math.floor(height / 3);
    const windowColsX = Math.floor(width / 2);
    const windowColsZ = Math.floor(depth / 2);

    for (let row = 0; row < windowRows; row++) {
      for (let col = 0; col < windowColsX; col++) {
        if (Math.random() > 0.7) continue;
        const win = new THREE.Mesh(
          new THREE.PlaneGeometry(0.6, 0.8),
          windowMaterial
        );
        const wx = (col - windowColsX / 2 + 0.5) * 2;
        const wy = (row + 0.5) * 3 + 1;
        win.position.set(wx, wy, depth / 2 + 0.01);
        group.add(win);

        // Back side window
        const winBack = win.clone();
        winBack.position.z = -depth / 2 - 0.01;
        winBack.rotation.y = Math.PI;
        group.add(winBack);
      }

      for (let col = 0; col < windowColsZ; col++) {
        if (Math.random() > 0.7) continue;
        const win = new THREE.Mesh(
          new THREE.PlaneGeometry(0.6, 0.8),
          windowMaterial
        );
        const wz = (col - windowColsZ / 2 + 0.5) * 2;
        const wy = (row + 0.5) * 3 + 1;
        win.position.set(width / 2 + 0.01, wy, wz);
        win.rotation.y = Math.PI / 2;
        group.add(win);

        const winBack = win.clone();
        winBack.position.x = -width / 2 - 0.01;
        winBack.rotation.y = -Math.PI / 2;
        group.add(winBack);
      }
    }

    // Roof
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.9,
      metalness: 0.1,
    });
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(width * 1.02, 0.3, depth * 1.02),
      roofMat
    );
    roof.position.y = height + 0.15;
    group.add(roof);

    // Rooftop details (AC units, antennas)
    if (height > 10 && Math.random() > 0.5) {
      const acMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.8 });
      const acUnit = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.5, 1),
        acMat
      );
      acUnit.position.set(
        (Math.random() - 0.5) * width * 0.5,
        height + 0.5,
        (Math.random() - 0.5) * depth * 0.5
      );
      group.add(acUnit);
    }

    if (height > 20 && Math.random() > 0.7) {
      const antennaMat = new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.8, roughness: 0.2 });
      const antenna = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 2),
        antennaMat
      );
      antenna.position.set(
        (Math.random() - 0.5) * width * 0.5,
        height + 1,
        (Math.random() - 0.5) * depth * 0.5
      );
      group.add(antenna);
    }

    group.position.set(x, 0, z);
    this.scene.add(group);

    this.buildings.push({
      group,
      x, z, width, depth, height,
      bounds: {
        minX: x - width / 2, maxX: x + width / 2,
        minZ: z - depth / 2, maxZ: z + depth / 2
      }
    });

    return group;
  }

  createSkyscraper(x, z, width, depth, height) {
    const group = new THREE.Group();
    const floors = Math.floor(height / 3.5);

    // Glass curtain wall (main shaft)
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x88ddff,
      emissive: 0x224466,
      emissiveIntensity: 0.1,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.7,
    });

    const mainBody = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      glassMat
    );
    mainBody.position.y = height / 2;
    mainBody.castShadow = true;
    group.add(mainBody);

    // Floor separators
    const sepMat = new THREE.MeshStandardMaterial({ color: 0x446688, metalness: 0.5, roughness: 0.3 });
    for (let i = 0; i < floors; i++) {
      const sep = new THREE.Mesh(
        new THREE.BoxGeometry(width * 1.02, 0.1, depth * 1.02),
        sepMat
      );
      sep.position.y = i * 3.5 + 1.5;
      group.add(sep);
    }

    // Crown/spire
    if (Math.random() > 0.5) {
      const crownMat = new THREE.MeshStandardMaterial({
        color: 0xccddff,
        metalness: 0.8,
        roughness: 0.2,
        emissive: 0x2244aa,
        emissiveIntensity: 0.2,
      });
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(width * 0.3, width * 0.1, height * 0.15, 8),
        crownMat
      );
      crown.position.y = height + height * 0.075;
      group.add(crown);

      // Antenna
      const antMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.1 });
      const ant = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.2, height * 0.2),
        antMat
      );
      ant.position.y = height + height * 0.2;
      group.add(ant);
    }

    group.position.set(x, 0, z);
    this.scene.add(group);

    this.buildings.push({
      group, x, z, width, depth, height, type: 'skyscraper',
      bounds: {
        minX: x - width / 2, maxX: x + width / 2,
        minZ: z - depth / 2, maxZ: z + depth / 2
      }
    });

    return group;
  }

  createHouse(x, z, width, depth) {
    const height = 3 + Math.random() * 2;
    const group = new THREE.Group();

    // House body
    const houseColor = new THREE.Color().setHSL(0.08 + Math.random() * 0.05, 0.3, 0.4 + Math.random() * 0.3);
    const wallMat = new THREE.MeshStandardMaterial({ color: houseColor, roughness: 0.7 });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      wallMat
    );
    body.position.y = height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Roof
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x884422 + Math.floor(Math.random() * 0x333333),
      roughness: 0.8,
    });
    const roofShape = new THREE.Shape();
    const rw = width * 0.6;
    const rd = depth * 0.6;
    roofShape.moveTo(-rw, -rd);
    roofShape.lineTo(rw, -rd);
    roofShape.lineTo(rw, rd);
    roofShape.lineTo(-rw, rd);
    roofShape.lineTo(-rw, -rd);
    
    const extrudeSettings = { depth: 0.2, bevelEnabled: false };
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, extrudeSettings);
    const roofMesh = new THREE.Mesh(roofGeo, roofMat);
    roofMesh.position.set(0, height, 0);
    roofMesh.rotation.x = -Math.PI / 2;
    roofMesh.position.z += depth * 0.3;
    group.add(roofMesh);

    // Door
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x553322, roughness: 0.9 });
    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 1.5),
      doorMat
    );
    door.position.set(0, 0.8, depth / 2 + 0.01);
    group.add(door);

    // Windows
    const winMat = new THREE.MeshStandardMaterial({
      color: 0x88ccff,
      emissive: 0x224466,
      emissiveIntensity: 0.2,
      metalness: 0.1,
      roughness: 0.2,
      transparent: true,
      opacity: 0.7,
    });
    
    for (let i = -1; i <= 1; i += 2) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), winMat);
      win.position.set(i * 1.2, 1.8, depth / 2 + 0.01);
      group.add(win);
    }

    group.position.set(x, 0, z);
    this.scene.add(group);

    this.buildings.push({
      group, x, z, width, depth, height, type: 'house',
      bounds: {
        minX: x - width / 2, maxX: x + width / 2,
        minZ: z - depth / 2, maxZ: z + depth / 2
      }
    });

    return group;
  }

  getBuildings() {
    return this.buildings;
  }
}

