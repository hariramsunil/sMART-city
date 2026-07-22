import * as THREE from 'three';

const skinColors = [0xffccaa, 0xffddbb, 0xddaa88, 0xcc9966];
const clothingColors = [0x4488cc, 0xcc4444, 0x44cc44, 0xcccc44, 0x8844cc, 0x44cccc, 0xcc8844];

export class Pedestrian {
  constructor(scene, x, z) {
    this.scene = scene;
    this.speed = 1 + Math.random() * 2;
    this.group = new THREE.Group();
    this.destination = new THREE.Vector3(x, 0, z);
    this.path = [];
    this.pathIndex = 0;
    this.walkCycle = 0;
    this.stopped = false;
    this.stopTimer = 0;

    this.createMesh();
    this.group.position.set(x, 0, z);
    scene.add(this.group);
  }

  createMesh() {
    const skinMat = new THREE.MeshStandardMaterial({
      color: skinColors[Math.floor(Math.random() * skinColors.length)],
      roughness: 0.7,
    });
    const clothMat = new THREE.MeshStandardMaterial({
      color: clothingColors[Math.floor(Math.random() * clothingColors.length)],
      roughness: 0.6,
    });

    // Body
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.6, 6), clothMat);
    body.position.y = 0.5;
    body.castShadow = true;
    this.group.add(body);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), skinMat);
    head.position.y = 0.9;
    head.castShadow = true;
    this.group.add(head);

    // Legs
    this.legs = [];
    for (let i = -1; i <= 1; i += 2) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.05, 0.3, 4),
        new THREE.MeshStandardMaterial({ color: 0x334466, roughness: 0.8 })
      );
      leg.position.set(i * 0.08, 0.2, 0);
      this.group.add(leg);
      this.legs.push(leg);
    }

    // Arms
    this.arms = [];
    for (let i = -1; i <= 1; i += 2) {
      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.04, 0.3, 4),
        skinMat
      );
      arm.position.set(i * 0.15, 0.55, 0);
      this.group.add(arm);
      this.arms.push(arm);
    }
  }

  setPath(path) {
    this.path = path;
    this.pathIndex = 0;
  }

  setDestination(x, z) {
    this.destination.set(x, 0, z);
  }

  update(delta, trafficLights) {
    if (this.stopped) {
      this.stopTimer -= delta;
      if (this.stopTimer <= 0) this.stopped = false;
      return;
    }

    if (this.path.length > 1 && this.pathIndex < this.path.length - 1) {
      const target = this.path[this.pathIndex + 1];
      const pos = this.group.position;
      const dx = target.x - pos.x;
      const dz = target.z - pos.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < 0.5) {
        this.pathIndex++;
        if (this.pathIndex >= this.path.length - 1) {
          this.path = [];
          return;
        }
      }

      // Check crosswalks / traffic lights
      if (trafficLights) {
        for (const light of trafficLights) {
          const ldist = pos.distanceTo(new THREE.Vector3(light.position.x, 0, light.position.z));
          if (ldist < 5 && light.state === 'red') {
            this.stopped = true;
            this.stopTimer = 1;
            return;
          }
        }
      }

      // Move towards target
      const dir = new THREE.Vector3(dx, 0, dz).normalize();
      pos.x += dir.x * this.speed * delta;
      pos.z += dir.z * this.speed * delta;
      
      // Face direction
      const angle = Math.atan2(dx, dz);
      this.group.rotation.y = angle;

      // Walking animation
      this.walkCycle += delta * 5;
      this.legs[0].rotation.x = Math.sin(this.walkCycle) * 0.5;
      this.legs[1].rotation.x = Math.sin(this.walkCycle + Math.PI) * 0.5;
      this.arms[0].rotation.x = Math.sin(this.walkCycle + Math.PI) * 0.3;
      this.arms[1].rotation.x = Math.sin(this.walkCycle) * 0.3;
    }
  }

  dispose() {
    this.scene.remove(this.group);
  }
}

export class PedestrianManager {
  constructor(scene) {
    this.scene = scene;
    this.pedestrians = [];
  }

  spawnPedestrian(x, z) {
    const p = new Pedestrian(this.scene, x, z);
    this.pedestrians.push(p);
    return p;
  }

  spawnCrowd(centerX, centerZ, radius, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius;
      const x = centerX + Math.cos(angle) * dist;
      const z = centerZ + Math.sin(angle) * dist;
      this.spawnPedestrian(x, z);
    }
  }

  update(delta, trafficLights) {
    for (const p of this.pedestrians) {
      p.update(delta, trafficLights);
    }
  }

  getPedestrians() {
    return this.pedestrians;
  }

  getCount() {
    return this.pedestrians.length;
  }
}

