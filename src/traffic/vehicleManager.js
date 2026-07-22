import * as THREE from 'three';

const colors = [
  0xff4444, 0x44ff44, 0x4444ff, 0xffff44,
  0xff44ff, 0x44ffff, 0xff8800, 0x888888,
  0xffffff, 0x000000, 0xcc0000, 0x0066cc
];

export class Vehicle {
  constructor(scene, x, z, color = null, type = 'car') {
    this.scene = scene;
    this.speed = 0;
    this.maxSpeed = 2 + Math.random() * 3;
    this.acceleration = 0.1;
    this.direction = new THREE.Vector3(0, 0, 1);
    this.targetSpeed = 0;
    this.path = [];
    this.pathIndex = 0;
    this.type = type;
    this.stopped = false;
    this.stopTimer = 0;
    
    this.group = new THREE.Group();
    this.createMesh(color, type);
    this.group.position.set(x, 0, z);
    scene.add(this.group);
  }

  createMesh(color, type) {
    const c = color || colors[Math.floor(Math.random() * colors.length)];
    const bodyMat = new THREE.MeshStandardMaterial({
      color: c,
      roughness: 0.3,
      metalness: 0.6,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x88ccff,
      metalness: 0.1,
      roughness: 0.2,
      transparent: true,
      opacity: 0.6,
    });
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0x222222,
      roughness: 0.9,
    });

    if (type === 'car') {
      // Body — car faces +Z (length along Z, width along X)
      const body = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 1.8), bodyMat);
      body.position.y = 0.5;
      body.castShadow = true;
      this.group.add(body);

      // Cabin
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 1), glassMat);
      cabin.position.set(0, 0.9, -0.1);
      this.group.add(cabin);

      // Wheels
      for (let wi = -1; wi <= 1; wi += 2) {
        for (let wj = -1; wj <= 1; wj += 2) {
          const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.25, 0.25, 0.15, 8),
            wheelMat
          );
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(wi * 0.5, 0.25, wj * 0.6);
          this.group.add(wheel);
        }
      }
    } else if (type === 'bus') {
      // Bus faces +Z
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 3.5), bodyMat);
      body.position.y = 0.8;
      body.castShadow = true;
      this.group.add(body);

      // Windows along sides
      for (let si = -1; si <= 1; si += 2) {
        for (let sj = -1; sj <= 1; sj++) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.8), glassMat);
          win.position.set(si * 0.61, 0.9, sj * 0.8);
          win.rotation.y = si * Math.PI / 2;
          this.group.add(win);
        }
      }

      // Wheels
      for (let wi = -1; wi <= 1; wi += 2) {
        for (let wj = -1; wj <= 1; wj += 2) {
          const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.3, 0.3, 0.15, 8),
            wheelMat
          );
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(wi * 0.55, 0.25, wj * 1.2);
          this.group.add(wheel);
        }
      }
    } else if (type === 'truck') {
      // Truck faces +Z: cab at front (+Z), cargo at back (-Z)
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 1.2), bodyMat);
      cab.position.set(0, 0.5, 1.2);
      cab.castShadow = true;
      this.group.add(cab);

      const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 2),
        new THREE.MeshStandardMaterial({ color: 0x664422, roughness: 0.8 }));
      cargo.position.set(0, 0.7, -1);
      cargo.castShadow = true;
      this.group.add(cargo);

      for (let wi = -1; wi <= 1; wi += 2) {
        for (let wj = -1; wj <= 1; wj += 2) {
          const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.25, 0.25, 0.15, 8),
            wheelMat
          );
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(wi * 0.5, 0.25, wj * 1.2);
          this.group.add(wheel);
        }
      }
    }

    // Headlights at front (+Z)
    const lightMat = new THREE.MeshStandardMaterial({
      color: 0xffffcc,
      emissive: 0xffff88,
      emissiveIntensity: 0.5,
    });
    for (let i = -1; i <= 1; i += 2) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), lightMat);
      hl.position.set(i * 0.35, 0.4, 0.9);
      this.group.add(hl);
    }

    // Tail lights at back (-Z)
    const tailMat = new THREE.MeshStandardMaterial({
      color: 0xff0000,
      emissive: 0xff0000,
      emissiveIntensity: 0.3,
    });
    for (let i = -1; i <= 1; i += 2) {
      const tl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), tailMat);
      tl.position.set(i * 0.35, 0.4, -0.9);
      this.group.add(tl);
    }
  }

  setPath(path) {
    this.path = path;
    this.pathIndex = 0;
    if (path.length > 0) {
      const dx = path[1].x - path[0].x;
      const dz = path[1].z - path[0].z;
      this.direction.set(dx, 0, dz).normalize();
      this.lookAtDirection();
    }
  }

  lookAtDirection() {
    const angle = Math.atan2(this.direction.x, this.direction.z);
    this.group.rotation.y = angle;
  }

  update(delta, trafficLights) {
    if (this.stopped) {
      this.stopTimer -= delta;
      if (this.stopTimer <= 0) {
        this.stopped = false;
      }
      return;
    }

    // Check traffic lights
    if (trafficLights) {
      for (const light of trafficLights) {
        const dist = this.group.position.distanceTo(
          new THREE.Vector3(light.position.x, 0, light.position.z)
        );
        if (dist < 8 && light.state === 'red') {
          this.speed *= 0.9;
          if (this.speed < 0.1) {
            this.stopped = true;
            this.stopTimer = 1 + Math.random() * 2;
          }
          return;
        }
        if (dist < 8 && light.state === 'yellow') {
          this.speed *= 0.95;
        }
      }
    }

    // Follow path
    if (this.path.length > 1 && this.pathIndex < this.path.length - 1) {
      const target = this.path[this.pathIndex + 1];
      const pos = this.group.position;
      const dx = target.x - pos.x;
      const dz = target.z - pos.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < 1) {
        this.pathIndex++;
        if (this.pathIndex >= this.path.length - 1) {
          this.pathIndex = 0; // Loop
        }
        const nextTarget = this.path[this.pathIndex + 1] || this.path[1];
        const ndx = nextTarget.x - target.x;
        const ndz = nextTarget.z - target.z;
        this.direction.set(ndx, 0, ndz).normalize();
        this.lookAtDirection();
      }

      // Smooth acceleration
      this.targetSpeed = this.maxSpeed;
      this.speed += (this.targetSpeed - this.speed) * 0.05;
      this.speed = Math.max(0, Math.min(this.speed, this.maxSpeed));

      // Move
      this.group.position.x += this.direction.x * this.speed * delta;
      this.group.position.z += this.direction.z * this.speed * delta;
    }
  }

  dispose() {
    this.scene.remove(this.group);
  }
}

export class VehicleManager {
  constructor(scene) {
    this.scene = scene;
    this.vehicles = [];
  }

  spawnVehicle(x, z, color, type = 'car') {
    const vehicle = new Vehicle(this.scene, x, z, color, type);
    this.vehicles.push(vehicle);
    return vehicle;
  }

  spawnRandom(x, z) {
    const types = ['car', 'car', 'car', 'bus', 'truck'];
    const type = types[Math.floor(Math.random() * types.length)];
    return this.spawnVehicle(x, z, null, type);
  }

  update(delta, trafficLights) {
    for (const vehicle of this.vehicles) {
      vehicle.update(delta, trafficLights);
    }
  }

  getVehicles() {
    return this.vehicles;
  }

  getVehicleCount() {
    return this.vehicles.length;
  }
}

