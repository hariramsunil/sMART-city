import * as THREE from 'three';
import { getHeightAt } from '../environment/terrain.js';
import { checkBuildingCollision } from '../utilities/collision.js';

const skinColors = [0xffccaa, 0xffddbb, 0xddaa88, 0xcc9966];
const clothingColors = [0x4488cc, 0xcc4444, 0x44cc44, 0xcccc44, 0x8844cc, 0x44cccc, 0xcc8844];
const pantsColors = [0x334466, 0x445566, 0x555555, 0x223344, 0x664433];
const shoeColors = [0x222222, 0x333333, 0x444444, 0x553322];

export class HumanCharacter {
  constructor(scene, camera, options = {}) {
    this.scene = scene;
    this.camera = camera;

    // Movement parameters
    this.walkSpeed = options.walkSpeed || 6.0;
    this.runSpeed = options.runSpeed || 14.0;
    this.acceleration = 16.0;
    this.deceleration = 12.0;
    this.rotationSpeed = 4.0;

    // Jump physics
    this.jumpVelocity = 0;
    this.gravity = -30.0;
    this.jumpStrength = 8.5;
    this.isGrounded = true;
    this.isJumping = false;

    // Physics vectors
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.rotationY = 0;
    this.targetRotationY = 0;

    // Animation state
    this.walkCycle = 0;
    this.currentSpeed = 0;

    // Eye height (camera follow target offset)
    this.eyeHeight = 1.6;

    // Input state
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      jump: false,
      run: false,
      enterExit: false,
    };

    // Riding state
    this.isRiding = false;
    this.ridingVehicle = null;
    this.vehicleSteerAngle = 0;

    // Collision pushback
    this.collisionKnockback = new THREE.Vector3(0, 0, 0);

    // Container Group
    this.group = new THREE.Group();
    this.meshGroup = new THREE.Group();
    this.group.add(this.meshGroup);
    this.scene.add(this.group);

    // Build Character Model
    this.createModel();

