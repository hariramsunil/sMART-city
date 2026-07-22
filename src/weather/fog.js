import * as THREE from 'three';

export class FogSystem {
  constructor(scene) {
    this.scene = scene;
    this.type = 'none'; // none, light, medium, heavy
    this.density = 0.0008;
  }

  setFog(type) {
    this.type = type;
    
    switch (type) {
      case 'none':
        this.scene.fog = null;
        this.density = 0;
        break;
      case 'light':
        this.scene.fog = new THREE.FogExp2(0xcccccc, 0.0008);
        this.density = 0.0008;
        break;
      case 'medium':
        this.scene.fog = new THREE.FogExp2(0xbbbbbb, 0.002);
        this.density = 0.002;
        break;
      case 'heavy':
        this.scene.fog = new THREE.FogExp2(0x999999, 0.005);
        this.density = 0.005;
        break;
    }
  }

  update(delta) {
    // Animate fog density slightly for dynamic feel
    if (this.type !== 'none' && this.scene.fog) {
      // Fog stays stable, no animation needed
    }
  }
}

