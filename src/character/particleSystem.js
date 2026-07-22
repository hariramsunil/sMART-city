import * as THREE from 'three';

export class ThrusterParticleSystem {
  constructor(scene, maxParticles = 200) {
    this.scene = scene;
    this.maxParticles = maxParticles;
    this.particles = [];
    
    // Geometry
    const geometry = new THREE.BufferGeometry();
    this.positions = new Float32Array(maxParticles * 3);
    this.colors = new Float32Array(maxParticles * 3);
    this.sizes = new Float32Array(maxParticles);
    this.opacities = new Float32Array(maxParticles);

    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1));

    // Create particle texture canvas
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.3, 'rgba(0, 220, 255, 0.8)');
    grad.addColorStop(0.7, 'rgba(120, 0, 255, 0.3)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const texture = new THREE.CanvasTexture(canvas);

    const material = new THREE.PointsMaterial({
      size: 1.2,
      map: texture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexColors: true,
    });

    this.pointCloud = new THREE.Points(geometry, material);
    this.scene.add(this.pointCloud);

    // Initialize pools
    for (let i = 0; i < maxParticles; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        size: 1,
        color: new THREE.Color(0x00f0ff),
      });
      this.positions[i * 3] = 0;
      this.positions[i * 3 + 1] = -9999;
      this.positions[i * 3 + 2] = 0;
      this.sizes[i] = 0;
    }
  }

  emit(position, velocity, isBoosting = false) {
    const p = this.particles.find((particle) => !particle.active);
    if (!p) return;

    p.active = true;
    p.life = 0;
    p.maxLife = 0.3 + Math.random() * 0.3;
    p.position.copy(position);
    p.velocity.copy(velocity).add(new THREE.Vector3(
      (Math.random() - 0.5) * 0.8,
      (Math.random() - 0.5) * 0.8,
      (Math.random() - 0.5) * 0.8
    ));

    if (isBoosting) {
      p.color.setHex(0xff00bb); // Hot magenta neon boost
      p.size = 2.5 + Math.random() * 1.5;
    } else {
      p.color.setHex(0x00f0ff); // Cyan hover energy
      p.size = 1.2 + Math.random() * 1.0;
    }
  }

  update(delta) {
    const posAttr = this.pointCloud.geometry.attributes.position;
    const colorAttr = this.pointCloud.geometry.attributes.color;
    const sizeAttr = this.pointCloud.geometry.attributes.size;

    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;

      p.life += delta;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.positions[i * 3 + 1] = -9999;
        this.sizes[i] = 0;
        continue;
      }

      const progress = p.life / p.maxLife;
      p.position.addScaledVector(p.velocity, delta * 8);

      this.positions[i * 3] = p.position.x;
      this.positions[i * 3 + 1] = p.position.y;
      this.positions[i * 3 + 2] = p.position.z;

      const fadeColor = p.color.clone().multiplyScalar(1 - progress);
      this.colors[i * 3] = fadeColor.r;
      this.colors[i * 3 + 1] = fadeColor.g;
      this.colors[i * 3 + 2] = fadeColor.b;

      this.sizes[i] = p.size * (1 - progress);
    }

    posAttr.needsUpdate = true;
    colorAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.pointCloud);
    this.pointCloud.geometry.dispose();
    this.pointCloud.material.dispose();
  }
}
