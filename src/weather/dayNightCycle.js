import * as THREE from 'three';

export class DayNightCycle {
  constructor(scene, sunLight, ambientLight, hemisphereLight) {
    this.scene = scene;
    this.sunLight = sunLight;
    this.ambientLight = ambientLight;
    this.hemisphereLight = hemisphereLight;
    this.time = 10; // Start at 10 AM
    this.speed = 0.5; // Hours per second
    this.isNight = false;
  }

  update(delta) {
    this.time += delta * this.speed;
    if (this.time > 24) this.time -= 24;

    const hourAngle = (this.time / 24) * Math.PI * 2;
    const sunAngle = hourAngle - Math.PI / 2; // Offset to start at sunrise
    
    // Sun position
    const radius = 500;
    const sunX = Math.cos(sunAngle) * radius;
    const sunY = Math.sin(sunAngle) * radius;
    const sunZ = Math.cos(sunAngle) * radius * 0.5;
    
    if (this.sunLight) {
      this.sunLight.position.set(sunX, sunY, sunZ);
    }

    // Lighting based on time
    const dayFactor = Math.max(0, Math.sin(sunAngle));
    const nightFactor = 1 - dayFactor;

    // Sun intensity
    if (this.sunLight) {
      this.sunLight.intensity = 0.5 + dayFactor * 2.0;
    }

    // Ambient
    if (this.ambientLight) {
      const ambientIntensity = 0.1 + dayFactor * 0.5;
      this.ambientLight.intensity = ambientIntensity;
    }

    // Hemisphere
    if (this.hemisphereLight) {
      this.hemisphereLight.intensity = 0.2 + dayFactor * 0.5;
    }

    // Sky color
    const skyColor = new THREE.Color();
    if (dayFactor > 0.5) {
      // Day sky
      skyColor.setHSL(0.55, 0.4, 0.5 + dayFactor * 0.3);
    } else if (dayFactor > 0.1) {
      // Sunrise/sunset
      skyColor.setHSL(0.08, 0.6, 0.3 + dayFactor * 0.4);
    } else {
      // Night sky
      skyColor.setHSL(0.65, 0.3, 0.05);
    }
    this.scene.background = skyColor;

    // Fog
    if (this.scene.fog) {
      this.scene.fog.color.copy(skyColor);
    }

    // Determine if night for lighting effects
    this.isNight = dayFactor < 0.3;
  }

  setTime(hour) {
    this.time = Math.max(0, Math.min(24, hour));
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  getTime() {
    return this.time;
  }

  getFormattedTime() {
    const hours = Math.floor(this.time);
    const minutes = Math.floor((this.time - hours) * 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }
}

