import * as THREE from 'three';

export class BusRoute {
  constructor(scene, roadNetwork) {
    this.scene = scene;
    this.roadNetwork = roadNetwork;
    this.buses = [];
    this.routePoints = [];
    this.generateRoute();
  }

  generateRoute() {
    const roads = this.roadNetwork.roads;
    if (roads.length < 4) return;

    // Create a circular route around the city
    const selected = [];
    const indices = [];
    for (let i = 0; i < roads.length; i += 3) {
      indices.push(i);
    }

    for (const idx of indices) {
      const road = roads[idx];
      const { x, z, length, direction } = road;
      
      if (direction === 'horizontal') {
        this.routePoints.push({ x: x - length / 2, z });
        this.routePoints.push({ x: x + length / 2, z });
      } else {
        this.routePoints.push({ x, z: z - length / 2 });
        this.routePoints.push({ x, z: z + length / 2 });
      }
    }
  }

  spawnBus(x, z) {
    const busMat = new THREE.MeshStandardMaterial({
      color: 0xff8800,
      roughness: 0.5,
      metalness: 0.3,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x88ccff,
      transparent: true,
      opacity: 0.6,
      metalness: 0.1,
    });
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0x222222,
      roughness: 0.9,
    });

    const group = new THREE.Group();

    // Main body
    const body = new THREE.Mesh(new THREE.BoxGeometry(4, 1.5, 1.3), busMat);
    body.position.y = 1;
    body.castShadow = true;
    group.add(body);

    // Windows
    for (let i = -1; i <= 1; i += 2) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), glassMat);
      win.position.set(i * 1.2, 1.1, 0.66);
      win.rotation.y = Math.PI / 2;
      group.add(win);
    }

    // Wheels
    for (let i = -1; i <= 1; i += 2) {
      for (let j = -1; j <= 1; j += 2) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.25, 0.15, 8),
          wheelMat
        );
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(i * 1.5, 0.25, j * 0.6);
        group.add(wheel);
      }
    }

    // Route sign
    const signMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.2), signMat);
    sign.position.set(0.5, 1.6, 0);
    sign.rotation.x = -0.3;
    group.add(sign);

    group.position.set(x, 0, z);
    this.scene.add(group);

    const bus = {
      group,
      routeIndex: 0,
      speed: 1.5 + Math.random() * 0.5,
    };

    this.buses.push(bus);
    return bus;
  }

  update(delta) {
    for (const bus of this.buses) {
      if (this.routePoints.length < 2) continue;

      const target = this.routePoints[bus.routeIndex];
      if (!target) { bus.routeIndex = 0; continue; }

      const pos = bus.group.position;
      const dx = target.x - pos.x;
      const dz = target.z - pos.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < 2) {
        bus.routeIndex = (bus.routeIndex + 1) % this.routePoints.length;
      } else {
        const dir = new THREE.Vector3(dx, 0, dz).normalize();
        pos.x += dir.x * bus.speed * delta;
        pos.z += dir.z * bus.speed * delta;
        bus.group.rotation.y = Math.atan2(dx, dz);
      }
    }
  }
}

