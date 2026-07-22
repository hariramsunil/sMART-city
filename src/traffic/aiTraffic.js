import * as THREE from 'three';
import { checkBuildingCollision } from '../utilities/collision.js';
import { PathfindingGrid } from '../utilities/pathfinding.js';

export class TrafficAI {
  constructor(scene, roadNetwork, buildings) {
    this.scene = scene;
    this.roadNetwork = roadNetwork;
    this.buildings = buildings;
    this.grid = new PathfindingGrid(100, 100, 8);
    this.agents = [];
    
    this.initGrid();
  }

  initGrid() {
    // Mark building positions as non-walkable
    for (const building of this.buildings) {
      const minX = Math.floor(building.bounds.minX / this.grid.cellSize);
      const maxX = Math.floor(building.bounds.maxX / this.grid.cellSize);
      const minZ = Math.floor(building.bounds.minZ / this.grid.cellSize);
      const maxZ = Math.floor(building.bounds.maxZ / this.grid.cellSize);
      
      for (let x = minX; x <= maxX; x++) {
        for (let z = minZ; z <= maxZ; z++) {
          this.grid.setWalkable(x, z, false);
        }
      }
    }
  }

  requestPath(startX, startZ, endX, endZ) {
    return this.grid.findPath(startX, startZ, endX, endZ);
  }

  getRandomDestination() {
    const buildings = this.buildings;
    if (buildings.length === 0) return { x: 0, z: 0 };
    
    const b = buildings[Math.floor(Math.random() * buildings.length)];
    return { x: b.x, z: b.z };
  }

  update(delta) {
    // Update agent behaviors
    for (const agent of this.agents) {
      if (agent.path && agent.path.length > 0) {
        const target = agent.path[agent.pathIndex];
        if (target) {
          const dx = target.x - agent.position.x;
          const dz = target.z - agent.position.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          
          if (dist < 2) {
            agent.pathIndex++;
            if (agent.pathIndex >= agent.path.length) {
              agent.path = [];
              // Request new path
              const dest = this.getRandomDestination();
              agent.path = this.requestPath(
                agent.position.x, agent.position.z,
                dest.x, dest.z
              );
              agent.pathIndex = 0;
            }
          }
        }
      }
    }
  }
}

