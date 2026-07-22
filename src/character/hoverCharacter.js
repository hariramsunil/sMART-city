import * as THREE from 'three';
import { ThrusterParticleSystem } from './particleSystem.js';
import { getHeightAt } from '../environment/terrain.js';
import { checkBuildingCollision } from '../utilities/collision.js';

export class HoverCharacter {
  constructor(scene, camera, options = {}) {
    this.scene = scene;
    this.camera = camera;

    // Movement parameters
    this.baseSpeed = options.speed || 28.0;
    this.boostMultiplier = 2.0;
    this.acceleration = 12.0;
    this.deceleration = 10.0;
    this.rotationSpeed = 8.0;

    // Hover altitude parameters
    this.targetAltitude = 3.5;
    this.minAltitude = 1.5;
    this.maxAltitude = 40.0;
    this.altitudeSpeed = 15.0;

    // Physics vectors
    this.position = new THREE.Vector3(0, 5, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.rotationY = 0;
    this.targetRotationY = 0;

    // Visual tilt rotation values
    this.pitch = 0; // forward/backward tilt
    this.roll = 0;  // left/right bank roll

    // Hover bobbing
    this.hoverTimer = 0;
    this.bobFrequency = 3.2;
    this.bobAmplitude = 0.35;

    // Input state
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      up: false,
      down: false,
      boost: false,
    };

    // Container Group
    this.group = new THREE.Group();
    this.meshGroup = new THREE.Group();
    this.group.add(this.meshGroup);
    this.scene.add(this.group);

    // Build Character Model & Ground FX
    this.createModel();
    this.createGroundGlow();

    // Particle System
    this.particles = new ThrusterParticleSystem(scene);

    // Setup Keyboard Listeners
    this.initEventListeners();
  }

