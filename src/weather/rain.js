import * as THREE from 'three';

export class RainSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = null;
    this.count = 5000;
    this.active = false;
    this.intensity = 1;
  }

  init() {
    const positions = new Float32Array(this.count * 3);
    const velocities = new Float32Array(this.count);

    for (let i = 0; i < this.count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 600;
      positions[i * 3 + 1] = Math.random() * 200;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 600;
      velocities[i] = 50 + Math.random() * 50;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 1));

    const material = new THREE.PointsMaterial({
      color: 0xaaccff,
      size: 0.3,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.particles = new THREE.Points(geometry, material);
    this.particles.visible = false;
    this.scene.add(this.particles);
  }

  start() {
    this.active = true;
    if (this.particles) this.particles.visible = true;
  }

  stop() {
    this.active = false;
    if (this.particles) this.particles.visible = false;
  }

  setIntensity(intensity) {
    this.intensity = Math.max(0, Math.min(1, intensity));
    if (this.particles) {
      this.particles.material.opacity = 0.1 + this.intensity * 0.5;
    }
  }

  update(delta) {
    if (!this.active || !this.particles) return;

    const positions = this.particles.geometry.attributes.position.array;
    const velocities = this.particles.geometry.attributes.velocity.array;

    for (let i = 0; i < this.count; i++) {
      positions[i * 3 + 1] -= velocities[i] * delta * this.intensity;
      positions[i * 3] -= 10 * delta * this.intensity; // Wind effect

      if (positions[i * 3 + 1] < -5) {
        positions[i * 3 + 1] = 150 + Math.random() * 50;
        positions[i * 3] = (Math.random() - 0.5) * 600;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 600;
      }

      if (positions[i * 3] < -300) positions[i * 3] = 300;
      if (positions[i * 3] > 300) positions[i * 3] = -300;
    }

    this.particles.geometry.attributes.position.needsUpdate = true;
  }
}