    // Setup keyboard listeners
    this.initEventListeners();
  }

  createModel() {
    // ... (same as before, model creation unchanged)
    const skinColor = skinColors[Math.floor(Math.random() * skinColors.length)];
    const clothColor = clothingColors[Math.floor(Math.random() * clothingColors.length)];
    const pantsColor = pantsColors[Math.floor(Math.random() * pantsColors.length)];
    const shoeColor = shoeColors[Math.floor(Math.random() * shoeColors.length)];

    const skinMat = new THREE.MeshStandardMaterial({
      color: skinColor,
      roughness: 0.7,
    });
    const clothMat = new THREE.MeshStandardMaterial({
      color: clothColor,
      roughness: 0.6,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: pantsColor,
      roughness: 0.8,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: shoeColor,
      roughness: 0.9,
    });

    // ---- Torso (Upper Body) ----
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.35, 0.6, 8),
      clothMat
    );
    torso.position.y = 1.1;
    torso.castShadow = true;
    this.meshGroup.add(torso);

    // Chest detail
    const chest = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.3, 0.25),
      clothMat
    );
    chest.position.set(0, 1.2, 0.15);
    this.meshGroup.add(chest);

    // ---- Head ----
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 8),
      skinMat
    );
    head.position.y = 1.7;
    head.castShadow = true;
    this.meshGroup.add(head);

    // Hair (simple cap)
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x332211,
      roughness: 0.9,
    });
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      hairMat
    );
    hair.position.y = 1.78;
    hair.rotation.x = Math.PI;
    this.meshGroup.add(hair);

    // ---- Arms ----
    this.arms = [];
    for (let i = -1; i <= 1; i += 2) {
      const armGroup = new THREE.Group();

      // Upper arm
      const upperArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.07, 0.35, 6),
        clothMat
      );
      upperArm.position.y = 0.175;
      armGroup.add(upperArm);

      // Forearm
      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.06, 0.3, 6),
        skinMat
      );
      forearm.position.y = -0.325;
      armGroup.add(forearm);

      armGroup.position.set(i * 0.32, 1.3, 0);
      this.meshGroup.add(armGroup);
      this.arms.push(armGroup);
    }

    // ---- Legs ----
    this.legs = [];
    for (let i = -1; i <= 1; i += 2) {
      const legGroup = new THREE.Group();

      // Upper leg
      const upperLeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.4, 6),
        pantsMat
      );
      upperLeg.position.y = 0.2;
      legGroup.add(upperLeg);

      // Lower leg
      const lowerLeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.07, 0.35, 6),
        pantsMat
      );
      lowerLeg.position.y = -0.175;
      legGroup.add(lowerLeg);

      // Shoe
      const shoe = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.08, 0.18),
        shoeMat
      );
      shoe.position.set(0, -0.375, 0.04);
      legGroup.add(shoe);

      legGroup.position.set(i * 0.12, 0.7, 0);
      this.meshGroup.add(legGroup);
      this.legs.push(legGroup);
    }

    // ---- Small shadow disc underneath ----
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 64;
    shadowCanvas.height = 64;
    const ctx = shadowCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 28);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
    grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.15)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.MultiplyBlending,
      side: THREE.DoubleSide,
    });
    this.shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 1.2),
      shadowMat
    );
    this.shadowDisc.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadowDisc);
  }

  initEventListeners() {
    const handleKey = (e, isDown) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') this.keys.forward = isDown;
      if (code === 'KeyS' || code === 'ArrowDown') this.keys.backward = isDown;
      if (code === 'KeyA' || code === 'ArrowLeft') this.keys.left = isDown;
      if (code === 'KeyD' || code === 'ArrowRight') this.keys.right = isDown;
      if (code === 'Space') {
        if (!this.isRiding) {
          if (isDown && this.isGrounded) {
            this.keys.jump = true;
            e.preventDefault();
          } else if (!isDown) {
            this.keys.jump = false;
          }
        }
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight') this.keys.run = isDown;
      if (code === 'KeyF' && isDown) {
        this.keys.enterExit = true;
      }
    };

    window.addEventListener('keydown', (e) => handleKey(e, true));
    window.addEventListener('keyup', (e) => handleKey(e, false));
  }

  // Attempt to enter or exit a vehicle
  tryEnterExitVehicle(vehicles) {
    if (this.isRiding) {
      // Exit vehicle
      if (this.ridingVehicle) {
        // Place character next to vehicle
        const vehiclePos = this.ridingVehicle.group.position;
        const vehicleRot = this.ridingVehicle.group.rotation.y;
        const exitOffset = new THREE.Vector3(2, 0, 0);
        exitOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), vehicleRot);
        this.position.set(
          vehiclePos.x + exitOffset.x,
          0,
          vehiclePos.z + exitOffset.z
        );
        // Reset vehicle AI control
        this.ridingVehicle.stopped = false;
        this.ridingVehicle = null;
      }
      this.isRiding = false;
      this.velocity.set(0, 0, 0);
      this.group.visible = true;
      this.shadowDisc.visible = true;
      this.keys.enterExit = false;
      return;
    }

    // Look for nearest vehicle to enter
    if (!vehicles) return;
    let nearest = null;
    let nearestDist = Infinity;
    const pos = this.position;

    for (const v of vehicles) {
      const vpos = v.group.position;
      const dist = pos.distanceTo(new THREE.Vector3(vpos.x, 0, vpos.z));
      if (dist < 4 && dist < nearestDist) {
        nearest = v;
        nearestDist = dist;
      }
    }

    if (nearest) {
      this.isRiding = true;
      this.ridingVehicle = nearest;
      // Stop AI movement on this vehicle
      nearest.stopped = true;
      nearest.path = [];
      nearest.speed = 0;
      this.group.visible = false; // Hide character mesh
      this.shadowDisc.visible = false;
    }
    this.keys.enterExit = false;
  }

  update(delta, cityBuildings = [], vehicles = []) {
    if (delta > 0.1) delta = 0.1;

    // Handle F key for enter/exit vehicle
    if (this.keys.enterExit) {
      this.tryEnterExitVehicle(vehicles);
    }

    // === RIDING MODE ===
    if (this.isRiding && this.ridingVehicle) {
      this.updateRiding(delta);
      return;
    }

    // === ON FOOT MODE ===
    this.updateOnFoot(delta, cityBuildings);
  }

  updateRiding(delta) {
    const vehicle = this.ridingVehicle;
    if (!vehicle) return;

    const driveSpeed = 10.0;
    const turnSpeed = 2.0;

    // WASD controls when riding
    let accelInput = 0;
    if (this.keys.forward) accelInput += 1;
    if (this.keys.backward) accelInput -= 1;

    let turnInput = 0;
    if (this.keys.left) turnInput += 1;
    if (this.keys.right) turnInput -= 1;

    // Smooth acceleration/deceleration
    const targetSpeed = accelInput * driveSpeed;
    vehicle.speed += (targetSpeed - vehicle.speed) * delta * 3.0;

    // Turn vehicle based on speed
    if (Math.abs(vehicle.speed) > 0.5) {
      this.vehicleSteerAngle += turnInput * turnSpeed * delta;
      this.vehicleSteerAngle = THREE.MathUtils.clamp(this.vehicleSteerAngle, -0.8, 0.8);
    } else {
      this.vehicleSteerAngle *= 0.9;
    }

    // Apply rotation from steering
    const dirAngle = vehicle.group.rotation.y + this.vehicleSteerAngle * delta * (vehicle.speed > 0 ? 1 : -1);
    vehicle.group.rotation.y = dirAngle;

    // Move in facing direction
    const forward = new THREE.Vector3(0, 0, 1);
    forward.applyAxisAngle(new THREE.Vector3(0, 1, 0), vehicle.group.rotation.y);
    vehicle.group.position.x += forward.x * vehicle.speed * delta;
    vehicle.group.position.z += forward.z * vehicle.speed * delta;

    // Clamp to map bounds
    const mapLimit = 280;
    vehicle.group.position.x = THREE.MathUtils.clamp(vehicle.group.position.x, -mapLimit, mapLimit);
    vehicle.group.position.z = THREE.MathUtils.clamp(vehicle.group.position.z, -mapLimit, mapLimit);

    // Update character position to match vehicle
    this.position.set(
      vehicle.group.position.x,
      vehicle.group.position.y + 0.5,
      vehicle.group.position.z
    );
    this.rotationY = vehicle.group.rotation.y;

    // Update shadow under vehicle
    if (this.shadowDisc) {
      const terrainHeight = getHeightAt(this.position.x, this.position.z);
      const groundLevel = Math.max(0, terrainHeight);
      this.shadowDisc.position.set(this.position.x, groundLevel + 0.05, this.position.z);
      this.shadowDisc.scale.set(2.5, 2.5, 1.0);
      this.shadowDisc.material.opacity = 0.6;
    }
  }

  updateOnFoot(delta, cityBuildings) {
    // 1. Calculate move direction relative to camera
    const cameraDirection = new THREE.Vector3();
    this.camera.getWorldDirection(cameraDirection);
    cameraDirection.y = 0;
    cameraDirection.normalize();

    const cameraRight = new THREE.Vector3();
    cameraRight.crossVectors(cameraDirection, new THREE.Vector3(0, 1, 0));

    const moveInput = new THREE.Vector3(0, 0, 0);
    if (this.keys.forward) moveInput.add(cameraDirection);
    if (this.keys.backward) moveInput.sub(cameraDirection);
    if (this.keys.right) moveInput.add(cameraRight);
    if (this.keys.left) moveInput.sub(cameraRight);

    const isMoving = moveInput.lengthSq() > 0.001;
    if (isMoving) moveInput.normalize();

    // 2. Determine speed (walk vs run)
    const targetSpeed = isMoving
      ? (this.keys.run ? this.runSpeed : this.walkSpeed)
      : 0;

    // 3. Acceleration physics
    const targetVelocity = moveInput.clone().multiplyScalar(targetSpeed);
    const accelRate = isMoving ? this.acceleration : this.deceleration;
    this.velocity.lerp(targetVelocity, accelRate * delta);

    // Apply collision knockback damping
    this.collisionKnockback.multiplyScalar(0.85);

    // Store current horizontal speed for animations
    this.currentSpeed = new THREE.Vector3(this.velocity.x, 0, this.velocity.z).length();

    // 4. Update horizontal position & check building collisions
    const nextPosition = this.position.clone().addScaledVector(this.velocity, delta).add(this.collisionKnockback);

    if (cityBuildings && cityBuildings.length > 0) {
      const colliding = checkBuildingCollision(nextPosition, cityBuildings, 0.8);
      if (!colliding) {
        this.position.x = nextPosition.x;
        this.position.z = nextPosition.z;
        // Reset knockback when not colliding
        this.collisionKnockback.multiplyScalar(0.5);
      } else {
        // Solid collision: push back hard and zero velocity
        this.collisionKnockback.add(new THREE.Vector3(
          -this.velocity.x * 0.5,
          0,
          -this.velocity.z * 0.5
        ));
        this.velocity.multiplyScalar(0.2); // Dampen velocity hard on collision

        // Try slide along walls
        const posXOnly = this.position.clone();
        posXOnly.x = nextPosition.x;
        if (!checkBuildingCollision(posXOnly, cityBuildings, 0.8)) {
          this.position.x = nextPosition.x;
        }
        const posZOnly = this.position.clone();
        posZOnly.z = nextPosition.z;
        if (!checkBuildingCollision(posZOnly, cityBuildings, 0.8)) {
          this.position.z = nextPosition.z;
        }
      }
    } else {
      this.position.x = nextPosition.x;
      this.position.z = nextPosition.z;
    }

    // Map boundaries
    const mapLimit = 280;
    this.position.x = THREE.MathUtils.clamp(this.position.x, -mapLimit, mapLimit);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -mapLimit, mapLimit);

    // 5. Ground height & vertical physics (jump/gravity)
    const terrainHeight = getHeightAt(this.position.x, this.position.z);
    const groundLevel = Math.max(0, terrainHeight);

    // Jump initiation
    if (this.keys.jump && this.isGrounded) {
      this.jumpVelocity = this.jumpStrength;
      this.isGrounded = false;
      this.isJumping = true;
      this.keys.jump = false;
    }

    // Apply gravity
    if (!this.isGrounded) {
      this.jumpVelocity += this.gravity * delta;
      this.position.y += this.jumpVelocity * delta;

      if (this.position.y <= groundLevel) {
        this.position.y = groundLevel;
        this.jumpVelocity = 0;
        this.isGrounded = true;
        this.isJumping = false;
      }
    } else {
      this.position.y = groundLevel;
    }

    // Update main group position
    this.group.position.set(this.position.x, this.position.y, this.position.z);

    // 6. Smooth rotation facing direction
    if (isMoving) {
      this.targetRotationY = Math.atan2(this.velocity.x, this.velocity.z);
    }

    let diff = this.targetRotationY - this.rotationY;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.rotationY += diff * this.rotationSpeed * delta;
    this.group.rotation.y = this.rotationY;

    // 7. Walking/running animation
    if (isMoving && this.isGrounded) {
      const animSpeed = this.keys.run ? 8.0 : 5.0;
      const animAmplitude = this.keys.run ? 0.8 : 0.5;
      this.walkCycle += delta * animSpeed;

      this.legs[0].rotation.x = Math.sin(this.walkCycle) * animAmplitude;
      this.legs[1].rotation.x = Math.sin(this.walkCycle + Math.PI) * animAmplitude;

      this.arms[0].rotation.x = Math.sin(this.walkCycle + Math.PI) * animAmplitude * 0.6;
      this.arms[1].rotation.x = Math.sin(this.walkCycle) * animAmplitude * 0.6;

      if (this.keys.run) {
        this.meshGroup.rotation.x = THREE.MathUtils.lerp(
          this.meshGroup.rotation.x,
          0.15,
          delta * 6.0
        );
      } else {
        this.meshGroup.rotation.x = THREE.MathUtils.lerp(
          this.meshGroup.rotation.x,
          0,
          delta * 6.0
        );
      }
    } else if (!this.isGrounded) {
      this.arms[0].rotation.x = -0.5;
      this.arms[1].rotation.x = -0.5;
      this.legs[0].rotation.x = 0.2;
      this.legs[1].rotation.x = -0.2;
    } else {
      this.legs[0].rotation.x = THREE.MathUtils.lerp(this.legs[0].rotation.x, 0, delta * 4.0);
      this.legs[1].rotation.x = THREE.MathUtils.lerp(this.legs[1].rotation.x, 0, delta * 4.0);
      this.arms[0].rotation.x = THREE.MathUtils.lerp(this.arms[0].rotation.x, 0, delta * 4.0);
      this.arms[1].rotation.x = THREE.MathUtils.lerp(this.arms[1].rotation.x, 0, delta * 4.0);
      this.meshGroup.rotation.x = THREE.MathUtils.lerp(this.meshGroup.rotation.x, 0, delta * 4.0);
    }

    // 8. Update shadow disc
    if (this.shadowDisc) {
      this.shadowDisc.position.set(this.position.x, groundLevel + 0.05, this.position.z);
      const heightAboveGround = this.position.y - groundLevel;
      const shadowScale = THREE.MathUtils.clamp(1.0 + heightAboveGround * 0.3, 1.0, 3.0);
      const shadowOpacity = THREE.MathUtils.clamp(1.0 - heightAboveGround * 0.15, 0.3, 0.9);
      this.shadowDisc.scale.set(shadowScale, shadowScale, 1.0);
      this.shadowDisc.material.opacity = shadowOpacity;
    }
  }

  getPosition() {
    if (this.isRiding && this.ridingVehicle) {
      return new THREE.Vector3(
        this.ridingVehicle.group.position.x,
        this.ridingVehicle.group.position.y + 0.5,
        this.ridingVehicle.group.position.z
      );
    }
    return this.position;
  }

  getSpeed() {
    if (this.isRiding && this.ridingVehicle) {
      return Math.round(Math.abs(this.ridingVehicle.speed) * 8);
    }
    return Math.round(this.currentSpeed * 3.6);
  }

  getAltitude() {
    return 0;
  }

  isBoosting() {
    return this.keys.run;
  }

  isGroundedStatus() {
    return this.isGrounded;
  }

  isCurrentlyJumping() {
    return this.isJumping;
  }

  getStatus() {
    if (this.isRiding) return 'DRIVING';
    if (!this.isGrounded) return 'JUMPING';
    if (this.currentSpeed > this.walkSpeed * 0.8) return 'RUNNING';
    if (this.currentSpeed > 0.5) return 'WALKING';
    return 'IDLE';
  }

  dispose() {
    this.scene.remove(this.group);
    if (this.shadowDisc) this.scene.remove(this.shadowDisc);
  }
}

