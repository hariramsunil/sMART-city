import * as THREE from 'three';

export class CloudSystem {
  constructor(scene) {
    this.scene = scene;
    this.clouds = [];
    this.count = 30;
    this.speed = 2;
    this.active = true;
  }

  init() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6,
      metalness: 0,
      transparent: true,
      opacity: 0.6,
    });

    for (let i = 0; i < this.count; i++) {
      const group = new THREE.Group();
      const numPuffs = 3 + Math.floor(Math.random() * 5);

      for (let j = 0; j < numPuffs; j++) {
        const size = 5 + Math.random() * 15;
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(size, 7, 7),
          cloudMat
        );
        puff.position.set(
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 3,
          (Math.random() - 0.5) * 10
        );
        puff.scale.y = 0.4 + Math.random() * 0.3;
        group.add(puff);
      }

      group.position.set(
        (Math.random() - 0.5) * 600,
        80 + Math.random() * 40,
        (Math.random() - 0.5) * 600
      );

      group.userData = {
        speed: 0.5 + Math.random(),
        startX: group.position.x,
        rangeX: 200 + Math.random() * 200,
      };

      this.scene.add(group);
      this.clouds.push(group);
    }
  }

  update(delta) {
    if (!this.active) return;

    for (const cloud of this.clouds) {
      const { speed, startX, rangeX } = cloud.userData;
      cloud.position.x += speed * delta;
      
      if (cloud.position.x > startX + rangeX) {
        cloud.position.x = startX - rangeX;
      }
    }
  }

  setOpacity(opacity) {
    for (const cloud of this.clouds) {
      cloud.children.forEach(child => {
        if (child.isMesh) {
          child.material.opacity = 0.2 + opacity * 0.6;
        }
      });
    }
  }

  toggle() {
    this.active = !this.active;
    this.clouds.forEach(c => c.visible = this.active);
  }
}

