export class CrowdAI {
  constructor(pedestrianManager) {
    this.pedestrianManager = pedestrianManager;
    this.destinations = [];
    this.spawnTimer = 0;
    this.maxPedestrians = 60;
  }

  addDestination(x, z) {
    this.destinations.push({ x, z });
  }

  update(delta) {
    this.spawnTimer += delta;

    // Periodically spawn new pedestrians if under max
    if (this.spawnTimer > 3 && this.pedestrianManager.getCount() < this.maxPedestrians) {
      this.spawnTimer = 0;
      
      if (this.destinations.length >= 2) {
        const start = this.destinations[Math.floor(Math.random() * this.destinations.length)];
        const end = this.destinations[Math.floor(Math.random() * this.destinations.length)];
        
        const ped = this.pedestrianManager.spawnPedestrian(start.x, start.z);
        
        // Create simple walking path
        const path = [];
        const steps = 5 + Math.floor(Math.random() * 5);
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          path.push({
            x: start.x + (end.x - start.x) * t + (Math.random() - 0.5) * 5,
            z: start.z + (end.z - start.z) * t + (Math.random() - 0.5) * 5,
          });
        }
        ped.setPath(path);
      }
    }

    // Update all pedestrians
    this.pedestrianManager.update(delta);
  }
}

