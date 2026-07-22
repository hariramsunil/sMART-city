/**
 * A* Pathfinding for traffic and pedestrian AI
 */
export class PathNode {
  constructor(x, z, walkable = true) {
    this.x = x;
    this.z = z;
    this.walkable = walkable;
    this.g = 0;
    this.h = 0;
    this.f = 0;
    this.parent = null;
  }
}

export class PathfindingGrid {
  constructor(width, depth, cellSize = 10) {
    this.width = width;
    this.depth = depth;
    this.cellSize = cellSize;
    this.grid = [];
    this.init();
  }

  init() {
    for (let z = 0; z < this.depth; z++) {
      this.grid[z] = [];
      for (let x = 0; x < this.width; x++) {
        this.grid[z][x] = new PathNode(x, z, true);
      }
    }
  }

  getNode(x, z) {
    if (x < 0 || x >= this.width || z < 0 || z >= this.depth) return null;
    return this.grid[z][x];
  }

  setWalkable(x, z, walkable) {
    const node = this.getNode(x, z);
    if (node) node.walkable = walkable;
  }

  getNeighbors(node) {
    const neighbors = [];
    const dirs = [[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]];
    
    for (const [dx, dz] of dirs) {
      const nx = node.x + dx;
      const nz = node.z + dz;
      const neighbor = this.getNode(nx, nz);
      if (neighbor && neighbor.walkable) {
        neighbors.push(neighbor);
      }
    }
    return neighbors;
  }

  heuristic(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
  }

  findPath(startX, startZ, endX, endZ) {
    const start = this.getNode(
      Math.floor(startX / this.cellSize),
      Math.floor(startZ / this.cellSize)
    );
    const end = this.getNode(
      Math.floor(endX / this.cellSize),
      Math.floor(endZ / this.cellSize)
    );
    
    if (!start || !end) return [];

    const openSet = [start];
    const closedSet = new Set();
    
    start.g = 0;
    start.h = this.heuristic(start, end);
    start.f = start.h;

    while (openSet.length > 0) {
      let current = openSet[0];
      let currentIdx = 0;
      
      for (let i = 1; i < openSet.length; i++) {
        if (openSet[i].f < current.f) {
          current = openSet[i];
          currentIdx = i;
        }
      }

      if (current === end) {
        const path = [];
        let temp = current;
        while (temp) {
          path.push({
            x: temp.x * this.cellSize + this.cellSize / 2,
            z: temp.z * this.cellSize + this.cellSize / 2
          });
          temp = temp.parent;
        }
        return path.reverse();
      }

      openSet.splice(currentIdx, 1);
      closedSet.add(current);

      for (const neighbor of this.getNeighbors(current)) {
        if (closedSet.has(neighbor)) continue;

        const tentativeG = current.g + this.heuristic(current, neighbor);
        
        if (tentativeG < neighbor.g || !openSet.includes(neighbor)) {
          neighbor.g = tentativeG;
          neighbor.h = this.heuristic(neighbor, end);
          neighbor.f = neighbor.g + neighbor.h;
          neighbor.parent = current;
          
          if (!openSet.includes(neighbor)) {
            openSet.push(neighbor);
          }
        }
      }
    }
    
    return [];
  }
}

