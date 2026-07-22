export class CharacterHUD {
  constructor(onCameraToggle) {
    this.onCameraToggle = onCameraToggle;
    this.createDOM();
    this.initListeners();
  }

  createDOM() {
    // HUD Container
    this.container = document.createElement('div');
    this.container.id = 'character-hud';
    this.container.className = 'character-hud-container';

    this.container.innerHTML = `
      <div class="hud-card">
        <div class="hud-header">
          <div class="hud-title">
            <span class="hud-pulse-dot"></span>
            <span>CHARACTER CONTROLS</span>
          </div>
          <button id="cam-toggle-btn" class="hud-btn" title="Toggle Camera (C)">🎥 Camera: 3rd Person</button>
        </div>

        <div class="hud-body">
          <!-- WASD Key Layout -->
          <div class="wasd-layout">
            <div class="key-row">
              <div class="key-box" id="key-w">W</div>
            </div>
            <div class="key-row">
              <div class="key-box" id="key-a">A</div>
              <div class="key-box" id="key-s">S</div>
              <div class="key-box" id="key-d">D</div>
            </div>
            <div class="key-row key-row-actions">
              <div class="key-box key-wide" id="key-shift">SHIFT (Sprint)</div>
              <div class="key-box key-wide" id="key-space">SPACE (Jump)</div>
            </div>
            <div class="key-row" style="margin-top:4px;">
              <div class="key-box key-wide" id="key-f">F (Enter/Exit Car)</div>
            </div>
          </div>

          <!-- Telemetry Stats -->
          <div class="telemetry-stats">
            <div class="stat-item">
              <span class="stat-label">SPEED</span>
              <span class="stat-value" id="hud-speed">0 <small>km/h</small></span>
            </div>
            <div class="stat-item">
              <span class="stat-label">STATUS</span>
              <span class="stat-value badge" id="hud-status">IDLE</span>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.container);

    // Dynamic Styles for HUD
    const style = document.createElement('style');
    style.textContent = `
      .character-hud-container {
        position: fixed;
        bottom: 20px;
        left: 20px;
        z-index: 99;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
        user-select: none;
      }
      .hud-card {
        background: rgba(15, 23, 42, 0.85);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(56, 189, 248, 0.3);
        border-radius: 16px;
        padding: 16px 20px;
        color: #f8fafc;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4), 0 0 20px rgba(56, 189, 248, 0.15);
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-width: 320px;
      }
      .hud-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        padding-bottom: 8px;
      }
      .hud-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 1px;
        color: #38bdf8;
      }
      .hud-pulse-dot {
        width: 8px;
        height: 8px;
        background: #38bdf8;
        border-radius: 50%;
        box-shadow: 0 0 10px #38bdf8;
        animation: hudPulse 1.5s infinite;
      }
      @keyframes hudPulse {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.4); opacity: 0.5; }
      }
      .hud-btn {
        background: rgba(56, 189, 248, 0.15);
        border: 1px solid rgba(56, 189, 248, 0.4);
        color: #38bdf8;
        padding: 5px 12px;
        border-radius: 8px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .hud-btn:hover {
        background: rgba(56, 189, 248, 0.3);
        box-shadow: 0 0 12px rgba(56, 189, 248, 0.4);
      }
      .hud-body {
        display: flex;
        gap: 20px;
        align-items: center;
      }
      .wasd-layout {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
      }
      .key-row {
        display: flex;
        gap: 5px;
      }
      .key-row-actions {
        margin-top: 4px;
      }
      .key-box {
        width: 32px;
        height: 32px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 700;
        color: #94a3b8;
        transition: all 0.15s ease;
      }
      .key-wide {
        width: auto;
        padding: 0 8px;
        font-size: 10px;
      }
      .key-box.active {
        background: #06b6d4;
        color: #ffffff;
        border-color: #38bdf8;
        box-shadow: 0 0 12px rgba(6, 182, 212, 0.8);
        transform: translateY(-2px);
      }
      .telemetry-stats {
        display: flex;
        flex-direction: column;
        gap: 8px;
        flex: 1;
      }
      .stat-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12px;
      }
      .stat-label {
        color: #64748b;
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.5px;
      }
      .stat-value {
        font-weight: 700;
        color: #f1f5f9;
        font-family: monospace;
      }
      .stat-value small {
        font-size: 10px;
        color: #94a3b8;
      }
      .stat-value.badge {
        background: rgba(16, 185, 129, 0.2);
        color: #34d399;
        padding: 2px 8px;
        border-radius: 4px;
        font-size: 10px;
        border: 1px solid rgba(52, 211, 153, 0.3);
      }
      .stat-value.badge.running {
        background: rgba(236, 72, 153, 0.2);
        color: #f472b6;
        border-color: rgba(244, 114, 182, 0.3);
        box-shadow: 0 0 8px rgba(244, 114, 182, 0.3);
      }
      .stat-value.badge.jumping {
        background: rgba(234, 179, 8, 0.2);
        color: #facc15;
        border-color: rgba(250, 204, 21, 0.3);
        box-shadow: 0 0 8px rgba(250, 204, 21, 0.3);
      }
      .stat-value.badge.driving {
        background: rgba(59, 130, 246, 0.2);
        color: #60a5fa;
        border-color: rgba(96, 165, 250, 0.3);
        box-shadow: 0 0 8px rgba(59, 130, 246, 0.3);
      }
    `;
    document.head.appendChild(style);
  }

  initListeners() {
    const camBtn = document.getElementById('cam-toggle-btn');
    if (camBtn) {
      camBtn.addEventListener('click', () => {
        if (this.onCameraToggle) this.onCameraToggle();
      });
    }

    // Keyboard highlight events
    const keyMap = {
      KeyW: 'key-w',
      ArrowUp: 'key-w',
      KeyA: 'key-a',
      ArrowLeft: 'key-a',
      KeyS: 'key-s',
      ArrowDown: 'key-s',
      KeyD: 'key-d',
      ArrowRight: 'key-d',
      Space: 'key-space',
      ShiftLeft: 'key-shift',
      ShiftRight: 'key-shift',
      KeyF: 'key-f',
    };

    window.addEventListener('keydown', (e) => {
      const elId = keyMap[e.code];
      if (elId) {
        const el = document.getElementById(elId);
        if (el) el.classList.add('active');
      }
    });

    window.addEventListener('keyup', (e) => {
      const elId = keyMap[e.code];
      if (elId) {
        const el = document.getElementById(elId);
        if (el) el.classList.remove('active');
      }
    });
  }

  update(character, cameraMode) {
    if (!character) return;

    const speedEl = document.getElementById('hud-speed');
    const statusEl = document.getElementById('hud-status');
    const camBtn = document.getElementById('cam-toggle-btn');

    if (speedEl) speedEl.innerHTML = `${character.getSpeed()} <small>km/h</small>`;

    if (statusEl) {
      const status = character.getStatus();
      statusEl.textContent = status;

      // Reset class
      statusEl.className = 'stat-value badge';

      // Apply status-specific styling
      if (status === 'RUNNING') {
        statusEl.classList.add('running');
      } else if (status === 'JUMPING') {
        statusEl.classList.add('jumping');
      } else if (status === 'DRIVING') {
        statusEl.classList.add('driving');
      } else if (status === 'WALKING') {
        statusEl.style.color = '#34d399';
      } else {
        statusEl.style.color = '#94a3b8';
      }
    }

    if (camBtn) {
      camBtn.textContent = cameraMode === 'thirdPerson' ? '🎥 Mode: 3rd Person' : '🎥 Mode: Free Orbit';
    }
  }

  dispose() {
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }
}

