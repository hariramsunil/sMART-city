export class Dashboard {
  constructor() {
    this.container = null;
    this.visible = false;
    this.data = {
      traffic: 45,
      energy: 3200,
      pollution: 62,
      population: 125000,
      temperature: 22,
      vehicles: 0,
      pedestrians: 0,
      time: '12:00',
      weather: 'Sunny',
      alerts: [],
    };
    this.init();
  }

  init() {
    this.container = document.createElement('div');
    this.container.id = 'dashboard';
    this.container.style.cssText = `
      position: fixed; top: 0; right: 0; width: 320px; height: 100%;
      background: rgba(10, 10, 30, 0.9); backdrop-filter: blur(15px);
      border-left: 1px solid rgba(0, 212, 255, 0.3);
      color: white; padding: 20px; font-family: 'Segoe UI', Arial, sans-serif;
      transform: translateX(100%); transition: transform 0.3s ease; z-index: 999;
      overflow-y: auto; display: flex; flex-direction: column; gap: 15px;
    `;

    this.container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(0,212,255,0.2);padding-bottom:15px;">
        <h2 style="color:#00d4ff;margin:0;font-size:1.3em;">🏙️ Smart City</h2>
        <button id="dashboard-close" style="background:none;border:1px solid rgba(255,0,0,0.3);color:#ff4444;padding:5px 10px;border-radius:4px;cursor:pointer;font-size:16px;">✕</button>
      </div>
      <div id="dash-time" style="color:#888;font-size:0.85em;text-align:center;">12:00 PM | Sunny</div>
      
      <div class="dash-section" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        ${this.createStatCard('🚦', 'Traffic Density', 'dash-traffic', '45%')}
        ${this.createStatCard('⚡', 'Energy Usage', 'dash-energy', '3,200 MW')}
        ${this.createStatCard('🌫️', 'Pollution', 'dash-pollution', '62 AQI')}
        ${this.createStatCard('👥', 'Population', 'dash-population', '125K')}
        ${this.createStatCard('🌡️', 'Temperature', 'dash-temp', '22°C')}
        ${this.createStatCard('🚗', 'Vehicles', 'dash-vehicles', '0')}
        ${this.createStatCard('🚶', 'Pedestrians', 'dash-pedestrians', '0')}
        ${this.createStatCard('🚨', 'Emergency', 'dash-emergency', '0')}
      </div>

      <div style="border-top:1px solid rgba(0,212,255,0.2);padding-top:10px;">
        <h3 style="color:#00d4ff;font-size:0.9em;margin-bottom:8px;">📢 Emergency Alerts</h3>
        <div id="dash-alerts" style="font-size:0.8em;color:#ff4444;min-height:40px;">
          No active alerts
        </div>
      </div>

      <div style="border-top:1px solid rgba(0,212,255,0.2);padding-top:10px;">
        <h3 style="color:#00d4ff;font-size:0.9em;margin-bottom:8px;">🎮 Controls</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;font-size:0.78em;color:#aaa;">
          <div>🖱️ Drag: Rotate</div>
          <div>🖱️ Scroll: Zoom</div>
          <div>🖱️ Right: Pan</div>
          <div>⌨️ D: Toggle Dash</div>
        </div>
      </div>
    `;

    document.body.appendChild(this.container);

    // Close button
    document.getElementById('dashboard-close').addEventListener('click', () => this.hide());
  }

  createStatCard(icon, label, id, value) {
    return `
      <div style="background:rgba(255,255,255,0.05);border-radius:8px;padding:10px;border:1px solid rgba(0,212,255,0.1);">
        <div style="font-size:1.2em;margin-bottom:3px;">${icon}</div>
        <div style="font-size:0.7em;color:#888;margin-bottom:2px;">${label}</div>
        <div id="${id}" style="font-size:1em;color:#00d4ff;font-weight:bold;">${value}</div>
      </div>
    `;
  }

  toggle() {
    if (this.visible) this.hide();
    else this.show();
  }

  show() {
    this.visible = true;
    this.container.style.transform = 'translateX(0)';
  }

  hide() {
    this.visible = false;
    this.container.style.transform = 'translateX(100%)';
  }

  update(data) {
    Object.assign(this.data, data);
    
    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setText('dash-traffic', this.data.traffic + '%');
    setText('dash-energy', this.data.energy.toLocaleString() + ' MW');
    setText('dash-pollution', this.data.pollution + ' AQI');
    setText('dash-population', this.data.population.toLocaleString());
    setText('dash-temp', this.data.temperature + '°C');
    setText('dash-vehicles', this.data.vehicles.toString());
    setText('dash-pedestrians', this.data.pedestrians.toString());
    setText('dash-emergency', this.data.alerts.length.toString());
    
    const timeEl = document.getElementById('dash-time');
    if (timeEl) timeEl.textContent = `${this.data.time} | ${this.data.weather}`;

    const alertsEl = document.getElementById('dash-alerts');
    if (alertsEl) {
      if (this.data.alerts.length === 0) {
        alertsEl.textContent = 'No active alerts';
        alertsEl.style.color = '#44ff44';
      } else {
        alertsEl.innerHTML = this.data.alerts.map(a => 
          `<div style="padding:3px 0;border-bottom:1px solid rgba(255,0,0,0.1);">🚨 ${a}</div>`
        ).join('');
        alertsEl.style.color = '#ff4444';
      }
    }
  }
}

