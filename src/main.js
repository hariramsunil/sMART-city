import * as THREE from 'three';
import { initScene } from './core/scene.js';
import { initRenderer, onResize as resizeRenderer } from './core/renderer.js';
import { initCamera, onResize as resizeCamera } from './core/camera.js';
import { initLights } from './core/lights.js';
import { initControls, updateControls, setTargetCharacter, toggleCameraMode, getCameraMode } from './core/controls.js';
import { createTerrain } from './environment/terrain.js';
import { CityGenerator } from './city/cityGenerator.js';
import { VehicleManager } from './traffic/vehicleManager.js';
import { createTrafficLightSystem } from './traffic/trafficLights.js';
import { PedestrianManager } from './people/pedestrians.js';
import { DayNightCycle } from './weather/dayNightCycle.js';
import { RainSystem } from './weather/rain.js';
import { CloudSystem } from './weather/clouds.js';
import { Dashboard } from './ui/dashboard.js';
import { Minimap } from './ui/minimap.js';
import { HumanCharacter } from './character/humanCharacter.js';
import { CharacterHUD } from './ui/characterHUD.js';

// State
const state = {
  clock: new THREE.Clock(),
  weather: 'sunny',
  emergencyMode: false,
  paused: false,
};

// Loading
const loaderBar = document.getElementById('loader-bar');
const loadingText = document.getElementById('loading-text');
const loadingScreen = document.getElementById('loading-screen');

function updateLoading(progress, text) {
  if (loaderBar) loaderBar.style.width = progress + '%';
  if (loadingText) loadingText.textContent = text;
}

async function init() {
  try {
    updateLoading(10, 'Creating scene...');
    const scene = initScene();
    
    updateLoading(20, 'Setting up camera...');
    const camera = initCamera();
    
    updateLoading(30, 'Initializing renderer...');
    const renderer = initRenderer(document.body);
    
    updateLoading(40, 'Adding lights...');
    const { sunLight, ambientLight, hemisphereLight } = initLights(scene);
    
    updateLoading(50, 'Setting up controls...');
    initControls(camera, renderer);
    
    updateLoading(60, 'Generating terrain...');
    createTerrain(scene, 600);
    
    updateLoading(70, 'Building city...');
    const cityGen = new CityGenerator(scene, {
      gridSize: 8,
      blockSize: 35,
      roadWidth: 5,
    });
    cityGen.generate();
    const cityBuildings = cityGen.getBuildingGenerator().getBuildings();
    
    updateLoading(80, 'Spawning character...');
    const humanCharacter = new HumanCharacter(scene, camera);
    setTargetCharacter(humanCharacter);
    
    updateLoading(85, 'Spawning vehicles & pedestrians...');
    const vehicleManager = new VehicleManager(scene);
    spawnInitialVehicles(vehicleManager, cityGen);
    
    const trafficLights = createTrafficLightSystem(scene, cityGen.getRoadNetwork().intersections);
    
    const pedestrianManager = new PedestrianManager(scene);
    spawnInitialPedestrians(pedestrianManager, cityGen);
    
    updateLoading(90, 'Creating weather systems...');
    const dayNightCycle = new DayNightCycle(scene, sunLight, ambientLight, hemisphereLight);
    dayNightCycle.speed = 0.08; // Full cycle ~5 minutes: 24 hours / 300 seconds = 0.08
    const rainSystem = new RainSystem(scene);
    rainSystem.init();
    const cloudSystem = new CloudSystem(scene);
    cloudSystem.init();
    
    updateLoading(95, 'Initializing UI...');
    const dashboard = new Dashboard();
    const minimap = new Minimap(camera);
    minimap.setData(
      cityBuildings,
      vehicleManager.getVehicles(),
      pedestrianManager.getPedestrians(),
      humanCharacter
    );

    const characterHUD = new CharacterHUD(() => {
      toggleCameraMode();
    });
    
    updateLoading(100, 'Ready!');
    
    // Hide loading screen
    setTimeout(() => {
      if (loadingScreen) loadingScreen.classList.add('hidden');
    }, 500);

    // Dashboard toggle
    const dashBtn = document.getElementById('dashboard-toggle');
    if (dashBtn) {
      dashBtn.addEventListener('click', () => {
        dashboard.toggle();
      });
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Ignore if typing in text inputs
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      if (e.key === 'c' || e.key === 'C') toggleCameraMode();
      if (e.key === 'd' || e.key === 'D') dashboard.toggle();
      if (e.key === 'm' || e.key === 'M') minimap.toggle();
      if (e.key === 'r' || e.key === 'R') toggleRain(rainSystem);
      if (e.key === 'n' || e.key === 'N') dayNightCycle.setTime(dayNightCycle.isNight ? 12 : 0);
      if (e.key === 'p' || e.key === 'P') state.paused = !state.paused;
    });

    // Resize handler
    window.addEventListener('resize', () => {
      resizeRenderer();
      resizeCamera();
    });

    // Animation loop
    function animate() {
      requestAnimationFrame(animate);
      
      if (!state.paused) {
        const delta = state.clock.getDelta();
        
        // Update character physics
        humanCharacter.update(delta, cityBuildings, vehicleManager.getVehicles());
        
        // Update environmental systems
        dayNightCycle.update(delta);
        rainSystem.update(delta);
        cloudSystem.update(delta);
        vehicleManager.update(delta, trafficLights);
        pedestrianManager.update(delta, trafficLights);
        
        // Update traffic lights
        for (const light of trafficLights) {
          light.update(delta);
        }

        // Update camera controls
        updateControls(delta);

        // Update HUD
        characterHUD.update(humanCharacter, getCameraMode());

        // Update dashboard
        const vehicles = vehicleManager.getVehicles();
        const pedestrians = pedestrianManager.getPedestrians();
        
        dashboard.update({
          traffic: Math.round(45 + Math.sin(Date.now() * 0.001) * 15),
          energy: 3200 + Math.round(Math.sin(Date.now() * 0.0005) * 200),
          pollution: Math.round(62 + Math.sin(Date.now() * 0.002) * 10),
          population: 125000,
          temperature: dayNightCycle.isNight ? 15 + Math.sin(Date.now() * 0.001) * 3 : 22 + Math.sin(Date.now() * 0.001) * 3,
          vehicles: vehicles.length,
          pedestrians: pedestrians.length,
          time: dayNightCycle.getFormattedTime(),
          weather: state.weather.charAt(0).toUpperCase() + state.weather.slice(1),
          alerts: state.emergencyMode ? ['🚨 Emergency vehicles dispatched', '⚡ Power grid overload detected'] : [],
        });

        // Update minimap data
        minimap.setData(
          cityBuildings,
          vehicles,
          pedestrians,
          humanCharacter
        );
        minimap.update();

        // Render
        renderer.render(scene, camera);
      }
    }

    animate();

  } catch (error) {
    console.error('Failed to initialize:', error);
    if (loadingText) loadingText.textContent = 'Error: ' + error.message;
  }
}

