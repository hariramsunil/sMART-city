import * as THREE from 'three';

let camera;

export function initCamera() {
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 2000);
  camera.position.set(200, 150, 250);
  camera.lookAt(0, 0, 0);
  return camera;
}

export function getCamera() {
  return camera;
}

export function onResize() {
  if (camera) {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
}

