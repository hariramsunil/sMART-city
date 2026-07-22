# Plan: Fixes & Ride Vehicles

## Steps:

### 1. Fix car sideways movement (vehicleManager.js)
- Fix car mesh orientation to face +Z (swap width/depth, reposition headlights at front (+Z), taillights at back (-Z))
- Fix lookAtDirection angle sign (remove `-` negation)

### 2. Make ground more uneven (terrain.js)
- Increase noise amplitude from 5 → 15
- Add more octaves / frequency for rocky variation

### 3. Solid collision physics (humanCharacter.js)
- On building collision, push character back with velocity dampening (bounce/stop)

### 4. Ride vehicles (humanCharacter.js + main.js)
- Add `riding` state with reference to current vehicle
- Press F near vehicle → enter (locks character to vehicle)
- WASD drives the vehicle (forward/brake, turn left/right)
- F again to exit vehicle
- Camera follows vehicle when riding
- HUD shows driving mode when riding

