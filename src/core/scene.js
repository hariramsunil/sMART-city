import * as THREE from 'three';

let scene, fog;

export function initScene() {
  scene = new THREE.Scene();
  
  // Fog
  fog = new THREE.FogExp2(0x87ceeb, 0.0008);
  scene.fog = fog;
  
  scene.background = new THREE.Color(0x87ceeb);
  
  return scene;
}

export function getScene() {
  return scene;
}

export function setFogDensity(density) {
  if (fog) fog.density = density;
}

export function setBackgroundColor(color) {
  if (scene) scene.background = new THREE.Color(color);
}

