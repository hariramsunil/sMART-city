import * as THREE from 'three';
import { RoadNetwork } from './roads.js';
import { BuildingGenerator } from './buildings.js';
import { createTerrain } from '../environment/terrain.js';
import { SimplexNoise } from '../utilities/noise.js';

export class CityGenerator {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.config = {
      gridSize: 10,
      blockSize: 30,
      roadWidth: 5,
      noise: new SimplexNoise(42),
      ...config
    };
    
    this.roadNetwork = null;
    this.buildingGenerator = null;
    this.blocks = [];
  }

  generate() {
    const { gridSize, blockSize, roadWidth } = this.config;
    const spacing = blockSize + roadWidth;
    const halfGrid = gridSize / 2;

    // Create road network
    this.roadNetwork = new RoadNetwork(this.scene);
    
    for (let i = 0; i <= gridSize; i++) {
      const z = (i - halfGrid) * spacing;
      this.roadNetwork.createRoad(0, z, gridSize * spacing, 'horizontal', 2);
    }
    for (let i = 0; i <= gridSize; i++) {
      const x = (i - halfGrid) * spacing;
      this.roadNetwork.createRoad(x, 0, gridSize * spacing, 'vertical', 2);
    }
    for (let i = 0; i <= gridSize; i++) {
      for (let j = 0; j <= gridSize; j++) {
        const x = (i - halfGrid) * spacing;
        const z = (j - halfGrid) * spacing;
        this.roadNetwork.createIntersection(x, z, roadWidth);
      }
    }

    // Create building generator
    this.buildingGenerator = new BuildingGenerator(this.scene);

    // Generate buildings in each block
    for (let i = 0; i < gridSize; i++) {
      for (let j = 0; j < gridSize; j++) {
        const blockX = (i - halfGrid) * spacing + spacing / 2;
        const blockZ = (j - halfGrid) * spacing + spacing / 2;
        
        this.generateBlock(blockX, blockZ, blockSize, i, j, gridSize);
      }
    }

    return this;
  }

  generateBlock(centerX, centerZ, blockSize, gridI, gridJ, gridSize) {
    const noise = this.config.noise;
    const n = noise.fbm(gridI * 0.3, gridJ * 0.3, 3);
    
    // Determine district type based on noise and position
    let districtType = 'mixed';
    const distFromCenter = Math.sqrt(gridI * gridI + gridJ * gridJ);
    
    if (distFromCenter < gridSize * 0.2) {
      districtType = 'commercial';
    } else if (n > 0.2) {
      districtType = 'residential';
    } else if (n < -0.2) {
      districtType = 'industrial';
    } else {
      districtType = 'mixed';
    }

    // Leave some blocks as parks
    const parkNoise = noise.fbm(gridI * 0.5 + 100, gridJ * 0.5 + 100, 2);
    if (parkNoise > 0.4) {
      this.createPark(centerX, centerZ, blockSize);
      return;
    }

    const margin = 2;
    const usableSize = blockSize - margin * 2;
    
    switch (districtType) {
      case 'commercial':
        this.generateCommercialBlock(centerX, centerZ, usableSize);
        break;
      case 'residential':
        this.generateResidentialBlock(centerX, centerZ, usableSize);
        break;
      case 'industrial':
        this.generateIndustrialBlock(centerX, centerZ, usableSize);
        break;
      default:
        this.generateMixedBlock(centerX, centerZ, usableSize);
    }
  }

  generateCommercialBlock(cx, cz, size) {
    const bg = this.buildingGenerator;
    const numBuildings = 2 + Math.floor(Math.random() * 3);
    
    for (let i = 0; i < numBuildings; i++) {
      const bw = 8 + Math.random() * 12;
      const bd = 8 + Math.random() * 12;
      const bh = 15 + Math.random() * 35;
      const x = cx + (Math.random() - 0.5) * (size - bw);
      const z = cz + (Math.random() - 0.5) * (size - bd);
      
      if (bh > 30) {
        bg.createSkyscraper(x, z, bw, bd, bh);
      } else {
        bg.createBuilding(x, z, bw, bd, bh, 0x6688aa);
      }
    }
  }

  generateResidentialBlock(cx, cz, size) {
    const bg = this.buildingGenerator;
    const numHouses = 4 + Math.floor(Math.random() * 6);
    
    // Apartment buildings
    const numApartments = Math.floor(Math.random() * 3);
    for (let i = 0; i < numApartments; i++) {
      const bw = 10 + Math.random() * 8;
      const bd = 8 + Math.random() * 6;
      const bh = 8 + Math.random() * 10;
      const x = cx + (Math.random() - 0.5) * (size - bw);
      const z = cz + (Math.random() - 0.5) * (size - bd);
      bg.createBuilding(x, z, bw, bd, bh, 0xaa8866);
    }

    // Houses
    for (let i = 0; i < numHouses; i++) {
      const hw = 4 + Math.random() * 3;
      const hd = 4 + Math.random() * 3;
      const x = cx + (Math.random() - 0.5) * (size - hw - 2);
      const z = cz + (Math.random() - 0.5) * (size - hd - 2);
      bg.createHouse(x, z, hw, hd);
    }
  }

  generateIndustrialBlock(cx, cz, size) {
    const bg = this.buildingGenerator;
    const numBuildings = 2 + Math.floor(Math.random() * 3);
    
    for (let i = 0; i < numBuildings; i++) {
      const bw = 12 + Math.random() * 15;
      const bd = 12 + Math.random() * 15;
      const bh = 6 + Math.random() * 8;
      const x = cx + (Math.random() - 0.5) * (size - bw);
      const z = cz + (Math.random() - 0.5) * (size - bd);
      bg.createBuilding(x, z, bw, bd, bh, 0x666666);
    }
  }

  generateMixedBlock(cx, cz, size) {
    if (Math.random() > 0.5) {
      this.generateCommercialBlock(cx, cz, size);
    } else {
      this.generateResidentialBlock(cx, cz, size);
    }
  }

  createPark(cx, cz, size) {
    // Grass
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x44aa44,
      roughness: 0.9,
      metalness: 0,
    });
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(size * 0.9, size * 0.9),
      grassMat
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(cx, 0.01, cz);
    this.scene.add(grass);

    // Trees in park
    const bg = this.buildingGenerator;
    const numTrees = 3 + Math.floor(Math.random() * 5);
    for (let i = 0; i < numTrees; i++) {
      const treeX = cx + (Math.random() - 0.5) * size * 0.6;
      const treeZ = cz + (Math.random() - 0.5) * size * 0.6;
      
      // Tree trunk
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x664422 });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 2), trunkMat);
      trunk.position.set(treeX, 1, treeZ);
      trunk.castShadow = true;
      this.scene.add(trunk);

      // Tree foliage
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x22aa22 });
      const leaves = new THREE.Mesh(new THREE.SphereGeometry(1.5, 6, 6), leafMat);
      leaves.position.set(treeX, 3, treeZ);
      leaves.castShadow = true;
      this.scene.add(leaves);
    }
  }

  getRoadNetwork() {
    return this.roadNetwork;
  }

  getBuildingGenerator() {
    return this.buildingGenerator;
  }
}

