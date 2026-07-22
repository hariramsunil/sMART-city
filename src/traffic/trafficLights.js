import * as THREE from 'three';

export class TrafficLight {
  constructor(scene, x, z) {
    this.scene = scene;
    this.position = new THREE.Vector3(x, 3.5, z);
    this.state = 'green'; // green, yellow, red
    this.timer = 0;
    this.cycleTime = 8 + Math.random() * 4;
    this.group = new THREE.Group();
    
    this.createMesh();
    this.group.position.set(x, 0, z);
    scene.add(this.group);
  }

  createMesh() {
    // Pole
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x444444,
      roughness: 0.7,
      metalness: 0.3,
    });
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.15, 3.5, 6),
      poleMat
    );
    pole.position.y = 1.75;
    this.group.add(pole);

    // Signal housing
    const housingMat = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.5,
      metalness: 0.2,
    });
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.8, 0.4),
      housingMat
    );
    housing.position.y = 3.5;
    this.group.add(housing);

    // Lights
    this.bulbs = {};
    const bulbPositions = [
      { color: 0xff0000, y: 3.8, state: 'red' },
      { color: 0xffff00, y: 3.5, state: 'yellow' },
      { color: 0x00ff00, y: 3.2, state: 'green' },
    ];

    for (const bp of bulbPositions) {
      const bulbMat = new THREE.MeshStandardMaterial({
        color: bp.color,
        emissive: bp.color,
        emissiveIntensity: bp.state === this.state ? 1 : 0.1,
      });
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        bulbMat
      );
      bulb.position.set(0, bp.y, 0.25);
      this.group.add(bulb);
      this.bulbs[bp.state] = bulb;
    }

    // Arm
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.5),
      poleMat
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(0.25, 3.5, 0);
    this.group.add(arm);
  }

  update(delta) {
    this.timer += delta;
    
    if (this.timer >= this.cycleTime) {
      this.timer = 0;
      this.cycleState();
    }
  }

  cycleState() {
    if (this.state === 'green') {
      this.state = 'yellow';
    } else if (this.state === 'yellow') {
      this.state = 'red';
    } else {
      this.state = 'green';
    }

    // Update bulb emissive intensity
    for (const [state, bulb] of Object.entries(this.bulbs)) {
      bulb.material.emissiveIntensity = state === this.state ? 1 : 0.1;
    }
  }

  setState(state) {
    this.state = state;
    this.timer = 0;
    for (const [s, bulb] of Object.entries(this.bulbs)) {
      bulb.material.emissiveIntensity = s === state ? 1 : 0.1;
    }
  }
}

export function createTrafficLightSystem(scene, intersections) {
  const lights = [];
  for (const intersection of intersections) {
    const light = new TrafficLight(scene, intersection.x, intersection.z);
    // Stagger initial states
    if (lights.length % 2 === 0) {
      light.setState('red');
      light.timer = -3;
    } else if (lights.length % 3 === 0) {
      light.setState('yellow');
      light.timer = -5;
    }
    lights.push(light);
  }
  return lights;
}

