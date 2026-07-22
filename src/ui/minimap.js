import * as THREE from 'three';

export class Minimap {
  constructor(camera) {
    this.camera = camera;
    this.canvas = null;
    this.ctx = null;
    this.size = 180;
    this.scale = 0.5; // Scaled view to show wider city area
    this.visible = true; // Show by default for easy navigation
    this.buildings = [];
    this.vehicles = [];
    this.pedestrians = [];
    this.playerCharacter = null;

    this.init();
  }

  init() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.size;
    this.canvas.height = this.size;
    this.canvas.style.cssText = `
      position: fixed; bottom: 20px; right: 20px; z-index: 100;
      border-radius: 12px; border: 2px solid rgba(56, 189, 248, 0.5);
      box-shadow: 0 8px 32px rgba(0,0,0,0.6), 0 0 20px rgba(56, 189, 248, 0.2);
      display: block;
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
    `;
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
  }

  setData(buildings, vehicles, pedestrians, playerCharacter = null) {
    this.buildings = buildings;
    this.vehicles = vehicles;
    this.pedestrians = pedestrians;
    if (playerCharacter) this.playerCharacter = playerCharacter;
  }

  setPlayer(playerCharacter) {
    this.playerCharacter = playerCharacter;
  }

  toggle() {
    this.visible = !this.visible;
    this.canvas.style.display = this.visible ? 'block' : 'none';
  }

  show() {
    this.visible = true;
    this.canvas.style.display = 'block';
  }

  hide() {
    this.visible = false;
    this.canvas.style.display = 'none';
  }

  update() {
    if (!this.visible || !this.ctx) return;

    const ctx = this.ctx;
    const size = this.size;
    const half = size / 2;

    // Center reference point (Player or Camera)
    let centerX = this.camera.position.x;
    let centerZ = this.camera.position.z;
    if (this.playerCharacter) {
      const p = this.playerCharacter.getPosition();
      centerX = p.x;
      centerZ = p.z;
    }

    // Background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(0, 0, size, size);

    // Radar grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    const gridStep = 25;
    for (let i = 0; i <= size; i += gridStep) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    // Draw buildings
    ctx.fillStyle = 'rgba(100, 116, 139, 0.6)';
    for (const b of this.buildings) {
      const bx = half + (b.x - centerX) * this.scale;
      const bz = half + (b.z - centerZ) * this.scale;
      if (bx > -10 && bx < size + 10 && bz > -10 && bz < size + 10) {
        const bw = Math.max(2, b.width * this.scale);
        const bd = Math.max(2, b.depth * this.scale);
        ctx.fillRect(bx - bw / 2, bz - bd / 2, bw, bd);
      }
    }

    // Draw vehicles (red dots)
    ctx.fillStyle = '#f43f5e';
    for (const v of this.vehicles) {
      const vx = half + (v.group.position.x - centerX) * this.scale;
      const vz = half + (v.group.position.z - centerZ) * this.scale;
      if (vx > 0 && vx < size && vz > 0 && vz < size) {
        ctx.beginPath();
        ctx.arc(vx, vz, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw pedestrians (green dots)
    ctx.fillStyle = '#10b981';
    for (const p of this.pedestrians) {
      const px = half + (p.group.position.x - centerX) * this.scale;
      const pz = half + (p.group.position.z - centerZ) * this.scale;
      if (px > 0 && px < size && pz > 0 && pz < size) {
        ctx.beginPath();
        ctx.arc(px, pz, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw Player Hover Character Marker (Cyan glowing directional icon)
    if (this.playerCharacter) {
      const playerRot = this.playerCharacter.rotationY || 0;

      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(-playerRot);

      // Glowing aura
      ctx.fillStyle = 'rgba(6, 182, 212, 0.4)';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();

      // Directional arrow pointer
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(-4, -5);
      ctx.lineTo(0, -3);
      ctx.lineTo(4, -5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    } else {
      // Default camera marker
      ctx.fillStyle = '#00d4ff';
      ctx.beginPath();
      ctx.arc(half, half, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer border
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, size, size);
  }
}
