import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let controls;
let currentCameraMode = 'thirdPerson'; // 'thirdPerson' | 'orbit'
let activeCamera;
let targetCharacter = null;

// Camera offset for third person follow
const cameraOffset = new THREE.Vector3(0, 8, -20);
const cameraLookOffset = new THREE.Vector3(0, 3, 0);

export function initControls(camera, renderer) {
  activeCamera = camera;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 5;
  controls.maxDistance = 600;
  controls.maxPolarAngle = Math.PI / 2.05;
  controls.target.set(0, 5, 0);
  controls.update();

  return controls;
}

export function setTargetCharacter(character) {
  targetCharacter = character;
}

export function toggleCameraMode() {
  currentCameraMode = currentCameraMode === 'thirdPerson' ? 'orbit' : 'thirdPerson';
  if (currentCameraMode === 'orbit' && targetCharacter) {
    const pos = targetCharacter.getPosition();
    controls.target.copy(pos);
    controls.enabled = true;
  } else if (currentCameraMode === 'thirdPerson') {
    controls.enabled = false;
  }
  return currentCameraMode;
}

export function getCameraMode() {
  return currentCameraMode;
}

export function getControls() {
  return controls;
}

export function updateControls(delta = 0.016) {
  if (currentCameraMode === 'thirdPerson' && targetCharacter && activeCamera) {
    controls.enabled = false;

    const charPos = targetCharacter.getPosition();
    const charRotY = targetCharacter.rotationY || 0;

    // Position camera behind character based on facing rotation
    const idealOffset = cameraOffset.clone();
    idealOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), charRotY);
    const idealCameraPos = charPos.clone().add(idealOffset);

    // Look at target position above character
    const idealLookAt = charPos.clone().add(cameraLookOffset);

    // Smoothly lerp camera position & target
    activeCamera.position.lerp(idealCameraPos, delta * 5.0);
    
    // Smooth camera lookAt target
    const currentTarget = controls.target.clone();
    currentTarget.lerp(idealLookAt, delta * 6.0);
    controls.target.copy(currentTarget);
    activeCamera.lookAt(currentTarget);

  } else if (controls && controls.enabled) {
    controls.update();
  }
}