function spawnInitialVehicles(vehicleManager, cityGen) {
  const roads = cityGen.getRoadNetwork().roads;
  if (roads.length === 0) return;

  for (let i = 0; i < 30; i++) {
    const road = roads[Math.floor(Math.random() * roads.length)];
    if (!road) continue;
    
    const { x, z, length, direction } = road;
    const laneOffset = (Math.random() - 0.5) * 3;
    const posOffset = (Math.random() - 0.5) * length * 0.8;
    
    let spawnX, spawnZ;
    if (direction === 'horizontal') {
      spawnX = x + posOffset;
      spawnZ = z + laneOffset;
    } else {
      spawnX = x + laneOffset;
      spawnZ = z + posOffset;
    }

    const vehicle = vehicleManager.spawnRandom(spawnX, spawnZ);
    
    const pathLength = 5 + Math.floor(Math.random() * 10);
    const path = [];
    for (let j = 0; j < pathLength; j++) {
      if (direction === 'horizontal') {
        path.push({
          x: x + (j - pathLength / 2) * 8,
          z: z + laneOffset
        });
      } else {
        path.push({
          x: x + laneOffset,
          z: z + (j - pathLength / 2) * 8
        });
      }
    }
    vehicle.setPath(path);
  }
}

function spawnInitialPedestrians(pedestrianManager, cityGen) {
  const intersections = cityGen.getRoadNetwork().intersections;
  for (let i = 0; i < 20; i++) {
    if (intersections.length === 0) break;
    const inter = intersections[Math.floor(Math.random() * intersections.length)];
    const x = inter.x + (Math.random() - 0.5) * 10;
    const z = inter.z + (Math.random() - 0.5) * 10;
    const ped = pedestrianManager.spawnPedestrian(x, z);
    
    const path = [];
    for (let j = 0; j < 5; j++) {
      path.push({
        x: inter.x + (Math.random() - 0.5) * 20,
        z: inter.z + (Math.random() - 0.5) * 20
      });
    }
    ped.setPath(path);
  }
}

function toggleRain(rainSystem) {
  if (rainSystem.active) {
    rainSystem.stop();
  } else {
    rainSystem.start();
  }
}

// Start
init().catch(console.error);
