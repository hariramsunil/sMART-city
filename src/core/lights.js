import * as THREE from 'three';

let sunLight, ambientLight, hemisphereLight;

export function initLights(scene) {
  // Ambient light
  ambientLight = new THREE.AmbientLight(0x404060, 0.5);
  scene.add(ambientLight);

  // Hemisphere light
  hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x3a7bd5, 0.6);
  scene.add(hemisphereLight);

  // Sun light
  sunLight = new THREE.DirectionalLight(0xffeebb, 2.0);
  sunLight.position.set(200, 300, 100);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 4096;
  sunLight.shadow.mapSize.height = 4096;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 800;
  sunLight.shadow.camera.left = -300;
  sunLight.shadow.camera.right = 300;
  sunLight.shadow.camera.top = 300;
  sunLight.shadow.camera.bottom = -300;
  sunLight.shadow.bias = -0.001;
  scene.add(sunLight);

  const target = new THREE.Object3D();
  target.position.set(0, 0, 0);
  scene.add(target);
  sunLight.target = target;

  return { sunLight, ambientLight, hemisphereLight };
}

export function setSunIntensity(intensity) {
  if (sunLight) sunLight.intensity = intensity;
}

export function setSunColor(color) {
  if (sunLight) sunLight.color.set(color);
}

export function setSunPosition(x, y, z) {
  if (sunLight) sunLight.position.set(x, y, z);
}

export function setAmbientIntensity(intensity) {
  if (ambientLight) ambientLight.intensity = intensity;
}

export function getSunLight() {
  return sunLight;
}

