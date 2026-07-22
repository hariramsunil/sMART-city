import * as THREE from 'three';
import { Vehicle } from './vehicleManager.js';

export class EmergencyVehicle extends Vehicle {
  constructor(scene, x, z, type = 'ambulance') {
    super(scene, x, z, type === 'ambulance' ? 0xffffff : 0x0044ff, type);
    this.maxSpeed = 5 + Math.random() * 3;
    this.sirenActive = true;
    this.sirenTimer = 0;
    this.type = type;

    // Emergency lights
    this.createEmergencyLights(type);
  }

  createEmergencyLights(type) {
    const colors = type === 'ambulance' ? [0xff0000, 0x0000ff] : [0xff0000, 0xff0000];
    
    for (let i = 0; i < 2; i++) {
      const lightMat = new THREE.MeshStandardMaterial({
        color: colors[i],
        emissive: colors[i],
        emissiveIntensity: 1,
      });
      const lightBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.1, 0.15),
        lightMat
      );
      lightBar.position.set(0, 1.1, (i - 0.5) * 0.5);
      this.group.add(lightBar);
    }
  }

  update(delta, trafficLights) {
    super.update(delta, null); // Ignore traffic lights

    // Flashing lights
    this.sirenTimer += delta * 10;
    const flash = Math.sin(this.sirenTimer) > 0;
    
    this.group.children.forEach(child => {
      if (child.isMesh && child.material && child.material.emissive) {
        if (child.material.color.getHex() === 0xff0000 || child.material.color.getHex() === 0x0000ff) {
          child.material.emissiveIntensity = flash ? 0 : 2;
        }
      }
    });
  }
}

export function spawnEmergencyVehicle(scene, vehicleManager, x, z) {
  const types = ['ambulance', 'police'];
  const type = types[Math.floor(Math.random() * types.length)];
  const vehicle = new EmergencyVehicle(scene, x, z, type);
  vehicleManager.vehicles.push(vehicle);
  return vehicle;
}