  createModel() {
    // Materials
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.2,
    });

    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      metalness: 0.6,
      roughness: 0.3,
    });

    this.coreEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.8,
      roughness: 0.1,
    });

    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00f0ff,
      emissiveIntensity: 2.2,
      roughness: 0.1,
    });

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      emissive: 0x8b5cf6,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });

    // 1. Torso / Chassis
    const torsoGeo = new THREE.CylinderGeometry(0.5, 0.35, 1.2, 8);
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.y = 0.9;
    torso.castShadow = true;
    this.meshGroup.add(torso);

    // 2. Chest Armor Plate
    const chestGeo = new THREE.BoxGeometry(0.8, 0.7, 0.7);
    const chest = new THREE.Mesh(chestGeo, armorMat);
    chest.position.set(0, 1.0, 0.1);
    chest.castShadow = true;
    this.meshGroup.add(chest);

    // 3. Glowing Core Reactor
    const coreGeo = new THREE.SphereGeometry(0.28, 16, 16);
    this.coreMesh = new THREE.Mesh(coreGeo, this.coreEmissiveMat);
    this.coreMesh.position.set(0, 1.05, 0.4);
    this.meshGroup.add(this.coreMesh);

    // Point light inside core
    this.coreLight = new THREE.PointLight(0x06b6d4, 3.0, 12);
    this.coreLight.position.set(0, 1.05, 0.4);
    this.meshGroup.add(this.coreLight);

    // 4. Head & Glowing Visor Helmet
    const headGeo = new THREE.SphereGeometry(0.38, 16, 16);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.y = 1.85;
    head.castShadow = true;
    this.meshGroup.add(head);

    const visorGeo = new THREE.BoxGeometry(0.5, 0.16, 0.3);
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 1.9, 0.25);
    this.meshGroup.add(visor);

    // 5. Anti-Gravity Floating Ring (Base)
    const ringGeo = new THREE.TorusGeometry(0.95, 0.08, 12, 32);
    this.ringMesh = new THREE.Mesh(ringGeo, ringMat);
    this.ringMesh.rotation.x = Math.PI / 2;
    this.ringMesh.position.y = 0.2;
    this.meshGroup.add(this.ringMesh);

    // 6. Quad Hover Thrusters
    this.thrusterPositions = [];
    const thrusterGeo = new THREE.CylinderGeometry(0.18, 0.12, 0.5, 8);
    const nozzleMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00f0ff,
      emissiveIntensity: 2.5,
    });

    const offsets = [
      { x: -0.8, z: -0.6 },
      { x: 0.8, z: -0.6 },
      { x: -0.8, z: 0.6 },
      { x: 0.8, z: 0.6 },
    ];

    offsets.forEach((off) => {
      const pod = new THREE.Group();
      pod.position.set(off.x, 0.5, off.z);

      const podBody = new THREE.Mesh(thrusterGeo, bodyMat);
      podBody.castShadow = true;
      pod.add(podBody);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.15, 8), nozzleMat);
      nozzle.position.y = -0.28;
      pod.add(nozzle);

      // Connecting arm to body
      const armGeo = new THREE.BoxGeometry(0.4, 0.08, 0.08);
      const arm = new THREE.Mesh(armGeo, armorMat);
      arm.position.set(-off.x * 0.5, 0.2, -off.z * 0.5);
      pod.add(arm);

      this.meshGroup.add(pod);
      this.thrusterPositions.push(pod);
    });

    // Outer Glow Light
    this.hoverLight = new THREE.PointLight(0x8b5cf6, 2.0, 15);
    this.hoverLight.position.y = 0.2;
    this.meshGroup.add(this.hoverLight);
  }

  createGroundGlow() {
    // Downward projected aura ring on ground
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(6, 182, 212, 0.9)');
    grad.addColorStop(0.5, 'rgba(139, 92, 246, 0.4)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const texture = new THREE.CanvasTexture(canvas);
    const groundGeo = new THREE.PlaneGeometry(3.5, 3.5);
    const groundMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    this.groundAura = new THREE.Mesh(groundGeo, groundMat);
    this.groundAura.rotation.x = -Math.PI / 2;
    this.scene.add(this.groundAura);
  }

  initEventListeners() {
    const handleKey = (e, isDown) => {
      // Don't capture inputs if user is typing in input fields
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') this.keys.forward = isDown;
      if (code === 'KeyS' || code === 'ArrowDown') this.keys.backward = isDown;
      if (code === 'KeyA' || code === 'ArrowLeft') this.keys.left = isDown;
      if (code === 'KeyD' || code === 'ArrowRight') this.keys.right = isDown;
      if (code === 'Space') {
        this.keys.up = isDown;
        if (isDown) e.preventDefault();
      }
      if (code === 'KeyQ' || code === 'KeyE') this.keys.down = isDown;
      if (code === 'ShiftLeft' || code === 'ShiftRight') this.keys.boost = isDown;
    };

    window.addEventListener('keydown', (e) => handleKey(e, true));
    window.addEventListener('keyup', (e) => handleKey(e, false));
  }

  update(delta, cityBuildings = []) {
    if (delta > 0.1) delta = 0.1; // Cap delta on large frames

    // 1. Calculate Move Vector relative to Camera Facing Direction
    const cameraDirection = new THREE.Vector3();
    this.camera.getWorldDirection(cameraDirection);
    cameraDirection.y = 0;
    cameraDirection.normalize();

    const cameraRight = new THREE.Vector3();
    cameraRight.crossVectors(cameraDirection, new THREE.Vector3(0, 1, 0)).negate();

    const moveInput = new THREE.Vector3(0, 0, 0);
    if (this.keys.forward) moveInput.add(cameraDirection);
    if (this.keys.backward) moveInput.sub(cameraDirection);
    if (this.keys.right) moveInput.add(cameraRight);
    if (this.keys.left) moveInput.sub(cameraRight);

    const isMoving = moveInput.lengthSq() > 0.001;
    if (isMoving) moveInput.normalize();

    // 2. Altitude Control
    if (this.keys.up) {
      this.targetAltitude = Math.min(this.maxAltitude, this.targetAltitude + this.altitudeSpeed * delta);
    }
    if (this.keys.down) {
      this.targetAltitude = Math.max(this.minAltitude, this.targetAltitude - this.altitudeSpeed * delta);
    }

    // 3. Target Speed & Acceleration Physics
    const currentSpeedMultiplier = this.keys.boost ? this.boostMultiplier : 1.0;
    const targetSpeed = isMoving ? this.baseSpeed * currentSpeedMultiplier : 0.0;

    // Apply linear acceleration / friction damping
    const targetVelocity = moveInput.clone().multiplyScalar(targetSpeed);
    const accelRate = isMoving ? this.acceleration : this.deceleration;
    this.velocity.lerp(targetVelocity, accelRate * delta);

    // 4. Update Position & Check Building Collisions
    const nextPosition = this.position.clone().addScaledVector(this.velocity, delta);
    
    // Building collision test
    if (cityBuildings && cityBuildings.length > 0) {
      const colliding = checkBuildingCollision(nextPosition, cityBuildings, 1.8);
      if (!colliding) {
        this.position.x = nextPosition.x;
        this.position.z = nextPosition.z;
      } else {
        // Slide along walls
        const posXOnly = this.position.clone();
        posXOnly.x = nextPosition.x;
        if (!checkBuildingCollision(posXOnly, cityBuildings, 1.8)) {
          this.position.x = nextPosition.x;
        }

        const posZOnly = this.position.clone();
        posZOnly.z = nextPosition.z;
        if (!checkBuildingCollision(posZOnly, cityBuildings, 1.8)) {
          this.position.z = nextPosition.z;
        }
      }
    } else {
      this.position.x = nextPosition.x;
      this.position.z = nextPosition.z;
    }

    // Map Boundaries (-280 to 280)
    const mapLimit = 280;
    this.position.x = THREE.MathUtils.clamp(this.position.x, -mapLimit, mapLimit);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -mapLimit, mapLimit);

    // Ground Height & Hover Base Y
    const terrainHeight = getHeightAt(this.position.x, this.position.z);
    const groundLevel = Math.max(0, terrainHeight);

    // 5. Sinusoidal Hover Bobbing
    this.hoverTimer += delta * this.bobFrequency;
    const bobOffset = Math.sin(this.hoverTimer) * this.bobAmplitude;
    const currentY = groundLevel + this.targetAltitude + bobOffset;
    this.position.y = THREE.MathUtils.lerp(this.position.y, currentY, delta * 8.0);

    // Update main container position
    this.group.position.copy(this.position);

    // 6. Smooth Facing Rotation & Dynamic Pitch/Roll Bank Tilting
    if (isMoving) {
      this.targetRotationY = Math.atan2(this.velocity.x, this.velocity.z);
    }
    
    // Lerp Y rotation smoothly
    let diff = this.targetRotationY - this.rotationY;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // normalize angle to [-PI, PI]
    this.rotationY += diff * this.rotationSpeed * delta;
    this.group.rotation.y = this.rotationY;

    // Pitch & Roll tilting physics
    const speedRatio = this.velocity.length() / (this.baseSpeed * this.boostMultiplier);
    const targetPitch = speedRatio * (this.keys.boost ? 0.45 : 0.25); // forward tilt when speeding
    const targetRoll = (this.keys.left ? 0.3 : 0) + (this.keys.right ? -0.3 : 0);

    this.pitch = THREE.MathUtils.lerp(this.pitch, targetPitch, delta * 6.0);
    this.roll = THREE.MathUtils.lerp(this.roll, targetRoll, delta * 6.0);

    this.meshGroup.rotation.x = this.pitch;
    this.meshGroup.rotation.z = this.roll;

    // Animate anti-gravity ring rotation
    this.ringMesh.rotation.z += delta * 2.5;

    // Pulse core lighting
    const pulse = 1.8 + Math.sin(this.hoverTimer * 2) * 0.6;
    this.coreEmissiveMat.emissiveIntensity = pulse;
    this.coreLight.intensity = pulse * (this.keys.boost ? 2.5 : 1.5);

    // Boost visuals
    if (this.keys.boost) {
      this.coreEmissiveMat.emissive.setHex(0xff00bb);
      this.coreLight.color.setHex(0xff00bb);
    } else {
      this.coreEmissiveMat.emissive.setHex(0x06b6d4);
      this.coreLight.color.setHex(0x06b6d4);
    }

    // 7. Ground Aura Shadow Follower
    if (this.groundAura) {
      this.groundAura.position.set(this.position.x, groundLevel + 0.1, this.position.z);
      // Scale aura down as character flies higher
      const heightAboveGround = this.position.y - groundLevel;
      const auraScale = THREE.MathUtils.clamp(1.0 + heightAboveGround * 0.1, 1.0, 3.5);
      const auraOpacity = THREE.MathUtils.clamp(1.0 - heightAboveGround * 0.02, 0.2, 0.9);
      this.groundAura.scale.set(auraScale, auraScale, 1.0);
      this.groundAura.material.opacity = auraOpacity;
    }

    // 8. Thruster Exhaust Particles
    const worldMatrix = new THREE.Matrix4();
    this.meshGroup.updateMatrixWorld();

    this.thrusterPositions.forEach((pod) => {
      const pos = new THREE.Vector3();
      pod.getWorldPosition(pos);
      // Offset downwards behind thruster nozzle
      pos.y -= 0.3;

      const particleVel = new THREE.Vector3(0, -2, 0);
      if (isMoving) {
        particleVel.addScaledVector(this.velocity, -0.1);
      }
      this.particles.emit(pos, particleVel, this.keys.boost);
    });

    this.particles.update(delta);
  }

  getPosition() {
    return this.position;
  }

  getSpeed() {
    return Math.round(this.velocity.length() * 3.6); // Convert to km/h equivalent scale
  }

  getAltitude() {
    return Math.round(this.targetAltitude * 10) / 10;
  }

  isBoosting() {
    return this.keys.boost;
  }

  dispose() {
    this.particles.dispose();
    this.scene.remove(this.group);
    if (this.groundAura) this.scene.remove(this.groundAura);
  }
}
